import { getCurrentAdmin } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";

export const runtime = "nodejs";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json({ error: "Add DATABASE_URL to .env.local, then run the database migration.", code: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const sql = getDb();
    const storageConfigured = Boolean(
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_REGION,
    );
    const rows = await sql`SELECT count(*)::int AS count FROM admin_users`;
    const adminCount = Number((rows[0] as { count: number }).count);
    if (adminCount === 0) {
      if (!process.env.ADMIN_SETUP_TOKEN || process.env.ADMIN_SETUP_TOKEN.length < 32) {
        return Response.json({ error: "Set ADMIN_SETUP_TOKEN to a random value with at least 32 characters before first setup.", code: "SETUP_TOKEN_NOT_CONFIGURED" }, { status: 503 });
      }
      return Response.json({ setupRequired: true, authenticated: false, storageConfigured });
    }

    const admin = await getCurrentAdmin();
    return Response.json({ setupRequired: false, authenticated: Boolean(admin), storageConfigured });
  } catch {
    return Response.json({ error: "The database is not ready. Check DATABASE_URL and run the portfolio migration.", code: "DATABASE_NOT_READY" }, { status: 503 });
  }
}
