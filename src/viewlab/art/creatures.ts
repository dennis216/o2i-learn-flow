// Round I farm animals, rebuilt as 3D bodies on the creature kit (see
// creatureKit.ts): horse, cow (black-white, brown-white, brown), sheep,
// goat, pig, chicken (brown, cream), duck (drake, hen; on land and in the
// water). Each species has its own skeleton proportions taken from the
// reference sprites (动物/第1批-11 马, 第2批 鸭 奶牛 山羊 绵羊 猪, 产品和资源/01 鸡):
// a horse with a deep chest, a long neck carried high, a wedge head and
// jointed legs; a boxy cow with hip bones, dewlap and udder; a sheep in a
// lumpy fleece with a dark face; a barrel pig with a disc snout, flopped
// ears and a curled tail; a hen with layered wings and a fanned tail.
// Original models: the references were studied for proportion and colour,
// nothing is traced.
//
// Sizes in world px (the player is 25 px tall): horse withers 16, cow 13,
// sheep 12 (fleece), goat 11, pig 10, hen 10, duck 8.

import { gait, leg, lerp, noise3, R, renderModel, type Decal, type Facing, type Frame, type Mat, type Model, type Prim, type V3 } from './creatureKit';

export type FarmKind = 'horse' | 'cow' | 'sheep' | 'goat' | 'pig' | 'chicken' | 'duck';
export type FarmAct = 'idle' | 'walk' | 'run' | 'eat' | 'chew' | 'drink' | 'rest' | 'sleep' | 'root' | 'wallow' | 'peck' | 'flap' | 'swim';

const S = Math.sin,
  C = Math.cos,
  TAU = Math.PI * 2;
const DARK_EYE = 0x1a1210;
/** Depth foreshortening for creatures: their bodies are drawn with depth
 * at 0.6, as top-down games draw characters, so a horse seen head-on is a
 * horse and not a long strip; the ground they walk on stays 1:1. */
export const KY = 0.6;

// ===================================================================== horse
const HORSE_COATS: Record<string, Record<number, Mat>> = {
  bay: {
    0: { ramp: R('#36180f', '#5e2e18', '#8c4a26', '#b06a36', '#d4975a'), shine: 0.06, pat: (p) => (p[2] < 4.3 ? 4 : -1) },
    1: { ramp: R('#140c0a', '#22150f', '#342016', '#462c1e', '#5a3a26') },
    2: { ramp: R('#1c1818', '#2c2624', '#423834', '#584c44', '#6c5e52') },
    4: { ramp: R('#1a100c', '#281a12', '#382418', '#4a3020', '#5c3c28') },
    5: { ramp: R('#8a8078', '#c4bab0', '#e4dcd2', '#f2ece4', '#fbf8f2') },
  },
  chestnut: {
    0: { ramp: R('#4a2010', '#7a3a18', '#a4542a', '#c07038', '#d88e50'), shine: 0.06, pat: (p) => (p[2] < 3 && p[1] > 0 && p[0] < 0 ? 5 : -1) },
    1: { ramp: R('#3a1a0e', '#5c2c16', '#7e3e20', '#9a522a', '#b06a38') },
    2: { ramp: R('#1c1818', '#2c2624', '#423834', '#584c44', '#6c5e52') },
    4: { ramp: R('#4a2010', '#7a3a18', '#a4542a', '#c07038', '#d88e50') },
    5: { ramp: R('#8a8078', '#c4bab0', '#e4dcd2', '#f2ece4', '#fbf8f2') },
  },
};

/** Shared quadruped bookkeeping for a frame. */
type Pose = { act: FarmAct; f: number; n: number; ph: number };

