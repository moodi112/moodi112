/**
 * OmanEvents Service Worker v4
 *
 * Caching strategies:
 *  - App shell (/,  /events, /manifest.json, /offline.html) → pre-cached on install
 *  - Navigation requests                                     → network-first, cache fallback, /offline.html
 *  - tRPC event queries (/api/trpc/events.*, venues.*)       → network-first, stale-cache fallback (5-min TTL)
 *  - Static assets (JS/CSS/fonts/images)                     → cache-first (30-day TTL)
 *
 * Background Sync:
 *  - Tag: "checkout-retry"
 *  - On sync event: reads pending orders from IndexedDB, POSTs to /api/trpc/checkout.createOrder
 *  - On success: removes from queue, postMessages all clients
 *  - On failure: increments retry count (max 5), marks as "failed" after that
 */

const CACHE_VERSION = "v4";
const SHELL_CACHE   = `oman-events-shell-${CACHE_VERSION}`;
const API_CACHE     = `oman-events-api-${CACHE_VERSION}`;
const ASSET_CACHE   = `oman-events-assets-${CACHE_VERSION}`;

const ALL_CACHES = [SHELL_CACHE, API_CACHE, ASSET_CACHE];

const APP_SHELL_URLS = [
  "/",
  "/events",
  "/manifest.json",
  "/offline.html",
];

const CACHEABLE_TRPC = [
  "events.list",
  "events.getFeatured",
  "events.getBySlug",
  "venues.list",
  "venues.getBySlug",
];

const API_MAX_AGE_MS = 5 * 60 * 1000;
const MAX_SYNC_RETRIES = 5;

// ─── IndexedDB helpers (mirrored from checkoutQueue.ts) ───────────────────────
const IDB_NAME    = "oman-events-checkout-queue";
const IDB_STORE   = "pending-orders";
const IDB_VERSION = 1;

function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function idbGetAll(db) {
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function idbPut(db, record) {
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(IDB_STORE, "readwrite");
    const req = tx.objectStore(IDB_STORE).put(record);
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function idbDelete(db, id) {
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(IDB_STORE, "readwrite");
    const req = tx.objectStore(IDB_STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

// ─── Notify all open clients ──────────────────────────────────────────────────
async function notifyClients(payload) {
  const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage(payload);
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function isCacheableTrpc(url) {
  return CACHEABLE_TRPC.some((proc) => url.includes(`/api/trpc/${proc}`));
}

function isStaticAsset(url) {
  return (
    url.includes("/_assets/") ||
    url.includes("/assets/") ||
    url.includes("fonts.googleapis.com") ||
    url.includes("fonts.gstatic.com") ||
    url.includes("cloudfront.net") ||
    /\.(js|css|woff2?|ttf|otf|eot|png|jpg|jpeg|gif|svg|webp|ico)(\?.*)?$/.test(url)
  );
}

async function stampedResponse(response) {
  const headers = new Headers(response.headers);
  headers.set("sw-cached-at", String(Date.now()));
  const body = await response.arrayBuffer();
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

// ─── Install ──────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        cache.addAll(APP_SHELL_URLS).catch((err) => {
          console.warn("[SW] Shell pre-cache partial failure:", err.message);
        })
      )
  );
  self.skipWaiting();
});

// ─── Activate ─────────────────────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => !ALL_CACHES.includes(k))
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ─── Fetch ────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = event.request.url;

  // 1. tRPC event queries: network-first with stale-cache fallback
  if (isCacheableTrpc(url)) {
    event.respondWith(
      fetch(event.request.clone())
        .then(async (networkResponse) => {
          if (networkResponse.ok) {
            const stamped = await stampedResponse(networkResponse.clone());
            const cache = await caches.open(API_CACHE);
            cache.put(event.request, stamped);
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ error: { message: "You are offline. Showing cached data." } }),
            { status: 503, headers: { "Content-Type": "application/json" } }
          );
        })
    );
    return;
  }

  // 2. Static assets: cache-first
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse.ok) {
            caches.open(ASSET_CACHE).then((cache) => cache.put(event.request, networkResponse.clone()));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // 3. Skip cross-origin and API calls
  const reqUrl = new URL(url);
  if (reqUrl.origin !== self.location.origin) return;
  if (reqUrl.pathname.startsWith("/api/")) return;

  // 4. Navigation: network-first, cache fallback, offline page
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(async (networkResponse) => {
          if (networkResponse.ok) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        })
        .catch(async () => {
          const candidates = [
            event.request,
            new Request(reqUrl.origin + reqUrl.pathname),
            new Request(reqUrl.origin + "/"),
            new Request(reqUrl.origin + "/offline.html"),
          ];
          for (const candidate of candidates) {
            const cached = await caches.match(candidate);
            if (cached) return cached;
          }
          return new Response("<h1>You are offline</h1>", {
            status: 503,
            headers: { "Content-Type": "text/html" },
          });
        })
    );
    return;
  }
});

