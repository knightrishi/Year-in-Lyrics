import type { GenreOption, MoodOption } from "@/types/lyrics";

export interface LineTiming {
  index: number;
  startMs: number;
  endMs: number;
}

interface SingApiResponse {
  audioBase64: string;
  mimeType: string;
  voiceId: string;
  timings: LineTiming[];
}

// Tiny valid silent WAV used solely to unlock the persistent vocal <audio> element during a user gesture
const SILENT_WAV_DATA_URL =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Dual-deck HTML5 audio player for authentic MP3/WAV/OGG background tracks
 * placed inside public/audio/, with smooth crossfading and vocal auto-ducking.
 */
export class BackgroundMusicPlayer {
  private decks: [HTMLAudioElement, HTMLAudioElement] | null = null;
  private activeDeckIndex: 0 | 1 = 0;
  private activeUrl: string | null = null;
  private fadeTimer: number | null = null;

  private volume = 0.55;
  private isMuted = false;
  private isDucking = false;
  private wantPlaying = false;

  private ensureDecks(): [HTMLAudioElement, HTMLAudioElement] | null {
    if (typeof window === "undefined") return null;
    if (!this.decks) {
      const a = new Audio();
      const b = new Audio();
      a.loop = true;
      b.loop = true;
      a.preload = "auto";
      b.preload = "auto";
      a.volume = 0;
      b.volume = 0;
      this.decks = [a, b];
    }
    return this.decks;
  }

  private getTargetVolume(): number {
    if (this.isMuted || !this.wantPlaying) return 0;
    const duckFactor = this.isDucking ? 0.28 : 1.0;
    return Math.max(0, Math.min(1, this.volume * duckFactor));
  }

  private fadeToTargets(
    incoming: HTMLAudioElement | null,
    outgoing: HTMLAudioElement | null,
    targetIn: number,
    durationMs = 950
  ): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    const steps = 24;
    const stepMs = Math.max(20, Math.round(durationMs / steps));
    const startIn = incoming ? incoming.volume : 0;
    const startOut = outgoing ? outgoing.volume : 0;
    let tick = 0;

    this.fadeTimer = window.setInterval(() => {
      tick += 1;
      const t = Math.min(1, tick / steps);
      const easeIn = Math.sin((t * Math.PI) / 2);
      const easeOut = Math.cos((t * Math.PI) / 2);

      if (incoming) {
        incoming.volume = Math.max(
          0,
          Math.min(1, startIn + (targetIn - startIn) * easeIn)
        );
      }
      if (outgoing && outgoing !== incoming) {
        outgoing.volume = Math.max(0, Math.min(1, startOut * easeOut));
      }

      if (tick >= steps) {
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        if (outgoing && outgoing !== incoming) {
          outgoing.pause();
          outgoing.volume = 0;
        }
        if (incoming && targetIn === 0 && !this.wantPlaying) {
          incoming.pause();
        }
      }
    }, stepMs);
  }

  public async playTrack(url: string | null): Promise<boolean> {
    if (!url) {
      this.pause();
      return false;
    }
    const decks = this.ensureDecks();
    if (!decks) return false;

    this.wantPlaying = true;
    const currentDeck = decks[this.activeDeckIndex];
    currentDeck.muted = this.isMuted;

    if (this.activeUrl === url) {
      try {
        await currentDeck.play();
        this.fadeToTargets(currentDeck, null, this.getTargetVolume(), 550);
        return true;
      } catch {
        return false;
      }
    }

    const nextDeckIndex: 0 | 1 = this.activeDeckIndex === 0 ? 1 : 0;
    const nextDeck = decks[nextDeckIndex];
    nextDeck.src = url;
    nextDeck.currentTime = 0;
    nextDeck.volume = 0;
    nextDeck.muted = this.isMuted;

    try {
      await nextDeck.play();
      this.activeDeckIndex = nextDeckIndex;
      this.activeUrl = url;
      this.fadeToTargets(nextDeck, currentDeck, this.getTargetVolume(), 1350);
      return true;
    } catch {
      return false;
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.decks) return;
    const active = this.decks[this.activeDeckIndex];
    active.muted = muted;
    this.fadeToTargets(active, null, this.getTargetVolume(), 260);
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.decks) return;
    const active = this.decks[this.activeDeckIndex];
    this.fadeToTargets(active, null, this.getTargetVolume(), 180);
  }

  public setDucking(duck: boolean): void {
    this.isDucking = duck;
    if (!this.decks) return;
    const active = this.decks[this.activeDeckIndex];
    if (!active.paused) {
      this.fadeToTargets(active, null, this.getTargetVolume(), duck ? 320 : 800);
    }
  }

  public pause(): void {
    this.wantPlaying = false;
    if (!this.decks) return;
    const active = this.decks[this.activeDeckIndex];
    this.fadeToTargets(active, null, 0, 350);
  }

  public dispose(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.decks) {
      this.decks.forEach((d) => {
        d.pause();
        d.src = "";
      });
      this.decks = null;
    }
    this.activeUrl = null;
  }
}

interface VocalPlayOptions {
  lines: string[];
  voiceId: string;
  genre: GenreOption;
  mood: MoodOption;
  volume?: number;
  onLoadingChange?: (loading: boolean) => void;
  onLineChange?: (index: number | null) => void;
  onStart?: () => void;
  onComplete?: () => void;
  onError?: (message: string) => void;
}

