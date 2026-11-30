import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { config } from "dotenv";
import { venues, events, ticketTiers, promoCodes, cmsSettings } from "../drizzle/schema.ts";

config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

console.log("🌱 Seeding database...");

// ─── Venues ───────────────────────────────────────────────────────────────────
const venueData = [
  {
    slug: "royal-opera-house-muscat",
    name: "Royal Opera House Muscat",
    nameAr: "دار الأوبرا السلطانية مسقط",
    description: "Oman's premier performing arts venue, featuring world-class acoustics and stunning architecture.",
    descriptionAr: "أبرز مكان للفنون الأدائية في عُمان، يتميز بصوتيات عالمية المستوى وهندسة معمارية رائعة.",
    city: "Muscat",
    address: "Al Kharjiyah Street, Shati Al Qurm, Muscat",
    lat: "23.6012",
    lng: "58.5124",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80",
    capacity: 1100,
    amenities: JSON.stringify(["Parking", "VIP Lounge", "Restaurant", "Bar", "Accessibility"]),
  },
  {
    slug: "muscat-festival-grounds",
    name: "Muscat Festival Grounds",
    nameAr: "أرض مهرجان مسقط",
    description: "Sprawling outdoor venue perfect for large-scale festivals and concerts.",
    descriptionAr: "مكان خارجي واسع مثالي للمهرجانات والحفلات الكبيرة.",
    city: "Muscat",
    address: "Al Amerat, Muscat",
    lat: "23.5880",
    lng: "58.6200",
    imageUrl: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80",
    capacity: 20000,
    amenities: JSON.stringify(["Parking", "Food Stalls", "VIP Area", "Camping"]),
  },
  {
    slug: "al-mouj-marina",
    name: "Al Mouj Marina",
    nameAr: "مرسى الموج",
    description: "Stunning waterfront venue with views of the Arabian Sea.",
    descriptionAr: "مكان رائع على الواجهة البحرية مع إطلالات على بحر العرب.",
    city: "Muscat",
    address: "Al Mouj, Muscat",
    lat: "23.6500",
    lng: "58.2000",
    imageUrl: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80",
    capacity: 3000,
    amenities: JSON.stringify(["Waterfront", "Parking", "VIP Yacht Access", "Restaurants"]),
  },
  {
    slug: "salalah-amphitheatre",
    name: "Salalah Amphitheatre",
    nameAr: "مدرج صلالة",
    description: "Open-air amphitheatre in the lush Dhofar region.",
    descriptionAr: "مدرج مفتوح في منطقة ظفار الخضراء.",
    city: "Salalah",
    address: "Salalah, Dhofar",
    lat: "17.0151",
    lng: "54.0924",
    imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80",
    capacity: 8000,
    amenities: JSON.stringify(["Parking", "Food Court", "Accessibility"]),
  },
];

await db.insert(venues).values(venueData).onDuplicateKeyUpdate({ set: { name: venueData[0].name } });
console.log("✅ Venues seeded");

// Get venue IDs
const insertedVenues = await db.select().from(venues);
const venueMap = Object.fromEntries(insertedVenues.map((v) => [v.slug, v.id]));

// ─── Events ───────────────────────────────────────────────────────────────────
const now = new Date();
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);

