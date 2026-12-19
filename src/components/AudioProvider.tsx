"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BackgroundAudioBar } from "@/components/BackgroundAudioBar";
import { BackgroundMusicPlayer, NeuralVocalPlayer } from "@/lib/audioPlayer";
import {
  DEFAULT_NEURAL_VOICE_ID,
  getBundledAudioManifest,
  NEURAL_VOICES,
  type AudioTrackItem,
  type AudioTrackManifest,
  type NeuralVoiceOption,
} from "@/lib/voices";
import type { GenreOption, MoodOption } from "@/types/lyrics";

interface SingRequest {
  lines: string[];
  genre?: GenreOption;
  mood?: MoodOption;
  force?: boolean;
}

interface AudioContextValue {
  isMusicPlaying: boolean;
  isMuted: boolean;
  musicVolume: number;
  hasBackgroundTracks: boolean;
  trackItems: AudioTrackItem[];
  activeTrackUrl: string | null;
  activeTrackName: string | null;
  isAudioUnlocked: boolean;
  isSinging: boolean;
  isLoadingVoice: boolean;
  voiceError: string | null;
  activeLyricIndex: number | null;
  currentGenre: GenreOption;
  currentMood: MoodOption;
  voices: NeuralVoiceOption[];
  selectedVoiceId: string;
  toggleMusic: () => void;
  setMusicVolume: (volume: number) => void;
  setTrackVibe: (genre: GenreOption, mood: MoodOption) => void;
  selectTrack: (url: string) => void;
  prepareForPlayback: () => void;
  sing: (request: SingRequest) => void;
  stopSinging: () => void;
  setSelectedVoiceId: (voiceId: string) => void;
  refreshTracks: () => Promise<void>;
}