function horse(p: Pose): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const lying = act === 'rest' || act === 'sleep';
  const run = act === 'run';
  // body motion
  const bob = act === 'walk' ? 0.35 * S(ph * TAU * 2) : run ? 1.1 * S(ph * TAU) : act === 'idle' ? (f % 2 ? 0.25 : 0) : 0;
  const pitch = run ? 0.06 * S(ph * TAU + 1) : 0;
  const z0 = lying ? -7.2 : bob;
  const bz = (x: number, z: number) => z + z0 + x * pitch;
  // trunk
  out.push({ k: 'e', a: [0, 0, bz(0, 12.4)], r: [8, 4.5, 3.4], m: 0 });
  out.push({ k: 'e', a: [5.6, 0, bz(5.6, 12.1)], r: [3.6, 4.85, 4.1], m: 0, s: 2.4 });
  out.push({ k: 'e', a: [-5.8, 0, bz(-5.8, 13.0)], r: [3.9, 4.65, 3.85], m: 0, s: 2.4 });
  out.push({ k: 'e', a: [4.4, 0, bz(4.4, 15.6)], r: [2.4, 2.0, 1.3], m: 0, s: 1.6 });
  // neck and head: up, grazing (down to the grass) or drinking
  const down = act === 'eat' ? 1 : act === 'drink' ? 0.7 : act === 'sleep' ? 0.45 : 0;
  const chew = (act === 'eat' || act === 'chew') && f % 2 ? 0.35 : 0;
  const nb: V3 = [6.6, 0, bz(6.6, 14.6)];
  const headZ = lying ? lerp(15.5, 6, down) : lerp(21.4, 3.4, down);
  const headX = lerp(12.0, 13.0, down) + (run ? 0.9 : 0);
  const hz = headZ + (lying ? 0 : z0 * 0.6);
  // the neck arches: a thick base out of the chest, a crest, the throat
  const nm: V3 = [lerp(nb[0], headX, 0.45) + (down ? 1.2 : -0.2), 0, lerp(nb[2], hz, 0.55) + (down ? 1.5 : 1.0)];
  out.push({ k: 'c', a: nb, b: nm, r: 3.2, r1: 2.4, m: 0, s: 2.4 });
  out.push({ k: 'c', a: nm, b: [headX - 0.9, 0, hz - 0.2], r: 2.4, r1: 1.7, m: 0, s: 1.6 });
  // skull, cheek (jowl), and the long face down to the nose
  const tilt = lerp(0.95, 1.5, down);
  const nose: V3 = [headX + 0.4 + 4.0 * Math.sin(tilt), 0, hz - 4.0 * Math.cos(tilt) - 0.3];
  out.push({ k: 'e', a: [headX, 0, hz], r: [2.3, 2.04, 2.0], m: 0, s: 1.2 });
  out.push({ k: 'e', a: [headX - 0.2, 0, hz - 1.2 - chew * 0.5], r: [2.0, 1.7, 1.4], m: 0, s: 1 });
  out.push({ k: 'c', a: [headX + 0.6, 0, hz - 0.4], b: nose, r: 1.75, r1: 1.3, m: 0, s: 0.9 });
  out.push({ k: 'e', a: [nose[0] + 0.1, 0, nose[2] - 0.2 - chew], r: [1.3, 1.25, 1.0], m: 4, s: 0.5 });
  // ears: pricked, one flicks back now and then
  const flick = act === 'idle' && f === 3 ? -0.9 : 0;
  for (const s of [-1, 1]) {
    const fl = s > 0 ? flick : 0;
    out.push({ k: 'c', a: [headX - 0.7, s * 0.85, hz + 1.5], b: [headX - 1.1 + fl, s * 1.2, hz + 3.6 - Math.abs(fl) * 0.4], r: 0.62, r1: 0.22, m: 0, s: 0.3 });
  }
  // mane along the crest (offset up and back from the neck line), forelock
  const pts: V3[] = [nb, nm, [headX - 0.9, 0, hz - 0.2]];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7,
      seg = t < 0.5 ? 0 : 1,
      u = seg ? (t - 0.5) * 2 : t * 2;
    const a = pts[seg],
      b = pts[seg + 1];
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      dl = Math.hypot(dx, dz);
    const rad = lerp(seg ? 2.4 : 3.2, seg ? 1.7 : 2.4, u);
    const x = lerp(a[0], b[0], u) - (dz / dl) * rad * 0.82,
      z = lerp(a[2], b[2], u) + (dx / dl) * rad * 0.82;
    out.push({ k: 'e', a: [x, 0, z], r: [1.38, 1.16, 1.16], m: 1, s: 0.3 });
  }
  out.push({ k: 'c', a: [headX - 0.6, 0, hz + 1.8], b: [headX + 0.8, 0, hz + 0.7], r: 0.75, r1: 0.4, m: 1 });
  // eyes, nostrils, a blaze down the face (seen head-on)
  const blink = act === 'sleep' || (act === 'idle' && f === 1);
  for (const s of [-1, 1]) {
    dec.push({ p: [headX + 0.5, s * 1.7, hz + 0.3], c: blink ? 0x4a2a1a : DARK_EYE, n: [0.3, s, 0.2] });
    dec.push({ p: [nose[0] + 0.7, s * 0.75, nose[2] - 0.2], c: 0x120a08, n: [0.6, s * 0.5, 0.3] });
  }
  for (let i = 0; i < 4; i++) dec.push({ p: [lerp(headX + 1.9, nose[0] + 0.8, i / 4), 0, lerp(hz + 1.2, nose[2] + 0.8, i / 4)], c: 0xece2d4, n: [1, 0, 0] });
  // tail: swishes in idle and while grazing
  const sw = (act === 'idle' || act === 'eat' || act === 'drink') && f >= 2 ? (f === 2 ? 1.6 : -1.2) : run ? -1.0 : 0;
  const tr: V3 = [-9.2, 0, bz(-9.2, 15.0)];
  const tm: V3 = [-10.6 - (run ? 2 : 0), sw * 0.6, bz(-10.6, 12.4) + (run ? 1.5 : 0)];
  const te: V3 = lying ? [-11.5, sw, 1.0] : [-11.0 - (run ? 3.5 : 0), sw * 1.4, (run ? 9.5 : 7.4) + z0];
  out.push({ k: 'c', a: tr, b: tm, r: 1.0, r1: 1.3, m: 1, s: 0.6, bump: 0.25 });
  out.push({ k: 'c', a: tm, b: te, r: 1.3, r1: 0.9, m: 1, s: 0.4, bump: 0.25 });
  // legs
  if (!lying) {
    const walkish = act === 'walk' || run;
    const stride = run ? 8 : 4.6,
      lift = run ? 3 : 1.5,
      duty = run ? 0.42 : 0.68;
    const offs = run ? { LH: 0, RH: 0.1, LF: 0.42, RF: 0.52 } : { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 };
    const hoof = { m: 2, h: 0.9, r: 0.95 };
    for (const [k, hx, hy, front] of [
      ['LF', 5.2, 2.86, true],
      ['RF', 5.2, -2.86, true],
      ['LH', -6.0, 2.94, false],
      ['RH', -6.0, -2.94, false],
    ] as [keyof typeof offs, number, number, boolean][]) {
      const [gx, gz] = walkish ? gait(ph + offs[k], stride, lift, duty) : [0, 0];
      // a resting hind leg cocked on the toe in idle
      const cock = act === 'idle' && k === 'RH' ? 0.8 : 0;
      const hip: V3 = [hx, hy, bz(hx, front ? 10.4 : 11.6)];
      if (!front) out.push({ k: 'e', a: [hx + 0.2, hy * 0.9, bz(hx, 10.8)], r: [2.3, 1.5, 2.4], m: 0, s: 1.6 });
      leg(out, hip, [hx + gx + (front ? 0.3 : -0.2) - cock * 0.5, hy, gz + cock], front ? 5.0 : 5.7, front ? 5.4 : 5.6, front ? [1.88, 1.06, 0.92] : [1.5, 0.9, 0.82], front ? 1 : -1, 0, hoof);
    }
  } else {
    // folded under: forelegs tucked, hind legs along the ground
    for (const s of [-1, 1]) {
      out.push({ k: 'c', a: [5, s * 2.2, 4.2], b: [7.8, s * 2.5, 1.0], r: 1.4, r1: 0.9, m: 0, s: 0.8 });
      out.push({ k: 'c', a: [7.8, s * 2.5, 1.0], b: [4.6, s * 2.6, 0.8], r: 0.9, r1: 0.8, m: 4, s: 0.3 });
      out.push({ k: 'e', a: [-6.2, s * 2.8, 4.2], r: [3, 1.6, 2.6], m: 0, s: 1.4 });
      out.push({ k: 'c', a: [-4.4, s * 3.2, 1.6], b: [-0.8, s * 3.3, 0.8], r: 1.0, r1: 0.8, m: 4, s: 0.5 });
    }
  }
  return { prims: out, decals: dec, shadow: [0, 0, lying ? 11 : 10.5, 4.2] };
}

