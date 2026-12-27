import type { Surface } from './islandTracks';
import { songs, type Lead, type Song, type Track } from './islandSongs';
export type { Track } from './islandSongs';
// Music, ambience and Foley are synthesised locally: the offline file carries
// no audio. Browsers keep sound locked until the player taps or presses a key.

export type SoundSettings = {
  music: number;
  effects: number;
  ambience: number;
  muted: boolean;
};
export type Ambience = {
  birds?: boolean;
  crickets?: boolean;
  wind?: number;
  rain?: number;
  drips?: boolean;
  fire?: boolean;
};

const KEY = 'infinity-island-sound';
const defaults: SoundSettings = {
  music: 0.6,
  effects: 0.8,
  ambience: 0.7,
  muted: false,
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const fit = (v: unknown, d: number) =>
  typeof v === 'number' && v >= 0 && v <= 1 ? v : d;
function read(): SoundSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      music: fit(raw.music, defaults.music),
      effects: fit(raw.effects, defaults.effects),
      ambience: fit(raw.ambience, defaults.ambience),
      muted: raw.muted === true,
    };
  } catch {
    return defaults;
  }
}
let settings = typeof window === 'undefined' ? defaults : read();
const listeners = new Set<() => void>();
const loud = (kind: 'music' | 'effects' | 'ambience') =>
  settings.muted ? 0 : settings[kind];
const LEVEL = { music: 0.75, effects: 5, ambience: 1.6 };

let engine: AudioContext | undefined;
let noise: AudioBuffer;
let musicBus: GainNode, effectBus: GainNode, ambienceBus: GainNode;

export function enableIslandSound() {
  try {
    if (!window.AudioContext) return;
    if (!engine) build();
    if (engine.state === 'suspended' && !document.hidden)
      void engine.resume().catch(() => {});
    if (wanted && wanted !== playing) begin(wanted);
    applyAmbience();
  } catch {
    engine = undefined;
  }
}
function build() {
  const ctx = (engine = new AudioContext());
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -14;
  master.ratio.value = 3;
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  effectBus = ctx.createGain();
  ambienceBus = ctx.createGain();
  musicBus.gain.value = loud('music') * LEVEL.music;
  effectBus.gain.value = loud('effects') * LEVEL.effects;
  ambienceBus.gain.value = loud('ambience') * LEVEL.ambience;
  // Warm the music a little and give it some room.
  const warm = ctx.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 5200;
  const echo = ctx.createDelay(1),
    back = ctx.createGain(),
    wet = ctx.createGain();
  echo.delayTime.value = 0.32;
  back.gain.value = 0.28;
  wet.gain.value = 0.22;
  musicBus.connect(warm);
  warm.connect(master);
  warm.connect(echo);
  echo.connect(back).connect(echo);
  echo.connect(wet).connect(master);
  effectBus.connect(master);
  ambienceBus.connect(master);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void engine?.suspend().catch(() => {});
    else void engine?.resume().catch(() => {});
  });
  window.setInterval(tickAmbience, 250);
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
const live = (kind: 'music' | 'effects' | 'ambience') =>
  !!engine && engine.state === 'running' && loud(kind) > 0;

// ---------- building blocks ----------
function env(
  at: number,
  peak: number,
  attack: number,
  length: number,
  out: AudioNode,
) {
  const g = engine!.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(
    0.0001,
    at + Math.max(length, attack + 0.02),
  );
  g.connect(out);
  return g;
}
function osc(
  type: OscillatorType,
  freq: number,
  at: number,
  length: number,
  into: AudioNode,
  detune = 0,
) {
  const o = engine!.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  o.connect(into);
  o.start(at);
  o.stop(at + length + 0.05);
  return o;
}
function filter(
  type: BiquadFilterType,
  freq: number,
  q: number,
  out: AudioNode,
) {
  const f = engine!.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(out);
  return f;
}
function hiss(at: number, length: number, into: AudioNode) {
  const src = engine!.createBufferSource();
  src.buffer = noise;
  src.connect(into);
  src.start(at, Math.random() * 1.5);
  src.stop(at + length + 0.02);
  return src;
}

