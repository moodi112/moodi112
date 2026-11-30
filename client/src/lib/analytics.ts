/**
 * Oman Events — Analytics Integration
 * Covers: GA4, Meta Pixel (CAPI-ready), TikTok Pixel, UTM tracking
 */

// ─── UTM Tracking ─────────────────────────────────────────────────────────────

export interface UTMParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
}

export function captureUTM(): UTMParams {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const utm: UTMParams = {};
  const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
  for (const key of keys) {
    const val = params.get(key);
    if (val) utm[key] = val;
  }
  // Persist to sessionStorage so UTMs survive navigation
  if (Object.keys(utm).length > 0) {
    sessionStorage.setItem("oe_utm", JSON.stringify(utm));
  }
  return utm;
}

export function getStoredUTM(): UTMParams {
  if (typeof window === "undefined") return {};
  try {
    const stored = sessionStorage.getItem("oe_utm");
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

// ─── GA4 ──────────────────────────────────────────────────────────────────────

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
    fbq?: (...args: any[]) => void;
    ttq?: { track: (event: string, params?: any) => void; identify: (params: any) => void };
  }
}

function gtag(...args: any[]) {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag(...args);
  }
}

export function ga4ViewEvent(params: {
  event_id: string | number;
  event_name: string;
  event_category: string;
  price_from: number;
  currency?: string;
}) {
  gtag("event", "view_item", {
    currency: params.currency ?? "OMR",
    value: params.price_from,
    items: [{
      item_id: String(params.event_id),
      item_name: params.event_name,
      item_category: params.event_category,
      price: params.price_from,
    }],
    ...getStoredUTM(),
  });
}

export function ga4AddToCart(params: {
  event_id: string | number;
  event_name: string;
  tier_name: string;
  price: number;
  quantity: number;
  currency?: string;
}) {
  gtag("event", "add_to_cart", {
    currency: params.currency ?? "OMR",
    value: params.price * params.quantity,
    items: [{
      item_id: String(params.event_id),
      item_name: params.event_name,
      item_variant: params.tier_name,
      price: params.price,
      quantity: params.quantity,
    }],
    ...getStoredUTM(),
  });
}

export function ga4BeginCheckout(params: {
  event_id: string | number;
  event_name: string;
  total: number;
  items: Array<{ tier_name: string; price: number; quantity: number }>;
  currency?: string;
}) {
  gtag("event", "begin_checkout", {
    currency: params.currency ?? "OMR",
    value: params.total,
    items: params.items.map((item) => ({
      item_id: String(params.event_id),
      item_name: params.event_name,
      item_variant: item.tier_name,
      price: item.price,
      quantity: item.quantity,
    })),
    ...getStoredUTM(),
  });
}

export function ga4Purchase(params: {
  transaction_id: string;
  event_id: string | number;
  event_name: string;
  total: number;
  items: Array<{ tier_name: string; price: number; quantity: number }>;
  currency?: string;
}) {
  gtag("event", "purchase", {
    transaction_id: params.transaction_id,
    currency: params.currency ?? "OMR",
    value: params.total,
    items: params.items.map((item) => ({
      item_id: String(params.event_id),
      item_name: params.event_name,
      item_variant: item.tier_name,
      price: item.price,
      quantity: item.quantity,
    })),
    ...getStoredUTM(),
  });
}

// ─── Meta Pixel ───────────────────────────────────────────────────────────────

function fbq(...args: any[]) {
  if (typeof window !== "undefined" && window.fbq) {
    window.fbq(...args);
  }
}

export function metaViewContent(params: {
  content_ids: string[];
  content_name: string;
  content_category: string;
  value: number;
  currency?: string;
}) {
  fbq("track", "ViewContent", {
    content_ids: params.content_ids,
    content_name: params.content_name,
    content_category: params.content_category,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

export function metaAddToCart(params: {
  content_ids: string[];
  content_name: string;
  value: number;
  currency?: string;
}) {
  fbq("track", "AddToCart", {
    content_ids: params.content_ids,
    content_name: params.content_name,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

export function metaInitiateCheckout(params: {
  content_ids: string[];
  num_items: number;
  value: number;
  currency?: string;
}) {
  fbq("track", "InitiateCheckout", {
    content_ids: params.content_ids,
    num_items: params.num_items,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

export function metaPurchase(params: {
  content_ids: string[];
  value: number;
  currency?: string;
}) {
  fbq("track", "Purchase", {
    content_ids: params.content_ids,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

// ─── TikTok Pixel ─────────────────────────────────────────────────────────────

function ttq(event: string, params?: any) {
  if (typeof window !== "undefined" && window.ttq) {
    window.ttq.track(event, params);
  }
}

export function tiktokViewContent(params: {
  content_id: string;
  content_name: string;
  content_category: string;
  value: number;
  currency?: string;
}) {
  ttq("ViewContent", {
    content_id: params.content_id,
    content_name: params.content_name,
    content_category: params.content_category,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

export function tiktokAddToCart(params: {
  content_id: string;
  content_name: string;
  value: number;
  currency?: string;
}) {
  ttq("AddToCart", {
    content_id: params.content_id,
    content_name: params.content_name,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

export function tiktokInitiateCheckout(params: {
  content_id: string;
  value: number;
  currency?: string;
}) {
  ttq("InitiateCheckout", {
    content_id: params.content_id,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

export function tiktokCompletePayment(params: {
  content_id: string;
  value: number;
  currency?: string;
}) {
  ttq("CompletePayment", {
    content_id: params.content_id,
    value: params.value,
    currency: params.currency ?? "OMR",
  });
}

// ─── Combined Funnel Events ────────────────────────────────────────────────────

export function trackViewEvent(params: {
  event_id: string | number;
  event_name: string;
  event_category: string;
  price_from: number;
}) {
  ga4ViewEvent(params);
  metaViewContent({
    content_ids: [String(params.event_id)],
    content_name: params.event_name,
    content_category: params.event_category,
    value: params.price_from,
  });
  tiktokViewContent({
    content_id: String(params.event_id),
    content_name: params.event_name,
    content_category: params.event_category,
    value: params.price_from,
  });
}

export function trackAddToCart(params: {
  event_id: string | number;
  event_name: string;
  tier_name: string;
  price: number;
  quantity: number;
}) {
  ga4AddToCart(params);
  metaAddToCart({
    content_ids: [String(params.event_id)],
    content_name: params.event_name,
    value: params.price * params.quantity,
  });
  tiktokAddToCart({
    content_id: String(params.event_id),
    content_name: params.event_name,
    value: params.price * params.quantity,
  });
}

export function trackBeginCheckout(params: {
  event_id: string | number;
  event_name: string;
  total: number;
  num_items: number;
  items: Array<{ tier_name: string; price: number; quantity: number }>;
}) {
  ga4BeginCheckout({ ...params });
  metaInitiateCheckout({
    content_ids: [String(params.event_id)],
    num_items: params.num_items,
    value: params.total,
  });
  tiktokInitiateCheckout({
    content_id: String(params.event_id),
    value: params.total,
  });
}

export function trackPurchase(params: {
  transaction_id: string;
  event_id: string | number;
  event_name: string;
  total: number;
  items: Array<{ tier_name: string; price: number; quantity: number }>;
}) {
  ga4Purchase(params);
  metaPurchase({
    content_ids: [String(params.event_id)],
    value: params.total,
  });
  tiktokCompletePayment({
    content_id: String(params.event_id),
    value: params.total,
  });
}
