import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";

const migrationDirectory = fileURLToPath(new URL("../../db/migrations/", import.meta.url));

async function hasExistingSchema(client) {
  const result = await client.query(`
    SELECT
      to_regclass('public."User"') IS NOT NULL AS users,
      to_regclass('public."Shop"') IS NOT NULL AS shops,
      to_regclass('public."Product"') IS NOT NULL AS products,
      to_regclass('public."Order"') IS NOT NULL AS orders
  `);
  return Object.values(result.rows[0]).every(Boolean);
}

export async function migrateDatabase() {
  const client = await pool.connect();
  let locked = false;
  try {
    await client.query("SELECT pg_advisory_lock($1)", [740001]);
    locked = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.app_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const files = (await readdir(migrationDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    const appliedResult = await client.query("SELECT id FROM public.app_migrations");
    const applied = new Set(appliedResult.rows.map((row) => row.id));

    if (files.length > 0 && applied.size === 0 && await hasExistingSchema(client)) {
      await client.query(
        "INSERT INTO public.app_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING",
        [files[0]],
      );
      applied.add(files[0]);
      console.log("Existing PostgreSQL schema detected; recorded migration baseline.");
    }

    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await readFile(path.join(migrationDirectory, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO public.app_migrations (id) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`Applied database migration ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    if (locked) await client.query("SELECT pg_advisory_unlock($1)", [740001]);
    client.release();
  }
}
