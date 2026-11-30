import { useState } from "react";
import {
  RefreshCw,
  ShoppingBag,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  RotateCcw,
} from "lucide-react";
import Navigation from "../../components/Navigation";
import Footer from "../../components/Footer";
import { trpc } from "../../lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus = "pending" | "paid" | "cancelled" | "refunded";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  paid: {
    label: "Paid",
    className: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20",
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  pending: {
    label: "Pending",
    className: "bg-amber-500/15 text-amber-400 border border-amber-500/20",
    icon: <Clock className="w-3 h-3" />,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-white/10 text-white/40 border border-white/10",
    icon: <XCircle className="w-3 h-3" />,
  },
  refunded: {
    label: "Refunded",
    className: "bg-blue-500/15 text-blue-400 border border-blue-500/20",
    icon: <RotateCcw className="w-3 h-3" />,
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as OrderStatus] ?? STATUS_CONFIG.pending;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Re-check Button ──────────────────────────────────────────────────────────

function RecheckButton({ orderId, onDone }: { orderId: number; onDone: () => void }) {
  const [result, setResult] = useState<{ confirmed: boolean; paymentStatus: string | null } | null>(null);
  const utils = trpc.useUtils();

  const recheck = trpc.admin.recheckThawaniOrder.useMutation({
    onSuccess: (data) => {
      setResult(data);
      // Invalidate both lists so they refresh
      utils.admin.getRecentOrders.invalidate();
      utils.admin.getPendingOrders.invalidate();
      onDone();
    },
  });

  if (result) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
          result.confirmed
            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
            : "bg-white/10 text-white/50 border-white/10"
        }`}
      >
        {result.confirmed ? (
          <>
            <CheckCircle2 className="w-3 h-3" /> Confirmed paid
          </>
        ) : (
          <>
            <AlertCircle className="w-3 h-3" /> {result.paymentStatus}
          </>
        )}
      </span>
    );
  }

  return (
    <button
      onClick={() => recheck.mutate({ orderId })}
      disabled={recheck.isPending}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00b4d8]/10 hover:bg-[#00b4d8]/20 text-[#00b4d8] text-xs font-semibold border border-[#00b4d8]/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {recheck.isPending ? (
        <>
          <RefreshCw className="w-3 h-3 animate-spin" /> Checking…
        </>
      ) : (
        <>
          <RefreshCw className="w-3 h-3" /> Re-check with Thawani
        </>
      )}
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ViewMode = "all" | "pending";

export default function AdminOrders() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [search, setSearch] = useState("");

  // Auth guard
  if (isAuthenticated && (!user || user.role !== "admin")) {
    navigate("/");
    return null;
  }

  const {
    data: allOrders,
    isLoading: allLoading,
    refetch: refetchAll,
    isFetching: allFetching,
  } = trpc.admin.getRecentOrders.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin" && viewMode === "all",
    refetchInterval: 30_000,
  });

  const {
    data: pendingOrders,
    isLoading: pendingLoading,
    refetch: refetchPending,
    isFetching: pendingFetching,
  } = trpc.admin.getPendingOrders.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin" && viewMode === "pending",
    refetchInterval: 30_000,
  });

  const orders = viewMode === "all" ? allOrders : pendingOrders;
  const isLoading = viewMode === "all" ? allLoading : pendingLoading;
  const isFetching = viewMode === "all" ? allFetching : pendingFetching;
  const refetch = viewMode === "all" ? refetchAll : refetchPending;

  // Client-side search filter
  const filtered = (orders ?? []).filter((o) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (o.reference ?? "").toLowerCase().includes(q) ||
      (o.guestName ?? "").toLowerCase().includes(q) ||
      (o.guestEmail ?? "").toLowerCase().includes(q) ||
      (o.eventTitle ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Navigation />

      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Orders</h1>
            <p className="text-sm text-white/50 mt-1">
              {viewMode === "all"
                ? "Most recent 20 orders across all events"
                : "Pending orders older than 30 minutes — candidates for manual re-verification"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-white/70 border border-white/10 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-2 mb-6">
          <button
            onClick={() => setViewMode("all")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              viewMode === "all"
                ? "bg-white/10 text-white border-white/20"
                : "bg-transparent text-white/50 border-white/10 hover:bg-white/5"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            All Orders
          </button>
          <button
            onClick={() => setViewMode("pending")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              viewMode === "pending"
                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                : "bg-transparent text-white/50 border-white/10 hover:bg-white/5"
            }`}
          >
            <Filter className="w-4 h-4" />
            Pending &gt;30 min
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            type="text"
            placeholder="Search by reference, name, email or event…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-white/30 focus:outline-none focus:border-white/20 transition-colors"
          />
        </div>

        {/* Pending mode explanation */}
        {viewMode === "pending" && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-200/80 mb-6">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
            <div>
              <p className="font-semibold text-amber-300 mb-0.5">Polling-Based Reconciliation</p>
              <p>
                These orders were created more than 30 minutes ago and are still in{" "}
                <code className="bg-white/10 px-1 rounded">pending</code> status. This can happen
                when a customer paid but closed the browser before the success page loaded. Click{" "}
                <strong>Re-check with Thawani</strong> on any row to query Thawani's API directly
                using the stored session ID. If{" "}
                <code className="bg-white/10 px-1 rounded">payment_status === "paid"</code>, the
                order is confirmed and the ticket email is queued.
              </p>
            </div>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20 text-white/40">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            Loading orders…
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-white/30">
            <ShoppingBag className="w-10 h-10 mb-3" />
            <p className="text-sm">
              {viewMode === "pending"
                ? "No stuck pending orders — all good!"
                : "No orders found."}
            </p>
          </div>
        )}

        {/* Table */}
        {!isLoading && filtered.length > 0 && (
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02]">
                    <th className="text-left px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider">
                      Reference
                    </th>
                    <th className="text-left px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="text-left px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider hidden md:table-cell">
                      Event
                    </th>
                    <th className="text-right px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider">
                      Total
                    </th>
                    <th className="text-center px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider">
                      Status
                    </th>
                    <th className="text-left px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider hidden lg:table-cell">
                      Created
                    </th>
                    {viewMode === "pending" && (
                      <th className="text-center px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wider">
                        Action
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors"
                    >
                      {/* Reference */}
                      <td className="px-5 py-4">
                        <a
                          href={`/confirmation/${order.reference}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-[#00b4d8] hover:text-[#00c8f0] transition-colors"
                        >
                          {order.reference}
                        </a>
                      </td>

                      {/* Customer */}
                      <td className="px-5 py-4">
                        <div className="text-white/90 font-medium text-sm truncate max-w-[160px]">
                          {order.guestName ?? "—"}
                        </div>
                        <div className="text-white/40 text-xs truncate max-w-[160px]">
                          {order.guestEmail ?? ""}
                        </div>
                      </td>

                      {/* Event */}
                      <td className="px-5 py-4 hidden md:table-cell">
                        <span className="text-white/70 text-xs truncate max-w-[200px] block">
                          {order.eventTitle ?? "—"}
                        </span>
                      </td>

                      {/* Total */}
                      <td className="px-5 py-4 text-right">
                        <span className="text-white font-semibold">
                          {Number(order.total).toFixed(3)}
                        </span>
                        <span className="text-white/40 text-xs ml-1">OMR</span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4 text-center">
                        <StatusBadge status={(order as { status?: string | null }).status ?? "pending"} />
                      </td>

                      {/* Created */}
                      <td className="px-5 py-4 hidden lg:table-cell">
                        <span className="text-white/40 text-xs">{formatDate(order.createdAt)}</span>
                      </td>

                      {/* Re-check action (pending view only) */}
                      {viewMode === "pending" && (
                        <td className="px-5 py-4 text-center">
                          <RecheckButton
                            orderId={order.id}
                            onDone={() => {/* queries auto-invalidated */}}
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-white/5 text-xs text-white/30 flex items-center justify-between">
              <span>
                {filtered.length} order{filtered.length !== 1 ? "s" : ""}
                {viewMode === "all" ? " (most recent 20)" : " pending >30 min"}
              </span>
              <span>Auto-refreshes every 30 s</span>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
