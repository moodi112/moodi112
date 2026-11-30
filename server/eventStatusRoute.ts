/**
 * POST /api/scheduled/event-status
 *
 * Project-level Heartbeat cron handler — runs daily at 01:00 UTC.
 * Performs two idempotent tasks:
 *   1. Marks events as "past" when their end date (or start date + 4 h) has passed.
 *   2. Refreshes `is_weekend_pick` flags — sets them for upcoming/live events
 *      that fall on the next Fri–Sun window, clears them for events outside that window.
 *
 * This is a project-level cron (§4a), so it uses the x-manus-cron-task-uid header
 * for authentication rather than requiring the §5c sdk patches.
 */
import type { Request, Response } from "express";
import { getDb } from "./db";
import { events } from "../drizzle/schema";
import { and, eq, lt, lte, gte, gt, or, ne, inArray, sql } from "drizzle-orm";

export async function eventStatusHandler(req: Request, res: Response) {
  try {
    // Verify this is a cron caller via the platform-injected header
    const taskUid = req.headers["x-manus-cron-task-uid"] as string | undefined;
    if (!taskUid) {
      return res.status(403).json({ error: "cron-only" });
    }

    const db = await getDb();
    if (!db) return res.json({ ok: true, skipped: "no-db" });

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
      taskUid,
      timestamp: now.toISOString(),
      markedPast: (pastResult as any)[0]?.affectedRows ?? 0,
      weekendFlagSet: (setResult as any)[0]?.affectedRows ?? 0,
      weekendFlagCleared: (clearResult as any)[0]?.affectedRows ?? 0,
      weekendWindow: {
        from: friday.toISOString(),
        to: sunday.toISOString(),
      },
    };

    console.log("[EventStatus] Cron completed:", JSON.stringify(summary));
    return res.json(summary);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    console.error("[EventStatus] Handler error:", error);
    return res.status(500).json({
      error,
      stack,
      context: { url: req.url },
      timestamp: new Date().toISOString(),
    });
  }
}
