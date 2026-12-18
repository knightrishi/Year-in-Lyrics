"use client";

import { useState } from "react";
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

async function requestLyrics(input: QuizInput): Promise<GeneratedLyrics> {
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
        variation: input.variation ?? 0,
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

  const handleQuizComplete = async (completedInput: QuizInput) => {
    const payload: QuizInput = { ...completedInput, variation: 0 };
    setQuizData(payload);
    setStage("loading");

    const minDelay = new Promise((resolve) => setTimeout(resolve, 1250));
    const [generated] = await Promise.all([requestLyrics(payload), minDelay]);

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
  };

  const handleRegenerate = async () => {
    if (!posterData || isRegenerating) return;
    setIsRegenerating(true);
    const nextVariation = (quizData.variation ?? 0) + 1;
    const nextInput: QuizInput = { ...quizData, variation: nextVariation };
    setQuizData(nextInput);

    const generated = await requestLyrics(nextInput);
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
  };

  const handleStartOver = () => {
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
