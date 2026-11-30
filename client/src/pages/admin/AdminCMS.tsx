import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Calendar,
  ExternalLink,
  LayoutDashboard,
  Save,
  Settings,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";

export default function AdminCMS() {
  const { user } = useAuth();
  const { t, isRTL } = useLanguage();
  const utils = trpc.useUtils();

  const { data: cmsData } = trpc.admin.getCmsSettings.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const setCms = trpc.admin.setCmsSetting.useMutation({
    onSuccess: () => {
      toast.success("Settings saved!");
      utils.admin.getCmsSettings.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const [heroHeadline, setHeroHeadline] = useState("");
  const [heroHeadlineAr, setHeroHeadlineAr] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [heroSubtitleAr, setHeroSubtitleAr] = useState("");
  const [trustStrip, setTrustStrip] = useState("");
  const [socialProofTitle, setSocialProofTitle] = useState("");
  const [socialProofTitleAr, setSocialProofTitleAr] = useState("");
  const [announcementBanner, setAnnouncementBanner] = useState("");
  const [announcementBannerAr, setAnnouncementBannerAr] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("97655228");

  useEffect(() => {
    if (!cmsData) return;
    const get = (key: string): string => String(cmsData.find((c) => c.key === key)?.value ?? "");
    setHeroHeadline(get("hero_headline") || "Oman's Premier Event Experience");
    setHeroHeadlineAr(get("hero_headline_ar") || "تجربة الفعاليات الأولى في عُمان");
    setHeroSubtitle(get("hero_subtitle") || "Discover and book the best events across Oman. Instant QR tickets, zero hassle.");
    setHeroSubtitleAr(get("hero_subtitle_ar") || "اكتشف وأحجز أفضل الفعاليات في عُمان");
    setTrustStrip(get("trust_strip") || "");
    setSocialProofTitle(get("social_proof_title") || "Trusted by thousands of event-goers");
    setSocialProofTitleAr(get("social_proof_title_ar") || "موثوق به من قبل آلاف محبي الفعاليات");
    setAnnouncementBanner(get("announcement_banner") || "");
    setAnnouncementBannerAr(get("announcement_banner_ar") || "");
    setWhatsappNumber(get("whatsapp_number") || "97655228");
  }, [cmsData]);

  const saveAll = async () => {
    const settings = [
      ["hero_headline", heroHeadline],
      ["hero_headline_ar", heroHeadlineAr],
      ["hero_subtitle", heroSubtitle],
      ["hero_subtitle_ar", heroSubtitleAr],
      ["social_proof_title", socialProofTitle],
      ["social_proof_title_ar", socialProofTitleAr],
      ["announcement_banner", announcementBanner],
      ["announcement_banner_ar", announcementBannerAr],
      ["whatsapp_number", whatsappNumber],
    ];
    for (const [key, value] of settings) {
      await setCms.mutateAsync({ key, value });
    }
  };

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <p className="text-white/50">Access denied</p>
      </div>
    );
  }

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
              <div>
                <h1 className="text-2xl font-black text-white">{t.admin_cms}</h1>
                <p className="text-white/40 text-sm mt-1">Edit homepage content, hero text, and site settings</p>
              </div>
              <button
                onClick={saveAll}
                disabled={setCms.isPending}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                <Save className="w-4 h-4" />
                {setCms.isPending ? "Saving..." : t.admin_save}
              </button>
            </div>

            <div className="space-y-6">
              {/* Hero Section */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">🏠 Hero Section</h2>
                <p className="text-white/40 text-xs mb-4">This text appears on the homepage hero. The featured event is set by marking an event as "Featured" in the Events admin.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Hero Headline (EN)</label>
                    <input
                      value={heroHeadline}
                      onChange={(e) => setHeroHeadline(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Hero Headline (AR) — عنوان البطل</label>
                    <input
                      dir="rtl"
                      value={heroHeadlineAr}
                      onChange={(e) => setHeroHeadlineAr(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Hero Subtitle (EN)</label>
                    <textarea
                      value={heroSubtitle}
                      onChange={(e) => setHeroSubtitle(e.target.value)}
                      rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50 resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Hero Subtitle (AR)</label>
                    <textarea
                      dir="rtl"
                      value={heroSubtitleAr}
                      onChange={(e) => setHeroSubtitleAr(e.target.value)}
                      rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50 resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Social Proof */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">⭐ Social Proof Section</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Section Title (EN)</label>
                    <input
                      value={socialProofTitle}
                      onChange={(e) => setSocialProofTitle(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Section Title (AR)</label>
                    <input
                      dir="rtl"
                      value={socialProofTitleAr}
                      onChange={(e) => setSocialProofTitleAr(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                    />
                  </div>
                </div>
              </div>

              {/* Announcement Banner */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-2">📢 Announcement Banner</h2>
                <p className="text-white/40 text-xs mb-4">Leave empty to hide the banner. Appears at the top of the site.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Banner Text (EN)</label>
                    <input
                      value={announcementBanner}
                      onChange={(e) => setAnnouncementBanner(e.target.value)}
                      placeholder="e.g. 🎉 Summer Festival tickets now available!"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/50 block mb-1.5">Banner Text (AR)</label>
                    <input
                      dir="rtl"
                      value={announcementBannerAr}
                      onChange={(e) => setAnnouncementBannerAr(e.target.value)}
                      placeholder="مثال: 🎉 تذاكر مهرجان الصيف متاحة الآن!"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50"
                    />
                  </div>
                </div>
              </div>

              {/* WhatsApp */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-2">💬 WhatsApp Settings</h2>
                <p className="text-white/40 text-xs mb-4">The WhatsApp number used for all support and reserve CTAs across the site.</p>
                <div>
                  <label className="text-xs font-semibold text-white/50 block mb-1.5">WhatsApp Number (include country code, no +)</label>
                  <input
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="97655228"
                    className="w-full max-w-xs bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                  />
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5">
                <h2 className="font-bold text-primary mb-3">📖 Admin Instructions</h2>
                <ul className="space-y-2 text-white/60 text-sm">
                  <li>• <strong className="text-white">Featured Event:</strong> Go to Events → Edit an event → Set "Is Featured" to true. Only one event should be featured at a time.</li>
                  <li>• <strong className="text-white">This Weekend / Happening Soon:</strong> These are automatically populated from events with upcoming dates.</li>
                  <li>• <strong className="text-white">Ticket Tiers:</strong> When creating/editing an event, add tiers with prices, inventory, and optional countdown timers.</li>
                  <li>• <strong className="text-white">Urgency:</strong> Set "Selling Fast Threshold" on a tier — when remaining tickets fall below this number, the "Selling Fast" chip appears.</li>
                  <li>• <strong className="text-white">Promo Codes:</strong> Create per-event promo codes with percentage or fixed discounts from the Events analytics page.</li>
                  <li>• <strong className="text-white">Analytics:</strong> Click the chart icon on any event to see revenue, UTM sources, and promo code performance.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
