import { Request, Response, Express } from "express";
import { getDb } from "./db";
import { events, venues } from "../drizzle/schema";
import { or, eq } from "drizzle-orm";

const BASE_URL = "https://omanevents.live";

/** Static pages with their SEO priority and update frequency */
const STATIC_PAGES = [
  { loc: "/",          changefreq: "daily",   priority: "1.0" },
  { loc: "/events",    changefreq: "daily",   priority: "0.9" },
  { loc: "/calendar",  changefreq: "daily",   priority: "0.8" },
  { loc: "/venues",    changefreq: "weekly",  priority: "0.7" },
  { loc: "/vip",       changefreq: "weekly",  priority: "0.7" },
  { loc: "/investors",   changefreq: "monthly", priority: "0.6" },
  { loc: "/organizers",  changefreq: "monthly", priority: "0.6" },
  { loc: "/media",       changefreq: "monthly", priority: "0.6" },
  { loc: "/sponsors",    changefreq: "monthly", priority: "0.6" },
  { loc: "/gcc-network", changefreq: "monthly", priority: "0.5" },
  { loc: "/about",       changefreq: "monthly", priority: "0.5" },
  { loc: "/policies",    changefreq: "yearly",  priority: "0.3" },
];

function toDateString(ts: Date | null | undefined, fallback: string): string {
  if (!ts) return fallback;
  try { return new Date(ts).toISOString().split("T")[0]; } catch { return fallback; }
}

function urlEntry(loc: string, lastmod: string, changefreq: string, priority: string): string {
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function registerSitemapRoute(app: Express) {
  app.get("/sitemap.xml", async (_req: Request, res: Response) => {
    try {
      const db = await getDb();
      const today = new Date().toISOString().split("T")[0];

      // ── Static pages ─────────────────────────────────────────────────────
      const staticEntries = STATIC_PAGES.map((p) =>
        urlEntry(`${BASE_URL}${p.loc}`, today, p.changefreq, p.priority)
      ).join("\n");

      // ── Dynamic event pages ───────────────────────────────────────────────
      let eventEntries = "";
      if (db) {
        const publishedEvents = await db
          .select({ slug: events.slug, updatedAt: events.updatedAt })
          .from(events)
          .where(
            or(
              eq(events.status, "upcoming"),
              eq(events.status, "live"),
              eq(events.status, "past")
            )
          );
        eventEntries = publishedEvents
          .map((e) =>
            urlEntry(
              `${BASE_URL}/events/${escapeXml(e.slug)}`,
              toDateString(e.updatedAt, today),
              "weekly",
              "0.9"
            )
          )
          .join("\n");
      }

      // ── Dynamic venue pages ───────────────────────────────────────────────
      let venueEntries = "";
      if (db) {
        const activeVenues = await db
          .select({ slug: venues.slug, createdAt: venues.createdAt })
          .from(venues)
          .where(eq(venues.isActive, true));
        venueEntries = activeVenues
          .map((v) =>
            urlEntry(
              `${BASE_URL}/venues/${escapeXml(v.slug)}`,
              toDateString(v.createdAt, today),
              "weekly",
              "0.7"
            )
          )
          .join("\n");
      }

      // ── Assemble XML ──────────────────────────────────────────────────────
      const sections = [staticEntries, eventEntries, venueEntries]
        .filter(Boolean)
        .join("\n");

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
          http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${sections}
</urlset>`;

      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.status(200).send(xml);
    } catch (err) {
      console.error("[sitemap] Error generating sitemap:", err);
      res.status(500).send("Error generating sitemap");
    }
  });
}
