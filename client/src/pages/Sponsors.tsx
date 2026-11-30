import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Crown,
  Globe,
  Handshake,
  Megaphone,
  Send,
  Shield,
  Sparkles,
  Star,
  Target,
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
const sponsorSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  company: z.string().min(2, "Company name must be at least 2 characters"),
  phone: z.string().max(50).optional(),
  packageInterest: z.enum(["title", "gold", "silver", "bronze", "custom"]),
  budget: z.string().max(100).optional(),
  targetAudience: z.string().max(1000).optional(),
  message: z.string().max(2000).optional(),
});
type SponsorFormErrors = Partial<Record<keyof z.infer<typeof sponsorSchema>, string>>;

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

// ─── Sponsor Enquiry Form ─────────────────────────────────────────────────────
function SponsorEnquiryForm({ defaultPackage = "gold" }: { defaultPackage?: string }) {
  const { isRTL } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [packageInterest, setPackageInterest] = useState<"title" | "gold" | "silver" | "bronze" | "custom">(
    defaultPackage as "title" | "gold" | "silver" | "bronze" | "custom"
  );
  const [budget, setBudget] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<SponsorFormErrors>({});

  const submitMutation = trpc.sponsors.enquire.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName(""); setEmail(""); setCompany(""); setPhone(""); setBudget(""); setTargetAudience(""); setMessage("");
      setErrors({});
    },
    onError: (err) => {
      toast.error(isRTL ? "حدث خطأ. يرجى المحاولة مرة أخرى." : "An error occurred. Please try again." + (err.message ? ` (${err.message})` : ""));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = sponsorSchema.safeParse({
      name, email, company,
      phone: phone || undefined,
      packageInterest,
      budget: budget || undefined,
      targetAudience: targetAudience || undefined,
      message: message || undefined,
    });
    if (!result.success) {
      const fieldErrors: SponsorFormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof SponsorFormErrors;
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
        <div className="w-16 h-16 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8 text-accent" />
        </div>
        <h3 className="text-2xl font-black text-white mb-3">
          {isRTL ? "تم استلام استفسارك!" : "Enquiry Received!"}
        </h3>
        <p className="text-white/60 leading-relaxed max-w-sm mx-auto">
          {isRTL
            ? "شكراً لاهتمامك. سيتواصل معك فريق الشراكات خلال 24-48 ساعة."
            : "Thank you for your interest. Our partnerships team will be in touch within 24–48 hours."}
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="mt-6 text-sm text-accent hover:text-accent/80 underline underline-offset-2 transition-colors"
        >
          {isRTL ? "إرسال استفسار آخر" : "Send another enquiry"}
        </button>
      </div>
    );
  }

  const inputCls = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30 transition-all text-sm";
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
            placeholder="sponsor@company.com"
            className={inputCls + (errors.email ? inputErrCls : "")}
          />
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{isRTL ? "اسم الشركة" : "Company Name"} *</label>
          <input
            type="text"
            maxLength={255}
            value={company}
            onChange={(e) => { setCompany(e.target.value); setErrors((p) => ({ ...p, company: undefined })); }}
            placeholder={isRTL ? "مثال: شركة عُمان للتقنية" : "e.g. Oman Tech Solutions"}
            className={inputCls + (errors.company ? inputErrCls : "")}
          />
          {errors.company && <p className="text-red-400 text-xs mt-1">{errors.company}</p>}
        </div>
        <div>
          <label className={labelCls}>{isRTL ? "رقم الهاتف" : "Phone Number"}</label>
          <input
            type="tel"
            maxLength={50}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+968 9XXX XXXX"
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{isRTL ? "الباقة المفضلة" : "Package of Interest"} *</label>
          <select
            value={packageInterest}
            onChange={(e) => setPackageInterest(e.target.value as typeof packageInterest)}
            className={inputCls + " cursor-pointer"}
          >
            <option value="title">{isRTL ? "باقة الراعي الرئيسي" : "Title Sponsor"}</option>
            <option value="gold">{isRTL ? "باقة الذهب" : "Gold Sponsor"}</option>
            <option value="silver">{isRTL ? "باقة الفضة" : "Silver Sponsor"}</option>
            <option value="bronze">{isRTL ? "باقة البرونز" : "Bronze Sponsor"}</option>
            <option value="custom">{isRTL ? "باقة مخصصة" : "Custom Package"}</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>{isRTL ? "الميزانية التقريبية" : "Approximate Budget"}</label>
          <input
            type="text"
            maxLength={100}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder={isRTL ? "مثال: 5,000 – 10,000 ريال" : "e.g. OMR 5,000 – 10,000"}
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>{isRTL ? "الجمهور المستهدف" : "Target Audience"}</label>
        <input
          type="text"
          maxLength={1000}
          value={targetAudience}
          onChange={(e) => setTargetAudience(e.target.value)}
          placeholder={isRTL ? "مثال: الشباب 18-35، عشاق الموسيقى، المهنيون..." : "e.g. Youth 18–35, music enthusiasts, professionals..."}
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>{isRTL ? "رسالة إضافية" : "Additional Message"}</label>
        <textarea
          maxLength={2000}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isRTL ? "أخبرنا المزيد عن أهدافك التسويقية..." : "Tell us more about your marketing goals and objectives..."}
          className={inputCls + " resize-none"}
        />
        <p className="text-xs text-white/25 mt-1 text-right">{message.length}/2000</p>
      </div>

      <button
        type="submit"
        disabled={submitMutation.isPending}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 transition-all hover:scale-[1.01] disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-accent/20"
      >
        {submitMutation.isPending ? (
          <>
            <div className="w-4 h-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
            {isRTL ? "جارٍ الإرسال..." : "Submitting..."}
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            {isRTL ? "إرسال الاستفسار" : "Send Enquiry"}
          </>
        )}
      </button>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Sponsors() {
  const { isRTL } = useLanguage();
  const { ref: packagesRef, inView: packagesInView } = useInView(0.1);
  const { ref: statsRef, inView: statsInView } = useInView(0.15);
  const [selectedPackage, setSelectedPackage] = useState("gold");

  const packages = [
    {
      id: "title",
      name: isRTL ? "الراعي الرئيسي" : "Title Sponsor",
      nameEn: "Title",
      icon: Crown,
      color: "border-yellow-400/40 bg-yellow-400/5",
      badge: "bg-yellow-400/20 text-yellow-300",
      badgeText: isRTL ? "أعلى مستوى" : "Highest Tier",
      price: isRTL ? "يُحدَّد بالتفاوض" : "Negotiated",
      perks: isRTL ? [
        "اسم الشركة في عنوان الفعالية",
        "شعار حصري في جميع المواد التسويقية",
        "خيمة VIP مخصصة",
        "إعلانات مدفوعة على المنصة",
        "تقرير تحليلي شامل بعد الفعالية",
        "حقوق البث الحصري",
      ] : [
        "Company name in event title",
        "Exclusive logo on all marketing materials",
        "Dedicated VIP hospitality tent",
        "Paid advertising across the platform",
        "Comprehensive post-event analytics report",
        "Exclusive broadcast rights",
      ],
    },
    {
      id: "gold",
      name: isRTL ? "الراعي الذهبي" : "Gold Sponsor",
      nameEn: "Gold",
      icon: Star,
      color: "border-amber-500/40 bg-amber-500/5",
      badge: "bg-amber-500/20 text-amber-300",
      badgeText: isRTL ? "الأكثر طلباً" : "Most Popular",
      price: isRTL ? "ابتداءً من 3,000 ريال" : "From OMR 3,000",
      perks: isRTL ? [
        "شعار بارز في جميع المواد",
        "منصة عرض في الفعالية",
        "5 تذاكر VIP مجانية",
        "ذكر في البيانات الصحفية",
        "نشر على وسائل التواصل الاجتماعي",
        "تقرير ما بعد الفعالية",
      ] : [
        "Prominent logo on all materials",
        "Exhibition stand at the event",
        "5 complimentary VIP tickets",
        "Mention in press releases",
        "Social media coverage",
        "Post-event report",
      ],
    },
    {
      id: "silver",
      name: isRTL ? "الراعي الفضي" : "Silver Sponsor",
      nameEn: "Silver",
      icon: Award,
      color: "border-slate-400/40 bg-slate-400/5",
      badge: "bg-slate-400/20 text-slate-300",
      badgeText: isRTL ? "قيمة ممتازة" : "Great Value",
      price: isRTL ? "ابتداءً من 1,500 ريال" : "From OMR 1,500",
      perks: isRTL ? [
        "شعار في المواد الرقمية",
        "طاولة عرض في الفعالية",
        "3 تذاكر VIP مجانية",
        "ذكر في التواصل الاجتماعي",
        "بانر رقمي على الموقع",
      ] : [
        "Logo on digital materials",
        "Display table at the event",
        "3 complimentary VIP tickets",
        "Social media mention",
        "Digital banner on website",
      ],
    },
    {
      id: "bronze",
      name: isRTL ? "الراعي البرونزي" : "Bronze Sponsor",
      nameEn: "Bronze",
      icon: Shield,
      color: "border-orange-600/40 bg-orange-600/5",
      badge: "bg-orange-600/20 text-orange-400",
      badgeText: isRTL ? "للشركات الناشئة" : "For Startups",
      price: isRTL ? "ابتداءً من 500 ريال" : "From OMR 500",
      perks: isRTL ? [
        "شعار في المواد الرقمية",
        "تذكرتان VIP مجانيتان",
        "ذكر في التواصل الاجتماعي",
        "شهادة رعاية رسمية",
      ] : [
        "Logo on digital materials",
        "2 complimentary VIP tickets",
        "Social media mention",
        "Official sponsorship certificate",
      ],
    },
    {
      id: "custom",
      name: isRTL ? "باقة مخصصة" : "Custom Package",
      nameEn: "Custom",
      icon: Sparkles,
      color: "border-primary/40 bg-primary/5",
      badge: "bg-primary/20 text-primary",
      badgeText: isRTL ? "مرونة كاملة" : "Full Flexibility",
      price: isRTL ? "حسب الاتفاق" : "By Agreement",
      perks: isRTL ? [
        "تصميم باقة حسب احتياجاتك",
        "اختيار الفعاليات المستهدفة",
        "شروط مرنة وقابلة للتفاوض",
        "دعم مخصص من فريق الشراكات",
        "إمكانية الرعاية الموسمية",
      ] : [
        "Package designed to your needs",
        "Choose specific target events",
        "Flexible and negotiable terms",
        "Dedicated partnerships team support",
        "Seasonal sponsorship options",
      ],
    },
  ];

  const stats = [
    { value: "18,500+", label: isRTL ? "تذكرة مباعة" : "Tickets Sold", icon: TrendingUp, color: "text-primary" },
    { value: "240+", label: isRTL ? "فعالية سنوياً" : "Events Annually", icon: Star, color: "text-accent" },
    { value: "8", label: isRTL ? "مدن عُمانية" : "Omani Cities", icon: Globe, color: "text-blue-400" },
    { value: "3,200+", label: isRTL ? "مشترك نشط" : "Active Subscribers", icon: Users, color: "text-green-400" },
  ];

  const whySponsors = [
    {
      icon: Target,
      title: isRTL ? "وصول مستهدف" : "Targeted Reach",
      desc: isRTL
        ? "تواصل مع جمهور متفاعل من محبي الفعاليات في عُمان ودول الخليج."
        : "Connect with an engaged audience of event enthusiasts across Oman and the GCC.",
    },
    {
      icon: BarChart3,
      title: isRTL ? "تحليلات مفصّلة" : "Detailed Analytics",
      desc: isRTL
        ? "احصل على تقارير شاملة عن الوصول والتفاعل وعائد الاستثمار."
        : "Receive comprehensive reports on reach, engagement, and return on investment.",
    },
    {
      icon: Megaphone,
      title: isRTL ? "تسويق متعدد القنوات" : "Multi-Channel Marketing",
      desc: isRTL
        ? "ظهور على الموقع والتطبيق ووسائل التواصل الاجتماعي والفعاليات الفعلية."
        : "Visibility across website, app, social media, and physical events.",
    },
    {
      icon: Handshake,
      title: isRTL ? "شراكة طويلة الأمد" : "Long-Term Partnership",
      desc: isRTL
        ? "نبني علاقات شراكة مستدامة تنمو مع نمو المنصة."
        : "We build sustainable partnerships that grow alongside the platform.",
    },
  ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>{isRTL ? "سوق الرعاة — أحداث عُمان" : "Sponsor Marketplace — Oman Events"}</title>
        <meta
          name="description"
          content={isRTL
            ? "انضم كراعٍ لأبرز الفعاليات في عُمان. باقات رعاية متنوعة تناسب جميع الميزانيات."
            : "Become a sponsor for Oman's premier events. Diverse sponsorship packages to suit all budgets and objectives."}
        />
      </Helmet>

      <Navigation />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-28 pb-20 px-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-accent/8 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[300px] bg-primary/6 rounded-full blur-[100px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent text-sm font-semibold mb-6">
            <Handshake className="w-4 h-4" />
            {isRTL ? "سوق الرعاة" : "Sponsor Marketplace"}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
            {isRTL ? (
              <>ارفع علامتك التجارية<br /><span className="text-accent">مع أحداث عُمان</span></>
            ) : (
              <>Elevate Your Brand<br /><span className="text-accent">with Oman Events</span></>
            )}
          </h1>

          <p className="text-lg text-white/60 leading-relaxed max-w-2xl mx-auto mb-10">
            {isRTL
              ? "اربط علامتك التجارية بأبرز التجارب الثقافية والترفيهية في عُمان. باقات رعاية مصممة لتحقيق أهدافك التسويقية."
              : "Connect your brand with Oman's most celebrated cultural and entertainment experiences. Sponsorship packages designed to achieve your marketing goals."}
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="#packages"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 transition-all hover:scale-[1.02] shadow-lg shadow-accent/25"
            >
              {isRTL ? "استعرض الباقات" : "View Packages"}
              <Star className="w-4 h-4" />
            </a>
            <a
              href="#enquire"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all"
            >
              {isRTL ? "تواصل معنا" : "Get in Touch"}
            </a>
          </div>
        </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────────────────────── */}
      <section className="py-16 px-4 bg-[#0E0E16]" ref={statsRef}>
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-white/40 text-sm font-semibold uppercase tracking-widest mb-8">
            {isRTL ? "الأرقام تتحدث" : "The numbers speak for themselves"}
          </p>
          <div className={`grid grid-cols-2 lg:grid-cols-4 gap-6 transition-all duration-700 ${statsInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
            {stats.map(({ value, label, icon: Icon, color }) => (
              <div key={label} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 text-center">
                <Icon className={`w-6 h-6 mx-auto mb-3 ${color}`} />
                <p className={`text-3xl font-black ${color} mb-1`}>{value}</p>
                <p className="text-sm text-white/50">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why Sponsor ──────────────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "لماذا ترعى أحداث عُمان؟" : "Why Sponsor Oman Events?"}
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">
              {isRTL
                ? "نوفّر للرعاة منصة فريدة للوصول إلى جمهور متفاعل ومتنوع."
                : "We provide sponsors with a unique platform to reach a highly engaged and diverse audience."}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {whySponsors.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 hover:border-accent/20 transition-colors group">
                <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center mb-4 group-hover:bg-accent/25 transition-colors">
                  <Icon className="w-5 h-5 text-accent" />
                </div>
                <h3 className="font-bold text-white mb-2 text-sm">{title}</h3>
                <p className="text-xs text-white/50 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Packages ─────────────────────────────────────────────────────────── */}
      <section id="packages" className="py-20 px-4 bg-[#0E0E16]" ref={packagesRef}>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "باقات الرعاية" : "Sponsorship Packages"}
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">
              {isRTL
                ? "اختر الباقة التي تناسب أهدافك وميزانيتك، أو صمّم باقتك المخصصة."
                : "Choose the package that fits your goals and budget, or design a custom package."}
            </p>
          </div>

          <div className={`grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 transition-all duration-700 ${packagesInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            {packages.map((pkg) => {
              const Icon = pkg.icon;
              const isSelected = selectedPackage === pkg.id;
              return (
                <div
                  key={pkg.id}
                  onClick={() => setSelectedPackage(pkg.id)}
                  className={`bg-[#14141C] rounded-2xl p-6 border cursor-pointer transition-all ${
                    isSelected ? pkg.color + " scale-[1.02] shadow-xl" : "border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pkg.badge}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${pkg.badge}`}>{pkg.badgeText}</span>
                  </div>
                  <h3 className="font-black text-white mb-1">{pkg.name}</h3>
                  <p className="text-sm text-accent font-semibold mb-4">{pkg.price}</p>
                  <ul className="space-y-2">
                    {pkg.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2 text-xs text-white/60">
                        <Zap className="w-3 h-3 text-accent mt-0.5 shrink-0" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedPackage(pkg.id); document.getElementById("enquire")?.scrollIntoView({ behavior: "smooth" }); }}
                    className={`mt-5 w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isSelected
                        ? "bg-accent text-accent-foreground hover:bg-accent/90"
                        : "bg-white/5 text-white hover:bg-white/10"
                    }`}
                  >
                    {isRTL ? "اختر هذه الباقة" : "Select Package"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Enquiry Form ─────────────────────────────────────────────────────── */}
      <section id="enquire" className="py-20 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent text-sm font-semibold mb-5">
              <Send className="w-4 h-4" />
              {isRTL ? "استفسار الرعاية" : "Sponsorship Enquiry"}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "تواصل مع فريق الشراكات" : "Contact Our Partnerships Team"}
            </h2>
            <p className="text-white/50">
              {isRTL
                ? "أرسل استفسارك وسيتواصل معك فريقنا خلال 24-48 ساعة."
                : "Send your enquiry and our team will get back to you within 24–48 hours."}
            </p>
          </div>

          <div className="bg-[#14141C] rounded-2xl p-8 border border-white/5">
            <SponsorEnquiryForm defaultPackage={selectedPackage} />
          </div>
        </div>
      </section>

      {/* ── Testimonials / Past Sponsors ─────────────────────────────────────── */}
      <section className="py-20 px-4 bg-[#0E0E16]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-black text-white mb-4">
              {isRTL ? "رعاة سابقون" : "Past Sponsors"}
            </h2>
            <p className="text-white/50">
              {isRTL ? "انضم إلى قائمة الشركاء المميزين" : "Join our distinguished list of sponsors"}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              { name: "Bank Muscat", sector: isRTL ? "مصرفي" : "Banking" },
              { name: "Omantel", sector: isRTL ? "اتصالات" : "Telecom" },
              { name: "OQ Energy", sector: isRTL ? "طاقة" : "Energy" },
              { name: "Oman Air", sector: isRTL ? "طيران" : "Aviation" },
              { name: "Nawras", sector: isRTL ? "اتصالات" : "Telecom" },
              { name: "Lulu Hypermarket", sector: isRTL ? "تجزئة" : "Retail" },
              { name: "Carrefour Oman", sector: isRTL ? "تجزئة" : "Retail" },
              { name: "Muscat Municipality", sector: isRTL ? "حكومي" : "Government" },
            ].map(({ name, sector }) => (
              <div key={name} className="bg-[#14141C] rounded-2xl p-5 border border-white/5 text-center hover:border-white/10 transition-colors">
                <p className="font-semibold text-white text-sm">{name}</p>
                <p className="text-xs text-white/40 mt-1">{sector}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
