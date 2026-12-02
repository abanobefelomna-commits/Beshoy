import { getPortfolioCatalog } from "@/lib/server/videos";

export const runtime = "nodejs";

export async function GET() {
  try {
    return Response.json(await getPortfolioCatalog(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Portfolio projects are not available yet." }, { status: 503 });
  }
}
