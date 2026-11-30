import { CheckCircle, Crown, Flame, Shield, Sparkles, Star, Zap } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { useAuth } from "../_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import RecommendationRow from "../components/RecommendationRow";
import SearchAutocomplete from "../components/SearchAutocomplete";
import WhatsAppButton from "../components/WhatsAppButton";
import { useLanguage } from "../contexts/LanguageContext";
import { trpc } from "../lib/trpc";

const VIP_PERKS_EN = [
  { icon: Crown, title: "Priority Entry", desc: "Skip the queue with dedicated VIP lanes at every event." },
  { icon: Star, title: "Premium Seating", desc: "Reserved front-row and lounge seating with unobstructed views." },
  { icon: Zap, title: "Exclusive Access", desc: "Backstage passes, artist meet & greets, and private receptions." },
  { icon: CheckCircle, title: "Concierge Support", desc: "Dedicated WhatsApp concierge for booking and on-site assistance." },
  { icon: Sparkles, title: "Complimentary F&B", desc: "Welcome drinks and premium refreshments included." },
  { icon: Flame, title: "Early Bird Offers", desc: "First access to limited VIP releases before public sale." },
];

const VIP_PERKS_AR = [
  { icon: Crown, title: "دخول ذو أولوية", desc: "تجاوز الطوابير مع ممرات VIP المخصصة في كل فعالية." },
  { icon: Star, title: "مقاعد فاخرة", desc: "مقاعد في الصف الأمامي والصالات المخصصة بإطلالات غير مقيدة." },
  { icon: Zap, title: "وصول حصري", desc: "تصاريح الكواليس، لقاءات الفنانين، والاستقبالات الخاصة." },
  { icon: CheckCircle, title: "دعم الكونسيرج", desc: "كونسيرج مخصص عبر واتساب للحجز والمساعدة في الموقع." },
  { icon: Sparkles, title: "مأكولات ومشروبات مجانية", desc: "مشروبات ترحيبية ومرطبات فاخرة مشمولة." },
  { icon: Flame, title: "عروض الحجز المبكر", desc: "أول وصول إلى إصدارات VIP المحدودة قبل البيع العام." },
];

const MEMBERSHIP_TIERS = [
  {
    id: "silver",
    name: "Silver",
    nameAr: "فضي",
    price: "15.000",
    period: "/ month",
    periodAr: "/ شهر",
    color: "from-slate-400/20 to-slate-500/10",
    border: "border-slate-400/30",
    badge: "bg-slate-400/20 text-slate-300",
    perks: ["Priority queue access", "10% ticket discount", "Monthly newsletter"],
    perksAr: ["أولوية في الطابور", "خصم 10% على التذاكر", "نشرة شهرية"],
  },
  {
    id: "gold",
    name: "Gold",
    nameAr: "ذهبي",
    price: "35.000",
    period: "/ month",
    periodAr: "/ شهر",
    color: "from-amber-500/25 to-amber-600/10",
    border: "border-amber-500/40",
    badge: "bg-amber-500/20 text-amber-300",
    featured: true,
    perks: ["All Silver perks", "Dedicated VIP lane", "20% ticket discount", "Early access to new events"],
    perksAr: ["جميع مزايا الفضي", "ممر VIP مخصص", "خصم 20% على التذاكر", "وصول مبكر للفعاليات الجديدة"],
  },
  {
    id: "platinum",
    name: "Platinum",
    nameAr: "بلاتيني",
    price: "75.000",
    period: "/ month",
    periodAr: "/ شهر",
    color: "from-cyan-400/20 to-cyan-500/10",
    border: "border-cyan-400/30",
    badge: "bg-cyan-400/20 text-cyan-300",
    perks: ["All Gold perks", "Backstage access", "Artist meet & greets", "Complimentary F&B", "Personal concierge"],
    perksAr: ["جميع مزايا الذهبي", "وصول للكواليس", "لقاءات الفنانين", "مأكولات ومشروبات مجانية", "كونسيرج شخصي"],
  },
];

