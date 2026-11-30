/**
 * Seed script: Moodi Alfarai — King of Nights Birthday Bash
 * Run: node scripts/seed-king-of-nights.mjs
 */
import mysql from "mysql2/promise";
import "dotenv/config";

const IMAGE_URL = "/manus-storage/king-of-nights-poster_d5461303.jpeg";
const VIDEO_URL = "/manus-storage/king-of-nights-promo_0efe2714.mp4";

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);

  // ── 1. Upsert venue: VI Muscat ────────────────────────────────────────────
  const [venueRows] = await conn.execute(
    "SELECT id FROM venues WHERE slug = ?",
    ["vi-muscat"]
  );

  let venueId;
  if (venueRows.length > 0) {
    venueId = venueRows[0].id;
    console.log("Venue already exists, id:", venueId);
  } else {
    const [result] = await conn.execute(
      `INSERT INTO venues
        (slug, name, name_ar, city, address, address_ar, description, description_ar,
         image_url, capacity, lat, lng, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        "vi-muscat",
        "VI Muscat",
        "في مسقط",
        "Muscat",
        "VI Muscat — Luxury Nightlife Experience, Muscat, Oman",
        "في مسقط — تجربة الحياة الليلية الفاخرة، مسقط، عُمان",
        "VI Muscat is Muscat's premier luxury nightlife destination, known for its elite atmosphere, premium service, and unforgettable nights.",
        "في مسقط هي الوجهة الليلية الفاخرة الأولى في مسقط، تشتهر بأجوائها الراقية وخدمتها المتميزة ولياليها التي لا تُنسى.",
        IMAGE_URL,
        400,
        "23.5880",
        "58.3829",
        true,
      ]
    );
    venueId = result.insertId;
    console.log("Venue created, id:", venueId);
  }

  // ── 2. Check if event already exists ─────────────────────────────────────
  const [existingEvent] = await conn.execute(
    "SELECT id FROM events WHERE slug = ?",
    ["moodi-alfarai-king-of-nights-2026"]
  );
  if (existingEvent.length > 0) {
    console.log("Event already exists, id:", existingEvent[0].id);
    await conn.end();
    return;
  }

  // ── 3. Insert event ───────────────────────────────────────────────────────
  const artistLineup = JSON.stringify(["Moodi Alfarai"]);
  const schedule = JSON.stringify([
    { time: "10:00 PM", act: "Doors Open — Welcome Drinks" },
    { time: "11:00 PM", act: "The Night Begins — High-Energy DJ Set" },
    { time: "12:00 AM", act: "Birthday Celebration — Moodi Alfarai Takes the Stage" },
    { time: "1:00 AM", act: "Peak Hours — Elite Nightlife Vibes" },
    { time: "3:00 AM", act: "Last Call — Own the Night" },
  ]);
  const faqs = JSON.stringify([
    {
      q: "What is the dress code?",
      a: "Black, gold & red luxury elegance. Dress sharp — this is a VIP experience.",
      qAr: "ما هو كود اللباس؟",
      aAr: "أناقة فاخرة باللونين الأسود والذهبي والأحمر. ارتدِ أفضل ما لديك — هذه تجربة VIP.",
    },
    {
      q: "How do I RSVP?",
      a: "Call or WhatsApp: 97773122 or 76621112 to reserve your spot.",
      qAr: "كيف أحجز مكاني؟",
      aAr: "اتصل أو أرسل رسالة واتساب على: 97773122 أو 76621112 لحجز مكانك.",
    },
    {
      q: "Is this a VIP event?",
      a: "Yes — VI Muscat offers a full VIP experience with premium service, exclusive atmosphere, and luxury nightlife vibes all night.",
      qAr: "هل هذا حدث VIP؟",
      aAr: "نعم — في مسقط تقدم تجربة VIP كاملة مع خدمة متميزة وأجواء حصرية وأجواء الحياة الليلية الفاخرة طوال الليل.",
    },
    {
      q: "What is the minimum age?",
      a: "This is an adults-only event (21+). Valid ID required at the door.",
      qAr: "ما هو الحد الأدنى للسن؟",
      aAr: "هذا الحدث للبالغين فقط (21+). يُشترط تقديم هوية سارية عند الدخول.",
    },
  ]);
  const whatToExpect = JSON.stringify([
    { en: "High-energy atmosphere with luxury, music, and elite nightlife vibes", ar: "أجواء عالية الطاقة مع الفخامة والموسيقى وأجواء الحياة الليلية الراقية" },
    { en: "Premium celebration for Moodi Alfarai — The King of Nights", ar: "احتفال فاخر بمناسبة عيد ميلاد مودي الفرعي — ملك الليالي" },
    { en: "Black, gold & red luxury aesthetics all night long", ar: "جماليات فاخرة باللونين الأسود والذهبي والأحمر طوال الليل" },
    { en: "The hottest crowd in Muscat — bring your crew", ar: "أرقى حضور في مسقط — أحضر رفقتك" },
    { en: "VIP experience at VI Muscat — Muscat's premier luxury nightlife destination", ar: "تجربة VIP في في مسقط — الوجهة الليلية الفاخرة الأولى في مسقط" },
  ]);
  const tags = JSON.stringify(["Birthday", "VIP", "Nightlife", "Moodi Alfarai", "King of Nights", "VI Muscat", "Luxury", "Black & Gold"]);
  const categories = JSON.stringify(["Nightlife", "Music"]);

  const [eventResult] = await conn.execute(
    `INSERT INTO events
      (slug, title, title_ar, tagline, tagline_ar, description, description_ar,
       category, categories, city, venue_id, venue_name, venue_name_ar, venue_address,
       venue_lat, venue_lng, date, end_date, doors_open,
       image_url, video_url, artist_lineup, schedule, what_to_expect,
       dress_code, dress_code_ar, age_policy, age_policy_ar,
       faqs, refund_policy, refund_policy_ar,
       organizer_name, organizer_contact, organizer_verified,
       price_from, currency, total_capacity, tickets_sold,
       is_featured, is_weekend_pick, is_deal, status, language, tags,
       meta_title, meta_description, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW())`,
    [
      "moodi-alfarai-king-of-nights-2026",
      "Moodi Alfarai — King of Nights",
      "مودي الفرعي — ملك الليالي",
      "The birthday celebration everyone will be talking about",
      "احتفال عيد الميلاد الذي سيتحدث عنه الجميع",
      `Muscat… this is not just another party. This is the birthday celebration everyone will be talking about. Join MOODI ALFARAI for an unforgettable night of luxury, music, energy, and elite nightlife vibes at the iconic VI MUSCAT. High-energy atmosphere, premium celebration vibes, the hottest crowd in Muscat, and black, gold & red luxury aesthetics all night. Dress sharp. Bring your crew. Own the night.`,
      `مسقط… هذه ليست مجرد حفلة عادية. هذا هو احتفال عيد الميلاد الذي سيتحدث عنه الجميع. انضم إلى مودي الفرعي لليلة لا تُنسى من الفخامة والموسيقى والطاقة وأجواء الحياة الليلية الراقية في في مسقط الأيقونية. أجواء عالية الطاقة، احتفال فاخر، أرقى حضور في مسقط، وجماليات فاخرة باللونين الأسود والذهبي والأحمر طوال الليل.`,
      "Nightlife",
      categories,
      "Muscat",
      venueId,
      "VI Muscat",
      "في مسقط",
      "VI Muscat — Luxury Nightlife Experience, Muscat, Oman",
      "23.5880",
      "58.3829",
      // date: Monday 11 May 2026 at 10 PM Oman time (UTC+4 = 18:00 UTC)
      new Date("2026-05-11T18:00:00.000Z"),
      // end_date: 3 AM next day Oman time (Tuesday 12 May 2026 at 3 AM = 23:00 UTC)
      new Date("2026-05-11T23:00:00.000Z"),
      "10:00 PM",
      IMAGE_URL,
      VIDEO_URL,
      artistLineup,
      schedule,
      whatToExpect,
      "Black, gold & red luxury elegance — dress sharp",
      "أناقة فاخرة باللونين الأسود والذهبي والأحمر — ارتدِ أفضل ما لديك",
      "Adults only (21+) — valid ID required",
      "للبالغين فقط (21+) — هوية سارية مطلوبة",
      faqs,
      "Tickets are non-refundable. In case of event cancellation by the organizer, a full refund will be issued within 7 business days.",
      "التذاكر غير قابلة للاسترداد. في حالة إلغاء الفعالية من قبل المنظم، سيتم رد المبلغ كاملاً خلال 7 أيام عمل.",
      "Moodi Events",
      "+968 9777 3122",
      true,
      "0.000",
      "OMR",
      400,
      0,
      // is_featured: false — Songkran is the current hero
      false,
      // is_weekend_pick: false — it's on a Monday
      false,
      false,
      "upcoming",
      "both",
      tags,
      "Moodi Alfarai King of Nights Birthday Bash — VI Muscat | 11 May 2026",
      "Join Moodi Alfarai for an unforgettable luxury birthday celebration at VI Muscat. Black & gold VIP nightlife experience. Monday 11 May 2026, 10 PM till 3 AM.",
    ]
  );

  const eventId = eventResult.insertId;
  console.log("Event created, id:", eventId);

  // ── 4. Insert ticket tier (free RSVP entry) ───────────────────────────────
  await conn.execute(
    `INSERT INTO ticket_tiers
      (event_id, name, name_ar, description, description_ar,
       price, currency, total_inventory, sold_count,
       max_per_order, min_per_order, is_active, sort_order, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
    [
      eventId,
      "VIP Entry",
      "دخول VIP",
      "Exclusive VIP entry to Moodi Alfarai's King of Nights birthday celebration at VI Muscat. Dress code: Black, gold & red luxury elegance.",
      "دخول VIP حصري لاحتفال عيد ميلاد مودي الفرعي — ملك الليالي في في مسقط. كود اللباس: أناقة فاخرة باللونين الأسود والذهبي والأحمر.",
      "0.000",
      "OMR",
      400,
      0,
      10,
      1,
      true,
      1,
    ]
  );
  console.log("Ticket tier created for event", eventId);

  await conn.end();
  console.log("Done! Moodi Alfarai King of Nights is live.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
