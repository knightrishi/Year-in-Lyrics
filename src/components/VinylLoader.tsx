"use client";

import { useEffect, useState } from "react";
import { POSTER_THEMES } from "@/lib/themes";
import type { ThemeId } from "@/types/lyrics";

const STATUS_LINES = [
  "Spinning your 2026 memories onto wax…",
  "Composing a 4-line chorus from your year…",
  "Sequencing Side A track durations…",
  "Pressing liner notes & film grain…",
];

interface VinylLoaderProps {
  artistName: string;
  genre: string;
  themeId: ThemeId;
}

export function VinylLoader({ artistName, genre, themeId }: VinylLoaderProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const theme = POSTER_THEMES[themeId];

  useEffect(() => {
    const id = window.setInterval(() => {
      setLineIndex((prev) => (prev + 1) % STATUS_LINES.length);
    }, 850);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="min-h-[82vh] w-full flex flex-col items-center justify-center px-6 py-12 text-center animate-fade-up">
      <div className="relative mb-8 flex items-center justify-center">
        {/* Ambient halo */}
        <div
          className="absolute h-56 w-56 rounded-full blur-3xl opacity-45 transition-all duration-700"
          style={{ background: theme.accent }}
        />

        {/* Spinning vinyl disc */}
        <div
          className="relative h-44 w-44 rounded-full shadow-2xl animate-vinyl-spin flex items-center justify-center border border-white/15"
          style={{
            background: `radial-gradient(circle, ${theme.vinylDisc} 30%, #151418 52%, ${theme.vinylDisc} 72%, #1d1b22 100%)`,
          }}
        >
          {/* Vinyl grooves */}
          <div className="absolute inset-3 rounded-full border border-white/10" />
          <div className="absolute inset-6 rounded-full border border-white/10" />
          <div className="absolute inset-9 rounded-full border border-white/10" />
          <div className="absolute inset-12 rounded-full border border-white/10" />

          {/* Center label */}
          <div
            className="relative h-16 w-16 rounded-full flex flex-col items-center justify-center shadow-inner border border-black/20"
            style={{ backgroundColor: theme.accent, color: theme.accentContrast }}
          >
            <span className="font-mono text-[8px] tracking-[0.2em] uppercase font-semibold">
              LP • 26
            </span>
            <span className="font-serif italic text-xs leading-tight max-w-[46px] truncate">
              {artistName || "You"}
            </span>
            <span className="mt-0.5 h-2 w-2 rounded-full bg-[#0B0A0C]" />
          </div>
        </div>
      </div>

      {/* Equalizer bars */}
      <div
        className="mb-5 flex items-end justify-center gap-1.5 h-6"
        aria-hidden="true"
      >
        {[0, 0.18, 0.35, 0.12, 0.28].map((delay, idx) => (
          <span
            key={idx}
            className="w-1 rounded-full animate-eq-bar"
            style={{
              height: "22px",
              animationDelay: `${delay}s`,
              backgroundColor: theme.accent,
            }}
          />
        ))}
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-stone-400 mb-2">
        {genre} • Side A
      </p>
      <h2 className="font-serif italic text-3xl sm:text-4xl text-stone-100 mb-3">
        Pressing your poster
      </h2>
      <p
        key={lineIndex}
        className="text-sm text-stone-300/90 max-w-xs animate-fade-up"
      >
        {STATUS_LINES[lineIndex]}
      </p>
    </div>
  );
}
