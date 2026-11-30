import { trpc } from "@/lib/trpc";
import {
  Activity,
  BarChart3,
  Clock,
  DollarSign,
  RefreshCw,
  ShoppingBag,
  Tag,
  Ticket,
  TrendingUp,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCountUp } from "../../hooks/useCountUp";
import { useSalesStream, type LiveSaleEvent } from "../../hooks/useSalesStream";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtOMR(n: number) {
  return `${n.toLocaleString("en-OM", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} OMR`;
}
function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
function timeAgo(ts: number) {
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

// ─── Connection Badge ─────────────────────────────────────────────────────────
function ConnectionBadge({
  status,
  onReconnect,
}: {
  status: string;
  onReconnect: () => void;
}) {
  const isLive = status === "connected";
  const isConnecting = status === "connecting";
  return (
    <div className="flex items-center gap-2">
      {isLive ? (
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          LIVE
        </span>
      ) : isConnecting ? (
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 text-xs font-semibold">
          <RefreshCw className="w-3 h-3 animate-spin" />
          CONNECTING
        </span>
      ) : (
        <button
          onClick={onReconnect}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-semibold hover:bg-red-500/25 transition-colors"
        >
          <WifiOff className="w-3 h-3" />
          RECONNECT
        </button>
      )}
    </div>
  );
}

// ─── Animated KPI Card ────────────────────────────────────────────────────────
function KpiCard({
  label,
  value,
  subLabel,
  icon: Icon,
  color,
  pulse,
  format,
}: {
  label: string;
  value: number;
  subLabel?: string;
  icon: React.ElementType;
  color: string;
  pulse?: boolean;
  format?: "number" | "omr" | "pct";
}) {
  const animated = useCountUp(value);
  const displayValue =
    format === "omr"
      ? fmtOMR(animated)
      : format === "pct"
      ? `${Math.round(animated)}%`
      : Math.round(animated).toLocaleString();

  return (
    <div
      className={`relative rounded-2xl p-5 border overflow-hidden transition-all duration-300 ${
        pulse
          ? "border-primary/40 shadow-[0_0_20px_rgba(0,229,255,0.12)]"
          : "border-white/8"
      }`}
      style={{ background: "#14141C" }}
    >
      {pulse && (
        <div className="absolute inset-0 bg-primary/5 animate-pulse pointer-events-none rounded-2xl" />
      )}
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-xl ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {pulse && <Zap className="w-4 h-4 text-primary animate-bounce" />}
      </div>
      <div className="text-2xl font-black text-white tabular-nums">{displayValue}</div>
      <div className="text-xs text-white/50 mt-1 font-medium">{label}</div>
      {subLabel && <div className="text-xs text-white/30 mt-0.5">{subLabel}</div>}
    </div>
  );
}

// ─── Live Activity Feed Item ──────────────────────────────────────────────────
function ActivityItem({
  item,
  isNew,
}: {
  item: LiveSaleEvent;
  isNew: boolean;
}) {
  const [highlight, setHighlight] = useState(isNew);
  useEffect(() => {
    if (isNew) {
      const t = setTimeout(() => setHighlight(false), 3000);
      return () => clearTimeout(t);
    }
  }, [isNew]);

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-700 ${
        highlight
          ? "bg-primary/10 border border-primary/30"
          : "bg-white/3 border border-transparent"
      }`}
    >
      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
        <Ticket className="w-4 h-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white truncate">
            {item.customerName}
          </span>
          {highlight && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-bold shrink-0">
              NEW
            </span>
          )}
        </div>
        <div className="text-xs text-white/50 truncate">
          {item.ticketCount}× {item.tierName} · {item.eventTitle}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-sm font-bold text-[#F5C542]">
          {fmtOMR(item.totalAmount)}
        </div>
        <div className="text-[10px] text-white/30">{timeAgo(item.timestamp)}</div>
      </div>
    </div>
  );
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1A1A24] border border-white/10 rounded-xl px-4 py-3 text-sm shadow-xl">
      <div className="text-white/60 mb-2 font-medium">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: p.color }}
          />
          <span className="text-white/70">{p.name}:</span>
          <span className="text-white font-semibold">
            {p.dataKey === "revenue" ? fmtOMR(p.value) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminAnalytics() {
  const [period, setPeriod] = useState<"24h" | "7d" | "30d">("7d");
  const [chartMode, setChartMode] = useState<"revenue" | "orders">("revenue");
  const feedEndRef = useRef<HTMLDivElement>(null);
  const [newestId, setNewestId] = useState<number | null>(null);

  // Real-time SSE stream
  const { status, latestSale, liveStats, activityFeed, reconnect } =
    useSalesStream();

  // tRPC queries
  const statsQuery = trpc.admin.getDashboardStats.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const timelineQuery = trpc.admin.getSalesTimeline.useQuery(
    { period },
    { refetchInterval: 60000 }
  );
  const breakdownQuery = trpc.admin.getEventBreakdown.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const activityQuery = trpc.admin.getRecentActivity.useQuery(
    { limit: 20 },
    { refetchInterval: 30000 }
  );
  const utmQuery = trpc.admin.getUtmBreakdown.useQuery(undefined, {
    refetchInterval: 60000,
  });

  // Merge live stats with DB stats
  const stats = useMemo(() => {
    const base = statsQuery.data ?? {
      totalRevenue: 0,
      totalTicketsSold: 0,
      totalOrders: 0,
      activeEvents: 0,
    };
    if (liveStats) {
      return {
        totalRevenue: liveStats.totalRevenue,
        totalTicketsSold: liveStats.totalTicketsSold,
        totalOrders: liveStats.totalOrders,
        activeEvents: liveStats.activeEvents,
      };
    }
    return {
      totalRevenue: Number(base.totalRevenue ?? 0),
      totalTicketsSold: Number(base.totalTicketsSold ?? 0),
      totalOrders: Number(base.totalOrders ?? 0),
      activeEvents: Number(base.activeEvents ?? 0),
    };
  }, [statsQuery.data, liveStats]);

  // Merge live activity feed with DB recent orders
  const mergedFeed = useMemo(() => {
    const dbItems = (activityQuery.data ?? []).map((o) => ({
      type: "new_order" as const,
      orderId: o.id,
      reference: o.reference,
      eventTitle: o.eventTitle ?? "Unknown",
      eventId: o.eventId ?? 0,
      customerName: o.guestName ?? "Guest",
      totalAmount: o.total,
      ticketCount: 1,
      tierName: "Ticket",
      timestamp: new Date(o.createdAt).getTime(),
    }));
    const liveIds = new Set(activityFeed.map((i) => i.orderId));
    const merged = [
      ...activityFeed,
      ...dbItems.filter((i) => !liveIds.has(i.orderId)),
    ];
    return merged.slice(0, 30);
  }, [activityFeed, activityQuery.data]);

  // Track newest item for highlight
  useEffect(() => {
    if (latestSale) setNewestId(latestSale.orderId);
  }, [latestSale]);

  // Append live chart points for 24h view
  const [liveChartPoints, setLiveChartPoints] = useState<
    Array<{ period: string; revenue: number; orders: number; tickets: number }>
  >([]);
  useEffect(() => {
    if (latestSale && period === "24h") {
      const timeLabel = new Date(latestSale.timestamp).toLocaleTimeString(
        "en-GB",
        { hour: "2-digit", minute: "2-digit" }
      );
      setLiveChartPoints((prev) => {
        const last = prev[prev.length - 1];
        if (last?.period === timeLabel) {
          return [
            ...prev.slice(0, -1),
            {
              ...last,
              revenue: last.revenue + latestSale.totalAmount,
              orders: last.orders + 1,
            },
          ];
        }
        return [
          ...prev,
          { period: timeLabel, revenue: latestSale.totalAmount, orders: 1, tickets: latestSale.ticketCount },
        ].slice(-24);
      });
    }
  }, [latestSale, period]);

  const chartData = useMemo(() => {
    const base = timelineQuery.data ?? [];
    if (period === "24h" && liveChartPoints.length > 0) {
      const baseMap = new Map(base.map((d) => [d.period, d]));
      liveChartPoints.forEach((lp) => {
        const existing = baseMap.get(lp.period);
        if (existing) {
          baseMap.set(lp.period, {
            ...existing,
            revenue: existing.revenue + lp.revenue,
            orders: existing.orders + lp.orders,
            tickets: (existing.tickets ?? 0) + (lp.tickets ?? 0),
          });
        } else {
          baseMap.set(lp.period, lp);
        }
      });
      return Array.from(baseMap.values()).sort((a, b) =>
        a.period.localeCompare(b.period)
      );
    }
    return base;
  }, [timelineQuery.data, liveChartPoints, period]);

  // Conversion rate
  const conversionRate = useMemo(() => {
    if (!stats.totalOrders) return 0;
    const paidOrders = (breakdownQuery.data ?? []).reduce(
      (s, e) => s + e.orderCount,
      0
    );
    return Math.min(100, Math.round((paidOrders / stats.totalOrders) * 100));
  }, [stats, breakdownQuery.data]);

  const CHART_COLORS = [
    "#00E5FF",
    "#F5C542",
    "#a78bfa",
    "#34d399",
    "#fb923c",
    "#f472b6",
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0F]">
      {/* Sticky Header */}
      <div className="border-b border-white/8 bg-[#14141C]/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="text-white/50 hover:text-white transition-colors text-sm"
            >
              ← Admin
            </Link>
            <div>
              <h1 className="text-xl font-black text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Real-Time Sales Dashboard
              </h1>
              <p className="text-xs text-white/40 mt-0.5">
                Live data · auto-refreshes every 30s
              </p>
            </div>
          </div>
          <ConnectionBadge status={status} onReconnect={reconnect} />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Revenue"
            value={stats.totalRevenue}
            subLabel="Paid orders only"
            icon={DollarSign}
            color="bg-primary/20 text-primary"
            pulse={!!latestSale}
            format="omr"
          />
          <KpiCard
            label="Tickets Sold"
            value={stats.totalTicketsSold}
            subLabel="All events"
            icon={Ticket}
            color="bg-[#F5C542]/20 text-[#F5C542]"
            pulse={!!latestSale}
            format="number"
          />
          <KpiCard
            label="Total Orders"
            value={stats.totalOrders}
            subLabel="All statuses"
            icon={ShoppingBag}
            color="bg-purple-500/20 text-purple-400"
            format="number"
          />
          <KpiCard
            label="Active Events"
            value={stats.activeEvents}
            subLabel="Upcoming"
            icon={Activity}
            color="bg-emerald-500/20 text-emerald-400"
            format="number"
          />
        </div>

        {/* ── Secondary KPIs ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl p-4 border border-white/8 bg-[#14141C]">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-white/50 font-medium">
                Conversion Rate
              </span>
            </div>
            <div className="text-2xl font-black text-white">
              {conversionRate}%
            </div>
            <div className="h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-700"
                style={{ width: `${conversionRate}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl p-4 border border-white/8 bg-[#14141C]">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-[#F5C542]" />
              <span className="text-xs text-white/50 font-medium">
                Avg. Order Value
              </span>
            </div>
            <div className="text-2xl font-black text-white">
              {stats.totalOrders > 0
                ? fmtOMR(stats.totalRevenue / stats.totalOrders)
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl p-4 border border-white/8 bg-[#14141C]">
            <div className="flex items-center gap-2 mb-2">
              <Ticket className="w-4 h-4 text-primary" />
              <span className="text-xs text-white/50 font-medium">
                Avg. Tickets / Order
              </span>
            </div>
            <div className="text-2xl font-black text-white">
              {stats.totalOrders > 0
                ? (stats.totalTicketsSold / stats.totalOrders).toFixed(1)
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl p-4 border border-white/8 bg-[#14141C]">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-purple-400" />
              <span className="text-xs text-white/50 font-medium">
                Last Sale
              </span>
            </div>
            <div className="text-lg font-black text-white">
              {latestSale
                ? fmtTime(latestSale.timestamp)
                : activityQuery.data?.[0]
                ? new Date(activityQuery.data[0].createdAt).toLocaleTimeString(
                    "en-GB",
                    { hour: "2-digit", minute: "2-digit" }
                  )
                : "—"}
            </div>
            {latestSale && (
              <div className="text-xs text-primary mt-0.5 truncate">
                {latestSale.eventTitle}
              </div>
            )}
          </div>
        </div>

        {/* ── Revenue Chart + Live Feed ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart */}
          <div className="lg:col-span-2 rounded-2xl border border-white/8 bg-[#14141C] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-base font-bold text-white">
                  Sales Timeline
                </h2>
                <p className="text-xs text-white/40 mt-0.5">
                  Revenue and order volume over time
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex rounded-lg overflow-hidden border border-white/10">
                  {(["revenue", "orders"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setChartMode(mode)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                        chartMode === mode
                          ? "bg-primary text-black"
                          : "text-white/50 hover:text-white"
                      }`}
                    >
                      {mode === "revenue" ? "Revenue" : "Orders"}
                    </button>
                  ))}
                </div>
                <div className="flex rounded-lg overflow-hidden border border-white/10">
                  {(["24h", "7d", "30d"] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPeriod(p)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                        period === p
                          ? "bg-white/10 text-white"
                          : "text-white/40 hover:text-white"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {timelineQuery.isLoading ? (
              <div className="h-56 flex items-center justify-center">
                <RefreshCw className="w-6 h-6 text-white/20 animate-spin" />
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-white/30">
                <BarChart3 className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm">No data for this period</p>
                <p className="text-xs mt-1">
                  Orders will appear here as they come in
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart
                  data={chartData}
                  margin={{ top: 5, right: 5, bottom: 0, left: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="gradRevenue"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#00E5FF"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="#00E5FF"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="gradOrders"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#F5C542"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="#F5C542"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <XAxis
                    dataKey="period"
                    tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={55}
                    tickFormatter={(v) =>
                      chartMode === "revenue" ? `${v.toFixed(0)}` : `${v}`
                    }
                  />
                  <Tooltip content={<ChartTooltip />} />
                  {chartMode === "revenue" ? (
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue (OMR)"
                      stroke="#00E5FF"
                      strokeWidth={2}
                      fill="url(#gradRevenue)"
                      dot={false}
                      activeDot={{ r: 4, fill: "#00E5FF" }}
                    />
                  ) : (
                    <Area
                      type="monotone"
                      dataKey="orders"
                      name="Orders"
                      stroke="#F5C542"
                      strokeWidth={2}
                      fill="url(#gradOrders)"
                      dot={false}
                      activeDot={{ r: 4, fill: "#F5C542" }}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Live Activity Feed */}
          <div className="rounded-2xl border border-white/8 bg-[#14141C] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-bold text-white">Live Activity</h2>
              </div>
              <span className="text-xs text-white/30">
                {mergedFeed.length} orders
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[320px]">
              {mergedFeed.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-8 text-white/20">
                  <Zap className="w-8 h-8 mb-2" />
                  <p className="text-sm">Waiting for orders…</p>
                </div>
              ) : (
                mergedFeed.map((item) => (
                  <ActivityItem
                    key={`${item.orderId}-${item.timestamp}`}
                    item={item}
                    isNew={item.orderId === newestId}
                  />
                ))
              )}
              <div ref={feedEndRef} />
            </div>
          </div>
        </div>

        {/* ── Event Breakdown Table ── */}
        <div className="rounded-2xl border border-white/8 bg-[#14141C] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/8 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                Event Sales Breakdown
              </h2>
              <p className="text-xs text-white/40 mt-0.5">
                Revenue and capacity per event
              </p>
            </div>
            <button
              onClick={() => breakdownQuery.refetch()}
              className="text-white/30 hover:text-white transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  breakdownQuery.isFetching ? "animate-spin" : ""
                }`}
              />
            </button>
          </div>
          {breakdownQuery.isLoading ? (
            <div className="p-8 flex items-center justify-center">
              <RefreshCw className="w-6 h-6 text-white/20 animate-spin" />
            </div>
          ) : (breakdownQuery.data ?? []).length === 0 ? (
            <div className="p-8 text-center text-white/30 text-sm">
              No event data yet
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                      Event
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                      Revenue
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                      Orders
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                      Tickets
                    </th>
                    <th className="px-6 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                      Capacity
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(breakdownQuery.data ?? []).map((row, i) => (
                    <tr
                      key={row.eventId}
                      className={`border-b border-white/5 hover:bg-white/3 transition-colors ${
                        i % 2 === 0 ? "" : "bg-white/[0.02]"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-white text-sm">
                          {row.eventTitle}
                        </div>
                        <div className="text-xs text-white/30 mt-0.5">
                          ID #{row.eventId}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className="text-[#F5C542] font-bold text-sm">
                          {fmtOMR(row.revenue)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className="text-white font-semibold text-sm">
                          {row.orderCount}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className="text-white font-semibold text-sm">
                          {row.ticketsSold}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden min-w-[80px]">
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${row.soldPct}%`,
                                background:
                                  row.soldPct >= 80
                                    ? "#FF3B30"
                                    : row.soldPct >= 60
                                    ? "#F5C542"
                                    : "#00E5FF",
                              }}
                            />
                          </div>
                          <span
                            className={`text-xs font-semibold w-10 text-right ${
                              row.soldPct >= 80
                                ? "text-red-400"
                                : row.soldPct >= 60
                                ? "text-[#F5C542]"
                                : "text-white/50"
                            }`}
                          >
                            {row.soldPct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── UTM Sources + Revenue Bar Chart ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* UTM Table */}
          <div className="rounded-2xl border border-white/8 bg-[#14141C] overflow-hidden">
            <div className="px-6 py-4 border-b border-white/8">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" />
                Traffic Sources (UTM)
              </h2>
              <p className="text-xs text-white/40 mt-0.5">
                Orders attributed to UTM parameters
              </p>
            </div>
            {utmQuery.isLoading ? (
              <div className="p-8 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-white/20 animate-spin" />
              </div>
            ) : (utmQuery.data ?? []).length === 0 ? (
              <div className="p-8 text-center text-white/30 text-sm">
                No UTM data yet. Add{" "}
                <code className="text-primary text-xs">?utm_source=instagram</code>{" "}
                to your links.
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {(utmQuery.data ?? []).slice(0, 8).map((row, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-6 py-3 hover:bg-white/3 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white capitalize">
                        {row.source}
                      </div>
                      {row.medium && (
                        <div className="text-xs text-white/30">
                          {row.medium}
                          {row.campaign ? ` · ${row.campaign}` : ""}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-[#F5C542]">
                        {fmtOMR(row.revenue)}
                      </div>
                      <div className="text-xs text-white/30">
                        {row.orders} orders
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Revenue by Event Bar Chart */}
          <div className="rounded-2xl border border-white/8 bg-[#14141C] p-6">
            <h2 className="text-base font-bold text-white mb-1">
              Revenue by Event
            </h2>
            <p className="text-xs text-white/40 mb-5">
              Paid revenue comparison across events
            </p>
            {breakdownQuery.isLoading ? (
              <div className="h-48 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-white/20 animate-spin" />
              </div>
            ) : (breakdownQuery.data ?? []).length === 0 ? (
              <div className="h-48 flex items-center justify-center text-white/20 text-sm">
                No data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={(breakdownQuery.data ?? []).slice(0, 6).map((d) => ({
                    name:
                      d.eventTitle.length > 16
                        ? d.eventTitle.slice(0, 16) + "…"
                        : d.eventTitle,
                    revenue: d.revenue,
                  }))}
                  margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={50}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar
                    dataKey="revenue"
                    name="Revenue (OMR)"
                    radius={[4, 4, 0, 0]}
                  >
                    {(breakdownQuery.data ?? []).slice(0, 6).map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                        fillOpacity={0.85}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Footer note */}
        <div className="flex items-center gap-2 text-xs text-white/20 pb-4">
          <Wifi className="w-3 h-3" />
          <span>
            Real-time data via Server-Sent Events (SSE). Stats auto-refresh
            every 30s as fallback. New orders appear instantly when payment is
            confirmed.
          </span>
        </div>
      </div>
    </div>
  );
}
