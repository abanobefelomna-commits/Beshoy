import { createAdminSession, hashPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isSameOrigin, jsonError } from "@/lib/server/request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Request origin could not be verified.", 403);

  let body: { password?: string; confirmPassword?: string };
  try { body = await request.json(); } catch { return jsonError("Enter and confirm your password.", 400); }
  const password = body.password ?? "";
  if (typeof body.confirmPassword === "string" && body.confirmPassword !== password) {
    return jsonError("Those passwords do not match.", 400);
  }
  if (password.length < 12 || password.length > 128) return jsonError("Choose a password between 12 and 128 characters.", 400);

  try {
    const sql = getDb();
    const passwordHash = await hashPassword(password);
    const rows = await sql`INSERT INTO admin_users (username, password_hash)
      VALUES ('owner', ${passwordHash})
      ON CONFLICT (username) DO NOTHING
      RETURNING id`;
    if (!rows.length) return jsonError("Admin setup has already been completed. Sign in instead.", 409);
    await createAdminSession(String((rows[0] as { id: string }).id));
    return Response.json({ ok: true });
  } catch {
    return jsonError("Could not complete setup. Check the database migration and try again.", 503);
  }
}
