/**
 * PayPal Orders API v2 integration
 * Docs: https://developer.paypal.com/docs/api/orders/v2/
 *
 * Currency note: PayPal does not support OMR. We convert OMR → USD at a fixed
 * rate for display purposes. In production you should use a live FX rate.
 * 1 OMR ≈ 2.60 USD (approximate — update as needed)
 */

const PAYPAL_BASE_URL =
  process.env.PAYPAL_MODE === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

const OMR_TO_USD = 2.60; // approximate fixed rate

export function omrToUsd(omr: number): number {
  return Math.round(omr * OMR_TO_USD * 100) / 100;
}

/** Get a short-lived OAuth2 access token from PayPal */
async function getAccessToken(signal?: AbortSignal): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("PayPal credentials not configured");
  }
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    signal,
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`PayPal auth failed: ${res.status} ${body}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export interface CreatePayPalOrderInput {
  /** Internal order reference (e.g. "OE-XXXXXX") */
  reference: string;
  /** Total in OMR */
  totalOmr: number;
  /** Event title for the line item description */
  eventTitle: string;
  /** URLs to redirect after approval / cancellation */
  returnUrl: string;
  cancelUrl: string;
}

export interface PayPalOrderResult {
  paypalOrderId: string;
  approveUrl: string;
  amountUsd: number;
}

/** Create a PayPal order and return the approval URL */
export async function createPayPalOrder(
  input: CreatePayPalOrderInput,
  signal?: AbortSignal
): Promise<PayPalOrderResult> {
  const token = await getAccessToken(signal);
  const amountUsd = omrToUsd(input.totalOmr);

  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: input.reference,
        description: `Oman Events — ${input.eventTitle}`.substring(0, 127),
        amount: {
          currency_code: "USD",
          value: amountUsd.toFixed(2),
        },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          return_url: input.returnUrl,
          cancel_url: input.cancelUrl,
          user_action: "PAY_NOW",
          brand_name: "Oman Events",
          landing_page: "LOGIN",
          shipping_preference: "NO_SHIPPING",
        },
      },
    },
  };

  const res = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "PayPal-Request-Id": `oe-create-${input.reference}`,
    },
    signal,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`PayPal createOrder failed: ${res.status} ${err}`);
  }

  const data = (await res.json()) as {
    id: string;
    links: Array<{ rel: string; href: string }>;
  };

  const approveLink = data.links.find((l) => l.rel === "payer-action");
  if (!approveLink) throw new Error("PayPal did not return approval URL");

  return {
    paypalOrderId: data.id,
    approveUrl: approveLink.href,
    amountUsd,
  };
}

export interface CaptureResult {
  captureId: string;
  status: "COMPLETED" | "PENDING" | "DECLINED" | string;
  amountUsd: number;
  paypalOrderId: string;
  orderReference: string;
  currency: string;
  orderStatus: string;
}

function fetchPayPalCapture(url: string, init: RequestInit) {
  const headers = new Headers(init.headers);
  headers.set("Prefer", "return=representation");
  return fetch(url, { ...init, headers });
}

/** Capture an approved PayPal order */
export async function capturePayPalOrder(
  paypalOrderId: string
): Promise<CaptureResult> {
  const token = await getAccessToken();

  const path = `${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`;
  // Retrieve first so a timeout/retry after capture can recover the existing
  // evidence without charging again. Capture requests also use a stable key.
  const read = await fetch(path, { headers: { Authorization: `Bearer ${token}` } });
  if (!read.ok) throw new Error(`PayPal retrieval failed: ${read.status}`);
  let data = await read.json() as PayPalCaptureData;
  if (data.status !== "COMPLETED") {
    const res = await fetchPayPalCapture(`${path}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "PayPal-Request-Id": `oe-capture-${paypalOrderId}` },
    });
    if (!res.ok) throw new Error(`PayPal capture failed: ${res.status}`);
    data = await res.json() as PayPalCaptureData;
  }
  if (data.id !== paypalOrderId || data.purchase_units?.length !== 1 ||
      data.purchase_units[0].payments?.captures?.length !== 1) {
    throw new Error("PayPal capture response has unexpected order or capture data");
  }
  const unit = data.purchase_units[0];
  const capture = unit.payments.captures[0];
  return {
    captureId: capture.id, status: capture.status, amountUsd: Number(capture.amount.value),
    currency: capture.amount.currency_code, paypalOrderId: data.id,
    orderReference: unit.reference_id, orderStatus: data.status,
  };
}

type PayPalCaptureData = {
  id: string; status: string;
  purchase_units: { reference_id: string; payments: { captures: { id: string; status: string; amount: { value: string; currency_code: string } }[] } }[];
};

/** Verify a PayPal webhook signature */
export async function verifyPayPalWebhook(params: {
  webhookId: string;
  headers: Record<string, string | string[] | undefined>;
  rawBody: string;
}): Promise<boolean> {
  const token = await getAccessToken();

  const verifyBody = {
    auth_algo: params.headers["paypal-auth-algo"] as string,
    cert_url: params.headers["paypal-cert-url"] as string,
    transmission_id: params.headers["paypal-transmission-id"] as string,
    transmission_sig: params.headers["paypal-transmission-sig"] as string,
    transmission_time: params.headers["paypal-transmission-time"] as string,
    webhook_id: params.webhookId,
    webhook_event: JSON.parse(params.rawBody),
  };

  const res = await fetch(
    `${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(verifyBody),
    }
  );

  if (!res.ok) return false;
  const result = (await res.json()) as { verification_status: string };
  return result.verification_status === "SUCCESS";
}

export function isPayPalConfigured(): boolean {
  return !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}