// ======================================================================= cow
const COW_PATCH = (dark: number) => (p: V3) => {
  // big Holstein-like patches; a white blaze and white socks
  if (p[2] < 3.2) return -1;
  if (p[0] > 11.6 && Math.abs(p[1]) < 0.9 && p[2] > 9.6) return -1;
  const n = noise3(p[0] * 0.2 + 4, p[1] * 0.2, p[2] * 0.24 + 1.5);
  return n > 0.53 ? dark : -1;
};
const COW_COATS: Record<string, Record<number, Mat>> = {
  bw: {
    0: { ramp: R('#5e5664', '#9a929a', '#c6bebc', '#e2dbd2', '#f4efe6'), pat: COW_PATCH(1) },
    1: { ramp: R('#121016', '#1c1820', '#2a262e', '#3a343e', '#4c444e') },
  },
  brw: {
    0: { ramp: R('#6a5a5a', '#a49896', '#cec4ba', '#e6ded2', '#f6f0e6'), pat: COW_PATCH(1) },
    1: { ramp: R('#36180e', '#5a2a14', '#7c3e1c', '#985426', '#b26c34') },
  },
  brown: {
    0: { ramp: R('#46240e', '#6e3c1a', '#94582a', '#b0723a', '#c88e52'), pat: (p) => (p[2] < 3 ? 1 : p[0] > 13.2 ? 6 : -1) },
    1: { ramp: R('#2e1a10', '#4a2a18', '#623a22', '#7a4a2c', '#8e5a36') },
    6: { ramp: R('#6a5a4c', '#a8988a', '#ccbeae', '#e0d4c4', '#ece4d8') },
  },
};
const COW_COMMON: Record<number, Mat> = {
  2: { ramp: R('#1c1818', '#2c2624', '#423834', '#584c44', '#6c5e52') },
  3: { ramp: R('#6e424a', '#a6666c', '#c88a86', '#dca6a0', '#ecc2b6') },
  4: { ramp: R('#5e5444', '#948a70', '#beb294', '#d8ceb2', '#eae2cc') },
  5: { ramp: R('#141014', '#201a1e', '#2e2629', '#3e3436', '#4e4244') },
};

function cow(p: Pose): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const lying = act === 'rest' || act === 'sleep';
  const bob = act === 'walk' ? 0.3 * S(ph * TAU * 2) : act === 'idle' && f % 2 ? 0.2 : 0;
  const z0 = lying ? -5.6 : bob;
  const bz = (z: number) => z + z0;
  out.push({ k: 'e', a: [0, 0, bz(9.8)], r: [8.4, 4.6, 3.9], m: 0 });
  out.push({ k: 'e', a: [5.6, 0, bz(9.5)], r: [3.6, 4.4, 4.2], m: 0, s: 2.6 });
  out.push({ k: 'e', a: [-6.2, 0, bz(10.3)], r: [3.7, 4.6, 3.8], m: 0, s: 2.6 });
  out.push({ k: 'e', a: [4.4, 0, bz(12.6)], r: [2.8, 3.0, 1.4], m: 0, s: 1.8 });
  for (const s of [-1, 1]) out.push({ k: 'e', a: [-6.8, s * 3.1, bz(13.1)], r: [1.3, 1.0, 0.9], m: 0, s: 1.2 });
  // neck, dewlap, head
  const down = act === 'eat' ? 1 : act === 'drink' ? 0.62 : act === 'sleep' ? 0.5 : 0;
  const chew = (act === 'eat' || act === 'chew') && f % 2 ? 0.35 : 0;
  const hx = lerp(11.8, 12.0, down),
    hz = lying ? lerp(10.6, 4.6, down) : lerp(14.1, 3.6, down) + z0 * 0.5;
  out.push({ k: 'c', a: [7.2, 0, bz(10.6)], b: [hx - 0.8, 0, hz], r: 3.2, r1: 2.4, m: 0, s: 2.2 });
  out.push({ k: 'e', a: [lerp(8.6, 9.6, down), 0, lerp(bz(7.6), hz - 1.6, down * 0.6)], r: [1.7, 1.4, 1.9], m: 0, s: 1.6 });
  const tilt = lerp(0.62, 1.35, down);
  const mz = hz - 2.5 * Math.cos(tilt) - 0.5,
    mx = hx + 0.4 + 2.6 * Math.sin(tilt);
  out.push({ k: 'e', a: [hx, 0, hz], r: [2.85, 3.24, 2.78], m: 0, s: 1.2 });
  out.push({ k: 'c', a: [hx + 0.4, 0, hz - 0.3], b: [mx, 0, mz], r: 2.3, r1: 1.85, m: 0, s: 1 });
  out.push({ k: 'e', a: [mx + 0.45, 0, mz - 0.2 - chew * 0.6], r: [1.75, 2.6, 1.64], m: 3, s: 0.6 });
  // ears out to the sides, short horns
  const flick = act === 'idle' && f === 3 ? 0.7 : 0;
  for (const s of [-1, 1]) {
    out.push({ k: 'c', a: [hx - 0.5, s * 2.1, hz + 1.0], b: [hx - 0.7, s * 5.18, hz + 0.6 + (s > 0 ? flick : 0)], r: 1.0, r1: 0.6, m: 0, s: 0.3 });
    out.push({ k: 'c', a: [hx - 0.1, s * 1.3, hz + 1.8], b: [hx + 0.3, s * 2.2, hz + 3.0], r: 0.5, r1: 0.24, m: 4, s: 0.2 });
  }
  const blink = act === 'sleep' || (act === 'idle' && f === 1);
  for (const s of [-1, 1]) {
    dec.push({ p: [hx + 1.96, s * 2.44, hz + 0.65], c: blink ? 0x5a4a44 : DARK_EYE, n: [0.3, s, 0.2] });
    dec.push({ p: [mx + 2.01, s * 1.1, mz + 0.24], c: 0x5a2a30, n: [0.8, s * 0.4, 0.2] });
  }
  // udder
  if (!lying) out.push({ k: 'e', a: [-3.8, 0, bz(5.6)], r: [2.1, 2.0, 1.5], m: 3, s: 1 });
  // tail: hangs, swishes at flies
  const sw = (act === 'idle' || act === 'eat' || act === 'chew') && f >= 2 ? (f === 2 ? 1.4 : -1.1) : 0;
  const te: V3 = lying ? [-11, sw, 0.8] : [-10.3, sw, bz(5.4)];
  out.push({ k: 'c', a: [-9.4, 0, bz(12.6)], b: te, r: 0.55, r1: 0.42, m: 0, s: 0.4 });
  out.push({ k: 'e', a: [te[0] - 0.1, te[1], te[2] - 0.6], r: [0.8, 0.8, 1.3], m: 5, s: 0.3 });
  if (!lying) {
    const walk = act === 'walk';
    const hoof = { m: 2, h: 0.8, r: 1.0 };
    const offs: Record<string, number> = { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 };
    for (const [k, x, y, front] of [
      ['LF', 5.8, 2.6, true],
      ['RF', 5.8, -2.6, true],
      ['LH', -6.4, 2.7, false],
      ['RH', -6.4, -2.7, false],
    ] as [string, number, number, boolean][]) {
      const [gx, gz] = walk ? gait(ph + offs[k], 4, 1.2, 0.7) : [0, 0];
      leg(out, [x, y, bz(front ? 7.4 : 8.6)], [x + gx, y, gz], front ? 3.8 : 4.4, front ? 3.9 : 4.4, front ? [1.8, 1.15, 1.0] : [2.2, 1.05, 1.0], front ? 1 : -1, 0, hoof);
    }
  } else {
    for (const s of [-1, 1]) {
      out.push({ k: 'c', a: [5, s * 2.8, 3.2], b: [8, s * 3.2, 0.9], r: 1.5, r1: 1.0, m: 0, s: 0.8 });
      out.push({ k: 'c', a: [8, s * 3.2, 0.9], b: [5, s * 3.4, 0.7], r: 1.0, r1: 0.9, m: 2, s: 0.3 });
      out.push({ k: 'e', a: [-6.2, s * 3.6, 3.6], r: [3, 1.6, 2.4], m: 0, s: 1.4 });
    }
  }
  return { prims: out, decals: dec, shadow: [0, 0, 11, 5] };
}

