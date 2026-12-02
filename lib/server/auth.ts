import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "./db";

const scrypt = promisify(nodeScrypt);
const SESSION_COOKIE = "bz_admin_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 12;

export type Admin = { id: string; username: string };

export function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, encodedKey] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !encodedKey) return false;
  const expected = Buffer.from(encodedKey, "base64url");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function createAdminSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_SECONDS * 1000);
  const sql = getDb();
  await sql`DELETE FROM admin_sessions WHERE expires_at <= now()`;
  await sql`INSERT INTO admin_sessions (token_hash, admin_id, expires_at)
    VALUES (${hashSessionToken(token)}, ${adminId}, ${expiresAt.toISOString()})`;
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_LIFETIME_SECONDS,
  });
}

export async function getCurrentAdmin(): Promise<Admin | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const sql = getDb();
  const rows = await sql`SELECT admins.id, admins.username
    FROM admin_sessions AS sessions
    JOIN admin_users AS admins ON admins.id = sessions.admin_id
    WHERE sessions.token_hash = ${hashSessionToken(token)}
      AND sessions.expires_at > now()
    LIMIT 1`;
  return (rows[0] as Admin | undefined) ?? null;
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  try {
    if (token) {
      const sql = getDb();
      await sql`DELETE FROM admin_sessions WHERE token_hash = ${hashSessionToken(token)}`;
    }
  } finally {
    cookieStore.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  }
}
