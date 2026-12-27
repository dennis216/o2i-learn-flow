// Round I pets on the creature kit: golden retriever, shiba, corgi, border
// collie, orange tabby, tuxedo cat, rabbit. Each breed is its own skeleton,
// not a recolour: the golden long and feathered with drop ears and a plume,
// the shiba compact with prick ears and a tail curled over its back, the
// corgi long in the body on short legs with big upright ears, the collie
// rangy with semi-pricked ears, a low brush and its black-and-white map,
// the cats slender with a long tail and pointed ears, the rabbit a round
// haunch with long ears that hops. Eyes are one dark pixel (no oversized
// cartoon eyes); the references (动物/第1批 猫 狗) were studied for proportion.
//
// Poses come from moving the chest and rump points: standing, sitting
// (rump down, forelegs straight), lying (forelegs out), sleeping (curled,
// head on paws), the play-bow stretch, a gallop with the spine flexing.
// The walk and run cycles say how far the body travels per cycle, so the
// game can advance frames by distance and the feet do not slide.

import { gait, leg, lerp, noise3, R, renderModel, type Decal, type Facing, type Frame, type Mat, type Model, type Prim, type V3 } from './creatureKit';
import { KY } from './creatures';

export type PetBreed = 'golden' | 'shiba' | 'corgi' | 'collie' | 'orangecat' | 'tuxedo' | 'rabbit';
export type PetPose = 'idle' | 'walk' | 'run' | 'sit' | 'lie' | 'sleep' | 'stretch' | 'look' | 'wag' | 'happy' | 'eat' | 'wait';
export const PET_POSE_FRAMES: Record<PetPose, number> = { idle: 4, walk: 6, run: 6, sit: 4, lie: 2, sleep: 2, stretch: 4, look: 2, wag: 4, happy: 4, eat: 4, wait: 2 };

const S = Math.sin,
  TAU = Math.PI * 2;

type Ear = 'drop' | 'prick' | 'semi' | 'big' | 'cat' | 'bunny';
type Tail = 'plume' | 'curl' | 'stub' | 'brush' | 'cat' | 'puff';
type Spec = {
  L: number; // half chest-to-rump
  Z: number; // standing body height (centre)
  chest: V3;
  rump: V3;
  legF: [number, number];
  legH: [number, number];
  legR: [number, number, number];
  w: number; // leg spread
  neck: number;
  head: V3;
  muzzle: [number, number, number]; // length, r0, r1
  ear: Ear;
  earS: number;
  tail: Tail;
  fluff: number;
  cat?: boolean;
  bunny?: boolean;
  stride: number; // walk foot travel
  mats: Record<number, Mat>;
};

