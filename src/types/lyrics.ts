export type MoodOption =
  | "Bittersweet"
  | "Chaotic & Loud"
  | "Quiet & Healing"
  | "Electric & Bold"
  | "Nostalgic";

export type GenreOption =
  | "Indie Folk"
  | "Lo-Fi Hip-Hop"
  | "80s Synth-Pop"
  | "Midnight R&B"
  | "Alternative Rock";

export type ThemeId =
  | "golden-hour"
  | "midnight-vinyl"
  | "warm-zine"
  | "neon-noir";

export interface QuizInput {
  name: string;
  mood: MoodOption;
  genre: GenreOption;
  plotTwist: string;
  highlight: string;
  struggle: string;
  theme: ThemeId;
  photoDataUrl?: string | null;
  variation?: number;
  excludeTitles?: string[];
  excludeLyrics?: string[];
}

export interface GeneratedLyrics {
  albumTitle: string;
  lyrics: string[];
  tracklist: string[];
  visualPrompt: string;
  source?: "ai" | "template";
}

export interface PosterData {
  artistName: string;
  genreLabel: string;
  albumTitle: string;
  lyrics: string[];
  tracklist: string[];
  theme: ThemeId;
  photoDataUrl?: string | null;
  visualPrompt?: string;
}
