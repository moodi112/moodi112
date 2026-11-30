/**
 * Seed script — Secret Circle @ Aloft Muscat WXYZ
 * Friday 5 June 2026, 10 PM GST → UTC: 2026-06-05T18:00:00.000Z
 */

import { createConnection } from "mysql2/promise";
import * as dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, "../.env") });

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("❌  DATABASE_URL not set — restart the dev server to inject the env");
  process.exit(1);
}

// ─── VENUE ───────────────────────────────────────────────────────────────────

const venue = {
  slug: "aloft-muscat-wxyz",
  name: "Aloft Muscat — WXYZ Bar",
  name_ar: "ألوفت مسقط — بار WXYZ",
  city: "Muscat",
  address: "Aloft Muscat, Al Khuwair, Muscat, Oman",
  address_ar: "ألوفت مسقط، الخوير، مسقط، عُمان",
  lat: 23.5934,
  lng: 58.3888,
  capacity: 300,
  image_url: null,
  is_active: 1,
};

// ─── EVENT ────────────────────────────────────────────────────────────────────

const event = {
  slug: "secret-circle-aloft-june-2026",
  title: "Secret Circle",
  title_ar: "الدائرة السرية",
  tagline: "You've been summoned to the Secret Circle ⭕",
  tagline_ar: "لقد تمت دعوتك إلى الدائرة السرية",
  description:
    "An exclusive, members-only nightlife experience at Aloft Muscat's iconic WXYZ Bar. Join the Secret Circle for a night of Hip-Hop, R&B, Afro, and Amapiano with Muscat's finest DJs — Bass, Marhoobi, Dhiab, and Krazy. Spots are strictly limited. Happy hours from 8 PM to 10 PM with 30% off. Circle Booth with friends available for reservations.",
  description_ar:
    "تجربة ليلية حصرية لأعضاء الدائرة فقط في بار WXYZ الشهير بفندق ألوفت مسقط. انضم إلى الدائرة السرية لليلة من موسيقى الهيب هوب والـ R&B والأفرو والأماپيانو مع أفضل الدي جي في مسقط.",

  category: "Nightlife",
  categories: JSON.stringify(["Nightlife", "Music"]),
  city: "Muscat",

  // 10 PM GST (UTC+4) → 18:00 UTC
  date: new Date("2026-06-05T18:00:00.000Z"),
  end_date: new Date("2026-06-06T02:00:00.000Z"), // ~2 AM GST next day
  doors_open: "10:00 PM",

  image_url: "/manus-storage/secret-circle-flyer_c29be0f7.jpg",
  video_url: null,

  artist_lineup: JSON.stringify([
    { name: "Bass", role: "DJ" },
    { name: "Marhoobi", role: "DJ" },
    { name: "Dhiab", role: "DJ" },
    { name: "Krazy", role: "DJ" },
  ]),

  schedule: JSON.stringify([
    { time: "8:00 PM", title: "Happy Hours", description: "30% off drinks until 10 PM" },
    { time: "10:00 PM", title: "Doors Open", description: "Secret Circle begins — invited members only" },
    { time: "10:30 PM", title: "DJ Bass", description: "Hip-Hop & R&B set" },
    { time: "11:30 PM", title: "DJ Marhoobi", description: "Afro & Amapiano set" },
    { time: "12:30 AM", title: "DJ Dhiab", description: "R&B & Afro vibes" },
    { time: "1:15 AM", title: "DJ Krazy", description: "Closing set" },
  ]),

  what_to_expect: JSON.stringify([
    "Exclusive members-only atmosphere",
    "Hip-Hop, R&B, Afro & Amapiano music",
    "Circle Booth with friends available",
    "Happy hours 8–10 PM with 30% off drinks",
    "Limited spots — register before Thursday 11:59 PM",
  ]),

  faqs: JSON.stringify([
    { question: "Who can attend?", answer: "Invited members only. Register before Thursday 11:59 PM to secure your spot." },
    { question: "What is the dress code?", answer: "Smart casual / nightlife attire." },
    { question: "Are there happy hours?", answer: "Yes — 30% off drinks from 8 PM to 10 PM." },
    { question: "Can I reserve a booth?", answer: "Yes, Circle Booth with friends is available. Call +968 76621112 for reservations." },
    { question: "Is parking available?", answer: "Yes, Aloft Muscat has on-site parking." },
  ]),

  dress_code: "Smart casual / nightlife attire",
  dress_code_ar: "ملابس أنيقة / ليلية",
  age_policy: "18+ with valid ID",
  age_policy_ar: "18 عامًا فأكثر مع هوية سارية",

  refund_policy:
    "Tickets are non-refundable. In case of event cancellation by the organizer, a full refund will be issued within 7 business days.",
  refund_policy_ar: null,

  organizer_name: "Vibez",
  organizer_contact: "+968 76621112",
  organizer_verified: 1,

  price_from: 0.000, // Ladies free; lowest price is 0
  currency: "OMR",
  total_capacity: 300,

  is_featured: 1,
  is_weekend_pick: 1,
  status: "upcoming",
  language: "both",

  tags: JSON.stringify(["nightlife", "hiphop", "rnb", "afro", "amapiano", "muscat", "aloft", "exclusive"]),
};

// ─── TICKET TIERS ─────────────────────────────────────────────────────────────

