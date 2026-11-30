import { Calendar, CalendarPlus, Leaf, MapPin, Zap } from "lucide-react";
import { Link } from "wouter";
import { getCategoryColor } from "../../../shared/categories";
import { useLanguage } from "../contexts/LanguageContext";

interface Event {
  id: number;
  slug: string;
  title: string;
  titleAr?: string | null;
  date: Date | string;
  venueName?: string | null;
  venueNameAr?: string | null;
  city?: string;
  category?: string;
  categories?: string[] | null;
  imageUrl?: string | null;
  priceFrom?: string | number | null;
  currency?: string | null;
  ticketsSold?: number | null;
  totalCapacity?: number | null;
  status?: string | null;
  isDeal?: boolean | null;
  dealLabel?: string | null;
  isSustainable?: boolean | null;
}

interface EventCardProps {
  event: Event;
  size?: "sm" | "md" | "lg";
}

function getTimeBadge(date: Date | string): "tonight" | "tomorrow" | "this_weekend" | null {
  const now = new Date();
  const d = new Date(date);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);
  const tomorrowEnd = new Date(todayStart.getTime() + 2 * 86400000);
  // Weekend = upcoming Friday–Sunday
  const dayOfWeek = now.getDay(); // 0=Sun,1=Mon,...,5=Fri,6=Sat
  const daysToFri = dayOfWeek <= 5 ? (5 - dayOfWeek) : 6;
  const fridayStart = new Date(todayStart.getTime() + daysToFri * 86400000);
  const sundayEnd = new Date(fridayStart.getTime() + 3 * 86400000);

  if (d >= todayStart && d < todayEnd) return "tonight";
  if (d >= todayEnd && d < tomorrowEnd) return "tomorrow";
  if (d >= fridayStart && d < sundayEnd) return "this_weekend";
  return null;
}

function getUrgencyStatus(event: Event): "selling_fast" | "limited" | "sold_out" | null {
  if (event.status === "sold_out") return "sold_out";
  if (!event.totalCapacity || !event.ticketsSold) return null;
  const remaining = event.totalCapacity - event.ticketsSold;
  const pct = (event.ticketsSold / event.totalCapacity) * 100;
  if (remaining <= 0) return "sold_out";
  if (pct >= 80) return "selling_fast";
  if (remaining <= 20) return "limited";
  return null;
}