// ===================================================================== sheep
const SHEEP_MATS: Record<number, Mat> = {
  0: { ramp: R('#6e6152', '#a69a86', '#cbc0aa', '#e2d9c4', '#f2ecdc') },
  1: { ramp: R('#1a1618', '#2a2424', '#3e3634', '#544a44', '#6a5e54') },
  2: { ramp: R('#141012', '#201a1a', '#302826', '#403632', '#50443e') },
};
function sheep(p: Pose): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const lying = act === 'rest' || act === 'sleep';
  const bob = act === 'walk' ? 0.3 * S(ph * TAU * 2) : act === 'idle' && f % 2 ? 0.2 : 0;
  const z0 = lying ? -3.8 : bob;
  const W = 0.85;
  out.push({ k: 'e', a: [0, 0, 8.5 + z0], r: [7.1, 4.2, 3.57], m: 0, bump: W });
  out.push({ k: 'e', a: [3.8, 0, 8.4 + z0], r: [3.1, 3.7, 3.5], m: 0, s: 2.2, bump: W });
  out.push({ k: 'e', a: [-4.0, 0, 8.8 + z0], r: [3.65, 4.04, 3.64], m: 0, s: 2.2, bump: W });
  out.push({ k: 'e', a: [-6.6, 0, 9.6 + z0], r: [1.2, 1.0, 1.2], m: 0, s: 1, bump: 0.3 });
  const down = act === 'eat' ? 1 : act === 'sleep' ? 0.5 : 0;
  const chew = act === 'eat' && f % 2 ? 0.3 : 0;
  const hx = lerp(8.65, 8.85, down),
    hz = lying ? lerp(9.4, 4.4, down) : lerp(10.9, 3.0, down) + z0 * 0.5;
  out.push({ k: 'c', a: [5.2, 0, 9.4 + z0], b: [hx - 1.2, 0, hz + 0.4], r: 2.45, r1: 2.12, m: 0, s: 1.6, bump: 0.6 });
  // Two scalloped rows of locks frame the narrow face. The upper
  // row follows the neck as it dips, the brisket follows the shoulders.
  for (const side of [-1, 1]) {
    for (const [x,z,size] of [[-4.7,9.3,1.72],[-2,7.6,1.56],[0.5,9,1.64],[2.65,7.9,1.48]]) {
      out.push({k:'e',a:[x,side*3.24,z+z0],r:[size,1.36,size],m:0,s:0.32,bump:0.32});
    }
    out.push({ k: 'e', a: [5.0, side * 3.05, 8.9 + z0], r: [1.85, 1.52, 2.05], m: 0, bump: 0.55, s: 0.38 });
    out.push({ k: 'e', a: [6.22, side * 1.92, 7.25 + z0], r: [1.7, 1.61, 1.65], m: 0, bump: 0.46, s: 0.34 });
    out.push({ k: 'e', a: [hx - 1.52, side * 1.78, hz + 0.52], r: [1.4, 1.27, 1.55], m: 0, bump: 0.42, s: 0.23 });
  }
  out.push({ k: 'e', a: [6.8, 0, 6.32 + z0], r: [1.3, 1.5, 1.28], m: 0, bump: 0.43, s: 0.3 });
  const tilt = lerp(0.75, 1.4, down);
  const mx = hx + 0.3 + 1.9 * Math.sin(tilt),
    mz = hz - 1.9 * Math.cos(tilt) - 0.3;
  out.push({ k: 'e', a: [hx, 0, hz], r: [1.97, 1.85, 1.88], m: 1, s: 0.8 });
  out.push({ k: 'c', a: [hx + 0.3, 0, hz - 0.3], b: [mx, 0, mz - chew * 0.4], r: 1.35, r1: 1.0, m: 1, s: 0.7 });
  out.push({ k: 'e', a: [hx - 0.5, 0, hz + 1.2], r: [1.5, 1.5, 0.95], m: 0, s: 0.6, bump: 0.35 });
  const flick = act === 'idle' && f === 3 ? 0.6 : 0;
  for (const s of [-1, 1]) out.push({ k: 'c', a: [hx - 0.3, s * 1.2, hz + 0.4], b: [hx - 0.6, s * 3.0, hz - 0.5 + (s > 0 ? flick : 0)], r: 0.6, r1: 0.36, m: 1, s: 0.2 });
  const blink = act === 'sleep' || (act === 'idle' && f === 1);
  for (const s of [-1, 1]) dec.push({ p: [hx + 1.17, s * 1.46, hz + 0.58], c: blink ? 0x3a302c : 0x0c0a0a, n: [0.3, s, 0.2] });
  if (!lying) {
    const walk = act === 'walk';
    const offs: Record<string, number> = { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 };
    for (const [k, x, y, front] of [
      ['LF', 3.8, 2.1, true],
      ['RF', 3.8, -2.1, true],
      ['LH', -4.0, 2.2, false],
      ['RH', -4.0, -2.2, false],
    ] as [string, number, number, boolean][]) {
      const [gx, gz] = walk ? gait(ph + offs[k], 3, 1, 0.68) : [0, 0];
      leg(out, [x, y, 5.6 + z0], [x + gx, y, gz], 2.8, 2.9, [1.1, 0.75, 0.68], front ? 1 : -1, 1, { m: 2, h: 0.5, r: 0.72 }, 0.5);
    }
  } else {
    for (const s of [-1, 1]) out.push({ k: 'c', a: [3.5, s * 2.4, 1.6], b: [5.8, s * 2.5, 0.6], r: 0.8, r1: 0.65, m: 1, s: 0.3 });
  }
  return { prims: out, decals: dec, shadow: [0, 0, 8, 4.4] };
}

