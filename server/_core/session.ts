/**
 * Session cookies for email sign-in.
 *
 * A session is an HS256 JWT in the `app_session_id` cookie, signed with
 * JWT_SECRET, carrying the user's openId. The user row is loaded from the
 * database on every request so role changes take effect immediately.
 */
import { COOKIE_NAME } from "@shared/const";
import { ForbiddenError } from "@shared/_core/errors";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { jwtVerify, SignJWT } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";

/** Sessions last 30 days. */
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

function getSecretKey(): Uint8Array {
  if (!ENV.cookieSecret || ENV.cookieSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random string of at least 32 characters");
  }
  return new TextEncoder().encode(ENV.cookieSecret);
}

export async function createSessionToken(openId: string): Promise<string> {
  const expiresAt = Math.floor((Date.now() + SESSION_TTL_MS) / 1000);
  return new SignJWT({ openId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    return typeof payload.openId === "string" && payload.openId.length > 0 ? payload.openId : null;
  } catch {
    return null;
  }
}

export function readSessionCookie(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  return parseCookieHeader(header)[COOKIE_NAME];
}

/** Returns the signed-in user, or throws ForbiddenError. */
export async function authenticateRequest(req: Request): Promise<User> {
  const openId = await verifySessionToken(readSessionCookie(req));
  if (!openId) throw ForbiddenError("Invalid session cookie");
  const user = await db.getUserByOpenId(openId);
  if (!user) throw ForbiddenError("User not found");
  return user;
}
