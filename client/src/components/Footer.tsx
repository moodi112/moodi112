import { Instagram, Mail, MessageCircle, Twitter } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "../contexts/LanguageContext";
import { Logo } from "./Navigation";

const WHATSAPP_NUMBER = "97655228";

const heading = "text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-4";
const link = "text-[15px] text-foreground/85 hover:text-primary transition-colors";

export default function Footer() {
  const { t, isRTL, language } = useLanguage();
  const ar = language === "ar";

  const discover = [
    { href: "/events", label: t.nav_events },
    { href: "/calendar", label: t.nav_calendar },
    { href: "/venues", label: t.nav_venues },
    { href: "/vip", label: t.nav_vip },
  ];
  const company = [
    { href: "/about", label: t.nav_about },
    { href: "/organizers", label: t.nav_organizers },
    { href: "/sponsors", label: t.nav_sponsors },
    { href: "/media", label: t.nav_media },
    { href: "/gcc-network", label: t.nav_gcc_network },
    { href: "/investors", label: t.nav_investors },
  ];

  return (
    <footer dir={isRTL ? "rtl" : "ltr"} className="border-t border-border mt-20">
      <div className="container py-14">
        <div className="grid gap-10 grid-cols-2 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1 flex flex-col gap-5">
            <Logo />
            <p className="text-[15px] leading-relaxed text-muted-foreground max-w-xs">{t.about_subtitle}</p>
            <div className="flex items-center gap-2">
              <a href="https://instagram.com/omanevents" target="_blank" rel="noopener noreferrer" aria-label="Instagram"
                className="h-11 w-11 rounded-full border border-border flex items-center justify-center text-foreground hover:border-primary/60">
                <Instagram className="w-[18px] h-[18px]" />
              </a>
              <a href="https://twitter.com/omanevents" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)"
                className="h-11 w-11 rounded-full border border-border flex items-center justify-center text-foreground hover:border-primary/60">
                <Twitter className="w-[18px] h-[18px]" />
              </a>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
                className="h-11 w-11 rounded-full border border-border flex items-center justify-center text-foreground hover:border-primary/60">
                <MessageCircle className="w-[18px] h-[18px]" />
              </a>
            </div>
          </div>

          <nav aria-label="Discover">
            <h2 className={heading}>{ar ? "اكتشف" : "Discover"}</h2>
            <ul className="space-y-3">
              {discover.map(l => (
                <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company">
            <h2 className={heading}>{ar ? "عُمان إيفنتس" : "Oman Events"}</h2>
            <ul className="space-y-3">
              {company.map(l => (
                <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className={heading}>{t.about_contact}</h2>
            <ul className="space-y-3">
              <li>
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className={`${link} flex items-center gap-2`}>
                  <MessageCircle className="w-4 h-4 text-primary" /> WhatsApp
                </a>
              </li>
              <li>
                <a href="mailto:hello@omanevents.live" className={`${link} flex items-center gap-2`}>
                  <Mail className="w-4 h-4 text-primary" /> hello@omanevents.live
                </a>
              </li>
              <li className="text-sm text-muted-foreground">
                {t.about_hours}: {ar ? "9 صباحًا – 11 مساءً، يوميًا" : "9am – 11pm, 7 days"}
              </li>
              <li><Link href="/contact" className={link}>{ar ? "نموذج التواصل" : "Contact form"}</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container py-6 flex flex-col sm:flex-row gap-4 sm:items-center justify-between text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Oman Events · omanevents.live</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/policies/refund" className="hover:text-foreground">{t.policy_refund}</Link>
            <Link href="/policies/privacy" className="hover:text-foreground">{t.policy_privacy}</Link>
            <Link href="/policies/terms" className="hover:text-foreground">{t.policy_terms}</Link>
            <a href="https://www.oman2040.om" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">{ar ? "رؤية عُمان 2040" : "Oman Vision 2040"}</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
