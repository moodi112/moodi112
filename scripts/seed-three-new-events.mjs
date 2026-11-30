/**
 * scripts/seed-three-new-events.mjs
 *
 * Adds three events from the Prisma seed brief, translated into the existing
 * raw-mysql2 seed format (matching seed-secret-circle.mjs):
 *   1. Bob Marley Birthday Celebration 2026  (Music / Festival / Cultural)
 *   2. FINNOVEX Oman 2026                    (Fintech & Innovation / Corporate)
 *   3. Sifah Beach Festival 2026             (Festival / Family / Music)
 *
 * artist_lineup is stored as JSON matching PerformerSchema: { name, role }.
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

// ─── Helper ───────────────────────────────────────────────────────────────────

async function slugExists(conn, table, slug) {
  const [rows] = await conn.execute(`SELECT id FROM \`${table}\` WHERE slug = ?`, [slug]);
  return rows.length > 0 ? rows[0].id : null;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const venuesData = [
  {
    slug: "qurum-natural-park",
    name: "Qurum Natural Park",
    name_ar: "حديقة القرم الطبيعية",
    city: "Muscat",
    address: "Qurum Street, Muscat",
    address_ar: "شارع القرم، مسقط",
    lat: 23.6155,
    lng: 58.4823,
    capacity: 15000,
    image_url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
    is_active: 1,
  },
  {
    slug: "sifah-beach",
    name: "Sifah Beach",
    name_ar: "شاطئ السيفة",
    city: "Muscat",
    address: "Sifah Beach Road, Muscat",
    address_ar: "طريق شاطئ السيفة، مسقط",
    lat: 23.4021,
    lng: 58.8123,
    capacity: 10000,
    image_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    is_active: 1,
  },
  {
    slug: "oman-convention-exhibition-centre",
    name: "Oman Convention & Exhibition Centre",
    name_ar: "مركز عُمان للمؤتمرات والمعارض",
    city: "Muscat",
    address: "Al Khuwair, Muscat",
    address_ar: "الخوير، مسقط",
    lat: 23.5880,
    lng: 58.4060,
    capacity: 3000,
    image_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80",
    is_active: 1,
  },
];

const eventsData = [
  // ── 1. Bob Marley Birthday Celebration 2026 ──────────────────────────────
  {
    venueSlug: "qurum-natural-park",
    slug: "bob-marley-birthday-2026",
    title: "Bob Marley Birthday Celebration 2026",
    title_ar: "احتفال عيد ميلاد بوب مارلي 2026",
    tagline: "Annual reggae celebration — live music, culture, and family entertainment.",
    tagline_ar: "احتفال ريغي سنوي — موسيقى حية وثقافة وترفيه عائلي.",
    description:
      "Annual reggae celebration featuring live performances, cultural activities, and family entertainment at Qurum Natural Park. Celebrate the legend's birthday with the sounds of Jamaica echoing across Muscat's most iconic green space.",
    description_ar:
      "احتفال ريغي سنوي يضم عروضاً حية وأنشطة ثقافية وترفيهاً عائلياً في حديقة القرم الطبيعية. احتفل بعيد ميلاد الأسطورة مع أصوات جامايكا تتردد عبر أكثر المساحات الخضراء شهرة في مسقط.",
    category: "Festival",
    categories: JSON.stringify(["Festival", "Music", "Cultural"]),
    city: "Muscat",
    date: new Date("2026-04-11T14:00:00.000Z"), // 18:00 GST (UTC+4)
    end_date: new Date("2026-04-11T19:00:00.000Z"), // 23:00 GST
    doors_open: "5:30 PM",
    image_url: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=80",
    video_url: null,
    artist_lineup: JSON.stringify([
      { name: "The Wailers Tribute Band", role: "Headliner" },
      { name: "Oman Reggae Collective", role: "Support Act" },
      { name: "DJ Ras Kwame", role: "Special Guest" },
    ]),
    schedule: JSON.stringify([
      { time: "5:30 PM", act: "Gates Open", actAr: "فتح الأبواب" },
      { time: "6:30 PM", act: "Oman Reggae Collective", actAr: "مجموعة ريغي عُمان" },
      { time: "8:00 PM", act: "DJ Ras Kwame", actAr: "دي جي راس كوامي" },
      { time: "9:30 PM", act: "The Wailers Tribute Band (Headline)", actAr: "فرقة ذا ويلرز (النجم الرئيسي)" },
    ]),
    faqs: JSON.stringify([
      { q: "Is this event family-friendly?", a: "Yes, all ages are welcome.", qAr: "هل هذه الفعالية مناسبة للعائلة؟", aAr: "نعم، جميع الأعمار مرحب بهم." },
      { q: "Is there parking?", a: "Yes, free parking is available nearby.", qAr: "هل يوجد موقف سيارات؟", aAr: "نعم، يتوفر موقف مجاني في المنطقة المجاورة." },
    ]),
    dress_code: "Casual — comfortable shoes recommended",
    dress_code_ar: "كاجوال — يُنصح بالأحذية المريحة",
    age_policy: "All ages welcome",
    age_policy_ar: "جميع الأعمار مرحب بهم",
    refund_policy: "No refunds within 48 hours of the event.",
    refund_policy_ar: "لا استرداد خلال 48 ساعة من الحدث.",
    organizer_name: "Oman Cultural Events",
    organizer_contact: "+968 9100 0011",
    organizer_verified: 1,
    price_from: 25.000,
    currency: "OMR",
    total_capacity: 5000,
    tickets_sold: 1200,
    is_featured: 0,
    is_weekend_pick: 1,
    is_deal: 0,
    status: "upcoming",
    language: "both",
    tags: JSON.stringify(["reggae", "music", "cultural", "family", "outdoor"]),
    meta_title: "Bob Marley Birthday Celebration 2026 — Qurum Natural Park, Muscat",
    meta_description:
      "Celebrate Bob Marley's birthday with live reggae at Qurum Natural Park. The Wailers Tribute Band headlines. Book tickets at Oman Events.",
    tiers: [
      {
        name: "General Admission",
        name_ar: "دخول عام",
        description: "Standard entry to the festival grounds",
        description_ar: "دخول قياسي إلى أرض المهرجان",
        price: 25.000,
        total_inventory: 4000,
        sold_count: 1000,
        max_per_order: 10,
        min_per_order: 1,
        is_active: 1,
        sort_order: 0,
      },
      {
        name: "VIP Sunset Lounge",
        name_ar: "صالة VIP غروب الشمس",
        description: "Elevated VIP area with dedicated bar and premium views",
        description_ar: "منطقة VIP مرتفعة مع بار خاص وإطلالات مميزة",
        price: 65.000,
        total_inventory: 200,
        sold_count: 80,
        max_per_order: 4,
        min_per_order: 1,
        is_active: 1,
        sort_order: 1,
      },
      {
        name: "Family Pack (2A+2C)",
        name_ar: "باقة عائلية (بالغان + طفلان)",
        description: "2 adults + 2 children under 12",
        description_ar: "بالغان + طفلان دون 12 عامًا",
        price: 55.000,
        total_inventory: 500,
        sold_count: 120,
        max_per_order: 3,
        min_per_order: 1,
        is_active: 1,
        sort_order: 2,
      },
    ],
  },

  // ── 2. FINNOVEX Oman 2026 ────────────────────────────────────────────────
  {
    venueSlug: "oman-convention-exhibition-centre",
    slug: "finnovex-oman-2026",
    title: "FINNOVEX Oman 2026",
    title_ar: "فينوفكس عُمان 2026",
    tagline: "Oman's premier fintech and financial services summit.",
    tagline_ar: "قمة التكنولوجيا المالية والخدمات المالية الرائدة في عُمان.",
    description:
      "FINNOVEX Oman 2026 brings together banks, fintech startups, regulators, and investors for a full-day summit on the future of financial services in the Gulf. Keynote addresses, panel discussions, innovation showcases, and networking sessions.",
    description_ar:
      "يجمع فينوفكس عُمان 2026 البنوك وشركات التكنولوجيا المالية الناشئة والجهات التنظيمية والمستثمرين في قمة يوم كامل حول مستقبل الخدمات المالية في الخليج.",
    category: "Fintech & Innovation",
    categories: JSON.stringify(["Fintech & Innovation", "Corporate"]),
    city: "Muscat",
    date: new Date("2026-04-08T05:00:00.000Z"), // 09:00 GST (UTC+4)
    end_date: new Date("2026-04-08T13:00:00.000Z"), // 17:00 GST
    doors_open: "8:30 AM",
    image_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80",
    video_url: null,
    artist_lineup: JSON.stringify([
      { name: "H.E. Dr. Ali Al Shidhani", role: "Keynote Speaker" },
      { name: "Central Bank of Oman Panel", role: "Regulatory Discussion" },
      { name: "Thawani Technologies", role: "Innovation Showcase" },
    ]),
    schedule: JSON.stringify([
      { time: "8:30 AM", act: "Registration & Networking Breakfast", actAr: "التسجيل وإفطار التواصل" },
      { time: "9:30 AM", act: "Opening Keynote: H.E. Dr. Ali Al Shidhani", actAr: "الكلمة الرئيسية الافتتاحية" },
      { time: "11:00 AM", act: "Panel: Regulatory Landscape in GCC Fintech", actAr: "نقاش: المشهد التنظيمي لتقنية المال في دول الخليج" },
      { time: "1:00 PM", act: "Networking Lunch", actAr: "غداء التواصل" },
      { time: "2:00 PM", act: "Innovation Showcase: Thawani Technologies", actAr: "عرض الابتكار: ثواني تكنولوجيز" },
      { time: "4:00 PM", act: "Closing Panel & Awards", actAr: "النقاش الختامي والجوائز" },
    ]),
    faqs: JSON.stringify([
      { q: "Who should attend?", a: "Banking executives, fintech founders, regulators, and investors.", qAr: "من يجب أن يحضر؟", aAr: "المديرون التنفيذيون في البنوك ومؤسسو الشركات الناشئة في مجال التكنولوجيا المالية والجهات التنظيمية والمستثمرون." },
      { q: "Is CPD accreditation available?", a: "Yes, CPD certificates will be issued to all registered attendees.", qAr: "هل يتوفر اعتماد التطوير المهني المستمر؟", aAr: "نعم، ستُصدر شهادات التطوير المهني المستمر لجميع المسجلين." },
    ]),
    dress_code: "Business formal",
    dress_code_ar: "رسمي للأعمال",
    age_policy: "Professionals 21+",
    age_policy_ar: "متخصصون 21 عامًا فأكثر",
    refund_policy: "Full refund up to 7 days before the event. No refunds thereafter.",
    refund_policy_ar: "استرداد كامل حتى 7 أيام قبل الفعالية. لا استرداد بعد ذلك.",
    organizer_name: "Finnovex Global",
    organizer_contact: "+968 9200 0022",
    organizer_verified: 1,
    price_from: 85.000,
    currency: "OMR",
    total_capacity: 800,
    tickets_sold: 340,
    is_featured: 1,
    is_weekend_pick: 0,
    is_deal: 0,
    status: "upcoming",
    language: "both",
    tags: JSON.stringify(["fintech", "corporate", "banking", "innovation", "summit"]),
    meta_title: "FINNOVEX Oman 2026 — Fintech & Financial Services Summit",
    meta_description:
      "Oman's premier fintech summit at the Oman Convention & Exhibition Centre. Keynotes, panels, and innovation showcases. Register at Oman Events.",
    tiers: [
      {
        name: "Delegate Pass",
        name_ar: "تصريح المندوب",
        description: "Full-day access to all sessions, lunch, and networking",
        description_ar: "وصول طوال اليوم لجميع الجلسات والغداء والتواصل",
        price: 85.000,
        total_inventory: 600,
        sold_count: 290,
        max_per_order: 5,
        min_per_order: 1,
        is_active: 1,
        sort_order: 0,
      },
      {
        name: "VIP Executive Pass",
        name_ar: "تصريح VIP التنفيذي",
        description: "Priority seating, VIP lounge, speaker meet & greet",
        description_ar: "أولوية الجلوس وصالة VIP ولقاء المتحدثين",
        price: 185.000,
        total_inventory: 100,
        sold_count: 42,
        max_per_order: 2,
        min_per_order: 1,
        is_active: 1,
        sort_order: 1,
      },
      {
        name: "Corporate Table (10 seats)",
        name_ar: "طاولة مؤسسية (10 مقاعد)",
        description: "Reserved corporate table with branding opportunity",
        description_ar: "طاولة مؤسسية محجوزة مع فرصة للعلامة التجارية",
        price: 750.000,
        total_inventory: 20,
        sold_count: 8,
        max_per_order: 1,
        min_per_order: 1,
        is_active: 1,
        sort_order: 2,
      },
    ],
  },

  // ── 3. Sifah Beach Festival 2026 ─────────────────────────────────────────
  {
    venueSlug: "sifah-beach",
    slug: "sifah-beach-festival-2026",
    title: "Sifah Beach Festival 2026",
    title_ar: "مهرجان شاطئ السيفة 2026",
    tagline: "A vibrant beachside celebration — live music, family fun, and water sports.",
    tagline_ar: "احتفال نابض بالحياة على الشاطئ — موسيقى حية وترفيه عائلي ورياضات مائية.",
    description:
      "A vibrant beachside celebration at Sifah Beach featuring live music, family activities, food stalls, and water sports. Enjoy the stunning coastline south of Muscat as the sun sets over the Arabian Sea.",
    description_ar:
      "احتفال نابض بالحياة على شاطئ السيفة يضم موسيقى حية وأنشطة عائلية وأكشاك طعام ورياضات مائية. استمتع بالساحل الرائع جنوب مسقط مع غروب الشمس فوق بحر العرب.",
    category: "Festival",
    categories: JSON.stringify(["Festival", "Family", "Music"]),
    city: "Muscat",
    date: new Date("2026-05-15T12:00:00.000Z"), // 16:00 GST (UTC+4)
    end_date: new Date("2026-05-15T19:00:00.000Z"), // 23:00 GST
    doors_open: "3:30 PM",
    image_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80",
    video_url: null,
    artist_lineup: JSON.stringify([
      { name: "Oman Philharmonic Orchestra", role: "Special Performance" },
      { name: "Local Omani Bands", role: "Live Music" },
      { name: "Kids Entertainment Zone", role: "Family Activities" },
    ]),
    schedule: JSON.stringify([
      { time: "3:30 PM", act: "Gates Open & Water Sports", actAr: "فتح الأبواب والرياضات المائية" },
      { time: "4:30 PM", act: "Local Omani Bands", actAr: "الفرق العُمانية المحلية" },
      { time: "6:00 PM", act: "Oman Philharmonic Orchestra", actAr: "أوركسترا عُمان الفيلهارمونية" },
      { time: "8:00 PM", act: "Sunset DJ Set & Fireworks", actAr: "دي جي غروب الشمس والألعاب النارية" },
    ]),
    faqs: JSON.stringify([
      { q: "Is this family-friendly?", a: "Yes, there is a dedicated kids' entertainment zone.", qAr: "هل هذه الفعالية مناسبة للعائلة؟", aAr: "نعم، يوجد منطقة ترفيه مخصصة للأطفال." },
      { q: "Are water sports included in the ticket?", a: "Basic water sports are included; premium activities are available at extra cost.", qAr: "هل الرياضات المائية مشمولة في التذكرة؟", aAr: "الرياضات المائية الأساسية مشمولة؛ الأنشطة المتقدمة بتكلفة إضافية." },
    ]),
    dress_code: "Beachwear / casual",
    dress_code_ar: "ملابس شاطئية / كاجوال",
    age_policy: "All ages welcome",
    age_policy_ar: "جميع الأعمار مرحب بهم",
    refund_policy: "No refunds within 72 hours of the event.",
    refund_policy_ar: "لا استرداد خلال 72 ساعة من الحدث.",
    organizer_name: "Sifah Leisure & Events",
    organizer_contact: "+968 9300 0033",
    organizer_verified: 1,
    price_from: 15.000,
    currency: "OMR",
    total_capacity: 3000,
    tickets_sold: 650,
    is_featured: 0,
    is_weekend_pick: 1,
    is_deal: 0,
    status: "upcoming",
    language: "both",
    tags: JSON.stringify(["beach", "festival", "family", "music", "outdoor", "watersports"]),
    meta_title: "Sifah Beach Festival 2026 — Live Music & Family Fun at Sifah Beach",
    meta_description:
      "A vibrant beachside festival at Sifah Beach with live music, water sports, and family activities. Book tickets at Oman Events.",
    tiers: [
      {
        name: "General Admission",
        name_ar: "دخول عام",
        description: "Full festival access including basic water sports",
        description_ar: "وصول كامل للمهرجان بما في ذلك الرياضات المائية الأساسية",
        price: 15.000,
        total_inventory: 2500,
        sold_count: 580,
        max_per_order: 10,
        min_per_order: 1,
        is_active: 1,
        sort_order: 0,
      },
      {
        name: "VIP Beach Cabana",
        name_ar: "كابانا شاطئ VIP",
        description: "Private beach cabana for up to 6 guests with bottle service",
        description_ar: "كابانا شاطئ خاصة لما يصل إلى 6 ضيوف مع خدمة الزجاجات",
        price: 120.000,
        total_inventory: 50,
        sold_count: 18,
        max_per_order: 1,
        min_per_order: 1,
        is_active: 1,
        sort_order: 1,
      },
      {
        name: "Family Pack (2A+2C)",
        name_ar: "باقة عائلية (بالغان + طفلان)",
        description: "2 adults + 2 children with kids' zone wristbands",
        description_ar: "بالغان + طفلان مع أساور منطقة الأطفال",
        price: 35.000,
        total_inventory: 300,
        sold_count: 52,
        max_per_order: 3,
        min_per_order: 1,
        is_active: 1,
        sort_order: 2,
      },
    ],
  },
];

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const conn = await createConnection(DATABASE_URL);
  try {
    for (const eventData of eventsData) {
      const { venueSlug, tiers, ...event } = eventData;

      // 1. Venue
      const venueInfo = venuesData.find((v) => v.slug === venueSlug);
      let venueId = await slugExists(conn, "venues", venueSlug);
      if (venueId) {
        console.log(`ℹ️  Venue "${venueInfo.name}" already exists — ID: ${venueId}`);
      } else {
        const [vr] = await conn.execute(
          `INSERT INTO venues (slug, name, name_ar, city, address, address_ar, lat, lng, capacity, image_url, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            venueInfo.slug, venueInfo.name, venueInfo.name_ar,
            venueInfo.city, venueInfo.address, venueInfo.address_ar,
            venueInfo.lat, venueInfo.lng, venueInfo.capacity,
            venueInfo.image_url, venueInfo.is_active,
          ]
        );
        venueId = vr.insertId;
        console.log(`✅  Inserted venue "${venueInfo.name}" — ID: ${venueId}`);
      }

      // 2. Event
      const existingEventId = await slugExists(conn, "events", event.slug);
      if (existingEventId) {
        console.log(`⚠️  Event slug "${event.slug}" already exists — ID: ${existingEventId}. Skipping.`);
        continue;
      }

      const [er] = await conn.execute(
        `INSERT INTO events
          (slug, title, title_ar, tagline, tagline_ar, description, description_ar,
           category, categories, city, venue_id, venue_name, venue_address, venue_lat, venue_lng,
           date, end_date, doors_open, image_url, video_url,
           artist_lineup, schedule, faqs,
           dress_code, dress_code_ar, age_policy, age_policy_ar,
           refund_policy, refund_policy_ar,
           organizer_name, organizer_contact, organizer_verified,
           price_from, currency, total_capacity, tickets_sold,
           is_featured, is_weekend_pick, is_deal,
           status, language, tags, meta_title, meta_description)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          event.slug, event.title, event.title_ar ?? null,
          event.tagline ?? null, event.tagline_ar ?? null,
          event.description ?? null, event.description_ar ?? null,
          event.category, event.categories ?? null, event.city, venueId,
          venueInfo.name, venueInfo.address,
          venueInfo.lat ?? null, venueInfo.lng ?? null,
          event.date, event.end_date ?? null, event.doors_open ?? null,
          event.image_url ?? null, event.video_url ?? null,
          event.artist_lineup ?? null, event.schedule ?? null, event.faqs ?? null,
          event.dress_code ?? null, event.dress_code_ar ?? null,
          event.age_policy ?? null, event.age_policy_ar ?? null,
          event.refund_policy ?? null, event.refund_policy_ar ?? null,
          event.organizer_name ?? null, event.organizer_contact ?? null,
          event.organizer_verified ?? 0,
          event.price_from ?? 0, event.currency ?? "OMR",
          event.total_capacity ?? null, event.tickets_sold ?? 0,
          event.is_featured ? 1 : 0, event.is_weekend_pick ? 1 : 0,
          event.is_deal ? 1 : 0,
          event.status ?? "upcoming", event.language ?? "both",
          event.tags ?? null, event.meta_title ?? null, event.meta_description ?? null,
        ]
      );
      const eventId = er.insertId;
      console.log(`✅  Inserted event "${event.title}" — ID: ${eventId}`);

      // 3. Ticket tiers
      for (const [i, tier] of tiers.entries()) {
        await conn.execute(
          `INSERT INTO ticket_tiers
            (event_id, name, name_ar, description, description_ar,
             price, currency, total_inventory, sold_count, max_per_order, min_per_order,
             is_active, sort_order)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [
            eventId, tier.name, tier.name_ar ?? null,
            tier.description ?? null, tier.description_ar ?? null,
            tier.price, "OMR",
            tier.total_inventory, tier.sold_count ?? 0,
            tier.max_per_order ?? 10, tier.min_per_order ?? 1,
            tier.is_active ?? 1, tier.sort_order ?? i,
          ]
        );
        console.log(`   ✅  Tier "${tier.name}" — ${tier.price === 0 ? "Free" : tier.price + " OMR"}`);
      }
    }

    console.log("\n🎉  Three new events seeded successfully!");
    console.log("  • Bob Marley Birthday Celebration 2026  → /events/bob-marley-birthday-2026");
    console.log("  • FINNOVEX Oman 2026                    → /events/finnovex-oman-2026");
    console.log("  • Sifah Beach Festival 2026             → /events/sifah-beach-festival-2026");
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("❌  Seed failed:", err.message);
  process.exit(1);
});
