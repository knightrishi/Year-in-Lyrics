import type { GenreOption, MoodOption, ThemeId } from "@/types/lyrics";

export interface PosterTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  /** CSS background gradient/color for the 9:16 poster */
  background: string;
  /** Subtle radial atmospheric glow inside poster */
  glow: string;
  /** Primary high-contrast text color */
  textPrimary: string;
  /** Secondary accessible text color for labels and tracklist */
  textSecondary: string;
  /** Accent color for borders, badges, and vinyl center */
  accent: string;
  /** Accent text color when sitting on top of accent */
  accentContrast: string;
  /** Subtle hairline border color */
  border: string;
  /** Surface tint for album frame or tracklist card */
  cardSurface: string;
  /** Vinyl record disc color */
  vinylDisc: string;
  /** Vinyl groove ring stroke */
  vinylGroove: string;
  /** Duotone overlay gradient for uploaded photo */
  photoOverlay: string;
  /** CSS filter applied to uploaded photo for cohesive aesthetic */
  photoFilter: string;
  /** Film grain opacity (0 - 1) */
  grainOpacity: number;
  /** Swatch preview colors for theme selector */
  swatches: [string, string, string];
  /** Optional subtle paper/grid pattern style */
  patternType: "radial" | "paper" | "neon" | "vinyl";
}

export const POSTER_THEMES: Record<ThemeId, PosterTheme> = {
  "golden-hour": {
    id: "golden-hour",
    name: "Golden Hour Sunset",
    tagline: "Amber dusk, warm film, terracotta glow",
    background:
      "linear-gradient(165deg, #2D1410 0%, #6D291C 38%, #B64E28 72%, #D98A4E 100%)",
    glow: "radial-gradient(circle at 75% 22%, rgba(255, 214, 153, 0.34), transparent 55%)",
    textPrimary: "#FFF7EC",
    textSecondary: "#F8DEC3",
    accent: "#F6BA6F",
    accentContrast: "#25110B",
    border: "rgba(255, 232, 204, 0.28)",
    cardSurface: "rgba(33, 14, 10, 0.38)",
    vinylDisc: "#1D100C",
    vinylGroove: "rgba(246, 186, 111, 0.22)",
    photoOverlay:
      "linear-gradient(180deg, rgba(182, 78, 40, 0.32) 0%, rgba(45, 20, 16, 0.55) 100%)",
    photoFilter: "sepia(0.35) contrast(1.08) saturate(1.15) brightness(0.92)",
    grainOpacity: 0.16,
    swatches: ["#3B1812", "#C0562B", "#F6BA6F"],
    patternType: "radial",
  },
  "midnight-vinyl": {
    id: "midnight-vinyl",
    name: "Midnight Vinyl",
    tagline: "Obsidian sleeve, silver ink, 2 AM calm",
    background:
      "linear-gradient(170deg, #090C15 0%, #101729 52%, #1B243D 100%)",
    glow: "radial-gradient(circle at 28% 28%, rgba(140, 174, 240, 0.20), transparent 58%)",
    textPrimary: "#F5F7FA",
    textSecondary: "#C5D0E6",
    accent: "#9DB8F2",
    accentContrast: "#090D16",
    border: "rgba(197, 208, 230, 0.22)",
    cardSurface: "rgba(9, 12, 21, 0.54)",
    vinylDisc: "#06080F",
    vinylGroove: "rgba(197, 208, 230, 0.18)",
    photoOverlay:
      "linear-gradient(180deg, rgba(27, 36, 61, 0.35) 0%, rgba(9, 12, 21, 0.62) 100%)",
    photoFilter: "grayscale(0.55) contrast(1.12) brightness(0.90)",
    grainOpacity: 0.14,
    swatches: ["#090C15", "#1B243D", "#9DB8F2"],
    patternType: "vinyl",
  },
  "warm-zine": {
    id: "warm-zine",
    name: "Warm Paper Zine",
    tagline: "Archival newsprint, ink black, vermilion stamp",
    background:
      "linear-gradient(180deg, #F6EFE3 0%, #EFE4D3 55%, #E8DAC4 100%)",
    glow: "radial-gradient(circle at 80% 18%, rgba(196, 70, 47, 0.10), transparent 50%)",
    textPrimary: "#191512",
    textSecondary: "#4A3F37",
    accent: "#B83B28",
    accentContrast: "#FFF9F2",
    border: "rgba(25, 21, 18, 0.22)",
    cardSurface: "rgba(255, 250, 242, 0.58)",
    vinylDisc: "#1D1916",
    vinylGroove: "rgba(246, 239, 227, 0.18)",
    photoOverlay:
      "linear-gradient(180deg, rgba(184, 59, 40, 0.14) 0%, rgba(25, 21, 18, 0.25) 100%)",
    photoFilter: "sepia(0.28) contrast(1.1) grayscale(0.25)",
    grainOpacity: 0.2,
    swatches: ["#F6EFE3", "#191512", "#B83B28"],
    patternType: "paper",
  },
  "neon-noir": {
    id: "neon-noir",
    name: "Neon Noir",
    tagline: "Rain-slicked midnight, plum & electric rose",
    background:
      "linear-gradient(165deg, #090611 0%, #190D29 48%, #281038 82%, #131B2E 100%)",
    glow: "radial-gradient(circle at 78% 24%, rgba(244, 93, 168, 0.28), transparent 52%)",
    textPrimary: "#FAF6FF",
    textSecondary: "#DECFF2",
    accent: "#FF6FB5",
    accentContrast: "#14061C",
    border: "rgba(244, 150, 210, 0.26)",
    cardSurface: "rgba(11, 7, 19, 0.58)",
    vinylDisc: "#0B0712",
    vinylGroove: "rgba(255, 111, 181, 0.24)",
    photoOverlay:
      "linear-gradient(135deg, rgba(255, 111, 181, 0.28) 0%, rgba(44, 184, 212, 0.22) 55%, rgba(9, 6, 17, 0.55) 100%)",
    photoFilter: "contrast(1.15) saturate(1.22) brightness(0.88)",
    grainOpacity: 0.15,
    swatches: ["#090611", "#281038", "#FF6FB5"],
    patternType: "neon",
  },
};

