import { createConnection } from 'mysql2/promise';
import { config } from 'dotenv';
config();
const conn = await createConnection(process.env.DATABASE_URL);
const [rows] = await conn.execute('SELECT id, title, is_deal, deal_label, status FROM events WHERE is_deal = 1');
console.log('Deal events:', rows.length);
rows.forEach(r => console.log(r.id, r.title, r.deal_label, r.status));
await conn.end();
