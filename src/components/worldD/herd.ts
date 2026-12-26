// Animals that live in the world: farm animals that wander round their own
// home ground (chickens by the coop, cows and sheep in the meadow, ducks by
// the pond), a cat that dozes by the farmhouse, rabbits in the far meadow,
// butterflies over the flower beds, gulls over the harbour. Scenery only:
// they hold no items, no rewards and nothing is saved.
//
// Each walker picks a spot near home, walks there at its own pace, then
// grazes, stands or naps for a while. A step is taken only where the world
// says a walker could stand, so no animal crosses a wall, a cliff or water.

import { type AnimalKind, type Dir } from '@/viewlab/art/animals';
import { CYCLE, farmActs, hasFarm } from './beastAtlas';

/** Round I: richer actions per kind (graze, chew, root, wallow, peck, flap,
 * rest, swim...). Only those in the kind's atlas are ever chosen. */
export type Action = 'idle' | 'walk' | 'run' | 'eat' | 'chew' | 'drink' | 'rest' | 'sleep' | 'root' | 'wallow' | 'peck' | 'flap' | 'swim' | 'fly';

export type Beast = {
  kind: AnimalKind;
  x: number;
  y: number;
  hx: number;
  hy: number;
  r: number;
  dir: Dir;
  act: Action;
  t: number; // time left in this action
  tx: number;
  ty: number;
  f: number; // animation clock
  seed: number;
  lv: number;
  /** a duck on the water */
  swim?: boolean;
  /** round I atlas sheet (kind_coat) and distance walked, for the gait */
  sheet?: string;
  dist: number;
  stableStop?: number; // scenery only, never saved
  /** a name he goes by, shown over his head */
  tag?: [string, string];
};

const clearance = (k: AnimalKind) => k === 'horse' || k === 'cow' ? 16 : k === 'chicken' || k === 'duck' ? 7 : 11;
const SPEED: Partial<Record<AnimalKind, number>> = { chicken: 13, duck: 10, cow: 7, sheep: 8, goat: 10, pig: 8, horse: 12, cat: 16, rabbit: 24, butterfly: 14, seagull: 34 };

/** Who lives where (world px): kind, home, roaming radius, how many. */
export const HERDS: [AnimalKind, number, number, number, number, string[]?][] = [
  ['chicken', 2604, 2566, 24, 5, ['brown', 'cream', 'brown', 'brown', 'brown']],
  ['duck', 2736, 2780, 17, 1, ['drake']],
  ['duck', 2710, 2801, 24, 1, ['hen']],
  ['duck', 2763, 2814, 19, 1, ['hen']],
  ['cow', 3132, 2510, 72, 3, ['bw', 'brw', 'brown']],
  ['sheep', 3176, 2540, 44, 4],
  ['goat', 2604, 2480, 22, 1],
  ['pig', 3044, 2542, 26, 2],
  ['horse', 2499, 2528, 18, 1, ['bay']],
  ['horse', 3176, 2494, 40, 1, ['chestnut']],
  ['cat', 2870, 2540, 20, 1],
  ['rabbit', 2580, 2760, 60, 2],
  ['butterfly', 2960, 2500, 40, 3],
  ['butterfly', 3300, 3650, 50, 2],
  ['butterfly', 2872, 2760, 90, 3],
  ['seagull', 3640, 3860, 120, 3],
  ['cat', 5322, 4544, 44, 1, ['shiba']], // a dog, and he knows it: he moves the way the cat does
];

let seedN = 1;
const rnd = (b: Beast) => {
  b.seed = (b.seed * 16807) % 2147483647;
  return b.seed / 2147483647;
};