const eventData = [
  {
    slug: "neon-nights-festival-2025",
    title: "Neon Nights Festival 2025",
    titleAr: "مهرجان ليالي النيون 2025",
    tagline: "Oman's biggest electronic music festival. One night. Infinite energy.",
    taglineAr: "أكبر مهرجان موسيقى إلكترونية في عُمان. ليلة واحدة. طاقة لا نهاية لها.",
    description: "Experience Oman's most electrifying music festival. Three stages, 20+ international DJs, immersive light shows, and a crowd of 10,000+ music lovers. Neon Nights is where Muscat comes alive.",
    descriptionAr: "عش تجربة أكثر مهرجانات الموسيقى إثارة في عُمان. ثلاث مراحل، أكثر من 20 دي جي دولي، عروض ضوئية غامرة، وجمهور يزيد عن 10,000 محب للموسيقى.",
    category: "Festival",
    categories: JSON.stringify(["Festival", "Music", "Nightlife"]),
    city: "Muscat",
    venueId: venueMap["muscat-festival-grounds"],
    venueName: "Muscat Festival Grounds",
    venueAddress: "Al Amerat, Muscat",
    venueLat: "23.5880",
    venueLng: "58.6200",
    date: addDays(now, 12),
    doorsOpen: "20:00",
    imageUrl: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
      "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80",
      "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&q=80",
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&q=80",
    ]),
    artistLineup: JSON.stringify(["DJ Armin van Buuren", "Martin Garrix", "Tiësto", "Afrojack", "Local DJs"]),
    schedule: JSON.stringify([
      { time: "20:00", act: "Gates Open", actAr: "فتح الأبواب" },
      { time: "21:00", act: "Local DJs", actAr: "دي جي محليون" },
      { time: "22:30", act: "Afrojack", actAr: "أفروجاك" },
      { time: "00:00", act: "Martin Garrix", actAr: "مارتن غاريكس" },
      { time: "02:00", act: "Armin van Buuren (Headline)", actAr: "أرمين فان بورين (النجم الرئيسي)" },
    ]),
    faqs: JSON.stringify([
      { q: "Is there parking?", a: "Yes, free parking for 5,000 vehicles.", qAr: "هل يوجد موقف سيارات؟", aAr: "نعم، موقف مجاني لـ 5,000 سيارة." },
      { q: "Can I bring my own food?", a: "No outside food or drinks allowed.", qAr: "هل يمكنني إحضار طعامي؟", aAr: "لا يُسمح بإدخال طعام أو مشروبات من الخارج." },
      { q: "What is the age limit?", a: "18+ only. Valid ID required.", qAr: "ما هو الحد العمري؟", aAr: "18 عامًا فأكثر. يُشترط إبراز هوية سارية." },
    ]),
    refundPolicy: "No refunds within 48 hours of the event. Full refund if event is cancelled.",
    refundPolicyAr: "لا استرداد خلال 48 ساعة من الحدث. استرداد كامل في حالة إلغاء الفعالية.",
    organizerName: "Oman Events Co.",
    organizerContact: "+968 9000 0001",
    organizerVerified: true,
    totalCapacity: 10000,
    ticketsSold: 7234,
    isFeatured: true,
    isWeekendPick: true,
    status: "upcoming",
    language: "both",
    priceFrom: "15.000",
    agePolicy: "18+ only",
    dressCode: "Comfortable clothes, closed shoes recommended",
    tags: JSON.stringify(["festival", "electronic", "nightlife", "outdoor"]),
    metaTitle: "Neon Nights Festival 2025 — Muscat's Biggest Electronic Music Event",
    metaDescription: "Get tickets for Neon Nights Festival 2025 in Muscat. 20+ DJs, 3 stages, 10,000 attendees. Book now at Oman Events.",
  },
  {
    slug: "jazz-at-the-marina-2025",
    title: "Jazz at the Marina",
    titleAr: "جاز في المرسى",
    tagline: "An evening of world-class jazz by the sea.",
    taglineAr: "أمسية من موسيقى الجاز العالمية بجانب البحر.",
    description: "Enjoy an intimate evening of world-class jazz performances at the stunning Al Mouj Marina. Featuring international jazz artists against the backdrop of the Arabian Sea.",
    descriptionAr: "استمتع بأمسية حميمة من عروض الجاز العالمية في مرسى الموج الرائع. يضم فنانين دوليين من موسيقى الجاز على خلفية بحر العرب.",
    category: "Music",
    categories: JSON.stringify(["Music", "Cultural"]),
    city: "Muscat",
    venueId: venueMap["al-mouj-marina"],
    venueName: "Al Mouj Marina",
    venueAddress: "Al Mouj, Muscat",
    venueLat: "23.6500",
    venueLng: "58.2000",
    date: addDays(now, 5),
    doorsOpen: "19:00",
    imageUrl: "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=1200&q=80",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=800&q=80",
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
    ]),
    artistLineup: JSON.stringify(["Diana Krall Tribute Band", "Oman Jazz Collective", "Special Guest"]),
    organizerName: "Muscat Music Society",
    organizerVerified: true,
    totalCapacity: 500,
    ticketsSold: 423,
    isWeekendPick: true,
    status: "upcoming",
    language: "both",
    priceFrom: "25.000",
    agePolicy: "All ages welcome",
    dressCode: "Smart casual",
    refundPolicy: "No refunds within 72 hours.",
    tags: JSON.stringify(["jazz", "music", "waterfront", "intimate"]),
    metaTitle: "Jazz at the Marina — Al Mouj Muscat",
    metaDescription: "An evening of world-class jazz at Al Mouj Marina. Limited seats. Book your tickets now.",
  },
  {
    slug: "oman-family-fun-day-2025",
    title: "Oman Family Fun Day",
    titleAr: "يوم المرح العائلي العُماني",
    tagline: "A day of fun, food, and memories for the whole family.",
    taglineAr: "يوم من المرح والطعام والذكريات للعائلة بأكملها.",
    description: "Bring the whole family for a day packed with activities, entertainment, food stalls, and live performances. Kids' zones, cultural activities, and more!",
    descriptionAr: "أحضر العائلة بأكملها ليوم مليء بالأنشطة والترفيه وأكشاك الطعام والعروض الحية. مناطق للأطفال وأنشطة ثقافية والمزيد!",
    category: "Family",
    categories: JSON.stringify(["Family", "Cultural"]),
    city: "Muscat",
    venueId: venueMap["muscat-festival-grounds"],
    venueName: "Muscat Festival Grounds",
    venueAddress: "Al Amerat, Muscat",
    venueLat: "23.5880",
    venueLng: "58.6200",
    date: addDays(now, 3),
    doorsOpen: "10:00",
    imageUrl: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1200&q=80",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=800&q=80",
      "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
    ]),
    organizerName: "Oman Family Events",
    organizerVerified: true,
    totalCapacity: 5000,
    ticketsSold: 1820,
    isDeal: true,
    dealLabel: "Kids FREE",
    isWeekendPick: true,
    status: "upcoming",
    language: "both",
    priceFrom: "5.000",
    agePolicy: "All ages. Children under 5 free.",
    tags: JSON.stringify(["family", "kids", "outdoor", "cultural"]),
    metaTitle: "Oman Family Fun Day 2025 — Muscat",
    metaDescription: "A day of fun for the whole family at Muscat Festival Grounds. Kids activities, food, and entertainment.",
  },
  {
    slug: "comedy-night-muscat",
    title: "Comedy Night Muscat",
    titleAr: "ليلة الكوميديا مسقط",
    tagline: "Laugh until it hurts. Oman's hottest comedy night.",
    taglineAr: "اضحك حتى يؤلمك. أشهى ليلة كوميديا في عُمان.",
    description: "An evening of stand-up comedy featuring top comedians from across the Arab world and beyond. Expect sharp wit, relatable humor, and an unforgettable night.",
    descriptionAr: "أمسية من الكوميديا الارتجالية تضم أبرز الكوميديين من العالم العربي وما وراءه.",
    category: "Comedy",
    categories: JSON.stringify(["Comedy", "Nightlife"]),
    city: "Muscat",
    venueId: venueMap["royal-opera-house-muscat"],
    venueName: "Royal Opera House Muscat",
    venueAddress: "Al Kharjiyah Street, Shati Al Qurm, Muscat",
    venueLat: "23.6012",
    venueLng: "58.5124",
    date: addDays(now, 8),
    doorsOpen: "19:30",
    imageUrl: "https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=1200&q=80",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800&q=80",
    ]),
    artistLineup: JSON.stringify(["Ahmed Al-Shugairi", "Bader Saleh", "Special Surprise Guest"]),
    organizerName: "Laugh Factory Oman",
    organizerVerified: true,
    totalCapacity: 800,
    ticketsSold: 650,
    status: "upcoming",
    language: "both",
    priceFrom: "20.000",
    agePolicy: "16+ only",
    dressCode: "Smart casual",
    tags: JSON.stringify(["comedy", "standup", "entertainment"]),
    metaTitle: "Comedy Night Muscat — Stand-up Comedy at Royal Opera House",
    metaDescription: "Top comedians from across the Arab world. One night of laughter at Royal Opera House Muscat.",
  },
  {
    slug: "salalah-khareef-festival",
    title: "Salalah Khareef Festival",
    titleAr: "مهرجان صلالة للخريف",
    tagline: "Celebrate the magic of Dhofar's monsoon season.",
    taglineAr: "احتفل بسحر موسم الخريف في ظفار.",
    description: "Experience the legendary Salalah Khareef Festival during Oman's most beautiful season. Cultural performances, traditional crafts, food, and the stunning green landscapes of Dhofar.",
    descriptionAr: "عش تجربة مهرجان صلالة للخريف الأسطوري خلال أجمل مواسم عُمان.",
    category: "Cultural",
    categories: JSON.stringify(["Cultural", "Festival"]),
    city: "Salalah",
    venueId: venueMap["salalah-amphitheatre"],
    venueName: "Salalah Amphitheatre",
    venueAddress: "Salalah, Dhofar",
    venueLat: "17.0151",
    venueLng: "54.0924",
    date: addDays(now, 20),
    doorsOpen: "16:00",
    imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1518639192441-8fce0a366e2e?w=800&q=80",
      "https://images.unsplash.com/photo-1519451241324-20b4ea2c4220?w=800&q=80",
    ]),
    organizerName: "Dhofar Tourism",
    organizerVerified: true,
    totalCapacity: 8000,
    ticketsSold: 2100,
    isDeal: true,
    dealLabel: "Early Bird 20% OFF",
    status: "upcoming",
    language: "both",
    priceFrom: "10.000",
    agePolicy: "All ages",
    tags: JSON.stringify(["cultural", "festival", "salalah", "khareef"]),
    metaTitle: "Salalah Khareef Festival 2025 — Dhofar's Premier Cultural Event",
    metaDescription: "Experience the magic of Salalah's Khareef season. Cultural performances, food, and breathtaking scenery.",
  },
  {
    slug: "muscat-food-festival-2025",
    title: "Muscat Food Festival 2025",
    titleAr: "مهرجان مسقط للطعام 2025",
    tagline: "A feast for all senses. 50+ restaurants, one weekend.",
    taglineAr: "وليمة لجميع الحواس. أكثر من 50 مطعمًا، عطلة نهاية أسبوع واحدة.",
    description: "Muscat's biggest culinary celebration returns! Sample dishes from 50+ restaurants, watch live cooking demonstrations, and enjoy entertainment for the whole family.",
    descriptionAr: "يعود أكبر احتفال طهي في مسقط! تذوق أطباقًا من أكثر من 50 مطعمًا، وشاهد عروض الطهي الحية.",
    category: "Food & Drink",
    categories: JSON.stringify(["Food & Drink", "Festival", "Cultural"]),
    city: "Muscat",
    venueId: venueMap["muscat-festival-grounds"],
    venueName: "Muscat Festival Grounds",
    venueAddress: "Al Amerat, Muscat",
    venueLat: "23.5880",
    venueLng: "58.6200",
    date: addDays(now, 15),
    doorsOpen: "12:00",
    imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=80",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80",
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80",
    ]),
    organizerName: "Muscat Culinary Guild",
    organizerVerified: true,
    totalCapacity: 15000,
    ticketsSold: 4500,
    status: "upcoming",
    language: "both",
    priceFrom: "8.000",
    agePolicy: "All ages",
    tags: JSON.stringify(["food", "festival", "culinary", "family"]),
    metaTitle: "Muscat Food Festival 2025 — 50+ Restaurants, One Weekend",
    metaDescription: "Oman's biggest food festival. Sample dishes from 50+ restaurants and enjoy live entertainment.",
  },
];