const tiers = [
  {
    name: "Ladies",
    name_ar: "سيدات",
    description: "Free entry for ladies",
    description_ar: "دخول مجاني للسيدات",
    price: 0.000,
    currency: "OMR",
    total_inventory: 80,
    max_per_order: 4,
    min_per_order: 1,
    is_active: 1,
    sort_order: 0,
  },
  {
    name: "Couples",
    name_ar: "أزواج",
    description: "Entry for couples (2 persons)",
    description_ar: "دخول للأزواج (شخصان)",
    price: 5.000,
    currency: "OMR",
    total_inventory: 60,
    max_per_order: 2,
    min_per_order: 1,
    is_active: 1,
    sort_order: 1,
  },
  {
    name: "Gents",
    name_ar: "رجال",
    description: "Entry for gents",
    description_ar: "دخول للرجال",
    price: 10.000,
    currency: "OMR",
    total_inventory: 100,
    max_per_order: 4,
    min_per_order: 1,
    is_active: 1,
    sort_order: 2,
  },
];

// ─── DO NOT EDIT BELOW ────────────────────────────────────────────────────────

async function slugExists(conn, table, slug) {
  const [rows] = await conn.execute(`SELECT id FROM ${table} WHERE slug = ?`, [slug]);
  return rows.length > 0 ? rows[0].id : null;
}

async function main() {
  const conn = await createConnection(DATABASE_URL);
  try {
    // 1. Venue
    let venueId = event.venue_id ?? null;
    if (!venueId) {
      const existingVenueId = await slugExists(conn, "venues", venue.slug);
      if (existingVenueId) {
        venueId = existingVenueId;
        console.log(`ℹ️  Venue "${venue.name}" already exists — ID: ${venueId}`);
      } else {
        const [vr] = await conn.execute(
          `INSERT INTO venues (slug, name, name_ar, city, address, address_ar, lat, lng, capacity, image_url, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [venue.slug, venue.name, venue.name_ar, venue.city, venue.address, venue.address_ar,
           venue.lat, venue.lng, venue.capacity, venue.image_url, venue.is_active]
        );
        venueId = vr.insertId;
        console.log(`✅  Inserted venue "${venue.name}" — ID: ${venueId}`);
      }
    }

    // 2. Event
    const existingEventId = await slugExists(conn, "events", event.slug);
    if (existingEventId) {
      console.log(`⚠️  Event slug "${event.slug}" already exists — ID: ${existingEventId}. Skipping event insert.`);
      return;
    }

    const [er] = await conn.execute(
      `INSERT INTO events
        (slug, title, title_ar, tagline, tagline_ar, description, description_ar,
         category, categories, city, venue_id, venue_name, venue_address, venue_lat, venue_lng,
         date, end_date, doors_open, image_url, video_url,
         artist_lineup, schedule, what_to_expect, faqs,
         dress_code, dress_code_ar, age_policy, age_policy_ar,
         refund_policy, refund_policy_ar,
         organizer_name, organizer_contact, organizer_verified,
         price_from, currency, total_capacity,
         is_featured, is_weekend_pick, status, language, tags)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        event.slug, event.title, event.title_ar ?? null, event.tagline ?? null, event.tagline_ar ?? null,
        event.description ?? null, event.description_ar ?? null,
        event.category, event.categories ?? null, event.city, venueId,
        venue.name, venue.address, venue.lat ?? null, venue.lng ?? null,
        event.date, event.end_date ?? null, event.doors_open ?? null,
        event.image_url ?? null, event.video_url ?? null,
        event.artist_lineup ?? null, event.schedule ?? null,
        event.what_to_expect ?? null, event.faqs ?? null,
        event.dress_code ?? null, event.dress_code_ar ?? null,
        event.age_policy ?? null, event.age_policy_ar ?? null,
        event.refund_policy ?? null, event.refund_policy_ar ?? null,
        event.organizer_name ?? null, event.organizer_contact ?? null,
        event.organizer_verified ?? 0,
        event.price_from ?? 0, event.currency ?? "OMR", event.total_capacity ?? null,
        event.is_featured ? 1 : 0, event.is_weekend_pick ? 1 : 0,
        event.status ?? "upcoming", event.language ?? "both",
        event.tags ?? null,
      ]
    );
    const eventId = er.insertId;
    console.log(`✅  Inserted event "${event.title}" — ID: ${eventId}`);

    // 3. Ticket tiers
    for (const [i, tier] of tiers.entries()) {
      await conn.execute(
        `INSERT INTO ticket_tiers
          (event_id, name, name_ar, description, description_ar,
           price, currency, total_inventory, max_per_order, min_per_order,
           is_active, sort_order)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          eventId, tier.name, tier.name_ar ?? null,
          tier.description ?? null, tier.description_ar ?? null,
          tier.price, tier.currency ?? "OMR",
          tier.total_inventory, tier.max_per_order ?? 10, tier.min_per_order ?? 1,
          tier.is_active ?? 1, tier.sort_order ?? i,
        ]
      );
      console.log(`✅  Inserted tier "${tier.name}" — ${tier.price === 0 ? "Free" : tier.price + " OMR"}`);
    }

    console.log(`\n🎉  Done! Visit /events/${event.slug} to verify.`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("❌  Seed failed:", err.message);
  process.exit(1);
});
