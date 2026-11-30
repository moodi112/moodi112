import { ChevronRight } from "lucide-react";
import { Link } from "wouter";
import EventCard from "./EventCard";
import ScrollRail from "./ScrollRail";

interface Event {
  id: number;
  slug: string;
  title: string;
  titleAr?: string | null;
  date: Date | string;
  imageUrl?: string | null;
  venueName: string;
  venueNameAr?: string | null;
  city: string;
  category: string;
  priceFrom: string | number;
  ticketsSold?: number | null;
  totalCapacity?: number | null;
  isDeal?: boolean | null;
  isWeekendPick?: boolean | null;
}

interface RecommendationRowProps {
  title: string;
  subtitle?: string;
  icon?: React.FC<{ className?: string }>;
  iconColor?: string;
  tagVariant?: "default" | "gold" | "fire";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  events: any[];
  isLoading?: boolean;
  viewAllHref?: string;
  viewAllLabel?: string;
  /** Number of skeleton cards to show while loading */
  skeletonCount?: number;
  /** Grid columns: "3" | "4" — kept for API compatibility, ignored (all rows are now horizontal rails) */
  cols?: "3" | "4";
}

export default function RecommendationRow({
  title,
  subtitle,
  icon: Icon,
  iconColor = "text-primary",
  tagVariant = "default",
  events,
  isLoading = false,
  viewAllHref,
  viewAllLabel = "View All",
  skeletonCount = 4,
}: RecommendationRowProps) {
  const tagClass =
    tagVariant === "gold"
      ? "section-tag section-tag-gold"
      : tagVariant === "fire"
      ? "section-tag bg-orange-500/15 text-orange-300 border-orange-500/20"
      : "section-tag";

  if (!isLoading && events.length === 0) return null;

  return (
    <section className="py-16 overflow-hidden">
      <div className="container">
        {/* Header */}
        <div className="flex items-start justify-between mb-8 gap-4">
          <div>
            {Icon && (
              <div className={`${tagClass} mb-2 inline-flex`}>
                <Icon className={`w-3 h-3 ${iconColor}`} />
                {title}
              </div>
            )}
            <h2 className="text-2xl sm:text-3xl font-black text-white">{title}</h2>
            {subtitle && (
              <p className="text-white/50 text-sm mt-1">{subtitle}</p>
            )}
          </div>
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="flex items-center gap-1 text-primary text-sm font-semibold hover:underline shrink-0 mt-1"
            >
              {viewAllLabel} <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Horizontal scroll rail */}
      {isLoading ? (
        <div className="flex gap-5 px-4 sm:px-6 lg:px-8 overflow-hidden">
          {Array.from({ length: skeletonCount }).map((_, i) => (
            <div key={i} className="shrink-0 w-72 sm:w-80 skeleton h-64 rounded-2xl" />
          ))}
        </div>
      ) : (
        <ScrollRail className="gap-5 pb-3 px-4 sm:px-6 lg:px-8">
          {events.map((event) => (
            <div key={event.id} className="shrink-0 w-72 sm:w-80">
              <EventCard event={{ ...event, venueName: event.venueName ?? "" } as any} />
            </div>
          ))}
        </ScrollRail>
      )}
    </section>
  );
}
