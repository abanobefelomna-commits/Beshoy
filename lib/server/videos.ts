import "server-only";
import { projects, type Project } from "@/data/portfolio";
import { youtubeThumbnailUrl } from "@/lib/youtube";
import { getDb } from "./db";

export type VideoRow = {
  id: string;
  title: string;
  category: string;
  description: string;
  video_key: string | null;
  video_mime_type: string | null;
  video_size_bytes: number | string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  client_name: string | null;
  youtube_video_id: string | null;
  created_at: string;
  updated_at: string;
};

const videoColumns = `id::text, title, category, description, video_key,
  video_mime_type, video_size_bytes, thumbnail_url, duration_seconds,
  is_featured, is_published, display_order, client_name, youtube_video_id,
  created_at, updated_at`;

const categoryIcons: Record<string, Project["icon"]> = {
  Cinematic: "camera",
  Commercial: "cart",
  Fashion: "heart",
  Music: "music",
  Travel: "plane",
  Product: "cart",
  Storytelling: "star",
  Creative: "bolt",
};

export function formatDuration(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds)) return "--:--";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function toPublicVideo(row: VideoRow): Project & { id: string; description: string; featured: boolean } {
  const id = String(row.id);
  const thumbnail = row.thumbnail_url
    || (row.youtube_video_id ? youtubeThumbnailUrl(row.youtube_video_id) : null);

  return {
    id,
    title: row.title,
    category: row.category,
    duration: formatDuration(row.duration_seconds),
    image: thumbnail || projects[0].image,
    icon: categoryIcons[row.category] || "camera",
    videoUrl: row.video_key ? `/api/videos/${id}/file` : undefined,
    youtubeId: row.youtube_video_id || undefined,
    client: row.client_name || undefined,
    description: row.description,
    featured: row.is_featured,
    published: row.is_published,
    displayOrder: row.display_order,
  };
}

export function toAdminVideo(row: VideoRow) {
  return {
    ...toPublicVideo(row),
    source: row.youtube_video_id ? "youtube" as const : "upload" as const,
    youtubeVideoId: row.youtube_video_id,
    thumbnailUrl: row.thumbnail_url,
    clientName: row.client_name,
    published: row.is_published,
    displayOrder: row.display_order,
    fileSizeBytes: row.video_size_bytes === null ? null : Number(row.video_size_bytes),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getVideoById(id: string) {
  const sql = getDb();
  const rows = await sql`SELECT ${sql.unsafe(videoColumns)}
    FROM portfolio_videos WHERE id = ${id}::uuid LIMIT 1`;
  return (rows[0] as VideoRow | undefined) ?? null;
}

export async function getPortfolioVideos() {
  const sql = getDb();
  const rows = await sql`SELECT ${sql.unsafe(videoColumns)}
    FROM portfolio_videos
    WHERE is_published = true
    ORDER BY is_featured DESC, display_order ASC, created_at DESC`;
  return (rows as unknown as VideoRow[]).map(toPublicVideo);
}

export async function getPortfolioCatalog() {
  const sql = getDb();
  const [rows, counts] = await Promise.all([
    sql`SELECT ${sql.unsafe(videoColumns)}
      FROM portfolio_videos
      WHERE is_published = true
      ORDER BY is_featured DESC, display_order ASC, created_at DESC`,
    sql`SELECT count(*)::int AS total FROM portfolio_videos`,
  ]);
  return {
    videos: (rows as unknown as VideoRow[]).map(toPublicVideo),
    hasProjects: Number((counts[0] as { total: number }).total) > 0,
  };
}

export async function getAdminVideos() {
  const sql = getDb();
  const rows = await sql`SELECT ${sql.unsafe(videoColumns)}
    FROM portfolio_videos
    ORDER BY display_order ASC, created_at DESC`;
  return rows.map((row) => toAdminVideo(row as VideoRow));
}
