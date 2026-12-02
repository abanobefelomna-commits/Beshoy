import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import Busboy from "busboy";
import { Upload } from "@aws-sdk/lib-storage";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getCurrentAdmin } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isSameOrigin, jsonError } from "@/lib/server/request";
import { getStorage, VIDEO_BUCKET } from "@/lib/server/storage";
import { getAdminVideos, getVideoById, toAdminVideo } from "@/lib/server/videos";
import { parseBoolean, parseDisplayOrder, parseDurationSeconds, parseText, parseThumbnailUrl, parseYouTubeId } from "@/lib/server/video-input";
import { youtubeThumbnailUrl } from "@/lib/youtube";

export const runtime = "nodejs";

const MAX_VIDEO_BYTES = 5 * 1024 * 1024 * 1024;
const allowedExtensions: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};
const allowedFields = [
  "title",
  "category",
  "description",
  "duration",
  "thumbnailUrl",
  "featured",
  "published",
  "displayOrder",
  "clientName",
];

type UploadFields = Record<string, string>;

function readMultipartVideo(request: Request) {
  return new Promise<{ fields: UploadFields; key: string; mimeType: string; size: number }>((resolve, reject) => {
    if (!request.body) return reject(new Error("EMPTY_BODY"));
    let parser: ReturnType<typeof Busboy>;
    try {
      parser = Busboy({
        headers: Object.fromEntries(request.headers.entries()),
        limits: { fileSize: MAX_VIDEO_BYTES, files: 1, fields: 12, parts: 13, fieldSize: 2048 },
      });
    } catch { return reject(new Error("MULTIPART_REQUIRED")); }

    const fields: UploadFields = {};
    let key = "";
    let mimeType = "";
    let size = 0;
    let problem = "";
    let fileCount = 0;
    let uploadTask: Promise<void> | undefined;
    let uploadError: unknown;
    let upload: Upload | undefined;

    parser.on("field", (name, value, info) => {
      if (info.valueTruncated) problem = "A form field is too long.";
      if (allowedFields.includes(name)) fields[name] = value;
    });

    parser.on("file", (fieldName, file, info) => {
      fileCount += 1;
      if (fieldName !== "video" || fileCount !== 1) {
        problem = "Upload one video file at a time.";
        file.resume();
        return;
      }
      const filename = info.filename || "";
      const extension = filename.slice(filename.lastIndexOf(".")).toLowerCase();
      mimeType = allowedExtensions[extension] || "";
      if (!mimeType) {
        problem = "Use an MP4, WebM, or MOV video.";
        file.resume();
        return;
      }

      key = `videos/${randomUUID()}${extension}`;
      try {
        upload = new Upload({
          client: getStorage(),
          params: {
            Bucket: VIDEO_BUCKET,
            Key: key,
            Body: file,
            ContentType: mimeType,
            CacheControl: "private, max-age=0",
          },
          queueSize: 3,
          partSize: 16 * 1024 * 1024,
          leavePartsOnError: false,
        });
      } catch {
        problem = "Neon Object Storage is not configured.";
        file.resume();
        return;
      }
      file.on("data", (chunk: Buffer) => { size += chunk.length; });
      file.on("limit", () => { problem = "This video is larger than the 5 GB upload limit."; });
      uploadTask = upload.done().then(() => undefined).catch((error) => { uploadError = error; });
    });

    parser.on("filesLimit", () => { problem = "Upload one video file at a time."; });
    parser.on("fieldsLimit", () => { problem = "The upload form has too many fields."; });
    parser.on("partsLimit", () => { problem = "The upload form has too many parts."; });
    parser.on("error", (error) => {
      void upload?.abort();
      reject(error);
    });
    parser.on("close", () => {
      void (async () => {
        if (uploadTask) await uploadTask;
        if (uploadError) return reject(new Error("STORAGE_UPLOAD_FAILED"));
        if (problem) {
          if (key && uploadTask) await getStorage().send(new DeleteObjectCommand({ Bucket: VIDEO_BUCKET, Key: key })).catch(() => undefined);
          return reject(new Error(problem));
        }
        if (!key || !fileCount) return reject(new Error("VIDEO_REQUIRED"));
        resolve({ fields, key, mimeType, size });
      })();
    });

    Readable.fromWeb(request.body as unknown as NodeReadableStream).pipe(parser);
  });
}

async function insertVideo(values: {
  title: string;
  category: string;
  description: string;
  clientName: string | null;
  youtubeVideoId: string | null;
  videoKey: string | null;
  videoMimeType: string | null;
  videoSizeBytes: number | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  featured: boolean;
  published: boolean;
  displayOrder: number;
}) {
  const sql = getDb();
  const insert = sql`INSERT INTO portfolio_videos
    (title, category, description, client_name, youtube_video_id, video_key,
     video_mime_type, video_size_bytes, thumbnail_url, duration_seconds,
     is_featured, is_published, display_order)
    VALUES (${values.title}, ${values.category}, ${values.description},
      ${values.clientName}, ${values.youtubeVideoId}, ${values.videoKey},
      ${values.videoMimeType}, ${values.videoSizeBytes}, ${values.thumbnailUrl},
      ${values.durationSeconds}, ${values.featured}, ${values.published},
      ${values.displayOrder})
    RETURNING id::text`;

  const inserted = values.featured
    ? (await sql.transaction([
        sql`UPDATE portfolio_videos SET is_featured = false, updated_at = now() WHERE is_featured = true`,
        insert,
      ]))[1] as { id: string }[]
    : await insert as { id: string }[];

  const video = await getVideoById(inserted[0].id);
  return video ? toAdminVideo(video) : null;
}

