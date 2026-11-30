/**
 * emailService.ts — QR-code ticket email delivery via Nodemailer SMTP.
 *
 * Env vars (set via webdev_request_secrets):
 *   SMTP_HOST  – e.g. smtp.resend.com or smtp.sendgrid.net
 *   SMTP_PORT  – 465 (SSL) or 587 (TLS). Defaults to 587.
 *   SMTP_USER  – SMTP username / API key
 *   SMTP_PASS  – SMTP password / API secret
 *   SMTP_FROM  – Sender address, e.g. "Oman Events <tickets@omanevents.live>"
 *
 * When SMTP is not configured the service logs to console (dev/preview mode).
 */

import nodemailer from "nodemailer";
import QRCode from "qrcode";

// ─── Public types ─────────────────────────────────────────────────────────────

export interface TicketEmailData {
  toEmail: string;
  toName: string;
  orderReference: string;
  eventTitle: string;
  /** Pre-formatted date string, e.g. "Friday, 22 April 2026 · 9:00 PM" */
  eventDate: string;
  doorsOpen?: string;
  venueName: string;
  venueAddress?: string;
  venueMapUrl?: string;
  eventImageUrl?: string;
  tickets: Array<{
    qrCode: string;
    tierName: string;
    attendeeName?: string;
  }>;
  totalAmount: string;
  currency?: string;
  googleCalendarUrl?: string;
  appleWalletUrl?: string;
  googleWalletUrl?: string;
  confirmationUrl?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  /** True when no SMTP is configured and the send was only logged */
  simulated?: boolean;
}

// ─── QR code generation ───────────────────────────────────────────────────────

export async function generateQrDataUrl(ticketCode: string): Promise<string> {
  return QRCode.toDataURL(ticketCode, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 300,
    color: { dark: "#0B0B0F", light: "#FFFFFF" },
  });
}

// ─── HTML email builder ───────────────────────────────────────────────────────

