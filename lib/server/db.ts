import "server-only";
import { neon } from "@neondatabase/serverless";

export class ConfigurationError extends Error {}

export function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new ConfigurationError("DATABASE_URL is not configured.");
  }
  return neon(connectionString);
}
