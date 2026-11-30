/**
 * smsService.ts — WhatsApp & SMS ticket delivery via Twilio.
 *
 * Strategy: Try WhatsApp first (higher engagement, richer formatting).
 * If WhatsApp fails or is not configured, fall back to plain SMS.
 * If neither is configured, log to console (simulation mode).
 *
 * Required env vars (set via webdev_request_secrets):
 *   TWILIO_ACCOUNT_SID   – Twilio Account SID (starts with AC…)
 *   TWILIO_AUTH_TOKEN    – Twilio Auth Token
 *   TWILIO_FROM_NUMBER   – Twilio sender number in E.164, e.g. +19876543210
 *                          For WhatsApp: must be a WhatsApp-enabled number.
 *                          The service automatically prefixes "whatsapp:" when
 *                          sending over WhatsApp.
 *
 * Phone numbers supplied by callers must be in E.164 format (+968XXXXXXXX).
 * The service normalises common Omani formats automatically.
 */

import twilio from "twilio";
import QRCode from "qrcode";

// ─── Public types ─────────────────────────────────────────────────────────────

export type SmsChannel = "whatsapp" | "sms";

export interface TicketSmsData {
  toPhone: string;
  toName: string;
  orderReference: string;
  eventTitle: string;
  /** Pre-formatted date string, e.g. "Friday, 22 April 2026 · 9:00 PM" */
  eventDate: string;
  venueName: string;
  tickets: Array<{
    qrCode: string;
    tierName: string;
    attendeeName?: string;
  }>;
  totalAmount: string;
  currency?: string;
  confirmationUrl?: string;
}

export interface SendSmsResult {
  success: boolean;
  channel?: SmsChannel;
  messageSid?: string;
  error?: string;
  /** True when Twilio is not configured and the send was only logged */
  simulated?: boolean;
}

// ─── Phone normalisation ──────────────────────────────────────────────────────

/**
 * Normalise a phone number to E.164 format.
 * Handles Omani numbers (8-digit local → +968XXXXXXXX) and strips spaces/dashes.
 */
export function normalisePhone(raw: string): string {
  // Remove all non-digit characters except leading +
  const stripped = raw.replace(/[^\d+]/g, "");
  if (stripped.startsWith("+")) return stripped;
  // Omani 8-digit local number
  if (/^\d{8}$/.test(stripped)) return `+968${stripped}`;
  // Already has country code without +
  if (stripped.startsWith("968") && stripped.length === 11) return `+${stripped}`;
  // Return as-is with + prefix as best effort
  return `+${stripped}`;
}

// ─── QR code as data URL (for WhatsApp media — not used in text body) ─────────

export async function generateQrDataUrl(ticketCode: string): Promise<string> {
  return QRCode.toDataURL(ticketCode, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 300,
    color: { dark: "#0B0B0F", light: "#FFFFFF" },
  });
}

// ─── Message body builders ────────────────────────────────────────────────────

function buildWhatsAppBody(d: TicketSmsData): string {
  const ticketLines = d.tickets
    .map(
      (t, i) =>
        `🎟 *Ticket ${i + 1}:* ${t.tierName}${t.attendeeName ? ` — ${t.attendeeName}` : ""}\n` +
        `📱 QR Code: \`${t.qrCode}\``
    )
    .join("\n\n");

  const lines = [
    `✅ *Your tickets are confirmed!*`,
    ``,
    `Hi ${d.toName},`,
    ``,
    `*${d.eventTitle}*`,
    `📅 ${d.eventDate}`,
    `📍 ${d.venueName}`,
    `🧾 Order: *${d.orderReference}*`,
    `💰 Total: ${d.totalAmount} ${d.currency ?? "OMR"}`,
    ``,
    `*YOUR TICKETS*`,
    `─────────────`,
    ticketLines,
    ``,
    `Present the QR code at the entrance. Each code is unique and single-use.`,
  ];

  if (d.confirmationUrl) {
    lines.push(``, `🔗 View online: ${d.confirmationUrl}`);
  }

  lines.push(``, `_Oman Events · omanevents.live_`);

  return lines.join("\n");
}

function buildSmsBody(d: TicketSmsData): string {
  // SMS has a 160-char limit per segment; keep it concise
  const qrList = d.tickets.map((t) => t.qrCode).join(", ");
  const lines = [
    `Oman Events: Tickets confirmed!`,
    `${d.eventTitle} | ${d.eventDate}`,
    `Order: ${d.orderReference}`,
    `QR: ${qrList}`,
  ];
  if (d.confirmationUrl) lines.push(`Details: ${d.confirmationUrl}`);
  return lines.join("\n");
}

// ─── Twilio client factory ────────────────────────────────────────────────────

function makeTwilioClient(): ReturnType<typeof twilio> | null {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  return twilio(sid, token);
}

function getTwilioFrom(): string | null {
  return process.env.TWILIO_FROM_NUMBER ?? null;
}

// ─── Main send function ───────────────────────────────────────────────────────

/**
 * Send ticket delivery via WhatsApp first, falling back to SMS.
 * Returns the channel used and the Twilio message SID on success.
 */
export async function sendTicketSms(data: TicketSmsData): Promise<SendSmsResult> {
  const phone = normalisePhone(data.toPhone);
  const client = makeTwilioClient();
  const fromNumber = getTwilioFrom();

  // ── Simulation mode ──────────────────────────────────────────────────────
  if (!client || !fromNumber) {
    console.log(`\n[SmsService] SIMULATED → ${phone}`);
    console.log(`[SmsService] EVENT:   ${data.eventTitle}`);
    console.log(`[SmsService] ORDER:   ${data.orderReference}`);
    console.log(`[SmsService] TICKETS: ${data.tickets.length}`);
    console.log(`[SmsService] CHANNEL: whatsapp (would try first)\n`);
    return { success: true, channel: "whatsapp", simulated: true };
  }

  // ── WhatsApp attempt ─────────────────────────────────────────────────────
  try {
    const msg = await client.messages.create({
      from: `whatsapp:${fromNumber}`,
      to: `whatsapp:${phone}`,
      body: buildWhatsAppBody(data),
    });
    console.log(`[SmsService] WhatsApp sent: ${msg.sid} → ${phone}`);
    return { success: true, channel: "whatsapp", messageSid: msg.sid };
  } catch (waErr) {
    const waMsg = waErr instanceof Error ? waErr.message : String(waErr);
    console.warn(`[SmsService] WhatsApp failed (${waMsg}), falling back to SMS`);
  }

  // ── SMS fallback ─────────────────────────────────────────────────────────
  try {
    const msg = await client.messages.create({
      from: fromNumber,
      to: phone,
      body: buildSmsBody(data),
    });
    console.log(`[SmsService] SMS sent: ${msg.sid} → ${phone}`);
    return { success: true, channel: "sms", messageSid: msg.sid };
  } catch (smsErr) {
    const smsMsg = smsErr instanceof Error ? smsErr.message : String(smsErr);
    console.error(`[SmsService] SMS also failed: ${smsMsg}`);
    return { success: false, error: smsMsg };
  }
}

// ─── Convenience: is Twilio configured? ──────────────────────────────────────

export function isTwilioConfigured(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM_NUMBER
  );
}