export function makeHerd(canStand: (x: number, y: number) => number, wet: (x: number, y: number) => boolean): Beast[] {
  const out: Beast[] = [];
  for (const [kind, hx, hy, r, n, coats] of HERDS)
    for (let i = 0; i < n; i++) {
      const coat = coats?.[i] ?? { sheep: 'cream', goat: 'tan', pig: 'pink' }[kind as string];
      const sheet = coat && hasFarm(`${kind}_${coat}`) ? `${kind}_${coat}` : kind === 'cat' ? 'pet:' + (coat ?? 'orangecat') : kind === 'rabbit' ? 'pet:rabbit' : undefined;
      const b: Beast = { kind, x: hx, y: hy, hx, hy, r, dir: 'down', act: 'idle', t: 0, tx: hx, ty: hy, f: 0, seed: 1000 + seedN++ * 7919, lv: 0, sheet, dist: 0 };
      // Sample the area, rather than concentrating the herd at its centre.
      const space = clearance(kind);
      // start somewhere standable near home
      for (let k = 0; k < 60; k++) {
        const a = rnd(b) * 6.283,
          d = Math.sqrt(rnd(b)) * r;
        const x = Math.round(hx + Math.cos(a) * d),
          y = Math.round(hy + Math.sin(a) * d * 0.7);
        if (k < 56 && out.some(a => Math.hypot(a.x - x, (a.y - y) * 1.18) < space + clearance(a.kind))) continue;
        const afloat = kind === 'duck' && wet(x, y);
        const lv = afloat ? 0 : canStand(x, y);
        if (lv >= 0 || kind === 'butterfly' || kind === 'seagull') {
          if (afloat) b.swim = true;
          b.x = x;
          b.y = y;
          b.lv = Math.max(0, lv);
          break;
        }
      }
      b.t = rnd(b) * 3;
      b.dir = rnd(b) < 0.5 ? 'left' : 'right';
      if (sheet === 'horse_bay' && canStand(hx, hy) >= 0) {
        b.x = hx; b.y = hy; b.lv = canStand(hx, hy); b.t = 1.6; b.stableStop = 0;
      }
      out.push(b);
    }
  return out;
}

/** Side views read best for long-bodied animals: only a mostly vertical
 * walk turns them to face or show their back. */