async function buildHtml(d: TicketEmailData): Promise<string> {
  // Build one ticket block per attendee (with embedded QR PNG)
  const ticketBlocks = await Promise.all(
    d.tickets.map(async (t, i) => {
      const qrSrc = await generateQrDataUrl(t.qrCode);
      const nameRow = t.attendeeName
        ? `<p style="margin:4px 0 0;font-size:13px;color:#A0A0AD;">${t.attendeeName}</p>`
        : "";
      return `
<table width="100%" cellpadding="0" cellspacing="0" border="0"
       style="background:#14141C;border-radius:16px;border:1px solid #2A2A3A;margin-bottom:20px;">
  <tr>
    <td width="160" valign="middle" align="center"
        style="padding:24px 16px;border-right:1px dashed #2A2A3A;">
      <img src="${qrSrc}" width="120" height="120" alt="QR Code"
           style="display:block;border-radius:8px;" />
      <p style="margin:8px 0 0;font-size:10px;color:#A0A0AD;font-family:monospace;">
        ${t.qrCode}
      </p>
    </td>
    <td valign="middle" style="padding:24px 20px;">
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:2px;
                 color:#00E5FF;text-transform:uppercase;">
        Ticket ${i + 1} of ${d.tickets.length}
      </p>
      <p style="margin:0 0 4px;font-size:18px;font-weight:700;color:#FFFFFF;">
        ${t.tierName}
      </p>
      ${nameRow}
      <p style="margin:12px 0 0;font-size:12px;color:#A0A0AD;">
        Present this QR code at the entrance
      </p>
    </td>
  </tr>
</table>`;
    })
  );

  const heroRow = d.eventImageUrl
    ? `<tr><td style="padding:0;">
         <img src="${d.eventImageUrl}" width="600" alt="${d.eventTitle}"
              style="display:block;width:100%;height:200px;object-fit:cover;" />
       </td></tr>`
    : "";

  const calRow = d.googleCalendarUrl
    ? `<tr><td style="padding:0 32px;" align="center">
         <p style="margin:0 0 12px;font-size:14px;color:#A0A0AD;">Add to your calendar</p>
         <a href="${d.googleCalendarUrl}"
            style="display:inline-block;padding:10px 20px;background:#14141C;
                   color:#00E5FF;border:1px solid #00E5FF;border-radius:8px;
                   font-size:13px;font-weight:600;text-decoration:none;">
           &#128197; Google Calendar
         </a>
       </td></tr>`
    : "";

  const walletRow = (d.appleWalletUrl || d.googleWalletUrl)
    ? `<tr><td style="padding:24px 32px 0;" align="center">
         <p style="margin:0 0 16px;font-size:14px;color:#A0A0AD;font-weight:600;">Save to your wallet for easy door access</p>
         <table cellpadding="0" cellspacing="0" border="0"><tr>
           ${d.appleWalletUrl ? `
           <td style="padding:0 8px 0 0;">
             <a href="${d.appleWalletUrl}"
                style="display:inline-block;padding:12px 20px;
                       background:#000000;color:#FFFFFF;
                       border-radius:10px;font-size:13px;font-weight:600;
                       text-decoration:none;border:1px solid #333;">
               &#xF8FF; Apple Wallet
             </a>
           </td>` : ""}
           ${d.googleWalletUrl ? `
           <td style="padding:0 0 0 8px;">
             <a href="${d.googleWalletUrl}"
                style="display:inline-block;padding:12px 20px;
                       background:#1a73e8;color:#FFFFFF;
                       border-radius:10px;font-size:13px;font-weight:600;
                       text-decoration:none;">
               G Google Wallet
             </a>
           </td>` : ""}
         </tr></table>
       </td></tr>`
    : "";

  const ctaRow = d.confirmationUrl
    ? `<tr><td align="center" style="padding:28px 32px 0;">
         <a href="${d.confirmationUrl}"
            style="display:inline-block;padding:14px 32px;
                   background:linear-gradient(135deg,#00E5FF,#00B8CC);
                   color:#0B0B0F;border-radius:10px;font-size:15px;
                   font-weight:700;text-decoration:none;">
           View My Tickets Online
         </a>
       </td></tr>`
    : "";

  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Your Tickets — ${d.eventTitle}</title>
</head>
<body style="margin:0;padding:0;background:#0B0B0F;
             font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" border="0"
       style="background:#0B0B0F;padding:32px 16px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" border="0"
           style="max-width:600px;width:100%;background:#14141C;
                  border-radius:20px;overflow:hidden;border:1px solid #2A2A3A;">

      <!-- Brand header -->
      <tr><td style="background:linear-gradient(135deg,#0B0B0F,#14141C);
                     padding:28px 32px;border-bottom:1px solid #2A2A3A;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td>
            <span style="font-size:22px;font-weight:800;color:#FFFFFF;">
              Oman <span style="color:#00E5FF;">Events</span>
            </span>
            <p style="margin:4px 0 0;font-size:12px;color:#A0A0AD;
                       letter-spacing:1px;text-transform:uppercase;">
              omanevents.live
            </p>
          </td>
          <td align="right">
            <span style="display:inline-block;padding:6px 14px;
                         background:rgba(0,229,255,0.1);
                         border:1px solid rgba(0,229,255,0.3);
                         border-radius:20px;font-size:12px;font-weight:700;
                         color:#00E5FF;letter-spacing:1px;text-transform:uppercase;">
              &#10003; Confirmed
            </span>
          </td>
        </tr></table>
      </td></tr>

      <!-- Hero image -->
      ${heroRow}

      <!-- Greeting -->
      <tr><td style="padding:32px 32px 0;">
        <h1 style="margin:0 0 8px;font-size:26px;font-weight:800;
                   color:#FFFFFF;line-height:1.2;">
          You're going to<br/>
          <span style="color:#00E5FF;">${d.eventTitle}</span>
        </h1>
        <p style="margin:0;font-size:14px;color:#A0A0AD;">
          Hi ${d.toName}, your tickets are confirmed and ready to use.
        </p>
        <p style="margin:12px 0 0;font-size:12px;color:#A0A0AD;">
          Order Reference:
          <span style="color:#F5C542;font-weight:700;
                       font-family:monospace;letter-spacing:1px;">
            ${d.orderReference}
          </span>
        </p>
      </td></tr>

      <!-- Event details card -->
      <tr><td style="padding:24px 32px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
               style="background:#0B0B0F;border-radius:12px;
                      border:1px solid #2A2A3A;padding:20px;">
          <tr>
            <td width="50%" style="padding:0 12px 16px 0;
                                   border-right:1px solid #2A2A3A;">
              <p style="margin:0 0 4px;font-size:11px;color:#A0A0AD;
                         letter-spacing:1.5px;text-transform:uppercase;">
                Date &amp; Time
              </p>
              <p style="margin:0;font-size:15px;font-weight:700;color:#FFFFFF;">
                ${d.eventDate}
              </p>
              ${d.doorsOpen
                ? `<p style="margin:4px 0 0;font-size:12px;color:#A0A0AD;">Doors: ${d.doorsOpen}</p>`
                : ""}
            </td>
            <td width="50%" style="padding:0 0 16px 16px;">
              <p style="margin:0 0 4px;font-size:11px;color:#A0A0AD;
                         letter-spacing:1.5px;text-transform:uppercase;">
                Venue
              </p>
              <p style="margin:0;font-size:15px;font-weight:700;color:#FFFFFF;">
                ${d.venueName}
              </p>
              ${d.venueAddress
                ? `<p style="margin:4px 0 0;font-size:12px;color:#A0A0AD;">${d.venueAddress}</p>`
                : ""}
              ${d.venueMapUrl
                ? `<p style="margin:6px 0 0;font-size:12px;">
                     <a href="${d.venueMapUrl}" style="color:#00E5FF;text-decoration:none;">
                       View on map &rarr;
                     </a>
                   </p>`
                : ""}
            </td>
          </tr>
          <tr><td colspan="2" style="padding-top:16px;border-top:1px solid #2A2A3A;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
              <td>
                <p style="margin:0 0 4px;font-size:11px;color:#A0A0AD;
                           letter-spacing:1.5px;text-transform:uppercase;">
                  Order Total
                </p>
                <p style="margin:0;font-size:20px;font-weight:800;color:#F5C542;">
                  ${d.totalAmount} ${d.currency ?? "OMR"}
                </p>
              </td>
              <td align="right">
                <p style="margin:0 0 4px;font-size:11px;color:#A0A0AD;
                           letter-spacing:1.5px;text-transform:uppercase;">
                  Tickets
                </p>
                <p style="margin:0;font-size:20px;font-weight:800;color:#FFFFFF;">
                  ${d.tickets.length}
                </p>
              </td>
            </tr></table>
          </td></tr>
        </table>
      </td></tr>

      <!-- Ticket blocks -->
      <tr><td style="padding:28px 32px 0;">
        <p style="margin:0 0 20px;font-size:13px;font-weight:700;color:#A0A0AD;
                   letter-spacing:2px;text-transform:uppercase;">
          Your Tickets
        </p>
        ${ticketBlocks.join("")}
      </td></tr>

      <!-- Calendar links -->
      ${calRow}

      <!-- Wallet passes -->
      ${walletRow}

      <!-- View online CTA -->
      ${ctaRow}

      <!-- WhatsApp support -->
      <tr><td style="padding:24px 32px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
               style="background:rgba(37,211,102,0.08);
                      border:1px solid rgba(37,211,102,0.2);
                      border-radius:12px;padding:16px 20px;">
          <tr><td>
            <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#25D366;">
              &#128172; Need help?
            </p>
            <p style="margin:0;font-size:13px;color:#A0A0AD;">
              WhatsApp us at
              <a href="https://wa.me/97655228"
                 style="color:#25D366;text-decoration:none;font-weight:600;">
                +968 1234 5678
              </a>
              — available 9 AM–11 PM daily.
            </p>
          </td></tr>
        </table>
      </td></tr>

      <!-- Important notes -->
      <tr><td style="padding:24px 32px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
               style="background:#0B0B0F;border-radius:12px;
                      border:1px solid #2A2A3A;padding:16px 20px;">
          <tr><td>
            <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#F5C542;
                       letter-spacing:1px;text-transform:uppercase;">
              Important Information
            </p>
            <ul style="margin:0;padding:0 0 0 16px;
                       font-size:12px;color:#A0A0AD;line-height:1.8;">
              <li>Present your QR code (digital or printed) at the entrance.</li>
              <li>Each QR code is unique and can only be scanned once.</li>
              <li>Doors open 30 minutes before the event starts.</li>
              <li>This ticket is non-transferable unless stated otherwise.</li>
              <li>For refund requests, contact us within 48 hours of purchase.</li>
            </ul>
          </td></tr>
        </table>
      </td></tr>

      <!-- Footer -->
      <tr><td style="padding:28px 32px 32px;border-top:1px solid #2A2A3A;margin-top:28px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td>
            <p style="margin:0;font-size:12px;color:#A0A0AD;">
              &copy; ${year} Oman Events &middot; omanevents.live
            </p>
            <p style="margin:4px 0 0;font-size:11px;color:#555566;">
              Sent to ${d.toEmail} because you purchased tickets on Oman Events.
            </p>
          </td>
          <td align="right">
            <a href="https://omanevents.live"
               style="font-size:12px;color:#00E5FF;text-decoration:none;">
              omanevents.live
            </a>
          </td>
        </tr></table>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// ─── Plain-text fallback ──────────────────────────────────────────────────────

function buildText(d: TicketEmailData): string {
  const ticketLines = d.tickets
    .map(
      (t, i) =>
        `Ticket ${i + 1}: ${t.tierName}${t.attendeeName ? ` — ${t.attendeeName}` : ""}\nQR Code: ${t.qrCode}`
    )
    .join("\n\n");

  return [
    "OMAN EVENTS — Your Tickets Are Confirmed!",
    "==========================================",
    `Hi ${d.toName},`,
    `Event: ${d.eventTitle}`,
    `Order: ${d.orderReference}`,
    `Date: ${d.eventDate}`,
    d.doorsOpen ? `Doors: ${d.doorsOpen}` : null,
    `Venue: ${d.venueName}`,
    d.venueAddress ?? null,
    `Total: ${d.totalAmount} ${d.currency ?? "OMR"}`,
    "",
    "YOUR TICKETS",
    "------------",
    ticketLines,
    "",
    d.confirmationUrl ? `View online: ${d.confirmationUrl}` : null,
    "Help: WhatsApp +968 1234 5678",
    `© ${new Date().getFullYear()} Oman Events · omanevents.live`,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");
}

// ─── Nodemailer transport factory ────────────────────────────────────────────

function makeTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
  });
}

