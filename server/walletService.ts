/**
 * walletService.ts
 * Generates Apple Wallet (.pkpass) and Google Wallet (JWT save-link) passes
 * for Oman Events ticket orders.
 *
 * Apple Wallet:
 *   - Produces a valid PKPass ZIP (pass.json + manifest.json + signature stub)
 *   - Full signing requires APPLE_PASS_CERT + APPLE_PASS_KEY env vars (PEM)
 *   - Without certs the pass is generated unsigned (useful for dev/preview)
 *
 * Google Wallet:
 *   - Produces a signed JWT "Add to Google Wallet" URL
 *   - Requires GOOGLE_WALLET_ISSUER_ID + GOOGLE_WALLET_SERVICE_ACCOUNT_KEY env vars
 *   - Without credentials returns a demo URL with an unsigned JWT
 */

import JSZip from "jszip";
import * as forge from "node-forge";
// jsonwebtoken is loaded lazily to avoid startup crash if the pnpm symlink is broken
let _jwt: typeof import("jsonwebtoken") | null = null;
async function getJwt() {
  if (!_jwt) _jwt = (await import("jsonwebtoken")).default as unknown as typeof import("jsonwebtoken");
  return _jwt;
}
import crypto from "crypto";

// ─── Config ──────────────────────────────────────────────────────────────────

const APPLE_TEAM_ID = process.env.APPLE_PASS_TEAM_ID || "";
const APPLE_PASS_TYPE_ID = process.env.APPLE_PASS_TYPE_ID || "pass.live.omanevents.ticket";
const APPLE_CERT_PEM = process.env.APPLE_PASS_CERT || ""; // PEM string
const APPLE_KEY_PEM = process.env.APPLE_PASS_KEY || "";   // PEM string
const APPLE_WWDR_PEM = process.env.APPLE_WWDR_CERT || ""; // Apple WWDR intermediate cert PEM

const GOOGLE_ISSUER_ID = process.env.GOOGLE_WALLET_ISSUER_ID || "";
const GOOGLE_SA_KEY_JSON = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_KEY || ""; // full JSON string

export function isAppleWalletConfigured(): boolean {
  return Boolean(APPLE_TEAM_ID && APPLE_CERT_PEM && APPLE_KEY_PEM);
}

