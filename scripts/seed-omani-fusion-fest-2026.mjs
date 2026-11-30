/**
 * Seed script — Omani Fusion Fest 2026
 * Source: JSON-LD brief provided by user
 *
 * Timezone: GST = UTC+4 → subtract 4h for UTC storage
 *   Start: 2026-07-15 18:00 GST → 2026-07-15T14:00:00.000Z
 *   End:   2026-07-17 23:00 GST → 2026-07-17T19:00:00.000Z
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
  slug: "sifah-beach-amphitheater",
  name: "Sifah Beach Amphitheater",
  name_ar: "مسرح شاطئ الصيفة",
  city: "Muscat",
  address: "Sifah Beach Road, Muscat Governorate, Oman",
  address_ar: "طريق شاطئ الصيفة، محافظة مسقط، عُمان",
  lat: 23.4700,
  lng: 58.6900,
  capacity: 5000,
  image_url: null,
  is_active: 1,
};

// ─── EVENT ───────────────────────────────────────────────────────────────────

const event = {
  slug: "omani-fusion-fest-2026",
  title: "Omani Fusion Fest 2026",
  title_ar: "مهرجان الفيوجن العُماني 2026",
  tagline: "Where Omani Heritage Meets the World",
  tagline_ar: "حيث يلتقي التراث العُماني بالعالم",
  description: "A premium three-day cultural fusion festival blending Omani heritage with international music, food, and arts at Sifah Beach Amphitheater. Featuring acclaimed Arab artist Abdulmajeed Abdullah alongside the International Fusion Collective, this landmark event is part of Oman Vision 2040's creative economy initiatives. Expect world-class performances, curated culinary experiences, and immersive art installations against the stunning backdrop of the Omani coast.",
  description_ar: "مهرجان ثقافي فاخر لمدة ثلاثة أيام يجمع بين التراث العُماني والموسيقى والطعام والفنون العالمية على شاطئ الصيفة. يضم الفنان العربي الشهير عبدالمجيد عبدالله إلى جانب فرقة الفيوجن الدولية، وهو حدث بارز ضمن مبادرات الاقتصاد الإبداعي لرؤية عُمان 2040.",

  category: "Festival",
  categories: JSON.stringify(["Festival", "Cultural", "Food & Drink"]),
  city: "Muscat",

  // GST → UTC: 2026-07-15 18:00 GST = 2026-07-15T14:00:00.000Z
  date: new Date("2026-07-15T14:00:00.000Z"),
  // GST → UTC: 2026-07-17 23:00 GST = 2026-07-17T19:00:00.000Z
  end_date: new Date("2026-07-17T19:00:00.000Z"),
  doors_open: "6:00 PM",

  image_url: null,   // No poster image provided in brief — set to null
  video_url: null,

  artist_lineup: JSON.stringify([
    "Abdulmajeed Abdullah",
    "International Fusion Collective",
  ]),

  schedule: JSON.stringify([
    { time: "6:00 PM", title: "Gates Open", description: "Welcome guests, food stalls and art installations open" },
    { time: "7:30 PM", title: "Opening Ceremony", description: "Traditional Omani cultural performances and welcome address" },
    { time: "8:30 PM", title: "International Fusion Collective", description: "World music fusion set blending Omani, Arabic, and international sounds" },
    { time: "10:00 PM", title: "Abdulmajeed Abdullah", description: "Headline performance by acclaimed Arab artist Abdulmajeed Abdullah" },
    { time: "11:30 PM", title: "Closing Night Finale", description: "Grand finale with fireworks and ensemble performance (Day 3 only)" },
  ]),

  what_to_expect: JSON.stringify([
    "Three days of world-class live music and cultural performances",
    "Curated Omani and international culinary experiences",
    "Immersive art installations celebrating Oman Vision 2040",
    "Stunning beachfront amphitheater setting at Sifah",
    "Family-friendly daytime programming and evening headline acts",
  ]),

  faqs: JSON.stringify([
    { question: "Is this a multi-day event?", answer: "Yes — Omani Fusion Fest runs for three days from 15–17 July 2026. Your ticket grants access to all three days." },
    { question: "Is parking available at Sifah Beach Amphitheater?", answer: "Yes, ample free parking is available on site. Shuttle services will also run from central Muscat." },
    { question: "What is the dress code?", answer: "Smart casual. Guests are encouraged to wear traditional Omani attire on the opening night as a celebration of heritage." },
    { question: "Is the event suitable for families?", answer: "Yes, the festival is family-friendly. Children under 12 enter free when accompanied by a ticket-holding adult." },
    { question: "What happens if the event is cancelled?", answer: "In the unlikely event of cancellation, full refunds will be issued within 7 business days to the original payment method." },
    { question: "Are food and beverages included in the ticket price?", answer: "The ticket covers entry only. A wide range of food and beverage vendors will be available on site at additional cost." },
  ]),

  dress_code: "Smart casual — traditional Omani attire encouraged on opening night",
  dress_code_ar: "كاجوال أنيق — الزي العُماني التقليدي مُشجَّع في ليلة الافتتاح",
  age_policy: "All ages welcome. Children under 12 enter free with a ticket-holding adult.",
  age_policy_ar: "جميع الأعمار مرحب بهم. الأطفال دون 12 سنة يدخلون مجاناً مع بالغ يحمل تذكرة.",

  refund_policy: "Tickets are non-refundable. In case of event cancellation by the organizer, a full refund will be issued within 7 business days.",
  refund_policy_ar: "التذاكر غير قابلة للاسترداد. في حالة إلغاء الفعالية من قِبل المنظم، سيتم رد المبلغ كاملاً خلال 7 أيام عمل.",

  organizer_name: "Oman Events",
  organizer_contact: "+968 9000 0000",
  organizer_verified: 1,

  price_from: 25.000,
  currency: "OMR",
  total_capacity: 5000,

  is_featured: 0,
  is_weekend_pick: 0,
  status: "upcoming",
  language: "both",

  tags: JSON.stringify(["festival", "cultural", "heritage", "vision-2040", "muscat", "sifah", "music", "arts", "food"]),
};

// ─── TICKET TIERS ─────────────────────────────────────────────────────────────

const tiers = [
  {
    name: "General Admission",
    name_ar: "دخول عام",
    description: "3-day festival pass — access to all stages, art installations, and food village",
    description_ar: "تصريح مهرجان 3 أيام — دخول لجميع المسارح والمنشآت الفنية وقرية الطعام",
    price: 25.000,
    currency: "OMR",
    total_inventory: 4000,
    max_per_order: 10,
    min_per_order: 1,
    is_active: 1,
    sort_order: 0,
  },
  {
    name: "VIP Experience",
    name_ar: "تجربة VIP",
    description: "Premium 3-day pass with dedicated VIP lounge, priority entry, and complimentary welcome drink",
    description_ar: "تصريح VIP مميز لمدة 3 أيام مع صالة VIP خاصة ودخول أولوية ومشروب ترحيبي مجاني",
    price: 75.000,
    currency: "OMR",
    total_inventory: 500,
    max_per_order: 6,
    min_per_order: 1,
    is_active: 1,
    sort_order: 1,
  },
  {
    name: "Platinum Table",
    name_ar: "طاولة بلاتينية",
    description: "Reserved front-section table for up to 6 guests with bottle service and dedicated host",
    description_ar: "طاولة محجوزة في المقدمة لـ 6 ضيوف مع خدمة زجاجة ومضيف خاص",
    price: 350.000,
    currency: "OMR",
    total_inventory: 50,
    max_per_order: 1,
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
      console.log(`✅  Inserted tier "${tier.name}" — ${tier.price === 0 ? "Free" : tier.price.toFixed(3) + " OMR"}`);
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