// ---------- instruments ----------
function play(lead: Lead, out: AudioNode, at: number, m: number, dur: number) {
  const f = hz(m);
  if (lead === 'keys') {
    osc('sine', f, at, dur * 1.4, env(at, 0.32, 0.008, dur * 1.4, out));
    osc('triangle', f * 2, at, 0.3, env(at, 0.07, 0.004, 0.3, out));
    osc('sine', f * 4, at, 0.08, env(at, 0.025, 0.002, 0.08, out));
  } else if (lead === 'flute') {
    const g = env(at, 0.26, 0.07, dur + 0.12, out);
    const o = osc('triangle', f, at, dur + 0.12, g);
    const lfo = engine!.createOscillator(),
      depth = engine!.createGain();
    lfo.frequency.value = 5.2;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(f * 0.006, at + 0.25);
    lfo.connect(depth).connect(o.frequency);
    lfo.start(at);
    lfo.stop(at + dur + 0.2);
    osc('sine', f * 2, at, dur, env(at, 0.035, 0.07, dur, out));
    hiss(
      at,
      0.08,
      filter('bandpass', f * 2, 2, env(at, 0.02, 0.01, 0.08, out)),
    );
  } else if (lead === 'pluck') {
    const lp = filter(
      'lowpass',
      3200,
      1.5,
      env(at, 0.3, 0.004, dur * 1.2 + 0.2, out),
    );
    lp.frequency.setValueAtTime(3200, at);
    lp.frequency.exponentialRampToValueAtTime(700, at + 0.35);
    osc('sawtooth', f, at, dur * 1.2 + 0.2, lp);
    osc('triangle', f / 2, at, 0.4, env(at, 0.08, 0.004, 0.4, out));
  } else if (lead === 'musicbox') {
    osc('sine', f, at, 1.6, env(at, 0.34, 0.003, 1.6, out));
    osc('sine', f * 3, at, 0.35, env(at, 0.06, 0.002, 0.35, out));
    osc('sine', f * 5.98, at, 0.12, env(at, 0.02, 0.002, 0.12, out));
  } else if (lead === 'bell') {
    osc('sine', f, at, 2.6, env(at, 0.3, 0.003, 2.6, out));
    osc('sine', f * 2.01, at, 1.1, env(at, 0.1, 0.003, 1.1, out));
    osc('sine', f * 3.98, at, 0.4, env(at, 0.03, 0.002, 0.4, out));
  } else {
    // Squeezebox: two square reeds beating slowly through a soft filter.
    const lp = filter(
      'lowpass',
      1500,
      0.8,
      env(at, 0.11, 0.04, dur + 0.1, out),
    );
    osc('square', f, at, dur + 0.1, lp, -6);
    osc('square', f, at, dur + 0.1, lp, 6);
  }
}
function pad(out: AudioNode, at: number, notes: number[], length: number) {
  const lp = filter(
    'lowpass',
    900,
    0.5,
    env(at, 0.05, length * 0.35, length, out),
  );
  for (const n of notes) {
    osc('sawtooth', hz(n), at, length, lp, -7);
    osc('sawtooth', hz(n), at, length, lp, 7);
  }
}
function bass(out: AudioNode, at: number, m: number, dur: number) {
  osc('triangle', hz(m), at, dur, env(at, 0.42, 0.01, dur, out));
  osc('sine', hz(m) / 2, at, dur, env(at, 0.18, 0.01, dur, out));
}
function drum(out: AudioNode, at: number, kind: string) {
  if (kind === 'k') {
    const o = osc('sine', 110, at, 0.18, env(at, 0.5, 0.003, 0.18, out));
    o.frequency.setValueAtTime(110, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.15);
  } else if (kind === 's')
    hiss(
      at,
      0.06,
      filter('highpass', 6500, 0.7, env(at, 0.16, 0.012, 0.06, out)),
    );
  else if (kind === 'r')
    hiss(at, 0.04, filter('bandpass', 1900, 5, env(at, 0.3, 0.002, 0.04, out)));
}

// ---------- music scheduler ----------
let wanted: Track | null = null,
  playing: Track | null = null,
  songGain: GainNode | null = null;
let part = 0,
  step = 0,
  nextAt = 0,
  restUntil = 0,
  timer = 0;