export default function VipAccess() {
  const { t, isRTL, language } = useLanguage();
  const { isAuthenticated } = useAuth();
  const perks = language === "ar" ? VIP_PERKS_AR : VIP_PERKS_EN;

  const { data: trendingVip = [], isLoading: trendingLoading } = trpc.recommendations.trending.useQuery({ limit: 6 });
  const { data: festivals = [], isLoading: festivalsLoading } = trpc.recommendations.festivals.useQuery({ limit: 4 });

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>VIP Access — Exclusive Event Experiences in Oman</title>
        <meta name="description" content="Unlock VIP access to Oman's best events. Priority entry, premium seating, backstage passes, and dedicated concierge support on omanevents.live." />
        <meta property="og:title" content="VIP Access — Oman Events" />
        <link rel="canonical" href="https://omanevents.live/vip" />
      </Helmet>
      <Navigation />

      {/* ─── Hero ────────────────────────────────────────────────────────────── */}
      <div className="relative pt-20 overflow-hidden">
        {/* Gold gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a1200] via-[#0B0B0F] to-[#0B0B0F]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-amber-500/8 rounded-full blur-3xl pointer-events-none" />

        <div className="relative container py-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-widest mb-5">
            <Crown className="w-3.5 h-3.5" />
            {t.vip_badge}
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white mb-4 leading-tight">
            {t.vip_title}
          </h1>
          <p className="text-white/60 text-lg mb-8 max-w-xl mx-auto">{t.vip_subtitle}</p>

          {/* VIP Search */}
          <div className="max-w-lg mx-auto">
            <SearchAutocomplete
              variant="hero"
              placeholder={t.vip_search_placeholder}
            />
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {["Concerts", "Festivals", "Nightlife", "Cultural", "Sports"].map((cat) => (
              <Link
                key={cat}
                href={`/events?category=${encodeURIComponent(cat)}`}
                className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-white/60 hover:text-amber-400 hover:border-amber-400/30 transition-all"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ─── VIP Perks ───────────────────────────────────────────────────────── */}
      <div className="container py-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-black text-white mb-2">{t.vip_perks_title}</h2>
          <div className="w-16 h-0.5 bg-amber-500/60 mx-auto rounded-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {perks.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-[#14141C]/60 border border-white/8 rounded-2xl p-6 hover:border-amber-500/30 hover:bg-amber-500/5 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center mb-4 group-hover:bg-amber-500/25 transition-colors">
                <Icon className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-white font-bold mb-1.5">{title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Membership Tiers ────────────────────────────────────────────── */}
      <div className="container py-14">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-black text-white mb-2">
            {language === "ar" ? "اختر عضويتك" : "Choose Your Membership"}
          </h2>
          <p className="text-white/50 text-sm max-w-md mx-auto">
            {language === "ar"
              ? "انضم إلى مجتمع VIP واستمتع بمزايا حصرية في كل فعالية"
              : "Join the VIP community and enjoy exclusive perks at every event"}
          </p>
          <div className="w-16 h-0.5 bg-amber-500/60 mx-auto rounded-full mt-4" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {MEMBERSHIP_TIERS.map((tier) => {
            const tierPerks = language === "ar" ? tier.perksAr : tier.perks;
            const tierName = language === "ar" ? tier.nameAr : tier.name;
            const tierPeriod = language === "ar" ? tier.periodAr : tier.period;
            return (
              <div
                key={tier.id}
                className={`relative bg-gradient-to-b ${tier.color} border ${tier.border} rounded-2xl p-6 flex flex-col ${
                  tier.featured ? "ring-1 ring-amber-500/50 shadow-lg shadow-amber-500/10" : ""
                }`}
              >
                {tier.featured && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-amber-500 text-black text-xs font-black uppercase tracking-widest">
                    {language === "ar" ? "الأكثر شعبية" : "Most Popular"}
                  </div>
                )}
                <div className="mb-5">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 ${tier.badge}`}>
                    <Crown className="w-3 h-3" />
                    {tierName}
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">{tier.price}</span>
                    <span className="text-white/50 text-sm">{t.common_omr} {tierPeriod}</span>
                  </div>
                </div>
                <ul className="space-y-2.5 flex-1 mb-6">
                  {tierPerks.map((perk, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-white/80">
                      <CheckCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      {perk}
                    </li>
                  ))}
                </ul>
                {isAuthenticated ? (
                  <button
                    onClick={() => { /* TODO: membership checkout */ }}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                      tier.featured
                        ? "bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/20"
                        : "bg-white/10 hover:bg-white/15 text-white"
                    }`}
                  >
                    <Shield className="w-4 h-4 inline mr-1.5" />
                    {language === "ar" ? `اشترك في ${tierName}` : `Subscribe to ${tierName}`}
                  </button>
                ) : (
                  <a
                    href={getLoginUrl()}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-all text-center block ${
                      tier.featured
                        ? "bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/20"
                        : "bg-white/10 hover:bg-white/15 text-white"
                    }`}
                  >
                    {language === "ar" ? "سجّل الدخول للاشتراك" : "Sign in to Subscribe"}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Trending VIP Experiences ────────────────────────────────────────── */}
      <RecommendationRow
        title={t.vip_trending}
        subtitle={t.vip_trending_subtitle}
        icon={Crown}
        iconColor="text-amber-400"
        tagVariant="gold"
        events={trendingVip}
        isLoading={trendingLoading}
        viewAllHref="/events?sort=popular"
        viewAllLabel={t.home_view_all}
        cols="3"
      />

      {/* ─── Don't Miss These Festivals ──────────────────────────────────────── */}
      <div className="bg-[#14141C]/30">
        <RecommendationRow
          title={t.home_festivals}
          subtitle={t.home_festivals_subtitle}
          icon={Sparkles}
          iconColor="text-primary"
          tagVariant="default"
          events={festivals}
          isLoading={festivalsLoading}
          viewAllHref="/events?category=Festival"
          viewAllLabel={t.home_view_all}
          cols="4"
        />
      </div>

      {/* ─── CTA ─────────────────────────────────────────────────────────────── */}
      <div className="container py-16 text-center">
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-amber-500/10 border border-amber-500/20 rounded-3xl p-10">
          <Crown className="w-12 h-12 text-amber-400 mx-auto mb-4" />
          <h2 className="text-3xl font-black text-white mb-3">Ready for the VIP Experience?</h2>
          <p className="text-white/50 mb-6 max-w-md mx-auto">Browse all premium events and secure your exclusive access today.</p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition-all shadow-lg shadow-amber-500/20"
          >
            <Sparkles className="w-4 h-4" />
            Browse All Events
          </Link>
        </div>
      </div>

      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
