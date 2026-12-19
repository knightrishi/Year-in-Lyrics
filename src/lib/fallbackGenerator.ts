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
  const minor = new Set([
    "a", "an", "and", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with",
  ]);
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

/** Deterministic PRNG (Mulberry32) so every distinct seed yields a fresh mix across all lines. */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function randomDuration(rng: () => number, minSec = 148, maxSec = 285): string {
  const total = minSec + Math.floor(rng() * (maxSec - minSec));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const MOOD_TITLES: Record<MoodOption, string[]> = {
  Bittersweet: [
    "Gold in the Static",
    "Half-Lit Polaroids",
    "Salt & Amber",
    "Goodbye in Echoes",
    "Honey on the Bruise",
    "Fading Harbor Lights",
    "Silver Between Shadows",
    "Tender Detours",
    "Warm Glass Winter",
    "Letters Left Unsent",
  ],
  "Chaotic & Loud": [
    "Velvet Static",
    "Midnight Feedback",
    "Sparks on Tape",
    "Fever & Distortion",
    "Crash Course Chorus",
    "Redline Serenade",
    "Siren Season",
    "Riot in Stereo",
    "Static & Gasoline",
    "Broken Amp Lullaby",
  ],
  "Quiet & Healing": [
    "Softly Rebuilt",
    "Morning Window Light",
    "Still Water Songs",
    "Paper Lantern Calm",
    "Slow Sunday Bloom",
    "Gentle Architecture",
    "Kettle & Rain",
    "Unrushed Skies",
    "Linen & Cedar",
    "Room to Breathe",
  ],
  "Electric & Bold": [
    "Neon Afterglow",
    "High Voltage Year",
    "No Turning Back",
    "Wildfire Frequency",
    "Chrome Horizon",
    "Full Volume Truth",
    "Pulse & Confetti",
    "Outrun the Dark",
    "Bright Wire Hearts",
    "Skyline Ignition",
  ],
  Nostalgic: [
    "Cassette for December",
    "Faded Porch Lights",
    "Echoes on Vinyl",
    "Late Autumn Tapes",
    "Dust on the Needle",
    "Sepia Freeway",
    "Rewind to Summer",
    "Super 8 Memories",
    "Borrowing Yesterday",
    "Old Radio Warmth",
  ],
};

const MOOD_ADJECTIVES: Record<MoodOption, string[]> = {
  Bittersweet: ["Amber", "Golden", "Quiet", "Fading", "Silver", "Tender", "Dusk", "Soft"],
  "Chaotic & Loud": ["Electric", "Cracked", "Midnight", "Burning", "Restless", "Loud", "Wild", "Blurred"],
  "Quiet & Healing": ["Still", "Slow", "Warm", "Paper", "Linen", "Gentle", "Open", "Clear"],
  "Electric & Bold": ["Neon", "Vivid", "Solar", "Chrome", "Bold", "Radiant", "Live", "Fearless"],
  Nostalgic: ["Faded", "Vinyl", "Dusty", "Autumn", "Polaroid", "Sepia", "Borrowed", "Analog"],
};

const MOOD_NOUNS: Record<MoodOption, string[]> = {
  Bittersweet: ["Letters", "Alibis", "Shoreline", "Echoes", "Windows", "Seasons", "Shadows", "Postcards"],
  "Chaotic & Loud": ["Static", "Sparks", "Sirens", "Detours", "Feedback", "Lightning", "Traffic", "Noise"],
  "Quiet & Healing": ["Mornings", "Gardens", "Harbors", "Lanterns", "Breath", "Bridges", "Sunlight", "Silence"],
  "Electric & Bold": ["Skyline", "Anthems", "Ignition", "Headlights", "Confetti", "Waves", "Satellites", "Flames"],
  Nostalgic: ["Cassettes", "Porchlight", "Tapes", "Photos", "Hallways", "Records", "Summers", "Rearview"],
};

const GENRE_IMAGERY: Record<GenreOption, string[]> = {
  "Indie Folk": [
    "porch-light strings",
    "cedar dust",
    "open-road chords",
    "rain on acoustic wood",
    "lantern-lit harmony",
    "paper-thin dusk",
  ],
  "Lo-Fi Hip-Hop": [
    "vinyl crackle",
    "rain-washed streetlights",
    "3 AM cassette hiss",
    "warm tape loops",
    "neon puddle ripples",
    "late-night keys",
  ],
  "80s Synth-Pop": [
    "neon horizon lines",
    "chrome arpeggios",
    "midnight highway glow",
    "analog chorus",
    "starlight synths",
    "electric dusk",
  ],
  "Midnight R&B": [
    "velvet basslines",
    "city-glass reflections",
    "slow-burn harmonies",
    "smoke & moonlight",
    "silk midnight chords",
    "candlelit static",
  ],
  "Alternative Rock": [
    "fuzzed-out guitars",
    "basement amplifiers",
    "thunder in the chorus",
    "bent steel strings",
    "rain-soaked asphalt",
    "distorted twilight",
  ],
};

function buildLinePools(
  mood: MoodOption,
  twist: string,
  highlight: string,
  struggle: string,
  motif: string
): [string[], string[], string[], string[]] {
  switch (mood) {
    case "Bittersweet":
      return [
        [
          `Everything shifted with ${twist},`,
          `I never saw ${twist} coming round the bend,`,
          `We rewrote the map the week of ${twist},`,
          `The seasons tilted once ${twist} arrived,`,
          `Two halves of a story met at ${twist},`,
          `Softly the plot broke open with ${twist},`,
        ],
        [
          `Through ${struggle}, I learned to bend and stay,`,
          `Carried ${struggle} till the static found an end,`,
          `Wore down our shoes walking through ${struggle},`,
          `Even ${struggle} left a quiet kind of grace,`,
          `I made my peace inside ${struggle} at dusk,`,
          `Held my breath past ${struggle} and the ache,`,
        ],
        [
          `Still holding onto ${highlight} in ${motif},`,
          `And when ${highlight} lit up the fading frame,`,
          `Yet ${highlight} still hums beneath my ribs,`,
          `Trading the hurt for ${highlight} and ${motif},`,
          `Kept the warmth of ${highlight} folded in my coat,`,
          `Painted ${highlight} across the evening sky,`,
        ],
        [
          `Half-broken, half-golden, I sang my way through.`,
          `Even the goodbye sounded sweeter than my name.`,
          `A silver-lined chorus the calendar forgives.`,
          `Bittersweet honey on the edge of the year.`,
          `Some endings glow softly like embers in rain.`,
          `Lost what I planned, kept the song that remained.`,
        ],
      ];
    case "Chaotic & Loud":
      return [
        [
          `Spinning off-axis when ${twist} hit the floor,`,
          `Out of the blue came ${twist} in full stride,`,
          `No warning lights before ${twist} took the wheel,`,
          `Shook every ceiling when ${twist} broke loose,`,
          `Tore up the quiet the night of ${twist},`,
          `All bets were off after ${twist} arrived,`,
        ],
        [
          `Turned ${struggle} into feedback at the door,`,
          `Fought ${struggle} with the amplifier wide,`,
          `Through ${struggle}, only chaos felt real,`,
          `Stared down ${struggle} in a blur of red lights,`,
          `Drove straight through ${struggle} with the windows down,`,
          `Laughed through ${struggle} while the speakers shook,`,
        ],
        [
          `Screaming out ${highlight} under ${motif},`,
          `Then ${highlight} cut right through the noise,`,
          `Till ${highlight} sparked across the midnight crowd,`,
          `Chasing ${highlight} past the city's last train,`,
          `Lit up ${highlight} like a match in the wind,`,
          `Broke into ${highlight} with ${motif} blasting high,`,
        ],
        [
          `Too loud to break, too alive to keep score.`,
          `A beautiful wreckage we danced on inside.`,
          `Twelve months of thunder played unafraid and loud.`,
          `Messy and breathless, we owned every scar.`,
          `Static in my veins and fire in the room.`,
          `If this year was chaos, I'd turn it up twice.`,
        ],
      ];
    case "Quiet & Healing":
      return [
        [
          `Slowly, after ${twist} rearranged the room,`,
          `When ${twist} softened everything I planned,`,
          `Dawn turned a corner around ${twist},`,
          `Gentle as rain came ${twist} to my door,`,
          `I stepped into stillness the day of ${twist},`,
          `New light arrived with ${twist} in my hands,`,
        ],
        [
          `I breathed through ${struggle} and watched the quiet bloom,`,
          `I left ${struggle} like footprints in the sand,`,
          `Out of ${struggle}, a calmer voice began,`,
          `I unpacked ${struggle} one morning at a time,`,
          `Letting ${struggle} rest where the shadows thin,`,
          `Mending the edges that ${struggle} wore down,`,
        ],
        [
          `Kept ${highlight} like sunlight on the floor,`,
          `Found ${highlight} waiting in ${motif},`,
          `Holding ${highlight} close against the winter chill,`,
          `Warming my hands beside ${highlight} and tea,`,
          `Saved ${highlight} for the quiet days ahead,`,
          `Let ${highlight} echo soft through ${motif},`,
        ],
        [
          `Learning how peace sounds behind a gentle door.`,
          `A steady heartbeat finally mine to command.`,
          `Whole in the silence, unhurried and still.`,
          `I grew back softer and stronger than before.`,
          `Nothing to prove when the room feels like home.`,
          `Every slow breath carried me back to myself.`,
        ],
      ];
    case "Electric & Bold":
      return [
        [
          `One spark from ${twist} and the skyline caught fire,`,
          `The script tore in half with ${twist} on the page,`,
          `Started with ${twist}, lit the fuse right away,`,
          `Hit full momentum the moment of ${twist},`,
          `Flipped every switch when ${twist} rolled in,`,
          `Claimed the horizon the week of ${twist},`,
        ],
        [
          `Turned ${struggle} into fuel and climbed higher,`,
          `Beat ${struggle} like a drum on the stage,`,
          `Walked straight through ${struggle} and refused to delay,`,
          `Outran ${struggle} with my eyes on the crest,`,
          `Wore ${struggle} like armor, never once hid,`,
          `Crossed ${struggle} at a hundred miles an hour,`,
        ],
        [
          `Chasing ${highlight} in ${motif},`,
          `Raised ${highlight} to the neon midnight sky,`,
          `Now ${highlight} shines like a crown in the dark,`,
          `Blasting ${highlight} through the open-roof drive,`,
          `Crowned the whole season with ${highlight} in gold,`,
          `Stepped into ${highlight} bathed in ${motif},`,
        ],
        [
          `Every pulse racing on an open live wire.`,
          `Zero hesitation, letting the whole year fly.`,
          `Every beat louder, every shadow a spark.`,
          `Built for the bright lights, never looking back.`,
          `Turn up the chorus—this chapter is mine.`,
          `High voltage courage from January to now.`,
        ],
      ];
    case "Nostalgic":
      return [
        [
          `Rewinding back to ${twist} in late-year light,`,
          `Somewhere between ${twist} and December rain,`,
          `Time folded gently around ${twist},`,
          `I keep a postcard stamped with ${twist},`,
          `Golden dust lingers over ${twist},`,
          `The reel still catches on the frame of ${twist},`,
        ],
        [
          `Remembering ${struggle} and how we made it right,`,
          `We outlasted ${struggle} and the growing pain,`,
          `Even ${struggle} feels tender in the rear-view glass,`,
          `Through ${struggle}, we kept our porch lights on,`,
          `Counting the miles past ${struggle} and fog,`,
          `Folding ${struggle} neatly inside an old coat,`,
        ],
        [
          `Pressing ${highlight} onto side A in ${motif},`,
          `Saved ${highlight} in the groove of an old B-side,`,
          `With ${highlight} glowing warm on cassette tape,`,
          `Tracing ${highlight} beneath the amber streetlamps,`,
          `Replay ${highlight} when the winter air turns thin,`,
          `Spinning ${highlight} softly in ${motif},`,
        ],
        [
          `Like a Polaroid that refuses to fade tonight.`,
          `Play it back softly whenever the years collide.`,
          `A season of ghosts I wouldn't dare escape.`,
          `Some memories stay warm long after the lights go out.`,
          `Still hear our laughter humming between the tracks.`,
          `Forever pressed gentle in the grooves of this year.`,
        ],
      ];
  }
}

function generateCandidateTitle(
  mood: MoodOption,
  twistNoun: string,
  highlightNoun: string,
  struggleNoun: string,
  rng: () => number
): string {
  const adj = pick(MOOD_ADJECTIVES[mood], rng);
  const noun = pick(MOOD_NOUNS[mood], rng);
  const curated = MOOD_TITLES[mood];

  const patterns = [
    () => pick(curated, rng),
    () => `${adj} ${noun}`,
    () => `${twistNoun} Echoes`,
    () => `After ${struggleNoun}`,
    () => `${adj} ${highlightNoun}`,
    () => `${highlightNoun} & ${noun}`,
    () => `Between ${twistNoun} & ${noun}`,
    () => `${noun} for ${highlightNoun}`,
    () => `Side A: ${twistNoun}`,
    () => `Notes on ${struggleNoun}`,
    () => `${adj} Nights, ${highlightNoun}`,
    () => `The ${twistNoun} Tapes`,
  ];

  return pick(patterns, rng)();
}

function generateTracklist(
  twistNoun: string,
  struggleNoun: string,
  highlightNoun: string,
  mood: MoodOption,
  rng: () => number
): string[] {
  const adj = pick(MOOD_ADJECTIVES[mood], rng);
  const t1 = pick(
    [
      `${twistNoun} (Intro)`,
      `The Night of ${twistNoun}`,
      `Detour: ${twistNoun}`,
      `First Sign of ${twistNoun}`,
      `${adj} ${twistNoun}`,
      `Before ${twistNoun}`,
    ],
    rng
  );
  const t2 = pick(
    [
      `Through ${struggleNoun}`,
      `Weight of ${struggleNoun}`,
      `Lessons in ${struggleNoun}`,
      `Static & ${struggleNoun}`,
      `Holding ${struggleNoun}`,
      `Past the ${struggleNoun}`,
    ],
    rng
  );
  const t3 = pick(
    [
      `${highlightNoun} Forever`,
      `Keep ${highlightNoun}`,
      `${highlightNoun} (Reprise)`,
      `Golden ${highlightNoun}`,
      `Echo of ${highlightNoun}`,
      `Finally, ${highlightNoun}`,
    ],
    rng
  );

  return [
    `01. ${t1} · ${randomDuration(rng, 142, 215)}`,
    `02. ${t2} · ${randomDuration(rng, 195, 265)}`,
    `03. ${t3} · ${randomDuration(rng, 180, 290)}`,
  ];
}

export function generateFallbackLyrics(input: QuizInput): GeneratedLyrics {
  const baseSeed =
    typeof input.variation === "number" && input.variation !== 0
      ? input.variation
      : Math.floor(Math.random() * 2147483647) + Date.now();
  const rng = createRng(Math.abs(Math.trunc(baseSeed)));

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

  const genreMotif = pick(GENRE_IMAGERY[genre], rng);

  const excludedTitles = new Set(
    (input.excludeTitles ?? []).map((t) => t.trim().toLowerCase())
  );
  const excludedLines = new Set(
    (input.excludeLyrics ?? []).map((l) => l.trim().toLowerCase())
  );

  // Pick a fresh album title not in recent history
  let albumTitle = generateCandidateTitle(
    mood,
    twistNoun,
    highlightNoun,
    struggleNoun,
    rng
  );
  for (let i = 0; i < 30 && excludedTitles.has(albumTitle.toLowerCase()); i++) {
    albumTitle = generateCandidateTitle(
      mood,
      twistNoun,
      highlightNoun,
      struggleNoun,
      rng
    );
  }

  // Pick a fresh 4-line chorus combining independent poetic lines per slot
  const [pool1, pool2, pool3, pool4] = buildLinePools(
    mood,
    twistClause,
    highlightClause,
    struggleClause,
    genreMotif
  );

  const pickFresh = (pool: string[]): string => {
    const fresh = pool.filter((l) => !excludedLines.has(l.trim().toLowerCase()));
    return pick(fresh.length > 0 ? fresh : pool, rng);
  };

  const lyrics = [
    pickFresh(pool1),
    pickFresh(pool2),
    pickFresh(pool3),
    pickFresh(pool4),
  ];

  const tracklist = generateTracklist(
    twistNoun,
    struggleNoun,
    highlightNoun,
    mood,
    rng
  );

  const visualPrompt = `Editorial 35mm film album cover in a ${mood.toLowerCase()} ${genre.toLowerCase()} aesthetic, evocative of ${highlightClause} and ${twistClause}, soft grain, dramatic shadow and warm rim light.`;

  return {
    albumTitle,
    lyrics,
    tracklist,
    visualPrompt,
    source: "template",
  };
}
