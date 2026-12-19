import type { GenreOption } from "@/types/lyrics";

export interface NeuralVoiceOption {
  id: string;
  label: string;
  style: string;
  locale: string;
}

export const NEURAL_VOICES: NeuralVoiceOption[] = [
  {
    id: "en-US-AvaNeural",
    label: "Ava",
    style: "Warm & Expressive",
    locale: "en-US",
  },
  {
    id: "en-US-AndrewNeural",
    label: "Andrew",
    style: "Intimate & Natural",
    locale: "en-US",
  },
  {
    id: "en-US-EmmaNeural",
    label: "Emma",
    style: "Soft & Poetic",
    locale: "en-US",
  },
  {
    id: "en-IN-NeerjaExpressiveNeural",
    label: "Neerja",
    style: "Expressive & Warm",
    locale: "en-IN",
  },
  {
    id: "en-GB-SoniaNeural",
    label: "Sonia",
    style: "Velvet British",
    locale: "en-GB",
  },
  {
    id: "en-US-BrianNeural",
    label: "Brian",
    style: "Deep & Calm",
    locale: "en-US",
  },
];

export const DEFAULT_NEURAL_VOICE_ID = NEURAL_VOICES[0].id;

export const VALID_NEURAL_VOICE_IDS = new Set(NEURAL_VOICES.map((v) => v.id));

/** Friendly display names for the bundled background scores in public/audio/ */
export const TRACK_DISPLAY_NAMES: Record<string, string> = {
  "lofi-guitar": "Warm Jazz Guitar",
  "piano-strings": "Piano & Strings",
  "cinematic-piano": "Cinematic Piano",
};

/** Expected slug filenames inside public/audio/ for automatic genre matching */
export const GENRE_AUDIO_SLUGS: Record<GenreOption, string[]> = {
  "Indie Folk": ["indie-folk", "piano-strings", "indie", "folk", "acoustic"],
  "Lo-Fi Hip-Hop": ["lofi-hip-hop", "lo-fi-hip-hop", "lofi-guitar", "lofi", "lo-fi"],
  "80s Synth-Pop": ["synth-pop", "80s-synth-pop", "cinematic-piano", "synthwave", "pop"],
  "Midnight R&B": ["midnight-rb", "midnight-rnb", "lofi-guitar", "rnb", "rb", "soul"],
  "Alternative Rock": ["alternative-rock", "alt-rock", "cinematic-piano", "rock"],
};

export interface AudioTrackItem {
  url: string;
  label: string;
}

export interface AudioTrackManifest {
  /** All discovered audio URLs under /audio/... */
  tracks: string[];
  /** Friendly labels for each track */
  trackItems: AudioTrackItem[];
  /** Best matched track URL per genre (null when public/audio/ is empty) */
  byGenre: Record<GenreOption, string | null>;
}

/** Static manifest used on GitHub Pages where Node API routes are unavailable. */
export function getBundledAudioManifest(): AudioTrackManifest {
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
  const lofiGuitar = `${basePath}/audio/lofi-guitar.mp3`;
  const pianoStrings = `${basePath}/audio/piano-strings.mp3`;
  const cinematicPiano = `${basePath}/audio/cinematic-piano.mp3`;

  return {
    tracks: [cinematicPiano, lofiGuitar, pianoStrings],
    trackItems: [
      { url: cinematicPiano, label: "Cinematic Piano" },
      { url: lofiGuitar, label: "Warm Jazz Guitar" },
      { url: pianoStrings, label: "Piano & Strings" },
    ],
    byGenre: {
      "Indie Folk": pianoStrings,
      "Lo-Fi Hip-Hop": lofiGuitar,
      "80s Synth-Pop": cinematicPiano,
      "Midnight R&B": lofiGuitar,
      "Alternative Rock": cinematicPiano,
    },
  };
}
