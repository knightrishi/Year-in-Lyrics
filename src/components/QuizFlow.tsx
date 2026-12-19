"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Disc3,
  ImagePlus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAudio } from "@/components/AudioProvider";
import {
  GENRE_OPTIONS,
  MOOD_OPTIONS,
  POSTER_THEMES,
  THEME_LIST,
} from "@/lib/themes";
import type { GenreOption, MoodOption, QuizInput, ThemeId } from "@/types/lyrics";

interface QuizFlowProps {
  initialData: QuizInput;
  onComplete: (data: QuizInput) => void;
}

const TOTAL_STEPS = 8;

const STEP_META = [
  { label: "Artist", prompt: "Who is starring on the sleeve?" },
  { label: "Mood", prompt: "What was the emotional temperature of 2026?" },
  { label: "Genre", prompt: "Pick the soundtrack genre of your year." },
  { label: "Plot Twist", prompt: "What was the biggest unexpected turn this year?" },
  { label: "Highlight", prompt: "What is a moment or win you want to keep forever?" },
  { label: "Struggle", prompt: "What challenged you the most?" },
  { label: "Aesthetic", prompt: "Choose your poster pressing." },
  { label: "Cover Photo", prompt: "Optional: blend one photo from your year." },
];

const TWIST_SUGGESTIONS = [
  "Moved to a new city alone",
  "Changed careers mid-year",
  "Met someone who changed everything",
  "Started over from scratch",
];

const HIGHLIGHT_SUGGESTIONS = [
  "Late-night drive laughing until 2 AM",
  "Finally launching my own project",
  "Watching the sunrise after a long trip",
  "A quiet dinner with my favorite people",
];

const STRUGGLE_SUGGESTIONS = [
  "Learning to slow down without guilt",
  "Outgrowing people I thought were forever",
  "Finding my footing through uncertainty",
  "Balancing ambition with rest",
];