export function isGoogleWalletConfigured(): boolean {
  return Boolean(GOOGLE_ISSUER_ID && GOOGLE_SA_KEY_JSON);
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WalletPassData {
  orderReference: string;
  eventTitle: string;
  eventTitleAr?: string;
  eventDate: Date;
  venueName: string;
  venueCity: string;
  venueAddress?: string;
  tierName: string;
  attendeeName: string;
  qrCodeData: string;   // the raw string encoded in the QR
  seatInfo?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  backgroundColor?: string; // hex e.g. #0B0B0F
  foregroundColor?: string; // hex e.g. #FFFFFF
  labelColor?: string;      // hex e.g. #00E5FF
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Convert #RRGGBB to "rgb(R, G, B)" for Apple Wallet */
function hexToRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

/** SHA-1 hash of a Buffer, returned as hex string */
function sha1Hex(buf: Buffer): string {
  return crypto.createHash("sha1").update(buf).digest("hex");
}

/** Format a Date as "Fri, 22 Apr 2026 21:00" for display */
function formatEventDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** ISO 8601 date string for Apple Wallet relevantDate */
function toISO(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "+00:00");
}

// ─── Apple Wallet ─────────────────────────────────────────────────────────────

/**
 * Build the pass.json object for an event ticket.
 */
function buildPassJson(data: WalletPassData): object {
  const bg = data.backgroundColor || "#0B0B0F";
  const fg = data.foregroundColor || "#FFFFFF";
  const label = data.labelColor || "#00E5FF";

  return {
    formatVersion: 1,
    passTypeIdentifier: APPLE_PASS_TYPE_ID || "pass.live.omanevents.ticket",
    serialNumber: data.orderReference,
    teamIdentifier: APPLE_TEAM_ID || "OMANEVENTS",
    organizationName: "Oman Events",
    description: data.eventTitle,
    logoText: "Oman Events",

    backgroundColor: hexToRgb(bg),
    foregroundColor: hexToRgb(fg),
    labelColor: hexToRgb(label),

    relevantDate: toISO(data.eventDate),

    eventTicket: {
      primaryFields: [
        {
          key: "event",
          label: "EVENT",
          value: data.eventTitle,
        },
      ],
      secondaryFields: [
        {
          key: "date",
          label: "DATE & TIME",
          value: formatEventDate(data.eventDate),
          dateStyle: "PKDateStyleNone",
        },
        {
          key: "venue",
          label: "VENUE",
          value: data.venueName,
        },
      ],
      auxiliaryFields: [
        {
          key: "tier",
          label: "TICKET TYPE",
          value: data.tierName,
        },
        {
          key: "holder",
          label: "HOLDER",
          value: data.attendeeName,
        },
        ...(data.seatInfo
          ? [{ key: "seat", label: "SEAT / SECTION", value: data.seatInfo }]
          : []),
      ],
      backFields: [
        {
          key: "orderRef",
          label: "ORDER REFERENCE",
          value: data.orderReference,
        },
        {
          key: "support",
          label: "SUPPORT",
          value: "WhatsApp: +968 9000 0000 | omanevents.live",
        },
        {
          key: "terms",
          label: "TERMS",
          value:
            "This ticket is non-transferable. Present QR code at the door. No re-entry after exit.",
        },
      ],
    },

    barcode: {
      message: data.qrCodeData,
      format: "PKBarcodeFormatQR",
      messageEncoding: "iso-8859-1",
      altText: data.orderReference,
    },

    barcodes: [
      {
        message: data.qrCodeData,
        format: "PKBarcodeFormatQR",
        messageEncoding: "iso-8859-1",
        altText: data.orderReference,
      },
    ],

    semantics: {
      eventName: data.eventTitle,
      venueName: data.venueName,
      venueRegionName: data.venueCity,
      venueRoom: data.venueAddress || data.venueName,
    },

    sharingProhibited: false,
    voided: false,
  };
}

/**
 * Sign the manifest using PKCS#7 with the Apple Pass certificate.
 * Returns a DER-encoded Buffer. Falls back to an empty Buffer when certs are absent.
 */
function signManifest(manifestBuffer: Buffer): Buffer {
  if (!APPLE_CERT_PEM || !APPLE_KEY_PEM) {
    // Return empty signature stub — pass won't be installable without signing
    // but the ZIP structure is valid for preview / testing
    return Buffer.alloc(0);
  }

  try {
    const cert = forge.pki.certificateFromPem(APPLE_CERT_PEM);
    const key = forge.pki.privateKeyFromPem(APPLE_KEY_PEM);

    const p7 = forge.pkcs7.createSignedData();
    p7.content = forge.util.createBuffer(manifestBuffer.toString("binary"));
    p7.addCertificate(cert);

    if (APPLE_WWDR_PEM) {
      p7.addCertificate(forge.pki.certificateFromPem(APPLE_WWDR_PEM));
    }

    p7.addSigner({
      key,
      certificate: cert,
      digestAlgorithm: forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
        {
          type: forge.pki.oids.messageDigest,
        },
        {
          type: forge.pki.oids.signingTime,
          value: new Date().toISOString() as unknown as string,
        },
      ],
    });

    p7.sign({ detached: true });

    const der = forge.asn1.toDer(p7.toAsn1()).getBytes();
    return Buffer.from(der, "binary");
  } catch (err) {
    console.error("[walletService] Apple pass signing failed:", err);
    return Buffer.alloc(0);
  }
}

/**
 * Generate an Apple Wallet .pkpass Buffer.
 */
export async function generateAppleWalletPass(data: WalletPassData): Promise<Buffer> {
  const zip = new JSZip();

  // 1. pass.json
  const passJson = buildPassJson(data);
  const passJsonBuf = Buffer.from(JSON.stringify(passJson, null, 2), "utf8");
  zip.file("pass.json", passJsonBuf);

  // 2. Minimal 1×1 transparent PNG for icon (required by Apple Wallet)
  const minimalPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  zip.file("icon.png", minimalPng);
  zip.file("icon@2x.png", minimalPng);
  zip.file("logo.png", minimalPng);
  zip.file("logo@2x.png", minimalPng);

  // 3. manifest.json — SHA-1 of each file
  const manifest: Record<string, string> = {
    "pass.json": sha1Hex(passJsonBuf),
    "icon.png": sha1Hex(minimalPng),
    "icon@2x.png": sha1Hex(minimalPng),
    "logo.png": sha1Hex(minimalPng),
    "logo@2x.png": sha1Hex(minimalPng),
  };
  const manifestBuf = Buffer.from(JSON.stringify(manifest), "utf8");
  zip.file("manifest.json", manifestBuf);

  // 4. signature
  const signatureBuf = signManifest(manifestBuf);
  zip.file("signature", signatureBuf);

  // Generate the ZIP as a Node.js Buffer
  const zipBuffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return zipBuffer;
}

