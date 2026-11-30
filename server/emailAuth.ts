/**
 * Email one-time-code sign-in.
 *
 * 1. requestLoginCode(email) stores a hash of a random 6-digit code and emails it.
 * 2. verifyLoginCode(email, code) checks it, then finds or creates the user.
 *
 * Limits: a code lasts 10 minutes and allows 5 guesses; an email address can
 * request at most 5 codes per 15 minutes. Admins are the addresses listed in
 * ADMIN_EMAILS (comma-separated).
 */
import { createHash, createHmac, randomInt, timingSafeEqual } from "crypto";
import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { loginCodes, users, type User } from "../drizzle/schema";
import { ENV } from "./_core/env";
import { getDb } from "./db";
import { sendLoginCodeEmail } from "./emailService";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const MAX_CODES_PER_WINDOW = 5;
export const REQUEST_WINDOW_MS = 15 * 60 * 1000;

export class LoginError extends Error {
  constructor(
    public readonly reason: "rate_limited" | "invalid_code" | "send_failed" | "unavailable",
    message: string,
  ) {
    super(message);
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isAdminEmail(email: string): boolean {
  return ENV.adminEmails.includes(normalizeEmail(email));
}

/** Stable openId for an email-based account (fits the 64-char column). */
export function openIdForEmail(email: string): string {
  return "em_" + createHash("sha256").update(normalizeEmail(email)).digest("hex").slice(0, 40);
}

function hashCode(email: string, code: string): string {
  return createHmac("sha256", ENV.cookieSecret).update(`${normalizeEmail(email)}:${code}`).digest("hex");
}

function generateCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new LoginError("unavailable", "Sign-in is temporarily unavailable");
  return db;
}

export async function requestLoginCode(rawEmail: string, lang: "en" | "ar" = "en"): Promise<void> {
  const email = normalizeEmail(rawEmail);
  const db = await requireDb();
  const now = Date.now();

  const recent = await db
    .select({ id: loginCodes.id })
    .from(loginCodes)
    .where(and(eq(loginCodes.email, email), gte(loginCodes.createdAt, new Date(now - REQUEST_WINDOW_MS))));
  if (recent.length >= MAX_CODES_PER_WINDOW) {
    throw new LoginError("rate_limited", "Too many codes requested. Please wait a few minutes and try again.");
  }

  const code = generateCode();
  await db.insert(loginCodes).values({
    email,
    codeHash: hashCode(email, code),
    expiresAt: new Date(now + CODE_TTL_MS),
  });

  const result = await sendLoginCodeEmail({ toEmail: email, code, lang });
  if (!result.success) {
    throw new LoginError("send_failed", "We couldn't send the email. Please try again.");
  }
}

export async function verifyLoginCode(rawEmail: string, rawCode: string): Promise<User> {
  const email = normalizeEmail(rawEmail);
  const code = rawCode.replace(/\D/g, "");
  const db = await requireDb();

  const [row] = await db
    .select()
    .from(loginCodes)
    .where(
      and(
        eq(loginCodes.email, email),
        isNull(loginCodes.consumedAt),
        gte(loginCodes.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(loginCodes.createdAt))
    .limit(1);

  const invalid = new LoginError("invalid_code", "That code is wrong or has expired.");
  if (!row || row.attempts >= MAX_ATTEMPTS || code.length !== 6) throw invalid;

  const expected = Buffer.from(row.codeHash, "hex");
  const actual = Buffer.from(hashCode(email, code), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    await db.update(loginCodes).set({ attempts: row.attempts + 1 }).where(eq(loginCodes.id, row.id));
    throw invalid;
  }

  // Single use: only the request that flips consumedAt wins.
  const consumed = await db
    .update(loginCodes)
    .set({ consumedAt: new Date() })
    .where(and(eq(loginCodes.id, row.id), isNull(loginCodes.consumedAt)));
  if (((consumed as any)[0]?.affectedRows ?? 0) !== 1) throw invalid;

  return findOrCreateUser(email);
}

async function findOrCreateUser(email: string): Promise<User> {
  const db = await requireDb();
  const now = new Date();
  const admin = isAdminEmail(email);

  // Reuse an existing account with this email (e.g. imported from the old
  // Manus sign-in) so its orders and tickets stay attached.
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    await db
      .update(users)
      .set({ lastSignedIn: now, loginMethod: "email", ...(admin ? { role: "admin" as const } : {}) })
      .where(eq(users.id, existing.id));
    return { ...existing, lastSignedIn: now, loginMethod: "email", role: admin ? "admin" : existing.role };
  }

  const openId = openIdForEmail(email);
  await db
    .insert(users)
    .values({ openId, email, loginMethod: "email", role: admin ? "admin" : "user", lastSignedIn: now })
    .onDuplicateKeyUpdate({ set: { lastSignedIn: now } });
  const [created] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  if (!created) throw new LoginError("unavailable", "Sign-in is temporarily unavailable");
  return created;
}
