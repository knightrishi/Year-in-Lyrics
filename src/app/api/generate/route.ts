import { NextResponse } from "next/server";
import { generateFallbackLyrics } from "@/lib/fallbackGenerator";
import type {
  GeneratedLyrics,
  GenreOption,
  MoodOption,
  QuizInput,
  ThemeId,
} from "@/types/lyrics";

const VALID_MOODS = new Set<MoodOption>([
  "Bittersweet",
  "Chaotic & Loud",
  "Quiet & Healing",
  "Electric & Bold",
  "Nostalgic",
]);

const VALID_GENRES = new Set<GenreOption>([
  "Indie Folk",
  "Lo-Fi Hip-Hop",
  "80s Synth-Pop",
  "Midnight R&B",
  "Alternative Rock",
]);

const VALID_THEMES = new Set<ThemeId>([
  "golden-hour",
  "midnight-vinyl",
  "warm-zine",
  "neon-noir",
]);

function sanitizeInput(body: Partial<QuizInput>): QuizInput {
  return {
    name:
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim().slice(0, 40)
        : "Listener",
    mood:
      body.mood && VALID_MOODS.has(body.mood) ? body.mood : "Nostalgic",
    genre:
      body.genre && VALID_GENRES.has(body.genre)
        ? body.genre
        : "Indie Folk",
    plotTwist:
      typeof body.plotTwist === "string"
        ? body.plotTwist.trim().slice(0, 140)
        : "",
    highlight:
      typeof body.highlight === "string"
        ? body.highlight.trim().slice(0, 140)
        : "",
    struggle:
      typeof body.struggle === "string"
        ? body.struggle.trim().slice(0, 140)
        : "",
    theme:
      body.theme && VALID_THEMES.has(body.theme) ? body.theme : "golden-hour",
    variation:
      typeof body.variation === "number" && Number.isFinite(body.variation)
        ? body.variation
        : 0,
    excludeTitles: Array.isArray(body.excludeTitles)
      ? body.excludeTitles.map((t) => String(t).trim().slice(0, 60)).filter(Boolean).slice(0, 24)
      : [],
    excludeLyrics: Array.isArray(body.excludeLyrics)
      ? body.excludeLyrics.map((l) => String(l).trim().slice(0, 120)).filter(Boolean).slice(0, 32)
      : [],
  };
}

function buildSystemPrompt(): string {
  return [
    "You are an intimate, poetic songwriter and editorial album art director.",
    "Given a user's reflection on their year 2026, return ONLY valid JSON matching this exact schema:",
    "{",
    '  "albumTitle": "Poetic 2 to 4 word album title",',
    '  "lyrics": ["Line 1", "Line 2", "Line 3", "Line 4"],',
    '  "tracklist": ["01. Track Name · 03:18", "02. Track Name · 04:04", "03. Track Name · 03:39"],',
    '  "visualPrompt": "Short 1-sentence editorial album cover art direction"',
    "}",
    "Rules:",
    "- albumTitle must be 2 to 4 words, evocative, poetic, no quotes.",
    "- lyrics must be an array of exactly 4 original, rhythmic, poetic chorus lines weaving in their plot twist, highlight, and struggle in the requested mood and genre.",
    "- tracklist must be an array of exactly 3 tracks formatted as '01. Title · MM:SS', '02. Title · MM:SS', '03. Title · MM:SS' with realistic song durations.",
    "- Keep each lyric line concise enough (under 65 characters) to look editorial on a 9:16 music poster.",
    "- Every generation must produce a completely fresh, unique albumTitle and original lyrics — never reuse titles or opening lines listed in avoidTitles or avoidLines.",
  ].join("\n");
}

function buildUserPrompt(input: QuizInput): string {
  return JSON.stringify({
    artistName: input.name,
    mood: input.mood,
    genre: input.genre,
    plotTwist: input.plotTwist || "An unexpected turn changed the script",
    highlight: input.highlight || "A quiet victory I want to remember",
    struggle: input.struggle || "Learning to stand steady in uncertainty",
    variationSeed: input.variation ?? Math.floor(Math.random() * 1_000_000),
    avoidTitles: input.excludeTitles ?? [],
    avoidLines: input.excludeLyrics ?? [],
  });
}

function validateGeneratedPayload(data: unknown): GeneratedLyrics | null {
  if (!data || typeof data !== "object") return null;
  const candidate = data as Record<string, unknown>;

  if (
    typeof candidate.albumTitle !== "string" ||
    !candidate.albumTitle.trim() ||
    !Array.isArray(candidate.lyrics) ||
    candidate.lyrics.length !== 4 ||
    !Array.isArray(candidate.tracklist) ||
    candidate.tracklist.length !== 3 ||
    typeof candidate.visualPrompt !== "string"
  ) {
    return null;
  }

  const lyrics = candidate.lyrics.map((line) => String(line).trim());
  const tracklist = candidate.tracklist.map((track) => String(track).trim());

  if (lyrics.some((l) => !l) || tracklist.some((t) => !t)) {
    return null;
  }

  return {
    albumTitle: candidate.albumTitle.trim(),
    lyrics,
    tracklist,
    visualPrompt: candidate.visualPrompt.trim(),
    source: "ai",
  };
}

async function generateWithGemini(
  input: QuizInput,
  apiKey: string
): Promise<GeneratedLyrics | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
      contents: [{ role: "user", parts: [{ text: buildUserPrompt(input) }] }],
      generationConfig: {
        temperature: 0.9,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) return null;
  const json = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  try {
    return validateGeneratedPayload(JSON.parse(rawText));
  } catch {
    return null;
  }
}

async function generateWithOpenAI(
  input: QuizInput,
  apiKey: string
): Promise<GeneratedLyrics | null> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.9,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "user", content: buildUserPrompt(input) },
      ],
    }),
  });

  if (!response.ok) return null;
  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = json.choices?.[0]?.message?.content;
  if (!rawText) return null;

  try {
    return validateGeneratedPayload(JSON.parse(rawText));
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const rawBody = (await request.json()) as Partial<QuizInput>;
    const input = sanitizeInput(rawBody);

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    if (geminiKey) {
      try {
        const aiResult = await generateWithGemini(input, geminiKey);
        if (aiResult) return NextResponse.json(aiResult);
      } catch {
        // Fall through to template fallback
      }
    }

    if (openAiKey) {
      try {
        const aiResult = await generateWithOpenAI(input, openAiKey);
        if (aiResult) return NextResponse.json(aiResult);
      } catch {
        // Fall through to template fallback
      }
    }

    const fallbackResult = generateFallbackLyrics(input);
    return NextResponse.json(fallbackResult);
  } catch {
    const defaultResult = generateFallbackLyrics({
      name: "Listener",
      mood: "Nostalgic",
      genre: "Indie Folk",
      plotTwist: "A sudden change of scenery",
      highlight: "Late night laughter with friends",
      struggle: "Outgrowing an old version of myself",
      theme: "golden-hour",
      variation: 0,
    });
    return NextResponse.json(defaultResult);
  }
}