// ─── Google Wallet ────────────────────────────────────────────────────────────

/**
 * Build the Google Wallet EventTicketObject payload.
 */
function buildGoogleWalletObject(data: WalletPassData): object {
  const classId = `${GOOGLE_ISSUER_ID || "omanevents"}.event_ticket_class`;
  const objectId = `${GOOGLE_ISSUER_ID || "omanevents"}.${data.orderReference.replace(/[^a-zA-Z0-9_-]/g, "_")}`;

  return {
    id: objectId,
    classId,
    state: "ACTIVE",
    ticketNumber: data.orderReference,
    ticketType: {
      defaultValue: {
        language: "en-US",
        value: data.tierName,
      },
    },
    ticketHolderName: data.attendeeName,
    barcode: {
      type: "QR_CODE",
      value: data.qrCodeData,
      alternateText: data.orderReference,
    },
    seatInfo: data.seatInfo
      ? {
          seat: { defaultValue: { language: "en-US", value: data.seatInfo } },
        }
      : undefined,
    reservationInfo: {
      confirmationCode: data.orderReference,
    },
    hexBackgroundColor: data.backgroundColor || "#0B0B0F",
    logo: {
      sourceUri: {
        uri: "https://omanevents.live/logo.png",
        description: "Oman Events",
      },
    },
    heroImage: data.heroImageUrl
      ? {
          sourceUri: {
            uri: data.heroImageUrl,
            description: data.eventTitle,
          },
        }
      : undefined,
    textModulesData: [
      {
        header: "EVENT",
        body: data.eventTitle,
        id: "event_name",
      },
      {
        header: "DATE & TIME",
        body: formatEventDate(data.eventDate),
        id: "event_date",
      },
      {
        header: "VENUE",
        body: `${data.venueName}, ${data.venueCity}`,
        id: "venue",
      },
    ],
    linksModuleData: {
      uris: [
        {
          uri: `https://omanevents.live/confirmation/${data.orderReference}`,
          description: "View Ticket Online",
          id: "view_ticket",
        },
        {
          uri: "https://wa.me/97655228",
          description: "WhatsApp Support",
          id: "whatsapp",
        },
      ],
    },
  };
}

/**
 * Generate a Google Wallet "Add to Google Wallet" URL.
 * Uses a signed JWT when credentials are configured, unsigned when not.
 */
export async function generateGoogleWalletUrl(data: WalletPassData): Promise<string> {
  const walletObject = buildGoogleWalletObject(data);

  const payload = {
    iss: GOOGLE_ISSUER_ID || "demo@omanevents.iam.gserviceaccount.com",
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000) as unknown as string,
    origins: ["https://omanevents.live"],
    payload: {
      eventTicketObjects: [walletObject],
    },
  };

  let token: string;
  const jwt = await getJwt();

  if (isGoogleWalletConfigured()) {
    try {
      const saKey = JSON.parse(GOOGLE_SA_KEY_JSON);
      token = jwt.sign(payload, saKey.private_key, {
        algorithm: "RS256",
        keyid: saKey.private_key_id,
      });
    } catch (err) {
      console.error("[walletService] Google Wallet JWT signing failed:", err);
      token = jwt.sign(payload, "demo-secret", { algorithm: "HS256" });
    }
  } else {
    token = jwt.sign(payload, "demo-secret", { algorithm: "HS256" });
  }

  return `https://pay.google.com/gp/v/save/${token}`;
}

/**
 * Build a complete WalletPassData object from order details.
 * Convenience wrapper used by routers and emailService.
 */
export function buildWalletPassData(params: {
  orderReference: string;
  eventTitle: string;
  eventDate: Date;
  venueName: string;
  venueCity: string;
  venueAddress?: string;
  tierName: string;
  attendeeName: string;
  qrCodeData: string;
  heroImageUrl?: string;
}): WalletPassData {
  return {
    orderReference: params.orderReference,
    eventTitle: params.eventTitle,
    eventDate: params.eventDate,
    venueName: params.venueName,
    venueCity: params.venueCity,
    venueAddress: params.venueAddress,
    tierName: params.tierName,
    attendeeName: params.attendeeName,
    qrCodeData: params.qrCodeData,
    heroImageUrl: params.heroImageUrl,
    backgroundColor: "#0B0B0F",
    foregroundColor: "#FFFFFF",
    labelColor: "#00E5FF",
  };
}