function schedule() {
  const ctx = engine;
  if (!ctx || !playing || !songGain || ctx.state !== 'running') return;
  const song: Song = songs[playing],
    beat = 60 / song.bpm / 2;
  if (restUntil) {
    if (ctx.currentTime < restUntil) return;
    restUntil = 0;
    nextAt = ctx.currentTime + 0.1;
  }
  // After a pause the clock has moved on; pick up from the next step.
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.3) {
    const sec = song.sections[song.form[part]],
      bar = Math.floor(step / 8),
      i = step % 8;
    const at = nextAt + (i % 2 ? song.swing * beat : 0);
    const hit = sec.lead[step];
    const voice = part % 2 && song.second ? song.second : song.lead;
    if (hit) play(voice, songGain, at, hit.m, hit.steps * beat);
    const root = sec.roots[bar];
    if (i === 0) pad(songGain, at, sec.chords[bar], beat * 8.5);
    if (song.bass === 'root' && i === 0) bass(songGain, at, root, beat * 7);
    if (song.bass === 'walk' && (i === 0 || i === 4 || i === 6))
      bass(
        songGain,
        at,
        root + [0, 0, 0, 0, 7, 0, 12][i],
        beat * (i ? 1.8 : 3.6),
      );
    if (song.bass === 'pulse' && (i === 0 || i === 3 || i === 4 || i === 6))
      bass(songGain, at, root + (i === 4 ? 7 : 0), beat * 0.9);
    const hitDrum = song.drums.split(' ')[i];
    if (hitDrum && hitDrum !== '.') drum(songGain, at, hitDrum);
    nextAt += beat;
    step++;
    if (step >= sec.lead.length) {
      step = 0;
      part++;
      if (part >= song.form.length) {
        // Like a day in the country: a song, then a while of just the island.
        part = 0;
        restUntil = nextAt + 22 + Math.random() * 26;
        return;
      }
    }
  }
}
function fade(gain: GainNode, seconds: number) {
  gain.gain.setTargetAtTime(0, engine!.currentTime, seconds);
  setTimeout(() => gain.disconnect(), seconds * 6000);
}
function begin(track: Track) {
  const ctx = engine;
  if (!ctx) return;
  if (songGain) fade(songGain, 0.6);
  songGain = ctx.createGain();
  songGain.gain.value = 0.0001;
  songGain.gain.setTargetAtTime(1, ctx.currentTime + 0.3, 0.5);
  songGain.connect(musicBus);
  playing = track;
  part = 0;
  step = 0;
  restUntil = 0;
  nextAt = ctx.currentTime + 0.6;
  clearInterval(timer);
  timer = window.setInterval(schedule, 60);
}
/** Ask for a background track; null fades the music out. */
export function setMusic(track: Track | null) {
  wanted = track;
  if (!engine || track === playing) return;
  if (track) begin(track);
  else {
    if (songGain) fade(songGain, 0.5);
    songGain = null;
    playing = null;
    clearInterval(timer);
  }
}
/** Start the current song from the top, e.g. on a new morning. */
export function restartMusic() {
  if (engine && playing) begin(playing);
}

// ---------- ambience ----------
let scene: Ambience = {};
let windGain: GainNode | null = null,
  rainGain: GainNode | null = null;