await db.insert(events).values(eventData).onDuplicateKeyUpdate({ set: { title: eventData[0].title, categories: eventData[0].categories } });
console.log("✅ Events seeded");

// Get event IDs
const insertedEvents = await db.select().from(events);
const eventMap = Object.fromEntries(insertedEvents.map((e) => [e.slug, e.id]));

// ─── Ticket Tiers ─────────────────────────────────────────────────────────────
const tierData = [
  // Neon Nights Festival
  { eventId: eventMap["neon-nights-festival-2025"], name: "Early Bird", nameAr: "الحجز المبكر", description: "Limited early bird tickets", price: "15.000", totalInventory: 2000, soldCount: 2000, maxPerOrder: 10, sellingFastThreshold: 100, sortOrder: 1, isActive: true },
  { eventId: eventMap["neon-nights-festival-2025"], name: "General Admission", nameAr: "دخول عام", description: "Standard entry to all stages", price: "25.000", totalInventory: 6000, soldCount: 4234, maxPerOrder: 10, sellingFastThreshold: 500, sortOrder: 2, isActive: true },
  { eventId: eventMap["neon-nights-festival-2025"], name: "VIP Experience", nameAr: "تجربة VIP", description: "VIP area, dedicated bar, premium viewing", price: "75.000", totalInventory: 500, soldCount: 450, maxPerOrder: 4, sellingFastThreshold: 30, sortOrder: 3, isActive: true },
  { eventId: eventMap["neon-nights-festival-2025"], name: "Platinum Table", nameAr: "طاولة بلاتينية", description: "Private table for 8, bottle service included", price: "500.000", totalInventory: 50, soldCount: 42, maxPerOrder: 1, sellingFastThreshold: 5, sortOrder: 4, isActive: true },

  // Jazz at the Marina
  { eventId: eventMap["jazz-at-the-marina-2025"], name: "General Admission", nameAr: "دخول عام", description: "Standing/lawn area", price: "25.000", totalInventory: 300, soldCount: 280, maxPerOrder: 6, sellingFastThreshold: 20, sortOrder: 1, isActive: true },
  { eventId: eventMap["jazz-at-the-marina-2025"], name: "Reserved Seating", nameAr: "مقاعد محجوزة", description: "Assigned seat with table service", price: "45.000", totalInventory: 150, soldCount: 120, maxPerOrder: 4, sellingFastThreshold: 15, sortOrder: 2, isActive: true },
  { eventId: eventMap["jazz-at-the-marina-2025"], name: "VIP Waterfront Table", nameAr: "طاولة VIP على الواجهة البحرية", description: "Front-row waterfront table, complimentary drinks", price: "120.000", totalInventory: 50, soldCount: 23, maxPerOrder: 2, sellingFastThreshold: 10, sortOrder: 3, isActive: true },

  // Family Fun Day
  { eventId: eventMap["oman-family-fun-day-2025"], name: "Adult", nameAr: "بالغ", description: "Adult entry (18+)", price: "5.000", totalInventory: 3000, soldCount: 1200, maxPerOrder: 10, sortOrder: 1, isActive: true },
  { eventId: eventMap["oman-family-fun-day-2025"], name: "Child (5–17)", nameAr: "طفل (5-17)", description: "Child entry", price: "3.000", totalInventory: 2000, soldCount: 620, maxPerOrder: 10, sortOrder: 2, isActive: true },
  { eventId: eventMap["oman-family-fun-day-2025"], name: "Family Pack (2A+2C)", nameAr: "باقة عائلية", description: "2 adults + 2 children", price: "15.000", totalInventory: 500, soldCount: 180, maxPerOrder: 3, sortOrder: 3, isActive: true },

  // Comedy Night
  { eventId: eventMap["comedy-night-muscat"], name: "Standard", nameAr: "قياسي", description: "Standard seating", price: "20.000", totalInventory: 600, soldCount: 520, maxPerOrder: 6, sellingFastThreshold: 50, sortOrder: 1, isActive: true },
  { eventId: eventMap["comedy-night-muscat"], name: "Premium", nameAr: "مميز", description: "Front section seating", price: "35.000", totalInventory: 150, soldCount: 120, maxPerOrder: 4, sellingFastThreshold: 20, sortOrder: 2, isActive: true },
  { eventId: eventMap["comedy-night-muscat"], name: "VIP Meet & Greet", nameAr: "VIP مع لقاء الفنانين", description: "VIP seating + backstage meet & greet", price: "80.000", totalInventory: 50, soldCount: 10, maxPerOrder: 2, sortOrder: 3, isActive: true },

  // Salalah Khareef
  { eventId: eventMap["salalah-khareef-festival"], name: "Day Pass", nameAr: "تصريح يومي", description: "Single day entry", price: "10.000", totalInventory: 5000, soldCount: 1800, maxPerOrder: 10, sortOrder: 1, isActive: true },
  { eventId: eventMap["salalah-khareef-festival"], name: "Weekend Pass", nameAr: "تصريح نهاية الأسبوع", description: "2-day pass", price: "18.000", totalInventory: 2000, soldCount: 280, maxPerOrder: 6, sellingFastThreshold: 200, sortOrder: 2, isActive: true },
  { eventId: eventMap["salalah-khareef-festival"], name: "VIP Weekend", nameAr: "VIP نهاية الأسبوع", description: "VIP access, lounge, and priority entry", price: "45.000", totalInventory: 500, soldCount: 20, maxPerOrder: 4, sortOrder: 3, isActive: true },

  // Food Festival
  { eventId: eventMap["muscat-food-festival-2025"], name: "Day Pass", nameAr: "تصريح يومي", description: "Entry for one day", price: "8.000", totalInventory: 8000, soldCount: 3200, maxPerOrder: 10, sortOrder: 1, isActive: true },
  { eventId: eventMap["muscat-food-festival-2025"], name: "Weekend Pass", nameAr: "تصريح نهاية الأسبوع", description: "Both days", price: "14.000", totalInventory: 5000, soldCount: 1200, maxPerOrder: 8, sortOrder: 2, isActive: true },
  { eventId: eventMap["muscat-food-festival-2025"], name: "Gourmet VIP", nameAr: "VIP ذواقة", description: "VIP access + chef's table experience", price: "50.000", totalInventory: 200, soldCount: 100, maxPerOrder: 4, sortOrder: 3, isActive: true },
];

