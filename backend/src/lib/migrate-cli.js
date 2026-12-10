import { migrateDatabase } from "./migrate.js";
import { pool } from "./db.js";

try {
  await migrateDatabase();
} finally {
  await pool.end();
}
