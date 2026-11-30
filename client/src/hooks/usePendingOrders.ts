/**
 * usePendingOrders
 *
 * Reads the IndexedDB checkout queue and returns all pending/retrying/failed
 * orders. Polls every 5 s when offline and listens for SW postMessages so
 * the list updates in real-time when a background sync completes.
 */

import { useEffect, useState, useCallback } from "react";
import { getAllOrders, type PendingOrder } from "@/lib/checkoutQueue";
import { listenForSyncComplete } from "@/lib/syncRegistration";

export function usePendingOrders() {
  const [orders, setOrders] = useState<PendingOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const all = await getAllOrders();
      // Show pending, retrying, and recently-failed orders
      setOrders(all);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => { refresh(); }, [refresh]);

  // Poll every 5 s
  useEffect(() => {
    const id = setInterval(refresh, 5_000);
    return () => clearInterval(id);
  }, [refresh]);

  // Listen for SW sync completion
  useEffect(() => {
    const unsub = listenForSyncComplete(() => { refresh(); });
    return unsub;
  }, [refresh]);

  const pendingCount = orders.filter(
    (o) => o.status === "pending" || o.status === "retrying"
  ).length;

  return { orders, loading, refresh, pendingCount };
}
