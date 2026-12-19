"use client";

import { useEffect, useRef, useState } from "react";
import { POSTER_THEMES } from "@/lib/themes";
import type { PosterData } from "@/types/lyrics";

interface PosterCanvasProps {
  poster: PosterData;
  onChange: (updated: PosterData) => void;
  posterRef: React.RefObject<HTMLDivElement | null>;
  isExporting?: boolean;
  activeLyricIndex?: number | null;
}

type EditableField =
  | { type: "genre" }
  | { type: "artist" }
  | { type: "title" }
  | { type: "lyric"; index: number }
  | { type: "track"; index: number }
  | null;

function splitTrackParts(raw: string): { title: string; duration: string | null } {
  const sepMatch = raw.match(/^(.*?)\s*[·•—-]\s*(\d{1,2}:\d{2})$/);
  if (sepMatch) {
    return { title: sepMatch[1].trim(), duration: sepMatch[2].trim() };
  }
  return { title: raw, duration: null };
}

export function PosterCanvas({
  poster,
  onChange,
  posterRef,
  isExporting = false,
  activeLyricIndex = null,
}: PosterCanvasProps) {
  const theme = POSTER_THEMES[poster.theme];
  const [editing, setEditing] = useState<EditableField>(null);
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const grainRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Generate a 128x128 monochrome noise tile Data URL directly onto the grain layer (avoids SVG #id URL lookups during PNG export)
    const layer = grainRef.current;
    if (!layer) return;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgData = ctx.createImageData(128, 128);
    const data = imgData.data;
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = seed & 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 28;
    }
    ctx.putImageData(imgData, 0, 0);
    layer.style.backgroundImage = `url(${canvas.toDataURL("image/png")})`;
    layer.style.backgroundRepeat = "repeat";
    layer.style.backgroundSize = "128px 128px";
  }, []);

  useEffect(() => {
    const updateScale = () => {
      const containerWidth = containerRef.current?.clientWidth ?? 360;
      // Base poster is 360x640; scale down cleanly on small screens, allow up to 1.05 on wide screens
      const targetScale = Math.min(1.06, Math.max(0.74, containerWidth / 360));
      setScale(Number(targetScale.toFixed(3)));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const isEditingField = (target: EditableField): boolean => {
    if (isExporting || !editing || !target) return false;
    if (editing.type !== target.type) return false;
    if (
      (editing.type === "lyric" && target.type === "lyric") ||
      (editing.type === "track" && target.type === "track")
    ) {
      return editing.index === target.index;
    }
    return true;
  };

  const editableHoverClass = isExporting
    ? ""
    : "rounded px-1 -mx-1 transition-colors hover:bg-white/10 cursor-text";

  return (
    <div
      ref={containerRef}
      className="w-full max-w-[382px] mx-auto flex justify-center"
    >
      <div
        style={{
          width: `${360 * scale}px`,
          height: `${640 * scale}px`,
        }}
        className="relative shrink-0"
      >
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            width: "360px",
            height: "640px",
          }}
        >
          {/* Actual 9:16 Export Target (360x640 * pixelRatio 3 = 1080x1920) */}
          <div
            ref={posterRef}
            className="relative w-[360px] h-[640px] overflow-hidden flex flex-col justify-between p-6 select-none shadow-2xl"
            style={{
              background: theme.background,
              color: theme.textPrimary,
            }}
          >
            {/* Atmospheric Glow */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: theme.glow }}
            />

            {/* Subtle analog film grain */}
            <div
              ref={grainRef}
              className="pointer-events-none absolute inset-0"
              style={{ opacity: theme.grainOpacity * 1.6 }}
            />

            {/* Subtle editorial frame line */}
            <div
              className="pointer-events-none absolute inset-3 border"
              style={{ borderColor: theme.border }}
            />

            {/* TOP BAR */}
            <header
              className="relative z-10 flex items-center justify-between gap-2 pb-2.5 border-b font-mono text-[9.5px] uppercase tracking-[0.2em]"
              style={{ borderColor: theme.border, color: theme.textSecondary }}
            >
              {isEditingField({ type: "genre" }) ? (
                <input
                  type="text"
                  autoFocus
                  maxLength={32}
                  value={poster.genreLabel}
                  onChange={(e) =>
                    onChange({ ...poster, genreLabel: e.target.value })
                  }
                  onBlur={() => setEditing(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === "Escape") setEditing(null);
                  }}
                  className="bg-transparent border-b outline-none font-mono text-[9.5px] uppercase tracking-[0.2em] w-44"
                  style={{
                    color: theme.textPrimary,
                    borderColor: theme.accent,
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => !isExporting && setEditing({ type: "genre" })}
                  className={`text-left uppercase ${editableHoverClass}`}
                  title="Click to edit genre"
                >
                  {poster.genreLabel || "INDIE FOLK"}
                </button>
              )}

              <span className="shrink-0 font-semibold">LP • 2026</span>
            </header>

            {/* CENTERPIECE: Album Sleeve + Vinyl + Title + Lyrics */}
            <section className="relative z-10 flex-1 flex flex-col justify-center py-1.5">
              {/* Minimalist Vinyl / Uploaded Photo Sleeve */}
              <div className="relative mx-auto w-[138px] h-[112px] flex items-center mb-2.5">
                {/* Peeking Vinyl Disc */}
                <div
                  className="absolute right-0 top-1/2 -translate-y-1/2 h-[96px] w-[96px] rounded-full flex items-center justify-center shadow-xl border"
                  style={{
                    backgroundColor: theme.vinylDisc,
                    borderColor: theme.vinylGroove,
                  }}
                >
                  <div
                    className="absolute inset-2 rounded-full border"
                    style={{ borderColor: theme.vinylGroove }}
                  />
                  <div
                    className="absolute inset-4.5 rounded-full border"
                    style={{ borderColor: theme.vinylGroove }}
                  />
                  <div
                    className="absolute inset-7 rounded-full border"
                    style={{ borderColor: theme.vinylGroove }}
                  />
                  <div
                    className="h-6 w-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <div
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: theme.vinylDisc }}
                    />
                  </div>
                </div>

                {/* Square Album Sleeve (Photo or Geometric Minimalist Art) */}
                <div
                  className="relative z-10 h-[106px] w-[106px] overflow-hidden border shadow-2xl flex flex-col justify-between p-2"
                  style={{
                    borderColor: theme.border,
                    backgroundColor: theme.cardSurface,
                  }}
                >
                  {poster.photoDataUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={poster.photoDataUrl}
                        alt="Year memory cover"
                        className="absolute inset-0 h-full w-full object-cover"
                        style={{ filter: theme.photoFilter }}
                      />
                      <div
                        className="absolute inset-0"
                        style={{ background: theme.photoOverlay }}
                      />
                      <div className="relative z-10 flex justify-between items-center font-mono text-[7px] uppercase tracking-[0.18em] text-white/90">
                        <span>SIDE A</span>
                        <span>26</span>
                      </div>
                      <div className="relative z-10 font-serif italic text-xs text-white/95 truncate">
                        {poster.artistName}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Geometric minimalist album cover art */}
                      <div
                        className="absolute -right-6 -bottom-6 h-24 w-24 rounded-full opacity-35"
                        style={{ backgroundColor: theme.accent }}
                      />
                      <div
                        className="absolute left-3 top-7 h-14 w-14 rounded-full border opacity-50"
                        style={{ borderColor: theme.accent }}
                      />
                      <div className="relative z-10 flex justify-between items-center font-mono text-[7px] uppercase tracking-[0.2em]"
                        style={{ color: theme.textSecondary }}
                      >
                        <span>SIDE A</span>
                        <span>33 RPM</span>
                      </div>
                      <div className="relative z-10">
                        <div
                          className="h-[1px] w-7 mb-1.5"
                          style={{ backgroundColor: theme.accent }}
                        />
                        <p
                          className="font-mono text-[7.5px] uppercase tracking-[0.18em]"
                          style={{ color: theme.textPrimary }}
                        >
                          ORIGINAL PRESSING
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Artist Name */}
              <div className="text-center mb-1">
                {isEditingField({ type: "artist" }) ? (
                  <input
                    type="text"
                    autoFocus
                    maxLength={40}
                    value={poster.artistName}
                    onChange={(e) =>
                      onChange({ ...poster, artistName: e.target.value })
                    }
                    onBlur={() => setEditing(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape")
                        setEditing(null);
                    }}
                    className="bg-transparent border-b outline-none text-center font-mono text-[10px] uppercase tracking-[0.24em] w-56"
                    style={{
                      color: theme.textPrimary,
                      borderColor: theme.accent,
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => !isExporting && setEditing({ type: "artist" })}
                    className={`font-mono text-[10px] uppercase tracking-[0.24em] ${editableHoverClass}`}
                    style={{ color: theme.textSecondary }}
                    title="Click to edit artist name"
                  >
                    {poster.artistName || "LISTENER"}
                  </button>
                )}
              </div>

              {/* Album Title */}
              <div className="text-center mb-2.5 px-2">
                {isEditingField({ type: "title" }) ? (
                  <input
                    type="text"
                    autoFocus
                    maxLength={48}
                    value={poster.albumTitle}
                    onChange={(e) =>
                      onChange({ ...poster, albumTitle: e.target.value })
                    }
                    onBlur={() => setEditing(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape")
                        setEditing(null);
                    }}
                    className="bg-transparent border-b outline-none text-center font-display text-[30px] leading-[1.06] tracking-[0.02em] w-full"
                    style={{
                      color: theme.textPrimary,
                      borderColor: theme.accent,
                    }}
                  />
                ) : (
                  <h1
                    onClick={() => !isExporting && setEditing({ type: "title" })}
                    className={`font-display text-[31px] leading-[1.06] tracking-[0.02em] ${editableHoverClass}`}
                    style={{ color: theme.textPrimary }}
                    title="Click to edit album title"
                  >
                    {poster.albumTitle}
                  </h1>
                )}
              </div>

              {/* 4-Line Poetic Chorus */}
              <div
                className="mx-auto w-full rounded-xl px-3.5 py-2 border space-y-1 text-center"
                style={{
                  backgroundColor: theme.cardSurface,
                  borderColor: theme.border,
                }}
              >
                {poster.lyrics.map((line, index) => (
                  <div key={index}>
                    {isEditingField({ type: "lyric", index }) ? (
                      <textarea
                        autoFocus
                        rows={2}
                        maxLength={95}
                        value={line}
                        onChange={(e) => {
                          const nextLyrics = [...poster.lyrics];
                          nextLyrics[index] = e.target.value;
                          onChange({ ...poster, lyrics: nextLyrics });
                        }}
                        onBlur={() => setEditing(null)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            setEditing(null);
                          }
                          if (e.key === "Escape") setEditing(null);
                        }}
                        className="w-full bg-transparent border-b outline-none text-center font-lyrics text-[15px] leading-[1.28] resize-none"
                        style={{
                          color: theme.textPrimary,
                          borderColor: theme.accent,
                        }}
                      />
                    ) : (
                      <p
                        onClick={() =>
                          !isExporting && setEditing({ type: "lyric", index })
                        }
                        className={`font-lyrics text-[15px] leading-[1.28] transition-all duration-300 ${editableHoverClass}`}
                        style={{
                          color:
                            !isExporting && activeLyricIndex === index
                              ? theme.accent
                              : theme.textPrimary,
                          opacity:
                            !isExporting &&
                            activeLyricIndex !== null &&
                            activeLyricIndex !== index
                              ? 0.55
                              : 1,
                          transform:
                            !isExporting && activeLyricIndex === index
                              ? "scale(1.03)"
                              : "scale(1)",
                        }}
                        title="Click to edit lyric line"
                      >
                        {line}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* BOTTOM SECTION: 3-Item Tracklist + Watermark */}
            <footer className="relative z-10 pt-1">
              <div
                className="flex items-center justify-between text-[8.5px] font-mono uppercase tracking-[0.22em] pb-1 mb-1.5 border-b"
                style={{
                  borderColor: theme.border,
                  color: theme.textSecondary,
                }}
              >
                <span>TRACKLIST</span>
                <span>03 TRACKS</span>
              </div>

              <div className="space-y-1 mb-2">
                {poster.tracklist.map((track, index) => {
                  const { title, duration } = splitTrackParts(track);
                  return (
                    <div key={index}>
                      {isEditingField({ type: "track", index }) ? (
                        <input
                          type="text"
                          autoFocus
                          maxLength={64}
                          value={track}
                          onChange={(e) => {
                            const nextTracks = [...poster.tracklist];
                            nextTracks[index] = e.target.value;
                            onChange({ ...poster, tracklist: nextTracks });
                          }}
                          onBlur={() => setEditing(null)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === "Escape")
                              setEditing(null);
                          }}
                          className="w-full bg-transparent border-b outline-none font-mono text-[10.5px] tracking-wide"
                          style={{
                            color: theme.textPrimary,
                            borderColor: theme.accent,
                          }}
                        />
                      ) : (
                        <div
                          onClick={() =>
                            !isExporting && setEditing({ type: "track", index })
                          }
                          className={`flex items-baseline justify-between gap-2 ${editableHoverClass}`}
                          title="Click to edit track"
                        >
                          <span
                            className="truncate font-display text-[13px] tracking-[0.03em]"
                            style={{ color: theme.textPrimary }}
                          >
                            {title}
                          </span>
                          {duration && (
                            <span
                              className="shrink-0 font-mono text-[10.5px] tabular-nums"
                              style={{ color: theme.textSecondary }}
                            >
                              {duration}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                className="pt-2 border-t flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.22em]"
                style={{
                  borderColor: theme.border,
                  color: theme.textSecondary,
                }}
              >
                <span>YEAR IN LYRICS • 2026</span>
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: theme.accent }}
                />
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