// ─── Main send function ───────────────────────────────────────────────────────

export async function sendTicketEmail(data: TicketEmailData): Promise<SendEmailResult> {
  const from = process.env.SMTP_FROM ?? "Oman Events <tickets@omanevents.live>";
  const subject = `Your tickets for ${data.eventTitle} — ${data.orderReference}`;

  let html: string;
  try {
    html = await buildHtml(data);
  } catch (err) {
    return { success: false, error: `Template build failed: ${String(err)}` };
  }

  const transport = makeTransport();

  // Simulation mode — no SMTP configured
  if (!transport) {
    console.log(`\n[EmailService] SIMULATED → ${data.toEmail}`);
    console.log(`[EmailService] SUBJECT:  ${subject}`);
    console.log(`[EmailService] TICKETS:  ${data.tickets.length}`);
    console.log(`[EmailService] ORDER:    ${data.orderReference}\n`);
    return { success: true, messageId: `sim-${Date.now()}`, simulated: true };
  }

  try {
    const info = await transport.sendMail({
      from,
      to: `${data.toName} <${data.toEmail}>`,
      subject,
      text: buildText(data),
      html,
    });
    console.log(`[EmailService] Sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[EmailService] Failed: ${msg}`);
    return { success: false, error: msg };
  }
}

// ─── Calendar URL helpers ─────────────────────────────────────────────────────

export function buildConfirmationUrl(
  ref: string,
  base = "https://omanevents.live"
): string {
  return `${base}/confirmation/${ref}`;
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  startDate: Date;
  endDate?: Date;
  location?: string;
  description?: string;
}): string {
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end =
    params.endDate ?? new Date(params.startDate.getTime() + 3 * 3600_000);
  const qs = new URLSearchParams({
    action: "TEMPLATE",
    text: params.title,
    dates: `${fmt(params.startDate)}/${fmt(end)}`,
    location: params.location ?? "",
    details:
      params.description ??
      `Tickets for ${params.title} — omanevents.live`,
  });
  return `https://calendar.google.com/calendar/render?${qs.toString()}`;
}