async function resizeImageToDataUrl(file: File): Promise<string> {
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

export function QuizFlow({ initialData, onComplete }: QuizFlowProps) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<QuizInput>(initialData);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { setTrackVibe } = useAudio();

  useEffect(() => {
    setTrackVibe(form.genre, form.mood);
  }, [form.genre, form.mood, setTrackVibe]);

  const activeTheme = POSTER_THEMES[form.theme];
  const progressPercent = ((step + 1) / TOTAL_STEPS) * 100;

  const canAdvance = (() => {
    if (step === 0) return form.name.trim().length > 0;
    if (step === 3) return form.plotTwist.trim().length > 0;
    if (step === 4) return form.highlight.trim().length > 0;
    if (step === 5) return form.struggle.trim().length > 0;
    return true;
  })();

  const handleNext = () => {
    if (!canAdvance) return;
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete(form);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && canAdvance) {
      e.preventDefault();
      handleNext();
    }
  };

  const handlePhotoFile = async (file: File | undefined | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select a PNG, JPG, or WebP image.");
      return;
    }
    setPhotoError(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setForm((prev) => ({ ...prev, photoDataUrl: dataUrl }));
    } catch {
      setPhotoError("Couldn't process that image. Try another photo.");
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Editorial Rail / Desktop Split Screen */}
      <aside className="lg:col-span-5 relative overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10 px-6 py-6 sm:px-10 lg:py-12 flex flex-col justify-between bg-[#110F14]">
        <div
          className="pointer-events-none absolute inset-0 opacity-40 transition-all duration-700"
          style={{ background: activeTheme.glow }}
        />
        <div className="pointer-events-none absolute inset-0 film-grain opacity-25" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-stone-300">
              <Disc3 className="h-4 w-4 text-[#E7B57E]" />
              <span>Year in Lyrics</span>
            </div>
            <span className="font-mono text-[11px] tracking-[0.18em] text-stone-400">
              EDITION 2026
            </span>
          </div>

          <div className="mt-6 lg:mt-10">
            <h1 className="font-serif italic text-3xl sm:text-4xl lg:text-5xl text-[#FAF6F0] leading-[1.05]">
              Press your 2026 into a 9:16 song poster.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-300/80 max-w-md leading-relaxed">
              Seven quick prompts plus an optional cover photo. An original
              4-line chorus, a three-track story, and a print-ready vinyl
              poster—no login required.
            </p>
          </div>
        </div>

        {/* Live Mini Sleeve Preview (desktop) */}
        <div className="relative z-10 hidden lg:block my-8">
          <div
            className="rounded-2xl p-5 border transition-all duration-500 shadow-2xl relative overflow-hidden"
            style={{
              background: activeTheme.background,
              borderColor: activeTheme.border,
              color: activeTheme.textPrimary,
            }}
          >
            <div className="pointer-events-none absolute inset-0 film-grain opacity-20" />
            <div className="relative z-10 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] pb-3 border-b"
              style={{ borderColor: activeTheme.border, color: activeTheme.textSecondary }}
            >
              <span>{form.genre}</span>
              <span>LP • 2026</span>
            </div>

            <div className="relative z-10 mt-4 flex items-center gap-4">
              <div
                className="h-16 w-16 shrink-0 rounded-lg overflow-hidden border flex items-center justify-center relative"
                style={{
                  borderColor: activeTheme.border,
                  backgroundColor: activeTheme.cardSurface,
                }}
              >
                {form.photoDataUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.photoDataUrl}
                      alt="Uploaded year memory preview"
                      className="h-full w-full object-cover"
                      style={{ filter: activeTheme.photoFilter }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: activeTheme.photoOverlay }}
                    />
                  </>
                ) : (
                  <div
                    className="h-10 w-10 rounded-full border flex items-center justify-center"
                    style={{
                      backgroundColor: activeTheme.vinylDisc,
                      borderColor: activeTheme.vinylGroove,
                    }}
                  >
                    <div
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: activeTheme.accent }}
                    />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p
                  className="font-mono text-[10px] uppercase tracking-[0.2em] truncate"
                  style={{ color: activeTheme.textSecondary }}
                >
                  {form.name.trim() ? `BY ${form.name.trim()}` : "BY YOUR NAME"}
                </p>
                <p className="font-serif italic text-2xl leading-tight truncate mt-0.5">
                  {form.mood} Side A
                </p>
                <p
                  className="text-xs mt-1 truncate"
                  style={{ color: activeTheme.textSecondary }}
                >
                  {activeTheme.name}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop step breadcrumbs */}
        <div className="relative z-10 hidden lg:flex flex-wrap gap-2">
          {STEP_META.map((item, index) => {
            const isCurrent = index === step;
            const isDone = index < step;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (index <= step) setStep(index);
                }}
                disabled={index > step}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono tracking-wider uppercase transition-all ${
                  isCurrent
                    ? "bg-[#F5F1EB] text-[#0B0A0C] font-semibold"
                    : isDone
                    ? "bg-white/10 text-stone-200 hover:bg-white/20 cursor-pointer"
                    : "bg-white/5 text-stone-500 cursor-default"
                }`}
              >
                {index + 1}. {item.label}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Interactive Question Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-5 pt-6 pb-24 sm:px-10 sm:pt-10 sm:pb-24 lg:px-16 lg:py-12 bg-[#0B0A0C]">
        {/* Top Progress Bar */}
        <div className="w-full max-w-xl mx-auto">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.2em] text-stone-400 mb-3">
            <span>
              Step {String(step + 1).padStart(2, "0")} /{" "}
              {String(TOTAL_STEPS).padStart(2, "0")}
            </span>
            <span>{STEP_META[step].label}</span>
          </div>
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: activeTheme.accent,
              }}
            />
          </div>
        </div>

        {/* Active Step Card */}
        <div
          key={step}
          className="w-full max-w-xl mx-auto my-8 sm:my-10 animate-fade-up"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E7B57E] mb-2">
            {STEP_META[step].label}
          </p>
          <h2 className="font-serif italic text-3xl sm:text-4xl text-[#FAF6F0] leading-tight mb-6">
            {STEP_META[step].prompt}
          </h2>

          {/* Step 1: Name */}
          {step === 0 && (
            <div className="space-y-4">
              <label htmlFor="artist-name" className="sr-only">
                Artist or User Name
              </label>
              <input
                id="artist-name"
                type="text"
                autoFocus
                maxLength={40}
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                onKeyDown={handleKeyDown}
                placeholder="e.g., Aarav, Maya, Elena…"
                className="w-full rounded-2xl bg-white/[0.04] border border-white/15 px-5 py-4 text-lg sm:text-xl text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E7B57E] focus:ring-2 focus:ring-[#E7B57E]/25 transition-all"
              />
              <p className="text-xs text-stone-400">
                Appears as the recording artist on your 9:16 vinyl sleeve.
              </p>
            </div>
          )}

          {/* Step 2: Mood */}
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MOOD_OPTIONS.map((mood) => {
                const selected = form.mood === mood.value;
                return (
                  <button
                    key={mood.value}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        mood: mood.value as MoodOption,
                      }));
                    }}
                    className={`group text-left rounded-2xl p-4 border transition-all duration-200 cursor-pointer ${
                      selected
                        ? "bg-white/10 border-[#E7B57E] shadow-lg"
                        : "bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif italic text-2xl text-stone-100">
                        {mood.value}
                      </span>
                      <span
                        className="h-3 w-3 rounded-full shrink-0 transition-transform group-hover:scale-110"
                        style={{ backgroundColor: mood.accent }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                      {mood.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 3: Genre */}
          {step === 2 && (
            <div className="flex flex-wrap gap-3">
              {GENRE_OPTIONS.map((genre) => {
                const selected = form.genre === genre.value;
                return (
                  <button
                    key={genre.value}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        genre: genre.value as GenreOption,
                      }))
                    }
                    className={`rounded-full px-5 py-3 border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      selected
                        ? "bg-[#F5F1EB] text-[#0B0A0C] border-[#F5F1EB] shadow-md"
                        : "bg-white/[0.04] text-stone-200 border-white/15 hover:border-white/35 hover:bg-white/[0.08]"
                    }`}
                  >
                    <span className="font-medium text-sm sm:text-base">
                      {genre.value}
                    </span>
                    <span
                      className={`text-[11px] font-mono ${
                        selected ? "text-stone-700" : "text-stone-400"
                      }`}
                    >
                      {genre.bpm}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 4: Plot Twist */}
          {step === 3 && (
            <div className="space-y-4">
              <textarea
                autoFocus
                rows={3}
                maxLength={140}
                value={form.plotTwist}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, plotTwist: e.target.value }))
                }
                onKeyDown={handleKeyDown}
                placeholder="e.g., Booked a one-way flight in October…"
                className="w-full rounded-2xl bg-white/[0.04] border border-white/15 px-5 py-4 text-base sm:text-lg text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E7B57E] focus:ring-2 focus:ring-[#E7B57E]/25 transition-all resize-none"
              />
              <div className="flex flex-wrap gap-2">
                {TWIST_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, plotTwist: item }))
                    }
                    className="text-xs px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 5: Highlight */}
          {step === 4 && (
            <div className="space-y-4">
              <textarea
                autoFocus
                rows={3}
                maxLength={140}
                value={form.highlight}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, highlight: e.target.value }))
                }
                onKeyDown={handleKeyDown}
                placeholder="e.g., Rooftop dinner with everyone I love…"
                className="w-full rounded-2xl bg-white/[0.04] border border-white/15 px-5 py-4 text-base sm:text-lg text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E7B57E] focus:ring-2 focus:ring-[#E7B57E]/25 transition-all resize-none"
              />
              <div className="flex flex-wrap gap-2">
                {HIGHLIGHT_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, highlight: item }))
                    }
                    className="text-xs px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 6: Struggle */}
          {step === 5 && (
            <div className="space-y-4">
              <textarea
                autoFocus
                rows={3}
                maxLength={140}
                value={form.struggle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, struggle: e.target.value }))
                }
                onKeyDown={handleKeyDown}
                placeholder="e.g., Letting go of plans that no longer fit…"
                className="w-full rounded-2xl bg-white/[0.04] border border-white/15 px-5 py-4 text-base sm:text-lg text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E7B57E] focus:ring-2 focus:ring-[#E7B57E]/25 transition-all resize-none"
              />
              <div className="flex flex-wrap gap-2">
                {STRUGGLE_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, struggle: item }))
                    }
                    className="text-xs px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 7: Visual Style / Theme */}
          {step === 6 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {THEME_LIST.map((theme) => {
                const selected = form.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, theme: theme.id as ThemeId }))
                    }
                    className={`relative rounded-2xl p-4 border text-left transition-all cursor-pointer overflow-hidden ${
                      selected
                        ? "border-white ring-2 ring-white/25 scale-[1.01]"
                        : "border-white/15 hover:border-white/35"
                    }`}
                    style={{
                      background: theme.background,
                      color: theme.textPrimary,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-serif italic text-2xl leading-tight">
                          {theme.name}
                        </p>
                        <p
                          className="text-xs mt-1"
                          style={{ color: theme.textSecondary }}
                        >
                          {theme.tagline}
                        </p>
                      </div>
                      {selected && (
                        <span
                          className="h-6 w-6 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: theme.accent,
                            color: theme.accentContrast,
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-1.5">
                      {theme.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-4 w-4 rounded-full border border-white/25"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 8: Optional Photo Upload */}
          {step === 7 && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoFile(e.target.files?.[0])}
              />

              {form.photoDataUrl ? (
                <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-4 flex items-center gap-4">
                  <div className="relative h-24 w-24 rounded-xl overflow-hidden shrink-0 border border-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.photoDataUrl}
                      alt="Uploaded album cover preview"
                      className="h-full w-full object-cover"
                      style={{ filter: activeTheme.photoFilter }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: activeTheme.photoOverlay }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-100">
                      Photo blended with {activeTheme.name}
                    </p>
                    <p className="text-xs text-stone-400 mt-1">
                      Rendered as a duotone album cover inside your poster.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-stone-100 transition-colors cursor-pointer"
                      >
                        Replace photo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, photoDataUrl: null }))
                        }
                        className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-red-500/15 hover:bg-red-500/25 text-red-200 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handlePhotoFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer ${
                    isDragging
                      ? "border-[#E7B57E] bg-[#E7B57E]/10"
                      : "border-white/20 bg-white/[0.02] hover:border-white/40 hover:bg-white/[0.04]"
                  }`}
                >
                  <ImagePlus className="h-8 w-8 mx-auto text-[#E7B57E] mb-3" />
                  <p className="text-sm font-medium text-stone-100">
                    Drop a photo from 2026, or tap to browse
                  </p>
                  <p className="text-xs text-stone-400 mt-1">
                    Stays private in your browser. Skip anytime to use the minimalist vinyl art.
                  </p>
                </div>
              )}

              {photoError && (
                <p className="text-xs text-red-400">{photoError}</p>
              )}
            </div>
          )}
        </div>

        {/* Bottom Navigation Controls */}
        <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-4 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 0}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm transition-all ${
              step === 0
                ? "opacity-0 pointer-events-none"
                : "text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer"
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-center gap-3">
            {step === TOTAL_STEPS - 1 && !form.photoDataUrl && (
              <button
                type="button"
                onClick={() => onComplete(form)}
                className="px-4 py-2.5 rounded-full text-sm text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Skip photo
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              disabled={!canAdvance}
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium transition-all ${
                canAdvance
                  ? "bg-[#F5F1EB] text-[#0B0A0C] hover:bg-white shadow-lg cursor-pointer"
                  : "bg-white/10 text-stone-500 cursor-not-allowed"
              }`}
            >
              {step === TOTAL_STEPS - 1 ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate My Poster
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
