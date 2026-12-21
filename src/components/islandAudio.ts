import type { Surface } from './islandTracks';
// Music and Foley are synthesised locally: the offline file carries no audio.
// Browsers keep sound locked until the player taps or presses a key.

export type Track = 'day' | 'night' | 'snow' | 'sea';
export type SoundSettings = { music: number; effects: number; muted: boolean };
type Note = number | null;
type Song = {
  bpm: number;
  tone: 'flute' | 'bell' | 'pluck';
  lead: Note[];
  bass: Note[];
  chords: number[][];
};

const _ = null;
const bassLine = (roots: number[], shape: (r: number) => Note[]) =>
  roots.flatMap(shape);
const triad = (root: number, minor: boolean) => [
  root,
  root + (minor ? 3 : 4),
  root + 7,
];
// Eight bars of eighth notes (64 steps) per song, written as MIDI numbers.
// prettier-ignore
export const songs: Record<Track, Song> = {
  // Walking tune in C major: C Am F G.
  day: {
    bpm: 100,
    tone: 'flute',
    lead: [
      76, _, 79, _, 81, 79, 76, _, 72, _, 76, _, 74, 72, 69, _,
      69, _, 72, _, 74, 76, 74, 72, 74, _, _, _, 67, _, _, _,
      79, _, 81, _, 84, 81, 79, 76, 76, _, 74, 72, 74, _, 76, _,
      72, 74, 76, _, 79, _, 76, 74, 72, _, _, _, _, _, _, _,
    ],
    bass: bassLine([48, 45, 41, 43, 48, 45, 41, 43], (r) => [r, _, _, _, r + 7, _, r, _]),
    chords: [60, 57, 53, 55, 60, 57, 53, 55].map((r, i) => triad(r, i % 4 === 1)),
  },
  // Evenings, storms and the cave: Am F C Em, slow and sparse.
  night: {
    bpm: 72,
    tone: 'pluck',
    lead: [
      76, _, _, 74, 72, _, _, _, 69, _, 72, _, _, _, _, _,
      72, _, 74, _, 76, _, 79, _, 76, _, _, _, _, _, _, _,
      81, _, 79, _, 76, _, _, _, 77, _, 76, _, 72, _, _, _,
      74, _, 72, _, 69, _, 72, _, 69, _, _, _, _, _, _, _,
    ],
    bass: bassLine([45, 41, 48, 40, 45, 41, 48, 40], (r) => [r, _, _, _, _, _, _, _]),
    chords: [57, 53, 60, 52, 57, 53, 60, 52].map((r, i) => triad(r, i % 4 === 0 || i % 4 === 3)),
  },
  // Winter bells: F Dm Bb C.
  snow: {
    bpm: 88,
    tone: 'bell',
    lead: [
      81, _, 84, _, 81, 79, 77, _, 74, _, 77, _, 81, _, 79, _,
      77, _, 79, 81, 82, _, 81, 79, 79, _, _, _, 72, _, 76, _,
      84, _, 86, _, 84, 81, 79, _, 81, _, 77, _, 74, _, 77, _,
      82, 81, 79, _, 77, _, 79, _, 77, _, _, _, _, _, _, _,
    ],
    bass: bassLine([41, 38, 46, 48, 41, 38, 46, 48], (r) => [r, _, _, _, r + 12, _, _, _]),
    chords: [65, 62, 58, 60, 65, 62, 58, 60].map((r, i) => triad(r, i % 4 === 1)),
  },
  // Sailing: G Em C D, a lilting tune for the open sea.
  sea: {
    bpm: 112,
    tone: 'flute',
    lead: [
      74, _, 79, _, 78, 79, 81, _, 79, _, 76, _, 71, _, _, _,
      72, _, 76, _, 79, _, 76, 72, 74, _, 78, _, 81, _, _, _,
      83, _, 81, 79, 81, _, 79, _, 76, _, 79, _, 83, _, _, _,
      84, _, 83, 81, 79, _, 76, _, 79, _, _, _, _, _, _, _,
    ],
    bass: bassLine([43, 40, 48, 50, 43, 40, 48, 50], (r) => [r, _, r + 7, _, r + 12, _, r + 7, _]),
    chords: [55, 52, 60, 62, 55, 52, 60, 62].map((r, i) => triad(r, i % 4 === 1)),
  },
};

const KEY = 'infinity-island-sound';
const defaults: SoundSettings = { music: 0.5, effects: 0.8, muted: false };
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const fit = (v: unknown, d: number) =>
  typeof v === 'number' && v >= 0 && v <= 1 ? v : d;
function read(): SoundSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      music: fit(raw.music, defaults.music),
      effects: fit(raw.effects, defaults.effects),
      muted: raw.muted === true,
    };
  } catch {
    return defaults;
  }
}
let settings = typeof window === 'undefined' ? defaults : read();
const listeners = new Set<() => void>();