const STORAGE_MUTED_KEY = "yil_audio_muted";
const STORAGE_VOLUME_KEY = "yil_audio_volume";
const STORAGE_VOICE_KEY = "yil_neural_voice_id";

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const musicRef = useRef<BackgroundMusicPlayer | null>(null);
  const vocalRef = useRef<NeuralVocalPlayer | null>(null);

  const [manifest, setManifest] = useState<AudioTrackManifest | null>(null);
  const [manualTrackUrl, setManualTrackUrl] = useState<string | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState(0.55);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);
  const [isSinging, setIsSinging] = useState(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [activeLyricIndex, setActiveLyricIndex] = useState<number | null>(null);
  const [currentGenre, setCurrentGenre] = useState<GenreOption>("Indie Folk");
  const [currentMood, setCurrentMood] = useState<MoodOption>("Bittersweet");
  const [selectedVoiceId, setSelectedVoiceIdState] = useState(
    DEFAULT_NEURAL_VOICE_ID
  );

  const manifestRef = useRef<AudioTrackManifest | null>(null);
  const manualTrackRef = useRef<string | null>(null);
  const isMutedRef = useRef(false);
  const musicVolumeRef = useRef(0.55);
  const currentGenreRef = useRef<GenreOption>("Indie Folk");
  const currentMoodRef = useRef<MoodOption>("Bittersweet");
  const selectedVoiceRef = useRef(DEFAULT_NEURAL_VOICE_ID);
  const isUnlockedRef = useRef(false);

  useEffect(() => {
    manifestRef.current = manifest;
  }, [manifest]);
  useEffect(() => {
    manualTrackRef.current = manualTrackUrl;
  }, [manualTrackUrl]);
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);
  useEffect(() => {
    musicVolumeRef.current = musicVolume;
  }, [musicVolume]);
  useEffect(() => {
    currentGenreRef.current = currentGenre;
  }, [currentGenre]);
  useEffect(() => {
    currentMoodRef.current = currentMood;
  }, [currentMood]);
  useEffect(() => {
    selectedVoiceRef.current = selectedVoiceId;
  }, [selectedVoiceId]);
  useEffect(() => {
    isUnlockedRef.current = isAudioUnlocked;
  }, [isAudioUnlocked]);

  const getTrackUrlForGenre = useCallback((genre: GenreOption): string | null => {
    const m = manifestRef.current;
    if (!m || m.tracks.length === 0) return null;
    if (manualTrackRef.current && m.tracks.includes(manualTrackRef.current)) {
      return manualTrackRef.current;
    }
    return m.byGenre[genre] ?? m.tracks[0] ?? null;
  }, []);

  const refreshTracks = useCallback(async () => {
    const applyManifest = async (data: AudioTrackManifest) => {
      manifestRef.current = data;
      setManifest(data);

      const preferred =
        manualTrackRef.current && data.tracks.includes(manualTrackRef.current)
          ? manualTrackRef.current
          : data.byGenre[currentGenreRef.current] ?? data.tracks[0] ?? null;

      if (preferred && isUnlockedRef.current && !isMutedRef.current) {
        const played = await musicRef.current?.playTrack(preferred);
        setIsMusicPlaying(Boolean(played));
      } else if (!preferred) {
        musicRef.current?.pause();
        setIsMusicPlaying(false);
      }
    };

    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
      await applyManifest(getBundledAudioManifest());
      return;
    }

    try {
      const res = await fetch("/api/audio-tracks", { cache: "no-store" });
      if (!res.ok) throw new Error("audio-tracks unavailable");
      const data = (await res.json()) as AudioTrackManifest;
      await applyManifest(data);
    } catch {
      await applyManifest(getBundledAudioManifest());
    }
  }, []);

  // Initialize players, persisted settings & scan public/audio/
  useEffect(() => {
    const music = new BackgroundMusicPlayer();
    const vocal = new NeuralVocalPlayer();
    musicRef.current = music;
    vocalRef.current = vocal;

    let cancelled = false;
    let savedMuted = false;
    let savedVolume: number | null = null;
    let savedVoice: string | null = null;

    try {
      savedMuted = window.localStorage.getItem(STORAGE_MUTED_KEY) === "true";
      const rawVolume = window.localStorage.getItem(STORAGE_VOLUME_KEY);
      if (rawVolume !== null) {
        const parsed = Number(rawVolume);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
          savedVolume = parsed;
        }
      }
      savedVoice = window.localStorage.getItem(STORAGE_VOICE_KEY);
    } catch {
      // ignore storage access issues
    }

    if (savedMuted) {
      isMutedRef.current = true;
      music.setMuted(true);
    }
    if (savedVolume !== null) {
      musicVolumeRef.current = savedVolume;
      music.setVolume(savedVolume);
    }
    if (savedVoice && NEURAL_VOICES.some((v) => v.id === savedVoice)) {
      selectedVoiceRef.current = savedVoice;
    } else {
      savedVoice = null;
    }

    const syncTimer = window.setTimeout(() => {
      if (cancelled) return;
      if (savedMuted) setIsMuted(true);
      if (savedVolume !== null) setMusicVolumeState(savedVolume);
      if (savedVoice) setSelectedVoiceIdState(savedVoice);
      void refreshTracks();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(syncTimer);
      vocal.dispose();
      music.dispose();
      musicRef.current = null;
      vocalRef.current = null;
    };
  }, [refreshTracks]);

  const startMusicIfAvailable = useCallback(async (): Promise<boolean> => {
    vocalRef.current?.unlock();
    const url = getTrackUrlForGenre(currentGenreRef.current);
    if (!url || !musicRef.current) return false;
    musicRef.current.setVolume(musicVolumeRef.current);
    musicRef.current.setMuted(isMutedRef.current);
    const played = await musicRef.current.playTrack(url);
    if (played) {
      setIsAudioUnlocked(true);
      isUnlockedRef.current = true;
      setIsMusicPlaying(!isMutedRef.current);
    }
    return played;
  }, [getTrackUrlForGenre]);

  const prepareForPlayback = useCallback(() => {
    vocalRef.current?.unlock();
    if (!isUnlockedRef.current && !isMutedRef.current) {
      void startMusicIfAvailable();
    }
  }, [startMusicIfAvailable]);

  // Auto-start real background music & unlock vocal element on first user gesture
  useEffect(() => {
    const handleFirstGesture = () => {
      vocalRef.current?.unlock();
      if (isUnlockedRef.current || isMutedRef.current) return;
      if (!getTrackUrlForGenre(currentGenreRef.current)) return;
      void startMusicIfAvailable();
    };

    window.addEventListener("pointerdown", handleFirstGesture, { passive: true });
    window.addEventListener("keydown", handleFirstGesture, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
    };
  }, [getTrackUrlForGenre, startMusicIfAvailable]);

  const stopSinging = useCallback(() => {
    vocalRef.current?.stop();
    musicRef.current?.setDucking(false);
    setIsSinging(false);
    setIsLoadingVoice(false);
    setActiveLyricIndex(null);
  }, []);

  const toggleMusic = useCallback(() => {
    const music = musicRef.current;
    if (!music) return;

    vocalRef.current?.unlock();
    const url = getTrackUrlForGenre(currentGenreRef.current);
    if (!url) {
      void refreshTracks();
      return;
    }

    if (!isUnlockedRef.current) {
      setIsMuted(false);
      isMutedRef.current = false;
      try {
        window.localStorage.setItem(STORAGE_MUTED_KEY, "false");
      } catch {
        // ignore
      }
      void startMusicIfAvailable();
      return;
    }

    const nextMuted = !isMutedRef.current;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;
    music.setMuted(nextMuted);
    setIsMusicPlaying(!nextMuted);

    if (nextMuted) {
      stopSinging();
    } else {
      void music.playTrack(url);
    }

    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, String(nextMuted));
    } catch {
      // ignore
    }
  }, [getTrackUrlForGenre, refreshTracks, startMusicIfAvailable, stopSinging]);

  const selectTrack = useCallback((url: string) => {
    vocalRef.current?.unlock();
    manualTrackRef.current = url;
    setManualTrackUrl(url);
    setIsMuted(false);
    isMutedRef.current = false;
    musicRef.current?.setMuted(false);

    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, "false");
    } catch {
      // ignore
    }

    void musicRef.current?.playTrack(url).then((played) => {
      if (played) {
        setIsAudioUnlocked(true);
        isUnlockedRef.current = true;
        setIsMusicPlaying(true);
      }
    });
  }, []);

  const setMusicVolume = useCallback(
    (volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      setMusicVolumeState(clamped);
      musicVolumeRef.current = clamped;
      musicRef.current?.setVolume(clamped);

      if (clamped > 0 && isMutedRef.current) {
        setIsMuted(false);
        isMutedRef.current = false;
        musicRef.current?.setMuted(false);
        void startMusicIfAvailable();
      }

      try {
        window.localStorage.setItem(STORAGE_VOLUME_KEY, String(clamped));
        if (clamped > 0) {
          window.localStorage.setItem(STORAGE_MUTED_KEY, "false");
        }
      } catch {
        // ignore
      }
    },
    [startMusicIfAvailable]
  );

  const setTrackVibe = useCallback(
    (genre: GenreOption, mood: MoodOption) => {
      const genreChanged = currentGenreRef.current !== genre;
      setCurrentGenre(genre);
      setCurrentMood(mood);
      currentGenreRef.current = genre;
      currentMoodRef.current = mood;

      // Follow quiz genre changes automatically (clearing a manual pick only when genre actually changes)
      if (genreChanged) {
        manualTrackRef.current = null;
        setManualTrackUrl(null);
        if (isUnlockedRef.current && !isMutedRef.current) {
          const nextUrl = manifestRef.current?.byGenre[genre] ?? manifestRef.current?.tracks[0] ?? null;
          if (nextUrl) {
            void musicRef.current?.playTrack(nextUrl);
          }
        }
      }
    },
    []
  );

  const setSelectedVoiceId = useCallback((voiceId: string) => {
    setSelectedVoiceIdState(voiceId);
    selectedVoiceRef.current = voiceId;
    setVoiceError(null);
    try {
      window.localStorage.setItem(STORAGE_VOICE_KEY, voiceId);
    } catch {
      // ignore
    }
  }, []);

  const sing = useCallback(
    ({ lines, genre, mood, force = false }: SingRequest) => {
      const vocal = vocalRef.current;
      if (!vocal || lines.length === 0) return;

      // On static GitHub Pages builds, avoid firing a failing /api/sing auto-request
      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
        if (force) {
          setVoiceError(
            "Neural voice playback needs a live server (run locally with `npm run dev` or deploy on Vercel). Background scores work here."
          );
        }
        return;
      }

      if (force) {
        vocal.unlock();
      }
      if (isMutedRef.current && !force) return;

      if (force && isMutedRef.current) {
        setIsMuted(false);
        isMutedRef.current = false;
        musicRef.current?.setMuted(false);
        void startMusicIfAvailable();
      }

      const targetGenre = genre ?? currentGenreRef.current;
      const targetMood = mood ?? currentMoodRef.current;
      setVoiceError(null);

      void vocal.play({
        lines,
        voiceId: selectedVoiceRef.current,
        genre: targetGenre,
        mood: targetMood,
        volume: 0.98,
        onLoadingChange: (loading) => {
          setIsLoadingVoice(loading);
        },
        onStart: () => {
          setIsSinging(true);
          musicRef.current?.setDucking(true);
        },
        onLineChange: (idx) => {
          setActiveLyricIndex(idx);
        },
        onComplete: () => {
          musicRef.current?.setDucking(false);
          setIsSinging(false);
          setActiveLyricIndex(null);
        },
        onError: (msg) => {
          musicRef.current?.setDucking(false);
          setIsSinging(false);
          setActiveLyricIndex(null);
          setVoiceError(msg);
        },
      });
    },
    [startMusicIfAvailable]
  );

  const trackItems = useMemo(
    () => manifest?.trackItems ?? [],
    [manifest]
  );
  const hasBackgroundTracks = trackItems.length > 0;
  const activeTrackUrl = manifest
    ? manualTrackUrl && manifest.tracks.includes(manualTrackUrl)
      ? manualTrackUrl
      : manifest.byGenre[currentGenre] ?? manifest.tracks[0] ?? null
    : null;
  const activeTrackName =
    trackItems.find((t) => t.url === activeTrackUrl)?.label ?? null;

  const value = useMemo<AudioContextValue>(
    () => ({
      isMusicPlaying,
      isMuted,
      musicVolume,
      hasBackgroundTracks,
      trackItems,
      activeTrackUrl,
      activeTrackName,
      isAudioUnlocked,
      isSinging,
      isLoadingVoice,
      voiceError,
      activeLyricIndex,
      currentGenre,
      currentMood,
      voices: NEURAL_VOICES,
      selectedVoiceId,
      toggleMusic,
      setMusicVolume,
      setTrackVibe,
      selectTrack,
      prepareForPlayback,
      sing,
      stopSinging,
      setSelectedVoiceId,
      refreshTracks,
    }),
    [
      isMusicPlaying,
      isMuted,
      musicVolume,
      hasBackgroundTracks,
      trackItems,
      activeTrackUrl,
      activeTrackName,
      isAudioUnlocked,
      isSinging,
      isLoadingVoice,
      voiceError,
      activeLyricIndex,
      currentGenre,
      currentMood,
      selectedVoiceId,
      toggleMusic,
      setMusicVolume,
      setTrackVibe,
      selectTrack,
      prepareForPlayback,
      sing,
      stopSinging,
      setSelectedVoiceId,
      refreshTracks,
    ]
  );

  return (
    <AudioContext.Provider value={value}>
      {children}
      <BackgroundAudioBar />
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudio must be used inside AudioProvider");
  }
  return context;
}
