import { Globe2, Instagram, Leaf, Mail, MessageCircle, Ticket, Twitter } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "../contexts/LanguageContext";

const WHATSAPP_NUMBER = "97655228";

export default function Footer() {
  const { t, isRTL } = useLanguage();

  return (
    <footer dir={isRTL ? "rtl" : "ltr"} className="bg-[#0B0B0F] border-t border-white/5 mt-20">
      {/* Main footer */}
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Ticket className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg">
                <span className="text-gradient-aqua">Oman</span>
                <span className="text-white"> Events</span>
              </span>
            </Link>
            <p className="text-white/50 text-sm leading-relaxed mb-4">
              {t.about_subtitle}
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://instagram.com/omanevents"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow us on Instagram"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com/omanevents"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow us on X (Twitter)"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contact us on WhatsApp"
                className="w-8 h-8 rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 flex items-center justify-center text-[#25D366] transition-all"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">
              {t.nav_events}
            </h4>
            <ul className="space-y-2">
              {["Music", "Nightlife", "Family", "Sports", "Arts", "Food & Drink"].map((cat) => (
                <li key={cat}>
                  <Link
                    href={`/events?category=${cat}`}
                    className="text-white/50 hover:text-white text-sm transition-colors"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">
              {t.common_city}
            </h4>
            <ul className="space-y-2">
              {["Muscat", "Salalah", "Sohar", "Nizwa", "Sur", "Duqm"].map((city) => (
                <li key={city}>
                  <Link
                    href={`/events?city=${city}`}
                    className="text-white/50 hover:text-white text-sm transition-colors"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">
              {t.about_contact}
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#25D366] hover:text-[#25D366]/80 text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Support
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@omanevents.live"
                  className="flex items-center gap-2 text-white/50 hover:text-white text-sm transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  hello@omanevents.live
                </a>
              </li>
              <li className="text-white/70 text-xs">
                {t.about_hours}: 9am – 11pm, 7 days
              </li>
            </ul>
            <div className="mt-4 space-y-2">
              <Link href="/policies/refund" className="block text-white/70 hover:text-white/70 text-xs transition-colors">
                {t.policy_refund}
              </Link>
              <Link href="/policies/terms" className="block text-white/70 hover:text-white/70 text-xs transition-colors">
                {t.policy_terms}
              </Link>
              <Link href="/policies/privacy" className="block text-white/70 hover:text-white/70 text-xs transition-colors">
                {t.policy_privacy}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/5">
        <div className="container py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-white/60 text-xs">
            © {new Date().getFullYear()} Oman Events. All rights reserved.
          </p>
          {/* Vision 2040 badge */}
          <a
            href="https://www.oman2040.om"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/8 border border-green-500/20 hover:border-green-500/40 hover:bg-green-500/12 transition-all group"
          >
            <Leaf className="w-3 h-3 text-green-400" />
            <span className="text-green-400/80 group-hover:text-green-300 text-xs font-medium transition-colors">
              Aligned with Oman Vision 2040
            </span>
            <Globe2 className="w-3 h-3 text-green-400/50" />
          </a>
          <p className="text-white/50 text-xs">
            omanevents.live
          </p>
        </div>
      </div>
    </footer>
  );
}
