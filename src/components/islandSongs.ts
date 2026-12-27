// Original background music for Infinity Island, written as text so it stays
// readable: one bar per string, eight eighth-note steps per bar.
//   C5  a note (sharps as F#4, flats as Bb3)
//   -   hold the previous note one more step
//   .   rest
// Chords are named per bar (F, Am, G7, Bm …) and voiced automatically.

export type Track =
  | 'title'
  | 'spring'
  | 'summer'
  | 'fall'
  | 'winter'
  | 'night'
  | 'cave'
  | 'sea';
export type Lead = 'keys' | 'flute' | 'pluck' | 'musicbox' | 'bell' | 'reed';
export type Hit = { m: number; steps: number };
export type Section = {
  lead: (Hit | null)[];
  chords: number[][];
  roots: number[];
};
export type Song = {
  bpm: number;
  lead: Lead;
  second?: Lead;
  swing: number;
  bass: 'root' | 'walk' | 'pulse' | 'none';
  drums: string;
  sections: Record<string, Section>;
  form: string[];
};

const names: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
export function midi(note: string) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!m) throw Error('Bad note ' + note);
  const shift = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (+m[3] + 1) + names[m[1]] + shift;
}
/** Chord name to a close voicing around middle C, plus its bass root. */
export function chord(name: string) {
  const m = /^([A-G][#b]?)(m7|maj7|m|7|sus)?$/.exec(name);
  if (!m) throw Error('Bad chord ' + name);
  const root = midi(m[1] + '3') % 12;
  const kind = m[2] || '';
  const shape =
    kind === 'm'
      ? [0, 3, 7]
      : kind === 'm7'
        ? [0, 3, 7, 10]
        : kind === '7'
          ? [0, 4, 7, 10]
          : kind === 'maj7'
            ? [0, 4, 7, 11]
            : kind === 'sus'
              ? [0, 5, 7]
              : [0, 4, 7];
  // Keep every voicing between G3 and F#4, and the bass between E2 and D#3.
  const notes = shape.map((s) => 55 + ((root + s + 5) % 12));
  return {
    notes: notes.sort((a, b) => a - b),
    root: 40 + ((root + 8) % 12),
  };
}
function section(bars: string[], chords: string[]): Section {
  if (bars.length !== chords.length) throw Error('Bars and chords differ');
  const steps = bars.flatMap((b) => {
    const t = b.trim().split(/\s+/);
    if (t.length !== 8) throw Error('Bar needs 8 steps: ' + b);
    return t;
  });
  const lead: (Hit | null)[] = steps.map(() => null);
  steps.forEach((s, i) => {
    if (s === '.' || s === '-') return;
    let n = 1;
    while (steps[i + n] === '-') n++;
    lead[i] = { m: midi(s), steps: n };
  });
  const voiced = chords.map(chord);
  return {
    lead,
    chords: voiced.map((c) => c.notes),
    roots: voiced.map((c) => c.root),
  };
}

export const songs: Record<Track, Song> = {
  // Title: a music box over soft strings, C major.
  title: {
    bpm: 76,
    lead: 'musicbox',
    swing: 0,
    bass: 'root',
    drums: '',
    form: ['A', 'B', 'A'],
    sections: {
      A: section(
        [
          'E5 - G5 - C6 - - -',
          'B5 - A5 - E5 - - -',
          'F5 - A5 - C6 - B5 A5',
          'G5 - - - D5 - - -',
          'E5 - G5 - C6 - E6 -',
          'D6 - C6 - A5 - - -',
          'A5 - G5 - F5 - A5 -',
          'G5 - - - - - . .',
        ],
        ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'Gsus'],
      ),
      B: section(
        [
          'A5 - C6 - F6 - E6 -',
          'D6 - B5 - G5 - - -',
          'G5 - B5 - E6 - D6 -',
          'C6 - - - A5 - - -',
          'F5 - A5 - C6 - - -',
          'B5 - D6 - G5 - - -',
          'C6 - - - - - - -',
          '. . . . . . . .',
        ],
        ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
      ),
    },
  },
  // Spring: bright keys and a flute answer, F major.
  spring: {
    bpm: 96,
    lead: 'keys',
    second: 'flute',
    swing: 0.08,
    bass: 'walk',
    drums: '. . s . . . s .',
    form: ['A', 'B', 'A'],
    sections: {
      A: section(
        [
          'A4 - C5 - F5 - E5 D5',
          'C5 - - - G4 - A4 Bb4',
          'A4 - F4 - D5 - C5 A4',
          'Bb4 - - - . . A4 Bb4',
          'C5 - F5 - A5 - G5 F5',
          'E5 - - C5 D5 - E5 -',
          'F5 - D5 - Bb4 - C5 D5',
          'C5 - - - . . . .',
        ],
        ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'],
      ),
      B: section(
        [
          'D5 - E5 F5 A5 - F5 -',
          'E5 - - - C5 - A4 -',
          'D5 - C5 Bb4 F5 - D5 -',
          'C5 - - - A4 - C5 -',
          'Bb4 - D5 - G5 - F5 E5',
          'E5 - C5 - G4 - Bb4 -',
          'A4 - - - - - . .',
          '. . . . C5 . F5 .',
        ],
        ['Dm', 'Am', 'Bb', 'F', 'Gm', 'C', 'F', 'F'],
      ),
    },
  },
  // Summer: a plucked guitar with a lazy swing, D major.
  summer: {
    bpm: 108,
    lead: 'pluck',
    second: 'keys',
    swing: 0.18,
    bass: 'pulse',
    drums: 'k . s r . k s .',
    form: ['A', 'B', 'A'],
    sections: {
      A: section(
        [
          'F#5 . A5 . F#5 E5 D5 .',
          'B4 - D5 - G5 - F#5 E5',
          'D5 . F#5 . B4 - D5 .',
          'C#5 - - - E5 - A4 -',
          'F#5 . A5 . D6 - A5 F#5',
          'G5 - F#5 E5 D5 - B4 -',
          'E5 - G5 - B5 - G5 E5',
          'A5 - - - C#5 - E5 -',
        ],
        ['D', 'G', 'Bm', 'A', 'D', 'G', 'Em', 'A'],
      ),
      B: section(
        [
          'D5 - B4 - G4 - B4 D5',
          'E5 - C#5 - A4 - - -',
          'C#5 - F#5 - A5 - F#5 -',
          'D5 - - - B4 - - -',
          'B4 - D5 - G5 - B5 -',
          'A5 - G5 - F#5 - E5 -',
          'D5 - - - - - . .',
          '. . A4 . D5 . F#5 .',
        ],
        ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'D', 'D'],
      ),
    },
  },
  // Autumn: a wistful flute, A minor.
  fall: {
    bpm: 84,
    lead: 'flute',
    second: 'pluck',
    swing: 0.1,
    bass: 'walk',
    drums: 'k . . . . . s .',
    form: ['A', 'B', 'A'],
    sections: {
      A: section(
        [
          'E5 - - - A4 - C5 -',
          'D5 - C5 - A4 - F4 -',
          'G4 - C5 - E5 - D5 C5',
          'D5 - - - B4 - - -',
          'C5 - E5 - A5 - G5 E5',
          'F5 - E5 - C5 - A4 -',
          'D5 - F5 - A4 - D5 -',
          'B4 - - - G#4 - - -',
        ],
        ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'],
      ),
      B: section(
        [
          'A4 - C5 - F5 - - -',
          'D5 - B4 - G4 - - -',
          'E5 - G5 - B5 - G5 -',
          'A5 - - - E5 - - -',
          'F5 - E5 - D5 - A4 -',
          'B4 - D5 - G5 - F5 -',
          'E5 - - - C5 - - -',
          'B4 - - - - - . .',
        ],
        ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'E'],
      ),
    },
  },
  // Winter: a music box and bells over a warm pad, G major.
  winter: {
    bpm: 72,
    lead: 'musicbox',
    second: 'bell',
    swing: 0,
    bass: 'root',
    drums: '',
    form: ['A', 'B', 'A'],
    sections: {
      A: section(
        [
          'B5 - D6 - B5 - G5 -',
          'E5 - G5 - B5 - - -',
          'C6 - B5 - A5 - G5 -',
          'F#5 - - - D5 - - -',
          'G5 - B5 - D6 - - -',
          'D6 - B5 - F#5 - B5 -',
          'E5 - G5 - C6 - B5 A5',
          'A5 - - - - - . .',
        ],
        ['G', 'Em', 'C', 'D', 'G', 'Bm', 'C', 'D'],
      ),
      B: section(
        [
          'G5 - - B5 E6 - - -',
          'E6 - D6 - C6 - G5 -',
          'B5 - - - G5 - D5 -',
          'F#5 - A5 - D6 - - -',
          'E6 - D6 C6 B5 - A5 -',
          'A5 - F#5 - D5 - - -',
          'G5 - - - - - - -',
          '. . . . D5 . G5 .',
        ],
        ['Em', 'C', 'G', 'D', 'C', 'D', 'G', 'G'],
      ),
    },
  },
  // Night, storms and late evenings: sparse electric piano, E minor.
  night: {
    bpm: 64,
    lead: 'keys',
    swing: 0,
    bass: 'root',
    drums: '',
    form: ['A', 'B'],
    sections: {
      A: section(
        [
          'B4 - - - . . G4 -',
          'E5 - - - - - . .',
          'D5 - - - B4 - G4 -',
          'A4 - - - - - . .',
          'G4 - B4 - E5 - - -',
          'G5 - - - E5 - - -',
          'C5 - - - A4 - E5 -',
          'D#5 - - - - - . .',
        ],
        ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B'],
      ),
      B: section(
        [
          '. . . . E5 - - -',
          'G5 - - - - - . .',
          'B4 - D5 - - - . .',
          'F#5 - - - E5 - D5 -',
          'B4 - - - - - . .',
          '. . E5 - G4 - - -',
          'A4 - - - C5 - - -',
          'B4 - - - - - - -',
        ],
        ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B'],
      ),
    },
  },
  // Crystal cave: slow bells in D dorian.
  cave: {
    bpm: 60,
    lead: 'bell',
    swing: 0,
    bass: 'root',
    drums: '',
    form: ['A', 'A'],
    sections: {
      A: section(
        [
          'A4 - - - . . . .',
          '. . G4 - - - . .',
          'F4 - - - D5 - - -',
          'B4 - - - - - . .',
          'A4 - - - D5 - - -',
          'A4 - - - F4 - - -',
          'E4 - - - G4 - - -',
          'A4 - - - - - - -',
        ],
        ['Dm', 'C', 'Dm', 'G', 'Dm', 'F', 'C', 'Am'],
      ),
    },
  },
  // Open sea: a squeezebox shanty, G major.
  sea: {
    bpm: 112,
    lead: 'reed',
    second: 'flute',
    swing: 0.2,
    bass: 'pulse',
    drums: 'k . s k . s . s',
    form: ['A', 'B', 'A'],
    sections: {
      A: section(
        [
          'D5 - G5 - B5 - A5 G5',
          'E5 - G5 - C6 - B5 A5',
          'B5 - G5 - D5 - G5 -',
          'A5 - - - F#5 - D5 -',
          'D5 - G5 - B5 - D6 -',
          'C6 - B5 A5 G5 - E5 -',
          'F#5 - A5 - D5 - F#5 -',
          'G5 - - - . . D5 -',
        ],
        ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'],
      ),
      B: section(
        [
          'E5 - G5 - B5 - - -',
          'C6 - B5 - G5 - E5 -',
          'D5 - G5 - B5 - G5 -',
          'A5 - - - D5 - - -',
          'G5 - B5 - E6 - D6 -',
          'C6 - - - G5 - E5 -',
          'F#5 - G5 - A5 - F#5 -',
          'D5 - - - - - . .',
        ],
        ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'D'],
      ),
    },
  },
};

/** Which song fits the place, the hour, the weather and the season. */
export function pickTrack(o: {
  map: number;
  minutes: number;
  dusk: number;
  storm: boolean;
  season: number;
}): Track {
  if (o.map === 2) return 'sea';
  if (o.map === 3) return 'cave';
  if (o.storm || o.minutes < 330 || o.minutes >= o.dusk) return 'night';
  return (
    (['spring', 'summer', 'fall', 'winter'] as const)[o.season] ?? 'spring'
  );
}