await db.insert(ticketTiers).values(tierData).onDuplicateKeyUpdate({ set: { name: tierData[0].name } });
console.log("✅ Ticket tiers seeded");

// ─── Promo Codes ──────────────────────────────────────────────────────────────
const promoData = [
  { code: "OMAN2025", discountType: "percent", discountValue: "10", maxUses: 500, usedCount: 47, isActive: true },
  { code: "WELCOME20", discountType: "percent", discountValue: "20", maxUses: 100, usedCount: 23, isActive: true },
  { code: "SAVE5OMR", discountType: "fixed", discountValue: "5.000", maxUses: 200, usedCount: 12, isActive: true },
  { eventId: eventMap["neon-nights-festival-2025"], code: "NEON25", discountType: "percent", discountValue: "25", maxUses: 50, usedCount: 8, isActive: true },
];

await db.insert(promoCodes).values(promoData).onDuplicateKeyUpdate({ set: { code: promoData[0].code } });
console.log("✅ Promo codes seeded");

// ─── CMS Settings ─────────────────────────────────────────────────────────────
const cmsData = [
  { key: "hero_headline", value: "Oman's Premier Event Experience" },
  { key: "hero_headline_ar", value: "تجربة الفعاليات الأولى في عُمان" },
  { key: "hero_subtitle", value: "Discover and book the best events across Oman. Instant QR tickets, zero hassle." },
  { key: "hero_subtitle_ar", value: "اكتشف وأحجز أفضل الفعاليات في عُمان. تذاكر QR فورية، بدون متاعب." },
  { key: "social_proof_title", value: "Trusted by thousands of event-goers across Oman" },
  { key: "social_proof_title_ar", value: "موثوق به من قبل آلاف محبي الفعاليات في عُمان" },
  { key: "announcement_banner", value: "🎉 Neon Nights Festival 2025 — Limited VIP tickets remaining!" },
  { key: "announcement_banner_ar", value: "🎉 مهرجان ليالي النيون 2025 — تذاكر VIP محدودة متبقية!" },
  { key: "whatsapp_number", value: "96890000000" },
];

await db.insert(cmsSettings).values(cmsData).onDuplicateKeyUpdate({ set: { value: cmsData[0].value } });
console.log("✅ CMS settings seeded");

console.log("\n🎉 Database seeded successfully!");
await connection.end();
