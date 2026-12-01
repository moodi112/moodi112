/**
 * Apply pending database migrations (drizzle/*.sql) using runtime
 * dependencies only, so it works in the production image.
 * Usage: node scripts/migrate.mjs   (reads DATABASE_URL)
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const connection = await mysql.createConnection(url);
try {
  await migrate(drizzle(connection), { migrationsFolder: "drizzle" });
  console.log("Migrations applied");
} finally {
  await connection.end();
}