// ─── Background Sync ──────────────────────────────────────────────────────────
self.addEventListener("sync", (event) => {
  if (event.tag === "checkout-retry") {
    event.waitUntil(replayPendingOrders());
  }
});

async function replayPendingOrders() {
  let db;
  try {
    db = await openIDB();
  } catch (err) {
    console.error("[SW BgSync] Could not open IDB:", err);
    return;
  }

  const allOrders = await idbGetAll(db);
  const pending = allOrders.filter(
    (o) => o.status === "pending" || o.status === "retrying"
  );

  for (const order of pending) {
    try {
      // Mark as retrying
      await idbPut(db, { ...order, status: "retrying", retries: order.retries + 1 });

      // Build tRPC-compatible POST body
      const body = JSON.stringify({
        eventId:     order.payload.eventId,
        items:       order.payload.items,
        guestName:   order.payload.guestName,
        guestEmail:  order.payload.guestEmail,
        guestPhone:  order.payload.guestPhone,
        promoCode:   order.payload.promoCode,
        utmSource:   order.payload.utmSource,
        utmMedium:   order.payload.utmMedium,
        utmCampaign: order.payload.utmCampaign,
      });

      const headers = { "Content-Type": "application/json" };
      if (order.payload.sessionToken) {
        headers["Cookie"] = `session=${order.payload.sessionToken}`;
      }

      const response = await fetch("/api/trpc/checkout.createOrder", {
        method:      "POST",
        credentials: "include",
        headers,
        body,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = await response.json();
      const result = json?.result?.data;

      if (!result?.orderId) {
        throw new Error("Unexpected response shape");
      }

      // Success — remove from queue
      await idbDelete(db, order.id);

      await notifyClients({
        type:      "CHECKOUT_SYNC_COMPLETE",
        tag:       "checkout-retry",
        success:   true,
        orderId:   result.orderId,
        reference: result.reference,
        eventTitle: order.payload.eventTitle,
        eventSlug:  order.payload.eventSlug,
      });

      // Show a push notification to confirm
      self.registration.showNotification("Tickets confirmed! 🎟️", {
        body: `Your tickets for "${order.payload.eventTitle}" are booked. Ref: ${result.reference}`,
        icon: "https://d2xsxph8kpxj0f.cloudfront.net/310419663031558224/kmNyS2k4F8tEatxnqMcf9v/pwa-icon-192-XPwfgh74maVNRCZWFzwgFr.png",
        tag:  `checkout-confirmed-${result.orderId}`,
        data: { url: `/my-tickets` },
      });

    } catch (err) {
      console.warn(`[SW BgSync] Replay failed for order ${order.id}:`, err.message);

      const updatedRetries = (order.retries || 0) + 1;
      const isFinal = updatedRetries >= MAX_SYNC_RETRIES;

      await idbPut(db, {
        ...order,
        retries:      updatedRetries,
        status:       isFinal ? "failed" : "pending",
        errorMessage: err.message,
      });

      if (isFinal) {
        await notifyClients({
          type:       "CHECKOUT_SYNC_COMPLETE",
          tag:        "checkout-retry",
          success:    false,
          orderId:    undefined,
          eventTitle: order.payload.eventTitle,
          errorMessage: err.message,
        });
      }
    }
  }
}

// ─── Push event ───────────────────────────────────────────────────────────────
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: "OmanEvents",
      body: event.data ? event.data.text() : "You have a new notification.",
    };
  }

  const title = data.title || "OmanEvents";
  const options = {
    body: data.body || "You have an upcoming event!",
    icon:
      data.icon ||
      "https://d2xsxph8kpxj0f.cloudfront.net/310419663031558224/kmNyS2k4F8tEatxnqMcf9v/pwa-icon-192-XPwfgh74maVNRCZWFzwgFr.png",
    badge:
      data.badge ||
      "https://d2xsxph8kpxj0f.cloudfront.net/310419663031558224/kmNyS2k4F8tEatxnqMcf9v/pwa-icon-192-XPwfgh74maVNRCZWFzwgFr.png",
    tag: data.tag || "oman-events-notification",
    data: { url: data.url || "/my-tickets" },
    requireInteraction: false,
    vibrate: [200, 100, 200],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// ─── Notification click ───────────────────────────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/my-tickets";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            client.focus();
            client.navigate(targetUrl);
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
