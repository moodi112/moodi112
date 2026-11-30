import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Handshake,
  MapPin,
  Rocket,
  Send,
  Star,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import { useLanguage } from "../contexts/LanguageContext";
import { trpc } from "../lib/trpc";

// ─── Client-side Zod schema ───────────────────────────────────────────────────
const gccContactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  company: z.string().max(255).optional(),
  country: z.enum(["bahrain", "uae", "kuwait", "qatar", "saudi", "oman", "other"]),
  role: z.enum(["organizer", "venue", "sponsor", "media", "investor", "other"]),
  message: z.string().max(2000).optional(),
});
type GCCFormErrors = Partial<Record<keyof z.infer<typeof gccContactSchema>, string>>;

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

// ─── GCC Contact Form ─────────────────────────────────────────────────────────
function GCCContactForm() {
  const { isRTL } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [country, setCountry] = useState<"bahrain" | "uae" | "kuwait" | "qatar" | "saudi" | "oman" | "other">("uae");
  const [role, setRole] = useState<"organizer" | "venue" | "sponsor" | "media" | "investor" | "other">("organizer");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<GCCFormErrors>({});

  // We reuse the investors.submitEnquiry endpoint for GCC interest since it captures the same data
  const submitMutation = trpc.investors.submitEnquiry.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName(""); setEmail(""); setCompany(""); setMessage("");
      setErrors({});
    },
    onError: (err) => {
      toast.error(isRTL ? "حدث خطأ. يرجى المحاولة مرة أخرى." : "An error occurred. Please try again." + (err.message ? ` (${err.message})` : ""));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = gccContactSchema.safeParse({ name, email, company: company || undefined, country, role, message: message || undefined });
    if (!result.success) {
      const fieldErrors: GCCFormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof GCCFormErrors;
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    // Map to investors endpoint format
    submitMutation.mutate({
      name: result.data.name,
      email: result.data.email,
      organisation: result.data.company,
      interestArea: "partnership",
      message: `[GCC Network Interest]\nCountry: ${result.data.country}\nRole: ${result.data.role}\n\n${result.data.message ?? ""}`,
    });
  };

  if (submitted) {
    return (
      <div className="text-center py-10">
        <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-2xl font-black text-white mb-3">
          {isRTL ? "تم تسجيل اهتمامك!" : "Interest Registered!"}
        </h3>
        <p className="text-white/60 leading-relaxed max-w-sm mx-auto">
          {isRTL
            ? "شكراً لاهتمامك بشبكة الخليج. سيتواصل معك فريقنا قريباً."
            : "Thank you for your interest in the GCC Network. Our team will be in touch soon."}
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="mt-6 text-sm text-primary hover:text-primary/80 underline underline-offset-2 transition-colors"
        >
          {isRTL ? "تسجيل اهتمام آخر" : "Register another interest"}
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
          <label className={labelCls}>{isRTL ? "الاسم الكامل" : "Full Name"} *</label>
          <input
            type="text"
            maxLength={255}
            value={name}
            onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: undefined })); }}
            placeholder={isRTL ? "محمد الراشدي" : "Ahmed Al-Rashidi"}
            className={inputCls + (errors.name ? inputErrCls : "")}
          />
          {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
        </div>
        <div>
          <label className={labelCls}>{isRTL ? "البريد الإلكتروني" : "Email Address"} *</label>
          <input
            type="email"
            maxLength={255}
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: undefined })); }}
            placeholder="you@example.com"
            className={inputCls + (errors.email ? inputErrCls : "")}
          />
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{isRTL ? "الشركة / المنظمة" : "Company / Organisation"}</label>
          <input
            type="text"
            maxLength={255}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={isRTL ? "اختياري" : "Optional"}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>{isRTL ? "الدولة" : "Country"} *</label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value as typeof country)}
            className={inputCls + " cursor-pointer"}
          >
            <option value="bahrain">{isRTL ? "البحرين" : "Bahrain"}</option>
            <option value="uae">{isRTL ? "الإمارات" : "UAE"}</option>
            <option value="kuwait">{isRTL ? "الكويت" : "Kuwait"}</option>
            <option value="qatar">{isRTL ? "قطر" : "Qatar"}</option>
            <option value="saudi">{isRTL ? "المملكة العربية السعودية" : "Saudi Arabia"}</option>
            <option value="oman">{isRTL ? "عُمان" : "Oman"}</option>
            <option value="other">{isRTL ? "دولة أخرى" : "Other"}</option>
          </select>
        </div>
      </div>

      <div>
        <label className={labelCls}>{isRTL ? "دورك في صناعة الفعاليات" : "Your Role in Events Industry"} *</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as typeof role)}
          className={inputCls + " cursor-pointer"}
        >
          <option value="organizer">{isRTL ? "منظّم فعاليات" : "Event Organizer"}</option>
          <option value="venue">{isRTL ? "مدير قاعة / مكان" : "Venue Manager"}</option>
          <option value="sponsor">{isRTL ? "راعٍ / شركة" : "Sponsor / Company"}</option>
          <option value="media">{isRTL ? "وسيلة إعلامية" : "Media Outlet"}</option>
          <option value="investor">{isRTL ? "مستثمر" : "Investor"}</option>
          <option value="other">{isRTL ? "أخرى" : "Other"}</option>
        </select>
      </div>

      <div>
        <label className={labelCls}>{isRTL ? "رسالتك" : "Your Message"}</label>
        <textarea
          maxLength={2000}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isRTL ? "أخبرنا كيف يمكننا التعاون معاً..." : "Tell us how we can collaborate..."}
          className={inputCls + " resize-none"}
        />
        <p className="text-xs text-white/25 mt-1 text-right">{message.length}/2000</p>
      </div>

      <button
        type="submit"
        disabled={submitMutation.isPending}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all hover:scale-[1.01] disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-primary/20"
      >
        {submitMutation.isPending ? (
          <>
            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            {isRTL ? "جارٍ الإرسال..." : "Submitting..."}
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            {isRTL ? "سجّل اهتمامك" : "Register Interest"}
          </>
        )}
      </button>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function GCCNetwork() {
  const { isRTL } = useLanguage();
  const { ref: countriesRef, inView: countriesInView } = useInView(0.1);
  const { ref: pillarsRef, inView: pillarsInView } = useInView(0.15);

  const countries = [
    {
      name: isRTL ? "عُمان" : "Oman",
      nameEn: "Oman",
      flag: "🇴🇲",
      status: "live",
      statusLabel: isRTL ? "مباشر" : "Live",
      desc: isRTL ? "المقر الرئيسي. 240+ فعالية، 8 مدن، منصة متكاملة." : "Headquarters. 240+ events, 8 cities, full platform.",
      color: "border-primary/40 bg-primary/5",
      badge: "bg-primary/20 text-primary",
    },
    {
      name: isRTL ? "الإمارات" : "UAE",
      nameEn: "UAE",
      flag: "🇦🇪",
      status: "coming",
      statusLabel: isRTL ? "قريباً" : "Coming Soon",
      desc: isRTL ? "دبي وأبوظبي — مركز الفعاليات العالمية في المنطقة." : "Dubai & Abu Dhabi — the region's global events hub.",
      color: "border-white/10 bg-white/2",
      badge: "bg-white/10 text-white/50",
    },
    {
      name: isRTL ? "المملكة العربية السعودية" : "Saudi Arabia",
      nameEn: "Saudi Arabia",
      flag: "🇸🇦",
      status: "coming",
      statusLabel: isRTL ? "قريباً" : "Coming Soon",
      desc: isRTL ? "الرياض وجدة — سوق الفعاليات الأسرع نمواً في المنطقة." : "Riyadh & Jeddah — the region's fastest-growing events market.",
      color: "border-white/10 bg-white/2",
      badge: "bg-white/10 text-white/50",
    },
    {
      name: isRTL ? "قطر" : "Qatar",
      nameEn: "Qatar",
      flag: "🇶🇦",
      status: "planned",
      statusLabel: isRTL ? "مخطط" : "Planned",
      desc: isRTL ? "الدوحة — عاصمة الثقافة والرياضة الخليجية." : "Doha — the Gulf's cultural and sports capital.",
      color: "border-white/10 bg-white/2",
      badge: "bg-white/10 text-white/40",
    },
    {
      name: isRTL ? "الكويت" : "Kuwait",
      nameEn: "Kuwait",
      flag: "🇰🇼",
      status: "planned",
      statusLabel: isRTL ? "مخطط" : "Planned",
      desc: isRTL ? "الكويت العاصمة — سوق ناضج لفعاليات الفنون والترفيه." : "Kuwait City — a mature market for arts and entertainment events.",
      color: "border-white/10 bg-white/2",
      badge: "bg-white/10 text-white/40",
    },
    {
      name: isRTL ? "البحرين" : "Bahrain",
      nameEn: "Bahrain",
      flag: "🇧🇭",
      status: "planned",
      statusLabel: isRTL ? "مخطط" : "Planned",
      desc: isRTL ? "المنامة — مركز الفعاليات الترفيهية الخليجية." : "Manama — a premier Gulf entertainment events hub.",
      color: "border-white/10 bg-white/2",
      badge: "bg-white/10 text-white/40",
    },
  ];

  const pillars = [
    {
      icon: Globe,
      title: isRTL ? "منصة موحّدة" : "Unified Platform",
      desc: isRTL
        ? "تجربة واحدة متسقة عبر جميع دول الخليج، مع دعم كامل للغة العربية والإنجليزية."
        : "One consistent experience across all GCC countries, with full Arabic and English support.",
    },
    {
      icon: Building2,
      title: isRTL ? "شبكة أماكن خليجية" : "GCC Venue Network",
      desc: isRTL
        ? "دليل شامل لأماكن الفعاليات في جميع دول الخليج مع بيانات الطاقة الاستيعابية والمرافق."
        : "Comprehensive directory of event venues across all GCC countries with capacity and amenity data.",
    },
    {
      icon: Users,
      title: isRTL ? "مجتمع المنظمين" : "Organizer Community",
      desc: isRTL
        ? "شبكة من المنظمين المحترفين لتبادل الخبرات والتعاون عبر الحدود."
        : "A network of professional organizers to share expertise and collaborate across borders.",
    },
    {
      icon: TrendingUp,
      title: isRTL ? "تحليلات إقليمية" : "Regional Analytics",
      desc: isRTL
        ? "رؤى وبيانات تسويقية على مستوى منطقة الخليج لمساعدة الرعاة والمنظمين."
        : "GCC-wide marketing insights and data to help sponsors and organizers make informed decisions.",
    },
    {
      icon: Handshake,
      title: isRTL ? "شراكات استراتيجية" : "Strategic Partnerships",
      desc: isRTL
        ? "علاقات مع الجهات الحكومية وهيئات السياحة والشركاء التجاريين في كل دولة."
        : "Relationships with government bodies, tourism authorities, and commercial partners in each country.",
    },
    {
      icon: Rocket,
      title: isRTL ? "توسع مدروس" : "Measured Expansion",
      desc: isRTL
        ? "توسع تدريجي يضمن الجودة والموثوقية في كل سوق جديد ندخله."
        : "Phased expansion ensuring quality and reliability in each new market we enter.",
    },
  ];

  const timeline = [
    { year: "2024", label: isRTL ? "إطلاق عُمان" : "Oman Launch", done: true },
    { year: "2025", label: isRTL ? "توسع في عُمان" : "Oman Expansion", done: true },
    { year: "Q3 2026", label: isRTL ? "إطلاق الإمارات" : "UAE Launch", done: false },
    { year: "Q1 2027", label: isRTL ? "إطلاق السعودية" : "Saudi Launch", done: false },
    { year: "2027+", label: isRTL ? "قطر، الكويت، البحرين" : "Qatar, Kuwait, Bahrain", done: false },
  ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>{isRTL ? "شبكة الخليج — أحداث عُمان" : "GCC Network — Oman Events"}</title>
        <meta
          name="description"
          content={isRTL
            ? "شبكة أحداث عُمان الخليجية — توسع استراتيجي عبر دول مجلس التعاون الخليجي."
            : "Oman Events GCC Network — strategic expansion across Gulf Cooperation Council countries."}
        />
      </Helmet>

      <Navigation />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-28 pb-20 px-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-primary/6 rounded-full blur-[140px]" />
          <div className="absolute top-1/2 right-0 w-[500px] h-[400px] bg-accent/5 rounded-full blur-[100px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-6">
            <Globe className="w-4 h-4" />
            {isRTL ? "شبكة دول الخليج" : "GCC Network"}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
            {isRTL ? (
              <>من عُمان إلى<br /><span className="text-primary">قلب الخليج</span></>
            ) : (
              <>From Oman to the<br /><span className="text-primary">Heart of the Gulf</span></>
            )}
          </h1>

          <p className="text-lg text-white/60 leading-relaxed max-w-2xl mx-auto mb-10">
            {isRTL
              ? "رؤيتنا توحيد منظومة الفعاليات في منطقة الخليج العربي. منصة واحدة، ستة أسواق، ملايين من محبي الفعاليات."
              : "Our vision is to unify the events ecosystem across the Arabian Gulf. One platform, six markets, millions of event enthusiasts."}
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="#countries"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all hover:scale-[1.02] shadow-lg shadow-primary/25"
            >
              {isRTL ? "استعرض الدول" : "Explore Countries"}
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all"
            >
              {isRTL ? "سجّل اهتمامك" : "Register Interest"}
            </a>
          </div>
        </div>
      </section>

      {/* ── Countries Grid ───────────────────────────────────────────────────── */}
      <section id="countries" className="py-20 px-4 bg-[#0E0E16]" ref={countriesRef}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "دول الشبكة الخليجية" : "GCC Network Countries"}
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">
              {isRTL
                ? "نبدأ من عُمان وننمو عبر دول مجلس التعاون الخليجي الست."
                : "Starting from Oman and growing across all six GCC member states."}
            </p>
          </div>

          <div className={`grid sm:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-700 ${countriesInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            {countries.map((c) => (
              <div key={c.nameEn} className={`rounded-2xl p-6 border transition-colors ${c.color}`}>
                <div className="flex items-start justify-between mb-4">
                  <span className="text-4xl">{c.flag}</span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${c.badge}`}>{c.statusLabel}</span>
                </div>
                <h3 className="text-lg font-black text-white mb-2">{c.name}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{c.desc}</p>
                {c.status === "live" && (
                  <div className="mt-4 flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-xs text-primary font-semibold">{isRTL ? "منصة نشطة" : "Platform Active"}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Expansion Timeline ───────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-white mb-4">
              {isRTL ? "خارطة طريق التوسع" : "Expansion Roadmap"}
            </h2>
            <p className="text-white/50">
              {isRTL ? "توسع مدروس ومستدام عبر منطقة الخليج" : "Measured and sustainable expansion across the Gulf region"}
            </p>
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-white/10" />

            <div className="grid grid-cols-5 gap-2 relative">
              {timeline.map(({ year, label, done }) => (
                <div key={year} className="flex flex-col items-center gap-3">
                  <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center z-10 ${
                    done
                      ? "bg-primary border-primary"
                      : "bg-[#0B0B0F] border-white/20"
                  }`}>
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-white/30" />
                    )}
                  </div>
                  <div className="text-center">
                    <p className={`text-xs font-bold ${done ? "text-primary" : "text-white/40"}`}>{year}</p>
                    <p className="text-xs text-white/50 mt-0.5 leading-tight">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Pillars ──────────────────────────────────────────────────────────── */}
      <section className="py-20 px-4 bg-[#0E0E16]" ref={pillarsRef}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "ركائز الشبكة الخليجية" : "GCC Network Pillars"}
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">
              {isRTL
                ? "بنية تحتية متكاملة تدعم نمو منظومة الفعاليات في المنطقة."
                : "Integrated infrastructure supporting the growth of the events ecosystem across the region."}
            </p>
          </div>

          <div className={`grid sm:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-700 ${pillarsInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            {pillars.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 hover:border-primary/20 transition-colors group">
                <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center mb-4 group-hover:bg-primary/25 transition-colors">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-bold text-white mb-2">{title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Market Stats ─────────────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-white mb-4">
              {isRTL ? "حجم السوق الخليجي" : "GCC Market Opportunity"}
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { value: "57M+", label: isRTL ? "إجمالي سكان دول الخليج" : "Total GCC Population", icon: Users, color: "text-primary" },
              { value: "$4.2B", label: isRTL ? "حجم سوق الفعاليات الخليجي" : "GCC Events Market Size", icon: TrendingUp, color: "text-accent" },
              { value: "18%", label: isRTL ? "معدل النمو السنوي للقطاع" : "Annual Sector Growth Rate", icon: Rocket, color: "text-green-400" },
              { value: "6", label: isRTL ? "دول أعضاء في مجلس التعاون" : "GCC Member States", icon: MapPin, color: "text-blue-400" },
            ].map(({ value, label, icon: Icon, color }) => (
              <div key={label} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 text-center">
                <Icon className={`w-6 h-6 mx-auto mb-3 ${color}`} />
                <p className={`text-3xl font-black ${color} mb-1`}>{value}</p>
                <p className="text-sm text-white/50">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact Form ─────────────────────────────────────────────────────── */}
      <section id="contact" className="py-20 px-4 bg-[#0E0E16]">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-5">
              <Star className="w-4 h-4" />
              {isRTL ? "سجّل اهتمامك" : "Register Your Interest"}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "كن جزءاً من الشبكة الخليجية" : "Be Part of the GCC Network"}
            </h2>
            <p className="text-white/50">
              {isRTL
                ? "سواء كنت منظماً أو صاحب مكان أو راعياً أو مستثمراً — نريد سماع رأيك."
                : "Whether you're an organizer, venue owner, sponsor, or investor — we want to hear from you."}
            </p>
          </div>

          <div className="bg-[#14141C] rounded-2xl p-8 border border-white/5">
            <GCCContactForm />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
