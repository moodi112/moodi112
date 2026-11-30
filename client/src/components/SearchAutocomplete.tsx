import { trpc } from "@/lib/trpc";
import {
  Calendar,
  Flame,
  Globe,
  Loader2,
  MapPin,
  Music,
  Search,
  Star,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { getCategoryColor } from "../../../shared/categories";
import { useLanguage } from "../contexts/LanguageContext";

interface AutocompleteSuggestion {
  type: "event" | "artist" | "venue" | "city" | "category" | "date";
  label: string;
  labelAr?: string;
  slug?: string;
  imageUrl?: string;
  meta?: string;
}

interface SearchAutocompleteProps {
  /** If true, renders as a full-width bar (homepage hero style) */
  variant?: "navbar" | "hero";
  placeholder?: string;
  onClose?: () => void;
  autoFocus?: boolean;
  className?: string;
}

const TYPE_ICONS: Record<string, React.FC<{ className?: string }>> = {
  event: Calendar,
  artist: Music,
  venue: MapPin,
  city: Globe,
  category: Star,
  date: Calendar,
};

const TYPE_COLORS: Record<string, string> = {
  event: "text-primary",
  artist: "text-purple-400",
  venue: "text-accent",
  city: "text-blue-400",
  category: "text-green-400",
  date: "text-orange-400",
};

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SearchAutocomplete({
  variant = "navbar",
  placeholder,
  onClose,
  autoFocus = false,
  className = "",
}: SearchAutocompleteProps) {
  const { t, language, isRTL } = useLanguage();
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 180);

  const { data: suggestions = [], isFetching } = trpc.search.autocomplete.useQuery(
    { query: debouncedQuery, limit: 10 },
    {
      enabled: debouncedQuery.trim().length >= 1,
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    }
  );

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Auto-focus
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const handleSelect = useCallback(
    (s: AutocompleteSuggestion) => {
      setOpen(false);
      setQuery("");
      if (s.type === "event" && s.slug) {
        navigate(`/events/${s.slug}`);
      } else if (s.type === "venue" && s.slug) {
        navigate(`/venues/${s.slug}`);
      } else if (s.type === "city") {
        navigate(`/events?city=${encodeURIComponent(s.label)}`);
      } else if (s.type === "category") {
        navigate(`/events?category=${encodeURIComponent(s.label)}`);
      } else {
        navigate(`/events?q=${encodeURIComponent(s.label)}`);
      }
      onClose?.();
    },
    [navigate, onClose]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (activeIdx >= 0 && suggestions[activeIdx]) {
        handleSelect(suggestions[activeIdx]);
      } else if (query.trim()) {
        navigate(`/events?q=${encodeURIComponent(query.trim())}`);
        setOpen(false);
        setQuery("");
        onClose?.();
      }
    },
    [activeIdx, suggestions, query, navigate, handleSelect, onClose]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIdx(-1);
    }
  };

  const isHero = variant === "hero";
  const ph = placeholder ?? (language === "ar" ? "ابحث عن فعاليات، أماكن، فنانين..." : "Search events, venues, artists...");

  const inputClasses = isHero
    ? `w-full bg-white/10 border border-white/20 rounded-2xl pl-12 pr-10 py-4 text-base text-white placeholder-white/40 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all backdrop-blur-sm`
    : `w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-8 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all`;

  return (
    <div ref={containerRef} className={`relative ${className}`} dir={isRTL ? "rtl" : "ltr"}>
      <form onSubmit={handleSubmit} role="search" aria-label={language === "ar" ? "البحث في الفعاليات" : "Search events"}>
        <div className="relative">
          {/* Search icon */}
          <Search
            className={`absolute top-1/2 -translate-y-1/2 text-white/50 pointer-events-none ${
              isRTL ? "right-3" : "left-3"
            } ${isHero ? "w-5 h-5" : "w-4 h-4"}`}
          />

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActiveIdx(-1);
            }}
            onFocus={() => query.length >= 1 && setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={ph}
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={open && suggestions.length > 0}
            aria-controls="search-suggestions"
            aria-activedescendant={activeIdx >= 0 ? `suggestion-${activeIdx}` : undefined}
            className={`${inputClasses} ${isRTL ? "pr-12 pl-8" : ""}`}
          />

          {/* Clear / loading */}
          <div className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? "left-3" : "right-3"}`}>
            {isFetching ? (
              <Loader2 className="w-4 h-4 text-white/40 animate-spin" />
            ) : query ? (
              <button
                type="button"
                onClick={() => { setQuery(""); setOpen(false); inputRef.current?.focus(); }}
                aria-label="Clear search"
                className="text-white/40 hover:text-white/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>
        </div>
      </form>

      {/* Dropdown */}
      {open && suggestions.length > 0 && (
        <div
          id="search-suggestions"
          role="listbox"
          aria-label="Search suggestions"
          className="absolute z-[200] top-full mt-2 w-full bg-[#14141C]/98 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
          style={{ minWidth: "320px" }}
        >
          {/* Group by type */}
          {(() => {
            const groups: Record<string, AutocompleteSuggestion[]> = {};
            for (const s of suggestions) {
              if (!groups[s.type]) groups[s.type] = [];
              groups[s.type].push(s);
            }
            const typeOrder = ["event", "venue", "city", "category", "artist", "date"];
            const typeLabels: Record<string, { en: string; ar: string }> = {
              event: { en: "Events", ar: "فعاليات" },
              venue: { en: "Venues", ar: "أماكن" },
              city: { en: "Cities", ar: "مدن" },
              category: { en: "Categories", ar: "فئات" },
              artist: { en: "Artists", ar: "فنانون" },
              date: { en: "Dates", ar: "تواريخ" },
            };
            let globalIdx = 0;
            return typeOrder
              .filter((type) => groups[type]?.length > 0)
              .map((type) => {
                const items = groups[type];
                const groupLabel = language === "ar" ? typeLabels[type]?.ar : typeLabels[type]?.en;
                return (
                  <div key={type}>
                    <div className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-white/30">
                      {groupLabel}
                    </div>
                    {items.map((s) => {
                      const idx = globalIdx++;
                      const Icon = TYPE_ICONS[s.type] ?? Search;
                      const iconColor = TYPE_COLORS[s.type] ?? "text-white/50";
                      const label = language === "ar" && s.labelAr ? s.labelAr : s.label;
                      const isActive = idx === activeIdx;
                      return (
                        <div
                          key={`${s.type}-${s.label}`}
                          id={`suggestion-${idx}`}
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIdx(idx)}
                          onClick={() => handleSelect(s)}
                          className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                            isActive ? "bg-white/8" : "hover:bg-white/5"
                          }`}
                        >
                          {/* Thumbnail or icon */}
                          {s.imageUrl ? (
                            <img
                              src={s.imageUrl}
                              alt=""
                              className="w-8 h-8 rounded-lg object-cover shrink-0"
                            />
                          ) : s.type === "category" ? (
                            /* Colour dot for category suggestions */
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: `${getCategoryColor(s.label)}1A` }}
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-full"
                                style={{ backgroundColor: getCategoryColor(s.label) }}
                              />
                            </div>
                          ) : (
                            <div className={`w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0`}>
                              <Icon className={`w-4 h-4 ${iconColor}`} />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-white truncate">{label}</div>
                            {s.meta && (
                              <div className="text-xs text-white/40 truncate">{s.meta}</div>
                            )}
                          </div>
                          {/* Type badge */}
                          <div className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/5 ${iconColor} shrink-0`}>
                            {groupLabel}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              });
          })()}

          {/* Footer hint */}
          <div className="px-4 py-2.5 border-t border-white/5 flex items-center justify-between">
            <span className="text-[10px] text-white/25">
              {language === "ar" ? "↵ للبحث · ↑↓ للتنقل · Esc للإغلاق" : "↵ to search · ↑↓ navigate · Esc close"}
            </span>
            <Flame className="w-3 h-3 text-orange-400/50" />
          </div>
        </div>
      )}

      {/* Empty state when query has no results */}
      {open && debouncedQuery.length >= 1 && suggestions.length === 0 && !isFetching && (
        <div className="absolute z-[200] top-full mt-2 w-full bg-[#14141C]/98 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl px-4 py-5 text-center">
          <Search className="w-8 h-8 text-white/20 mx-auto mb-2" />
          <p className="text-sm text-white/50">
            {language === "ar"
              ? `لا توجد نتائج لـ "${debouncedQuery}"`
              : `No results for "${debouncedQuery}"`}
          </p>
          <p className="text-xs text-white/30 mt-1">
            {language === "ar" ? "جرب كلمة مختلفة" : "Try a different keyword"}
          </p>
        </div>
      )}
    </div>
  );
}