export const THEME_LIST: PosterTheme[] = [
  POSTER_THEMES["golden-hour"],
  POSTER_THEMES["midnight-vinyl"],
  POSTER_THEMES["warm-zine"],
  POSTER_THEMES["neon-noir"],
];

export const MOOD_OPTIONS: {
  value: MoodOption;
  subtitle: string;
  accent: string;
}[] = [
  {
    value: "Bittersweet",
    subtitle: "Silver linings inside quiet goodbyes",
    accent: "#E39A67",
  },
  {
    value: "Chaotic & Loud",
    subtitle: "Fast turns, late nights, static & sparks",
    accent: "#EF6A5B",
  },
  {
    value: "Quiet & Healing",
    subtitle: "Slow mornings, deep breaths, steady ground",
    accent: "#88B99D",
  },
  {
    value: "Electric & Bold",
    subtitle: "Big leaps, bright lights, full volume",
    accent: "#F274B8",
  },
  {
    value: "Nostalgic",
    subtitle: "Polaroid warmth & familiar melodies",
    accent: "#9AB4EC",
  },
];

export const GENRE_OPTIONS: {
  value: GenreOption;
  bpm: string;
}[] = [
  { value: "Indie Folk", bpm: "Acoustic & Intimate" },
  { value: "Lo-Fi Hip-Hop", bpm: "Dusty Beats & Rain" },
  { value: "80s Synth-Pop", bpm: "Analog Neon Pulse" },
  { value: "Midnight R&B", bpm: "Velvet & Late Hours" },
  { value: "Alternative Rock", bpm: "Guitars & Catharsis" },
];