let engine: AudioContext | undefined;
let noise: AudioBuffer;
let musicBus: GainNode, effectBus: GainNode;
let wanted: Track | null = null,
  playing: Track | null = null,
  songGain: GainNode | null = null;
let step = 0,
  nextAt = 0,
  timer = 0;
const loud = (kind: 'music' | 'effects') =>
  settings.muted ? 0 : settings[kind];

export function enableIslandSound() {
  try {
    if (!window.AudioContext) return;
    if (!engine) {
      engine = new AudioContext();
      noise = engine.createBuffer(
        1,
        Math.ceil(engine.sampleRate * 0.6),
        engine.sampleRate,
      );
      const samples = noise.getChannelData(0);
      for (let j = 0; j < samples.length; j++)
        samples[j] = Math.random() * 2 - 1;
      musicBus = engine.createGain();
      effectBus = engine.createGain();
      musicBus.gain.value = loud('music') * 0.13;
      effectBus.gain.value = loud('effects');
      // A soft echo gives the melodies some room.
      const echo = engine.createDelay(1),
        back = engine.createGain(),
        wet = engine.createGain();
      echo.delayTime.value = 0.3;
      back.gain.value = 0.25;
      wet.gain.value = 0.2;
      echo.connect(back).connect(echo);
      echo.connect(wet).connect(engine.destination);
      musicBus.connect(engine.destination);
      musicBus.connect(echo);
      effectBus.connect(engine.destination);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) void engine?.suspend().catch(() => {});
        else void engine?.resume().catch(() => {});
      });
    }
    if (engine.state === 'suspended' && !document.hidden)
      void engine.resume().catch(() => {});
    if (wanted && wanted !== playing) begin(wanted);
  } catch {
    engine = undefined;
  }
}
// The first tap or key anywhere unlocks audio.
if (typeof window !== 'undefined') {
  const unlock = () => {
    enableIslandSound();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

function tone(
  out: AudioNode,
  at: number,
  freq: number,
  length: number,
  type: OscillatorType,
  peak: number,
  attack = 0.01,
) {
  const ctx = engine!;
  const osc = ctx.createOscillator(),
    amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.linearRampToValueAtTime(peak, at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(amp).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.05);
}
function lead(out: AudioNode, at: number, m: number, beat: number, song: Song) {
  const f = hz(m);
  if (song.tone === 'bell') {
    tone(out, at, f, beat * 3, 'sine', 0.5, 0.004);
    tone(out, at, f * 2.01, beat * 1.2, 'sine', 0.15, 0.004);
  } else if (song.tone === 'pluck')
    tone(out, at, f, beat * 2.2, 'triangle', 0.5, 0.005);
  else {
    tone(out, at, f, beat * 1.6, 'triangle', 0.42, 0.03);
    tone(out, at, f * 2, beat * 0.9, 'sine', 0.05, 0.03);
  }
}
function schedule() {
  const ctx = engine;
  if (!ctx || !playing || !songGain || ctx.state !== 'running') return;
  const song = songs[playing],
    beat = 60 / song.bpm / 2;
  // After a pause the clock has moved on; pick up from the next step.
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.25) {
    const i = step % song.lead.length,
      m = song.lead[i],
      b = song.bass[i];
    if (m !== null) lead(songGain, nextAt, m, beat, song);
    if (b !== null) tone(songGain, nextAt, hz(b), beat * 3.5, 'square', 0.06);
    if (i % 8 === 0)
      for (const c of song.chords[i / 8])
        tone(songGain, nextAt, hz(c), beat * 7.5, 'sine', 0.06, 0.4);
    nextAt += beat;
    step++;
  }
}
function fade(gain: GainNode, seconds: number) {
  gain.gain.setTargetAtTime(0, engine!.currentTime, seconds);
  setTimeout(() => gain.disconnect(), seconds * 6000);
}
function begin(track: Track) {
  const ctx = engine;
  if (!ctx) return;
  if (songGain) fade(songGain, 0.5);
  songGain = ctx.createGain();
  songGain.gain.value = 0.0001;
  songGain.gain.setTargetAtTime(1, ctx.currentTime + 0.4, 0.7);
  songGain.connect(musicBus);
  playing = track;
  step = 0;
  nextAt = ctx.currentTime + 0.5;
  clearInterval(timer);
  timer = window.setInterval(schedule, 60);
}
/** Ask for a background track; null fades the music out. */
export function setMusic(track: Track | null) {
  wanted = track;
  if (!engine || track === playing) return;
  if (track) begin(track);
  else {
    if (songGain) fade(songGain, 0.4);
    songGain = null;
    playing = null;
    clearInterval(timer);
  }
}
export function soundSettings() {
  return settings;
}
export function setSound(change: Partial<SoundSettings>) {
  settings = { ...settings, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* the choice lasts for this visit */
  }
  if (engine) {
    musicBus.gain.setTargetAtTime(
      loud('music') * 0.13,
      engine.currentTime,
      0.05,
    );
    effectBus.gain.setTargetAtTime(loud('effects'), engine.currentTime, 0.05);
  }
  listeners.forEach((f) => f());
}
export function onSound(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

function voice(
  pitch: number,
  seconds: number,
  level: number,
  delay = 0,
  rustle = false,
) {
  const ctx = engine;
  if (!ctx || ctx.state !== 'running' || !loud('effects')) return;
  const start = ctx.currentTime + delay,
    end = start + seconds;
  const volume = ctx.createGain();
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(level, start + 0.008);
  volume.gain.exponentialRampToValueAtTime(0.0001, end);
  volume.connect(effectBus);
  if (rustle) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 0.6;
    src.buffer = noise;
    src.connect(filter);
    filter.connect(volume);
    src.start(start, Math.random() * 0.1);
    src.stop(end);
  } else {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.9, end);
    osc.connect(volume);
    osc.start(start);
    osc.stop(end);
  }
}
function chip(
  m: number,
  at: number,
  seconds: number,
  level: number,
  type: OscillatorType = 'triangle',
) {
  const ctx = engine;
  if (!ctx || ctx.state !== 'running' || !loud('effects')) return;
  tone(effectBus, ctx.currentTime + at, hz(m), seconds, type, level, 0.005);
}
export function footSound(
  surface: Surface | 'room' | 'mine',
  winter: boolean,
  side: number,
) {
  const offset = side > 0 ? 1 : 0.88;
  if (surface === 'wood' || surface === 'room') {
    voice(218 * offset, 0.1, 0.028);
    voice(550, 0.05, 0.013, 0.016);
  } else if (surface === 'water') {
    voice(1900, 0.18, 0.075, 0, true);
    voice(780 * offset, 0.1, 0.014, 0.05);
  } else if (surface === 'mud') {
    voice(164 * offset, 0.13, 0.023);
    voice(650, 0.22, 0.05, 0.01, true);
  } else if (surface === 'ice') {
    voice(1190 * offset, 0.16, 0.009);
    voice(3650, 0.08, 0.025, 0, true);
  } else if (surface === 'stone' || surface === 'mine') {
    voice(420 * offset, 0.068, 0.024);
    voice(2700, 0.09, 0.025, 0.02, true);
    if (surface === 'mine') voice(420 * offset, 0.13, 0.008, 0.105);
  } else if (surface === 'sand') {
    voice(1100 * offset, 0.14, 0.045, 0, true);
  } else if (winter) {
    voice(1600 * offset, 0.13, 0.045, 0, true);
    voice(3200, 0.12, 0.027, 0.035, true);
  } else voice(740 * offset, 0.095, 0.055, 0, true);
}
export function cue(id: string) {
  if (id === 'chop') {
    for (const at of [0.31, 0.92]) {
      voice(135, 0.16, 0.064, at);
      voice(1700, 0.12, 0.065, at, true);
    }
  } else if (id === 'bottle') {
    voice(1110, 0.24, 0.032, 0.46);
    voice(1665, 0.33, 0.026, 0.59);
  } else if (id === 'fish' || id === 'bait') {
    voice(1100, 0.33, 0.06, 0.42, true);
    voice(760, 0.12, 0.016, 0.58);
  } else if (id === 'house' || id === 'bench') {
    for (const at of [0.24, 0.59, 0.94]) voice(274, 0.12, 0.038, at);
  } else if (id === 'cable') {
    voice(1800, 0.42, 0.025, 0, true);
    voice(390, 0.22, 0.024, 0.12);
  } else if (id === 'rest' || id === 'camp-rest') {
    [523, 392, 330].forEach((f, i) => voice(f, 0.42, 0.024, i * 0.18));
  } else if (id === 'pick') chip(84, 0, 0.06, 0.03, 'square');
  else if (id === 'page') voice(2400, 0.16, 0.03, 0, true);
  else if (id === 'right')
    [72, 76, 79, 84].forEach((m, i) => chip(m, i * 0.07, 0.24, 0.07));
  else if (id === 'wrong') {
    chip(64, 0, 0.16, 0.04, 'square');
    chip(59, 0.13, 0.28, 0.04, 'square');
  } else if (id === 'beacon')
    [72, 76, 79, 84, 88].forEach((m, i) => {
      chip(m, i * 0.1, 1.6, 0.06, 'sine');
      chip(m + 12, i * 0.1, 0.5, 0.015, 'sine');
    });
  else [523, 659, 784].forEach((f, i) => voice(f, 0.19, 0.021, i * 0.073));
}

/** Waves along the shore; the tune itself now comes from the music tracks. */
export function shoreSound(beat: number, sea: boolean) {
  if (sea && beat % 4 === 0)
    for (let i = 0; i < 7; i++)
      voice(
        640 + i * 38,
        0.58,
        0.012 * Math.sin(((i + 1) * Math.PI) / 8),
        i * 0.23,
        true,
      );
}
