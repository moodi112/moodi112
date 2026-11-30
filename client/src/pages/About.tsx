import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import {
  BarChart3,
  Building2,
  Globe2,
  Instagram,
  Landmark,
  Leaf,
  Mail,
  MessageCircle,
  Shield,
  Smartphone,
  Star,
  Ticket,
  TrendingUp,
  Twitter,
  Users,
  Zap,
} from "lucide-react";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import WhatsAppButton from "../components/WhatsAppButton";
import { useLanguage } from "../contexts/LanguageContext";

const WHATSAPP_NUMBER = "97655228";

const VISION_PILLARS = [
  {
    icon: TrendingUp,
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    border: "border-amber-400/20",
    titleKey: "about_vision_p1_title" as const,
    descKey: "about_vision_p1_desc" as const,
    tag: "Pillar 1",
  },
  {
    icon: Smartphone,
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    border: "border-blue-400/20",
    titleKey: "about_vision_p2_title" as const,
    descKey: "about_vision_p2_desc" as const,
    tag: "Pillar 2",
  },
  {
    icon: Landmark,
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    border: "border-purple-400/20",
    titleKey: "about_vision_p3_title" as const,
    descKey: "about_vision_p3_desc" as const,
    tag: "Pillar 3",
  },
  {
    icon: Leaf,
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/20",
    titleKey: "about_vision_p4_title" as const,
    descKey: "about_vision_p4_desc" as const,
    tag: "Pillar 4",
  },
];

const IMPACT_STATS = [
  { icon: Ticket, value: "500+", label: "Events powered annually", labelAr: "فعالية سنوياً" },
  { icon: Users, value: "50K+", label: "Omani event-goers reached", labelAr: "مستخدم عُماني" },
  { icon: Globe2, value: "7", label: "Cities across Oman", labelAr: "مدينة في عُمان" },
  { icon: Building2, value: "30+", label: "Local organisers supported", labelAr: "منظم محلي" },
  { icon: BarChart3, value: "OMR 2M+", label: "Revenue for local economy", labelAr: "إيرادات للاقتصاد المحلي" },
  { icon: Leaf, value: "100%", label: "Paperless QR ticketing", labelAr: "تذاكر QR بلا ورق" },
];