function bed(kind: 'wind' | 'rain') {
  const ctx = engine!;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const g = ctx.createGain();
  g.gain.value = 0;
  if (kind === 'wind') {
    const lp = filter('lowpass', 420, 0.9, g);
    const lfo = ctx.createOscillator(),
      depth = ctx.createGain();
    lfo.frequency.value = 0.09;
    depth.gain.value = 260;
    lfo.connect(depth).connect(lp.frequency);
    lfo.start();
    src.connect(lp);
  } else src.connect(filter('highpass', 1400, 0.4, g));
  g.connect(ambienceBus);
  src.start();
  return g;
}
function applyAmbience() {
  const ctx = engine;
  if (!ctx) return;
  const wind = scene.wind || 0,
    rain = scene.rain || 0;
  if (wind && !windGain) windGain = bed('wind');
  if (rain && !rainGain) rainGain = bed('rain');
  windGain?.gain.setTargetAtTime(wind * 0.5, ctx.currentTime, 1.2);
  rainGain?.gain.setTargetAtTime(rain * 0.22, ctx.currentTime, 1.2);
}
export function setAmbience(next: Ambience) {
  scene = next;
  applyAmbience();
}
function chirp(at: number) {
  const base = 2600 + Math.random() * 1400,
    n = 2 + Math.floor(Math.random() * 3);
  for (let k = 0; k < n; k++) {
    const t = at + k * (0.09 + Math.random() * 0.05);
    const o = osc(
      'sine',
      base,
      t,
      0.07,
      env(t, 0.05, 0.005, 0.07, ambienceBus),
    );
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(
      base * (1.2 + Math.random() * 0.3),
      t + 0.06,
    );
  }
}
function tickAmbience() {
  if (!live('ambience')) return;
  const at = engine!.currentTime + 0.05;
  if (scene.birds && Math.random() < 0.045) chirp(at);
  if (scene.crickets && Math.random() < 0.55)
    for (let k = 0; k < 3; k++)
      osc(
        'sine',
        4700,
        at + k * 0.045,
        0.025,
        env(at + k * 0.045, 0.012, 0.004, 0.025, ambienceBus),
      );
  if (scene.drips && Math.random() < 0.07) {
    const f = 900 + Math.random() * 700;
    const o = osc('sine', f, at, 0.12, env(at, 0.07, 0.002, 0.12, ambienceBus));
    o.frequency.setValueAtTime(f * 1.6, at);
    o.frequency.exponentialRampToValueAtTime(f, at + 0.05);
  }
  if (scene.fire && Math.random() < 0.35)
    hiss(
      at,
      0.02,
      filter(
        'bandpass',
        2500 + Math.random() * 2000,
        3,
        env(at, 0.06 + Math.random() * 0.08, 0.001, 0.02, ambienceBus),
      ),
    );
}

