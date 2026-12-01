import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Menu, Search, Ticket, WifiOff, X } from "lucide-react";
import { useState } from "react";
import { useOfflineStatus } from "../hooks/useOfflineStatus";
import { Link, useLocation } from "wouter";
import { useLanguage } from "../contexts/LanguageContext";
import SearchAutocomplete from "./SearchAutocomplete";
import NotificationBell from "./NotificationBell";
import { trpc } from "@/lib/trpc";

/** The arch mark: two nested Omani doorway arches. */
export function LogoMark({ className = "h-8 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 32" className={className} aria-hidden="true">
      <path d="M2 31V14C2 7.4 7.4 2 14 2s12 5.4 12 12v17" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M9 31V16a5 5 0 0 1 10 0v15" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

export function Logo() {
  const { language } = useLanguage();
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0 text-foreground hover:text-foreground">
      <LogoMark className="h-8 w-7 text-primary" />
      <span className="font-display font-bold text-xl tracking-tight">
        {language === "ar" ? "عُمان إيفنتس" : "Oman Events"}
      </span>
    </Link>
  );
}

const iconBtn =
  "h-11 w-11 rounded-full border border-border flex items-center justify-center text-foreground hover:border-primary/60 transition-colors";

export default function Navigation() {
  const { t, language, setLanguage, isRTL } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const isOffline = useOfflineStatus();

  const { data: tonightEvents = [] } = trpc.events.tonight.useQuery(
    { limit: 6 },
    { staleTime: 5 * 60 * 1000 }
  );
  const tonightCount = tonightEvents.length;

  const primaryLinks = [
    { href: "/events", label: t.nav_events },
    { href: "/calendar", label: t.nav_calendar },
    { href: "/venues", label: t.nav_venues },
    { href: "/organizers", label: t.nav_organizers },
    { href: "/about", label: t.nav_about },
  ];
  const moreLinks = [
    { href: "/vip", label: t.nav_vip },
    { href: "/media", label: t.nav_media },
    { href: "/sponsors", label: t.nav_sponsors },
    { href: "/gcc-network", label: t.nav_gcc_network },
    { href: "/investors", label: t.nav_investors },
  ];
  const isActive = (href: string) => location === href || location.startsWith(href + "/");
  const toggleLanguage = () => setLanguage(language === "en" ? "ar" : "en");

  return (
    <>
      {isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[60] flex items-center justify-center gap-2 bg-primary text-primary-foreground text-xs font-semibold py-1.5 px-4">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>You're offline — showing cached content</span>
        </div>
      )}
      <nav
        dir={isRTL ? "rtl" : "ltr"}
        aria-label="Main"
        className={`fixed left-0 right-0 z-50 glass border-b border-border transition-[top] duration-200 ${isOffline ? "top-7" : "top-0"}`}
      >
        <div className="container">
          <div className="flex items-center gap-8 h-16">
            <Logo />

            <div className="hidden lg:flex items-center gap-7 flex-1">
              {primaryLinks.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={`relative text-[15px] transition-colors ${
                    isActive(link.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {link.label}
                  {link.href === "/events" && tonightCount > 0 && (
                    <span
                      className="absolute -top-1 -end-2.5 h-2 w-2 rounded-full bg-primary"
                      aria-label={`${tonightCount} tonight`}
                    />
                  )}
                </Link>
              ))}
              {user?.role === "admin" && (
                <Link href="/admin" className="text-[15px] text-primary hover:text-accent">
                  {t.nav_admin}
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2 ms-auto">
              <NotificationBell />
              <button
                type="button"
                onClick={() => setSearchOpen(!searchOpen)}
                aria-label={searchOpen ? "Close search" : "Search events"}
                aria-expanded={searchOpen}
                className={iconBtn}
              >
                {searchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                lang={language === "en" ? "ar" : "en"}
                className="hidden sm:flex h-11 px-4 rounded-full border border-border items-center text-[15px] font-medium hover:border-primary/60 transition-colors"
              >
                {language === "en" ? "عربي" : "EN"}
              </button>
              {isAuthenticated ? (
                <>
                  <Link
                    href="/my-tickets"
                    className="hidden lg:flex h-11 items-center gap-1.5 px-2 text-[15px] text-muted-foreground hover:text-foreground"
                  >
                    <Ticket className="w-4 h-4" />
                    {t.my_tickets_nav}
                  </Link>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="hidden lg:block h-11 px-2 text-[15px] text-muted-foreground hover:text-foreground"
                  >
                    {t.nav_sign_out}
                  </button>
                </>
              ) : (
                <a
                  href={getLoginUrl()}
                  className="hidden lg:flex h-11 items-center px-2 text-[15px] text-muted-foreground hover:text-foreground"
                >
                  {t.nav_sign_in}
                </a>
              )}
              <Link
                href="/events"
                className="hidden sm:flex h-11 items-center px-5 rounded-full bg-primary text-primary-foreground text-[15px] font-semibold hover:bg-accent transition-colors"
              >
                {t.nav_get_tickets}
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className={`lg:hidden ${iconBtn} border-transparent`}
                aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="pb-4">
              <SearchAutocomplete variant="navbar" autoFocus onClose={() => setSearchOpen(false)} />
            </div>
          )}
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-border bg-background max-h-[calc(100vh-64px)] overflow-y-auto">
            <div className="container py-4 flex flex-col">
              {[...primaryLinks, ...moreLinks].map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={`py-3.5 text-base border-b border-border/60 flex items-center gap-2 ${
                    isActive(link.href) ? "text-primary" : "text-foreground"
                  }`}
                >
                  {link.label}
                  {link.href === "/events" && tonightCount > 0 && (
                    <span className="text-xs text-primary">· {tonightCount} tonight</span>
                  )}
                </Link>
              ))}
              {user?.role === "admin" && (
                <Link href="/admin" onClick={() => setMobileOpen(false)} className="py-3.5 text-base text-primary border-b border-border/60">
                  {t.nav_admin}
                </Link>
              )}
              {isAuthenticated ? (
                <>
                  <Link href="/my-tickets" onClick={() => setMobileOpen(false)} className="py-3.5 text-base border-b border-border/60 flex items-center gap-2">
                    <Ticket className="w-4 h-4" />
                    {t.my_tickets_nav}
                  </Link>
                  <button type="button" onClick={() => { logout(); setMobileOpen(false); }} className="py-3.5 text-base text-start text-muted-foreground">
                    {t.nav_sign_out}
                  </button>
                </>
              ) : (
                <a href={getLoginUrl()} className="py-3.5 text-base text-muted-foreground">
                  {t.nav_sign_in}
                </a>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => { toggleLanguage(); setMobileOpen(false); }}
                  className="flex-1 h-12 rounded-full border border-border text-base font-medium"
                >
                  {language === "en" ? "عربي" : "English"}
                </button>
                <Link
                  href="/events"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 h-12 rounded-full bg-primary text-primary-foreground text-base font-semibold flex items-center justify-center"
                >
                  {t.nav_get_tickets}
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
