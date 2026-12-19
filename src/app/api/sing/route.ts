import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import {
  DEFAULT_NEURAL_VOICE_ID,
  VALID_NEURAL_VOICE_IDS,
} from "@/lib/voices";
import type { GenreOption, MoodOption } from "@/types/lyrics";

interface SingRequestBody {
  lines?: string[];
  voiceId?: string;
  mood?: MoodOption;
  genre?: GenreOption;
}

interface LineTiming {
  index: number;
  startMs: number;
  endMs: number;
}

function getProsodySettings(mood?: MoodOption, genre?: GenreOption): {
  rate: string;
  pitch: string;
  estimatedPauseMs: number;
} {
  let ratePct = -10;
  let pitchPct = -2;
  let estimatedPauseMs = 460;

  switch (mood) {
    case "Bittersweet":
      ratePct = -12;
      pitchPct = -3;
      estimatedPauseMs = 500;
      break;
    case "Chaotic & Loud":
      ratePct = -2;
      pitchPct = 3;
      estimatedPauseMs = 360;
      break;
    case "Quiet & Healing":
      ratePct = -15;
      pitchPct = -4;
      estimatedPauseMs = 580;
      break;
    case "Electric & Bold":
      ratePct = -3;
      pitchPct = 2;
      estimatedPauseMs = 380;
      break;
    case "Nostalgic":
      ratePct = -13;
      pitchPct = -3;
      estimatedPauseMs = 520;
      break;
  }

  if (genre === "80s Synth-Pop") {
    ratePct += 4;
  } else if (genre === "Midnight R&B") {
    ratePct -= 3;
    pitchPct -= 1;
    estimatedPauseMs += 80;
  } else if (genre === "Lo-Fi Hip-Hop") {
    ratePct -= 2;
    estimatedPauseMs += 60;
  }

  return {
    rate: `${ratePct >= 0 ? "+" : ""}${ratePct}%`,
    pitch: `${pitchPct >= 0 ? "+" : ""}${pitchPct}%`,
    estimatedPauseMs,
  };
}

/** Formats lines with gentle sentence breaks so Edge Neural voices breathe naturally and emit exact SentenceBoundary timestamps. */
function formatLyricsForNeuralVoice(lines: string[]): string {
  return lines
    .map((line) => {
      const cleaned = line.trim();
      if (!cleaned) return "";
      if (/[.!?…]$/.test(cleaned)) return cleaned;
      return `${cleaned}.`;
    })
    .filter(Boolean)
    .join("\n");
}

function collectStreamBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    };
    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    stream.on("data", (chunk: Buffer | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    // msedge-tts destroys metadataStream (emitting "close" without "end") when audio finishes
    stream.once("end", finish);
    stream.once("close", finish);
    stream.once("error", fail);
  });
}

function extractTopLevelJsonObjects(raw: string): string[] {
  const objects: string[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        objects.push(raw.slice(start, i + 1));
        start = -1;
      }
    }
  }

  return objects;
}

function computeEstimatedTimings(lines: string[], breakMs: number): LineTiming[] {
  let cursor = 0;
  return lines.map((line, index) => {
    const duration = Math.max(1700, Math.min(4800, line.length * 76));
    const startMs = cursor;
    const endMs = startMs + duration;
    cursor = endMs + (index < lines.length - 1 ? breakMs : 0);
    return { index, startMs, endMs };
  });
}

