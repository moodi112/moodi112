import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Calendar,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";

export default function AdminVenues() {
  const { user } = useAuth();
  const { t, isRTL } = useLanguage();
  const utils = trpc.useUtils();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    slug: "", name: "", nameAr: "", city: "Muscat", address: "", description: "",
    capacity: "", imageUrl: "", lat: "", lng: "",
  });

  const { data: venues, isLoading } = trpc.admin.listVenues.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const createVenue = trpc.admin.createVenue.useMutation({
    onSuccess: () => {
      toast.success("Venue created!");
      utils.admin.listVenues.invalidate();
      setShowForm(false);
      setForm({ slug: "", name: "", nameAr: "", city: "Muscat", address: "", description: "", capacity: "", imageUrl: "", lat: "", lng: "" });
    },
    onError: (err) => toast.error(err.message),
  });

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <p className="text-white/50">Access denied</p>
      </div>
    );
  }

  const handleSubmit = () => {
    if (!form.slug || !form.name || !form.city) {
      toast.error("Slug, name, and city are required");
      return;
    }
    createVenue.mutate({
      ...form,
      capacity: form.capacity ? Number(form.capacity) : undefined,
    });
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
              <h1 className="text-2xl font-black text-white">{t.admin_venues}</h1>
              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity"
              >
                {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showForm ? "Cancel" : "Add Venue"}
              </button>
            </div>

            {/* Create form */}
            {showForm && (
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5 mb-6">
                <h2 className="font-bold text-white mb-4">New Venue</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { key: "slug", label: "Slug (URL-friendly)", placeholder: "muscat-grand-hall" },
                    { key: "name", label: "Name (EN)", placeholder: "Muscat Grand Hall" },
                    { key: "nameAr", label: "Name (AR)", placeholder: "قاعة مسقط الكبرى" },
                    { key: "city", label: "City", placeholder: "Muscat" },
                    { key: "address", label: "Address", placeholder: "Al Qurum, Muscat" },
                    { key: "capacity", label: "Capacity", placeholder: "5000" },
                    { key: "imageUrl", label: "Image URL", placeholder: "https://..." },
                    { key: "lat", label: "Latitude", placeholder: "23.5880" },
                    { key: "lng", label: "Longitude", placeholder: "58.3829" },
                  ].map(({ key, label, placeholder }) => (
                    <div key={key}>
                      <label className="text-xs font-semibold text-white/50 block mb-1.5">{label}</label>
                      <input
                        value={form[key as keyof typeof form]}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                        placeholder={placeholder}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                      />
                    </div>
                  ))}
                  <div className="md:col-span-2">
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Description</label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      rows={3}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50 resize-none"
                    />
                  </div>
                </div>
                <button
                  onClick={handleSubmit}
                  disabled={createVenue.isPending}
                  className="mt-4 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-opacity"
                >
                  {createVenue.isPending ? "Creating..." : "Create Venue"}
                </button>
              </div>
            )}

            {/* Venues list */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {isLoading && [1, 2, 3].map((i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
              {venues?.map((venue) => (
                <div key={venue.id} className="bg-[#14141C] rounded-2xl p-4 border border-white/5 flex items-center gap-4">
                  <img
                    src={venue.imageUrl || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=120&q=60"}
                    alt={venue.name}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-sm">{venue.name}</div>
                    {venue.nameAr && <div className="text-white/40 text-xs" dir="rtl">{venue.nameAr}</div>}
                    <div className="flex items-center gap-1 text-white/40 text-xs mt-1">
                      <MapPin className="w-3 h-3" />
                      {venue.city}{venue.address && ` · ${venue.address}`}
                    </div>
                    {venue.capacity && <div className="text-white/30 text-xs mt-0.5">Capacity: {venue.capacity.toLocaleString()}</div>}
                  </div>
                </div>
              ))}
              {venues?.length === 0 && (
                <div className="col-span-2 text-center py-12 text-white/30">
                  <MapPin className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No venues yet. Add your first venue above.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