// ====================================================================== goat
const GOAT_MATS: Record<number, Mat> = {
  0: { ramp: R('#4e3a2c', '#806048', '#a88466', '#c4a282', '#dcc0a0'), pat: (p) => (p[2] < 7.4 && p[2] > 3.6 && Math.abs(p[1]) < 2.2 ? 3 : -1) },
  1: { ramp: R('#2a2018', '#3e3024', '#544232', '#6a5440', '#7e6650') },
  2: { ramp: R('#1c1818', '#2c2624', '#423834', '#584c44', '#6c5e52') },
  3: { ramp: R('#7a7066', '#b4a898', '#d6ccbc', '#e8e0d2', '#f4eee4') },
};
function goat(p: Pose): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const lying = act === 'rest' || act === 'sleep';
  const bob = act === 'walk' ? 0.3 * S(ph * TAU * 2) : 0;
  const z0 = lying ? -4.6 : bob;
  out.push({ k: 'e', a: [0, 0, 8.8 + z0], r: [6.0, 3.0, 3.0], m: 0 });
  out.push({ k: 'e', a: [3.8, 0, 8.7 + z0], r: [2.6, 2.8, 3.1], m: 0, s: 2 });
  out.push({ k: 'e', a: [-4.0, 0, 9.2 + z0], r: [2.7, 3.0, 2.9], m: 0, s: 2 });
  const down = act === 'eat' ? 1 : act === 'sleep' ? 0.5 : 0;
  const hx = lerp(7.4, 8.4, down),
    hz = lying ? lerp(11, 4, down) : lerp(13.6, 3.0, down) + z0 * 0.5;
  out.push({ k: 'c', a: [4.8, 0, 10 + z0], b: [hx - 0.6, 0, hz - 0.3], r: 2.1, r1: 1.35, m: 0, s: 1.6 });
  const tilt = lerp(0.7, 1.4, down);
  const mx = hx + 0.3 + 2.0 * Math.sin(tilt),
    mz = hz - 2.0 * Math.cos(tilt) - 0.3;
  out.push({ k: 'e', a: [hx, 0, hz], r: [1.6, 1.35, 1.55], m: 0, s: 0.8 });
  out.push({ k: 'c', a: [hx + 0.3, 0, hz - 0.3], b: [mx, 0, mz], r: 1.25, r1: 0.85, m: 0, s: 0.6 });
  out.push({ k: 'c', a: [mx - 0.4, 0, mz - 0.7], b: [mx - 0.5, 0, mz - 3.1], r: 0.83, r1: 0.2, m: 3, s: 0.2 });
  for (const s of [-1, 1]) {
    out.push({ k: 'c', a: [hx - 0.4, s * 0.7, hz + 1.2], b: [hx - 1.8, s * 1.54, hz + 3.74], r: 0.72, r1: 0.44, m: 1, s: 0.2 });
    out.push({ k: 'c', a: [hx - 1.8, s * 1.54, hz + 3.74], b: [hx - 3.4, s * 1.92, hz + 3.1], r: 0.3, r1: 0.2, m: 1 });
    out.push({ k: 'c', a: [hx - 0.2, s * 1.2, hz + 0.3], b: [hx - 0.2, s * 2.9, hz - 0.1], r: 0.55, r1: 0.3, m: 0, s: 0.2 });
    dec.push({ p: [hx + 0.5, s * 1.3, hz + 0.3], c: act === 'sleep' ? 0x4a3a2c : DARK_EYE, n: [0.3, s, 0.2] });
  }
  out.push({ k: 'c', a: [-6.2, 0, 10.6 + z0], b: [-7.0, 0, 12.0 + z0], r: 0.6, r1: 0.4, m: 0, s: 0.4 });
  if (!lying) {
    const walk = act === 'walk';
    const offs: Record<string, number> = { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 };
    for (const [k, x, y, front] of [
      ['LF', 3.8, 1.8, true],
      ['RF', 3.8, -1.8, true],
      ['LH', -4.0, 1.9, false],
      ['RH', -4.0, -1.9, false],
    ] as [string, number, number, boolean][]) {
      const [gx, gz] = walk ? gait(ph + offs[k], 3.4, 1.2, 0.68) : [0, 0];
      leg(out, [x, y, 6.6 + z0], [x + gx, y, gz], 3.3, 3.5, [1.27, 0.86, 0.71], front ? 1 : -1, 0, { m: 2, h: 0.6, r: 0.66 }, 0.6);
    }
  } else for (const s of [-1, 1]) out.push({ k: 'c', a: [3.5, s * 2, 1.4], b: [6, s * 2.1, 0.6], r: 0.8, r1: 0.6, m: 0, s: 0.3 });
  return { prims: out, decals: dec, shadow: [0, 0, 7.5, 3.6] };
}

