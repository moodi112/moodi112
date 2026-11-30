import { createConnection } from 'mysql2/promise';
import { config } from 'dotenv';
config();

const conn = await createConnection(process.env.DATABASE_URL);
const [rows] = await conn.execute(
  'SELECT id, title, DATE(date) as event_date, status, is_featured, is_weekend_pick, is_deal FROM events ORDER BY date ASC'
);
console.table(rows.map(r => ({
  id: r.id,
  title: r.title.substring(0,28),
  date: r.event_date,
  status: r.status,
  featured: r.is_featured,
  weekend: r.is_weekend_pick,
  deal: r.is_deal
})));
await conn.end();
