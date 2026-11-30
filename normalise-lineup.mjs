/**
 * One-time migration: convert plain-string artist_lineup entries to {name, role} objects.
 * Run with: node normalise-lineup.mjs
 */
import { createConnection } from '/home/ubuntu/oman-events/node_modules/.pnpm/mysql2@3.15.1/node_modules/mysql2/promise.js';

const conn = await createConnection(process.env.DATABASE_URL);
const [rows] = await conn.execute(
  'SELECT id, slug, CAST(artist_lineup AS CHAR) as al FROM events WHERE artist_lineup IS NOT NULL AND artist_lineup != "null" AND artist_lineup != "[]"'
);

let updated = 0;
for (const row of rows) {
  let al;
  try { al = JSON.parse(row.al); } catch { continue; }
  if (!Array.isArray(al) || al.length === 0) continue;
  // Skip rows that are already objects
  if (typeof al[0] === 'object' && al[0] !== null) {
    console.log(`Skip id=${row.id} (already objects)`);
    continue;
  }
  const normalised = al.map(entry => ({ name: String(entry), role: '' }));
  await conn.execute(
    'UPDATE events SET artist_lineup = ? WHERE id = ?',
    [JSON.stringify(normalised), row.id]
  );
  console.log(`Updated id=${row.id} slug=${row.slug}: ${al.length} entries → objects`);
  updated++;
}
await conn.end();
console.log(`\nDone. ${updated} rows updated.`);