// ======================================================================= pig
const PIG_MATS: Record<number, Mat> = {
  0: { ramp: R('#5e3438', '#94585c', '#b87c7c', '#d09c94', '#e2baa8'), pat: (p) => (p[0] > 12.4 ? 1 : -1) },
  1: { ramp: R('#6a3a3e', '#a05e62', '#c0807e', '#d49a92', '#e2b2a6') },
  2: { ramp: R('#4a2a2a', '#6a3e3c', '#8a5450', '#a46a64', '#ba8076') },
  3: { ramp: R('#2e2014', '#4a321e', '#62442a', '#7a5636', '#8e6842') },
};
const PIG_MUD = (p: V3) => (p[2] < 6.2 + noise3(p[0] * 0.5, p[1] * 0.5, 3) * 2.2 && p[1] > -1 ? 3 : -1);
function pig(p: Pose, muddy = false): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const wallow = act === 'wallow';
  const lying = act === 'rest' || act === 'sleep' || wallow;
  const bob = act === 'walk' ? 0.3 * S(ph * TAU * 2) : act === 'idle' && f % 2 ? 0.2 : 0;
  const z0 = lying ? -2.4 : bob;
  const roll = wallow ? lerp(1.15, 1.45, (S((f / 4) * TAU) + 1) / 2) : act === 'sleep' ? 1.3 : 0;
  void muddy;
  out.push({ k: 'e', a: [0, 0, 6.8 + z0], r: [8.0, 4.3, 4.0], m: 0 });
  out.push({ k: 'e', a: [4.8, 0, 6.9 + z0], r: [3.4, 4.0, 3.9], m: 0, s: 2.4 });
  out.push({ k: 'e', a: [-5.2, 0, 7.1 + z0], r: [3.6, 4.1, 4.0], m: 0, s: 2.4 });
  // head: rooting nudges the snout into the dirt
  const root = act === 'root' ? (f % 2 ? 1 : 0.7) : act === 'eat' ? 0.8 : 0;
  const hx = 8.9 + root * 0.4,
    hz = 8.02 + z0 - root * 3.2;
  out.push({ k: 'e', a: [hx, 0, hz], r: [2.5, 2.6, 2.4], m: 0, s: 2.2 });
  out.push({ k: 'e', a: [hx + 0.4, 0, hz - 1.4], r: [2.0, 2.2, 1.5], m: 0, s: 1.6 });
  const sx = hx + 2.0,
    sz = hz - 0.6 - root * 0.8;
  out.push({ k: 'c', a: [sx, 0, sz + 0.2], b: [sx + 1.8, 0, sz - 0.2 - root * 0.4], r: 1.45, r1: 1.5, m: 0, s: 0.6 });
  out.push({k:'e',a:[sx+1.88,0,sz-0.18-root*0.4],r:[0.83,2.08,1.47],m:1,s:0.21});
  // ears flop forward over the eyes
  for (const s of [-1, 1]) {
    out.push({ k: 'e', a: [hx + 0.9, s * 2.55, hz + 2.85], r: [1.86, 1.32, 0.82], m: 1, rot: 0.55, s: 0.3 });
    dec.push({ p: [hx + 1.87, s * 2.03, hz + 0.93], c: act === 'sleep' || (act === 'idle' && f === 1) ? 0x7a4a48 : DARK_EYE, n: [0.4, s, 0.1] });
    dec.push({ p: [sx + 2.54, s * 0.94, sz + 0.39 - root * 0.4], c: 0x5a2a2e, n: [1, 0, 0] });
  }
  // the curl of the tail
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU * 0.9 + 0.4;
    out.push({ k: 'e', a: [-8.9 + C(a) * 1.05, 0, 9.4 + z0 + S(a) * 1.05], r: [0.5, 0.5, 0.5], m: 1, s: 0.15 });
  }
  if (!lying) {
    const walk = act === 'walk';
    const offs: Record<string, number> = { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 };
    for (const [k, x, y, front] of [
      ['LF', 5.2, 2.4, true],
      ['RF', 5.2, -2.4, true],
      ['LH', -5.4, 2.5, false],
      ['RH', -5.4, -2.5, false],
    ] as [string, number, number, boolean][]) {
      const [gx, gz] = walk ? gait(ph + offs[k], 2.8, 0.9, 0.68) : [0, 0];
      leg(out, [x, y, 4.2 + z0], [x + gx, y, gz], 2.1, 2.2, [1.5, 1.0, 0.85], front ? 1 : -1, 0, { m: 2, h: 0.55, r: 0.85 }, 0.7);
    }
  } else if (wallow) {
    // on its side, trotters out, paddling in the mud
    const kick = f % 2 ? 0.8 : -0.4;
    for (const [x, y] of [
      [5.2, 2.4],
      [5.2, -2.4],
      [-5.4, 2.5],
      [-5.4, -2.5],
    ]) {
      out.push({ k: 'c', a: [x, y, 3.6 + z0], b: [x + kick * Math.sign(x), y * 1.05, -0.6 + z0], r: 1.3, r1: 0.9, m: 0, s: 0.6 });
      out.push({ k: 'e', a: [x + kick * Math.sign(x), y * 1.05, -0.9 + z0], r: [0.8, 0.8, 0.5], m: 2, s: 0.2 });
    }
  } else
    for (const s of [-1, 1]) {
      out.push({ k: 'c', a: [4.8, s * 2.6, 2.4], b: [7, s * 2.8, 1.2], r: 1.1, r1: 0.8, m: 0, s: 0.5 });
      out.push({ k: 'c', a: [-5, s * 2.8, 2.6], b: [-2.8, s * 3.0, 1.2], r: 1.2, r1: 0.8, m: 0, s: 0.5 });
    }
  return { prims: out, decals: dec, shadow: [0, 0, 9.5, 4.6], roll };
}

