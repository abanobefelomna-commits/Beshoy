import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import { getStorage, VIDEO_BUCKET } from "@/lib/server/storage";
import { getVideoById } from "@/lib/server/videos";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const video = await getVideoById(id);
    if (!video || !video.is_published || !video.video_key) return new Response("Not found", { status: 404 });
    const result = await getStorage().send(new GetObjectCommand({
      Bucket: VIDEO_BUCKET,
      Key: video.video_key,
      ...(request.headers.get("range") ? { Range: request.headers.get("range")! } : {}),
    }));
    const headers = new Headers({
      "Content-Type": video.video_mime_type || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    });
    if (result.ContentLength !== undefined) headers.set("Content-Length", String(result.ContentLength));
    if (result.ContentRange) headers.set("Content-Range", result.ContentRange);
    const body = result.Body ? Readable.toWeb(result.Body as Readable) as ReadableStream : null;
    return new Response(body, { status: result.ContentRange ? 206 : 200, headers });
  } catch {
    return new Response("Video is not available", { status: 503 });
  }
}