function parseBoundaryTimings(
  metadataRaw: string,
  lines: string[],
  breakMs: number
): LineTiming[] {
  if (!metadataRaw.trim()) {
    return computeEstimatedTimings(lines, breakMs);
  }

  try {
    const events: Array<{ offsetMs: number; durationMs: number; text: string }> =
      [];

    const jsonBlocks = extractTopLevelJsonObjects(metadataRaw);
    for (const raw of jsonBlocks) {
      try {
        const parsed = JSON.parse(raw) as {
          Metadata?: Array<{
            Type?: string;
            Data?: {
              Offset?: number;
              Duration?: number;
              text?: { Text?: string };
            };
          }>;
        };
        for (const item of parsed.Metadata ?? []) {
          if (item.Type === "SentenceBoundary" && item.Data) {
            events.push({
              offsetMs: Math.round((item.Data.Offset ?? 0) / 10000),
              durationMs: Math.round((item.Data.Duration ?? 0) / 10000),
              text: (item.Data.text?.Text ?? "").toLowerCase(),
            });
          }
        }
      } catch {
        // skip malformed chunk
      }
    }

    if (events.length === lines.length) {
      return events.map((ev, index) => ({
        index,
        startMs: ev.offsetMs,
        endMs: ev.offsetMs + Math.max(800, ev.durationMs),
      }));
    }

    if (events.length > 0) {
      const totalStart = events[0].offsetMs;
      const last = events[events.length - 1];
      const totalEnd = last.offsetMs + Math.max(1000, last.durationMs);
      const totalChars = Math.max(
        1,
        lines.reduce((sum, l) => sum + l.length, 0)
      );
      let cursor = totalStart;
      return lines.map((line, index) => {
        const share =
          (line.length / totalChars) * Math.max(2000, totalEnd - totalStart);
        const startMs = Math.round(cursor);
        const endMs = Math.round(cursor + share);
        cursor += share;
        return { index, startMs, endMs };
      });
    }
  } catch {
    // fall back to estimated timings
  }

  return computeEstimatedTimings(lines, breakMs);
}

async function synthesizeWithEdgeTts(
  formattedText: string,
  voiceId: string,
  rate: string,
  pitch: string
): Promise<{ audioBuffer: Buffer; metadataRaw: string }> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 12000,
    synthesisTimeoutMs: 25000,
  });

  try {
    await tts.setMetadata(
      voiceId,
      OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
      {
        sentenceBoundaryEnabled: true,
      }
    );

    const { audioStream, metadataStream } = tts.toStream(formattedText, {
      rate,
      pitch,
    });

    // Collect metadata softly while waiting for audioStream so metadataStream closing never blocks
    const metadataChunks: Buffer[] = [];
    if (metadataStream) {
      metadataStream.on("data", (chunk: Buffer | string) => {
        metadataChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      metadataStream.on("error", () => {
        // ignore metadata errors; audio stream carries the synthesis status
      });
    }

    const audioBuffer = await collectStreamBuffer(audioStream);

    if (audioBuffer.length === 0) {
      throw new Error("Voice service returned empty audio.");
    }

    return {
      audioBuffer,
      metadataRaw: Buffer.concat(metadataChunks).toString("utf8"),
    };
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SingRequestBody;
    const lines = Array.isArray(body.lines)
      ? body.lines
          .map((l) => String(l).trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 8)
      : [];

    if (lines.length === 0) {
      return NextResponse.json(
        { error: "No lyrics provided." },
        { status: 400 }
      );
    }

    const requestedVoiceId =
      body.voiceId && VALID_NEURAL_VOICE_IDS.has(body.voiceId)
        ? body.voiceId
        : DEFAULT_NEURAL_VOICE_ID;

    const { rate, pitch, estimatedPauseMs } = getProsodySettings(
      body.mood,
      body.genre
    );
    const formattedText = formatLyricsForNeuralVoice(lines);

    // Microsoft's free Edge WebSocket randomly drops ~20-30% of connections (ECONNRESET),
    // so retry up to 4 times with short backoff across reliable voices.
    const fallbackPool = [
      "en-US-AvaNeural",
      "en-GB-SoniaNeural",
      "en-US-AndrewNeural",
      "en-US-EmmaNeural",
    ].filter((v) => v !== requestedVoiceId);
    const attempts = [
      requestedVoiceId,
      requestedVoiceId,
      fallbackPool[0],
      fallbackPool[1],
    ];

    let lastError: unknown = null;
    for (let i = 0; i < attempts.length; i++) {
      const candidateVoice = attempts[i];
      try {
        const result = await synthesizeWithEdgeTts(
          formattedText,
          candidateVoice,
          rate,
          pitch
        );
        const timings = parseBoundaryTimings(
          result.metadataRaw,
          lines,
          estimatedPauseMs
        );
        return NextResponse.json({
          audioBase64: result.audioBuffer.toString("base64"),
          mimeType: "audio/mpeg",
          voiceId: candidateVoice,
          timings,
        });
      } catch (err) {
        lastError = err;
        if (i < attempts.length - 1) {
          await new Promise((r) => setTimeout(r, 260 * (i + 1)));
        }
      }
    }

    const message =
      lastError instanceof Error
        ? lastError.message
        : "Could not synthesize vocal audio.";
    return NextResponse.json({ error: message }, { status: 502 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not synthesize vocal audio.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