// ==================================================================== birds
const HEN_COATS: Record<string, Record<number, Mat>> = {
  brown: {
    0: { ramp: R('#4a2214', '#783c1e', '#a05628', '#be7438', '#d69450') },
    1: { ramp: R('#3a1a10', '#5c2c16', '#82421e', '#a25a2a', '#bc7438'), pat: (p) => ((Math.floor(p[0] * 1.1 + p[2] * 0.6) & 1) === 0 ? 0 : -1) },
    2: { ramp: R('#1a1210', '#281c16', '#38281e', '#4a3426', '#5c4230') },
  },
  cream: {
    0: { ramp: R('#6e5c4c', '#a89078', '#ccb696', '#e0cfb2', '#eee2cc') },
    1: { ramp: R('#5e4c3e', '#94806a', '#b8a286', '#cebaa0', '#e0d0b8'), pat: (p) => ((Math.floor(p[0] * 1.1 + p[2] * 0.6) & 1) === 0 ? 0 : -1) },
    2: { ramp: R('#3a3230', '#585048', '#766a60', '#8e8276', '#a49888') },
  },
};
const BIRD_COMMON: Record<number, Mat> = {
  5: { ramp: R('#6a1414', '#a01e1c', '#c83028', '#de4a38', '#ee6a50') },
  6: { ramp: R('#7a4a10', '#b0741c', '#d8962a', '#ecb440', '#f6cc5c') },
};
function chicken(p: Pose): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const sit = act === 'rest' || act === 'sleep';
  const peck = act === 'peck' || act === 'eat' ? (f % 2 ? 1 : 0.55) : 0;
  const bob = act === 'walk' ? 0.35 * Math.abs(S(ph * TAU)) : 0;
  const z0 = sit ? -2.4 : bob;
  const lean = peck * 0.5;
  out.push({ k: 'e', a: [0, 0, 5.0 + z0], r: [3.55, 2.62, 2.6], m: 0, rot: -0.25 + lean });
  out.push({ k: 'e', a: [1.6 + peck * 0.4, 0, 4.7 + z0 - peck * 0.6], r: [2.2, 2.2, 2.3], m: 0, s: 1.2 });
  // Stagger the dark central rectrix and the shorter bronze coverts.
  for (const side of [-1, 1]) {
    for (const [spread, length, height, mat] of [[0.3, 4.3, 9.2, 2], [1.17, 5, 8.0, 1], [1.7, 4.9, 6.6, 2]]) {
      out.push({ k: 'c', a: [-2.05, side * spread * 0.6, 5.3 + z0],
        b: [-length - peck * 0.3, side * spread, height + z0 - lean], r: 1.06, r1: 0.68, m: mat, s: 0.16 });
    }
  }
  const flap = act === 'flap' ? [0.2, 1, 0.6, 0][f % 4] : 0;
  for (const side of [-1, 1]) {
    const shoulder: V3 = [0.68, 2.22 * side, 5.65 + z0];
    // Primaries hinge at the shoulder so an open wing stays attached.
    for (let q = 0; q < 3; q++) {
      const end: V3 = [-3.1 + q * 0.84, side * (2.08 + flap * (2.6 + q * 0.48)), 5.5 + z0 - q * 0.64 + flap * (2.3 + q)];
      out.push({ k: 'c', a: shoulder, b: end, r: 0.87, r1: 0.53, m: q === 0 ? 2 : 1, s: 0.11 });
    }
    out.push({ k: 'e', a: [0.06, side * (2.3 + flap * 0.97), 5.61 + z0 + flap * 1.45],
      r: [2.03, 0.88, 1.37], m: 0, rot: 0.31, s: 0.23 });
  }
  // neck and head
  const hx = 2.9 + peck * 1.7,
    hz = (sit && act === 'sleep' ? 6.6 : 8.4) + z0 - peck * 5.2;
  out.push({ k: 'c', a: [1.8, 0, 6.2 + z0], b: [hx - 0.2, 0, hz - 0.4], r: 1.6, r1: 1.2, m: 0, s: 1 });
  out.push({ k: 'e', a: [hx, 0, hz], r: [1.59, 1.48, 1.47], m: 0, s: 0.6 });
  for (const [dx, dz, r] of [
    [-0.4, 1.3, 0.55],
    [0.2, 1.55, 0.62],
    [0.8, 1.3, 0.5],
  ])
    out.push({ k: 'e', a: [hx + dx, 0, hz + dz], r: [r, 0.53, r], m: 5, s: 0.15 });
  out.push({ k: 'e', a: [hx + 0.9, 0, hz - 1.0], r: [0.42, 0.35, 0.6], m: 5, s: 0.1 });
  out.push({ k: 'c', a: [hx + 1.1, 0, hz], b: [hx + 2.0, 0, hz - 0.4 - peck * 0.3], r: 0.5, r1: 0.16, m: 6 });
  for (const s of [-1, 1]) dec.push({ p: [hx + 0.5, s * 1.05, hz + 0.3], c: act === 'sleep' ? 0x5a3a22 : 0x120c08, n: [0.3, s, 0.1] });
  if (!sit) {
    const walk = act === 'walk';
    for (const s of [-1, 1]) {
      const [gx, gz] = walk ? gait(ph + (s > 0 ? 0 : 0.5), 2.2, 1.0, 0.6) : [0, 0];
      const hip: V3 = [0.4, s * 0.9, 3.0 + z0];
      const ft: V3 = [0.4 + gx, s * 0.9, gz];
      out.push({ k: 'c', a: hip, b: [ft[0], ft[1], ft[2] + 0.3], r: 0.42, r1: 0.32, m: 6, s: 0.3 });
      out.push({ k: 'c', a: [ft[0], ft[1], ft[2] + 0.3], b: [ft[0] + 1.62, ft[1], ft[2] + 0.22], r: 0.4, r1: 0.32, m: 6 });
    }
  }
  return { prims: out, decals: dec, shadow: [0.3, 0, 4.2, 2.6] };
}

