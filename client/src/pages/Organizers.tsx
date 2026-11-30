import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Globe,
  Mail,
  MessageSquare,
  Phone,
  Rocket,
  Shield,
  Smartphone,
  Star,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import Footer from "../components/Footer";
import Navigation from "../components/Navigation";
import { useLanguage } from "../contexts/LanguageContext";
import { trpc } from "../lib/trpc";

// ─── Why choose us features ───────────────────────────────────────────────────
const WHY_FEATURES = [
  {
    icon: Rocket,
    title: "Go Live in 24 Hours",
    desc: "Submit your event today, get approved and live on the platform within one business day.",
  },
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    desc: "Track ticket sales, revenue, and attendee demographics from your organizer dashboard.",
  },
  {
    icon: Smartphone,
    title: "Mobile-First Checkout",
    desc: "Frictionless checkout optimised for Oman's mobile-first audience — Apple Pay, Google Pay, and cards.",
  },
  {
    icon: Shield,
    title: "Fraud Protection",
    desc: "Every ticket is a unique QR code. Our check-in scanner prevents duplication and fraud.",
  },
  {
    icon: Globe,
    title: "Bilingual Platform",
    desc: "Full Arabic and English support so you can reach every corner of Oman's audience.",
  },
  {
    icon: MessageSquare,
    title: "WhatsApp Marketing",
    desc: "Reach your ticket buyers directly via WhatsApp reminders and event updates.",
  },
  {
    icon: TrendingUp,
    title: "Promo Code Engine",
    desc: "Create unlimited discount codes, early-bird offers, and group deals in seconds.",
  },
  {
    icon: Users,
    title: "Attendee Management",
    desc: "Export attendee lists, manage check-ins, and communicate with your audience post-event.",
  },
];

