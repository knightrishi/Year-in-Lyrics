"use client";

import { useEffect, useRef, useState } from "react";
import { useAudio } from "@/components/AudioProvider";
import { PosterStudio } from "@/components/PosterStudio";
import { QuizFlow } from "@/components/QuizFlow";
import { VinylLoader } from "@/components/VinylLoader";
import { generateFallbackLyrics } from "@/lib/fallbackGenerator";
import type { GeneratedLyrics, PosterData, QuizInput } from "@/types/lyrics";

type AppStage = "quiz" | "loading" | "studio";

const INITIAL_QUIZ_DATA: QuizInput = {
  name: "",
  mood: "Bittersweet",
  genre: "Indie Folk",
  plotTwist: "",
  highlight: "",
  struggle: "",
  theme: "golden-hour",
  photoDataUrl: null,
  variation: 0,
};

const RECENT_TITLES_KEY = "yil_recent_titles";
const RECENT_LYRICS_KEY = "yil_recent_lyrics";

function generateFreshSeed(): number {
  return Math.floor(Math.random() * 900_000_000) + (Date.now() % 100_000_000);
}

function readRecentList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((item) => String(item)).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

function rememberGenerated(generated: GeneratedLyrics): void {
  if (typeof window === "undefined") return;
  try {
    const titles = [
      generated.albumTitle,
      ...readRecentList(RECENT_TITLES_KEY).filter(
        (t) => t.toLowerCase() !== generated.albumTitle.toLowerCase()
      ),
    ].slice(0, 20);
    window.localStorage.setItem(RECENT_TITLES_KEY, JSON.stringify(titles));

    const prevLyrics = readRecentList(RECENT_LYRICS_KEY);
    const mergedLyrics = [...generated.lyrics, ...prevLyrics].filter(
      (line, idx, arr) =>
        arr.findIndex((other) => other.toLowerCase() === line.toLowerCase()) ===
        idx
    );
    window.localStorage.setItem(
      RECENT_LYRICS_KEY,
      JSON.stringify(mergedLyrics.slice(0, 28))
    );
  } catch {
    // ignore storage errors
  }
}

async function requestLyrics(input: QuizInput): Promise<GeneratedLyrics> {
  if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
    return generateFallbackLyrics(input);
  }

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.name,
        mood: input.mood,
        genre: input.genre,
        plotTwist: input.plotTwist,
        highlight: input.highlight,
        struggle: input.struggle,
        theme: input.theme,
        variation: input.variation ?? generateFreshSeed(),
        excludeTitles: input.excludeTitles ?? [],
        excludeLyrics: input.excludeLyrics ?? [],
      }),
    });

    if (!response.ok) {
      throw new Error("Generation request failed");
    }

    return (await response.json()) as GeneratedLyrics;
  } catch {
    return generateFallbackLyrics(input);
  }
}

export default function HomePage() {
  const [stage, setStage] = useState<AppStage>("quiz");
  const [quizData, setQuizData] = useState<QuizInput>(INITIAL_QUIZ_DATA);
  const [posterData, setPosterData] = useState<PosterData | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const singTimeoutRef = useRef<number | null>(null);
  const { setTrackVibe, prepareForPlayback, sing, stopSinging } = useAudio();

  const clearPendingSing = () => {
    if (singTimeoutRef.current !== null) {
      window.clearTimeout(singTimeoutRef.current);
      singTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingSing();
  }, []);

  useEffect(() => {
    setTrackVibe(quizData.genre, quizData.mood);
  }, [quizData.genre, quizData.mood, setTrackVibe]);

  const handleQuizComplete = async (completedInput: QuizInput) => {
    prepareForPlayback();
    const payload: QuizInput = {
      ...completedInput,
      variation: generateFreshSeed(),
      excludeTitles: readRecentList(RECENT_TITLES_KEY),
      excludeLyrics: readRecentList(RECENT_LYRICS_KEY),
    };
    setQuizData(payload);
    setTrackVibe(payload.genre, payload.mood);
    clearPendingSing();
    stopSinging();
    setStage("loading");

    const minDelay = new Promise((resolve) => setTimeout(resolve, 1250));
    const [generated] = await Promise.all([requestLyrics(payload), minDelay]);
    rememberGenerated(generated);

    setPosterData({
      artistName: payload.name.trim() || "Listener",
      genreLabel: payload.genre,
      albumTitle: generated.albumTitle,
      lyrics: generated.lyrics,
      tracklist: generated.tracklist,
      theme: payload.theme,
      photoDataUrl: payload.photoDataUrl ?? null,
      visualPrompt: generated.visualPrompt,
    });
    setStage("studio");

    // Automatically sing the newly generated lyrics over the ducked background soundtrack
    singTimeoutRef.current = window.setTimeout(() => {
      singTimeoutRef.current = null;
      sing({
        lines: generated.lyrics,
        genre: payload.genre,
        mood: payload.mood,
      });
    }, 350);
  };

  const handleRegenerate = async () => {
    if (!posterData || isRegenerating) return;
    prepareForPlayback();
    setIsRegenerating(true);
    clearPendingSing();
    stopSinging();
    const nextInput: QuizInput = {
      ...quizData,
      variation: generateFreshSeed(),
      excludeTitles: [
        posterData.albumTitle,
        ...readRecentList(RECENT_TITLES_KEY),
      ].slice(0, 20),
      excludeLyrics: [
        ...posterData.lyrics,
        ...readRecentList(RECENT_LYRICS_KEY),
      ].slice(0, 28),
    };
    setQuizData(nextInput);

    const generated = await requestLyrics(nextInput);
    rememberGenerated(generated);
    setPosterData((prev) =>
      prev
        ? {
            ...prev,
            albumTitle: generated.albumTitle,
            lyrics: generated.lyrics,
            tracklist: generated.tracklist,
            visualPrompt: generated.visualPrompt,
          }
        : prev
    );
    setIsRegenerating(false);

    singTimeoutRef.current = window.setTimeout(() => {
      singTimeoutRef.current = null;
      sing({
        lines: generated.lyrics,
        genre: nextInput.genre,
        mood: nextInput.mood,
      });
    }, 260);
  };

  const handleStartOver = () => {
    clearPendingSing();
    stopSinging();
    setQuizData({ ...INITIAL_QUIZ_DATA });
    setPosterData(null);
    setStage("quiz");
  };

  if (stage === "loading") {
    return (
      <VinylLoader
        artistName={quizData.name}
        genre={quizData.genre}
        themeId={quizData.theme}
      />
    );
  }

  if (stage === "studio" && posterData) {
    return (
      <PosterStudio
        poster={posterData}
        mood={quizData.mood}
        genre={quizData.genre}
        onUpdatePoster={setPosterData}
        onRegenerate={handleRegenerate}
        onStartOver={handleStartOver}
        isRegenerating={isRegenerating}
      />
    );
  }

  return (
    <QuizFlow initialData={quizData} onComplete={handleQuizComplete} />
  );
}
