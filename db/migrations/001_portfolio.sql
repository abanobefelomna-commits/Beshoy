CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_sessions_expires_at_idx
  ON admin_sessions (expires_at);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  client_key_hash char(64) PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS portfolio_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(120) NOT NULL,
  category varchar(60) NOT NULL DEFAULT 'Cinematic',
  description varchar(1000) NOT NULL DEFAULT '',
  video_key text NOT NULL UNIQUE,
  video_mime_type text NOT NULL,
  video_size_bytes bigint NOT NULL,
  thumbnail_url text,
  duration_seconds integer,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS portfolio_videos_created_at_idx
  ON portfolio_videos (created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS portfolio_videos_one_featured_idx
  ON portfolio_videos (is_featured)
  WHERE is_featured = true;
