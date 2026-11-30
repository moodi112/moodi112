import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronRight,
  Globe,
  Landmark,
  Mail,
  MapPin,
  Rocket,
  Send,
  Shield,
  Smartphone,
  Star,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { z } from "zod";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import { useLanguage } from "../contexts/LanguageContext";
import { trpc } from "../lib/trpc";

// ─── Client-side Zod schema ───────────────────────────────────────────────────
const investorSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  organisation: z.string().max(255).optional(),
  interestArea: z.enum(["general", "partnership", "fintech", "other"]),
  message: z.string().max(2000, "Message must be 2000 characters or fewer").optional(),
});
type InvestorFormErrors = Partial<Record<keyof z.infer<typeof investorSchema>, string>>;

// ─── Animated counter hook ────────────────────────────────────────────────────
function useCountUp(target: number, duration = 1800, start = false) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime: number | null = null;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [start, target, duration]);
  return value;
}

// ─── Intersection observer hook ──────────────────────────────────────────────
function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

// ─── Stat card with animated counter ─────────────────────────────────────────
interface StatCardProps {
  value: number;
  suffix: string;
  prefix?: string;
  label: string;
  icon: React.ElementType;
  color: string;
  inView: boolean;
  duration?: number;
}
function StatCard({ value, suffix, prefix = "", label, icon: Icon, color, inView, duration }: StatCardProps) {
  const count = useCountUp(value, duration ?? 1800, inView);
  return (
    <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5 flag-stripe flex flex-col gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="text-3xl font-black text-white tabular-nums">
        {prefix}{count.toLocaleString()}{suffix}
      </div>
      <p className="text-sm text-white/50 font-medium">{label}</p>
    </div>
  );
}

