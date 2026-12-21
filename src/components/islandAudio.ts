import type { Surface } from './islandTracks';
let engine: AudioContext | undefined;
let noise: AudioBuffer;
// Opt-in synthesized Foley. All tones are local.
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
    }
    if (engine.state === 'suspended') void engine.resume().catch(() => {});
  } catch {
    engine = undefined;
  }
}
function voice(
  pitch: number,
  seconds: number,
  level: number,
  delay = 0,
  rustle = false,
) {
  const ctx = engine;
  if (!ctx || ctx.state !== 'running') return;
  const start = ctx.currentTime + delay,
    end = start + seconds;
  const volume = ctx.createGain();
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(level, start + 0.008);
  volume.gain.exponentialRampToValueAtTime(0.0001, end);
  volume.connect(ctx.destination);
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
  } else [523, 659, 784].forEach((f, i) => voice(f, 0.19, 0.021, i * 0.073));
}

export function shoreSound(beat: number, sea: boolean, night: boolean) {
  if (sea && beat % 4 === 0)
    for (let i = 0; i < 7; i++)
      voice(
        640 + i * 38,
        0.58,
        0.012 * Math.sin(((i + 1) * Math.PI) / 8),
        i * 0.23,
        true,
      );
  const theme = night
    ? [196, 293.66, 369.99, 440, 392, 293.66, 246.94, 220]
    : [261.63, 392, 493.88, 587.33, 523.25, 392, 329.63, 293.66];
  if (beat % 16 < 8) {
    voice(theme[beat % 8], 1.45, 0.009);
    if (beat % 4 === 0) voice(theme[beat % 8] / 2, 2.1, 0.008);
  }
}
