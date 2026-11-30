import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  RefreshCw,
  DollarSign,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  X,
  Ticket,
  User,
  Hash,
  CreditCard,
  Calendar,
  Mail,
  Phone,
  QrCode,
  Copy,
  Check,
} from "lucide-react";
import Navigation from "../../components/Navigation";
import Footer from "../../components/Footer";
import { trpc } from "../../lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";

const PAGE_SIZE = 50;

/** Local (non-PayPal) currency used for order totals and ticket prices. */
const LOCAL_CURRENCY = "OMR";

/**
 * Resolve the correct PayPal activity URL based on the current mode.
 * Set VITE_PAYPAL_MODE=live in your environment to point to the live dashboard.
 */
const PAYPAL_DASHBOARD_BASE =
  import.meta.env.VITE_PAYPAL_MODE === "live"
    ? "https://www.paypal.com/activity/payment"
    : "https://www.sandbox.paypal.com/activity/payment";

type StatusFilter = "created" | "approved" | "captured" | "failed" | "cancelled" | undefined;

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  captured: {
    label: "Captured",
    className: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20",
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  created: {
    label: "Created",
    className: "bg-blue-500/15 text-blue-400 border border-blue-500/20",
    icon: <Clock className="w-3 h-3" />,
  },
  approved: {
    label: "Approved",
    className: "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20",
    icon: <AlertCircle className="w-3 h-3" />,
  },
  failed: {
    label: "Failed",
    className: "bg-red-500/15 text-red-400 border border-red-500/20",
    icon: <XCircle className="w-3 h-3" />,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-white/10 text-white/40 border border-white/10",
    icon: <XCircle className="w-3 h-3" />,
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.created;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}>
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

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="ml-1.5 p-0.5 rounded text-white/30 hover:text-white/70 transition-colors"
      title="Copy"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

// ── Detail Panel ─────────────────────────────────────────────────────────────
function DetailPanel({
  paypalOrderId,
  onClose,
}: {
  paypalOrderId: string;
  onClose: () => void;
}) {
  const { data, isLoading } = trpc.admin.getPayPalOrderDetail.useQuery(
    { paypalOrderId },
    { enabled: !!paypalOrderId }
  );

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const row = data?.paypalRow;
  const items = data?.orderItems ?? [];
  const atts = data?.attendees ?? [];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-[520px] bg-[#0f0f1a] border-l border-white/10 z-50 flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-right duration-300">
        {/* Panel header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8 bg-[#0a0a0f]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#009cde]/15 flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-[#009cde]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Transaction Detail</h2>
              {row && (
                <p className="text-white/35 text-xs font-mono mt-0.5">
                  {row.paypalOrderId.slice(0, 20)}…
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/8 text-white/40 hover:text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-white/30">
              <RefreshCw className="w-6 h-6 animate-spin mb-3" />
              <p className="text-sm">Loading transaction…</p>
            </div>
          ) : !row ? (
            <div className="flex flex-col items-center justify-center py-20 text-white/30">
              <XCircle className="w-8 h-8 mb-3" />
              <p className="text-sm">Transaction not found.</p>
            </div>
          ) : (
            <>
              {/* Status + amounts hero */}
              <div className="rounded-xl bg-white/4 border border-white/8 p-5">
                <div className="flex items-start justify-between mb-4">
                  <StatusBadge status={row.status} />
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">
                      ${Number(row.amount).toFixed(2)}{" "}
                      <span className="text-sm text-white/40 font-normal">{row.currency}</span>
                    </div>
                    {row.orderTotal && (
                      <div className="text-white/40 text-xs mt-0.5">
                        ≈ {Number(row.orderTotal).toFixed(3)} {LOCAL_CURRENCY}
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-white/35 mb-0.5">Created</div>
                    <div className="text-white/70">{formatDate(row.createdAt)}</div>
                  </div>
                  {row.capturedAt && (
                    <div>
                      <div className="text-white/35 mb-0.5">Captured</div>
                      <div className="text-emerald-400">{formatDate(row.capturedAt)}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* IDs section */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider flex items-center gap-2">
                  <Hash className="w-3 h-3" /> Identifiers
                </h3>
                <div className="rounded-xl bg-white/3 border border-white/6 divide-y divide-white/5">
                  {[
                    { label: "PayPal Order ID", value: row.paypalOrderId, link: `${PAYPAL_DASHBOARD_BASE}/${row.paypalOrderId}` },
                    { label: "Capture ID", value: row.captureId ?? null },
                    { label: "Order Reference", value: row.orderReference ?? null, link: row.orderReference ? `/confirmation/${row.orderReference}` : undefined },
                  ].map(({ label, value, link }) => (
                    <div key={label} className="px-4 py-3 flex items-center justify-between gap-3">
                      <span className="text-white/35 text-xs shrink-0">{label}</span>
                      {value ? (
                        <div className="flex items-center gap-1 min-w-0">
                          {link ? (
                            <a
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-xs text-[#009cde] hover:text-[#00b4f5] truncate flex items-center gap-1"
                            >
                              {value.length > 22 ? `${value.slice(0, 22)}…` : value}
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                            </a>
                          ) : (
                            <span className="font-mono text-xs text-white/60 truncate">{value.length > 22 ? `${value.slice(0, 22)}…` : value}</span>
                          )}
                          <CopyButton value={value} />
                        </div>
                      ) : (
                        <span className="text-white/20 text-xs">—</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Buyer section */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-3 h-3" /> Buyer
                </h3>
                <div className="rounded-xl bg-white/3 border border-white/6 divide-y divide-white/5">
                  {[
                    { icon: <User className="w-3.5 h-3.5" />, label: "Name", value: row.guestName },
                    { icon: <Mail className="w-3.5 h-3.5" />, label: "Email", value: row.guestEmail },
                    { icon: <Calendar className="w-3.5 h-3.5" />, label: "Event", value: row.eventTitle },
                  ].map(({ icon, label, value }) => (
                    <div key={label} className="px-4 py-3 flex items-center gap-3">
                      <span className="text-white/25 shrink-0">{icon}</span>
                      <span className="text-white/35 text-xs w-14 shrink-0">{label}</span>
                      <span className="text-white/80 text-xs truncate">{value ?? "—"}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ticket breakdown */}
              {items.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider flex items-center gap-2">
                    <Ticket className="w-3 h-3" /> Ticket Breakdown
                  </h3>
                  <div className="rounded-xl bg-white/3 border border-white/6 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-white/6 bg-white/2">
                          <th className="text-left px-4 py-2.5 text-white/35 font-medium">Tier</th>
                          <th className="text-center px-3 py-2.5 text-white/35 font-medium">Qty</th>
                          <th className="text-right px-4 py-2.5 text-white/35 font-medium">Unit</th>
                          <th className="text-right px-4 py-2.5 text-white/35 font-medium">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr key={item.id} className="border-b border-white/4 last:border-0">
                            <td className="px-4 py-3 text-white/80 font-medium">
                              {item.tierName ?? `Tier #${item.tierId}`}
                            </td>
                            <td className="px-3 py-3 text-center text-white/60">{item.quantity}</td>
                            <td className="px-4 py-3 text-right text-white/60">
                              {Number(item.unitPrice) === 0 ? (
                                <span className="text-emerald-400">Free</span>
                              ) : (
                                `${Number(item.unitPrice).toFixed(3)} ${LOCAL_CURRENCY}`
                              )}
                            </td>
                            <td className="px-4 py-3 text-right text-white font-semibold">
                              {Number(item.subtotal) === 0 ? (
                                <span className="text-emerald-400">Free</span>
                              ) : (
                                `${Number(item.subtotal).toFixed(3)} ${LOCAL_CURRENCY}`
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-white/3 border-t border-white/8">
                          <td colSpan={3} className="px-4 py-3 text-white/40 text-xs font-medium">Total</td>
                          <td className="px-4 py-3 text-right text-white font-bold">
                            {row.orderTotal ? `${Number(row.orderTotal).toFixed(3)} ${LOCAL_CURRENCY}` : "—"}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Attendees */}
              {atts.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider flex items-center gap-2">
                    <QrCode className="w-3 h-3" /> Attendees ({atts.length})
                  </h3>
                  <div className="space-y-2">
                    {atts.map((att, i) => (
                      <div
                        key={att.id}
                        className="rounded-xl bg-white/3 border border-white/6 px-4 py-3 flex items-center gap-3"
                      >
                        <div className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-white/40 text-xs font-bold shrink-0">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-white/80 text-xs font-medium truncate">
                            {att.name ?? att.email ?? "Guest"}
                          </div>
                          {att.email && att.name && (
                            <div className="text-white/35 text-xs truncate flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3" />
                              {att.email}
                            </div>
                          )}
                          <div className="text-white/25 text-xs font-mono mt-0.5 truncate">
                            QR: {att.qrCode.slice(0, 16)}…
                          </div>
                        </div>
                        <div className="shrink-0">
                          {att.checkedIn ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 text-xs">
                              <CheckCircle2 className="w-3 h-3" />
                              Checked In
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/8 text-white/30 text-xs">
                              <Clock className="w-3 h-3" />
                              Pending
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PayPal sandbox link */}
              <div className="pt-2 pb-1">
                <a
                  href={`${PAYPAL_DASHBOARD_BASE}/${row.paypalOrderId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#009cde]/10 hover:bg-[#009cde]/20 border border-[#009cde]/20 text-[#009cde] text-sm font-medium transition-all"
                >
                  <CreditCard className="w-4 h-4" />
                  View in PayPal Dashboard
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ── CSV Export ───────────────────────────────────────────────────────────────
function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // Wrap in quotes if the value contains commas, quotes, or newlines
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvBlob(rows: Array<{
  paypalOrderId: string;
  status: string;
  amount: string | number;
  currency: string;
  orderTotal?: string | number | null;
  captureId?: string | null;
  orderReference?: string | null;
  guestName?: string | null;
  guestEmail?: string | null;
  eventTitle?: string | null;
  createdAt: Date | string;
  capturedAt?: Date | string | null;
}>): Blob {
  const headers = [
    "PayPal Order ID",
    "Status",
    `Amount (USD)`,
    `Total (${LOCAL_CURRENCY})`,
    "Capture ID",
    "Order Reference",
    "Buyer Name",
    "Buyer Email",
    "Event",
    "Created At",
    "Captured At",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        escapeCsv(r.paypalOrderId),
        escapeCsv(r.status),
        escapeCsv(Number(r.amount).toFixed(2)),
        escapeCsv(r.orderTotal ? Number(r.orderTotal).toFixed(3) : ""),
        escapeCsv(r.captureId),
        escapeCsv(r.orderReference),
        escapeCsv(r.guestName),
        escapeCsv(r.guestEmail),
        escapeCsv(r.eventTitle),
        escapeCsv(r.createdAt ? new Date(r.createdAt).toISOString() : ""),
        escapeCsv(r.capturedAt ? new Date(r.capturedAt).toISOString() : ""),
      ].join(",")
    ),
  ];
  return new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AdminPayPalOrders() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(undefined);
  const [selectedPaypalOrderId, setSelectedPaypalOrderId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Redirect non-admins
  if (isAuthenticated && user?.role !== "admin") {
    navigate("/");
    return null;
  }

  const { data, isLoading, refetch, isFetching } = trpc.admin.getPayPalOrders.useQuery(
    { status: statusFilter, limit: PAGE_SIZE, offset: page * PAGE_SIZE },
    { enabled: isAuthenticated && user?.role === "admin" }
  );

  // Separate query for full export (no pagination, up to 5000 rows)
  const exportQuery = trpc.admin.getPayPalOrders.useQuery(
    { status: statusFilter, limit: 5000, offset: 0 },
    { enabled: false } // only runs on demand
  );

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const result = await exportQuery.refetch();
      const allRows = result.data?.rows ?? [];
      if (allRows.length === 0) return;
      const blob = buildCsvBlob(allRows);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const timestamp = new Date().toISOString().slice(0, 10);
      const suffix = statusFilter ? `-${statusFilter}` : "";
      a.href = url;
      a.download = `paypal-orders${suffix}-${timestamp}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Summary stats
  const capturedTotal = rows
    .filter((r) => r.status === "captured")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      <Navigation />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <button
                onClick={() => navigate("/admin")}
                className="text-white/40 hover:text-white/70 transition-colors text-sm flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Admin
              </button>
            </div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-[#009cde]" />
              PayPal Orders
            </h1>
            <p className="text-white/40 text-sm mt-1">{total} total record{total !== 1 ? "s" : ""}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              disabled={isExporting || isLoading || total === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-400 text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title={`Export ${statusFilter ? `"${statusFilter}" ` : ""}orders to CSV`}
            >
              {isExporting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {isExporting ? "Exporting…" : "Export CSV"}
            </button>
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/8 hover:bg-white/12 border border-white/10 text-white/70 text-sm transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {(["captured", "created", "failed", "cancelled"] as const).map((s) => {
            const count = (data?.rows ?? []).filter((r) => r.status === s).length;
            const cfg = STATUS_CONFIG[s];
            return (
              <button
                key={s}
                onClick={() => { setStatusFilter(statusFilter === s ? undefined : s); setPage(0); }}
                className={`rounded-xl p-4 border text-left transition-all ${
                  statusFilter === s
                    ? "border-[#009cde]/50 bg-[#009cde]/10"
                    : "border-white/8 bg-white/4 hover:bg-white/8"
                }`}
              >
                <div className="text-2xl font-bold text-white mb-1">{count}</div>
                <div className={`text-xs font-medium ${cfg.className.includes("emerald") ? "text-emerald-400" : cfg.className.includes("blue") ? "text-blue-400" : cfg.className.includes("red") ? "text-red-400" : "text-white/40"}`}>
                  {cfg.label}
                </div>
              </button>
            );
          })}
        </div>

        {/* Captured revenue banner */}
        {capturedTotal > 0 && (
          <div className="mb-6 rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-5 py-4 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <div>
              <span className="text-emerald-400 font-semibold text-lg">
                ${capturedTotal.toFixed(2)} USD
              </span>
              <span className="text-white/40 text-sm ml-2">captured in this view</span>
            </div>
          </div>
        )}

        {/* Filter pills */}
        {statusFilter && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-white/40 text-sm">Filtering by:</span>
            <button
              onClick={() => { setStatusFilter(undefined); setPage(0); }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#009cde]/15 text-[#009cde] text-xs font-medium border border-[#009cde]/20 hover:bg-[#009cde]/25 transition-all"
            >
              {STATUS_CONFIG[statusFilter]?.label}
              <XCircle className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Hint */}
        {rows.length > 0 && (
          <p className="text-white/25 text-xs mb-3 flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#009cde]/60" />
            Click any row to view full transaction details
          </p>
        )}

        {/* Table */}
        <div className="rounded-xl border border-white/8 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-20 text-white/30">
              <RefreshCw className="w-6 h-6 animate-spin mr-3" />
              Loading orders…
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-white/30">
              <DollarSign className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-sm">No PayPal orders found{statusFilter ? ` with status "${statusFilter}"` : ""}.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/8 bg-white/3">
                    <th className="text-left px-4 py-3 text-white/40 font-medium">#</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">PayPal Order ID</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">Status</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">Amount</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">{LOCAL_CURRENCY} Total</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">Event</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">Buyer</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">Order Ref</th>
                    <th className="text-left px-4 py-3 text-white/40 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedPaypalOrderId(row.paypalOrderId)}
                      className={`border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors ${
                        selectedPaypalOrderId === row.paypalOrderId ? "bg-[#009cde]/8 border-l-2 border-l-[#009cde]" : ""
                      }`}
                    >
                      <td className="px-4 py-3 text-white/30 font-mono text-xs">
                        {page * PAGE_SIZE + i + 1}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="font-mono text-xs text-[#009cde] flex items-center gap-1"
                          title={row.paypalOrderId}
                        >
                          {row.paypalOrderId.slice(0, 14)}…
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">
                        {Number(row.amount).toFixed(2)}{" "}
                        <span className="text-white/40 font-normal text-xs">{row.currency}</span>
                      </td>
                      <td className="px-4 py-3 text-white/60">
                        {row.orderTotal ? `${Number(row.orderTotal).toFixed(3)} ${LOCAL_CURRENCY}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-white/70 max-w-[140px] truncate" title={row.eventTitle ?? ""}>
                        {row.eventTitle ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-white/80 text-xs">{row.guestName ?? "—"}</div>
                        <div className="text-white/35 text-xs">{row.guestEmail ?? ""}</div>
                      </td>
                      <td className="px-4 py-3">
                        {row.orderReference ? (
                          <span
                            className="font-mono text-xs text-white/60"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <a
                              href={`/confirmation/${row.orderReference}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-white transition-colors flex items-center gap-1 group"
                            >
                              {row.orderReference}
                              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </a>
                          </span>
                        ) : (
                          <span className="text-white/25">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-white/40 text-xs whitespace-nowrap">
                        {formatDate(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-white/40 text-sm">
              Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-2 rounded-lg bg-white/8 hover:bg-white/12 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-white/50 text-sm px-2">
                {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="p-2 rounded-lg bg-white/8 hover:bg-white/12 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />

      {/* Side panel */}
      {selectedPaypalOrderId && (
        <DetailPanel
          paypalOrderId={selectedPaypalOrderId}
          onClose={() => setSelectedPaypalOrderId(null)}
        />
      )}
    </div>
  );
}