const faceOf = (dx: number, dy: number): Dir => (Math.abs(dy) > Math.abs(dx) * 1.8 ? (dy > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left');
const flier = (k: AnimalKind) => k === 'butterfly' || k === 'seagull';

// The middle bay is between x=2489 and 2509. Both directions pass
// through its centre before turning in the yard. Every step is checked.
const stableCircuit: [number, number, Action, number][] = [
  [2499, 2504, 'idle', 3], [2499, 2525, 'idle', 0.3],
  [2521, 2534, 'eat', 4], [2499, 2528, 'idle', 2],
];

/** Advance every animal by dt seconds. `step` is the world's walk test. */
/** wet: is (x, y) open water? Ducks swim there (round H). */
export function stepHerd(herd: Beast[], dt: number, step: (x: number, y: number, lv: number) => number, wet?: (x: number, y: number) => boolean) {
  for (const b of herd) {
    b.f += dt;
    b.t -= dt;
    if (flier(b.kind)) {
      // drift on loops round home, the gulls wide and slow, butterflies
      // in short wavering hops that settle now and then
      const sp = SPEED[b.kind]!;
      if (b.t <= 0 || Math.hypot(b.tx - b.x, b.ty - b.y) < 3) {
        const a = rnd(b) * 6.283;
        b.tx = b.hx + Math.cos(a) * b.r * rnd(b);
        b.ty = b.hy + Math.sin(a) * b.r * 0.6 * rnd(b);
        b.t = 2 + rnd(b) * 3;
        b.act = b.kind === 'butterfly' && rnd(b) < 0.25 ? 'idle' : 'fly';
      }
      if (b.act === 'fly') {
        const d = Math.hypot(b.tx - b.x, b.ty - b.y) || 1;
        b.x += ((b.tx - b.x) / d) * sp * dt;
        b.y += ((b.ty - b.y) / d) * sp * dt + (b.kind === 'butterfly' ? Math.sin(b.f * 9) * 0.4 : 0);
        b.dir = b.tx > b.x ? 'right' : 'left';
      }
      continue;
    }
    if (b.act === 'walk' || b.act === 'run') {
      const dx = b.tx - b.x,
        dy = b.ty - b.y,
        d = Math.hypot(dx, dy);
      const sp = (SPEED[b.kind] ?? 10) * (b.act === 'run' ? 2.6 : 1) * (b.kind === 'rabbit' ? (Math.sin(b.f * 10) > 0 ? 1.6 : 0.2) : 1);
      const x0 = b.x,
        y0 = b.y;
      if (d < 1.5 || b.t <= 0) {
        if (b.stableStop !== undefined) {
          const [, , pose, duration] = stableCircuit[b.stableStop];
          b.act = pose; b.t = duration;
          b.stableStop = (b.stableStop + 1) % stableCircuit.length;
          continue;
        }
        b.act = 'idle';
        b.t = 1 + rnd(b) * 2;
        continue;
      }
      const nx = b.x + (dx / d) * sp * dt,
        ny = b.y + (dy / d) * sp * dt;
      // Only yield on approach. An animal already inside the gap can leave freely.
      if (b.sheet && herd.some(a => {
        if (a === b || !a.sheet || Math.abs(a.x-nx)>38 || Math.abs(a.y-ny)>38) return false;
        const gap = clearance(b.kind) + clearance(a.kind);
        const next = Math.hypot(nx-a.x, (ny-a.y)*1.18);
        return next < gap && next < Math.hypot(x0-a.x,(y0-a.y)*1.18);
      })) {
        b.act = b.swim ? 'swim' : 'idle';
        b.t = 0.65 + rnd(b)*1.74;
        continue;
      }
      if (b.kind === 'duck' && wet?.(Math.round(nx), Math.round(ny))) {
        // a duck paddles on: the water is no wall to it
        b.swim = true;
        b.x = nx;
        b.y = ny;
        b.dist += Math.hypot(nx - x0, ny - y0);
        b.dir = faceOf(dx, dy);
        continue;
      }
      const lv = step(Math.round(nx), Math.round(ny), b.lv);
      if (b.kind === 'duck' && lv >= 0) b.swim = false;
      if (lv < 0) {
        b.act = 'idle';
        b.t = 0.5 + rnd(b);
        continue;
      }
      b.x = nx;
      b.y = ny;
      b.dist += Math.hypot(nx - x0, ny - y0);
      b.lv = lv;
      b.dir = faceOf(dx, dy);
      continue;
    }
    if (b.t > 0) continue;
    if (b.stableStop !== undefined) {
      [b.tx, b.ty] = stableCircuit[b.stableStop];
      b.act = 'walk'; b.t = 8;
      continue;
    }
    // choose what next: each kind has its own habits (round I)
    const u = rnd(b);
    if (b.sheet && !b.sheet.startsWith('pet:')) {
      const has = farmActs(b.sheet);
      const pick = (opts: [Action, number, number, number][]) => {
        // [action, weight, min s, extra s]
        const ok = opts.filter(([a]) => a in has || a === 'walk' || a === 'run');
        let w = ok.reduce((s, o) => s + o[1], 0) * u;
        for (const [a, wt, t0, t1] of ok) {
          if ((w -= wt) > 0) continue;
          return [a, t0 + rnd(b) * t1] as const;
        }
        return ['idle', 2] as const;
      };
      const HAB: Partial<Record<AnimalKind, [Action, number, number, number][]>> = {
        horse: [['walk', 30, 0, 0], ['run', 6, 0, 0], ['eat', 30, 3, 4], ['idle', 18, 2, 3], ['rest', 8, 5, 6], ['sleep', 4, 6, 8], ['drink', 4, 3, 2]],
        cow: [['walk', 24, 0, 0], ['eat', 30, 4, 4], ['chew', 16, 3, 4], ['rest', 14, 6, 8], ['idle', 10, 2, 3], ['sleep', 4, 6, 8], ['drink', 4, 3, 2]],
        sheep: [['walk', 28, 0, 0], ['eat', 36, 3, 4], ['idle', 14, 2, 2], ['rest', 14, 5, 6], ['sleep', 6, 6, 8]],
        goat: [['walk', 34, 0, 0], ['eat', 30, 3, 3], ['idle', 20, 2, 2], ['rest', 12, 5, 6], ['sleep', 4, 6, 6]],
        pig: [['walk', 24, 0, 0], ['root', 26, 3, 3], ['eat', 14, 3, 3], ['wallow', 10, 4, 5], ['rest', 14, 5, 6], ['sleep', 10, 6, 8], ['idle', 6, 2, 2]],
        chicken: [['walk', 34, 0, 0], ['peck', 40, 1.5, 2.5], ['idle', 12, 1, 2], ['flap', 4, 0.8, 0.4], ['rest', 6, 4, 5], ['sleep', 3, 6, 6]],
        duck: [['walk', 40, 0, 0], ['eat', 22, 2, 3], ['idle', 18, 2, 2], ['rest', 14, 4, 6], ['sleep', 6, 6, 6]],
      };
      const [a, t] = pick(HAB[b.kind] ?? [['walk', 1, 0, 0]]);
      if (a === 'walk' || a === 'run') {
        // Short alternate strolls let crowded animals use the edges of
        // their paddock. Test the intended path as well as the end point.
        let found = false;
        for (let trial = 0; trial < 10; trial++) {
          const ang = rnd(b) * 6.283;
          const local = trial > 3;
          const radius = local ? 6 + rnd(b) * 13 : (a === 'run' ? 0.6 + rnd(b) * 0.4 : Math.sqrt(rnd(b))) * b.r;
          const tx = (local ? b.x : b.hx) + Math.cos(ang) * radius;
          const ty = (local ? b.y : b.hy) + Math.sin(ang) * radius * 0.7;
          if (Math.hypot(tx - b.hx, (ty - b.hy) / 0.7) > b.r + 4) continue;
          const vx = tx - b.x, vy = (ty - b.y) * 1.18, length2 = vx*vx + vy*vy;
          if (length2 < 16 || herd.some(other => {
            if (other === b || !other.sheet) return false;
            const dx = other.x - b.x, dy = (other.y - b.y) * 1.18;
            const u = Math.min(1, (dx * vx + dy * vy) / length2);
            return u > 0 && Math.hypot(dx - u * vx, dy - u * vy) < clearance(b.kind) + clearance(other.kind);
          })) continue;
          b.tx = tx; b.ty = ty;
          found = true;
          break;
        }
        if (!found) { b.act = 'idle'; b.t = 1 + rnd(b); continue; }
        b.act = a;
        b.t = 8;
      } else {
        b.act = b.swim && a !== 'eat' ? 'swim' : a;
        b.t = t;
      }
      continue;
    }
    const sleepy = b.kind === 'cat' ? 0.55 : 0.08;
    if (u < sleepy) {
      b.act = 'sleep';
      b.t = 6 + rnd(b) * 8;
    } else if (u < sleepy + 0.25 && b.kind !== 'cat') {
      b.act = 'eat';
      b.t = 2 + rnd(b) * 3;
    } else if (u < 0.85) {
      const a = rnd(b) * 6.283,
        d = rnd(b) * b.r;
      b.tx = b.hx + Math.cos(a) * d;
      b.ty = b.hy + Math.sin(a) * d * 0.7;
      b.act = 'walk';
      b.t = 8;
    } else {
      b.act = 'idle';
      b.t = 1.5 + rnd(b) * 2;
    }
  }
}

/** Which frame of the current action to show. Walking and running step
 * with the distance covered (round I), so the feet stay planted. */
export function beastFrame(b: Beast) {
  if (b.sheet && !b.sheet.startsWith('pet:')) {
    const n = farmActs(b.sheet)[b.act === 'swim' && !('swim' in farmActs(b.sheet)) ? 'idle' : b.act] ?? 2;
    if (b.act === 'walk' || b.act === 'run' || (b.act === 'swim' && b.swim)) {
      const cyc = (b.act === 'run' ? CYCLE[b.kind]?.run : CYCLE[b.kind]?.walk) ?? 5;
      return Math.floor((b.dist / cyc) * n) % n;
    }
    const rate = b.act === 'peck' ? 5 : b.act === 'flap' ? 9 : b.act === 'eat' || b.act === 'root' || b.act === 'chew' || b.act === 'drink' ? 2.2 : b.act === 'wallow' ? 3 : b.act === 'idle' ? 1.1 : 0.8;
    // idle holds frame 0 most of the time, with an ear flick or blink now and then
    if (b.act === 'idle') {
      const k = Math.floor(b.f * rate + b.seed * 0.01) % 9;
      return k < n ? k : 0;
    }
    return Math.floor(b.f * rate) % n;
  }
  const rate = b.act === 'walk' ? (b.kind === 'cow' ? 4 : 7) : b.act === 'fly' ? (b.kind === 'butterfly' ? 12 : 4) : b.act === 'eat' ? 2.5 : 1.2;
  const n = b.act === 'walk' || b.act === 'fly' ? 4 : 2;
  return Math.floor(b.f * rate) % n;
}
