/**
 * Update all event dates to future dates (relative to current date).
 * Events that are in the past get shifted forward to upcoming months.
 */
import { createConnection } from 'mysql2/promise';
import { config } from 'dotenv';
config();

const conn = await createConnection(process.env.DATABASE_URL);

// Today is June 5, 2026. Shift all events forward by ~2 months so they're in the future.
// We'll set them relative to "now" so the site always looks live.
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth(); // 0-indexed

// Helper: create a date N days from now
function daysFromNow(days) {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  // Set to 8 PM Oman time (UTC+4 = 16:00 UTC)
  d.setUTCHours(16, 0, 0, 0);
  return d;
}

const updates = [
  // Featured events (shown in hero)
  { id: 150002, date: daysFromNow(3),  endDate: daysFromNow(3),  title: 'FINNOVEX Oman 2026' },          // 3 days out
  { id: 120001, date: daysFromNow(0),  endDate: daysFromNow(0),  title: 'Secret Circle' },                // tonight
  { id: 90001,  date: daysFromNow(40), endDate: daysFromNow(40), title: 'Omani Fusion Fest 2026' },       // 40 days out

  // This Weekend picks (2–4 days out)
  { id: 150001, date: daysFromNow(2),  endDate: daysFromNow(2),  title: 'Bob Marley Birthday' },
  { id: 3,      date: daysFromNow(3),  endDate: daysFromNow(3),  title: 'Oman Family Fun Day' },
  { id: 2,      date: daysFromNow(4),  endDate: daysFromNow(4),  title: 'Jazz at the Marina' },
  { id: 30001,  date: daysFromNow(5),  endDate: daysFromNow(5),  title: 'Songkran Water Festival 2026' },

  // Happening soon (1–3 weeks out)
  { id: 7,      date: daysFromNow(7),  endDate: daysFromNow(7),  title: 'Weekend Rooftop Sessions' },
  { id: 4,      date: daysFromNow(10), endDate: daysFromNow(10), title: 'Comedy Night Muscat' },
  { id: 1,      date: daysFromNow(14), endDate: daysFromNow(14), title: 'Neon Nights Festival 2025' },
  { id: 6,      date: daysFromNow(18), endDate: daysFromNow(18), title: 'Muscat Food Festival 2025' },
  { id: 5,      date: daysFromNow(22), endDate: daysFromNow(22), title: 'Salalah Khareef Festival' },

  // Further out
  { id: 60001,  date: daysFromNow(35), endDate: daysFromNow(35), title: 'Moodi Alfarai — King of Nights' },
  { id: 150003, date: daysFromNow(45), endDate: daysFromNow(45), title: 'Sifah Beach Festival 2026' },
];

console.log(`Updating ${updates.length} events to future dates...`);
console.log(`Current date: ${now.toISOString()}`);

for (const ev of updates) {
  const dateStr = ev.date.toISOString().slice(0, 19).replace('T', ' ');
  const endDateStr = ev.endDate.toISOString().slice(0, 19).replace('T', ' ');
  await conn.execute(
    'UPDATE events SET date = ?, end_date = ?, updated_at = NOW() WHERE id = ?',
    [dateStr, endDateStr, ev.id]
  );
  console.log(`  ✓ ${ev.title} → ${dateStr}`);
}

// Also update is_weekend_pick for events that are now actually this weekend
const today = new Date(now);
today.setHours(0,0,0,0);
const dayOfWeek = today.getDay(); // 0=Sun, 5=Fri, 6=Sat
// Find next Friday
const daysToFriday = (5 - dayOfWeek + 7) % 7 || 7;
const friday = new Date(today);
friday.setDate(today.getDate() + daysToFriday);
const sunday = new Date(friday);
sunday.setDate(friday.getDate() + 2);
sunday.setHours(23, 59, 59, 999);

console.log(`\nThis weekend: ${friday.toDateString()} – ${sunday.toDateString()}`);

// Reset all weekend picks first
await conn.execute('UPDATE events SET is_weekend_pick = 0');

// Set weekend picks for events falling this Fri-Sun
const [weekendEvents] = await conn.execute(
  'SELECT id, title, date FROM events WHERE date >= ? AND date <= ?',
  [friday.toISOString().slice(0,19).replace('T',' '), sunday.toISOString().slice(0,19).replace('T',' ')]
);
for (const ev of weekendEvents) {
  await conn.execute('UPDATE events SET is_weekend_pick = 1 WHERE id = ?', [ev.id]);
  console.log(`  ✓ Weekend pick: ${ev.title}`);
}

// Verify
const [result] = await conn.execute(
  'SELECT id, title, DATE(date) as event_date, is_weekend_pick FROM events ORDER BY date ASC'
);
console.log('\nFinal event schedule:');
console.table(result.map(r => ({
  id: r.id,
  title: r.title.substring(0, 28),
  date: r.event_date,
  weekend: r.is_weekend_pick
})));

await conn.end();
console.log('\nDone!');
