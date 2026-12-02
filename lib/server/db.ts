import "server-only";
import { neon } from "@neondatabase/serverless";

export class ConfigurationError extends Error {}

export function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ""
  );
}

export function getDb() {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    throw new ConfigurationError("DATABASE_URL is not configured.");
  }
  return neon(connectionString);
}
