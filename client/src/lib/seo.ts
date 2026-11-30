/**
 * Oman Events — SEO Utilities
 * Event schema markup, meta tags, Open Graph
 */

export interface EventSEOData {
  title: string;
  description: string;
  imageUrl?: string;
  date: Date | string;
  venueName?: string;
  venueAddress?: string;
  city?: string;
  priceFrom?: number;
  slug: string;
  organizerName?: string;
}

export function setPageMeta(params: {
  title: string;
  description: string;
  imageUrl?: string;
  url?: string;
  type?: string;
}) {
  if (typeof document === "undefined") return;

  document.title = params.title;

  const setMeta = (name: string, content: string, isProperty = false) => {
    const attr = isProperty ? "property" : "name";
    let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.content = content;
  };

  setMeta("description", params.description);
  setMeta("og:title", params.title, true);
  setMeta("og:description", params.description, true);
  setMeta("og:type", params.type ?? "website", true);
  if (params.url) setMeta("og:url", params.url, true);
  if (params.imageUrl) {
    setMeta("og:image", params.imageUrl, true);
    setMeta("twitter:image", params.imageUrl);
  }
  setMeta("twitter:card", "summary_large_image");
  setMeta("twitter:title", params.title);
  setMeta("twitter:description", params.description);
}

export function injectEventSchema(event: EventSEOData) {
  if (typeof document === "undefined") return;

  // Remove existing event schema
  const existing = document.getElementById("event-schema");
  if (existing) existing.remove();

  const schema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: new Date(event.date).toISOString(),
    image: event.imageUrl ? [event.imageUrl] : undefined,
    url: `https://omanevents.live/events/${event.slug}`,
    organizer: event.organizerName
      ? { "@type": "Organization", name: event.organizerName }
      : undefined,
    location: {
      "@type": "Place",
      name: event.venueName ?? event.city ?? "Muscat, Oman",
      address: {
        "@type": "PostalAddress",
        streetAddress: event.venueAddress,
        addressLocality: event.city ?? "Muscat",
        addressCountry: "OM",
      },
    },
    offers: event.priceFrom !== undefined
      ? {
          "@type": "Offer",
          price: event.priceFrom.toFixed(3),
          priceCurrency: "OMR",
          availability: "https://schema.org/InStock",
          url: `https://omanevents.live/events/${event.slug}`,
        }
      : undefined,
  };

  const script = document.createElement("script");
  script.id = "event-schema";
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(schema, null, 2);
  document.head.appendChild(script);
}

export function generateSitemap(events: Array<{ slug: string; updatedAt?: Date }>) {
  const baseUrl = "https://omanevents.live";
  const staticPages: Array<{ url: string; priority: string; changefreq: string; lastmod?: string }> = [
    { url: "/", priority: "1.0", changefreq: "daily" },
    { url: "/events", priority: "0.9", changefreq: "daily" },
    { url: "/venues", priority: "0.7", changefreq: "weekly" },
    { url: "/about", priority: "0.5", changefreq: "monthly" },
  ];

  const eventPages = events.map((e) => ({
    url: `/events/${e.slug}`,
    priority: "0.8",
    changefreq: "daily",
    lastmod: e.updatedAt ? new Date(e.updatedAt).toISOString().split("T")[0] : undefined,
  }));

  const allPages = [...staticPages, ...eventPages];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages.map((p) => `  <url>
    <loc>${baseUrl}${p.url}</loc>
    ${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ""}
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join("\n")}
</urlset>`;
}