// ─── Investor Enquiry Form ────────────────────────────────────────────────────
function InvestorEnquiryForm() {
  const { t, isRTL } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [interestArea, setInterestArea] = useState<"general" | "partnership" | "fintech" | "other">("general");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<InvestorFormErrors>({});

  const submitMutation = trpc.investors.submitEnquiry.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName(""); setEmail(""); setOrganisation(""); setMessage("");
      setErrors({});
    },
    onError: (err) => {
      toast.error(t.inv_form_error + (err.message ? ` (${err.message})` : ""));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = investorSchema.safeParse({
      name,
      email,
      organisation: organisation || undefined,
      interestArea,
      message: message || undefined,
    });
    if (!result.success) {
      const fieldErrors: InvestorFormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof InvestorFormErrors;
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    submitMutation.mutate(result.data);
  };

  if (submitted) {
    return (
      <div className="text-center py-10">
        <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-2xl font-black text-white mb-3">{t.inv_form_success_title}</h3>
        <p className="text-white/60 leading-relaxed max-w-sm mx-auto">{t.inv_form_success_body}</p>
        <button
          onClick={() => setSubmitted(false)}
          className="mt-6 text-sm text-primary hover:text-primary/80 underline underline-offset-2 transition-colors"
        >
          {isRTL ? "إرسال استفسار آخر" : "Send another enquiry"}
        </button>
      </div>
    );
  }

  const inputCls = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all text-sm";
  const inputErrCls = " border-red-500/60 focus:border-red-500/80 focus:ring-red-500/20";
  const labelCls = "block text-sm font-semibold text-white/70 mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{t.inv_form_name} *</label>
          <input
            type="text"
            maxLength={255}
            value={name}
            onChange={(e) => { setName(e.target.value); setErrors((prev) => ({ ...prev, name: undefined })); }}
            placeholder={isRTL ? "محمد الراشدي" : "Ahmed Al-Rashidi"}
            className={inputCls + (errors.name ? inputErrCls : "")}
          />
          {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
        </div>
        <div>
          <label className={labelCls}>{t.inv_form_email} *</label>
          <input
            type="email"
            maxLength={255}
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((prev) => ({ ...prev, email: undefined })); }}
            placeholder={isRTL ? "ahmed@example.com" : "ahmed@example.com"}
            className={inputCls + (errors.email ? inputErrCls : "")}
          />
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{t.inv_form_organisation}</label>
          <input
            type="text"
            maxLength={255}
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
            placeholder={isRTL ? "شركة مثال" : "Example Corp"}
            className={inputCls}
          />
          {errors.organisation && <p className="text-red-400 text-xs mt-1">{errors.organisation}</p>}
        </div>
        <div>
          <label className={labelCls}>{t.inv_form_interest} *</label>
          <select
            value={interestArea}
            onChange={(e) => { setInterestArea(e.target.value as typeof interestArea); setErrors((prev) => ({ ...prev, interestArea: undefined })); }}
            className={inputCls + " cursor-pointer" + (errors.interestArea ? inputErrCls : "")}
          >
            <option value="general">{t.inv_form_interest_general}</option>
            <option value="partnership">{t.inv_form_interest_partnership}</option>
            <option value="fintech">{t.inv_form_interest_fintech}</option>
            <option value="other">{t.inv_form_interest_other}</option>
          </select>
          {errors.interestArea && <p className="text-red-400 text-xs mt-1">{errors.interestArea}</p>}
        </div>
      </div>

      <div>
        <label className={labelCls}>{t.inv_form_message}</label>
        <textarea
          maxLength={2000}
          rows={4}
          value={message}
          onChange={(e) => { setMessage(e.target.value); setErrors((prev) => ({ ...prev, message: undefined })); }}
          placeholder={isRTL ? "أخبرنا المزيد عن اهتمامك..." : "Tell us more about your interest..."}
          className={inputCls + " resize-none" + (errors.message ? inputErrCls : "")}
        />
        <div className="flex items-center justify-between mt-1">
          {errors.message ? <p className="text-red-400 text-xs">{errors.message}</p> : <span />}
          <p className="text-xs text-white/25">{message.length}/2000</p>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitMutation.isPending}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all hover:scale-[1.01] disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-primary/20"
      >
        {submitMutation.isPending ? (
          <>
            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            {t.inv_form_submitting}
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            {t.inv_form_submit}
          </>
        )}
      </button>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Investors() {
  const { t, isRTL } = useLanguage();
  const { ref: statsRef, inView: statsInView } = useInView(0.15);
  const { ref: fintechRef, inView: fintechInView } = useInView(0.15);

  const stats: StatCardProps[] = [
    { value: 240,  suffix: "+", label: t.inv_stat_events,      icon: Star,       color: "bg-purple-500/20",  inView: statsInView },
    { value: 18500, suffix: "+", label: t.inv_stat_tickets,    icon: TrendingUp, color: "bg-primary/20",     inView: statsInView, duration: 2200 },
    { value: 8,    suffix: "",  label: t.inv_stat_cities,      icon: MapPin,     color: "bg-green-500/20",   inView: statsInView },
    { value: 142,  suffix: "K+", label: t.inv_stat_gmv,        icon: BarChart3,  color: "bg-accent/20",      inView: statsInView, duration: 2400 },
    { value: 3200, suffix: "+", label: t.inv_stat_subscribers, icon: Users,      color: "bg-blue-500/20",    inView: statsInView, duration: 2000 },
    { value: 16,   suffix: "%", label: t.inv_stat_growth,      icon: Rocket,     color: "bg-orange-500/20",  inView: statsInView },
  ];

  const whyPoints = [
    { icon: Smartphone, title: "Offline-First PWA", desc: "Installed on home screens. Works without connectivity. Push notifications built-in." },
    { icon: Shield,     title: "Thawani-Powered Payments", desc: "First non-bank fintech license from the CBO. Seamless OMR checkout, no card friction." },
    { icon: Globe,      title: "Bilingual by Design", desc: "Full Arabic RTL support across every page, component, and notification." },
    { icon: Zap,        title: "Real-Time Ticketing", desc: "QR tickets delivered instantly. Seat selection, tier pricing, and group bookings." },
    { icon: Building2,  title: "Venue Intelligence", desc: "Embedded Google Maps, capacity data, and amenity listings for every venue." },
    { icon: BarChart3,  title: "Admin Analytics", desc: "Push broadcast history, subscriber counts, and event performance in one dashboard." },
  ];

  const fintechStats = [
    { value: 16,  suffix: "%", label: "Annual fintech market growth rate", inView: fintechInView },
    { value: 1.1, suffix: "B+", label: "OMR fintech market valuation (2025)", inView: fintechInView, isDecimal: true },
    { value: 703, suffix: "%", label: "Growth in non-cash transactions (2020–2025)", inView: fintechInView, duration: 2400 },
    { value: 52,  suffix: "",  label: "Fintech license applications under CBO review", inView: fintechInView },
  ];

  const partners = [
    {
      tier: "Strategic Partner",
      tierAr: "شريك استراتيجي",
      color: "border-accent/40 bg-accent/5",
      badge: "bg-accent/20 text-accent",
      icon: Star,
      perks: [
        "Co-branding on all event pages",
        "Dedicated category sponsorship",
        "Priority event placement",
        "Quarterly business reviews",
        "Custom analytics dashboard",
      ],
    },
    {
      tier: "Technology Partner",
      tierAr: "شريك تقني",
      color: "border-primary/40 bg-primary/5",
      badge: "bg-primary/20 text-primary",
      icon: Zap,
      perks: [
        "API integration access",
        "White-label ticketing module",
        "Joint product roadmap input",
        "Developer sandbox environment",
        "Technical SLA support",
      ],
    },
    {
      tier: "Financial Partner",
      tierAr: "شريك مالي",
      color: "border-green-500/40 bg-green-500/5",
      badge: "bg-green-500/20 text-green-400",
      icon: Landmark,
      perks: [
        "Revenue share on transactions",
        "Equity or convertible note options",
        "Investor deck & data room access",
        "Monthly financial reporting",
        "Board observer seat (Series A+)",
      ],
    },
  ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>Invest in Oman Events — Oman's Fastest-Growing Ticketing Platform</title>
        <meta name="description" content="Join Oman's premier event ticketing platform as an investor. Explore our growth metrics, Vision 2040 alignment, and investment opportunities." />
        <meta property="og:title" content="Investors — Oman Events" />
        <link rel="canonical" href="https://omanevents.live/investors" />
      </Helmet>
      <Navigation />

      {/* ─── HERO ─────────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden">
        {/* Background gradient mesh */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B0B0F] via-[#0d1a1a] to-[#0B0B0F]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-primary/8 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[400px] bg-accent/6 rounded-full blur-[100px] pointer-events-none" />

        {/* Omani flag stripe accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#DB161B] via-white to-[#007A3D]" />

        <div className="container relative z-10 pt-28 pb-20">
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-6">
              <TrendingUp className="w-4 h-4" />
              {t.inv_hero_badge}
            </span>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.05] mb-6">
              {t.inv_hero_title}
            </h1>

            <p className="text-lg sm:text-xl text-white/60 leading-relaxed max-w-2xl mb-10">
              {t.inv_hero_subtitle}
            </p>

            <div className="flex flex-wrap gap-4">
              <a
                href="#enquiry-form"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all hover:scale-[1.02] shadow-lg shadow-primary/20"
              >
                {t.inv_hero_cta}
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#why-invest"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/10 text-white/80 font-semibold hover:bg-white/5 transition-all"
              >
                {isRTL ? "لماذا OmanEvents" : "Why OmanEvents"}
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS ────────────────────────────────────────────────────────────── */}
      <section ref={statsRef} className="py-20 bg-[#0d0d12]">
        <div className="container">
          <h2 className="text-3xl font-black text-white mb-3">{t.inv_stats_title}</h2>
          <p className="text-white/50 mb-10 max-w-xl">{isRTL ? "أرقام حقيقية من منصة حقيقية" : "Real numbers from a real platform."}</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {stats.map((s) => <StatCard key={s.label} {...s} />)}
          </div>
        </div>
      </section>

      {/* ─── WHY INVEST ───────────────────────────────────────────────────────── */}
      <section id="why-invest" className="py-20">
        <div className="container">
          <h2 className="text-3xl font-black text-white mb-3">{t.inv_why_title}</h2>
          <p className="text-white/50 mb-10 max-w-xl">{t.inv_why_subtitle}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {whyPoints.map((p) => (
              <div key={p.title} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 hover:border-primary/20 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <p.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-white font-bold mb-2">{p.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FINTECH OPPORTUNITY ──────────────────────────────────────────────── */}
      <section ref={fintechRef} className="py-20 bg-[#0d0d12]">
        <div className="container">
          <div className="max-w-3xl mb-10">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-semibold mb-4">
              <Zap className="w-3 h-3" />
              {isRTL ? "الفرصة" : "The Opportunity"}
            </span>
            <h2 className="text-3xl font-black text-white mb-3">{t.inv_fintech_title}</h2>
            <p className="text-white/50 leading-relaxed">{t.inv_fintech_subtitle}</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {fintechStats.map((s) => (
              <div key={s.label} className="bg-[#14141C] rounded-2xl p-5 border border-white/5">
                <div className="text-3xl font-black text-accent tabular-nums mb-2">
                  {s.value}{s.suffix}
                </div>
                <p className="text-xs text-white/40 leading-snug">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PARTNERSHIP TIERS ────────────────────────────────────────────────── */}
      <section className="py-20">
        <div className="container">
          <h2 className="text-3xl font-black text-white mb-3">{t.inv_partners_title}</h2>
          <p className="text-white/50 mb-10 max-w-xl">{t.inv_partners_subtitle}</p>
          <div className="grid md:grid-cols-3 gap-6">
            {partners.map((p) => (
              <div key={p.tier} className={`rounded-2xl p-6 border ${p.color} flex flex-col gap-4`}>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${p.badge}`}>
                    <p.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-white font-bold text-sm">{p.tier}</div>
                    <div className="text-white/40 text-xs">{p.tierAr}</div>
                  </div>
                </div>
                <ul className="space-y-2">
                  {p.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-sm text-white/60">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      {perk}
                    </li>
                  ))}
                </ul>
                <a
                  href="#enquiry-form"
                  className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
                >
                  {isRTL ? "تواصل معنا" : "Get in touch"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── ENQUIRY FORM ─────────────────────────────────────────────────────── */}
      <section id="enquiry-form" className="py-20 bg-[#0d0d12]">
        <div className="container">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-3xl font-black text-white">{t.inv_form_title}</h2>
            </div>
            <p className="text-white/50 mb-8">{t.inv_form_subtitle}</p>
            <div className="bg-[#14141C] rounded-2xl p-6 sm:p-8 border border-white/5">
              <InvestorEnquiryForm />
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER CTA ───────────────────────────────────────────────────────── */}
      <section className="py-16 border-t border-white/5">
        <div className="container text-center">
          <p className="text-white/40 text-sm mb-4">{isRTL ? "استكشف الفعاليات القادمة" : "Explore upcoming events on the platform"}</p>
          <Link href="/events" className="inline-flex items-center gap-2 text-primary font-semibold hover:text-primary/80 transition-colors">
            {isRTL ? "تصفح الفعاليات" : "Browse Events"}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
