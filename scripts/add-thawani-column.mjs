import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const conn = await mysql.createConnection(process.env.DATABASE_URL);
try {
  await conn.execute("ALTER TABLE `orders` ADD COLUMN `thawani_session_id` varchar(255)");
  console.log("✓ Added thawani_session_id column to orders table");
} catch (err) {
  if (err.code === "ER_DUP_FIELDNAME") {
    console.log("✓ Column thawani_session_id already exists — skipping");
  } else {
    throw err;
  }
} finally {
  await conn.end();
}
