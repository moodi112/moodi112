/**
 * SyncStatusBanner
 *
 * A global sticky banner that surfaces background-sync state to the user:
 *  - "Queued"    — checkout is saved locally, waiting for connectivity
 *  - "Retrying"  — service worker is attempting to replay the order
 *  - "Confirmed" — order was successfully created after reconnection
 *  - "Failed"    — max retries exceeded, user must try again manually
 *
 * Listens to:
 *  1. navigator.serviceWorker postMessage (CHECKOUT_SYNC_COMPLETE)
 *  2. window online/offline events
 *  3. Polls IndexedDB every 5 s when offline to reflect retry count changes
 */

import { useEffect, useState, useCallback } from "react";
import { CheckCircle, Clock, RefreshCw, WifiOff, XCircle } from "lucide-react";
import { toast } from "sonner";
import { listPendingOrders, type PendingOrder } from "@/lib/checkoutQueue";
import { listenForSyncComplete } from "@/lib/syncRegistration";
import { Link } from "wouter";

type BannerState =
  | { kind: "hidden" }
  | { kind: "queued";    count: number }
  | { kind: "retrying";  count: number }
  | { kind: "confirmed"; eventTitle: string; reference: string; eventSlug: string }
  | { kind: "failed";    eventTitle: string };

export default function SyncStatusBanner() {
  const [state, setState] = useState<BannerState>({ kind: "hidden" });
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // ── Refresh pending count from IDB ────────────────────────────────────────
  const refreshPending = useCallback(async () => {
    try {
      const pending = await listPendingOrders();
      if (pending.length === 0) {
        setState((prev) =>
          prev.kind === "queued" || prev.kind === "retrying"
            ? { kind: "hidden" }
            : prev
        );
        return;
      }
      const retrying = pending.filter((o) => o.status === "retrying");
      setState({
        kind:  retrying.length > 0 ? "retrying" : "queued",
        count: pending.length,
      });
    } catch {
      // IDB not available (e.g. private browsing in some browsers)
    }
  }, []);

  // ── Online / offline ───────────────────────────────────────────────────────
  useEffect(() => {
    const goOffline = () => { setIsOffline(true);  refreshPending(); };
    const goOnline  = () => { setIsOffline(false); refreshPending(); };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online",  goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online",  goOnline);
    };
  }, [refreshPending]);

  // ── Poll while offline ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOffline) return;
    const id = setInterval(refreshPending, 5_000);
    return () => clearInterval(id);
  }, [isOffline, refreshPending]);

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => { refreshPending(); }, [refreshPending]);

  // ── Listen for SW postMessage ──────────────────────────────────────────────
  useEffect(() => {
    const unsub = listenForSyncComplete((event) => {
      if (event.success && event.orderId) {
        setState({
          kind:       "confirmed",
          eventTitle: event.eventTitle || "your event",
          reference:  event.reference  || "",
          eventSlug:  event.eventSlug  || "",
        });
        toast.success(`Tickets confirmed! Ref: ${event.reference}`);
        // Auto-hide after 12 s
        setTimeout(() => setState({ kind: "hidden" }), 12_000);
      } else if (!event.success) {
        setState({
          kind:       "failed",
          eventTitle: event.eventTitle || "your event",
        });
        toast.error("Could not complete your ticket purchase. Please try again.");
        setTimeout(() => setState({ kind: "hidden" }), 15_000);
      }
      refreshPending();
    });
    return unsub;
  }, [refreshPending]);

  if (state.kind === "hidden") return null;

  // ── Render ─────────────────────────────────────────────────────────────────
  const configs: Record<
    Exclude<BannerState["kind"], "hidden">,
    { bg: string; icon: React.ReactNode; text: React.ReactNode }
  > = {
    queued: {
      bg:   "bg-yellow-500/90 text-black",
      icon: <Clock className="w-4 h-4 shrink-0" />,
      text: (
        <>
          <strong>{state.kind === "queued" ? state.count : 0}</strong> ticket order
          {(state.kind === "queued" ? state.count : 0) !== 1 ? "s" : ""} queued — will complete when you&apos;re back online.
        </>
      ),
    },
    retrying: {
      bg:   "bg-blue-500/90 text-white",
      icon: <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />,
      text: (
        <>
          Retrying{" "}
          <strong>{state.kind === "retrying" ? state.count : 0}</strong> queued order
          {(state.kind === "retrying" ? state.count : 0) !== 1 ? "s" : ""}…
        </>
      ),
    },
    confirmed: {
      bg:   "bg-emerald-600/90 text-white",
      icon: <CheckCircle className="w-4 h-4 shrink-0" />,
      text: (
        <>
          Tickets confirmed for &ldquo;{state.kind === "confirmed" ? state.eventTitle : ""}&rdquo;!{" "}
          <Link
            href={state.kind === "confirmed" ? `/my-tickets` : "/my-tickets"}
            className="underline font-bold"
          >
            View tickets →
          </Link>
        </>
      ),
    },
    failed: {
      bg:   "bg-red-600/90 text-white",
      icon: <XCircle className="w-4 h-4 shrink-0" />,
      text: (
        <>
          Could not complete purchase for &ldquo;{state.kind === "failed" ? state.eventTitle : ""}&rdquo;.{" "}
          <Link href="/events" className="underline font-bold">
            Try again →
          </Link>
        </>
      ),
    },
  };

  const cfg = configs[state.kind];

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-[70] flex items-center justify-center gap-2 text-xs font-semibold py-1.5 px-4 backdrop-blur-sm ${cfg.bg}`}
    >
      {cfg.icon}
      <span>{cfg.text}</span>
      <button
        onClick={() => setState({ kind: "hidden" })}
        className="ml-2 opacity-70 hover:opacity-100 transition-opacity"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
