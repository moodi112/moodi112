import webpush from "web-push";
import { ENV } from "./_core/env";
import { getDb } from "./db";
import { pushSubscriptions } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// ─── VAPID setup ──────────────────────────────────────────────────────────────
let _initialized = false;
function ensureVapid() {
  if (_initialized) return;
  if (!ENV.vapidPublicKey || !ENV.vapidPrivateKey) {
    console.warn("[Push] VAPID keys not set — push notifications disabled");
    return;
  }
  webpush.setVapidDetails(
    "mailto:admin@omanevents.live",
    ENV.vapidPublicKey,
    ENV.vapidPrivateKey
  );
  _initialized = true;
}

// ─── Types ────────────────────────────────────────────────────────────────────
export interface PushSubscriptionPayload {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  tag?: string;
}

// ─── Upsert subscription ──────────────────────────────────────────────────────
export async function upsertPushSubscription(
  userId: number,
  sub: PushSubscriptionPayload
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  // Delete any existing subscription for this user (one active sub per user)
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));
  await db.insert(pushSubscriptions).values({
    userId,
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
  });
}

// ─── Delete subscription ──────────────────────────────────────────────────────
export async function deletePushSubscription(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));
}

// ─── Get subscription ─────────────────────────────────────────────────────────
export async function getPushSubscription(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

// ─── Send push notification ───────────────────────────────────────────────────
export async function sendPushNotification(
  userId: number,
  payload: PushPayload
): Promise<{ success: boolean; reason?: string }> {
  ensureVapid();
  if (!_initialized) return { success: false, reason: "vapid-not-configured" };

  const sub = await getPushSubscription(userId);
  if (!sub) return { success: false, reason: "no-subscription" };

  try {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      },
      JSON.stringify(payload)
    );
    return { success: true };
  } catch (err: unknown) {
    const statusCode = (err as { statusCode?: number }).statusCode;
    // 410 Gone = subscription expired/revoked — clean it up
    if (statusCode === 410) {
      await deletePushSubscription(userId);
    }
    const message = err instanceof Error ? err.message : String(err);
    console.error("[Push] sendNotification failed:", message);
    return { success: false, reason: message };
  }
}

// ─── Count subscribers (optionally scoped to buyers of a specific event) ──────
export async function getPushSubscriberCount(eventId?: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  if (!eventId) {
    const rows = await db.select().from(pushSubscriptions);
    return rows.length;
  }

  // Count subscribers who have at least one paid order for this event
  const { orders } = await import("../drizzle/schema");
  const { eq: eqFn, and, inArray } = await import("drizzle-orm");
  const orderRows = await db
    .select({ userId: orders.userId })
    .from(orders)
    .where(and(eqFn(orders.eventId, eventId), eqFn(orders.status, "paid")));
  const userIds = Array.from(
    new Set(orderRows.map((r) => r.userId).filter((id): id is number => id !== null))
  );
  if (userIds.length === 0) return 0;
  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(inArray(pushSubscriptions.userId, userIds));
  return subs.length;
}

// ─── Broadcast result type ────────────────────────────────────────────────────
export interface BroadcastResult {
  total: number;
  sent: number;
  failed: number;
  staleRemoved: number;
}

// ─── Broadcast push to all subscribers (or scoped to event buyers) ────────────
export async function broadcastPushNotification(
  payload: PushPayload,
  eventId?: number
): Promise<BroadcastResult> {
  ensureVapid();
  if (!_initialized) return { total: 0, sent: 0, failed: 0, staleRemoved: 0 };

  const db = await getDb();
  if (!db) return { total: 0, sent: 0, failed: 0, staleRemoved: 0 };

  type SubRow = typeof pushSubscriptions.$inferSelect;
  let subs: SubRow[];

  if (eventId) {
    // Only subscribers who bought this event
    const { orders } = await import("../drizzle/schema");
    const { eq: eqFn, and, inArray } = await import("drizzle-orm");
    const orderRows = await db
      .select({ userId: orders.userId })
      .from(orders)
      .where(and(eqFn(orders.eventId, eventId), eqFn(orders.status, "paid")));
    const userIds = Array.from(
      new Set(orderRows.map((r) => r.userId).filter((id): id is number => id !== null))
    );
    if (userIds.length === 0) return { total: 0, sent: 0, failed: 0, staleRemoved: 0 };
    subs = await db
      .select()
      .from(pushSubscriptions)
      .where(inArray(pushSubscriptions.userId, userIds));
  } else {
    subs = await db.select().from(pushSubscriptions);
  }

  let sent = 0;
  let failed = 0;
  let staleRemoved = 0;

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload)
      );
      sent++;
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 410) {
        // Stale subscription — remove it
        const { eq: eqFn } = await import("drizzle-orm");
        await db.delete(pushSubscriptions).where(eqFn(pushSubscriptions.id, sub.id));
        staleRemoved++;
      } else {
        failed++;
      }
    }
  }

  return { total: subs.length, sent, failed, staleRemoved };
}