/**
 * Fetches high-quality Microsoft Neural MP3 vocals from /api/sing and plays
 * them directly through a persistent unlocked <audio> element synced to exact
 * SentenceBoundary timestamps (avoids suspended-AudioContext silence traps).
 */
export class NeuralVocalPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private isUnlocked = false;
  private syncTimer: number | null = null;
  private abortController: AbortController | null = null;
  private cache = new Map<string, { url: string; timings: LineTiming[] }>();
  private runToken = 0;

  private ensureAudioEl(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = "auto";
      this.audioEl = el;
    }
    return this.audioEl;
  }

  /**
   * Call synchronously inside any user gesture (click/submit/keydown) so
   * later auto-playback after async /api/generate + /api/sing is permitted.
   */
  public unlock(): void {
    if (this.isUnlocked) return;
    const el = this.ensureAudioEl();
    if (!el) return;

    try {
      el.src = SILENT_WAV_DATA_URL;
      el.volume = 0;
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          el.pause();
          el.currentTime = 0;
          el.volume = 1;
          this.isUnlocked = true;
        }).catch(() => {
          el.volume = 1;
        });
      } else {
        this.isUnlocked = true;
        el.volume = 1;
      }
    } catch {
      el.volume = 1;
    }
  }

  public stop(): void {
    this.runToken += 1;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.syncTimer !== null) {
      window.clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      try {
        this.audioEl.currentTime = 0;
      } catch {
        // ignore if media not loaded
      }
    }
  }

  public async play(options: VocalPlayOptions): Promise<void> {
    const cleanLines = options.lines.map((l) => l.trim()).filter(Boolean);
    if (cleanLines.length === 0) {
      options.onComplete?.();
      return;
    }

    this.stop();
    const myToken = this.runToken;
    const cacheKey = JSON.stringify({
      v: options.voiceId,
      g: options.genre,
      m: options.mood,
      l: cleanLines,
    });

    const el = this.ensureAudioEl();
    if (!el) {
      options.onError?.("Audio playback is not available in this browser.");
      return;
    }

    let entry = this.cache.get(cacheKey);
    if (!entry) {
      options.onLoadingChange?.(true);
      const controller = new AbortController();
      this.abortController = controller;

      try {
        const res = await fetch("/api/sing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            lines: cleanLines,
            voiceId: options.voiceId,
            genre: options.genre,
            mood: options.mood,
          }),
        });

        if (this.runToken !== myToken) return;

        if (!res.ok) {
          if (res.status === 404 || res.status === 405) {
            throw new Error(
              "Neural voice playback needs a live server (run locally with `npm run dev` or deploy on Vercel)."
            );
          }
          const errJson = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(errJson.error || "Could not generate vocal audio.");
        }

        const data = (await res.json()) as SingApiResponse;
        if (this.runToken !== myToken) return;

        const blobUrl = base64ToBlobUrl(
          data.audioBase64,
          data.mimeType || "audio/mpeg"
        );
        entry = { url: blobUrl, timings: data.timings };
        this.cache.set(cacheKey, entry);
      } catch (err) {
        if (controller.signal.aborted || this.runToken !== myToken) return;
        options.onLoadingChange?.(false);
        options.onError?.(
          err instanceof Error ? err.message : "Could not load neural voice."
        );
        return;
      } finally {
        if (this.abortController === controller) {
          this.abortController = null;
        }
        if (this.runToken === myToken) {
          options.onLoadingChange?.(false);
        }
      }
    }

    if (this.runToken !== myToken || !entry) return;

    const vol = Math.max(0.35, Math.min(1, options.volume ?? 0.96));
    el.muted = false;
    el.volume = vol;
    el.src = entry.url;
    el.currentTime = 0;

    let lastLineIdx: number | null = -1;
    const { timings } = entry;

    const updateHighlight = () => {
      if (this.runToken !== myToken) return;
      const nowMs = el.currentTime * 1000;
      let activeIdx = 0;
      for (const item of timings) {
        if (nowMs >= item.startMs - 80) {
          activeIdx = item.index;
        }
      }
      if (activeIdx !== lastLineIdx) {
        lastLineIdx = activeIdx;
        options.onLineChange?.(activeIdx);
      }
    };

    el.onended = () => {
      if (this.runToken !== myToken) return;
      if (this.syncTimer !== null) {
        window.clearInterval(this.syncTimer);
        this.syncTimer = null;
      }
      options.onLineChange?.(null);
      options.onComplete?.();
    };

    el.onerror = () => {
      if (this.runToken !== myToken) return;
      if (this.syncTimer !== null) {
        window.clearInterval(this.syncTimer);
        this.syncTimer = null;
      }
      options.onLineChange?.(null);
      options.onError?.("Could not play vocal track.");
    };

    try {
      await el.play();
      if (this.runToken !== myToken) return;
      this.isUnlocked = true;
      options.onStart?.();
      updateHighlight();
      this.syncTimer = window.setInterval(updateHighlight, 65);
    } catch {
      options.onLineChange?.(null);
      options.onError?.(
        "Browser blocked auto-play — click 'Perform Lyrics' to hear it."
      );
    }
  }

  public dispose(): void {
    this.stop();
    this.cache.forEach((entry) => URL.revokeObjectURL(entry.url));
    this.cache.clear();
    this.audioEl = null;
  }
}
