/**
 * Daily event housekeeping (runs on the in-process scheduler):
 *   1. Marks events as "past" once their end date (or start + 4 h) has passed.
 *   2. Refreshes `is_weekend_pick` for the coming Fri–Sun window.
 * Both steps are idempotent, so running it more often is harmless.
 */
import { and, eq, gt, gte, inArray, lt, lte, ne, or, sql } from "drizzle-orm";
import { events } from "../../drizzle/schema";
import { getDb } from "../db";

export async function runEventStatusJob() {
  const db = await getDb();
  if (!db) return { ok: true, skipped: "no-db" };

  const now = new Date();

  // ── 1. Mark past events ──────────────────────────────────────────────────
  // An event is "past" when:
  //   - endDate exists and endDate < now, OR
  //   - endDate is null and date + 4 hours < now
  // Only transition upcoming/live/sold_out → past (never touch draft/cancelled).
  const pastResult = await db
    .update(events)
    .set({ status: "past" })
    .where(
      and(
        inArray(events.status, ["upcoming", "live", "sold_out"]),
        or(
          // Has explicit end date that has passed
          and(
            sql`${events.endDate} IS NOT NULL`,
            lt(events.endDate, now)
          ),
          // No end date — use start date + 4 hours as fallback
          and(
            sql`${events.endDate} IS NULL`,
            lt(events.date, new Date(now.getTime() - 4 * 60 * 60 * 1000))
          )
        )
      )
    );

  // ── 2. Refresh is_weekend_pick flags ─────────────────────────────────────
  // Compute the upcoming Fri–Sun window (Oman weekend is Fri–Sat, but we
  // include Sunday for international events).
  const dayOfWeek = now.getDay(); // 0=Sun, 5=Fri, 6=Sat
  const daysUntilFriday = (5 - dayOfWeek + 7) % 7 || 7; // always next Friday, not today
  const friday = new Date(now);
  friday.setDate(now.getDate() + daysUntilFriday);
  friday.setHours(0, 0, 0, 0);
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);
  sunday.setHours(23, 59, 59, 999);

  // Set flag for events in the upcoming weekend window
  const setResult = await db
    .update(events)
    .set({ isWeekendPick: true })
    .where(
      and(
        or(eq(events.status, "upcoming"), eq(events.status, "live")),
        gte(events.date, friday),
        lte(events.date, sunday)
      )
    );

  // Clear flag for events outside the weekend window (or already past)
  const clearResult = await db
    .update(events)
    .set({ isWeekendPick: false })
    .where(
      and(
        eq(events.isWeekendPick, true),
        or(
          lt(events.date, friday),
          gt(events.date, sunday),
          inArray(events.status, ["past", "cancelled", "draft"])
        )
      )
    );

  const summary = {
    ok: true,
    timestamp: now.toISOString(),
    markedPast: (pastResult as any)[0]?.affectedRows ?? 0,
    weekendFlagSet: (setResult as any)[0]?.affectedRows ?? 0,
    weekendFlagCleared: (clearResult as any)[0]?.affectedRows ?? 0,
    weekendWindow: {
      from: friday.toISOString(),
      to: sunday.toISOString(),
    },
  };

  return summary;
}
