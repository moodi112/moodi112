/**
 * POST /api/scheduled/event-reminder
 *
 * Heartbeat cron handler — fires 24 hours before an event starts.
 * Authenticates the cron caller, looks up the order by taskUid,
 * and sends an email + SMS reminder to the ticket holder.
 */
import type { Request, Response } from "express";
import { sdk } from "./_core/sdk";
import { getDb } from "./db";
import { orders, events, venues, attendees, ticketTiers, users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { sendTicketEmail, generateQrDataUrl, buildGoogleCalendarUrl } from "./emailService";
import { sendTicketSms, isTwilioConfigured } from "./smsService";
import { sendPushNotification } from "./pushService";
import { createNotificationBroadcast } from "./db";

export async function eventReminderHandler(req: Request, res: Response) {
  try {
    // 1. Authenticate — must be a cron caller
    let cronUser: Awaited<ReturnType<typeof sdk.authenticateRequest>>;
    try {
      cronUser = await sdk.authenticateRequest(req);
    } catch {
      return res.status(403).json({ error: "cron-only" });
    }

    if (!cronUser.isCron || !cronUser.taskUid) {
      return res.status(403).json({ error: "cron-only" });
    }

    const taskUid = cronUser.taskUid;

    // 2. Look up the order by taskUid (never by body fields)
    const db = await getDb();
    if (!db) return res.json({ ok: true, skipped: "no-db" });

    const orderRows = await db
      .select({
        id: orders.id,
        reference: orders.reference,
        userId: orders.userId,
        guestEmail: orders.guestEmail,
        guestName: orders.guestName,
        guestPhone: orders.guestPhone,
        total: orders.total,
        currency: orders.currency,
        status: orders.status,
        reminderEnabled: orders.reminderEnabled,
        eventId: orders.eventId,
        eventTitle: events.title,
        eventDate: events.date,
        eventEndDate: events.endDate,
        eventImageUrl: events.imageUrl,
        venueName: venues.name,
        venueAddress: venues.address,
        venueCity: venues.city,
      })
      .from(orders)
      .innerJoin(events, eq(orders.eventId, events.id))
      .leftJoin(venues, eq(events.venueId, venues.id))
      .where(eq(orders.scheduleCronTaskUid, taskUid))
      .limit(1);

    const order = orderRows[0];

    // Orphan or reminder disabled — return 2xx so Heartbeat stops retrying
    if (!order) return res.json({ ok: true, skipped: "orphan" });
    if (!order.reminderEnabled) return res.json({ ok: true, skipped: "reminder-disabled" });
    if (order.status !== "paid") return res.json({ ok: true, skipped: "not-paid" });

    // 3. Resolve recipient details (registered user or guest)
    let toEmail: string | null = order.guestEmail ?? null;
    let toName: string = order.guestName ?? "Valued Guest";
    let toPhone: string | null = order.guestPhone ?? null;

    if (order.userId) {
      const userRows = await db
        .select({ email: users.email, name: users.name })
        .from(users)
        .where(eq(users.id, order.userId))
        .limit(1);
      if (userRows[0]) {
        toEmail = userRows[0].email ?? toEmail;
        toName = userRows[0].name ?? toName;
      }
    }

    if (!toEmail) return res.json({ ok: true, skipped: "no-email" });

    // 4. Fetch attendees for QR codes
    const attendeeRows = await db
      .select({
        qrCode: attendees.qrCode,
        name: attendees.name,
        tierName: ticketTiers.name,
      })
      .from(attendees)
      .leftJoin(ticketTiers, eq(attendees.tierId, ticketTiers.id))
      .where(eq(attendees.orderId, order.id));

    const tickets = await Promise.all(
      attendeeRows.map(async (a: { qrCode: string; name: string | null; tierName: string | null }) => ({
        qrCode: await generateQrDataUrl(a.qrCode),
        tierName: a.tierName ?? "General Admission",
        attendeeName: a.name ?? undefined,
      }))
    );

    // 5. Build a human-readable date string
    const eventDateStr = order.eventDate
      ? new Date(order.eventDate).toLocaleString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Muscat",
        })
      : "See your ticket";

    // 6. Build Google Calendar URL
    const googleCalendarUrl = buildGoogleCalendarUrl({
      title: order.eventTitle,
      startDate: order.eventDate,
      endDate: order.eventEndDate ?? undefined,
      location: [order.venueName, order.venueCity].filter(Boolean).join(", "),
      description: `Your tickets for ${order.eventTitle}. Order ref: ${order.reference}`,
    });

    // 7. Send reminder email
    const emailResult = await sendTicketEmail({
      toEmail,
      toName,
      orderReference: order.reference,
      eventTitle: `⏰ Reminder: ${order.eventTitle} is tomorrow!`,
      eventDate: eventDateStr,
      venueName: order.venueName ?? "See your ticket",
      venueAddress: order.venueAddress ?? undefined,
      eventImageUrl: order.eventImageUrl ?? undefined,
      tickets,
      totalAmount: parseFloat(order.total).toFixed(3),
      currency: order.currency ?? "OMR",
      googleCalendarUrl,
    });

    // 8. Send SMS/WhatsApp reminder if Twilio is configured and phone is available
    let smsResult = null;
    if (toPhone && isTwilioConfigured()) {
      smsResult = await sendTicketSms({
        toPhone,
        toName,
        orderReference: order.reference,
        eventTitle: order.eventTitle,
        eventDate: eventDateStr,
        venueName: order.venueName ?? "",
        tickets:    attendeeRows.map((a: { qrCode: string; name: string | null; tierName: string | null }) => ({        qrCode: a.qrCode,
          tierName: a.tierName ?? "General Admission",
        })),
        totalAmount: parseFloat(order.total).toFixed(3),
        currency: order.currency ?? "OMR",
      });
    }

    // 9. Send push notification if user has a push subscription
    let pushResult = null;
    if (order.userId) {
      pushResult = await sendPushNotification(order.userId, {
        title: `⏰ ${order.eventTitle} is tomorrow!`,
        body: `Your event starts ${eventDateStr}. Tap to view your tickets.`,
        icon: order.eventImageUrl ?? "/icons/icon-192.png",
        badge: "/icons/badge-72.png",
        url: `/my-tickets`,
        tag: `reminder-${order.reference}`,
      });
    }

    // 10. Insert in-app notification for registered users
    if (order.userId) {
      try {
        await createNotificationBroadcast(
          {
            type: "info",
            title: `⏰ ${order.eventTitle} is tomorrow!`,
            message: `Your event starts ${eventDateStr}. Tap to view your tickets.`,
            linkUrl: "/my-tickets",
          },
          [order.userId]
        );
      } catch (e) {
        console.warn("[Reminder] Failed to insert in-app notification:", e);
      }
    }

    console.log(`[Reminder] Sent 24h reminder for order ${order.reference}: email=${emailResult.success}, sms=${smsResult?.success ?? "skipped"}, push=${pushResult?.success ?? "skipped"}`);

    return res.json({
      ok: true,
      orderId: order.id,
      reference: order.reference,
      emailSent: emailResult.success,
      smsSent: smsResult?.success ?? false,
    });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    console.error("[Reminder] Handler error:", error);
    return res.status(500).json({
      error,
      stack,
      context: { url: req.url, taskUid: "unknown" },
      timestamp: new Date().toISOString(),
    });
  }
}
