/**
 * Thawani Pay Service
 * Handles all communication with the Thawani ECommerce API.
 *
 * API Docs: https://thawani-technologies.stoplight.io/docs/thawani-ecommerce-api
 *
 * Key facts:
 * - All amounts are in BAISAS (1 OMR = 1000 baisas)
 * - UAT base: https://uatcheckout.thawani.om/api/v1
 * - Production base: https://checkout.thawani.om/api/v1
 * - Auth header: thawani-api-key: {secretKey}
 * - Redirect URL: https://[uat]checkout.thawani.om/pay/{session_id}?key={publishableKey}
 * - payment_status: "unpaid" | "paid" | "cancelled"
 */

// ─── Config (read at call time so live secrets take effect on first request) ───

function getMode(): "test" | "live" {
  return (process.env.THAWANI_MODE || "test") as "test" | "live";
}
function getSecretKey(): string { return process.env.THAWANI_SECRET_KEY || ""; }
function getPublishableKey(): string { return process.env.THAWANI_PUBLISHABLE_KEY || ""; }
function getApiBase(): string {
  return getMode() === "live"
    ? "https://checkout.thawani.om/api/v1"
    : "https://uatcheckout.thawani.om/api/v1";
}
function getCheckoutBase(): string {
  return getMode() === "live"
    ? "https://checkout.thawani.om"
    : "https://uatcheckout.thawani.om";
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ThawaniProduct {
  name: string;       // max 40 chars
  quantity: number;   // 1–100
  unit_amount: number; // in baisas (integer)
}

export interface CreateSessionInput {
  clientReferenceId: string;  // our order reference
  products: ThawaniProduct[];
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string | number>;
  expireInMinutes?: number;   // 30–10080, default 1440 (24h)
}

export interface ThawaniSessionData {
  session_id: string;
  client_reference_id: string;
  customer_id: string | null;
  products: ThawaniProduct[];
  total_amount: number;       // in baisas
  currency: string;
  success_url: string;
  cancel_url: string;
  payment_status: "unpaid" | "paid" | "cancelled";
  mode: string;
  invoice: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  expire_at: string;
}

export interface ThawaniApiResponse<T> {
  success: boolean;
  code: number;
  description: string;
  data: T;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Convert OMR decimal string/number to baisas integer (1 OMR = 1000 baisas) */
export function omrToBaisas(omr: string | number): number {
  const val = typeof omr === "string" ? parseFloat(omr) : omr;
  return Math.round(val * 1000);
}

/** Convert baisas integer to OMR decimal string */
export function baisasToOmr(baisas: number): string {
  return (baisas / 1000).toFixed(3);
}

/** Build the Thawani hosted checkout redirect URL */
export function buildCheckoutUrl(sessionId: string): string {
  return `${getCheckoutBase()}/pay/${sessionId}?key=${getPublishableKey()}`;
}

/** Truncate product name to Thawani's 40-char limit */
function truncateName(name: string): string {
  return name.length > 40 ? name.substring(0, 37) + "..." : name;
}

/** Check if Thawani is configured with real credentials */
export function isThawaniConfigured(): boolean {
  return Boolean(getSecretKey() && getPublishableKey());
}

export function getThawaniMode(): "test" | "live" {
  return getMode();
}

// ─── API Calls ────────────────────────────────────────────────────────────────

async function thawaniRequest<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  signal?: AbortSignal
): Promise<ThawaniApiResponse<T>> {
  const url = `${getApiBase()}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "thawani-api-key": getSecretKey(),
  };

  const res = await fetch(url, {
    method,
    headers,
    signal,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = (await res.json()) as ThawaniApiResponse<T>;

  if (!res.ok || !json.success) {
    const msg = json.description || `Thawani API error: HTTP ${res.status}`;
    console.error(`[Thawani] ${method} ${path} failed:`, json);
    throw new Error(msg);
  }

  return json;
}

/**
 * Create a Thawani checkout session.
 * Returns the session_id and the full redirect URL.
 */
export async function createThawaniSession(input: CreateSessionInput, signal?: AbortSignal): Promise<{
  sessionId: string;
  redirectUrl: string;
  totalBaisas: number;
}> {
  const products = input.products.map((p) => ({
    name: truncateName(p.name),
    quantity: p.quantity,
    unit_amount: p.unit_amount,
  }));

  const totalBaisas = products.reduce(
    (sum, p) => sum + p.unit_amount * p.quantity,
    0
  );

  // Thawani minimum is 100 baisas
  if (totalBaisas < 100) {
    throw new Error("Order total must be at least 0.100 OMR (100 baisas)");
  }

  const payload = {
    client_reference_id: input.clientReferenceId,
    mode: "payment",
    products,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    metadata: input.metadata || {},
    expire_in_minutes: input.expireInMinutes || 60,
  };

  console.log(`[Thawani] Creating session for order ${input.clientReferenceId} (${getMode()} mode)`);

  const response = await thawaniRequest<ThawaniSessionData>(
    "POST",
    "/checkout/session",
    payload,
    signal
  );

  const sessionId = response.data.session_id;
  const redirectUrl = buildCheckoutUrl(sessionId);

  console.log(`[Thawani] Session created: ${sessionId}`);

  return { sessionId, redirectUrl, totalBaisas };
}

/**
 * Retrieve a Thawani session by session_id.
 * Use this to verify payment status after redirect.
 */
export async function retrieveThawaniSession(
  sessionId: string
): Promise<ThawaniSessionData> {
  console.log(`[Thawani] Retrieving session: ${sessionId}`);
  const response = await thawaniRequest<ThawaniSessionData>(
    "GET",
    `/checkout/session/${encodeURIComponent(sessionId)}`
  );
  return response.data;
}

/**
 * Retrieve a Thawani session by client_reference_id (our order reference).
 * Useful as a fallback when session_id is not available.
 */
export async function retrieveThawaniSessionByReference(
  clientReferenceId: string
): Promise<ThawaniSessionData | null> {
  try {
    console.log(`[Thawani] Retrieving session by reference: ${clientReferenceId}`);
    const response = await thawaniRequest<ThawaniSessionData>(
      "GET",
      `/checkout/session/reference/${clientReferenceId}`
    );
    return response.data;
  } catch {
    return null;
  }
}

/**
 * Simulate a Thawani session for testing when no API key is configured.
 * Returns a fake session that can be used in development.
 */
export function createSimulatedSession(
  clientReferenceId: string,
  totalBaisas: number
): { sessionId: string; redirectUrl: string; totalBaisas: number } {
  if (process.env.NODE_ENV !== "test" || process.env.PAYMENT_SIMULATION_ENABLED !== "true" || getMode() !== "test" || process.env.VERCEL_ENV === "production") {
    throw new Error("Payment simulation requires explicit isolated-test authorisation");
  }
  const sessionId = `sim_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  // In simulation mode, redirect to our own success page directly
  const redirectUrl = `/payment/success?session_id=${sessionId}&simulated=true&ref=${clientReferenceId}`;
  console.log(`[Thawani] SIMULATED session: ${sessionId} for ${clientReferenceId}`);
  return { sessionId, redirectUrl, totalBaisas };
}
