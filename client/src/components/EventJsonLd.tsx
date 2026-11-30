import { Helmet } from "react-helmet-async";
import type { Performer } from "@shared/schemas/event";

// ─── Category → Schema.org @type mapping ─────────────────────────────────────
const CATEGORY_TYPE_MAP: Record<string, string> = {
  Music: "MusicEvent",
  Nightlife: "MusicEvent",
  Festival: "Festival",
  Sports: "SportsEvent",
  Arts: "TheaterEvent",
  "Food & Drink": "FoodEvent",
  Comedy: "ComedyEvent",
  Cultural: "CulturalEvent",
  Corporate: "BusinessEvent",
  "Fintech & Innovation": "BusinessEvent",
  Conference: "BusinessEvent",
  Exhibition: "ExhibitionEvent",
  Family: "ChildrensEvent",
};

function getSchemaType(category?: string | null): string {
  if (!category) return "Event";
  return CATEGORY_TYPE_MAP[category] ?? "Event";
}

// ─── Timezone-aware ISO date helper (Oman is UTC+4) ──────────────────────────
function toOmanIso(d: Date | string | number): string {
  const date = new Date(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  const omanMs = date.getTime() + 4 * 60 * 60 * 1000;
  const oman = new Date(omanMs);
  return (
    `${oman.getUTCFullYear()}-${pad(oman.getUTCMonth() + 1)}-${pad(oman.getUTCDate())}` +
    `T${pad(oman.getUTCHours())}:${pad(oman.getUTCMinutes())}:${pad(oman.getUTCSeconds())}+04:00`
  );
}

interface EventJsonLdProps {
  event: {
    title: string;
    description?: string | null;
    date: Date | string | number;
    endDate?: Date | string | number | null;
    imageUrl?: string | null;
    venueName?: string | null;
    venueAddress?: string | null;
    venueCity?: string | null;
    venueLat?: number | null;
    venueLng?: number | null;
    status?: string | null;
    slug: string;
    category?: string | null;
    artistLineup?: Performer[] | null;
    organizerName?: string | null;
    priceFrom?: string | number | null;
    createdAt?: Date | string | number | null;
    /** Aggregate rating — only set when the same value is visible in the UI */
    avgRating?: string | number | null;
    reviewCount?: number | null;
  };
  tiers?: Array<{
    price: number | string;
    name: string;
    availableInventory?: number | null;
  }>;
}

const DEFAULT_OG_IMAGE = "https://omanevents.live/manus-storage/og-default-v2_8215a830.png";

export default function EventJsonLd({ event, tiers = [] }: EventJsonLdProps) {
  const pageUrl = `https://omanevents.live/events/${event.slug}`;
  const isSoldOut = event.status === "sold_out";
  const isCancelled = event.status === "cancelled";
  const isPostponed = event.status === "postponed";
  const ogImage = event.imageUrl ?? DEFAULT_OG_IMAGE;
  const schemaType = getSchemaType(event.category);

  // Build offers array — one per tier, or a single free offer if no tiers
  const offers =
    tiers.length > 0
      ? tiers.map((tier) => ({
          "@type": "Offer",
          name: tier.name,
          url: pageUrl,
          price: String(Number(tier.price).toFixed(3)),
          priceCurrency: "OMR",
          availability:
            isSoldOut || (tier.availableInventory !== null && tier.availableInventory !== undefined && tier.availableInventory <= 0)
              ? "https://schema.org/SoldOut"
              : "https://schema.org/InStock",
          validFrom: new Date(event.date).toISOString().slice(0, 10),
        }))
      : [
          {
            "@type": "Offer",
            url: pageUrl,
            price: event.priceFrom != null ? String(Number(event.priceFrom).toFixed(3)) : "0",
            priceCurrency: "OMR",
            availability: isSoldOut
              ? "https://schema.org/SoldOut"
              : "https://schema.org/InStock",
            validFrom: new Date(event.date).toISOString().slice(0, 10),
          },
        ];

  // ─── Performers ────────────────────────────────────────────────────────────
  const performers =
    event.artistLineup && event.artistLineup.length > 0
      ? event.artistLineup.map((entry) => ({
          "@type":
            schemaType === "MusicEvent" || schemaType === "Festival"
              ? "MusicGroup"
              : "Person",
          name: entry.name,
        }))
      : undefined;

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: event.title,
    startDate: toOmanIso(event.date),
    eventStatus: isCancelled
      ? "https://schema.org/EventCancelled"
      : isPostponed
      ? "https://schema.org/EventPostponed"
      : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.venueName ?? "Muscat, Oman",
      address: {
        "@type": "PostalAddress",
        streetAddress: event.venueAddress ?? "",
        addressLocality: event.venueCity ?? "Muscat",
        addressRegion: "Muscat",
        addressCountry: "OM",
      },
      ...(event.venueLat && event.venueLng
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: event.venueLat,
              longitude: event.venueLng,
            },
          }
        : {}),
    },
    offers,
    organizer: {
      "@type": "Organization",
      name: event.organizerName ?? "Oman Events",
      url: "https://omanevents.live",
    },
  };

  if (event.endDate) jsonLd.endDate = toOmanIso(event.endDate);
  if (event.description) jsonLd.description = event.description;
  if (event.imageUrl) jsonLd.image = [event.imageUrl];
  if (performers) jsonLd.performer = performers;

  // ─── AggregateRating ───────────────────────────────────────────────────────
  // Only emit when the same values are visible in the UI (Google policy).
  // avgRating must be a valid number > 0 and reviewCount must be >= 1.
  const ratingVal = event.avgRating != null ? Number(event.avgRating) : 0;
  const reviewCnt = event.reviewCount ?? 0;
  if (ratingVal > 0 && reviewCnt >= 1) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: ratingVal.toFixed(1),
      reviewCount: reviewCnt,
      bestRating: "5",
      worstRating: "1",
    };
  }

  // Breadcrumb list for richer SERP display
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://omanevents.live",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Events",
        item: "https://omanevents.live/events",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: event.title,
        item: pageUrl,
      },
    ],
  };

  return (
    <Helmet>
      <title>{event.title} — Oman Events</title>
      {event.description && (
        <meta name="description" content={event.description.slice(0, 160)} />
      )}
      <meta property="og:title" content={`${event.title} — Oman Events`} />
      {event.description && (
        <meta property="og:description" content={event.description.slice(0, 160)} />
      )}
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1456" />
      <meta property="og:image:height" content="816" />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:type" content="event" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={`${event.title} — Oman Events`} />
      <meta name="twitter:image" content={ogImage} />
      <link rel="canonical" href={pageUrl} />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <script type="application/ld+json">{JSON.stringify(breadcrumb)}</script>
    </Helmet>
  );
}
