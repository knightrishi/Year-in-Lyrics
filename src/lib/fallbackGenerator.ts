import type {
  GeneratedLyrics,
  GenreOption,
  MoodOption,
  QuizInput,
} from "@/types/lyrics";

function normalizePhrase(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
  if (!cleaned) return fallback;
  return cleaned;
}

const PAST_TO_GERUND: Record<string, string> = {
  moved: "moving",
  booked: "booking",
  changed: "changing",
  met: "meeting",
  started: "starting",
  learned: "learning",
  found: "finding",
  left: "leaving",
  lost: "losing",
  built: "building",
  wrote: "writing",
  flew: "flying",
  took: "taking",
  made: "making",
  kept: "keeping",
  quit: "quitting",
  broke: "breaking",
  chose: "choosing",
  drove: "driving",
  watched: "watching",
  launched: "launching",
};

function condenseClause(raw: string, maxWords = 6): string {
  const withoutLead = raw
    .replace(/^(i |we |my |when i |that i |there was )/i, "")
    .trim();
  const words = withoutLead.split(/\s+/).filter(Boolean);
  if (words.length === 0) return withoutLead;

  const firstLower = words[0].toLowerCase();
  if (PAST_TO_GERUND[firstLower]) {
    words[0] = PAST_TO_GERUND[firstLower];
  }

  if (words.length <= maxWords) return words.join(" ");
  return words.slice(0, maxWords).join(" ");
}

