/**
 * checkoutQueue.ts
 *
 * IndexedDB-backed queue for pending ticket purchase requests.
 * Used by the Background Sync flow: when a checkout fails due to network
 * issues the request is persisted here, and the service worker replays it
 * when connectivity is restored.
 *
 * DB: "oman-events-checkout-queue"  Store: "pending-orders"
 */

const DB_NAME    = "oman-events-checkout-queue";
const STORE_NAME = "pending-orders";
const DB_VERSION = 1;

export interface PendingOrder {
  id?: number;           // auto-incremented IDB key
  enqueuedAt: number;    // Unix ms timestamp
  retries: number;       // how many times the SW has tried
  status: "pending" | "retrying" | "failed";
  /** Serialised tRPC input for checkout.createOrder */
  payload: {
    eventId: number;
    eventTitle: string;
    eventSlug: string;
    items: { tierId: number; quantity: number }[];
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    promoCode?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    /** The JWT session cookie value so the SW can authenticate */
    sessionToken?: string;
  };
  /** Set after a successful replay */
  result?: { orderId: number; reference: string };
  errorMessage?: string;
}

// ─── Open / initialise DB ─────────────────────────────────────────────────────
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

// ─── Enqueue a new pending order ─────────────────────────────────────────────
export async function enqueueOrder(
  payload: PendingOrder["payload"]
): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const entry: PendingOrder = {
      enqueuedAt: Date.now(),
      retries: 0,
      status: "pending",
      payload,
    };
    const req = store.add(entry);
    req.onsuccess = () => resolve(req.result as number);
    req.onerror   = () => reject(req.error);
  });
}

// ─── List all pending / retrying orders ──────────────────────────────────────
export async function listPendingOrders(): Promise<PendingOrder[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req   = store.getAll();
    req.onsuccess = () =>
      resolve(
        (req.result as PendingOrder[]).filter(
          (o) => o.status === "pending" || o.status === "retrying"
        )
      );
    req.onerror = () => reject(req.error);
  });
}

// ─── Get all orders (including failed / completed) ───────────────────────────
export async function getAllOrders(): Promise<PendingOrder[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req   = store.getAll();
    req.onsuccess = () => resolve(req.result as PendingOrder[]);
    req.onerror   = () => reject(req.error);
  });
}

// ─── Update an existing order record ─────────────────────────────────────────
export async function updateOrder(order: PendingOrder): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req   = store.put(order);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

// ─── Remove a completed / permanently-failed order ───────────────────────────
export async function removeOrder(id: number): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req   = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

// ─── Count pending orders (for badge / banner) ───────────────────────────────
export async function countPendingOrders(): Promise<number> {
  return (await listPendingOrders()).length;
}
