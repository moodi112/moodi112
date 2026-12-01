import { Link } from "wouter";
import { useLanguage } from "../contexts/LanguageContext";

export const CATEGORIES = ["Music", "Nightlife", "Family", "Sports", "Arts", "Food & Drink", "Comedy", "Cultural"];
export const CATEGORY_AR: Record<string, string> = {
  Music: "موسيقى", Nightlife: "سهرات", Family: "عائلي", Sports: "رياضة", Arts: "فنون",
  "Food & Drink": "طعام ومشروبات", Comedy: "كوميديا", Cultural: "ثقافة", Festival: "مهرجانات",
  "Cultural Heritage": "تراث", Corporate: "أعمال", "Fintech & Innovation": "تقنية وابتكار",
};
export const CITIES = ["Muscat", "Salalah", "Sohar", "Nizwa", "Sur", "Duqm"];
export const CITY_AR: Record<string, string> = {
  Muscat: "مسقط", Salalah: "صلالة", Sohar: "صحار", Nizwa: "نزوى", Sur: "صور", Duqm: "الدقم",
};

export type EventLike = {
  id: number;
  slug: string;
  title: string;
  titleAr?: string | null;
  tagline?: string | null;
  taglineAr?: string | null;
  date: string | Date;
  imageUrl?: string | null;
  venueName?: string | null;
  venueNameAr?: string | null;
  city?: string | null;
  category?: string | null;
  priceFrom?: string | null;
};

/** Language-aware formatting for event fields. Dates are shown in Oman time. */
export function useEventText() {
  const { language } = useLanguage();
  const ar = language === "ar";
  const locale = ar ? "ar-OM" : "en-GB";
  return {
    category: (c?: string | null) => (c ? (ar ? CATEGORY_AR[c] ?? c : c) : ""),
    city: (c?: string | null) => (c ? (ar ? CITY_AR[c] ?? c : c) : ""),
    title: (e: EventLike) => (ar && e.titleAr) || e.title,
    tagline: (e: EventLike) => (ar && e.taglineAr) || e.tagline || "",
    venue: (e: EventLike) => (ar && e.venueNameAr) || e.venueName || (e.city ? (ar ? CITY_AR[e.city] ?? e.city : e.city) : ""),
    shortDate: (d: string | Date) =>
      new Date(d).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Muscat" }),
    longDate: (d: string | Date) =>
      new Date(d).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Muscat" }),
    time: (d: string | Date) =>
      new Date(d).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Muscat" }),
    price: (e: EventLike) => {
      const n = Number(e.priceFrom ?? 0);
      return n > 0 ? n.toFixed(n % 1 ? 3 : 0) : null;
    },
    from: ar ? "من" : "from",
    currency: ar ? "ر.ع" : "OMR",
  };
}

export function EventImage({ src, alt, className }: { src?: string | null; alt: string; className: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={`${className} object-cover`} />
  ) : (
    <div className={`${className} bg-secondary`} aria-hidden="true" />
  );
}

export function EventTile({ event }: { event: EventLike }) {
  const tx = useEventText();
  const price = tx.price(event);
  return (
    <Link href={`/events/${event.slug}`} className="group flex flex-col gap-3.5 text-foreground hover:text-foreground">
      <div className="relative aspect-[4/5] rounded-[18px] overflow-hidden border border-border">
        <EventImage src={event.imageUrl} alt="" className="absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute top-3.5 start-3.5 px-3 py-1.5 rounded-full bg-background/90 text-[13px] font-medium">
          {tx.shortDate(event.date)}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        {event.category && (
          <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-primary">{tx.category(event.category)}</span>
        )}
        <span className="font-display text-xl font-semibold leading-snug group-hover:text-primary transition-colors">
          {tx.title(event)}
        </span>
        <span className="text-[15px] text-muted-foreground">
          {tx.venue(event)}
          {price && ` · ${tx.from} ${price} ${tx.currency}`}
        </span>
      </div>
    </Link>
  );
}

export function EventTileSkeleton() {
  return (
    <div className="flex flex-col gap-3.5" aria-hidden="true">
      <div className="aspect-[4/5] rounded-[18px] skeleton" />
      <div className="h-4 w-1/3 skeleton" />
      <div className="h-5 w-3/4 skeleton" />
    </div>
  );
}
