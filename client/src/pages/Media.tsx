import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  Camera,
  CheckCircle2,
  FileText,
  Globe,
  Headphones,
  Mic,
  Monitor,
  Newspaper,
  Radio,
  Send,
  Shield,
  Star,
  Tv,
  Users,
  Video,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import { useLanguage } from "../contexts/LanguageContext";
import { trpc } from "../lib/trpc";

// ─── Client-side Zod schema ───────────────────────────────────────────────────
const mediaSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  outlet: z.string().min(2, "Outlet name must be at least 2 characters"),
  outletType: z.enum(["newspaper", "magazine", "tv", "radio", "online", "podcast", "influencer", "other"]),
  website: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  socialHandle: z.string().max(255).optional(),
  coverageType: z.enum(["review", "interview", "photography", "videography", "live_coverage", "feature", "other"]),
  eventInterest: z.string().max(1000).optional(),
  message: z.string().max(2000).optional(),
});
type MediaFormErrors = Partial<Record<keyof z.infer<typeof mediaSchema>, string>>;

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

// ─── Media Accreditation Form ─────────────────────────────────────────────────
function MediaAccreditationForm() {
  const { t, isRTL } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [outlet, setOutlet] = useState("");
  const [outletType, setOutletType] = useState<"newspaper" | "magazine" | "tv" | "radio" | "online" | "podcast" | "influencer" | "other">("online");
  const [website, setWebsite] = useState("");
  const [socialHandle, setSocialHandle] = useState("");
  const [coverageType, setCoverageType] = useState<"review" | "interview" | "photography" | "videography" | "live_coverage" | "feature" | "other">("review");
  const [eventInterest, setEventInterest] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<MediaFormErrors>({});

  const submitMutation = trpc.media.submitApplication.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName(""); setEmail(""); setOutlet(""); setWebsite(""); setSocialHandle(""); setEventInterest(""); setMessage("");
      setErrors({});
    },
    onError: (err) => {
      toast.error(isRTL ? "حدث خطأ. يرجى المحاولة مرة أخرى." : "An error occurred. Please try again." + (err.message ? ` (${err.message})` : ""));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = mediaSchema.safeParse({
      name, email, outlet, outletType,
      website: website || undefined,
      socialHandle: socialHandle || undefined,
      coverageType,
      eventInterest: eventInterest || undefined,
      message: message || undefined,
    });
    if (!result.success) {
      const fieldErrors: MediaFormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof MediaFormErrors;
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
        <h3 className="text-2xl font-black text-white mb-3">
          {isRTL ? "تم استلام طلبك!" : "Application Received!"}
        </h3>
        <p className="text-white/60 leading-relaxed max-w-sm mx-auto">
          {isRTL
            ? "شكراً لتقديمك. سيراجع فريقنا طلبك ويتواصل معك خلال 3-5 أيام عمل."
            : "Thank you for applying. Our team will review your application and get back to you within 3–5 business days."}
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="mt-6 text-sm text-primary hover:text-primary/80 underline underline-offset-2 transition-colors"
        >
          {isRTL ? "تقديم طلب آخر" : "Submit another application"}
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
            placeholder="press@outlet.com"
            className={inputCls + (errors.email ? inputErrCls : "")}
          />
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{isRTL ? "اسم المنفذ الإعلامي" : "Media Outlet Name"} *</label>
          <input
            type="text"
            maxLength={255}
            value={outlet}
            onChange={(e) => { setOutlet(e.target.value); setErrors((p) => ({ ...p, outlet: undefined })); }}
            placeholder={isRTL ? "مثال: جريدة عُمان" : "e.g. Oman Daily Observer"}
            className={inputCls + (errors.outlet ? inputErrCls : "")}
          />
          {errors.outlet && <p className="text-red-400 text-xs mt-1">{errors.outlet}</p>}
        </div>
        <div>
          <label className={labelCls}>{isRTL ? "نوع المنفذ" : "Outlet Type"} *</label>
          <select
            value={outletType}
            onChange={(e) => setOutletType(e.target.value as typeof outletType)}
            className={inputCls + " cursor-pointer"}
          >
            <option value="newspaper">{isRTL ? "صحيفة" : "Newspaper"}</option>
            <option value="magazine">{isRTL ? "مجلة" : "Magazine"}</option>
            <option value="tv">{isRTL ? "تلفزيون" : "Television"}</option>
            <option value="radio">{isRTL ? "راديو" : "Radio"}</option>
            <option value="online">{isRTL ? "إعلام رقمي" : "Online / Digital"}</option>
            <option value="podcast">{isRTL ? "بودكاست" : "Podcast"}</option>
            <option value="influencer">{isRTL ? "مؤثر رقمي" : "Social Media Influencer"}</option>
            <option value="other">{isRTL ? "أخرى" : "Other"}</option>
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>{isRTL ? "الموقع الإلكتروني" : "Website"}</label>
          <input
            type="url"
            maxLength={500}
            value={website}
            onChange={(e) => { setWebsite(e.target.value); setErrors((p) => ({ ...p, website: undefined })); }}
            placeholder="https://youroutlet.com"
            className={inputCls + (errors.website ? inputErrCls : "")}
          />
          {errors.website && <p className="text-red-400 text-xs mt-1">{errors.website}</p>}
        </div>
        <div>
          <label className={labelCls}>{isRTL ? "حساب التواصل الاجتماعي" : "Social Handle"}</label>
          <input
            type="text"
            maxLength={255}
            value={socialHandle}
            onChange={(e) => setSocialHandle(e.target.value)}
            placeholder="@yourhandle"
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>{isRTL ? "نوع التغطية المطلوبة" : "Coverage Type"} *</label>
        <select
          value={coverageType}
          onChange={(e) => setCoverageType(e.target.value as typeof coverageType)}
          className={inputCls + " cursor-pointer"}
        >
          <option value="review">{isRTL ? "مراجعة / تقرير" : "Review / Report"}</option>
          <option value="interview">{isRTL ? "مقابلة" : "Interview"}</option>
          <option value="photography">{isRTL ? "تصوير فوتوغرافي" : "Photography"}</option>
          <option value="videography">{isRTL ? "تصوير فيديو" : "Videography"}</option>
          <option value="live_coverage">{isRTL ? "تغطية مباشرة" : "Live Coverage"}</option>
          <option value="feature">{isRTL ? "مقال مميز" : "Feature Article"}</option>
          <option value="other">{isRTL ? "أخرى" : "Other"}</option>
        </select>
      </div>

      <div>
        <label className={labelCls}>{isRTL ? "الفعاليات التي تودّ تغطيتها" : "Events You're Interested In Covering"}</label>
        <input
          type="text"
          maxLength={1000}
          value={eventInterest}
          onChange={(e) => setEventInterest(e.target.value)}
          placeholder={isRTL ? "مثال: حفلات موسيقية، مهرجانات، فعاليات رياضية..." : "e.g. Music concerts, cultural festivals, sports events..."}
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
          placeholder={isRTL ? "أخبرنا المزيد عن تغطيتك الإعلامية..." : "Tell us more about your media coverage plans..."}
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
            {isRTL ? "تقديم طلب الاعتماد" : "Submit Accreditation Request"}
          </>
        )}
      </button>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Media() {
  const { isRTL } = useLanguage();
  const { ref: benefitsRef, inView: benefitsInView } = useInView(0.15);

  const outletTypes = [
    { icon: Newspaper, label: isRTL ? "صحف ومجلات" : "Print & Magazines", color: "bg-blue-500/20 text-blue-400" },
    { icon: Tv, label: isRTL ? "تلفزيون" : "Television", color: "bg-red-500/20 text-red-400" },
    { icon: Radio, label: isRTL ? "راديو" : "Radio", color: "bg-yellow-500/20 text-yellow-400" },
    { icon: Monitor, label: isRTL ? "إعلام رقمي" : "Digital Media", color: "bg-primary/20 text-primary" },
    { icon: Headphones, label: isRTL ? "بودكاست" : "Podcasts", color: "bg-purple-500/20 text-purple-400" },
    { icon: Users, label: isRTL ? "مؤثرون" : "Influencers", color: "bg-pink-500/20 text-pink-400" },
  ];

  const benefits = [
    {
      icon: Star,
      title: isRTL ? "اعتماد صحفي رسمي" : "Official Press Accreditation",
      desc: isRTL
        ? "احصل على بطاقة اعتماد رسمية تمنحك وصولاً مميزاً إلى الفعاليات والمناطق الحصرية."
        : "Receive an official press badge granting priority access to events and exclusive areas.",
    },
    {
      icon: Camera,
      title: isRTL ? "وصول حصري لمنطقة التصوير" : "Exclusive Photography Access",
      desc: isRTL
        ? "مواقع تصوير مخصصة للصحفيين في المقدمة وخلف الكواليس."
        : "Dedicated media pit positions and backstage photography opportunities.",
    },
    {
      icon: Mic,
      title: isRTL ? "مقابلات حصرية" : "Exclusive Interviews",
      desc: isRTL
        ? "فرص للمقابلات مع الفنانين والمنظمين والشخصيات البارزة."
        : "Opportunities for one-on-one interviews with artists, organizers, and VIP guests.",
    },
    {
      icon: FileText,
      title: isRTL ? "مواد إعلامية جاهزة" : "Press Kits & Media Assets",
      desc: isRTL
        ? "احصل على صور عالية الجودة وبيانات صحفية وملفات الفنانين مباشرة."
        : "Download high-resolution images, press releases, and artist bios instantly.",
    },
    {
      icon: Video,
      title: isRTL ? "تغطية فيديو" : "Video Coverage Rights",
      desc: isRTL
        ? "حقوق تصوير الفيديو للفعاليات المختارة مع إرشادات الاستخدام الواضحة."
        : "Video filming rights for selected events with clear usage guidelines.",
    },
    {
      icon: Shield,
      title: isRTL ? "دعم مخصص" : "Dedicated Media Support",
      desc: isRTL
        ? "مسؤول إعلامي مخصص لمساعدتك طوال تغطية الفعالية."
        : "A dedicated media liaison to assist you throughout event coverage.",
    },
  ];

  const pastCoverage = [
    { outlet: "Oman Daily Observer", type: isRTL ? "صحيفة" : "Newspaper", events: 12 },
    { outlet: "Muscat Daily", type: isRTL ? "صحيفة" : "Newspaper", events: 8 },
    { outlet: "Oman TV", type: isRTL ? "تلفزيون" : "Television", events: 15 },
    { outlet: "Hi FM", type: isRTL ? "راديو" : "Radio", events: 6 },
    { outlet: "Oman Observer", type: isRTL ? "صحيفة" : "Newspaper", events: 10 },
    { outlet: "Times of Oman", type: isRTL ? "صحيفة" : "Newspaper", events: 9 },
  ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>{isRTL ? "بوابة الإعلام — أحداث عُمان" : "Media Portal — Oman Events"}</title>
        <meta
          name="description"
          content={isRTL
            ? "تقدّم بطلب الاعتماد الصحفي لتغطية أبرز الفعاليات في عُمان."
            : "Apply for press accreditation to cover Oman's premier events. Exclusive access for journalists, photographers, and media professionals."}
        />
      </Helmet>

      <Navigation />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-28 pb-20 px-4">
        {/* Decorative background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-primary/8 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-accent/6 rounded-full blur-[100px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-6">
            <Newspaper className="w-4 h-4" />
            {isRTL ? "بوابة الإعلام" : "Media Portal"}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
            {isRTL ? (
              <>تغطية أبرز<br /><span className="text-primary">فعاليات عُمان</span></>
            ) : (
              <>Cover Oman's<br /><span className="text-primary">Premier Events</span></>
            )}
          </h1>

          <p className="text-lg text-white/60 leading-relaxed max-w-2xl mx-auto mb-10">
            {isRTL
              ? "نرحّب بالصحفيين والمصورين وصانعي المحتوى للحصول على اعتماد صحفي رسمي وتغطية أبرز الفعاليات الثقافية والترفيهية في عُمان."
              : "We welcome journalists, photographers, and content creators to apply for official press accreditation and cover Oman's most celebrated cultural and entertainment events."}
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="#apply"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all hover:scale-[1.02] shadow-lg shadow-primary/25"
            >
              {isRTL ? "تقدّم الآن" : "Apply Now"}
              <Zap className="w-4 h-4" />
            </a>
            <a
              href="#benefits"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all"
            >
              {isRTL ? "مزايا الاعتماد" : "Accreditation Benefits"}
            </a>
          </div>
        </div>
      </section>

      {/* ── Outlet Types ─────────────────────────────────────────────────────── */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-white/40 text-sm font-semibold uppercase tracking-widest mb-8">
            {isRTL ? "نرحّب بجميع أنواع المنافذ الإعلامية" : "We welcome all media outlet types"}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {outletTypes.map(({ icon: Icon, label, color }) => (
              <div key={label} className="bg-[#14141C] rounded-2xl p-5 border border-white/5 flex flex-col items-center gap-3 hover:border-white/10 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-white/70 text-center">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits ─────────────────────────────────────────────────────────── */}
      <section id="benefits" className="py-20 px-4 bg-[#0E0E16]" ref={benefitsRef}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "مزايا الاعتماد الصحفي" : "Press Accreditation Benefits"}
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">
              {isRTL
                ? "نوفّر لوسائل الإعلام المعتمدة كل ما يحتاجونه لتغطية احترافية ومميزة."
                : "We provide accredited media with everything needed for professional, standout coverage."}
            </p>
          </div>

          <div className={`grid sm:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-700 ${benefitsInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            {benefits.map(({ icon: Icon, title, desc }) => (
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

      {/* ── Past Coverage ─────────────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-4">
              {isRTL ? "وسائل إعلام سبق لها التغطية" : "Media Outlets That Have Covered Us"}
            </h2>
            <p className="text-white/50">
              {isRTL ? "انضم إلى قائمة المنافذ الإعلامية المرموقة" : "Join a growing list of respected media partners"}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pastCoverage.map(({ outlet, type, events }) => (
              <div key={outlet} className="bg-[#14141C] rounded-2xl p-5 border border-white/5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white text-sm">{outlet}</p>
                  <p className="text-xs text-white/40 mt-0.5">{type}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-primary">{events}</p>
                  <p className="text-xs text-white/40">{isRTL ? "فعالية" : "events"}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Application Form ──────────────────────────────────────────────────── */}
      <section id="apply" className="py-20 px-4 bg-[#0E0E16]">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-5">
              <Send className="w-4 h-4" />
              {isRTL ? "طلب الاعتماد" : "Apply for Accreditation"}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              {isRTL ? "قدّم طلبك الآن" : "Submit Your Application"}
            </h2>
            <p className="text-white/50">
              {isRTL
                ? "يُراجع الطلبات فريقنا خلال 3-5 أيام عمل. يُرجى تقديم معلومات دقيقة لتسريع العملية."
                : "Applications are reviewed within 3–5 business days. Accurate information helps us process faster."}
            </p>
          </div>

          <div className="bg-[#14141C] rounded-2xl p-8 border border-white/5">
            <MediaAccreditationForm />
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-black text-white mb-8 text-center">
            {isRTL ? "أسئلة شائعة" : "Frequently Asked Questions"}
          </h2>
          <div className="space-y-4">
            {[
              {
                q: isRTL ? "كم تستغرق مراجعة الطلب؟" : "How long does the review process take?",
                a: isRTL ? "عادةً 3-5 أيام عمل. ستتلقى إشعاراً بالبريد الإلكتروني بقرار الاعتماد." : "Typically 3–5 business days. You'll receive an email notification with the accreditation decision.",
              },
              {
                q: isRTL ? "هل الاعتماد مجاني؟" : "Is accreditation free?",
                a: isRTL ? "نعم، الاعتماد الصحفي مجاني تماماً لجميع وسائل الإعلام المؤهلة." : "Yes, press accreditation is completely free for all qualifying media outlets.",
              },
              {
                q: isRTL ? "ما الفعاليات التي يشملها الاعتماد؟" : "Which events does accreditation cover?",
                a: isRTL ? "يُمنح الاعتماد لكل فعالية على حدة. يمكنك التقدم لفعاليات محددة أو الحصول على اعتماد عام لجميع الفعاليات." : "Accreditation is granted on a per-event basis. You can apply for specific events or request general accreditation.",
              },
              {
                q: isRTL ? "هل يمكنني التصوير خلف الكواليس؟" : "Can I photograph backstage?",
                a: isRTL ? "يُتاح التصوير خلف الكواليس لوسائل الإعلام المعتمدة وفقاً لشروط كل فعالية." : "Backstage photography is available for accredited media subject to each event's specific terms.",
              },
            ].map(({ q, a }) => (
              <div key={q} className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <p className="font-semibold text-white mb-2">{q}</p>
                <p className="text-sm text-white/50 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