async function createYouTubeProject(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Send the project as JSON.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Send the project as a JSON object.", 400);
  }
  const input = body as Record<string, unknown>;

  const title = parseText(input.title, 120, "Project title");
  if (!title.ok) return jsonError(title.error, 400);
  if (!title.value) return jsonError("Add a project title.", 400);

  const category = parseText(input.category, 60, "Category");
  if (!category.ok) return jsonError(category.error, 400);

  const description = parseText(input.description, 1000, "Description");
  if (!description.ok) return jsonError(description.error, 400);

  const client = parseText(input.clientName, 160, "Client");
  if (!client.ok) return jsonError(client.error, 400);

  const youtube = parseYouTubeId(input.youtubeUrl);
  if (!youtube.ok) return jsonError(youtube.error, 400);

  const thumbnail = parseThumbnailUrl(input.thumbnailUrl);
  if (!thumbnail.ok) return jsonError(thumbnail.error, 400);

  const duration = parseDurationSeconds(input.duration);
  if (!duration.ok) return jsonError(duration.error, 400);

  const displayOrder = parseDisplayOrder(input.displayOrder);
  if (!displayOrder.ok) return jsonError(displayOrder.error, 400);

  const featured = parseBoolean(input.featured, false);
  if (!featured.ok) return jsonError(featured.error, 400);

  const published = parseBoolean(input.published, true);
  if (!published.ok) return jsonError(published.error, 400);

  try {
    const video = await insertVideo({
      title: title.value,
      category: category.value || "Cinematic",
      description: description.value,
      clientName: client.value || null,
      youtubeVideoId: youtube.value,
      videoKey: null,
      videoMimeType: null,
      videoSizeBytes: null,
      thumbnailUrl: thumbnail.value || youtubeThumbnailUrl(youtube.value),
      durationSeconds: duration.value,
      featured: featured.value,
      published: published.value,
      displayOrder: displayOrder.value,
    });
    if (!video) throw new Error("INSERT_NOT_RETURNED");
    return Response.json({ video }, { status: 201 });
  } catch {
    return jsonError("The project could not be saved. Check the database migration.", 503);
  }
}

export async function GET() {
  try {
    if (!await getCurrentAdmin()) return jsonError("Sign in to view projects.", 401);
    return Response.json({ videos: await getAdminVideos() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return jsonError("Could not load projects. Check the database and migration.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  try {
    if (!await getCurrentAdmin()) return jsonError("Sign in before adding a project.", 401);
  } catch { return jsonError("The database is not ready.", 503); }

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return createYouTubeProject(request);
  }
  if (!contentType.includes("multipart/form-data")) {
    return jsonError("Send a YouTube link as JSON or upload a video file as multipart form data.", 415);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_VIDEO_BYTES + 1024 * 1024) return jsonError("This video is larger than the 5 GB upload limit.", 413);

  let uploaded: Awaited<ReturnType<typeof readMultipartVideo>>;
  try { uploaded = await readMultipartVideo(request); }
  catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "MULTIPART_REQUIRED") return jsonError("Choose a video file to upload.", 400);
    if (message === "EMPTY_BODY") return jsonError("Choose a video file to upload.", 400);
    if (message.includes("5 GB") || message.includes("Use an MP4") || message.includes("one video") || message.includes("form")) {
      return jsonError(message, message.includes("5 GB") ? 413 : 400);
    }
    return jsonError("The upload could not be completed. Check that Neon Object Storage is configured.", 503);
  }

  const title = parseText(uploaded.fields.title, 120, "Project title");
  const category = parseText(uploaded.fields.category, 60, "Category");
  const description = parseText(uploaded.fields.description, 1000, "Description");
  const client = parseText(uploaded.fields.clientName, 160, "Client");
  const duration = parseDurationSeconds(uploaded.fields.duration);
  const thumbnail = parseThumbnailUrl(uploaded.fields.thumbnailUrl);
  const displayOrder = parseDisplayOrder(uploaded.fields.displayOrder);
  const featured = parseBoolean(uploaded.fields.featured, false);
  const published = parseBoolean(uploaded.fields.published, true);

  const validationError = [
    !title.ok ? title.error : "",
    !title.ok || title.value ? "" : "Add a project title.",
    !category.ok ? category.error : "",
    !description.ok ? description.error : "",
    !client.ok ? client.error : "",
    !duration.ok ? duration.error : "",
    !thumbnail.ok ? thumbnail.error : "",
    !displayOrder.ok ? displayOrder.error : "",
    !featured.ok ? featured.error : "",
    !published.ok ? published.error : "",
  ].find(Boolean);

  if (validationError) {
    await getStorage().send(new DeleteObjectCommand({ Bucket: VIDEO_BUCKET, Key: uploaded.key })).catch(() => undefined);
    return jsonError(validationError, 400);
  }

  try {
    const video = await insertVideo({
      title: title.ok ? title.value : "",
      category: (category.ok && category.value) || "Cinematic",
      description: description.ok ? description.value : "",
      clientName: client.ok && client.value ? client.value : null,
      youtubeVideoId: null,
      videoKey: uploaded.key,
      videoMimeType: uploaded.mimeType,
      videoSizeBytes: uploaded.size,
      thumbnailUrl: thumbnail.ok ? thumbnail.value : null,
      durationSeconds: duration.ok ? duration.value : null,
      featured: featured.ok ? featured.value : false,
      published: published.ok ? published.value : true,
      displayOrder: displayOrder.ok ? displayOrder.value : 0,
    });
    if (!video) throw new Error("INSERT_NOT_RETURNED");
    return Response.json({ video }, { status: 201 });
  } catch {
    await getStorage().send(new DeleteObjectCommand({ Bucket: VIDEO_BUCKET, Key: uploaded.key })).catch(() => undefined);
    return jsonError("The video uploaded, but its record could not be saved. Check the database migration.", 503);
  }
}