const DUCK_COATS: Record<string, Record<number, Mat>> = {
  drake: {
    0: { ramp: R('#4e4a4c', '#7e787a', '#a29c9a', '#bcb6b0', '#d0ccc4') },
    1: { ramp: R('#3a2016', '#5e3220', '#80462c', '#9a5c38', '#b07448') },
    2: { ramp: R('#08261a', '#10402a', '#1a5c36', '#2a7a44', '#3e9656'), pat: (p) => (p[2] < 6.5 && p[2] > 5.9 ? 7 : -1) },
    3: { ramp: R('#3a3026', '#5a4a3a', '#76624c', '#8e7a60', '#a49076'), pat: (p) => (p[2] > 5.2 && p[2] < 5.9 && p[0] < 0 && p[0] > -2.2 && Math.abs(p[1]) > 1.7 ? 8 : -1) },
    4: { ramp: R('#14120e', '#221e18', '#322c24', '#443c30', '#56503e') },
    6: { ramp: R('#6a5a10', '#a08c1c', '#c8b02c', '#dcc840', '#ead860') },
  },
  hen: {
    0: { ramp: R('#4a3420', '#765434', '#98724a', '#b48e60', '#caa678'), pat: (p) => (noise3(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6) > 0.62 ? 3 : -1) },
    1: { ramp: R('#4a3420', '#765434', '#98724a', '#b48e60', '#caa678'), pat: (p) => (noise3(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6) > 0.62 ? 3 : -1) },
    2: { ramp: R('#4a3420', '#6e5034', '#8e6c4a', '#aa8660', '#c0a078'), pat: (p) => (p[2] > 8.4 && p[2] < 8.9 ? 3 : -1) },
    3: { ramp: R('#2e1e12', '#4a321e', '#664628', '#7e5a34', '#946e44'), pat: (p) => (p[2] > 5.2 && p[2] < 5.9 && p[0] < 0 && p[0] > -2.2 && Math.abs(p[1]) > 1.7 ? 8 : -1) },
    4: { ramp: R('#2e1e12', '#4a321e', '#664628', '#7e5a34', '#946e44') },
    6: { ramp: R('#5a3010', '#8e4e1a', '#b46a26', '#cc8636', '#de9e4a') },
  },
};
const DUCK_COMMON: Record<number, Mat> = {
  5: { ramp: R('#7a3a0c', '#b65a14', '#de7a22', '#f09634', '#f8b04e') },
  7: { ramp: R('#8a8a86', '#c8c8c2', '#e6e6e0', '#f2f2ec', '#fafaf6') },
  8: { ramp: R('#101848', '#1a2a70', '#2a4498', '#3e60b8', '#5a80d0') },
};
function duck(p: Pose): Model {
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const swim = act === 'swim';
  const sit = act === 'rest' || act === 'sleep';
  const bob = act === 'walk' ? 0.3 * Math.abs(S(ph * TAU)) : swim ? (f % 2 ? 0.25 : 0) : 0;
  // in the water the body sits low: the hull below the line is cut away
  const z0 = swim ? -2.0 + bob : sit ? -1.8 : bob;
  const waddle = act === 'walk' ? 0.12 * S(ph * TAU) : 0;
  const dab = act === 'eat' ? 1 : 0;
  out.push({ k: 'e', a: [0, 0, 4.4 + z0], r: [4.2, 2.6, 2.2], m: 3, rot: -0.1, yaw: waddle });
  out.push({ k: 'e', a: [2.2, 0, 4.4 + z0], r: [2.2, 2.3, 2.2], m: 1, s: 1.4 });
  out.push({ k: 'e', a: [-3.9, 0, 5.1 + z0], r: [2.02, 1.54, 0.98], m: 4, rot: -0.5, s: 0.8 });
  out.push({ k: 'e', a: [-1.8, 0, 3.8 + z0], r: [2.2, 2.4, 1.6], m: 0, s: 1.2 });
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) out.push({k:'c',a:[0.4,side*2.17,5.55+z0],b:[-4.4+i*0.84,side*2.26,5.84+z0-i*0.87],r:0.69,r1:0.44,m:i===1?4:0,s:0.14});
  }
  for (const s of [-1, 1]) out.push({ k: 'e', a: [-0.8, s * 1.95, 5.2 + z0], r: [3.0, 0.6, 1.25], m: 3, rot: -0.15, s: 0.4 });
  const hx = 3.5 + dab * 1.6,
    hz = (act === 'sleep' ? 6.0 : 8.3) + z0 - dab * 5.0;
  out.push({ k: 'c', a: [2.8, 0, 5.8 + z0], b: [hx - 0.2, 0, hz - 0.5], r: 1.3, r1: 1.05, m: 2, s: 0.8 });
  out.push({ k: 'e', a: [hx, 0, hz], r: [1.84, 1.55, 1.53], m: 2, s: 0.6 });
  out.push({ k: 'e', a: [hx + 1.6, 0, hz - 0.4 - dab * 0.4], r: [1.61, 1.05, 0.49], m: 6, rot: 0.25 + dab * 0.8, s: 0.2 });
  for (const s of [-1, 1]) dec.push({ p: [hx + 0.55, s * 1.1, hz + 0.35], c: act === 'sleep' ? 0x2a3a2a : 0x080808, n: [0.3, s, 0.1] });
  if (!swim && !sit) {
    const walk = act === 'walk';
    for (const s of [-1, 1]) {
      const [gx, gz] = walk ? gait(ph + (s > 0 ? 0 : 0.5), 1.8, 0.8, 0.6) : [0, 0];
      out.push({ k: 'c', a: [0.5, s * 1.0, 2.6 + z0], b: [0.5 + gx, s * 1.0, gz + 0.3], r: 0.4, r1: 0.32, m: 5, s: 0.2 });
      out.push({ k: 'e', a: [1.2 + gx, s * 1.0, gz + 0.22], r: [1.22, 0.87, 0.34], m: 5 });
    }
  }
  return { prims: out, decals: dec, shadow: swim ? undefined : [0.3, 0, 4.6, 2.6], clipZ: swim ? 0 : undefined };
}

// ================================================================== registry
type Def = {
  w: number;
  h: number;
  ox: number;
  oy: number;
  acts: Partial<Record<FarmAct, number>>;
  variants: Record<string, Record<number, Mat>>;
  build: (p: Pose, variant: string) => Model;
};
const withCommon = (v: Record<string, Record<number, Mat>>, c: Record<number, Mat>) =>
  Object.fromEntries(Object.entries(v).map(([k, m]) => [k, { ...c, ...m }]));

export const FARM: Record<FarmKind, Def> = {
  horse: { w: 46, h: 50, ox: 23, oy: 37, acts: { idle: 4, walk: 6, run: 6, eat: 4, drink: 4, rest: 2, sleep: 2 }, variants: HORSE_COATS, build: (p) => horse(p) },
  cow: { w: 42, h: 40, ox: 21, oy: 29, acts: { idle: 4, walk: 6, eat: 4, chew: 4, drink: 4, rest: 2, sleep: 2 }, variants: withCommon(COW_COATS, COW_COMMON), build: (p) => cow(p) },
  sheep: { w: 32, h: 36, ox: 16, oy: 25, acts: { idle: 4, walk: 6, eat: 4, rest: 2, sleep: 2 }, variants: { cream: SHEEP_MATS }, build: (p) => sheep(p) },
  goat: { w: 32, h: 38, ox: 16, oy: 27, acts: { idle: 4, walk: 6, eat: 4, rest: 2, sleep: 2 }, variants: { tan: GOAT_MATS }, build: (p) => goat(p) },
  pig: { w: 36, h: 34, ox: 18, oy: 23, acts: { idle: 4, walk: 6, eat: 4, root: 4, wallow: 4, rest: 2, sleep: 2 }, variants: { pink: PIG_MATS, muddy: { ...PIG_MATS, 0: { ...PIG_MATS[0], pat: (p) => (p[0] > 12.4 ? 1 : PIG_MUD(p)) } } }, build: (p) => pig(p) },
  chicken: { w: 22, h: 28, ox: 11, oy: 19, acts: { idle: 4, walk: 6, peck: 4, flap: 4, rest: 2, sleep: 2 }, variants: withCommon(HEN_COATS, BIRD_COMMON), build: (p) => chicken(p) },
  duck: { w: 24, h: 26, ox: 12, oy: 17, acts: { idle: 4, walk: 6, eat: 4, swim: 4, rest: 2, sleep: 2 }, variants: withCommon(DUCK_COATS, DUCK_COMMON), build: (p) => duck(p) },
};

export function farmFrame(kind: FarmKind, variant: string, act: FarmAct, face: Facing, f: number): Frame {
  const d = FARM[kind];
  const n = d.acts[act] ?? 1;
  const pose: Pose = { act, f: f % n, n, ph: (f % n) / n };
  const model = d.build(pose, variant);
  return renderModel(model, d.variants[variant], face, { w: d.w, h: d.h, ox: d.ox, oy: d.oy, ky: face === "down" || face === "up" ? (kind === "horse" ? 0.46 : 0.53) : KY });
}
