import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { config } from "dotenv";
import { events, ticketTiers } from "../drizzle/schema.ts";
import { eq } from "drizzle-orm";

config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

// Calculate this Friday (Oman weekend is Fri-Sat)
const now = new Date();
const dayOfWeek = now.getDay();
const daysUntilFriday = (5 - dayOfWeek + 7) % 7 || 7; // next Friday
const friday = new Date(now);
friday.setDate(now.getDate() + daysUntilFriday);
friday.setHours(21, 0, 0, 0); // 9 PM

const saturday = new Date(friday);
saturday.setDate(friday.getDate() + 1);
saturday.setHours(20, 0, 0, 0); // 8 PM

console.log(`Adding weekend events for: ${friday.toDateString()} and ${saturday.toDateString()}`);

// Check if weekend events already exist
const existing = await db.select().from(events).where(eq(events.slug, "weekend-rooftop-sessions")).limit(1);
if (existing.length > 0) {
  // Update the date
  await db.update(events).set({ date: friday }).where(eq(events.slug, "weekend-rooftop-sessions"));
  console.log("✅ Updated Weekend Rooftop Sessions date to this Friday");
} else {
  // Insert new weekend event
  const [venue] = await db.select().from(events).limit(1);
  const venueId = 2; // Muscat Festival Grounds

  const [result] = await db.insert(events).values({
    title: "Weekend Rooftop Sessions",
    titleAr: "جلسات السطح في نهاية الأسبوع",
    slug: "weekend-rooftop-sessions",
    tagline: "Sunset vibes, live beats, city views.",
    taglineAr: "أجواء الغروب، موسيقى حية، إطلالات المدينة.",
    description: "Join us for an unforgettable evening of live DJ sets, craft cocktails, and panoramic Muscat views from the rooftop. The perfect way to kick off your weekend.",
    category: "Nightlife",
    categories: JSON.stringify(["Nightlife", "Music"]),
    city: "Muscat",
    venueId,
    date: friday,
    doorsOpen: "20:00",
    endDate: new Date(friday.getTime() + 4 * 60 * 60 * 1000),
    imageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&q=80",
    galleryUrls: JSON.stringify([
      "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&q=80",
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80",
    ]),
    artistLineup: JSON.stringify(["DJ Seba", "Nour Al-Khalij", "Special Guest"]),
    schedule: JSON.stringify([
      { time: "19:00", act: "Doors Open" },
      { time: "20:00", act: "DJ Seba" },
      { time: "22:00", act: "Nour Al-Khalij" },
      { time: "00:00", act: "Special Guest" },
    ]),
    faqs: JSON.stringify([
      { q: "Is there a dress code?", a: "Smart casual. No sportswear." },
      { q: "Age limit?", a: "21+ only." },
    ]),
    status: "upcoming",
    isFeatured: false,
    totalCapacity: 300,
    ticketsSold: 180,
    organizerName: "Oman Events Co.",
    organizerContact: "+968 9000 0001",
    dressCode: "Smart Casual",
    agePolicy: "21+ only",
    refundPolicy: "No refunds within 24 hours of event.",
    language: "en",
    tags: JSON.stringify(["nightlife", "rooftop", "dj", "weekend"]),
  });
  console.log("✅ Created Weekend Rooftop Sessions event");

  // Add ticket tiers
  const eventId = result[0]?.insertId ?? result?.insertId;
  await db.insert(ticketTiers).values([
    {
      eventId,
      name: "General",
      nameAr: "عام",
      description: "General admission with access to all areas",
      price: "12.000",
      totalQuantity: 200,
      soldQuantity: 150,
      maxPerOrder: 6,
      isActive: true,
      sortOrder: 1,
    },
    {
      eventId,
      name: "VIP",
      nameAr: "VIP",
      description: "VIP area with dedicated bar and lounge seating",
      price: "35.000",
      totalQuantity: 100,
      soldQuantity: 30,
      maxPerOrder: 4,
      isActive: true,
      sortOrder: 2,
    },
  ]);
  console.log("✅ Added ticket tiers");
}

await connection.end();
console.log("🎉 Weekend event ready!");
