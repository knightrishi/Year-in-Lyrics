"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  Check,
  Copy,
  Disc3,
  Download,
  ImagePlus,
  Loader2,
  Mic,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import { useAudio } from "@/components/AudioProvider";
import { PosterCanvas } from "@/components/PosterCanvas";
import { POSTER_THEMES, THEME_LIST } from "@/lib/themes";
import type { GenreOption, MoodOption, PosterData, ThemeId } from "@/types/lyrics";

interface PosterStudioProps {
  poster: PosterData;
  mood: MoodOption;
  genre: GenreOption;
  onUpdatePoster: (updated: PosterData) => void;
  onRegenerate: () => Promise<void>;
  onStartOver: () => void;
  isRegenerating: boolean;
}

async function readAndCompressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const maxDim = 1080;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PosterStudio({
  poster,
  mood,
  genre,
  onUpdatePoster,
  onRegenerate,
  onStartOver,
  isRegenerating,
}: PosterStudioProps) {
  const posterRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const {
    isSinging,
    isLoadingVoice,
    voiceError,
    activeLyricIndex,
    voices,
    selectedVoiceId,
    setSelectedVoiceId,
    sing,
    stopSinging,
  } = useAudio();

  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2800);
  };

  const handleDownloadPng = async () => {
    if (!posterRef.current || isExporting) return;
    setIsExporting(true);

    try {
      // Wait for web fonts and a paint cycle so active edit inputs close cleanly
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 80));

      const dataUrl = await toPng(posterRef.current, {
        width: 360,
        height: 640,
        pixelRatio: 3,
        cacheBust: true,
      });

      const safeName = (poster.artistName || "year-in-lyrics")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const link = document.createElement("a");
      link.download = `year-in-lyrics-${safeName || "2026"}-1080x1920.png`;
      link.href = dataUrl;
      link.click();

      showToast("Saved 1080×1920 PNG for Stories & Status");
    } catch {
      showToast("Export failed — please try again");
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyLyrics = async () => {
    const formatted = [
      `${poster.albumTitle} — ${poster.artistName}`,
      `${poster.genreLabel} • LP 2026`,
      "",
      ...poster.lyrics,
      "",
      "Tracklist:",
      ...poster.tracklist,
      "",
      "Made with Year in Lyrics • 2026",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      showToast("Lyrics & tracklist copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Could not copy automatically");
    }
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const dataUrl = await readAndCompressPhoto(file);
      onUpdatePoster({ ...poster, photoDataUrl: dataUrl });
      showToast("Cover photo updated");
    } catch {
      showToast("Could not load that image");
    }
  };

  const activeTheme = POSTER_THEMES[poster.theme];

  return (
    <div className="min-h-screen w-full bg-[#0B0A0C] text-[#F5F1EB] relative">
      {/* Subtle ambient background glow matching selected poster theme */}
      <div
        className="pointer-events-none fixed inset-0 opacity-30 transition-all duration-700"
        style={{ background: activeTheme.glow }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#F5F1EB] text-[#0B0A0C] text-xs sm:text-sm font-medium shadow-2xl flex items-center gap-2 animate-fade-up"
        >
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <Disc3 className="h-4 w-4 text-[#E7B57E]" />
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-stone-200">
            Year in Lyrics
          </span>
        </div>

        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-mono uppercase tracking-wider bg-white/[0.06] hover:bg-white/[0.12] text-stone-200 border border-white/10 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Start Over
        </button>
      </header>

      {/* Main Studio Grid */}
      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-24 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: 9:16 Poster Preview */}
        <section className="lg:col-span-6 flex flex-col items-center">
          <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-mono text-stone-300">
            <Pencil className="h-3 w-3 text-[#E7B57E]" />
            <span>Click any text on the poster to edit directly</span>
          </div>

          <div className="w-full flex justify-center">
            <div className="rounded-2xl p-2 sm:p-3 bg-white/[0.03] border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
              <PosterCanvas
                poster={poster}
                onChange={onUpdatePoster}
                posterRef={posterRef}
                isExporting={isExporting}
                activeLyricIndex={activeLyricIndex}
              />
            </div>
          </div>

          <p className="mt-3 text-[11px] font-mono uppercase tracking-[0.18em] text-stone-500">
            9:16 Story Format • Exports at 1080 × 1920 px
          </p>
        </section>

        {/* Right: Controls, Theme Switcher, Actions */}
        <aside className="lg:col-span-6 space-y-6 lg:sticky lg:top-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E7B57E]">
              Master Pressing Ready
            </p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-[0.02em] text-[#FAF6F0] mt-1">
              {poster.albumTitle}
            </h2>
            <p className="text-sm text-stone-400 mt-1.5 leading-relaxed">
              Switch themes live, remix the lyrics, or click any line on the
              poster to fine-tune the words before exporting.
            </p>
          </div>

          {/* Neural Voice Performance Card */}
          <div className="rounded-2xl border border-[#E7B57E]/25 bg-gradient-to-br from-[#E7B57E]/[0.09] via-white/[0.03] to-transparent p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 border ${
                    isSinging
                      ? "bg-[#E7B57E] text-[#0B0A0C] border-[#E7B57E]"
                      : "bg-white/[0.06] text-[#E7B57E] border-white/15"
                  }`}
                >
                  {isLoadingVoice ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#E7B57E]">
                    {isLoadingVoice
                      ? "Generating Neural Vocal…"
                      : isSinging
                      ? "Now Performing"
                      : "Neural Vocal Preview"}
                  </p>
                  <p className="text-xs text-stone-300 truncate mt-0.5">
                    {isSinging && activeLyricIndex !== null
                      ? `Line ${activeLyricIndex + 1} of ${poster.lyrics.length} • ${genre}`
                      : `Free Microsoft Neural voice matched to ${mood.toLowerCase()}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (isSinging || isLoadingVoice) {
                    stopSinging();
                  } else {
                    sing({
                      lines: poster.lyrics,
                      genre,
                      mood,
                      force: true,
                    });
                  }
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium shrink-0 transition-all cursor-pointer ${
                  isSinging || isLoadingVoice
                    ? "bg-white/15 hover:bg-white/25 text-white border border-white/20"
                    : "bg-[#E7B57E] hover:bg-[#f0c593] text-[#0B0A0C] shadow-lg"
                }`}
              >
                {isSinging || isLoadingVoice ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" />
                    Perform Lyrics
                  </>
                )}
              </button>
            </div>

            {voiceError && (
              <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-400/20 rounded-xl px-3 py-2">
                {voiceError}
              </p>
            )}

            {/* Active line progress indicators */}
            <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
              {poster.lyrics.map((_, idx) => {
                const isActive = isSinging && activeLyricIndex === idx;
                const isDone =
                  isSinging && activeLyricIndex !== null && idx < activeLyricIndex;
                return (
                  <div
                    key={idx}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      isActive
                        ? "bg-[#E7B57E]"
                        : isDone
                        ? "bg-[#E7B57E]/50"
                        : "bg-white/10"
                    }`}
                  />
                );
              })}
            </div>

            {voices.length > 0 && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <label
                  htmlFor="vocal-voice-select"
                  className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone-400 shrink-0"
                >
                  Neural Voice
                </label>
                <select
                  id="vocal-voice-select"
                  value={selectedVoiceId}
                  onChange={(e) => setSelectedVoiceId(e.target.value)}
                  className="min-w-0 flex-1 max-w-[240px] rounded-xl bg-[#0B0A0C]/80 border border-white/15 px-3 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-[#E7B57E] cursor-pointer truncate"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} — {v.style}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Primary Export & Sharing Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="sm:col-span-2 inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#F5F1EB] hover:bg-white text-[#0B0A0C] font-medium text-sm sm:text-base shadow-xl transition-all cursor-pointer disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {isExporting ? "Rendering 1080×1920 PNG…" : "Download Poster (PNG)"}
            </button>

            <button
              type="button"
              onClick={handleCopyLyrics}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-stone-100 text-sm font-medium transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? "Copied!" : "Copy Lyrics"}
            </button>

            <button
              type="button"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-stone-100 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRegenerating ? "animate-spin" : ""}`}
              />
              {isRegenerating ? "Remixing…" : "Regenerate Lyrics"}
            </button>
          </div>

          {/* Live Theme Switcher */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-300">
                Poster Aesthetic
              </span>
              <span className="text-xs text-stone-400">{activeTheme.name}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {THEME_LIST.map((theme) => {
                const selected = poster.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() =>
                      onUpdatePoster({
                        ...poster,
                        theme: theme.id as ThemeId,
                      })
                    }
                    className={`rounded-xl p-3 border text-left transition-all cursor-pointer ${
                      selected
                        ? "border-white bg-white/10 ring-1 ring-white/30"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1">
                        {theme.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-3.5 w-3.5 rounded-full border border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-[#E7B57E]" />
                      )}
                    </div>
                    <p className="font-serif italic text-lg leading-tight text-stone-100">
                      {theme.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cover Photo Quick Swap */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex items-center justify-between gap-4">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
            />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-300">
                Cover Artwork
              </p>
              <p className="text-xs text-stone-400 mt-1">
                {poster.photoDataUrl
                  ? "Using your duotone photo on the sleeve"
                  : "Using minimalist vinyl pressing artwork"}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs text-stone-100 transition-colors cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {poster.photoDataUrl ? "Swap" : "Add Photo"}
              </button>
              {poster.photoDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePoster({ ...poster, photoDataUrl: null })
                  }
                  aria-label="Remove cover photo"
                  className="p-2 rounded-full bg-red-500/15 hover:bg-red-500/25 text-red-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
