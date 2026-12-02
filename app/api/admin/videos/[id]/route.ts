import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getCurrentAdmin } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isSameOrigin, jsonError } from "@/lib/server/request";
import { getStorage, VIDEO_BUCKET } from "@/lib/server/storage";
import { getVideoById, toAdminVideo } from "@/lib/server/videos";
import { parseBoolean, parseDisplayOrder, parseDurationSeconds, parseText, parseThumbnailUrl, parseYouTubeId } from "@/lib/server/video-input";
import { youtubeThumbnailUrl } from "@/lib/youtube";

export const runtime = "nodejs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type UpdateValue = string | number | boolean | null;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return jsonError("Request origin could not be verified.", 403);

  try {
    if (!await getCurrentAdmin()) return jsonError("Sign in before editing a project.", 401);
  } catch { return jsonError("The database is not ready.", 503); }

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return jsonError("Project not found.", 404);

  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Send the changes as JSON.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Send the changes as a JSON object.", 400);
  }
  const input = body as Record<string, unknown>;

  try {
    const existing = await getVideoById(id);
    if (!existing) return jsonError("Project not found.", 404);

    const assignments: string[] = [];
    const values: UpdateValue[] = [];
    const add = (column: string, value: UpdateValue, cast = "") => {
      values.push(value);
      assignments.push(`${column} = $${values.length}${cast}`);
    };

    let featuredChange: boolean | undefined;
    let publishedChange: boolean | undefined;
    let newYouTubeId: string | null = null;

    if (Object.hasOwn(input, "title")) {
      const parsed = parseText(input.title, 120, "Project title");
      if (!parsed.ok) return jsonError(parsed.error, 400);
      if (!parsed.value) return jsonError("Add a project title.", 400);
      add("title", parsed.value);
    }

    if (Object.hasOwn(input, "category")) {
      const parsed = parseText(input.category, 60, "Category");
      if (!parsed.ok) return jsonError(parsed.error, 400);
      add("category", parsed.value || "Cinematic");
    }

    if (Object.hasOwn(input, "description")) {
      const parsed = parseText(input.description, 1000, "Description");
      if (!parsed.ok) return jsonError(parsed.error, 400);
      add("description", parsed.value);
    }

    if (Object.hasOwn(input, "clientName")) {
      const parsed = parseText(input.clientName, 160, "Client");
      if (!parsed.ok) return jsonError(parsed.error, 400);
      add("client_name", parsed.value || null);
    }

    if (Object.hasOwn(input, "duration")) {
      const parsed = parseDurationSeconds(input.duration);
      if (!parsed.ok) return jsonError(parsed.error, 400);
      add("duration_seconds", parsed.value);
    }

    if (Object.hasOwn(input, "displayOrder")) {
      const parsed = parseDisplayOrder(input.displayOrder);
      if (!parsed.ok) return jsonError(parsed.error, 400);
      add("display_order", parsed.value);
    }

    if (Object.hasOwn(input, "published")) {
      const parsed = parseBoolean(input.published, existing.is_published);
      if (!parsed.ok) return jsonError(parsed.error, 400);
      publishedChange = parsed.value;
      add("is_published", parsed.value);
    }

    if (Object.hasOwn(input, "featured")) {
      const parsed = parseBoolean(input.featured, existing.is_featured);
      if (!parsed.ok) return jsonError(parsed.error, 400);
      featuredChange = parsed.value;
      add("is_featured", parsed.value);
    }

    if (publishedChange === false && !Object.hasOwn(input, "featured")) {
      featuredChange = false;
      add("is_featured", false);
    }

    if (featuredChange === true && publishedChange === false) {
      return jsonError("Unpublish the project before removing it from the featured slot.", 400);
    }

    if (Object.hasOwn(input, "youtubeUrl")) {
      if (existing.video_key) {
        return jsonError("This project uses an uploaded video file, so its YouTube link cannot be changed.", 400);
      }
      const parsed = parseYouTubeId(input.youtubeUrl);
      if (!parsed.ok) return jsonError(parsed.error, 400);
      newYouTubeId = parsed.value;
      add("youtube_video_id", parsed.value);
      if (!Object.hasOwn(input, "thumbnailUrl")) {
        add("thumbnail_url", youtubeThumbnailUrl(parsed.value));
      }
    }

    if (Object.hasOwn(input, "thumbnailUrl")) {
      const parsed = parseThumbnailUrl(input.thumbnailUrl);
      if (!parsed.ok) return jsonError(parsed.error, 400);
      const youtubeId = newYouTubeId ?? existing.youtube_video_id;
      add("thumbnail_url", parsed.value || (youtubeId ? youtubeThumbnailUrl(youtubeId) : null));
    }

    if (!assignments.length) return jsonError("No supported changes were sent.", 400);

    const sql = getDb();
    values.push(id);
    const update = sql.query(
      `UPDATE portfolio_videos
       SET ${assignments.join(", ")}, updated_at = now()
       WHERE id = $${values.length}::uuid
       RETURNING id::text`,
      values,
    );

    let rows: { id: string }[];
    if (featuredChange === true) {
      const results = await sql.transaction([
        sql`UPDATE portfolio_videos SET is_featured = false, updated_at = now()
            WHERE is_featured = true AND id <> ${id}::uuid`,
        update,
      ]);
      rows = results[1] as { id: string }[];
    } else {
      rows = await update as { id: string }[];
    }

    if (!rows.length) return jsonError("Project not found.", 404);
    const video = await getVideoById(id);
    return Response.json({ video: video ? toAdminVideo(video) : null });
  } catch {
    return jsonError("The project could not be updated. Check the database and try again.", 503);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  try {
    if (!await getCurrentAdmin()) return jsonError("Sign in before deleting a project.", 401);
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) return jsonError("Project not found.", 404);

    const sql = getDb();
    const rows = await sql`DELETE FROM portfolio_videos WHERE id = ${id}::uuid RETURNING video_key`;
    if (!rows.length) return jsonError("Project not found.", 404);

    const videoKey = (rows[0] as { video_key: string | null }).video_key;
    if (videoKey) {
      try {
        await getStorage().send(new DeleteObjectCommand({ Bucket: VIDEO_BUCKET, Key: videoKey }));
      } catch {
        // The database record is the source of truth. A stale storage object can be cleaned up later.
      }
    }
    return Response.json({ ok: true });
  } catch {
    return jsonError("Could not delete this project right now.", 503);
  }
}