// coat regions shared by the patterned breeds
const belly = (p: V3, z: number) => p[2] < z;
const SPECS: Record<PetBreed, Spec> = {
  golden: {
    L: 3.4, Z: 7.6, chest: [2.5, 2.5, 2.8], rump: [2.5, 2.5, 2.5], legF: [3.0, 3.1], legH: [3.3, 3.3], legR: [1.15, 0.8, 0.72], w: 1.45,
    neck: 2.6, head: [2.26, 2.12, 2.06], muzzle: [2.2, 1.25, 0.95], ear: 'drop', earS: 1, tail: 'plume', fluff: 0.35, stride: 3.6,
    mats: {
      0: { ramp: R('#6a3a12', '#a0601e', '#c8862e', '#deaa4a', '#ecc872') },
      1: { ramp: R('#7a4c1a', '#b0782c', '#d49c44', '#e8bc66', '#f4d690') },
      5: { ramp: R('#55280f', '#894318', '#b56520', '#dd8c39', '#f3bf66') },
    },
  },
  shiba: {
    L: 2.9, Z: 7.0, chest: [2.3, 2.3, 2.6], rump: [2.3, 2.3, 2.3], legF: [2.7, 2.8], legH: [3.0, 3.0], legR: [1.05, 0.75, 0.68], w: 1.35,
    neck: 2.2, head: [2.02, 2.08, 1.86], muzzle: [1.8, 1.15, 0.85], ear: 'prick', earS: 1, tail: 'curl', fluff: 0.15, stride: 3.2,
    mats: {
      0: { ramp: R('#6a2e10', '#a04a1a', '#c86a28', '#de8a3e', '#eeaa5e'), pat: (p) => (belly(p, 6.0) || (p[0] > 4.05 && p[2] < 10.95 && p[2] > 7.6 && Math.abs(p[1]) > 0.6) ? 1 : -1) },
      1: { ramp: R('#7a6a5a', '#b8a690', '#dccab0', '#ecdcc4', '#f6ecdc') },
      5: { ramp: R('#5a260e', '#8a3e18', '#ae5a24', '#c87436', '#dc904a') },
    },
  },
  corgi: {
    L: 4.16, Z: 5.08, chest: [2.5, 2.6, 2.5], rump: [2.5, 2.6, 2.4], legF: [1.64, 1.58], legH: [1.74, 1.63], legR: [1.05, 0.85, 0.8], w: 1.55,
    neck: 2.0, head: [2.0, 1.95, 1.85], muzzle: [1.9, 1.15, 0.85], ear: 'big', earS: 1.15, tail: 'stub', fluff: 0.25, stride: 2.4,
    mats: {
      0: { ramp: R('#6a3010', '#a0501c', '#c8722a', '#de9040', '#eeb060'), pat: (p) => (belly(p, 4.2) || (p[0] > 4.2 && p[2] < 8.2 && p[2] > 5.4) || (p[0] > 6.0 && Math.abs(p[1]) < 0.55 && p[2] > 8) ? 1 : -1) },
      1: { ramp: R('#7a7068', '#bab0a4', '#dcd4c8', '#eee8de', '#f8f4ee') },
      5: { ramp: R('#5a280e', '#8a4418', '#ae6024', '#c87a36', '#dc964a') },
    },
  },
  collie: {
    L: 3.5, Z: 7.8, chest: [2.4, 2.4, 2.8], rump: [2.4, 2.4, 2.4], legF: [3.1, 3.2], legH: [3.4, 3.4], legR: [1.1, 0.75, 0.68], w: 1.4,
    neck: 2.6, head: [1.9, 1.75, 1.8], muzzle: [2.3, 1.1, 0.8], ear: 'semi', earS: 1, tail: 'brush', fluff: 0.4, stride: 3.8,
    mats: {
      0: {
        ramp: R('#242230', '#343445', '#444655', '#565967', '#707482'),
        // white blaze, collar, chest, legs and tail tip
        pat: (p) => {
          if (p[0] > 5.4 && Math.abs(p[1]) < 0.6 && p[2] > 9) return 1;
          if (p[0] > 7.0) return 1;
          if (Math.abs(p[0]-3.85+0.32*(p[2]-8)) < 1.05+noise3(p[0],p[1],p[2])*0.52 && p[2]>5) return 1;
          if (p[2] < 3.2) return 1;
          if (p[0] < -8) return 1;
          return -1;
        },
      },
      1: { ramp: R('#7a7a84', '#b6b6c0', '#d8d8de', '#eaeaee', '#f8f8fa') },
      5: { ramp: R('#242230', '#343445', '#444655', '#565967', '#707482') },
    },
  },
  orangecat: {
    L: 2.94, Z: 5.61, chest: [1.8, 1.8, 2.0], rump: [2.0, 1.9, 2.0], legF: [2.3, 2.4], legH: [2.6, 2.6], legR: [0.8, 0.6, 0.55], w: 1.05,
    neck: 1.03, head: [1.8, 1.9, 1.75], muzzle: [0.57, 0.76, 0.72], ear: 'cat', earS: 1, tail: 'cat', fluff: 0, cat: true, stride: 2.6,
    mats: {
      0: { ramp: R('#6a2c0e', '#a24c18', '#cc6e28', '#e48e40', '#f2ae62'), pat: (p) => (belly(p, 3.6) ? 1 : (Math.floor(p[0] * 0.9 + noise3(p[0], p[1], 2) * 1.2) & 1) === 0 && p[2] > 4.6 ? 5 : -1) },
      1: { ramp: R('#7a6a5a', '#bca890', '#dcc8ac', '#eedcc4', '#f8ecdc') },
      5: { ramp: R('#5a220a', '#863814', '#a84e1e', '#c06428', '#d47a36') },
    },
  },
  tuxedo: {
    L: 2.94, Z: 5.61, chest: [1.8, 1.8, 2.0], rump: [2.0, 1.9, 2.0], legF: [2.3, 2.4], legH: [2.6, 2.6], legR: [0.8, 0.6, 0.55], w: 1.05,
    neck: 1.03, head: [1.8, 1.9, 1.75], muzzle: [0.57, 0.76, 0.72], ear: 'cat', earS: 1, tail: 'cat', fluff: 0, cat: true, stride: 2.6,
    mats: {
      0: {
        ramp: R('#282634', '#3e3948', '#514f5e', '#666473', '#82818c'),
        pat: (p) => (belly(p, 3.4) || p[2] < 1.3 || (p[0] > 2.24 && p[2] < 6.9 && Math.abs(p[1]) < 1.94) || (p[0] > 4.9 && p[2] < 7.9 && Math.abs(p[1]) < 1.6) ? 1 : -1),
      },
      1: { ramp: R('#7a7884', '#b8b6c0', '#dad8de', '#ecebee', '#f8f8fa') },
      5: { ramp: R('#282634', '#3e3948', '#514f5e', '#666473', '#82818c') },
    },
  },
  rabbit: {
    L: 1.6, Z: 3.6, chest: [1.9, 1.9, 2.0], rump: [2.6, 2.5, 2.5], legF: [1.4, 1.2], legH: [1.6, 1.6], legR: [0.7, 0.55, 0.5], w: 1.0,
    neck: 0.8, head: [1.7, 1.6, 1.6], muzzle: [0.9, 0.95, 0.85], ear: 'bunny', earS: 1, tail: 'puff', fluff: 0.2, bunny: true, stride: 3,
    mats: {
      0: { ramp: R('#5a4636', '#8a7058', '#ae9274', '#c8ae8e', '#dcc6a8'), pat: (p) => (belly(p, 1.8) ? 1 : -1) },
      1: { ramp: R('#7a706a', '#b8aea4', '#d8d0c6', '#eae4dc', '#f6f2ec') },
      5: { ramp: R('#4a3a2c', '#76604a', '#987c60', '#b49676', '#c8ac8c') },
    },
  },
};
const PET_COMMON: Record<number, Mat> = {
  2: { ramp: R('#100c0c', '#1c1616', '#2a2222', '#3a3030', '#4a3e3e') },
  3: { ramp: R('#7a4a52', '#b06e76', '#d0908e', '#e2aca4', '#eec4bc') },
  4: { ramp: R('#8a2e3a', '#bc4a52', '#dc6a6a', '#ec8a84', '#f4a8a0') },
};

