import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarClock,
  DollarSign,
  ExternalLink,
  LayoutDashboard,
  Megaphone,
  Plus,
  QrCode,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link } from "wouter";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";

function AdminSidebar() {
  const { t } = useLanguage();
  const navItems = [
    { href: "/admin", icon: LayoutDashboard, label: t.admin_dashboard },
    { href: "/admin/events", icon: Calendar, label: t.admin_events },
    { href: "/admin/analytics", icon: BarChart3, label: "Live Analytics" },
    { href: "/admin/venues", icon: ExternalLink, label: t.admin_venues },
    { href: "/admin/cms", icon: Settings, label: t.admin_cms },
    { href: "/admin/checkin", icon: QrCode, label: "QR Check-In" },
    { href: "/admin/push", icon: Bell, label: "Push Broadcast" },
    { href: "/admin/broadcast", icon: Megaphone, label: "Broadcast Notifications" },
    { href: "/admin/enquiries", icon: Tag, label: "Investor Enquiries" },
    { href: "/admin/organizer-enquiries", icon: Users, label: "Organizer Enquiries" },
    { href: "/admin/paypal-orders", icon: DollarSign, label: "PayPal Orders" },
    { href: "/admin/orders", icon: ShoppingBag, label: "Orders" },
    { href: "/admin/payment-health", icon: Shield, label: "Payment Health" },
    { href: "/admin/date-shift", icon: CalendarClock, label: "Bulk Date Shift" },
  ];

  return (
    <div className="w-56 shrink-0 hidden lg:block">
      <div className="sticky top-24 bg-[#14141C] rounded-2xl border border-white/5 p-3">
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/5 transition-all"
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, isAuthenticated, loading } = useAuth();
  const { t, isRTL } = useLanguage();
  const { data: stats } = trpc.admin.getDashboardStats.useQuery(undefined, {
    enabled: user?.role === "admin",
  });
  const { data: recentOrders } = trpc.admin.getRecentOrders.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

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
          <a href={getLoginUrl()} className="text-primary hover:underline">{t.nav_sign_in}</a>
        </div>
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/50 mb-4">Access denied. Admin privileges required.</p>
          <Link href="/" className="text-primary hover:underline">{t.common_back}</Link>
        </div>
      </div>
    );
  }

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-20 pb-16">
        <div className="flex gap-6 mt-6">
          <AdminSidebar />
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-2xl font-black text-white">{t.admin_dashboard}</h1>
                <p className="text-white/40 text-sm mt-1">Welcome back, {user?.name}</p>
              </div>
              <Link
                href="/admin/events/new"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                {t.admin_create_event}
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { icon: DollarSign, label: t.admin_revenue, value: stats ? `${Number(stats.totalRevenue).toFixed(3)} OMR` : "—", color: "text-green-400", bg: "bg-green-400/10" },
                { icon: Ticket, label: t.admin_tickets_sold, value: stats?.totalTicketsSold?.toString() ?? "—", color: "text-primary", bg: "bg-primary/10" },
                { icon: Calendar, label: "Active Events", value: stats?.activeEvents?.toString() ?? "—", color: "text-accent", bg: "bg-accent/10" },
                { icon: Users, label: "Total Orders", value: stats?.totalOrders?.toString() ?? "—", color: "text-purple-400", bg: "bg-purple-400/10" },
              ].map(({ icon: Icon, label, value, color, bg }) => (
                <div key={label} className="bg-[#14141C] rounded-2xl p-5 border border-white/5">
                  <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <div className="text-2xl font-black text-white">{value}</div>
                  <div className="text-white/40 text-xs mt-1">{label}</div>
                </div>
              ))}
            </div>

            {/* Recent Orders */}
            <div className="bg-[#14141C] rounded-2xl border border-white/5 overflow-hidden mb-6">
              <div className="flex items-center justify-between p-5 border-b border-white/5">
                <h2 className="font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Recent Orders
                </h2>
                <Link href="/admin/events" className="text-primary text-sm hover:underline">{t.common_see_all}</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/5">
                      {["Reference", "Event", "Customer", "Amount", "Status", "Date"].map((h) => (
                        <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders?.map((order) => (
                      <tr key={order.id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                        <td className="px-5 py-3 font-mono text-primary text-sm">{order.reference}</td>
                        <td className="px-5 py-3 text-white/70 text-sm">{order.eventTitle || "—"}</td>
                        <td className="px-5 py-3 text-white/70 text-sm">{order.guestName || "—"}</td>
                        <td className="px-5 py-3 text-white font-semibold text-sm">{Number(order.total).toFixed(3)} OMR</td>
                        <td className="px-5 py-3">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                            order.status === "paid" ? "bg-green-500/10 text-green-400" :
                            order.status === "pending" ? "bg-yellow-500/10 text-yellow-400" :
                            "bg-red-500/10 text-red-400"
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-white/40 text-sm">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                    {(!recentOrders || recentOrders.length === 0) && (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-white/30 text-sm">No orders yet</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick links */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { href: "/admin/events/new", icon: Plus, label: "Create New Event", desc: "Add a new event with tickets and tiers", color: "text-primary" },
                { href: "/admin/analytics", icon: BarChart3, label: "Live Sales Dashboard", desc: "Real-time revenue, tickets sold, and activity feed", color: "text-emerald-400" },
                { href: "/admin/cms", icon: Settings, label: "Edit Homepage", desc: "Update featured event and homepage content", color: "text-accent" },
                { href: "/admin/checkin", icon: QrCode, label: "QR Check-In Scanner", desc: "Scan attendee tickets at the door with your camera", color: "text-[#F5C542]" },
                { href: "/admin/push", icon: Bell, label: "Push Broadcast", desc: "Send push notifications to all subscribers or event buyers", color: "text-primary" },
                { href: "/admin/broadcast", icon: Megaphone, label: "Broadcast Notifications", desc: "Send in-app and push notifications to all users", color: "text-amber-400" },
                { href: "/admin/enquiries", icon: Tag, label: "Investor Enquiries", desc: "View and manage investor enquiry submissions", color: "text-green-400" },
                { href: "/admin/organizer-enquiries", icon: Users, label: "Organizer Enquiries", desc: "View and manage organizer applications", color: "text-teal-400" },
                { href: "/admin/paypal-orders", icon: DollarSign, label: "PayPal Orders", desc: "View all PayPal transactions, capture status, and USD amounts", color: "text-[#009cde]" },
              ].map(({ href, icon: Icon, label, desc, color }) => (
                <Link key={href} href={href} className="block">
                  <div className="bg-[#14141C] rounded-2xl p-5 border border-white/5 hover:border-white/15 transition-all group">
                    <Icon className={`w-6 h-6 ${color} mb-3`} />
                    <div className="font-semibold text-white text-sm group-hover:text-primary transition-colors">{label}</div>
                    <div className="text-white/40 text-xs mt-1">{desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
