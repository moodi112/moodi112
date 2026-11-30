import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  Bell,
  BellRing,
  Send,
  Users,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  BarChart3,
  Calendar,
  ExternalLink,
  LayoutDashboard,
  Plus,
  QrCode,
  Settings,
  Tag,
  Ticket,
  History,
  RefreshCw,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "../../_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";
import { toast } from "sonner";

// ─── Sidebar (same as AdminDashboard) ─────────────────────────────────────────
function AdminSidebar() {
  const { t } = useLanguage();
  const navItems = [
    { href: "/admin", icon: LayoutDashboard, label: t.admin_dashboard },
    { href: "/admin/events", icon: Calendar, label: t.admin_events },
    { href: "/admin/analytics", icon: BarChart3, label: "Live Analytics" },
    { href: "/admin/venues", icon: ExternalLink, label: t.admin_venues },
    { href: "/admin/cms", icon: Settings, label: t.admin_cms },
    { href: "/admin/checkin", icon: QrCode, label: "QR Check-In" },
    { href: "/admin/push", icon: BellRing, label: "Push Broadcast", active: true },
  ];

  return (
    <div className="w-56 shrink-0 hidden lg:block">
      <div className="sticky top-24 bg-[#14141C] rounded-2xl border border-white/5 p-3">
        {navItems.map(({ href, icon: Icon, label, active }) => (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              active
                ? "bg-primary/10 text-primary"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}

// ─── Broadcast result banner ───────────────────────────────────────────────────
interface ResultBannerProps {
  result: { total: number; sent: number; failed: number; staleRemoved: number };
  onDismiss: () => void;
}
function ResultBanner({ result, onDismiss }: ResultBannerProps) {
  const allSent = result.sent === result.total && result.failed === 0;
  return (
    <div
      className={`rounded-2xl border p-5 flex items-start gap-4 ${
        allSent
          ? "bg-green-500/10 border-green-500/20"
          : "bg-yellow-500/10 border-yellow-500/20"
      }`}
    >
      {allSent ? (
        <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
      ) : (
        <XCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
      )}
      <div className="flex-1 min-w-0">
        <p className={`font-semibold text-sm ${allSent ? "text-green-300" : "text-yellow-300"}`}>
          {allSent ? "Broadcast sent successfully!" : "Broadcast completed with some issues"}
        </p>
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Total targeted", value: result.total, color: "text-white" },
            { label: "Delivered", value: result.sent, color: "text-green-400" },
            { label: "Failed", value: result.failed, color: result.failed > 0 ? "text-red-400" : "text-white/40" },
            { label: "Stale removed", value: result.staleRemoved, color: result.staleRemoved > 0 ? "text-yellow-400" : "text-white/40" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3 text-center">
              <div className={`text-xl font-black ${color}`}>{value}</div>
              <div className="text-white/40 text-xs mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={onDismiss} className="text-white/30 hover:text-white/60 transition-colors text-xs shrink-0">
        Dismiss
      </button>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function AdminPushBroadcast() {
  const { user, isAuthenticated, loading } = useAuth();
  const { isRTL } = useLanguage();

  // Form state
  const [selectedEventId, setSelectedEventId] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [audience, setAudience] = useState<"all" | "event">("all");
  const [result, setResult] = useState<{ total: number; sent: number; failed: number; staleRemoved: number } | null>(null);

  // Data
  const { data: events } = trpc.admin.getEventsForScanner.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const effectiveEventId = audience === "event" ? selectedEventId : undefined;

  const { data: pushStats, refetch: refetchStats } = trpc.admin.getPushStats.useQuery(
    { eventId: effectiveEventId },
    { enabled: user?.role === "admin" }
  );

  // Re-fetch stats when audience or event changes
  useEffect(() => {
    if (user?.role === "admin") refetchStats();
  }, [audience, selectedEventId, user?.role, refetchStats]);

  // Broadcast history
  const { data: historyData, refetch: refetchHistory, isFetching: historyFetching } =
    trpc.admin.getBroadcastHistory.useQuery(
      { limit: 20, offset: 0 },
      { enabled: user?.role === "admin" }
    );

  const broadcastMutation = trpc.admin.broadcastPush.useMutation({
    onSuccess: (data) => {
      setResult(data);
      refetchHistory();
      toast.success(`Push sent to ${data.sent} subscriber${data.sent !== 1 ? "s" : ""}`);
    },
    onError: (err) => {
      toast.error(`Broadcast failed: ${err.message}`);
    },
  });

  const handleSend = () => {
    if (!title.trim() || !body.trim()) {
      toast.error("Title and message body are required");
      return;
    }
    if (audience === "event" && !selectedEventId) {
      toast.error("Please select an event");
      return;
    }
    const selectedEvent = events?.find((e) => e.id === selectedEventId);
    broadcastMutation.mutate({
      title: title.trim(),
      body: body.trim(),
      url: url.trim() || undefined,
      eventId: effectiveEventId,
      eventTitle: selectedEvent?.title,
      audience: audience === "event" ? "ticket_holders" : "all",
    });
  };

  // ─── Auth guards ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/50 mb-4">Please sign in to access the admin area</p>
          <a href={getLoginUrl()} className="text-primary hover:underline">Sign In</a>
        </div>
      </div>
    );
  }
  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/50 mb-4">Access denied. Admin privileges required.</p>
          <Link href="/" className="text-primary hover:underline">Go Home</Link>
        </div>
      </div>
    );
  }

  const subscriberCount = pushStats?.subscriberCount ?? 0;
  const canSend = title.trim().length > 0 && body.trim().length > 0 && (audience === "all" || !!selectedEventId);

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-20 pb-16">
        <div className="flex gap-6 mt-6">
          <AdminSidebar />
          <div className="flex-1 min-w-0">

            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <BellRing className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-white">Push Broadcast</h1>
                <p className="text-white/40 text-sm mt-0.5">Send a push notification to event subscribers</p>
              </div>
            </div>

            {/* Result banner */}
            {result && (
              <div className="mb-6">
                <ResultBanner result={result} onDismiss={() => setResult(null)} />
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* ── Compose form ── */}
              <div className="lg:col-span-2 space-y-5">

                {/* Audience selector */}
                <div className="bg-[#14141C] rounded-2xl border border-white/5 p-5">
                  <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    Target Audience
                  </h2>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      { key: "all" as const, label: "All Subscribers", desc: "Everyone who opted in" },
                      { key: "event" as const, label: "Event Buyers", desc: "Paid ticket holders only" },
                    ].map(({ key, label, desc }) => (
                      <button
                        key={key}
                        onClick={() => setAudience(key)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          audience === key
                            ? "border-primary/50 bg-primary/10"
                            : "border-white/10 bg-white/3 hover:border-white/20"
                        }`}
                      >
                        <div className={`text-sm font-semibold ${audience === key ? "text-primary" : "text-white"}`}>
                          {label}
                        </div>
                        <div className="text-white/40 text-xs mt-0.5">{desc}</div>
                      </button>
                    ))}
                  </div>

                  {/* Event picker */}
                  {audience === "event" && (
                    <div className="relative">
                      <label className="block text-xs font-medium text-white/50 mb-1.5">Select Event</label>
                      <div className="relative">
                        <select
                          value={selectedEventId ?? ""}
                          onChange={(e) => setSelectedEventId(e.target.value ? Number(e.target.value) : undefined)}
                          className="w-full appearance-none bg-[#0B0B0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary/50 pr-10"
                        >
                          <option value="">— Choose an event —</option>
                          {events?.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title} ({ev.date ? new Date(ev.date).toLocaleDateString() : "TBD"})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Notification content */}
                <div className="bg-[#14141C] rounded-2xl border border-white/5 p-5 space-y-4">
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Bell className="w-4 h-4 text-primary" />
                    Notification Content
                  </h2>

                  {/* Title */}
                  <div>
                    <label className="block text-xs font-medium text-white/50 mb-1.5">
                      Title <span className="text-white/30">({title.length}/100)</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value.slice(0, 100))}
                      placeholder="e.g. Doors open in 1 hour!"
                      className="w-full bg-[#0B0B0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-primary/50 transition-colors"
                    />
                  </div>

                  {/* Body */}
                  <div>
                    <label className="block text-xs font-medium text-white/50 mb-1.5">
                      Message <span className="text-white/30">({body.length}/300)</span>
                    </label>
                    <textarea
                      value={body}
                      onChange={(e) => setBody(e.target.value.slice(0, 300))}
                      placeholder="e.g. Head to Gate B — your tickets are ready. Tap to view."
                      rows={3}
                      className="w-full bg-[#0B0B0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-primary/50 transition-colors resize-none"
                    />
                  </div>

                  {/* URL */}
                  <div>
                    <label className="block text-xs font-medium text-white/50 mb-1.5">
                      Tap URL <span className="text-white/30">(optional — defaults to /events)</span>
                    </label>
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="/events/omani-fusion-fest-2026"
                      className="w-full bg-[#0B0B0F] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-primary/50 transition-colors"
                    />
                  </div>
                </div>

                {/* Send button */}
                <button
                  onClick={handleSend}
                  disabled={!canSend || broadcastMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-primary text-black font-bold text-sm hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {broadcastMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send to {subscriberCount} Subscriber{subscriberCount !== 1 ? "s" : ""}
                    </>
                  )}
                </button>
              </div>

              {/* ── Right column: preview + stats ── */}
              <div className="space-y-5">

                {/* Live preview */}
                <div className="bg-[#14141C] rounded-2xl border border-white/5 p-5">
                  <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-4">Preview</h2>
                  <div className="bg-[#1E1E28] rounded-xl p-4 border border-white/5">
                    {/* Mock notification chrome */}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                        <Bell className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-semibold leading-tight truncate">
                          {title || <span className="text-white/20 italic">Notification title</span>}
                        </div>
                        <div className="text-white/50 text-xs mt-1 line-clamp-2 leading-relaxed">
                          {body || <span className="italic">Message body will appear here…</span>}
                        </div>
                        <div className="text-white/20 text-xs mt-1.5">OmanEvents · now</div>
                      </div>
                    </div>
                  </div>
                  <p className="text-white/20 text-xs mt-3 text-center">Approximate browser rendering</p>
                </div>

                {/* Subscriber stats */}
                <div className="bg-[#14141C] rounded-2xl border border-white/5 p-5">
                  <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-4">Reach</h2>
                  <div className="text-center py-4">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <Users className="w-7 h-7 text-primary" />
                    </div>
                    <div className="text-4xl font-black text-white">{subscriberCount}</div>
                    <div className="text-white/40 text-sm mt-1">
                      {audience === "all"
                        ? "total subscribers"
                        : selectedEventId
                        ? "buyers subscribed"
                        : "select an event"}
                    </div>
                  </div>
                  {subscriberCount === 0 && (
                    <p className="text-white/30 text-xs text-center mt-2">
                      {audience === "all"
                        ? "No subscribers yet. Users opt in from My Tickets."
                        : "No push-subscribed buyers found for this event."}
                    </p>
                  )}
                </div>

                {/* Tips */}
                <div className="bg-[#14141C] rounded-2xl border border-white/5 p-5">
                  <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Tips</h2>
                  <ul className="space-y-2 text-white/40 text-xs leading-relaxed">
                    <li>• Keep titles under 50 characters for best display on all devices.</li>
                    <li>• Use "Event Buyers" to target only paid ticket holders for an event.</li>
                    <li>• Stale/expired subscriptions are automatically cleaned up on send.</li>
                    <li>• Tap URL can be a relative path (e.g. <code className="text-primary/70">/my-tickets</code>) or a full URL.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* ── Broadcast History ── */}
          <div className="mt-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-primary" />
                Broadcast History
              </h2>
              <button
                onClick={() => refetchHistory()}
                disabled={historyFetching}
                className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${historyFetching ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {!historyData || historyData.rows.length === 0 ? (
              <div className="bg-[#14141C] rounded-2xl border border-white/5 p-8 text-center">
                <History className="w-8 h-8 text-white/10 mx-auto mb-3" />
                <p className="text-white/30 text-sm">No broadcasts sent yet.</p>
                <p className="text-white/20 text-xs mt-1">Your sent notifications will appear here.</p>
              </div>
            ) : (
              <div className="bg-[#14141C] rounded-2xl border border-white/5 overflow-hidden">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-white/5 text-xs font-semibold text-white/30 uppercase tracking-wider">
                  <span>Notification</span>
                  <span className="text-right">Audience</span>
                  <span className="text-right text-green-400">Sent</span>
                  <span className="text-right text-red-400">Failed</span>
                  <span className="text-right text-white/30">Date</span>
                </div>
                {/* Rows */}
                <div className="divide-y divide-white/5">
                  {historyData.rows.map((row) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-4 items-center hover:bg-white/2 transition-colors"
                    >
                      {/* Title + body + event */}
                      <div className="min-w-0">
                        <div className="text-white text-sm font-semibold truncate">{row.title}</div>
                        <div className="text-white/40 text-xs truncate mt-0.5">{row.body}</div>
                        {row.eventTitle && (
                          <div className="text-primary/60 text-xs mt-0.5 truncate">
                            🎫 {row.eventTitle}
                          </div>
                        )}
                      </div>
                      {/* Audience badge */}
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${
                          row.audience === "ticket_holders"
                            ? "bg-accent/10 text-accent"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {row.audience === "ticket_holders" ? "Buyers" : "All"}
                      </span>
                      {/* Sent */}
                      <span className="text-green-400 font-bold text-sm text-right">{row.sentCount}</span>
                      {/* Failed */}
                      <span
                        className={`font-bold text-sm text-right ${
                          row.failedCount > 0 ? "text-red-400" : "text-white/20"
                        }`}
                      >
                        {row.failedCount}
                      </span>
                      {/* Date */}
                      <span className="text-white/30 text-xs text-right whitespace-nowrap">
                        {new Date(row.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
                {/* Footer */}
                {historyData.total > 20 && (
                  <div className="px-5 py-3 border-t border-white/5 text-xs text-white/30 text-center">
                    Showing 20 of {historyData.total} broadcasts
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