function formatDate(date: Date | string, lang: string): string {
  const d = new Date(date);
  return d.toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(date: Date | string, lang: string): string {
  const d = new Date(date);
  return d.toLocaleTimeString(lang === "ar" ? "ar-OM" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PLACEHOLDER_IMAGES = [
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&q=75&fm=webp&auto=format",
  "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=600&q=75&fm=webp&auto=format",
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&q=75&fm=webp&auto=format",
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=75&fm=webp&auto=format",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=75&fm=webp&auto=format",
];

function buildIcsDataUrl(event: Event): string {
  const start = new Date(event.date);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//OmanEvents//EN",
    "BEGIN:VEVENT",
    `UID:${event.slug}@omanevents.live`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${event.title}`,
    `LOCATION:${event.venueName ?? ""}`,
    `URL:https://omanevents.live/events/${event.slug}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  return URL.createObjectURL(blob);
}

export default function EventCard({ event, size = "md" }: EventCardProps) {
  const { t, language } = useLanguage();
  const urgency = getUrgencyStatus(event);
  const title = language === "ar" && event.titleAr ? event.titleAr : event.title;
  const venue = language === "ar" && event.venueNameAr ? event.venueNameAr : event.venueName;
  const imgSrc = event.imageUrl || PLACEHOLDER_IMAGES[event.id % PLACEHOLDER_IMAGES.length];
  const price = Number(event.priceFrom ?? 0);
  // Use categories array if available, fall back to single category
  const displayCategories = (event.categories && event.categories.length > 0)
    ? event.categories
    : (event.category ? [event.category] : []);

  return (
    <Link href={`/events/${event.slug}`} className="block">
      <div className="event-card group h-full flex flex-col">
        {/* Image */}
        <div className={`relative overflow-hidden ${size === "lg" ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
          <img
            src={imgSrc}
            alt={title}
            className="event-card-img w-full h-full object-cover"
            loading="lazy"
          />
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Time-sensitive badge (Tonight / Tomorrow / This Weekend) */}
          {(() => {
            const badge = getTimeBadge(event.date);
            if (!badge) return null;
            const badgeConfig = {
              tonight: { label: language === "ar" ? "الليلة" : "Tonight", cls: "bg-indigo-500/90 text-white border-indigo-400/50" },
              tomorrow: { label: language === "ar" ? "غداً" : "Tomorrow", cls: "bg-amber-500/90 text-white border-amber-400/50" },
              this_weekend: { label: language === "ar" ? "هذا الأسبوع" : "This Weekend", cls: "bg-teal-600/90 text-white border-teal-400/50" },
            }[badge];
            return (
              <div className="absolute bottom-3 right-3">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border backdrop-blur-sm ${badgeConfig.cls}`}>
                  {badgeConfig.label}
                </span>
              </div>
            );
          })()}

          {/* Top badges */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
            {displayCategories.slice(0, 2).map((cat) => {
              const hex = getCategoryColor(cat);
              return (
                <span
                  key={cat}
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    color: hex,
                    backgroundColor: `${hex}1A`,
                    border: `1px solid ${hex}33`,
                  }}
                >
                  {cat}
                </span>
              );
            })}
            {event.isDeal && event.dealLabel && (
              <span className="chip-limited">{event.dealLabel}</span>
            )}
            {event.isSustainable && (
              <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full text-green-300 bg-green-500/20 border border-green-500/30">
                <Leaf className="w-2.5 h-2.5" />
                Eco
              </span>
            )}
          </div>

          {/* Urgency chip */}
          {urgency && urgency !== "sold_out" && (
            <div className="absolute top-3 right-3">
              {urgency === "selling_fast" ? (
                <span className="chip-selling-fast flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5" />
                  {t.event_selling_fast}
                </span>
              ) : (
                <span className="chip-limited">{t.event_limited}</span>
              )}
            </div>
          )}

          {urgency === "sold_out" && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white font-bold text-lg uppercase tracking-widest opacity-90">
                {t.event_sold_out}
              </span>
            </div>
          )}

          {/* Add to Calendar hover button — must be a <button> not <a> because
              this element is rendered inside the outer <Link> (<a>), and nested
              anchors are invalid HTML and cause React hydration errors. */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const url = buildIcsDataUrl(event);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = `${event.slug}.ics`;
              anchor.click();
            }}
            aria-label={language === "ar" ? "أضف للتقويم" : "Add to Calendar"}
            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-black/60 backdrop-blur-sm border border-white/20 rounded-lg p-1.5 text-white hover:bg-primary/80 hover:border-primary/50 hover:scale-110 z-10"
            title={language === "ar" ? "أضف للتقويم" : "Add to Calendar"}
          >
            <CalendarPlus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1 gap-2">
          <h3 className={`font-bold text-white leading-tight line-clamp-2 ${size === "lg" ? "text-xl" : "text-base"}`}>
            {title}
          </h3>

          <div className="flex items-center gap-1.5 text-white/50 text-xs">
            <Calendar className="w-3.5 h-3.5 shrink-0 text-primary" />
            <span>{formatDate(event.date, language)}</span>
            <span className="text-white/30">·</span>
            <span>{formatTime(event.date, language)}</span>
          </div>

          {venue && (
            <div className="flex items-center gap-1.5 text-white/50 text-xs">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />
              <span className="line-clamp-1">{venue}{event.city ? `, ${event.city}` : ""}</span>
            </div>
          )}

          {/* Price + CTA */}
          <div className="mt-auto pt-3 border-t border-white/5 flex items-center justify-between">
            <div>
              {price === 0 ? (
                <span className="text-green-400 font-bold text-sm">{t.common_free}</span>
              ) : (
                <span className="text-white font-bold text-sm">
                  {t.common_from}{" "}
                  <span className="text-primary">{price.toFixed(3)}</span>{" "}
                  <span className="text-white/70 text-xs">{t.common_omr}</span>
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-primary group-hover:underline">
              {t.common_view_details} →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