export default function About() {
  const { t, isRTL, language } = useLanguage();

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Helmet>
        <title>About Oman Events — Oman's Premier Event Ticketing Platform</title>
        <meta name="description" content="Learn about Oman Events — the platform connecting event-goers with the best concerts, festivals, and experiences across Oman. Our mission, team, and values." />
        <meta property="og:title" content="About — Oman Events" />
        <link rel="canonical" href="https://omanevents.live/about" />
      </Helmet>
      <Navigation />
      <div className="pt-20">
        {/* Hero */}
        <div className="py-20 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent" />
          <div className="container relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-6">
              <Ticket className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4">{t.about_title}</h1>
            <p className="text-white/60 text-lg max-w-2xl mx-auto">{t.about_subtitle}</p>
          </div>
        </div>

        {/* Values */}
        <div className="container pb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
            {[
              { icon: Zap, title: "Instant Booking", desc: "QR tickets delivered instantly to your inbox. No waiting, no hassle.", color: "text-primary" },
              { icon: Shield, title: "100% Secure", desc: "Every transaction protected with bank-grade SSL encryption.", color: "text-green-400" },
              { icon: Star, title: "Verified Events", desc: "Every organizer is vetted. Every event is genuine.", color: "text-accent" },
              { icon: Users, title: "Community First", desc: "Built for Oman's vibrant event community, by people who love events.", color: "text-purple-400" },
            ].map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 flag-stripe">
                <Icon className={`w-8 h-8 mb-4 ${color}`} />
                <h3 className="font-bold text-white mb-2">{title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* Story */}
          <div className="max-w-3xl mx-auto mb-16">
            <h2 className="text-2xl font-black text-white mb-6">Our Story</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Oman Events was born from a simple frustration: finding and booking tickets to events in Oman was harder than it needed to be. We set out to build the platform we always wanted — fast, beautiful, and built for mobile.
              </p>
              <p>
                Today, we power hundreds of events across Muscat, Salalah, and beyond — from intimate jazz nights to massive outdoor festivals. Our platform connects event-goers with the best experiences Oman has to offer.
              </p>
              <p>
                We're a team of event lovers, tech builders, and Oman enthusiasts. We believe every great night out starts with a great ticket.
              </p>
            </div>
          </div>
        </div>

        {/* ─── Vision 2040 Section ─────────────────────────────────────── */}
        <section id="vision2040" className="relative py-20 overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#0D1F1A] via-[#0B0B0F] to-[#0B0B0F]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-green-500/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-green-500/20 to-transparent" />

          <div className="container relative z-10">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="flex justify-center mb-6"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-bold tracking-widest uppercase">
                <Leaf className="w-3.5 h-3.5" />
                {t.about_vision_badge}
              </span>
            </motion.div>

            {/* Title */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-center mb-4"
            >
              <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">{t.about_vision_title}</h2>
              <p className="text-white/60 max-w-2xl mx-auto leading-relaxed">{t.about_vision_subtitle}</p>
            </motion.div>

            {/* Oman 2040 logo-style badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex justify-center mb-14"
            >
              <a
                href="https://www.oman2040.om"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/4 border border-white/8 hover:border-green-500/30 hover:bg-green-500/5 transition-all group"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-teal-600 flex items-center justify-center">
                  <Globe2 className="w-4 h-4 text-white" />
                </div>
                <div className="text-left">
                  <div className="text-white font-bold text-sm group-hover:text-green-300 transition-colors">oman2040.om</div>
                  <div className="text-white/40 text-xs">Official Vision Portal</div>
                </div>
              </a>
            </motion.div>

            {/* Four Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
              {VISION_PILLARS.map(({ icon: Icon, color, bg, border, titleKey, descKey, tag }, i) => (
                <motion.div
                  key={tag}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`bg-[#14141C] rounded-2xl p-6 border ${border} relative overflow-hidden`}
                >
                  {/* Subtle glow */}
                  <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-2xl opacity-10 ${bg}`} />
                  <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-4`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <div className={`text-xs font-bold tracking-widest uppercase ${color} mb-2 opacity-70`}>{tag}</div>
                  <h3 className="font-bold text-white mb-2 text-sm">{t[titleKey]}</h3>
                  <p className="text-white/50 text-xs leading-relaxed">{t[descKey]}</p>
                </motion.div>
              ))}
            </div>

            {/* Impact Metrics */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="bg-[#14141C] rounded-3xl border border-white/5 p-8"
            >
              <h3 className="text-xl font-black text-white text-center mb-8">{t.about_vision_impact_title}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {IMPACT_STATS.map(({ icon: Icon, value, label, labelAr }) => (
                  <div key={label} className="text-center">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center mx-auto mb-3">
                      <Icon className="w-5 h-5 text-green-400" />
                    </div>
                    <div className="text-2xl font-black text-white mb-1">{value}</div>
                    <div className="text-white/40 text-xs leading-tight">{language === "ar" ? labelAr : label}</div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Eco-Friendly Badge Explainer */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-8 flex flex-col sm:flex-row items-center gap-5 p-6 rounded-2xl bg-green-500/5 border border-green-500/15"
            >
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-green-500/15 flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-green-400" />
                </div>
                <span className="text-green-300 font-bold text-sm">{t.about_vision_eco_label}</span>
              </div>
              <div className="w-px h-8 bg-green-500/20 hidden sm:block" />
              <p className="text-white/60 text-sm leading-relaxed text-center sm:text-start">{t.about_vision_eco_desc}. {language === "ar" ? "ابحث عن الشارة الخضراء على صفحات الفعاليات." : "Look for the green badge on event pages to identify environmentally responsible events."}</p>
            </motion.div>
          </div>
        </section>

        {/* Contact */}
        <div className="container py-16">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-2xl font-black text-white mb-6 text-center">{t.about_contact}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-5 bg-[#14141C] rounded-2xl border border-[#25D366]/20 hover:border-[#25D366]/40 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-[#25D366]/10 flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-[#25D366]" />
                </div>
                <div>
                  <div className="font-semibold text-white">{t.about_whatsapp}</div>
                  <div className="text-white/70 text-sm">+968 9000 0000</div>
                  <div className="text-white/30 text-xs mt-0.5">9am – 11pm, 7 days</div>
                </div>
              </a>
              <a
                href="mailto:hello@omanevents.live"
                className="flex items-center gap-4 p-5 bg-[#14141C] rounded-2xl border border-white/5 hover:border-white/15 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Mail className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <div className="font-semibold text-white">{t.about_email}</div>
                  <div className="text-white/70 text-sm">hello@omanevents.live</div>
                  <div className="text-white/30 text-xs mt-0.5">Response within 24h</div>
                </div>
              </a>
            </div>

            {/* Social */}
            <div className="mt-8 text-center">
              <p className="text-white/70 text-sm mb-4">{t.about_social}</p>
              <div className="flex items-center justify-center gap-4">
                <a href="https://instagram.com/omanevents" target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all text-sm">
                  <Instagram className="w-4 h-4" /> @omanevents
                </a>
                <a href="https://twitter.com/omanevents" target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all text-sm">
                  <Twitter className="w-4 h-4" /> @omanevents
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      <WhatsAppButton variant="floating" />
    </div>
  );
}