// ─── Pricing tiers ────────────────────────────────────────────────────────────
const PRICING_TIERS = [
  {
    name: "Starter",
    badge: "First Event Free",
    fee: "0%",
    feeNote: "on your first event",
    highlight: true,
    features: [
      "0% platform fee on first event",
      "Up to 500 tickets",
      "Basic analytics",
      "QR check-in app",
      "Email support",
    ],
  },
  {
    name: "Growth",
    badge: "Most Popular",
    fee: "3%",
    feeNote: "per ticket sold",
    highlight: false,
    features: [
      "3% platform fee",
      "Unlimited tickets",
      "Advanced analytics dashboard",
      "Promo code engine",
      "WhatsApp reminders",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    badge: "Custom",
    fee: "Custom",
    feeNote: "volume pricing",
    highlight: false,
    features: [
      "Negotiated platform fee",
      "Dedicated account manager",
      "Custom branding",
      "API access",
      "Multi-event management",
      "SLA guarantee",
    ],
  },
];

// ─── Payout timeline ──────────────────────────────────────────────────────────
const PAYOUT_STEPS = [
  { day: "Day 0", label: "Event Day", desc: "Your event takes place. Tickets are scanned." },
  { day: "D+1", label: "Reconciliation", desc: "We reconcile attendance and finalize the payout amount." },
  { day: "D+3", label: "Payout Initiated", desc: "Funds are transferred to your registered bank account." },
  { day: "D+5", label: "Funds Received", desc: "Money arrives in your account, ready to use." },
];

// ─── FAQ ──────────────────────────────────────────────────────────────────────
const FAQS = [
  {
    q: "How long does it take to get my event listed?",
    a: "Once you submit your application, our team reviews it within 1 business day. After approval, your event goes live immediately.",
  },
  {
    q: "What payment methods do you support?",
    a: "We support Visa, Mastercard, Apple Pay, and Google Pay. All payments are processed securely via our PCI-compliant gateway.",
  },
  {
    q: "When do I receive my payout?",
    a: "Payouts are initiated within 3 business days after your event. Funds typically arrive in your bank account within 5 business days.",
  },
  {
    q: "Can I offer free tickets alongside paid ones?",
    a: "Yes. You can create multiple ticket tiers — free, paid, VIP — all within the same event listing.",
  },
  {
    q: "Is there a minimum ticket price?",
    a: "No minimum. You can list free events, low-cost community events, or premium experiences — all on the same platform.",
  },
  {
    q: "Do you support Arabic-language events?",
    a: "Absolutely. Our platform is fully bilingual (Arabic and English) and your event page can be written in either language.",
  },
];

// ─── Enquiry form ─────────────────────────────────────────────────────────────
const EVENT_TYPES = [
  { value: "nightlife", label: "Nightlife / Club Night" },
  { value: "concerts", label: "Concert / Live Music" },
  { value: "family", label: "Family / Kids" },
  { value: "corporate", label: "Corporate / Conference" },
  { value: "sports", label: "Sports / Fitness" },
  { value: "cultural", label: "Cultural / Heritage" },
  { value: "other", label: "Other" },
];

const ATTENDEE_RANGES = [
  "Under 100",
  "100–500",
  "500–1,000",
  "1,000–5,000",
  "5,000–10,000",
  "10,000+",
];

export default function Organizers() {
  const { t } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    eventType: "other" as const,
    expectedAttendees: "",
    message: "",
  });

  const submitEnquiry = trpc.organizers.submitEnquiry.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      toast.success(t.org_form_success_title);
    },
    onError: () => {
      toast.error(t.org_form_error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitEnquiry.mutate(form);
  };

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>For Organizers — List Your Event on Oman Events</title>
        <meta name="description" content="Sell tickets, build audiences, and get paid fast. Oman's leading event ticketing platform — 0% fee on your first event." />
        <meta property="og:title" content="For Organizers — Oman Events" />
        <meta property="og:description" content="List your event on Oman's #1 ticketing platform. Zero upfront cost on your first event." />
      </Helmet>

      <Navigation />

      {/* ─── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative pt-28 pb-20 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-[600px] h-[400px] bg-primary/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] bg-[#C5A028]/8 rounded-full blur-[100px]" />
        </div>
        <div className="container relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-6">
              <Zap className="w-3.5 h-3.5" />
              {t.org_hero_badge}
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
              {t.org_hero_title}
            </h1>
            <p className="text-lg text-white/60 mb-10 max-w-2xl mx-auto">
              {t.org_hero_subtitle}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#apply"
                className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-base hover:opacity-90 transition-opacity glow-accent"
              >
                {t.org_hero_cta}
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#pricing"
                className="flex items-center gap-2 px-8 py-4 rounded-2xl border border-white/15 text-white/70 font-semibold text-base hover:bg-white/5 transition-colors"
              >
                View Pricing
              </a>
            </div>
          </div>

          {/* Stats bar */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { value: "50+", label: "Events Listed" },
              { value: "10K+", label: "Tickets Sold" },
              { value: "5 Cities", label: "Across Oman" },
              { value: "< 24h", label: "Go-Live Time" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-white/5 border border-white/8 p-5 text-center">
                <div className="text-2xl font-black text-primary mb-1">{stat.value}</div>
                <div className="text-white/50 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Why Choose Us ────────────────────────────────────────────────── */}
      <section className="py-20 bg-white/2">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-3">{t.org_why_title}</h2>
            <p className="text-white/50 max-w-xl mx-auto">{t.org_why_subtitle}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl bg-white/3 border border-white/8 p-6 hover:border-primary/30 transition-colors group">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-bold text-white mb-2 text-sm">{f.title}</h3>
                <p className="text-white/50 text-xs leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Pricing ──────────────────────────────────────────────────────── */}
      <section id="pricing" className="py-20">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-3">{t.org_pricing_title}</h2>
            <p className="text-white/50 max-w-xl mx-auto">{t.org_pricing_subtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl border p-7 flex flex-col ${
                  tier.highlight
                    ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20"
                    : "border-white/10 bg-white/3"
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-black text-white text-lg">{tier.name}</h3>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${tier.highlight ? "bg-primary text-primary-foreground" : "bg-white/10 text-white/60"}`}>
                    {tier.badge}
                  </span>
                </div>
                <div className="mb-6">
                  <span className="text-4xl font-black text-white">{tier.fee}</span>
                  <span className="text-white/40 text-sm ml-2">{tier.feeNote}</span>
                </div>
                <ul className="space-y-2.5 flex-1 mb-7">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-white/70">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <a
                  href="#apply"
                  className={`w-full py-3 rounded-xl font-bold text-sm text-center transition-opacity ${
                    tier.highlight
                      ? "bg-primary text-primary-foreground hover:opacity-90"
                      : "border border-white/15 text-white/70 hover:bg-white/5"
                  }`}
                >
                  {tier.name === "Enterprise" ? "Contact Us" : "Apply Now"}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Payout Timeline ──────────────────────────────────────────────── */}
      <section className="py-20 bg-white/2">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-3">Fast, Reliable Payouts</h2>
            <p className="text-white/50 max-w-xl mx-auto">Know exactly when your money arrives. No surprises.</p>
          </div>
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PAYOUT_STEPS.map((step, i) => (
                <div key={step.day} className="relative">
                  {i < PAYOUT_STEPS.length - 1 && (
                    <div className="hidden lg:block absolute top-7 left-full w-full h-px bg-gradient-to-r from-primary/30 to-transparent z-10" />
                  )}
                  <div className="rounded-2xl bg-white/3 border border-white/8 p-5">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                      <span className="text-primary font-black text-sm">{step.day}</span>
                    </div>
                    <h3 className="font-bold text-white text-sm mb-1.5">{step.label}</h3>
                    <p className="text-white/45 text-xs leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Social Proof / Testimonial placeholder ───────────────────────── */}
      <section className="py-16">
        <div className="container">
          <div className="max-w-2xl mx-auto rounded-2xl bg-gradient-to-br from-primary/10 to-[#C5A028]/5 border border-primary/20 p-8 text-center">
            <div className="flex justify-center gap-1 mb-4">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-5 h-5 text-[#C5A028] fill-[#C5A028]" />
              ))}
            </div>
            <blockquote className="text-white/80 text-lg italic mb-4">
              "We sold out our first event in 3 days. The dashboard is incredibly easy to use and the payout was in our account within a week."
            </blockquote>
            <p className="text-white/40 text-sm font-semibold">— Event Organizer, Muscat</p>
          </div>
        </div>
      </section>

      {/* ─── FAQ ──────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-white/2">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-3">Frequently Asked Questions</h2>
            <p className="text-white/50 max-w-xl mx-auto">Everything you need to know before listing your first event.</p>
          </div>
          <div className="max-w-3xl mx-auto space-y-3">
            {FAQS.map((faq, i) => (
              <div key={i} className="rounded-2xl border border-white/8 bg-white/3 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between px-6 py-4 text-left"
                >
                  <span className="font-semibold text-white text-sm">{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-white/40 shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5 text-white/60 text-sm leading-relaxed border-t border-white/5 pt-4">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Application Form ─────────────────────────────────────────────── */}
      <section id="apply" className="py-20">
        <div className="container">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-white mb-3">{t.org_form_title}</h2>
              <p className="text-white/50">{t.org_form_subtitle}</p>
            </div>

            {submitted ? (
              <div className="rounded-2xl bg-primary/10 border border-primary/25 p-10 text-center">
                <CheckCircle2 className="w-14 h-14 text-primary mx-auto mb-4" />
                <h3 className="text-xl font-black text-white mb-2">{t.org_form_success_title}</h3>
                <p className="text-white/60">{t.org_form_success_body}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="rounded-2xl bg-white/3 border border-white/10 p-8 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Name */}
                  <div>
                    <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_name} *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                      placeholder="Mohammed Al-Rashidi"
                    />
                  </div>
                  {/* Email */}
                  <div>
                    <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_email} *</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                      placeholder="you@company.com"
                    />
                  </div>
                  {/* Phone */}
                  <div>
                    <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_phone}</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                        placeholder="+968 9X XXX XXX"
                      />
                    </div>
                  </div>
                  {/* Company */}
                  <div>
                    <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_company}</label>
                    <input
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                      placeholder="Your Company LLC"
                    />
                  </div>
                  {/* Event Type */}
                  <div>
                    <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_event_type}</label>
                    <select
                      value={form.eventType}
                      onChange={(e) => setForm({ ...form, eventType: e.target.value as any })}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-primary/50 transition-colors"
                    >
                      {EVENT_TYPES.map((et) => (
                        <option key={et.value} value={et.value} className="bg-[#0d1117]">{et.label}</option>
                      ))}
                    </select>
                  </div>
                  {/* Expected Attendees */}
                  <div>
                    <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_attendees}</label>
                    <select
                      value={form.expectedAttendees}
                      onChange={(e) => setForm({ ...form, expectedAttendees: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-primary/50 transition-colors"
                    >
                      <option value="" className="bg-[#0d1117]">Select range</option>
                      {ATTENDEE_RANGES.map((r) => (
                        <option key={r} value={r} className="bg-[#0d1117]">{r}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {/* Message */}
                <div>
                  <label className="block text-white/70 text-sm font-semibold mb-1.5">{t.org_form_message}</label>
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:border-primary/50 transition-colors resize-none"
                    placeholder="Tell us about your event — date, venue, expected audience..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitEnquiry.isPending}
                  className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitEnquiry.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      {t.org_form_submitting}
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      {t.org_form_submit}
                    </>
                  )}
                </button>
                <p className="text-center text-white/30 text-xs">
                  By submitting, you agree to our{" "}
                  <a href="/policies/terms" className="underline hover:text-white/60">Terms of Service</a>
                  {" "}and{" "}
                  <a href="/policies/privacy" className="underline hover:text-white/60">Privacy Policy</a>.
                </p>
              </form>
            )}

            {/* Contact alternatives */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-white/40">
              <a href="mailto:organizers@omanevents.live" className="flex items-center gap-2 hover:text-white/70 transition-colors">
                <Mail className="w-4 h-4" />
                organizers@omanevents.live
              </a>
              <span className="hidden sm:block">·</span>
              <a href="https://wa.me/96890000000" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white/70 transition-colors">
                <Phone className="w-4 h-4" />
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
