import { getCurrentAdmin } from "@/lib/server/auth";
import { getDatabaseUrl, getDb } from "@/lib/server/db";

export const runtime = "nodejs";

export async function GET() {
  if (!getDatabaseUrl()) {
    return Response.json({ error: "Database connection string (DATABASE_URL) is not configured on this environment.", code: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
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
      return Response.json({ setupRequired: true, authenticated: false, storageConfigured });
    }

    const admin = await getCurrentAdmin();
    return Response.json({ setupRequired: false, authenticated: Boolean(admin), storageConfigured });
  } catch {
    return Response.json({ error: "The database is not ready. Check DATABASE_URL and run the portfolio migration.", code: "DATABASE_NOT_READY" }, { status: 503 });
  }
}
