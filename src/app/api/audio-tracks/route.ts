import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import {
  GENRE_AUDIO_SLUGS,
  TRACK_DISPLAY_NAMES,
  type AudioTrackManifest,
} from "@/lib/voices";
import type { GenreOption } from "@/types/lyrics";

const AUDIO_EXTENSIONS = new Set([".mp3", ".wav", ".ogg", ".m4a", ".webm"]);

function formatTrackLabel(filename: string): string {
  const base = path.parse(filename).name.toLowerCase();
  if (TRACK_DISPLAY_NAMES[base]) return TRACK_DISPLAY_NAMES[base];
  return path
    .parse(filename)
    .name.replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function pickTrackForGenre(
  files: string[],
  genre: GenreOption
): string | null {
  if (files.length === 0) return null;

  const slugs = GENRE_AUDIO_SLUGS[genre];
  for (const slug of slugs) {
    const match = files.find((file) => {
      const base = path.parse(file).name.toLowerCase();
      return base === slug || base.includes(slug);
    });
    if (match) return `/audio/${encodeURIComponent(match)}`;
  }

  // Prefer explicit background/piano-strings track if present
  const fallback =
    files.find((file) => {
      const base = path.parse(file).name.toLowerCase();
      return (
        base === "piano-strings" ||
        base === "background" ||
        base === "ambient" ||
        base === "soundtrack" ||
        base === "theme"
      );
    }) ?? files[0];

  return `/audio/${encodeURIComponent(fallback)}`;
}

export async function GET() {
  const audioDir = path.join(process.cwd(), "public", "audio");
  let files: string[] = [];

  try {
    const entries = await fs.readdir(audioDir, { withFileTypes: true });
    files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => AUDIO_EXTENSIONS.has(path.extname(name).toLowerCase()))
      .sort((a, b) => a.localeCompare(b));
  } catch {
    files = [];
  }

  const tracks = files.map((file) => `/audio/${encodeURIComponent(file)}`);
  const trackItems = files.map((file) => ({
    url: `/audio/${encodeURIComponent(file)}`,
    label: formatTrackLabel(file),
  }));

  const manifest: AudioTrackManifest = {
    tracks,
    trackItems,
    byGenre: {
      "Indie Folk": pickTrackForGenre(files, "Indie Folk"),
      "Lo-Fi Hip-Hop": pickTrackForGenre(files, "Lo-Fi Hip-Hop"),
      "80s Synth-Pop": pickTrackForGenre(files, "80s Synth-Pop"),
      "Midnight R&B": pickTrackForGenre(files, "Midnight R&B"),
      "Alternative Rock": pickTrackForGenre(files, "Alternative Rock"),
    },
  };

  return NextResponse.json(manifest, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
