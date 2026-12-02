-- Extend portfolio projects with YouTube, publishing, ordering, and client metadata.
-- This migration is safe to run on a database that already contains uploaded videos.

ALTER TABLE portfolio_videos
  ADD COLUMN IF NOT EXISTS youtube_video_id varchar(11),
  ADD COLUMN IF NOT EXISTS client_name varchar(160),
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE portfolio_videos ALTER COLUMN video_key DROP NOT NULL;
ALTER TABLE portfolio_videos ALTER COLUMN video_mime_type DROP NOT NULL;
ALTER TABLE portfolio_videos ALTER COLUMN video_size_bytes DROP NOT NULL;

ALTER TABLE portfolio_videos DROP CONSTRAINT IF EXISTS portfolio_videos_media_check;
ALTER TABLE portfolio_videos ADD CONSTRAINT portfolio_videos_media_check CHECK (
  (youtube_video_id IS NOT NULL AND video_key IS NULL)
  OR (youtube_video_id IS NULL AND video_key IS NOT NULL)
);

ALTER TABLE portfolio_videos DROP CONSTRAINT IF EXISTS portfolio_videos_youtube_id_check;
ALTER TABLE portfolio_videos ADD CONSTRAINT portfolio_videos_youtube_id_check CHECK (
  youtube_video_id IS NULL OR youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'
);

ALTER TABLE portfolio_videos DROP CONSTRAINT IF EXISTS portfolio_videos_display_order_check;
ALTER TABLE portfolio_videos ADD CONSTRAINT portfolio_videos_display_order_check CHECK (
  display_order >= 0 AND display_order <= 100000
);

CREATE INDEX IF NOT EXISTS portfolio_videos_published_order_idx
  ON portfolio_videos (is_published, display_order ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS portfolio_videos_youtube_id_idx
  ON portfolio_videos (youtube_video_id)
  WHERE youtube_video_id IS NOT NULL;
