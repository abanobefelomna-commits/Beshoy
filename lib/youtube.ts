const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export type ParsedYouTubeVideo = {
  id: string;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
};

export function youtubeThumbnailUrl(videoId: string) {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

/**
 * Accepts a YouTube video id or the common public URL formats:
 * watch URLs, youtu.be links, shorts, live, embed, and nocookie embeds.
 */
export function parseYouTubeUrl(input: string): ParsedYouTubeVideo | null {
  const raw = input.trim();
  if (!raw) return null;

  if (YOUTUBE_ID_PATTERN.test(raw)) {
    return buildParsedVideo(raw);
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  let id = "";

  if (host === "youtu.be") {
    id = url.pathname.split("/").filter(Boolean)[0] || "";
  } else if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      id = url.searchParams.get("v") || "";
    } else {
      const parts = url.pathname.split("/").filter(Boolean);
      if (["embed", "shorts", "live", "v"].includes(parts[0] || "")) {
        id = parts[1] || "";
      }
    }
  }

  return YOUTUBE_ID_PATTERN.test(id) ? buildParsedVideo(id) : null;
}

function buildParsedVideo(id: string): ParsedYouTubeVideo {
  return {
    id,
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    thumbnailUrl: youtubeThumbnailUrl(id),
  };
}
