import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  BarChart3,
  Calendar,
  Edit,
  ExternalLink,
  LayoutDashboard,
  Plus,
  Settings,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import { Link } from "wouter";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";
import { stripHtml } from "@shared/stripHtml";

export default function AdminEvents() {
  const { user, loading } = useAuth();
  const { t, isRTL } = useLanguage();
  const utils = trpc.useUtils();
  const { data: events, isLoading } = trpc.admin.listEvents.useQuery(undefined, {
    enabled: user?.role === "admin",
  });
  const deleteEvent = trpc.admin.deleteEvent.useMutation({
    onSuccess: () => {
      utils.admin.listEvents.invalidate();
      toast.success("Event deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  if (loading || user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <p className="text-white/50">Access denied</p>
      </div>
    );
  }

  const statusColor = (s: string) => {
    switch (s) {
      case "upcoming": return "bg-blue-500/10 text-blue-400";
      case "live": return "bg-green-500/10 text-green-400";
      case "sold_out": return "bg-red-500/10 text-red-400";
      case "past": return "bg-white/5 text-white/30";
      case "draft": return "bg-yellow-500/10 text-yellow-400";
      default: return "bg-white/5 text-white/40";
    }
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-20 pb-16">
        <div className="flex gap-6 mt-6">
          {/* Sidebar */}
          <div className="w-56 shrink-0 hidden lg:block">
            <div className="sticky top-24 bg-[#14141C] rounded-2xl border border-white/5 p-3">
              {[
                { href: "/admin", icon: LayoutDashboard, label: t.admin_dashboard },
                { href: "/admin/events", icon: Calendar, label: t.admin_events },
                { href: "/admin/venues", icon: ExternalLink, label: t.admin_venues },
                { href: "/admin/cms", icon: Settings, label: t.admin_cms },
              ].map(({ href, icon: Icon, label }) => (
                <Link key={href} href={href} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/5 transition-all">
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-black text-white">{t.admin_events}</h1>
              <Link href="/admin/events/new" className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity">
                <Plus className="w-4 h-4" />
                {t.admin_create_event}
              </Link>
            </div>

            <div className="bg-[#14141C] rounded-2xl border border-white/5 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/5">
                      {["Event", "Description", "Date", "Venue", "Status", "Tickets", "Revenue", "Actions"].map((h) => (
                        <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading && (
                      <tr><td colSpan={8} className="px-5 py-8 text-center text-white/30 text-sm">Loading...</td></tr>
                    )}
                    {events?.map((event) => (
                      <tr key={event.id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={event.imageUrl || "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=80&q=60"}
                              alt={event.title}
                              className="w-10 h-10 rounded-lg object-cover"
                            />
                            <div>
                              <div className="font-semibold text-white text-sm">{event.title}</div>
                              <div className="text-white/30 text-xs">{event.category}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 max-w-[200px]">
                          {(event as any).description ? (
                            <span className="text-white/50 text-xs leading-relaxed line-clamp-2">
                              {stripHtml((event as any).description, 100)}
                            </span>
                          ) : (
                            <span className="text-white/20 text-xs italic">No description</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-white/60 text-sm whitespace-nowrap">
                          {new Date(event.date).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3 text-white/60 text-sm">{event.venueName || "—"}</td>
                        <td className="px-5 py-3">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusColor(event.status || "draft")}`}>
                            {event.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-white/60 text-sm">
                          {event.ticketsSold ?? 0} / {event.totalCapacity ?? "∞"}
                        </td>
                        <td className="px-5 py-3 text-white font-semibold text-sm">
                          {Number(event.priceFrom ?? 0).toFixed(3)} OMR
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            <Link href={`/admin/events/${event.id}/edit`}>
                              <button className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all">
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                            </Link>
                            <Link href={`/admin/events/${event.id}/analytics`}>
                              <button className="p-1.5 rounded-lg text-white/40 hover:text-primary hover:bg-primary/5 transition-all">
                                <BarChart3 className="w-3.5 h-3.5" />
                              </button>
                            </Link>
                            <Link href={`/admin/events/${event.id}/attendees`}>
                              <button className="p-1.5 rounded-lg text-white/40 hover:text-accent hover:bg-accent/5 transition-all">
                                <Users className="w-3.5 h-3.5" />
                              </button>
                            </Link>
                            <a href={`/events/${event.slug}`} target="_blank" rel="noopener noreferrer">
                              <button className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all">
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            </a>
                            <button
                              onClick={() => {
                                if (confirm("Delete this event?")) {
                                  deleteEvent.mutate({ id: event.id });
                                }
                              }}
                              className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-400/5 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {events?.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-12 text-center">
                          <Ticket className="w-10 h-10 text-white/20 mx-auto mb-3" />
                          <p className="text-white/30 text-sm">No events yet</p>
                          <Link href="/admin/events/new" className="text-primary text-sm hover:underline mt-2 inline-block">Create your first event →</Link>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