function toTitleCase(text: string): string {
  const minor = new Set(["a", "an", "and", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with"]);
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && minor.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function extractKeyNoun(raw: string, fallback: string): string {
  const stopWords = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "my", "our", "your", "was", "were", "is", "are", "it",
    "this", "that", "year", "into", "from", "about", "when", "after", "before",
    "how", "i", "me", "we", "they", "had", "have", "got", "made", "kept",
    "very", "really", "most", "biggest", "unexpected", "moment", "thing",
    "across", "around", "through", "without", "until", "finally",
    "moved", "booked", "changed", "started", "learned", "learning", "finding",
    "trying", "watching", "launching", "going", "making", "taking", "feeling",
  ]);
  const tokens = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  if (tokens.length === 0) return fallback;
  return toTitleCase(tokens.slice(0, 2).join(" "));
}

const MOOD_TITLES: Record<MoodOption, string[]> = {
  Bittersweet: [
    "Gold in the Static",
    "Half-Lit Polaroids",
    "Salt & Amber",
    "Goodbye in Echoes",
  ],
  "Chaotic & Loud": [
    "Velvet Static",
    "Midnight Feedback",
    "Sparks on Tape",
    "Fever & Distortion",
  ],
  "Quiet & Healing": [
    "Softly Rebuilt",
    "Morning Window Light",
    "Still Water Songs",
    "Paper Lantern Calm",
  ],
  "Electric & Bold": [
    "Neon Afterglow",
    "High Voltage Year",
    "No Turning Back",
    "Wildfire Frequency",
  ],
  Nostalgic: [
    "Cassette for December",
    "Faded Porch Lights",
    "Echoes on Vinyl",
    "Late Autumn Tapes",
  ],
};

const GENRE_IMAGERY: Record<GenreOption, string[]> = {
  "Indie Folk": ["porch-light strings", "cedar dust", "open-road chords", "rain on acoustic wood"],
  "Lo-Fi Hip-Hop": ["vinyl crackle", "rain-washed streetlights", "3 AM cassette hiss", "warm tape loops"],
  "80s Synth-Pop": ["neon horizon lines", "chrome arpeggios", "midnight highway glow", "analog chorus"],
  "Midnight R&B": ["velvet basslines", "city-glass reflections", "slow-burn harmonies", "smoke & moonlight"],
  "Alternative Rock": ["fuzzed-out guitars", "basement amplifiers", "thunder in the chorus", "bent steel strings"],
};

const TRACK_DURATIONS = [
  ["02:54", "03:41", "04:12"],
  ["03:18", "04:05", "03:36"],
  ["02:48", "03:52", "04:19"],
  ["03:07", "03:34", "04:28"],
];

export function generateFallbackLyrics(input: QuizInput): GeneratedLyrics {
  const seed = Math.abs(input.variation ?? 0);
  const mood = input.mood;
  const genre = input.genre;

  const plotTwist = normalizePhrase(input.plotTwist, "a sudden turn in the road");
  const highlight = normalizePhrase(input.highlight, "one golden night we kept");
  const struggle = normalizePhrase(input.struggle, "the nights that tested my nerve");

  const twistClause = condenseClause(plotTwist, 6).toLowerCase();
  const highlightClause = condenseClause(highlight, 6).toLowerCase();
  const struggleClause = condenseClause(struggle, 6).toLowerCase();

  const twistNoun = extractKeyNoun(plotTwist, "Sudden Turn");
  const highlightNoun = extractKeyNoun(highlight, "Golden Hour");
  const struggleNoun = extractKeyNoun(struggle, "Heavy Rain");

  const genreMotif =
    GENRE_IMAGERY[genre][seed % GENRE_IMAGERY[genre].length];

  const titlePool = MOOD_TITLES[mood];
  const candidateTitles = [
    ...titlePool,
    `${twistNoun} Echoes`,
    `After ${struggleNoun}`,
  ];
  const albumTitle = candidateTitles[seed % candidateTitles.length];

  const chorusTemplates: Record<MoodOption, string[][]> = {
    Bittersweet: [
      [
        `Everything shifted with ${twistClause},`,
        `Through ${struggleClause}, I learned to bend and stay,`,
        `Still holding onto ${highlightClause} in ${genreMotif},`,
        `Half-broken, half-golden, I sang my way through.`,
      ],
      [
        `I never saw ${twistClause} coming round the bend,`,
        `Carried ${struggleClause} till the static found an end,`,
        `And when ${highlightClause} lit up the fading frame,`,
        `Even the goodbye sounded sweeter than my name.`,
      ],
      [
        `We rewrote the map the week of ${twistClause},`,
        `Wore down our shoes walking through ${struggleClause},`,
        `Yet ${highlightClause} still hums beneath my ribs,`,
        `A silver-lined chorus the calendar forgives.`,
      ],
    ],
    "Chaotic & Loud": [
      [
        `Spinning off-axis when ${twistClause} hit the floor,`,
        `Turned ${struggleClause} into feedback at the door,`,
        `Screaming out ${highlightClause} under ${genreMotif},`,
        `Too loud to break, too alive to keep score.`,
      ],
      [
        `Out of the blue came ${twistClause} in full stride,`,
        `Fought ${struggleClause} with the amplifier wide,`,
        `Then ${highlightClause} cut right through the noise,`,
        `A beautiful wreckage we danced on inside.`,
      ],
      [
        `No warning lights before ${twistClause} took the wheel,`,
        `Through ${struggleClause}, only chaos felt real,`,
        `Till ${highlightClause} sparked across the midnight crowd,`,
        `Twelve months of thunder played unapologetically loud.`,
      ],
    ],
    "Quiet & Healing": [
      [
        `Slowly, after ${twistClause} rearranged the room,`,
        `I breathed through ${struggleClause} and watched the quiet bloom,`,
        `Kept ${highlightClause} like sunlight on the floor,`,
        `Learning how peace sounds behind a gentle door.`,
      ],
      [
        `When ${twistClause} softened everything I planned,`,
        `I left ${struggleClause} like footprints in the sand,`,
        `Found ${highlightClause} waiting in ${genreMotif},`,
        `A steady heartbeat finally mine to command.`,
      ],
      [
        `Out of ${struggleClause}, a calmer voice began,`,
        `Tracing ${twistClause} with an open, steady hand,`,
        `Holding ${highlightClause} close against the winter chill,`,
        `Whole in the silence, unhurried and still.`,
      ],
    ],
    "Electric & Bold": [
      [
        `One spark from ${twistClause} and the skyline caught fire,`,
        `Turned ${struggleClause} into fuel and climbed higher,`,
        `Chasing ${highlightClause} in ${genreMotif},`,
        `Every pulse racing on an open live wire.`,
      ],
      [
        `The script tore in half with ${twistClause} on the page,`,
        `Beat ${struggleClause} like a drum on the stage,`,
        `Raised ${highlightClause} to the neon midnight sky,`,
        `Zero hesitation, letting the whole year fly.`,
      ],
      [
        `Started with ${twistClause}, lit the fuse right away,`,
        `Walked straight through ${struggleClause} and refused to delay,`,
        `Now ${highlightClause} shines like a crown in the dark,`,
        `Every beat louder, every shadow a spark.`,
      ],
    ],
    Nostalgic: [
      [
        `Rewinding back to ${twistClause} in late-year light,`,
        `Remembering ${struggleClause} and how we made it right,`,
        `Pressing ${highlightClause} onto side A in ${genreMotif},`,
        `Like a Polaroid that refuses to fade tonight.`,
      ],
      [
        `Somewhere between ${twistClause} and December rain,`,
        `We outlasted ${struggleClause} and the growing pain,`,
        `Saved ${highlightClause} in the groove of an old B-side,`,
        `Play it back softly whenever the years collide.`,
      ],
      [
        `Time folded gently around ${twistClause},`,
        `Even ${struggleClause} feels tender in the rear-view glass,`,
        `With ${highlightClause} glowing warm on cassette tape,`,
        `A season of ghosts I wouldn't dare escape.`,
      ],
    ],
  };

  const variants = chorusTemplates[mood];
  const lyrics = variants[seed % variants.length];

  const durations = TRACK_DURATIONS[seed % TRACK_DURATIONS.length];
  const trackPrefixes = [
    [
      `01. ${twistNoun} (Intro) · ${durations[0]}`,
      `02. Through ${struggleNoun} · ${durations[1]}`,
      `03. ${highlightNoun} Forever · ${durations[2]}`,
    ],
    [
      `01. The Night of ${twistNoun} · ${durations[0]}`,
      `02. Weight of ${struggleNoun} · ${durations[1]}`,
      `03. Keep ${highlightNoun} · ${durations[2]}`,
    ],
    [
      `01. Detour: ${twistNoun} · ${durations[0]}`,
      `02. Lessons in ${struggleNoun} · ${durations[1]}`,
      `03. ${highlightNoun} (Reprise) · ${durations[2]}`,
    ],
  ];

  const tracklist = trackPrefixes[seed % trackPrefixes.length];

  const visualPrompt = `Editorial 35mm film album cover in a ${mood.toLowerCase()} ${genre.toLowerCase()} aesthetic, evocative of ${highlightClause} and ${twistClause}, soft grain, dramatic shadow and warm rim light.`;

  return {
    albumTitle,
    lyrics,
    tracklist,
    visualPrompt,
    source: "template",
  };
}