type P = { act: PetPose; f: number; n: number; ph: number };

function build(b: PetBreed, p: P): Model {
  // Broaden the rib cage, pelvis, cheeks and stance in model space.
  // Bone length and paw travel stay independent of the viewing direction.
  const baseSpec = SPECS[b];
  const girth = baseSpec.bunny ? 1.17 : baseSpec.cat ? 1.32 : b === 'corgi' ? 1.22 : 1.27;
  const widen = ([x,y,z]: V3, factor: number): V3 => [x, y * factor, z];
  const s: Spec = { ...baseSpec, chest: widen(baseSpec.chest, girth), rump: widen(baseSpec.rump, girth),
    head: [baseSpec.head[0] * 1.13, baseSpec.head[1] * (baseSpec.bunny ? 1.26 : 1.44), baseSpec.head[2] * 1.13], w: baseSpec.w * girth };
  const out: Prim[] = [];
  const dec: Decal[] = [];
  const { act, f, ph } = p;
  const run = act === 'run',
    walk = act === 'walk';
  const sit = act === 'sit' || (s.bunny && (act === 'idle' || act === 'wait' || act === 'look' || act === 'eat' || act === 'wag' || act === 'happy'));
  const lie = act === 'lie',
    sleep = act === 'sleep',
    bow = act === 'stretch' && f < 3;
  // spine points: chest and rump centres
  let Cc: V3 = [s.L, 0, s.Z],
    Rc: V3 = [-s.L, 0, s.Z + (s.cat ? 0.3 : 0.1)];
  const breath = sleep || lie ? f * 0.32 : act === 'idle' || act === 'sit' || act === 'wait' ? (f % 2 ? 0.2 : 0) : 0;
  let bob = 0;
  if (walk) bob = 0.3 * S(ph * TAU * 2);
  if (run) {
    // the gallop: the spine bunches and stretches
    const k = S(ph * TAU);
    Cc = [s.L + k * 0.8, 0, s.Z + 0.6 * S(ph * TAU + 0.8)];
    Rc = [-s.L + k * 0.4, 0, s.Z + 0.6 * S(ph * TAU + 2.4)];
  }
  if (s.bunny && (walk || run)) {
    // a hop: arc through the air, haunches push
    const h = Math.max(0, S(ph * TAU));
    Cc = [s.L, 0, s.Z + h * (run ? 3 : 1.8)];
    Rc = [-s.L, 0, s.Z + h * (run ? 2.6 : 1.4) + 0.2];
  }
  if (sit) {
    Rc = [-s.L * 0.5, 0, s.rump[2] * 0.95];
    Cc = [s.L * 0.55, 0, s.Z + (s.bunny ? 0.6 : s.cat ? 1.6 : 1.4)];
  }
  if (lie || sleep) {
    Rc = [-s.L, 0, s.rump[2] * 0.82];
    Cc = [s.L, 0, s.chest[2] * 0.85];
  }
  if (bow) {
    Cc = [s.L + 0.8, 0, s.chest[2] * 0.9];
    Rc = [-s.L, 0, s.Z + 0.4];
  }
  Cc[2] += bob + breath;
  Rc[2] += bob;
  const curl = sleep ? 1 : 0;
  // trunk
  out.push({ k: 'e', a: Cc, r: s.chest, m: 0, s: 0, bump: s.fluff * 0.7 });
  out.push({ k: 'e', a: Rc, r: s.rump, m: 0, s: 2.0, bump: s.fluff * 0.4 });
  out.push({ k: 'c', a: Rc, b: Cc, r: baseSpec.rump[1] * 0.85, r1: baseSpec.chest[1] * 0.85, m: 0, s: 1.6 });
  // head placement
  const dx = Cc[0] - Rc[0],
    dz = Cc[2] - Rc[2];
  const nb: V3 = [Cc[0] + 0.8, 0, Cc[2] + s.chest[2] * 0.45];
  let hx = Cc[0] + s.neck * 0.7 + 0.9,
    hz = Cc[2] + s.neck * 0.95 + 0.6,
    hy = 0;
  if (s.bunny) {
    hx = Cc[0] + 1.6;
    hz = Cc[2] + 1.6;
  }
  if (act === 'eat') {
    hx += 0.8;
    hz = s.head[2] + 0.6 + (f % 2 ? 0.3 : 0);
  }
  if (act === 'look') hy = f ? -1.3 : 1.3;
  if (act === 'happy') {
    hz += [0.2, 1.1, 0.7, 0.3][f];
    hy = [0, 0.65, 0, -0.65][f];
  }
  if (lie) {
    hx = Cc[0] + 1.8;
    hz = Cc[2] + s.head[2] + 0.6;
  }
  if (sleep) {
    // curled: the head comes round onto the forepaws
    hx = Cc[0] + 1.6;
    hz = s.head[2] * 0.92 + breath;
    hy = 1.2;
  }
  if (bow) {
    hx = Cc[0] + 2.2;
    hz = Cc[2] + [2.1, 1.2, 1.6][f];
  }
  void dx;
  void dz;
  const H: V3 = [hx, hy, hz];
  out.push({ k: 'c', a: nb, b: [H[0] - 0.7, hy * 0.6, H[2] - 0.6], r: baseSpec.chest[1] * 0.8, r1: baseSpec.head[1] * 0.82, m: 0, s: 1.4, bump: s.fluff * 0.5 });
  out.push({ k: 'e', a: H, r: s.head, m: 0, s: 0.9 });
  // muzzle toward +x, nose tip
  const ml = s.muzzle[0],
    mdown = act === 'eat' ? 0.9 : 0.35;
  const mtip: V3 = [H[0] + s.head[0] * 0.55 + ml, hy, H[2] - mdown - (s.cat ? 0.3 : 0.25)];
  if (s.cat || s.bunny) {
    out.push({ k: 'e', a: [H[0] + s.head[0] * 0.7, hy, H[2] - 0.55], r: [s.muzzle[1], s.muzzle[1] * 1.05, s.muzzle[2]], m: 0, s: 0.5 });
    dec.push({ p: [H[0] + s.head[0] + 0.35, hy, H[2] - 0.35], c: s.bunny ? 0xb06a6a : 0xc06a72, n: [1, 0, 0.3] });
  } else {
    out.push({ k: 'c', a: [H[0] + s.head[0] * 0.4, hy, H[2] - 0.35], b: mtip, r: s.muzzle[1], r1: s.muzzle[2], m: b === 'collie' ? 1 : 0, s: 0.7 });
    out.push({ k: 'e', a: [mtip[0] + 0.35, hy, mtip[2] + 0.25], r: [0.5, 0.6, 0.42], m: 2, s: 0.1 });
    if (act === 'happy' || run || act === 'wag') {
      // the tongue out
      out.push({ k: 'c', a: [mtip[0] - 0.4, hy, mtip[2] - 0.7], b: [mtip[0] - 0.1, hy, mtip[2] - 1.7], r: 0.45, r1: 0.35, m: 4, s: 0.1 });
    }
  }
  // eyes: one dark pixel each side, closed (a lid line) asleep or blinking
  const closed = sleep || (act === 'idle' && f === 2) || (act === 'sit' && f === 3) || act === 'happy';
  for (const sd of [-1, 1]) {
    const ex = H[0] + s.head[0] * 0.83,
      ey = hy + sd * s.head[1] * 0.72,
      ez = H[2] + 0.69;
    dec.push({ p: [ex, ey, ez], c: closed ? 0x583720 : b === 'tuxedo' ? 0xd3ae50 : 0x140c0a, n: [0.7, sd * 0.7, 0.2] });
  }
  // ears
  const tw = (act === 'idle' && f === 1) || (act === 'wait' && f === 1) ? 1 : 0;
  for (const sd of [-1, 1]) {
    const base: V3 = [H[0] - 0.3, hy + sd * s.head[1] * 0.6, H[2] + s.head[2] * 0.7];
    const e = s.earS;
    const twk = act === 'happy' ? [0.2, 0.84, 0.45, 0][f] : sd > 0 ? tw * 0.75 : 0;
    if (s.ear === 'drop') {
      // Fold from the crown over the cheek. The free tip swings in a trot.
      const lift = twk + (walk || run ? 0.45 * S(ph * TAU) : 0);
      const rim = hy + sd * (s.head[1] - 0.22);
      out.push({ k: 'c', a: base, b: [hx - 0.8, rim, hz + 0.45], r: 0.65, r1: 0.89, m: 5, s: 0.18 });
      out.push({ k: 'e', a: [hx - 0.96 - lift * 0.45, rim + sd * 0.14, hz - 0.5 + lift * 0.6],
        r: [1.44, 0.89, sleep ? 1.53 : 2.27], m: 5, rot: 0.22 + lift * 0.35, s: 0.12, bump: 0.12 });
    } else if (s.ear === 'prick' || s.ear === 'big' || s.ear === 'cat') {
      const hgt = (s.ear === 'big' ? 2.6 : s.ear === 'cat' ? 1.9 : 2.0) * e;
      const r0 = s.ear === 'big' ? 1.0 : s.ear === 'cat' ? 0.85 : 0.85;
      out.push({ k: 'c', a: base, b: [base[0] - 0.2 - twk, base[1] + sd * (s.ear === 'cat' ? 0.5 : 0.35), base[2] + hgt - twk], r: r0, r1: 0.18, m: s.ear === 'cat' ? 0 : 5, s: 0.25 });
    } else if (s.ear === 'semi') {
      out.push({ k: 'c', a: base, b: [base[0] + 0.1, base[1] + sd * 0.4, base[2] + 1.4], r: 0.8, r1: 0.5, m: 5, s: 0.25 });
      out.push({ k: 'c', a: [base[0] + 0.1, base[1] + sd * 0.4, base[2] + 1.4], b: [base[0] + 0.9, base[1] + sd * 0.6, base[2] + 1.0], r: 0.5, r1: 0.3, m: 1, s: 0.1 });
    } else if (s.ear === 'bunny') {
      const droop = sleep ? 1 : 0;
      out.push({ k: 'e', a: [H[0] - 0.78 + sd * 0.72 - droop * 1.2, hy + sd * 1.09, H[2] + 2.39 + sd * 0.32 - droop * 1.8], r: [0.94, 0.68, 2.61], m: 0, rot: -0.25 - droop * 1.0 - twk * 0.3, s: 0.3 });
    }
  }
  // legs
  const fw = s.w;
  const hoof = { m: 2, h: 0.35, r: s.legR[2] * 1.05 };
  if (!sit && !lie && !sleep && !bow) {
    const offs = run ? { LH: 0, RH: 0.1, LF: 0.45, RF: 0.55 } : { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 };
    const stride = run ? s.stride * 1.9 : s.stride,
      lift = run ? 1.8 : 1.0,
      duty = run ? 0.4 : 0.65;
    const happyLift = act === 'happy' && f % 2 ? 1.2 : 0;
    for (const [k, sx, sy, front] of [
      ['LF', 1, fw, true],
      ['RF', 1, -fw, true],
      ['LH', -1, fw, false],
      ['RH', -1, -fw, false],
    ] as [keyof typeof offs, number, number, boolean][]) {
      const top = front ? Cc : Rc;
      const [gx, gz] = walk || run ? gait(ph + offs[k], stride, lift, duty) : [0, 0];
      const hip: V3 = [top[0] + sx * 0.3, sy, top[2] - (front ? s.chest[2] * 0.35 : s.rump[2] * 0.3)];
      if (!front) out.push({ k: 'e', a: [top[0] - 0.2, sy * 0.95, top[2] - 0.5], r: [s.rump[0] * 0.7, 0.9, s.rump[2] * 0.75], m: 0, s: 1.2 });
      const lz = front ? happyLift : 0;
      const [l1, l2] = front ? s.legF : s.legH;
      if (s.bunny && !front) {
        // the long hind foot flat on the ground
        out.push({ k: 'e', a: [top[0] + 0.6 + gx * 0.5, sy, 0.5 + gz], r: [1.6, 0.55, 0.5], m: 0, s: 0.6 });
        continue;
      }
      leg(out, hip, [hip[0] + gx + (front ? 0.2 : -0.2), sy, gz + lz], l1, l2, s.legR, front ? 1 : -1, 0, hoof, 0.6);
    }
  } else if (sit) {
    for (const sd of [-1, 1]) {
      // forelegs straight down from the chest, haunches folded at the side
      if (!s.bunny) leg(out, [Cc[0] + 0.3, sd * fw, Cc[2] - s.chest[2] * 0.4], [Cc[0] + 0.6, sd * fw, 0], s.legF[0], s.legF[1] + 0.6, s.legR, 1, 0, hoof, 0.6);
      else out.push({ k: 'c', a: [Cc[0] + 0.4, sd * fw * 0.8, Cc[2] - 1], b: [Cc[0] + 0.9, sd * fw * 0.8, 0.4], r: 0.6, r1: 0.5, m: 0, s: 0.4 });
      out.push({ k: 'e', a: [Rc[0] + 0.4, sd * (s.rump[1] * 0.8), Rc[2] - 0.2], r: [s.rump[0] * 0.95, 0.95, s.rump[2] * 0.85], m: 0, s: 1.0 });
      out.push({ k: 'e', a: [Rc[0] + s.rump[0] * 0.9, sd * (s.rump[1] * 0.85), 0.4], r: [1.2, 0.6, 0.45], m: s.bunny ? 0 : 2, s: 0.4 });
    }
  } else {
    // lying / sleeping / play-bow: forelegs out in front on the ground
    for (const sd of [-1, 1]) {
      const fx = bow ? Cc[0] + 3.6 : Cc[0] + (sleep ? 2.0 : 3.0);
      out.push({ k: 'c', a: [Cc[0] + 0.4, sd * fw, Cc[2] - 0.8], b: [fx, sd * fw * (sleep ? 0.6 : 1), 0.5], r: s.legR[0] * 0.9, r1: s.legR[2], m: 0, s: 0.5 });
      out.push({ k: 'e', a: [fx + 0.2, sd * fw * (sleep ? 0.6 : 1), 0.4], r: [0.8, 0.6, 0.4], m: 0, s: 0.3 });
      if (bow) leg(out, [Rc[0] - 0.3, sd * fw, Rc[2] - 1.0], [Rc[0] - 0.4, sd * fw, 0], s.legH[0], s.legH[1], s.legR, -1, 0, hoof, 0.6);
      else out.push({ k: 'e', a: [Rc[0] + 0.6, sd * (s.rump[1] * 0.85), Rc[2] - 0.4], r: [s.rump[0], 0.95, s.rump[2] * 0.75], m: 0, s: 1.0 });
    }
  }
  if (b === 'golden') for (const side of [-1,1]) {
    out.push({k:'c',a:[Cc[0]+1,side*1.8,Cc[2]+1],b:[Cc[0]+1.48,side*2.24,Cc[2]-2.4],r:1.26,r1:0.52,m:0,s:0.45,bump:0.23});
  }
  // tail
  const wag = act === 'wag' || act === 'happy' ? [1.4, 0.4, -1.4, -0.4][f % 4] : act === 'idle' ? [0.4, 0, -0.4, 0][f % 4] : walk ? 0.3 * S(ph * TAU) : 0;
  const tb: V3 = [Rc[0] - s.rump[0] * 0.8, 0, Rc[2] + s.rump[2] * 0.4];
  if (s.tail === 'plume' || s.tail === 'brush') {
    const up = run ? 1 : act === 'wag' || act === 'happy' ? 1.6 : sit || lie || sleep ? -2.4 : 0;
    const tm: V3 = [tb[0] - 2.2, wag * 0.6, tb[2] - 0.6 + up * 0.6];
    const te: V3 = sleep ? [Rc[0] + 1.5, 2.6, 0.8] : [tb[0] - 3.8, wag, Math.max(0.8, tb[2] - (s.tail === 'brush' ? 3.2 : 2.0) + up)];
    out.push({ k: 'c', a: tb, b: tm, r: 0.7, r1: 0.9, m: 0, s: 0.4, bump: s.fluff });
    out.push({ k: 'c', a: tm, b: te, r: 0.9, r1: 0.55, m: 0, s: 0.3, bump: s.fluff });
  } else if (s.tail === 'curl') {
    // over the back in a ring, cream underneath
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU * 0.85 - 0.6;
      out.push({ k: 'e', a: [tb[0] + 0.23 + Math.cos(a) * 1.72, wag * 0.46 + 1.07 + Math.cos(a)*0.92, tb[2] + 1.96 + Math.sin(a) * 1.67], r: [0.75, 0.75, 0.75], m: i > 3 ? 1 : 0, s: 0.3 });
    }
  } else if (s.tail === 'stub') {
    out.push({ k: 'e', a: [tb[0] + 0.3, wag * 0.2, tb[2] + 0.3], r: [0.9, 0.8, 0.8], m: 0, s: 0.4, bump: 0.2 });
  } else if (s.tail === 'cat') {
    // a long tail with an S: up and hooked when walking, wrapped when lying
    const lifted = walk || act === 'idle' || act === 'wait' || act === 'look' || act === 'happy';
    const pts: V3[] = sit || lie || sleep
      ? [tb, [tb[0] - 1.4, 1.0, 0.8], [tb[0] + 0.6, 2.4, 0.6], [Cc[0] - 0.4, 2.6, 0.6]]
      : lifted
        ? [tb, [tb[0] - 1.6, wag * 0.4, tb[2] + 1.6], [tb[0] - 2.35 + wag*0.6, wag * 0.84, tb[2] + 5.3], [tb[0] - 0.59 + wag * 0.9, wag, tb[2] + 6.68]]
        : [tb, [tb[0] - 2.2, 0, tb[2] - 0.3], [tb[0] - 4.2, 0, tb[2] + 0.3], [tb[0] - 5.6, 0, tb[2] + 1.0]];
    for (let i = 0; i < pts.length - 1; i++) out.push({ k: 'c', a: pts[i], b: pts[i + 1], r: lerp(0.62, 0.5, i / 3), r1: lerp(0.62, 0.48, (i + 1) / 3), m: i === pts.length - 2 && b === 'orangecat' ? 5 : 0, s: 0.3 });
  } else if (s.tail === 'puff') {
    out.push({ k: 'e', a: [tb[0] - 0.2, 0, tb[2] + 0.2], r: [0.9, 0.9, 0.9], m: 1, s: 0.3, bump: 0.2 });
  }
  void curl;
  return { prims: out, decals: dec, shadow: [0, 0, s.L + s.rump[0] + 0.5, s.chest[1] + 0.6] };
}

