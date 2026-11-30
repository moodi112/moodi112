import { useState, useMemo } from "react";
import { usePendingOrders } from "@/hooks/usePendingOrders";
import { removeOrder } from "@/lib/checkoutQueue";
import type { PendingOrder } from "@/lib/checkoutQueue";
import { Link } from "wouter";
import {
  Ticket,
  Calendar,
  MapPin,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  QrCode,
  ChevronDown,
  ChevronUp,
  Share2,
  Loader2,
  Bell,
  BellOff,
  WifiOff,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import WhatsAppButton from "../components/WhatsAppButton";
import { PushOptIn } from "../components/PushOptIn";

// ─── Helpers ─────────────────────────────────────────────────────────────────
function buildGoogleCalendarUrl(title: string, date: Date, endDate: Date | null, location: string) {
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = endDate ?? new Date(date.getTime() + 3 * 60 * 60 * 1000);
  return (
    `https://calendar.google.com/calendar/render?action=TEMPLATE` +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${fmt(date)}/${fmt(end)}` +
    `&location=${encodeURIComponent(location)}`
  );
}

function buildIcsContent(title: string, date: Date, endDate: Date | null, location: string, ref: string) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = endDate ?? new Date(date.getTime() + 3 * 60 * 60 * 1000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//OmanEvents//EN",
    "BEGIN:VEVENT",
    `UID:${ref}@omanevents.live`,
    `DTSTART:${fmt(date)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${title}`,
    `LOCATION:${location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

function downloadIcs(title: string, date: Date, endDate: Date | null, location: string, ref: string) {
  const content = buildIcsContent(title, date, endDate, location, ref);
  const blob = new Blob([content], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${ref}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

function printTicket(qrCode: string, eventTitle: string, ref: string, tierName: string | null, attendeeNum: number) {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`
    <!DOCTYPE html><html><head><title>Ticket — ${ref}</title>
    <style>
      body { font-family: sans-serif; background: #0B0B0F; color: #fff; padding: 40px; text-align: center; }
      .card { background: #1a1a2e; border: 1px solid #C5A028; border-radius: 16px; padding: 32px; max-width: 400px; margin: 0 auto; }
      h1 { color: #C5A028; font-size: 1.4rem; margin-bottom: 4px; }
      .ref { color: #aaa; font-size: 0.85rem; margin-bottom: 16px; }
      .qr { font-size: 0.75rem; word-break: break-all; background: #fff; color: #000; padding: 12px; border-radius: 8px; margin: 16px 0; }
      .tier { background: rgba(197,160,40,0.15); color: #C5A028; padding: 4px 12px; border-radius: 20px; display: inline-block; font-size: 0.85rem; }
    </style></head><body>
    <div class="card">
      <h1>${eventTitle}</h1>
      <div class="ref">Order: ${ref} · Attendee #${attendeeNum}</div>
      ${tierName ? `<div class="tier">${tierName}</div>` : ""}
      <div class="qr">${qrCode}</div>
      <p style="color:#aaa;font-size:0.75rem;">Present this QR code at the entrance</p>
    </div>
    <script>window.onload=()=>{window.print();window.close();}<\/script>
    </body></html>
  `);
  win.document.close();
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
type OrderStatus = "pending" | "paid" | "cancelled" | "refunded";

function StatusBadge({ status, t }: { status: OrderStatus; t: Record<string, string> }) {
  const config: Record<OrderStatus, { icon: React.ReactNode; label: string; className: string }> = {
    paid: {
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      label: t.my_tickets_status_paid,
      className: "bg-green-500/15 text-green-400 border-green-500/30",
    },
    pending: {
      icon: <Clock className="w-3.5 h-3.5" />,
      label: t.my_tickets_status_pending,
      className: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    },
    cancelled: {
      icon: <XCircle className="w-3.5 h-3.5" />,
      label: t.my_tickets_status_cancelled,
      className: "bg-red-500/15 text-red-400 border-red-500/30",
    },
    refunded: {
      icon: <RefreshCw className="w-3.5 h-3.5" />,
      label: t.my_tickets_status_refunded,
      className: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    },
  };
  const { icon, label, className } = config[status] ?? config.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${className}`}>
      {icon}
      {label}
    </span>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
interface OrderCardProps {
  order: {
    id: number;
    reference: string;
    eventTitle: string;
    eventTitleAr: string | null;
    eventSlug: string;
    eventDate: Date;
    eventEndDate: Date | null;
    eventImageUrl: string | null;
    venueName: string | null;
    venueCity: string | null;
    subtotal: string;
    discountAmount: string;
    total: string;
    currency: string;
    status: OrderStatus;
    emailSent: boolean;
    createdAt: Date;
    items: { tierId: number; tierName: string | null; quantity: number; unitPrice: string; subtotal: string }[];
    attendees: { id: number; qrCode: string; name: string | null; email: string | null; checkedIn: boolean; tierName: string | null }[];
    reminderEnabled: boolean | null;
    scheduleCronTaskUid: string | null;
  };
  language: "en" | "ar";
  t: Record<string, string>;
}

function OrderCard({ order, language, t }: OrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [reminderOn, setReminderOn] = useState(!!order.reminderEnabled);
  const isRTL = language === "ar";
  const displayTitle = (language === "ar" && order.eventTitleAr) ? order.eventTitleAr : order.eventTitle;
  const utils = trpc.useUtils();

  const toggleReminder = trpc.orders.toggleReminder.useMutation({
    onMutate: ({ enable }) => setReminderOn(enable),
    onSuccess: (data) => {
      utils.orders.myTickets.invalidate();
      toast.success(data.enabled
        ? (t.my_tickets_reminder_on ?? "Reminder set! We'll notify you 24h before the event.")
        : (t.my_tickets_reminder_off ?? "Reminder cancelled."));
    },
    onError: (_err, { enable }) => {
      setReminderOn(!enable);
      toast.error(t.my_tickets_reminder_error ?? "Failed to update reminder.");
    },
  });
  const location = [order.venueName, order.venueCity].filter(Boolean).join(", ");
  const eventDate = new Date(order.eventDate);
  const eventEndDate = order.eventEndDate ? new Date(order.eventEndDate) : null;
  const isPast = eventDate < new Date();

  const waText = encodeURIComponent(
    `🎟️ ${displayTitle}\n📅 ${eventDate.toLocaleDateString()}\nOrder: ${order.reference}\nomanevents.live/events/${order.eventSlug}`
  );

  return (
    <div className={`rounded-2xl border overflow-hidden transition-all ${
      order.status === "paid"
        ? "border-white/10 bg-white/[0.03]"
        : "border-white/5 bg-white/[0.02] opacity-75"
    }`}>
      {/* Header row */}
      <div className="flex gap-4 p-4 sm:p-5">
        {/* Event image */}
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0 rounded-xl overflow-hidden bg-white/5">
          {order.eventImageUrl ? (
            <img src={order.eventImageUrl} alt={displayTitle} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Ticket className="w-8 h-8 text-white/20" />
            </div>
          )}
          {isPast && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white/70 text-[10px] font-bold uppercase tracking-wide">Past</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="text-white font-bold text-base sm:text-lg leading-snug truncate max-w-xs">
              {displayTitle}
            </h3>
            <StatusBadge status={order.status} t={t} />
          </div>

          <div className="mt-1.5 space-y-1">
            <div className="flex items-center gap-1.5 text-white/60 text-sm">
              <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{eventDate.toLocaleDateString(language === "ar" ? "ar-OM" : "en-OM", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</span>
            </div>
            {location && (
              <div className="flex items-center gap-1.5 text-white/60 text-sm">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{location}</span>
              </div>
            )}
          </div>

          <div className="mt-2 flex items-center gap-3 flex-wrap">
            <span className="text-white/40 text-xs">{t.my_tickets_order_ref}: <span className="text-white/70 font-mono">{order.reference}</span></span>
            <span className="text-white/40 text-xs">{t.my_tickets_total}: <span className="text-[#C5A028] font-bold">{parseFloat(order.total).toFixed(3)} {order.currency}</span></span>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className={`border-t border-white/5 px-4 sm:px-5 py-3 flex items-center gap-2 flex-wrap ${isRTL ? "flex-row-reverse" : ""}`}>
        <Link
          href={`/events/${order.eventSlug}`}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-medium transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {t.my_tickets_view_event}
        </Link>

        {order.status === "paid" && (
          <>
            {/* 24-hour reminder toggle — only for upcoming events */}
            {!isPast && (
              <label className={`flex items-center gap-2 px-3 py-1.5 rounded-lg cursor-pointer select-none transition-all ${
                reminderOn ? "bg-amber-500/10 text-amber-400" : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}>
                {toggleReminder.isPending
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : reminderOn ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                <span className="text-xs font-medium">
                  {reminderOn
                    ? (t.my_tickets_reminder_on_label ?? "Reminder On")
                    : (t.my_tickets_reminder_off_label ?? "Remind Me")}
                </span>
                <Switch
                  checked={reminderOn}
                  disabled={toggleReminder.isPending}
                  onCheckedChange={(checked) =>
                    toggleReminder.mutate({ orderId: order.id, enable: checked })
                  }
                  className="scale-75"
                />
              </label>
            )}

            <button
              onClick={() => {
                const url = buildGoogleCalendarUrl(displayTitle, eventDate, eventEndDate, location);
                window.open(url, "_blank");
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition-all"
            >
              <Calendar className="w-3.5 h-3.5" />
              {t.my_tickets_add_calendar}
            </button>

            <button
              onClick={() => downloadIcs(displayTitle, eventDate, eventEndDate, location, order.reference)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              .ics
            </button>

            {/* Apple Wallet pass download */}
            <a
              href={`/api/wallet/apple/${order.reference}`}
              download={`oman-events-${order.reference}.pkpass`}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition-all"
              title="Add to Apple Wallet"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              Apple Wallet
            </a>

            <a
              href={`https://wa.me/?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 text-xs font-medium transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              {t.my_tickets_share_wa}
            </a>
          </>
        )}

        {order.attendees.length > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white text-xs font-medium transition-all"
          >
            <QrCode className="w-3.5 h-3.5" />
            {order.attendees.length} {order.attendees.length === 1 ? t.my_tickets_attendee : t.common_tickets}
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Expanded attendees / QR codes */}
      {expanded && order.attendees.length > 0 && (
        <div className="border-t border-white/5 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {order.attendees.map((attendee, i) => (
            <div
              key={attendee.id}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-white/60 text-xs">
                  {t.my_tickets_attendee} #{i + 1}
                  {attendee.tierName && (
                    <span className="ml-2 text-[#C5A028]">· {attendee.tierName}</span>
                  )}
                </span>
                {attendee.checkedIn ? (
                  <span className="flex items-center gap-1 text-green-400 text-xs">
                    <CheckCircle2 className="w-3 h-3" />
                    {t.my_tickets_checked_in}
                  </span>
                ) : (
                  <span className="text-white/30 text-xs">{t.my_tickets_not_checked_in}</span>
                )}
              </div>

              {/* QR code display */}
              <div className="bg-white rounded-lg p-3 flex items-center justify-center">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(attendee.qrCode)}`}
                  alt={`QR ${attendee.qrCode}`}
                  className="w-32 h-32"
                  loading="lazy"
                />
              </div>

              <p className="text-white/30 text-[10px] text-center font-mono break-all">{attendee.qrCode}</p>

              <button
                onClick={() => printTicket(attendee.qrCode, displayTitle, order.reference, attendee.tierName, i + 1)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-white/10 text-white/60 hover:text-white hover:border-white/20 text-xs transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                {t.my_tickets_download}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Pending Orders Tab ─────────────────────────────────────────────────────
interface PendingOrdersTabProps {
  orders: PendingOrder[];
  loading: boolean;
  onRefresh: () => void;
  onRemove: (id: string | number) => Promise<void>;
}

function PendingOrdersTab({ orders, loading, onRefresh, onRemove }: PendingOrdersTabProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
          <WifiOff className="w-10 h-10 text-white/20" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">No pending orders</h2>
        <p className="text-white/50 mb-6">Orders saved while offline will appear here and sync automatically when you reconnect.</p>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    pending:  "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    retrying: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    failed:   "bg-red-500/10 text-red-400 border-red-500/20",
    synced:   "bg-green-500/10 text-green-400 border-green-500/20",
  };

  const statusLabels: Record<string, string> = {
    pending:  "Queued",
    retrying: "Retrying",
    failed:   "Failed",
    synced:   "Synced",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-white/40 text-sm">
          {orders.length} order{orders.length !== 1 ? "s" : ""} waiting to sync
        </p>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {orders.map((order) => (
        <div
          key={order.id}
          className="bg-[#14141C] rounded-2xl border border-white/5 p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                  statusColors[order.status] ?? statusColors.pending
                }`}>
                  {statusLabels[order.status] ?? order.status}
                </span>
                {order.retries > 0 && (
                  <span className="text-xs text-white/30">
                    {order.retries} retr{order.retries === 1 ? "y" : "ies"}
                  </span>
                )}
              </div>
              <h3 className="text-white font-bold text-base truncate">{order.payload.eventTitle}</h3>
              <p className="text-white/40 text-xs mt-0.5">
                {order.payload.items.length} tier{order.payload.items.length !== 1 ? "s" : ""} &middot; {order.payload.items.reduce((s, i) => s + i.quantity, 0)} ticket{order.payload.items.reduce((s, i) => s + i.quantity, 0) !== 1 ? "s" : ""}
              </p>
              <p className="text-white/20 text-xs mt-1">
                Saved {new Date(order.enqueuedAt).toLocaleString()}
              </p>
              {order.status === "failed" && order.errorMessage && (
                <div className="mt-2 flex items-start gap-1.5 text-red-400/80 text-xs">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{order.errorMessage}</span>
                </div>
              )}
            </div>
            <button
              onClick={() => onRemove(String(order.id ?? ""))}
              className="text-white/20 hover:text-red-400 transition-colors shrink-0 mt-0.5"
              title="Remove from queue"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}

      <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-xl p-4 text-xs text-yellow-400/70 leading-relaxed">
        <WifiOff className="w-3.5 h-3.5 inline mr-1.5 mb-0.5" />
        These orders are saved on this device and will be submitted automatically when you reconnect. Do not close the browser before syncing completes.
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function MyTickets() {
  const { t, language, isRTL } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<"all" | "upcoming" | "past" | "pending">("all");
  const { orders: pendingOrders, loading: pendingLoading, refresh: refreshPending, pendingCount } = usePendingOrders();

  const { data: orders, isLoading } = trpc.orders.myTickets.useQuery(undefined, {
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    if (!orders) return [];
    const now = new Date();
    if (activeTab === "upcoming") return orders.filter((o) => new Date(o.eventDate) >= now);
    if (activeTab === "past") return orders.filter((o) => new Date(o.eventDate) < now);
    return orders;
  }, [orders, activeTab]);

  const tabs = [
    { key: "all" as const, label: t.my_tickets_tab_all },
    { key: "upcoming" as const, label: t.my_tickets_tab_upcoming },
    { key: "past" as const, label: t.my_tickets_tab_past },
    { key: "pending" as const, label: "Pending" },
  ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />

      <div className="container pt-24 pb-20">
        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-primary" />
            </div>
            <h1 className="text-3xl font-black text-white">{t.my_tickets_title}</h1>
          </div>
          <p className="text-white/50 text-sm ml-13">{t.my_tickets_subtitle}</p>
        </div>

        {/* Auth gate */}
        {authLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : !user ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
              <Ticket className="w-10 h-10 text-white/20" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Sign in to view your tickets</h2>
            <p className="text-white/50 mb-6">Your order history and QR codes will appear here after you sign in.</p>
            <a
              href={getLoginUrl()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-black font-bold hover:bg-primary/90 transition-all"
            >
              Sign In
            </a>
          </div>
        ) : (
          <>            {/* Push notification opt-in banner */}
            <div className="mb-6">
              <PushOptIn variant="banner" />
            </div>

            {/* Tab bar */}
            <div className="flex gap-1 p-1 rounded-xl bg-white/5 w-fit mb-6">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.key
                      ? "bg-primary text-black shadow-sm"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {tab.label}
                  {tab.key === "all" && orders && (
                    <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
                      activeTab === "all" ? "bg-black/20" : "bg-white/10"
                    }`}>
                      {orders.length}
                    </span>
                  )}
                  {tab.key === "pending" && pendingCount > 0 && (
                    <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
                      activeTab === "pending" ? "bg-black/20" : "bg-yellow-500/20 text-yellow-400"
                    }`}>
                      {pendingCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            {activeTab === "pending" ? (
              <PendingOrdersTab
                orders={pendingOrders}
                loading={pendingLoading}
                onRefresh={refreshPending}
                onRemove={async (id: string | number) => {
                  await removeOrder(Number(id));
                  refreshPending();
                }}
              />
            ) : isLoading ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-24">
                <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
                  <Ticket className="w-10 h-10 text-white/20" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">{t.my_tickets_empty}</h2>
                <p className="text-white/50 mb-6">
                  {activeTab === "upcoming"
                    ? "No upcoming events in your order history."
                    : activeTab === "past"
                    ? "No past events found."
                    : "Purchase tickets to see them here."}
                </p>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-black font-bold hover:bg-primary/90 transition-all"
                >
                  {t.my_tickets_empty_cta}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={{
                      ...order,
                      eventDate: new Date(order.eventDate),
                      eventEndDate: order.eventEndDate ? new Date(order.eventEndDate) : null,
                      createdAt: new Date(order.createdAt),
                      status: order.status as OrderStatus,
                    }}
                    language={language}
                    t={t as unknown as Record<string, string>}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
