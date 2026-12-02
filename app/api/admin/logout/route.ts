import { clearAdminSession } from "@/lib/server/auth";
import { isSameOrigin, jsonError } from "@/lib/server/request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  try {
    await clearAdminSession();
    return Response.json({ ok: true });
  } catch {
    return jsonError("Could not sign out right now.", 503);
  }
}
