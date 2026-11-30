/**
 * syncRegistration.ts
 *
 * Registers a Background Sync tag with the service worker so it can replay
 * queued checkout requests when connectivity is restored.
 *
 * Falls back gracefully when the Background Sync API is not available
 * (e.g. Firefox, Safari, or non-HTTPS contexts) — the queue is still
 * persisted in IndexedDB and the UI will retry on the next page load.
 */

export const CHECKOUT_SYNC_TAG = "checkout-retry";

/**
 * Ask the service worker to schedule a background sync.
 * Returns `true` if the sync was registered, `false` if unsupported.
 */
export async function registerCheckoutSync(): Promise<boolean> {
  try {
    if (!("serviceWorker" in navigator)) return false;
    const registration = await navigator.serviceWorker.ready;
    // Background Sync API — not available in all browsers
    if (!("sync" in registration)) return false;
    // @ts-expect-error — SyncManager is not yet in all TS lib definitions
    await registration.sync.register(CHECKOUT_SYNC_TAG);
    return true;
  } catch (err) {
    console.warn("[BgSync] Could not register sync:", err);
    return false;
  }
}

/**
 * Notify all open clients (tabs) that a sync event completed so they can
 * refresh their pending-order state.
 * Called from the service worker via postMessage.
 */
export function listenForSyncComplete(
  callback: (event: {
    tag: string;
    success: boolean;
    orderId?: number;
    reference?: string;
    eventTitle?: string;
    eventSlug?: string;
    errorMessage?: string;
  }) => void
): () => void {
  if (!("serviceWorker" in navigator)) return () => {};

  const handler = (event: MessageEvent) => {
    if (event.data?.type === "CHECKOUT_SYNC_COMPLETE") {
      callback(event.data);
    }
  };

  navigator.serviceWorker.addEventListener("message", handler);
  return () => navigator.serviceWorker.removeEventListener("message", handler);
}