// ---------- settings ----------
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
    const now = engine.currentTime;
    musicBus.gain.setTargetAtTime(loud('music') * LEVEL.music, now, 0.05);
    effectBus.gain.setTargetAtTime(loud('effects') * LEVEL.effects, now, 0.05);
    ambienceBus.gain.setTargetAtTime(
      loud('ambience') * LEVEL.ambience,
      now,
      0.05,
    );
  }
  listeners.forEach((f) => f());
}
export function onSound(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

// ---------- Foley and interface sounds ----------
function voice(
  pitch: number,
  seconds: number,
  level: number,
  delay = 0,
  rustle = false,
  bus: 'effects' | 'ambience' = 'effects',
) {
  if (!live(bus)) return;
  const start = engine!.currentTime + delay;
  const g = env(
    start,
    level,
    0.008,
    seconds,
    bus === 'effects' ? effectBus : ambienceBus,
  );
  if (rustle) hiss(start, seconds, filter('bandpass', pitch, 0.6, g));
  else {
    const o = osc('sine', pitch, start, seconds, g);
    o.frequency.setValueAtTime(pitch, start);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.9, start + seconds);
  }
}
function chip(
  m: number,
  at: number,
  seconds: number,
  level: number,
  type: OscillatorType = 'triangle',
) {
  if (!live('effects')) return;
  const t = engine!.currentTime + at;
  osc(type, hz(m), t, seconds, env(t, level, 0.004, seconds, effectBus));
}
function pop(from: number, to: number, level: number, at = 0) {
  if (!live('effects')) return;
  const t = engine!.currentTime + at;
  const o = osc('sine', from, t, 0.09, env(t, level, 0.004, 0.09, effectBus));
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + 0.07);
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
/** Tool sounds land on the swings of the action animation. */
const swings = [0.31, 0.92];
export type Tool = 'chop' | 'clink' | 'splash' | 'swish' | 'dig' | 'craft';
export function toolSound(tool: Tool) {
  for (const at of swings) {
    if (tool === 'chop') {
      voice(135, 0.16, 0.064, at);
      voice(1700, 0.12, 0.065, at, true);
    } else if (tool === 'clink') {
      chip(88 + Math.round(Math.random() * 3), at, 0.18, 0.05, 'square');
      voice(3200, 0.06, 0.05, at, true);
    } else if (tool === 'splash') {
      voice(1500, 0.3, 0.08, at, true);
      voice(600, 0.12, 0.02, at + 0.04);
    } else if (tool === 'swish') voice(2600, 0.18, 0.06, at, true);
    else if (tool === 'dig') {
      voice(500, 0.16, 0.07, at, true);
      voice(120, 0.1, 0.04, at);
    } else {
      voice(260, 0.08, 0.05, at);
      voice(2100, 0.05, 0.04, at, true);
      voice(260, 0.08, 0.04, at + 0.18);
    }
  }
}
export function cue(id: string) {
  if (id === 'chop') toolSound('chop');
  // Single farm strokes: a hoe in soil, a pour of water, a seed dropped in.
  else if (id === 'hoe') {
    voice(500, 0.14, 0.07, 0, true);
    voice(120, 0.1, 0.045, 0);
  } else if (id === 'water') {
    voice(1500, 0.34, 0.05, 0, true);
    voice(900, 0.2, 0.02, 0.06, true);
  } else if (id === 'sow') chip(86, 0, 0.05, 0.025, 'square');
  else if (id === 'bottle') {
    voice(1110, 0.24, 0.032, 0.46);
    voice(1665, 0.33, 0.026, 0.59);
  } else if (id === 'fish' || id === 'bait') {
    voice(1100, 0.33, 0.06, 0.42, true);
    voice(760, 0.12, 0.016, 0.58);
  } else if (id === 'house' || id === 'bench') toolSound('craft');
  else if (id === 'cable') {
    voice(1800, 0.42, 0.025, 0, true);
    voice(390, 0.22, 0.024, 0.12);
  } else if (id === 'rest' || id === 'camp-rest')
    [72, 67, 64, 60].forEach((m, i) => chip(m, i * 0.22, 0.7, 0.04, 'sine'));
  else if (id === 'morning')
    [67, 72, 76, 79, 84].forEach((m, i) =>
      chip(m, i * 0.12, 0.8, 0.045, 'sine'),
    );
  else if (id === 'bell') { chip(88, 0, 0.5, 0.05, 'triangle'); chip(88, 0.42, 0.6, 0.045, 'triangle'); }
  else if (id === 'knock') { for (const at of [0, 0.17, 0.34]) { voice(240, 0.07, 0.16, at, true); chip(43, at, 0.06, 0.07, 'triangle'); } }
  else if (id === 'star') [76, 83, 88, 95].forEach((m, i) => chip(m, i * 0.28, 1.4, 0.028, 'sine'));
  else if (id === 'horn') { chip(46, 0, 0.9, 0.06, 'sawtooth'); chip(53, 0.02, 0.88, 0.035, 'sawtooth'); }
  else if (id === 'open') pop(520, 880, 0.06);
  else if (id === 'close') pop(780, 460, 0.045);
  else if (id === 'tick') chip(91, 0, 0.035, 0.018, 'square');
  else if (id === 'pick') chip(84, 0, 0.06, 0.03, 'square');
  else if (id === 'page') voice(2400, 0.16, 0.03, 0, true);
  else if (id === 'caption') {
    chip(79, 0, 0.05, 0.02, 'square');
    chip(83, 0.06, 0.05, 0.016, 'square');
  } else if (id === 'loot') {
    pop(600, 1200, 0.07);
    chip(91, 0.07, 0.12, 0.025);
  } else if (id === 'coin') {
    chip(95, 0, 0.08, 0.04, 'square');
    chip(100, 0.07, 0.3, 0.04, 'square');
  } else if (id === 'right')
    [72, 76, 79, 84].forEach((m, i) => chip(m, i * 0.07, 0.24, 0.07));
  else if (id === 'wrong') {
    chip(64, 0, 0.16, 0.04, 'square');
    chip(59, 0.13, 0.28, 0.04, 'square');
  } else if (id === 'beacon')
    [72, 76, 79, 84, 88].forEach((m, i) => {
      chip(m, i * 0.1, 1.6, 0.06, 'sine');
      chip(m + 12, i * 0.1, 0.5, 0.015, 'sine');
    });
  else [79, 84, 88].forEach((m, i) => chip(m, i * 0.08, 0.22, 0.04));
}

/** Waves along the shore, part of the ambience. */
export function shoreSound(beat: number, sea: boolean) {
  if (sea && beat % 4 === 0)
    for (let i = 0; i < 7; i++)
      voice(
        640 + i * 38,
        0.58,
        0.02 * Math.sin(((i + 1) * Math.PI) / 8),
        i * 0.23,
        true,
        'ambience',
      );
}