export const PET_CELL: Record<PetBreed, { w: number; h: number; ox: number; oy: number }> = {
  golden: { w: 32, h: 34, ox: 16, oy: 23 },
  shiba: { w: 30, h: 32, ox: 15, oy: 22 },
  corgi: { w: 32, h: 30, ox: 16, oy: 20 },
  collie: { w: 32, h: 34, ox: 16, oy: 23 },
  orangecat: { w: 28, h: 32, ox: 14, oy: 21 },
  tuxedo: { w: 28, h: 32, ox: 14, oy: 21 },
  rabbit: { w: 24, h: 30, ox: 12, oy: 20 },
};
/** How far the body travels per walk / run cycle (for distance-driven frames). */
export function petCycle(b: PetBreed, act: 'walk' | 'run') {
  const s = SPECS[b];
  return act === 'run' ? (s.stride * 1.9) / 0.4 : s.stride / 0.65;
}

export function petFrame(b: PetBreed, act: PetPose, face: Facing, f: number): Frame {
  const n = PET_POSE_FRAMES[act];
  const model = build(b, { act, f: f % n, n, ph: (f % n) / n });
  const c = PET_CELL[b];
  const mats = { ...PET_COMMON, ...SPECS[b].mats };
  // Markings belong to the coat. Lowering the spine must not turn the
  // entire back into the white belly patch.
  const pattern = mats[0].pat;
  if (pattern && (act === 'lie' || act === 'sleep' || (act === 'stretch' && f % n < 3))) {
    const spec = SPECS[b];
    mats[0] = { ...mats[0], pat: ([x, y, z]) => {
      const drop = (spec.Z - spec.chest[2] * 0.85) * (act === 'stretch' ? Math.max(0, Math.min(1, 0.5 + x / (2 * spec.L))) : 1);
      return pattern([x, y, z + drop]);
    } };
  }
  return renderModel(model, mats, face, { ...c, ky: face === "down" || face === "up" ? 0.49 : KY });
}
