import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing. Add the Neon connection string to .env.local first.");
}

const sql = neon(databaseUrl);
const migrationsDirectory = new URL("../db/migrations/", import.meta.url);

await sql`CREATE TABLE IF NOT EXISTS schema_migrations (
  name text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
)`;

const files = (await readdir(fileURLToPath(migrationsDirectory)))
  .filter((name) => name.toLowerCase().endsWith(".sql"))
  .sort();

for (const file of files) {
  const alreadyApplied = await sql`SELECT 1 FROM schema_migrations WHERE name = ${file} LIMIT 1`;
  if (alreadyApplied.length) {
    console.log(`Already applied: ${file}`);
    continue;
  }

  const migration = await readFile(new URL(file, migrationsDirectory), "utf8");
  const statements = migration
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await sql.query(statement);
  }

  await sql`INSERT INTO schema_migrations (name) VALUES (${file}) ON CONFLICT (name) DO NOTHING`;
  console.log(`Applied: ${file}`);
}

console.log("Portfolio database schema is ready.");
