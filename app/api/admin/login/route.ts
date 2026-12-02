import { createHash } from "node:crypto";
import { createAdminSession, verifyPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isSameOrigin, jsonError } from "@/lib/server/request";

export const runtime = "nodejs";

function clientKeyHash(request: Request) {
  const address = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const pepper = process.env.ADMIN_SETUP_TOKEN || process.env.DATABASE_URL || "admin-login-rate-limit";
  return createHash("sha256").update(pepper).update("\0").update(address).digest("hex");
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  let body: { password?: string };
  try { body = await request.json(); } catch { return jsonError("Enter the admin password.", 400); }
  if (!body.password || body.password.length > 128) return jsonError("Enter a password up to 128 characters.", 400);

  try {
    const sql = getDb();
    const key = clientKeyHash(request);
    const limits = await sql`INSERT INTO admin_login_attempts (client_key_hash, attempts, window_started_at)
      VALUES (${key}, 1, now())
      ON CONFLICT (client_key_hash) DO UPDATE SET
        attempts = CASE
          WHEN admin_login_attempts.window_started_at <= now() - interval '15 minutes' THEN 1
          ELSE admin_login_attempts.attempts + 1
        END,
        window_started_at = CASE
          WHEN admin_login_attempts.window_started_at <= now() - interval '15 minutes' THEN now()
          ELSE admin_login_attempts.window_started_at
        END,
        updated_at = now()
      RETURNING attempts`;
    if (Number((limits[0] as { attempts: number }).attempts) > 5) {
      return jsonError("Too many sign-in attempts. Wait 15 minutes and try again.", 429);
    }
    await sql`DELETE FROM admin_login_attempts WHERE window_started_at < now() - interval '1 day'`;
    const rows = await sql`SELECT id, password_hash FROM admin_users WHERE username = 'owner' LIMIT 1`;
    const owner = rows[0] as { id: string; password_hash: string } | undefined;
    const valid = owner ? await verifyPassword(body.password ?? "", owner.password_hash) : false;
    if (!owner || !valid) {
      return jsonError("That password did not match.", 401);
    }

    await sql`DELETE FROM admin_login_attempts WHERE client_key_hash = ${key}`;
    await createAdminSession(owner.id);
    return Response.json({ ok: true });
  } catch {
    return jsonError("Sign-in is unavailable until the database is configured.", 503);
  }
}
