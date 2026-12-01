/**
 * 24-hour event reminders.
 *
 * Runs on the in-process scheduler (server/jobs/scheduler.ts). Each run finds
 * paid orders with reminders enabled whose event starts within the next 24
 * hours and hasn't been reminded yet, claims each one by setting
 * reminder_sent_at (so overlapping runs never double-send), then sends email,
 * SMS/WhatsApp, push and in-app notifications.
 */
import { and, eq, gt, isNull, lte } from "drizzle-orm";
import { attendees, events, orders, ticketTiers, users, venues } from "../../drizzle/schema";
import { createNotificationBroadcast, getDb } from "../db";
import { buildGoogleCalendarUrl, generateQrDataUrl, sendTicketEmail } from "../emailService";
import { sendPushNotification } from "../pushService";
import { isTwilioConfigured, sendTicketSms } from "../smsService";

const REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000;

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

async function loadDueOrders(db: Db, now: Date) {
  return db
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
    .where(
      and(
        eq(orders.reminderEnabled, true),
        eq(orders.status, "paid"),
        isNull(orders.reminderSentAt),
        gt(events.date, now),
        lte(events.date, new Date(now.getTime() + REMINDER_WINDOW_MS)),
      ),
    )
    .limit(200);
}

type DueOrder = Awaited<ReturnType<typeof loadDueOrders>>[number];

export async function sendDueReminders(now = new Date()): Promise<{ sent: number; skipped: number; failed: number }> {
  const db = await getDb();
  const result = { sent: 0, skipped: 0, failed: 0 };
  if (!db) return result;

  for (const order of await loadDueOrders(db, now)) {
    // Claim the order first; another run that got here already wins.
    const claim = await db
      .update(orders)
      .set({ reminderSentAt: now })
      .where(and(eq(orders.id, order.id), isNull(orders.reminderSentAt)));
    if (((claim as any)[0]?.affectedRows ?? 0) !== 1) continue;

    try {
      const outcome = await sendReminder(db, order);
      if (outcome === "sent") result.sent++;
      else result.skipped++;
    } catch (err) {
      result.failed++;
      console.error(`[Reminder] Failed for order ${order.reference}:`, err);
    }
  }
  return result;
}

async function sendReminder(db: Db, order: DueOrder): Promise<"sent" | "no-email"> {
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

  if (!toEmail) return "no-email";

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
      badge: "/icons/icon-192.png",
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
  return "sent";
}
