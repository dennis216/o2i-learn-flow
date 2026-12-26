// Round I8: how a pet moves and rests. Pure rules, no canvas and no world, so
// they can be tested on their own (petMotion.test.mjs).

export type PetDir4 = 'right' | 'left' | 'down' | 'up';
export type PetPose = 'idle' | 'walk' | 'run' | 'sit' | 'lie' | 'sleep' | 'stretch' | 'look' | 'wag' | 'happy' | 'eat' | 'wait' | 'settle' | 'lick' | 'curl' | 'drink';

/** World px the body covers in one walk / run cycle: foot travel divided by
 *  the share of the cycle the foot is on the ground, so paws hold still. */
export const PET_CYC: Record<string, [number, number]> = {
  golden: [8.39, 21.67], shiba: [8.52, 21.94], corgi: [7.07, 23.71], orangecat: [6.67, 24.71], tuxedo: [6.43, 20.56],
  // round 9: a long low herding stride; the rabbit's figure is one jump
  collie: [10, 25.7], rabbit: [15, 27],
};
/** A rabbit does not run, it jumps: it stays where it landed while it gathers
 *  itself and covers the whole distance in the air. How far (in cycles) the
 *  drawn rabbit stands from the evenly moving point at this phase. */
export function hopShift(phase: number) {
  const p = ((phase % 1) + 1) % 1, k = Math.max(0, Math.min(1, (p - 0.17) / 0.5));
  return k * k * (3 - 2 * k) - p;
}
/** Fastest a pet's legs may go, cycles per second. Above it the flight phase
 *  gets longer instead (at most a third), as in a real gallop. */
export const MAX_RATE = 5.2;
const MAX_REACH = 1.34;

/** Cycle length actually used at this speed. */
export function cycleAt(breed: string, gait: 'walk' | 'run', speed: number) {
  const c = (PET_CYC[breed] ?? PET_CYC.golden)[gait === 'run' ? 1 : 0];
  return c * Math.min(gait === 'run' ? MAX_REACH : 1.1, Math.max(1, speed / MAX_RATE / c));
}
/** Walk below, run above, with a dead band so it never flickers between. */
export const gaitAt = (speed: number, was: string): 'walk' | 'run' => (speed > (was === 'run' ? 32 : 44) ? 'run' : 'walk');

/** How far behind a pet keeps (footprints, px) and where it stops. */
export const STOP = 27, START = 40;
export const keepAt = (playerSpeed: number) => 22 + playerSpeed * 0.115;
/** Speed the pet wants: the player's own while behind them, more the further
 *  it lags, and easing to a walk as it comes up to a player who stands. */
export function wantSpeed(gap: number, playerSpeed: number) {
  if (playerSpeed > 1) return Math.max(0, Math.min(playerSpeed * 1.4, playerSpeed + (gap - keepAt(playerSpeed)) * 2.4));
  return gap <= STOP ? 0 : Math.max(22, Math.min(170, (gap - STOP) * 3.4 + 16));
}
/** Speed change is limited, so it neither shoots off nor stops dead. */
export function ease(v: number, want: number, dt: number) {
  const d = want - v;
  return v + Math.sign(d) * Math.min(Math.abs(d), (d > 0 ? 380 : 900) * dt);
}

export type Turn = { face: PetDir4; hx: number; hy: number; want: PetDir4; wait: number };
export const newTurn = (face: PetDir4 = 'down'): Turn => ({ face, hx: 0, hy: 0, want: face, wait: 0 });
const across = (a: PetDir4, b: PetDir4) => (a === 'left' && b === 'right') || (a === 'right' && b === 'left') || (a === 'up' && b === 'down') || (a === 'down' && b === 'up');
/** Turn towards a heading. The heading is smoothed, a new side has to hold for
 *  a moment, and a turn on the spot passes through a quarter view. */
export function turnTo(t: Turn, dx: number, dy: number, dt: number) {
  const l = Math.hypot(dx, dy);
  if (l < 1e-6) return t.face;
  const k = Math.min(1, dt * 14);
  t.hx += (dx / l - t.hx) * k;
  t.hy += (dy / l - t.hy) * k;
  const ax = Math.abs(t.hx), ay = Math.abs(t.hy);
  const side = t.face === 'left' || t.face === 'right';
  const wantSide = side ? ax * 1.3 > ay : ax > ay * 1.3;
  const w: PetDir4 = wantSide ? (t.hx > 0 ? 'right' : 'left') : t.hy > 0 ? 'down' : 'up';
  if (w === t.face) { t.want = w; t.wait = 0; return t.face; }
  if (w !== t.want) { t.want = w; t.wait = 0; }
  t.wait += dt;
  if (t.wait >= 0.07) {
    t.wait = 0;
    t.face = across(t.face, w) ? (w === 'left' || w === 'right' ? (t.hy < -0.1 ? 'up' : 'down') : t.hx < 0 ? 'left' : 'right') : w;
  }
  return t.face;
}

/** What each breed does while the player stands still: [until (s), pose]. */
const REST: Record<string, [number, PetPose][]> = {
  golden: [[0.7, 'idle'], [2.6, 'wag'], [2.9, 'settle'], [6.2, 'sit'], [15, 'lie']],
  shiba: [[1.3, 'idle'], [1.6, 'settle'], [5, 'sit'], [6.4, 'idle'], [7.8, 'eat'], [8.1, 'settle'], [13, 'sit'], [20, 'lie']],
  corgi: [[0.5, 'idle'], [1.9, 'wag'], [3.4, 'eat'], [3.7, 'settle'], [7.5, 'sit'], [17, 'lie']],
  orangecat: [[1, 'idle'], [1.3, 'settle'], [3.4, 'sit'], [7, 'lick'], [9.4, 'wag'], [14, 'lie'], [15.3, 'curl']],
  collie: [[0.8, 'idle'], [1.9, 'wag'], [2.2, 'settle'], [4.6, 'lie'], [6, 'idle'], [6.3, 'settle'], [10, 'sit'], [19, 'lie']],
  rabbit: [[1, 'idle'], [3.4, 'eat'], [6.2, 'sit'], [8.6, 'lick'], [10, 'idle'], [10.4, 'settle'], [17, 'lie']],
  tuxedo: [[1.6, 'idle'], [1.9, 'settle'], [5.4, 'sit'], [7.6, 'wag'], [10.6, 'lick'], [12, 'sit'], [13.3, 'curl']],
};
const OLD_REST: [number, PetPose][] = [[1.2, 'idle'], [2.2, 'wag'], [9, 'sit'], [18, 'lie']];
export const restPose = (breed: string, r: number): PetPose => (REST[breed] ?? OLD_REST).find(([t]) => r < t)?.[1] ?? 'sleep';
export const STRETCH = 1.15;

/** Frames per second of the poses played by time; the ones in ONCE stop on
 *  their last frame. */
const FPS: Partial<Record<PetPose, number>> = { wag: 9, happy: 7, eat: 3.4, drink: 5, stretch: 6 / STRETCH, settle: 6, lick: 5, curl: 3.2, lie: 1.3, sleep: 1.1 };
const ONCE = new Set<PetPose>(['stretch', 'settle', 'curl']);
export function poseFrame(pose: PetPose, t: number, n: number) {
  if (pose === 'idle' || pose === 'sit' || pose === 'wait') {
    // mostly still: a breath, an ear, a blink now and then
    const f = Math.floor(t * 1.6) % 9;
    return f < n ? f : 0;
  }
  const f = Math.floor(t * (FPS[pose] ?? 2));
  return ONCE.has(pose) ? Math.min(n - 1, f) : f % n;
}
