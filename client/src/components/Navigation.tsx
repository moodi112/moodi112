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

const LOGO_URL = "/manus-storage/oman-events-logo-transparent_0b766178.png";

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

  const navLinks = [
    { href: "/", label: t.nav_home },
    { href: "/events", label: t.nav_events },
    { href: "/calendar", label: t.nav_calendar },
    { href: "/vip", label: t.nav_vip },
    { href: "/venues", label: t.nav_venues },
    { href: "/organizers", label: t.nav_organizers },
    { href: "/media", label: t.nav_media },
    { href: "/sponsors", label: t.nav_sponsors },
    { href: "/gcc-network", label: t.nav_gcc_network },
    { href: "/about", label: t.nav_about },
    { href: "/investors", label: t.nav_investors },
  ];

  return (
    <>
    {isOffline && (
      <div className="fixed top-0 left-0 right-0 z-[60] flex items-center justify-center gap-2 bg-yellow-500/90 text-black text-xs font-semibold py-1.5 px-4 backdrop-blur-sm">
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span>You're offline — showing cached content</span>
      </div>
    )}
    <nav
      dir={isRTL ? "rtl" : "ltr"}
      className={`fixed left-0 right-0 z-50 glass border-b border-white/5 transition-[top] duration-200 ${isOffline ? "top-7" : "top-0"}`}
    >
      <div className="container">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img
              src={LOGO_URL}
              alt="Oman Events"
              className="h-10 w-10 object-contain"
            />
            <span className="font-bold text-lg tracking-tight">
              <span className="text-gradient-aqua">Oman</span>
              <span className="text-white"> Events</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  location === link.href
                    ? "text-primary bg-primary/10"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`}
              >
                {link.label}
                {link.href === "/events" && tonightCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center leading-none animate-pulse">
                    {tonightCount}
                  </span>
                )}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="px-3 py-2 rounded-lg text-sm font-medium text-yellow-400 hover:bg-yellow-400/10 transition-colors"
              >
                {t.nav_admin}
              </Link>
            )}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <NotificationBell />

            {/* Search toggle */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label={searchOpen ? "Close search" : "Search events"}
              aria-expanded={searchOpen}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors"
            >
              {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
            </button>

            {/* Language toggle */}
            <button
              onClick={() => setLanguage(language === "en" ? "ar" : "en")}
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/10"
            >
              {language === "en" ? "🇴🇲 عربي" : "🇬🇧 EN"}
            </button>

            {/* Auth */}
            {isAuthenticated && (
              <Link
                href="/my-tickets"
                className="hidden sm:flex items-center gap-1.5 text-sm text-white/60 hover:text-white transition-colors px-3 py-1.5"
              >
                <Ticket className="w-3.5 h-3.5" />
                {t.my_tickets_nav}
              </Link>
            )}
            {isAuthenticated ? (
              <button
                onClick={() => logout()}
                className="hidden sm:block text-sm text-white/60 hover:text-white transition-colors px-3 py-1.5"
              >
                {t.nav_sign_out}
              </button>
            ) : (
              <a
                href={getLoginUrl()}
                className="hidden sm:block text-sm text-white/60 hover:text-white transition-colors px-3 py-1.5"
              >
                {t.nav_sign_in}
              </a>
            )}

            {/* Get Tickets CTA */}
            <Link
              href="/events"
              className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity glow-accent"
            >
              <Ticket className="w-3.5 h-3.5" />
              {t.nav_get_tickets}
            </Link>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Autocomplete Search Bar */}
        {searchOpen && (
          <div className="pb-3">
            <SearchAutocomplete
              variant="navbar"
              autoFocus
              onClose={() => setSearchOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/5 bg-background/95 backdrop-blur-xl">
          <div className="container py-4 flex flex-col gap-1">
            {/* Mobile search */}
            <div className="mb-2">
              <SearchAutocomplete
                variant="navbar"
                onClose={() => setMobileOpen(false)}
              />
            </div>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`relative px-4 py-3 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 ${
                  location === link.href
                    ? "text-primary bg-primary/10"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`}
              >
                {link.label}
                {link.href === "/events" && tonightCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                    {tonightCount}
                  </span>
                )}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-3 rounded-xl text-sm font-medium text-yellow-400 hover:bg-yellow-400/10 transition-colors"
              >
                {t.nav_admin}
              </Link>
            )}
            {isAuthenticated && (
              <Link
                href="/my-tickets"
                onClick={() => setMobileOpen(false)}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 ${
                  location === "/my-tickets"
                    ? "text-primary bg-primary/10"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`}
              >
                <Ticket className="w-4 h-4" />
                {t.my_tickets_nav}
              </Link>
            )}
            <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-2">
              <button
                onClick={() => { setLanguage(language === "en" ? "ar" : "en"); setMobileOpen(false); }}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/10"
              >
                {language === "en" ? "🇴🇲 عربي" : "🇬🇧 EN"}
              </button>
              <Link
                href="/events"
                onClick={() => setMobileOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold text-center hover:opacity-90 transition-opacity"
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
