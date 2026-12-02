import "server-only";
import { parseYouTubeUrl } from "@/lib/youtube";

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function parseText(value: unknown, maxLength: number, label: string): ParseResult<string> {
  if (value === undefined || value === null) return { ok: true, value: "" };
  if (typeof value !== "string") return { ok: false, error: `${label} must be text.` };
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${label} must be ${maxLength} characters or fewer.` };
  }
  return { ok: true, value: trimmed };
}

export function parseDurationSeconds(value: unknown): ParseResult<number | null> {
  if (value === undefined || value === null || value === "") return { ok: true, value: null };
  if (typeof value !== "string") {
    return { ok: false, error: "Duration must use minutes:seconds, such as 03:24." };
  }
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  const match = trimmed.match(/^(\d{1,4}):([0-5]\d)$/);
  if (!match) {
    return { ok: false, error: "Duration must use minutes:seconds, such as 03:24." };
  }
  return { ok: true, value: Number(match[1]) * 60 + Number(match[2]) };
}

export function parseThumbnailUrl(value: unknown): ParseResult<string | null> {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== "string") {
    return { ok: false, error: "Thumbnail URL must start with https:// or http://." };
  }
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > 2048) return { ok: false, error: "Thumbnail URL is too long." };
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { ok: false, error: "Thumbnail URL must start with https:// or http://." };
    }
    return { ok: true, value: url.toString() };
  } catch {
    return { ok: false, error: "Thumbnail URL must start with https:// or http://." };
  }
}

export function parseDisplayOrder(value: unknown): ParseResult<number> {
  if (value === undefined || value === null || value === "") return { ok: true, value: 0 };
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 100000) {
    return { ok: false, error: "Display order must be a whole number from 0 to 100000." };
  }
  return { ok: true, value: number };
}

export function parseBoolean(value: unknown, fallback: boolean): ParseResult<boolean> {
  if (value === undefined || value === null || value === "") return { ok: true, value: fallback };
  if (typeof value === "boolean") return { ok: true, value };
  if (value === "true") return { ok: true, value: true };
  if (value === "false") return { ok: true, value: false };
  return { ok: false, error: "Invalid true/false value." };
}

export function parseYouTubeId(value: unknown): ParseResult<string> {
  if (typeof value !== "string" || !value.trim()) {
    return { ok: false, error: "Paste a valid YouTube video link." };
  }
  const video = parseYouTubeUrl(value);
  if (!video) {
    return { ok: false, error: "Paste a valid YouTube watch, youtu.be, shorts, or embed link." };
  }
  return { ok: true, value: video.id };
}
