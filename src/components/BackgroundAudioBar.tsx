"use client";

import { useState } from "react";
import {
  Check,
  Disc3,
  FolderPlus,
  Loader2,
  Mic,
  Music,
  RefreshCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAudio } from "@/components/AudioProvider";

export function BackgroundAudioBar() {
  const {
    isMusicPlaying,
    isMuted,
    hasBackgroundTracks,
    trackItems,
    activeTrackUrl,
    activeTrackName,
    isAudioUnlocked,
    isSinging,
    isLoadingVoice,
    musicVolume,
    currentGenre,
    currentMood,
    toggleMusic,
    setMusicVolume,
    selectTrack,
    refreshTracks,
  } = useAudio();

  const [expanded, setExpanded] = useState(false);
  const isAudible = hasBackgroundTracks && isMusicPlaying && !isMuted;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 print:hidden">
      {/* Expandable mini mixer & score picker popover */}
      {expanded && (
        <div className="w-72 rounded-2xl border border-white/15 bg-[#121015]/95 backdrop-blur-xl p-4 shadow-2xl text-[#F5F1EB] animate-fade-up space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E7B57E]">
                {isSinging
                  ? "Performing Lyrics"
                  : isLoadingVoice
                  ? "Preparing Voice"
                  : "Background Score"}
              </p>
              <p className="text-xs text-stone-300 truncate mt-0.5">
                {hasBackgroundTracks
                  ? activeTrackName ?? `${currentGenre} • ${currentMood}`
                  : "No audio tracks added yet"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close audio mixer"
              className="p-1 rounded-full text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {hasBackgroundTracks ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-stone-400">
                  <span>Score Volume</span>
                  <span className="tabular-nums">
                    {isMuted ? "Muted" : `${Math.round(musicVolume * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  aria-label="Background music volume"
                  className="w-full accent-[#E7B57E] cursor-pointer h-1.5 bg-white/15 rounded-full"
                />
              </div>

              {trackItems.length > 1 && (
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-stone-400">
                    Switch Score
                  </p>
                  <div className="space-y-1">
                    {trackItems.map((item) => {
                      const selected = item.url === activeTrackUrl;
                      return (
                        <button
                          key={item.url}
                          type="button"
                          onClick={() => selectTrack(item.url)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                            selected
                              ? "bg-[#E7B57E]/15 text-[#FAF6F0] border border-[#E7B57E]/40"
                              : "bg-white/[0.03] text-stone-300 hover:bg-white/[0.08] border border-transparent"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Music
                              className={`h-3 w-3 shrink-0 ${
                                selected ? "text-[#E7B57E]" : "text-stone-500"
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {selected && (
                            <Check className="h-3.5 w-3.5 text-[#E7B57E] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2 text-[11px] text-stone-300 leading-relaxed">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E7B57E]">
                <FolderPlus className="h-3.5 w-3.5 shrink-0" />
                Add Real Music
              </p>
              <p>
                Drop any royalty-free <code className="text-stone-100">.mp3</code>{" "}
                or <code className="text-stone-100">.wav</code> into{" "}
                <code className="text-stone-100">public/audio/</code>.
              </p>
              <button
                type="button"
                onClick={() => void refreshTracks()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-mono uppercase tracking-wider text-stone-100 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Rescan Folder
              </button>
            </div>
          )}
        </div>
      )}

      {/* Compact persistent pill */}
      <div className="flex items-center gap-1 rounded-full border border-white/15 bg-[#121015]/90 backdrop-blur-xl p-1 pl-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={() => {
            if (!hasBackgroundTracks) {
              setExpanded((prev) => !prev);
            } else {
              toggleMusic();
            }
          }}
          className="flex items-center gap-2.5 pr-2 py-1 text-left cursor-pointer"
          aria-label={
            !hasBackgroundTracks
              ? "Add background music track"
              : isAudible
              ? "Mute background music"
              : "Play background music"
          }
        >
          <span className="relative flex h-6 w-6 items-center justify-center shrink-0">
            {isLoadingVoice ? (
              <Loader2 className="h-4 w-4 text-[#E7B57E] animate-spin" />
            ) : (
              <Disc3
                className={`h-5 w-5 text-[#E7B57E] ${
                  isAudible || isSinging ? "animate-vinyl-spin" : "opacity-60"
                }`}
              />
            )}
            {isSinging && (
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#121015]" />
            )}
          </span>

          <div className="hidden sm:flex flex-col leading-none">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#F5F1EB] flex items-center gap-1.5">
              {isLoadingVoice ? (
                "Loading Voice"
              ) : isSinging ? (
                <>
                  <Mic className="h-2.5 w-2.5 text-emerald-400" />
                  Performing
                </>
              ) : !hasBackgroundTracks ? (
                "Add Track"
              ) : isAudible ? (
                "Score On"
              ) : !isAudioUnlocked && !isMuted ? (
                "Play Score"
              ) : (
                "Score Off"
              )}
            </span>
            <span className="text-[10px] text-stone-400 mt-0.5 truncate max-w-[122px]">
              {hasBackgroundTracks
                ? activeTrackName ?? currentGenre
                : "public/audio/"}
            </span>
          </div>

          {/* Live equalizer bars */}
          <div
            className="flex items-end gap-[2px] h-3.5 w-3.5 justify-center"
            aria-hidden="true"
          >
            {[0, 0.22, 0.12].map((delay, i) => (
              <span
                key={i}
                className={`w-[2px] rounded-full transition-all ${
                  isAudible || isSinging
                    ? "bg-[#E7B57E] animate-eq-bar"
                    : "bg-stone-500 h-[3px]"
                }`}
                style={
                  isAudible || isSinging
                    ? { height: "12px", animationDelay: `${delay}s` }
                    : undefined
                }
              />
            ))}
          </div>

          {!hasBackgroundTracks ? (
            <FolderPlus className="h-3.5 w-3.5 text-[#E7B57E] shrink-0" />
          ) : isAudible ? (
            <Volume2 className="h-3.5 w-3.5 text-stone-200 shrink-0" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-stone-400 shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label="Audio settings"
          className={`h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            expanded
              ? "bg-[#E7B57E] text-[#0B0A0C]"
              : "bg-white/[0.06] hover:bg-white/[0.14] text-stone-300"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
