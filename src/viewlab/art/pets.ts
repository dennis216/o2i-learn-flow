// Pets (round G): seven companions drawn from parts, each breed with its own
// proportions, ears, tail, coat, face and markings, in four directions and
// the actions a follower needs (stand, walk, run, sit, lie, sleep, stretch,
// look round, wag, a happy reaction to petting, eat, wait).
//
// Scale: the protagonist is about 25 px tall. A golden retriever stands
// about 14 px to the top of its head, a corgi 10, a cat 10, a rabbit 9
// (ears included). Light from the upper left as everywhere in the island;
// edges facing away from the light take the coat's darkest step instead of
// a black outline, so the animals sit in the same soft style as the 6.3
// farmhouse. Dogs gallop (front and hind pairs reach and gather), cats run
// low and long with the tail out behind, the rabbit hops.
//
// Reference study (宠物 folder of the reference library: dogs and cats in
// photographs, side and front): the golden's broad head, drop ears and
// feathered tail and belly; the shiba's pricked ears, curled tail and cream
// cheeks (urajiro); the corgi's short legs, long body, big ears, white
// socks and blaze; the border collie's black coat with a white blaze,
// collar and tail tip, half-folded ears; the orange tabby's bands; the
// tuxedo cat's white bib, muzzle and paws. Studied for parts and
// proportion, not traced.

export type PetKind = 'golden' | 'shiba' | 'corgi' | 'collie' | 'orangecat' | 'tuxedo' | 'rabbit';
export const PETS: PetKind[] = ['golden', 'shiba', 'corgi', 'collie', 'orangecat', 'tuxedo', 'rabbit'];
export const PET_LABEL: Record<PetKind, string> = {
  golden: '金毛',
  shiba: '柴犬',
  corgi: '柯基',
  collie: '边牧',
  orangecat: '橘猫',
  tuxedo: '奶牛猫',
  rabbit: '兔子',
};
export type PetDir = 'down' | 'up' | 'left' | 'right';
export type PetAct = 'idle' | 'walk' | 'run' | 'sit' | 'lie' | 'sleep' | 'stretch' | 'look' | 'wag' | 'happy' | 'eat' | 'wait';
export const PET_ACTS: PetAct[] = ['idle', 'walk', 'run', 'sit', 'lie', 'sleep', 'stretch', 'look', 'wag', 'happy', 'eat', 'wait'];
export const PET_FRAMES: Record<PetAct, number> = { idle: 2, walk: 4, run: 4, sit: 2, lie: 2, sleep: 2, stretch: 2, look: 2, wag: 4, happy: 2, eat: 2, wait: 2 };
export const PET_ACT_LABEL: Record<PetAct, string> = {
  idle: '站立', walk: '走', run: '跑', sit: '坐', lie: '趴', sleep: '睡', stretch: '伸懒腰',
  look: '转头', wag: '摇尾巴', happy: '被抚摸', eat: '吃喝', wait: '等待',
};

export type PetArt = { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray };

const W = 36,
  H = 32,
  OX = 18,
  OY = 30;

type Part = 'body' | 'chest' | 'rump' | 'head' | 'snout' | 'leg' | 'tail' | 'ear' | 'neck' | 'paw';
type View = 'side' | 'front' | 'back';
type Breed = {
  cls: 'dog' | 'cat' | 'rabbit';
  R: number[]; // coat: edge, dark, mid, light, sheen
  A: number[]; // markings (white / cream)
  bl: number; // half body length
  bh: number; // half body height
  leg: number;
  legW: number;
  head: number;
  snout: number; // muzzle length (side)
  snoutW: number; // muzzle half width (front)
  ear: 'flop' | 'prick' | 'semi' | 'cat' | 'rabbit';
  earH: number;
  tail: 'plume' | 'curl' | 'stub' | 'feather' | 'cat' | 'puff';
  long: boolean; // feathered coat
  eye: number;
  nose: number;
  inner: number; // inside the ear
  stripes?: boolean;
  mark: (p: Part, u: number, v: number, view: View) => boolean;
};

const CREAM = [0x9a8a74, 0xd8cab0, 0xf0e6d0, 0xfbf5e8, 0xffffff];
const WHITE = [0x8a8a94, 0xc8c8d0, 0xe8e8ec, 0xf8f8fa, 0xffffff];
const BLACK = [0x0e0e14, 0x1c1c26, 0x2c2c3a, 0x464658, 0x62627a];

const BREEDS: Record<PetKind, Breed> = {
  golden: {
    cls: 'dog',
    R: [0x7a4818, 0xb87a34, 0xdca456, 0xf0c87e, 0xfae2aa],
    A: [0x9a6a30, 0xe0b46c, 0xf2d396, 0xfae6b8, 0xfff4d8],
    bl: 6.5, bh: 3.2, leg: 5, legW: 2, head: 3.4, snout: 1.9, snoutW: 1.9,
    ear: 'flop', earH: 2.6, tail: 'plume', long: true,
    eye: 0x2a1610, nose: 0x3a2018, inner: 0xb87a34,
    // a paler chest and feathering
    mark: (p, u, v, view) => (p === 'chest' && (view === 'front' || u > 0.1) && v > -0.3) || (p === 'tail' && v > 0.45),
  },
  shiba: {
    cls: 'dog',
    R: [0x6e2e12, 0xb4561e, 0xd8783a, 0xeea062, 0xf8c288],
    A: CREAM,
    bl: 5.6, bh: 2.9, leg: 4.6, legW: 2, head: 3.0, snout: 1.9, snoutW: 1.6,
    ear: 'prick', earH: 2.6, tail: 'curl', long: false,
    eye: 0x1e1010, nose: 0x2a1814, inner: 0xf0e6d0,
    // urajiro: cream muzzle, cheeks, throat, chest, belly, inner legs, under the tail
    mark: (p, u, v, view) =>
      p === 'snout' ||
      (p === 'head' && (view === 'front' ? v > 0.15 && Math.abs(u) > 0.2 : v > 0.35 && u > -0.1)) ||
      (p === 'head' && view === 'front' && v < -0.2 && v > -0.55 && Math.abs(Math.abs(u) - 0.42) < 0.13) ||
      (p === 'chest' && (view === 'front' || u > 0.1)) ||
      (p === 'neck' && u > 0) ||
      (p === 'body' && v > 0.55) ||
      (p === 'leg' && v > 0.55) ||
      (p === 'tail' && v > 0.4),
  },
  corgi: {
    cls: 'dog',
    R: [0x70380f, 0xbc6424, 0xe08a40, 0xf2ae66, 0xfbcd8e],
    A: WHITE,
    bl: 6.4, bh: 3.0, leg: 2.3, legW: 2, head: 3.0, snout: 1.8, snoutW: 1.6,
    ear: 'prick', earH: 3.6, tail: 'stub', long: false,
    eye: 0x1e1010, nose: 0x22161a, inner: 0xf4c8b0,
    mark: (p, u, v, view) =>
      p === 'snout' ||
      (p === 'head' && (view === 'front' ? Math.abs(u) < 0.16 + Math.max(0, v) * 0.6 : v > 0.4 && u > 0)) ||
      p === 'chest' ||
      (p === 'neck' && (view !== 'side' || u > -0.2)) ||
      (p === 'body' && v > 0.6) ||
      (p === 'leg' && v > 0.25) ||
      p === 'paw',
  },
  collie: {
    cls: 'dog',
    R: BLACK,
    A: WHITE,
    bl: 6.2, bh: 3.0, leg: 5, legW: 2, head: 3.0, snout: 2.0, snoutW: 1.5,
    ear: 'semi', earH: 2.4, tail: 'feather', long: true,
    eye: 0xc08848, nose: 0x0a0a0e, inner: 0x3a3040,
    // white blaze, muzzle, collar, chest, socks and tail tip
    mark: (p, u, v, view) =>
      (p === 'snout' && (view !== 'side' || v > -0.4)) ||
      (p === 'head' && view === 'front' && Math.abs(u) < 0.14 + Math.max(0, v) * 0.35) ||
      (p === 'head' && view === 'side' && v > 0.5 && u > 0.2) ||
      p === 'neck' ||
      (p === 'chest' && (view === 'front' || u > 0)) ||
      (p === 'leg' && v > 0.5) ||
      p === 'paw' ||
      (p === 'tail' && v > 0.8),
  },
  orangecat: {
    cls: 'cat',
    R: [0x7a3812, 0xc4672a, 0xe68c42, 0xf6b06a, 0xfcd090],
    A: CREAM,
    bl: 4.8, bh: 2.4, leg: 3.4, legW: 1.6, head: 2.8, snout: 0.6, snoutW: 1.2,
    ear: 'cat', earH: 2.2, tail: 'cat', long: false, stripes: true,
    eye: 0x6e8a20, nose: 0xe08a86, inner: 0xf0a8a0,
    mark: (p, u, v, view) =>
      (p === 'snout' && view === 'front') ||
      (p === 'chest' && (view === 'front' ? v > -0.1 : u > 0.2 && v > 0)) ||
      (p === 'paw'),
  },
  tuxedo: {
    cls: 'cat',
    R: BLACK,
    A: WHITE,
    bl: 4.7, bh: 2.3, leg: 3.5, legW: 1.6, head: 2.7, snout: 0.6, snoutW: 1.3,
    ear: 'cat', earH: 2.3, tail: 'cat', long: false,
    eye: 0xb8d048, nose: 0xe89aa0, inner: 0x6a4a54,
    // white bib, belly, muzzle and paws
    mark: (p, u, v, view) =>
      p === 'snout' ||
      (p === 'head' && view === 'front' && v > 0.3 && Math.abs(u) < 0.62) ||
      (p === 'head' && view === 'side' && v > 0.45 && u > 0.1) ||
      (p === 'chest' && (view === 'front' || u > 0)) ||
      (p === 'neck' && u > 0) ||
      (p === 'body' && v > 0.55) ||
      (p === 'leg' && v > 0.7) ||
      p === 'paw',
  },
  rabbit: {
    cls: 'rabbit',
    R: [0x5a4a40, 0x8e7c6a, 0xb4a28c, 0xd2c2ac, 0xe8dcc8],
    A: WHITE,
    bl: 3.6, bh: 2.9, leg: 1, legW: 1.6, head: 2.5, snout: 0.8, snoutW: 1.2,
    ear: 'rabbit', earH: 4.6, tail: 'puff', long: false,
    eye: 0x1a1012, nose: 0xd88890, inner: 0xe8b0b0,
    mark: (p, u, v, view) => p === 'tail' || (p === 'body' && v > 0.6) || (p === 'chest' && view === 'front' && v > 0.3),
  },
};

// ---------------------------------------------------------------------------
// The raster: a colour per pixel, and which ramp it came from (so edges
// facing away from the light take the right dark step).

const EMPTY = -1;
type Ras = { c: Int32Array; r: Int8Array; b: Breed };

function px(o: Ras, x: number, y: number, c: number, ramp: number) {
  const X = Math.floor(x) + OX,
    Y = Math.floor(y) + OY;
  if (X < 0 || Y < 0 || X >= W || Y >= H) return;
  o.c[Y * W + X] = c;
  o.r[Y * W + X] = ramp;
}
function shade(nx: number, ny: number, far: boolean) {
  const l = -(nx * 0.55 + ny * 0.8) - (far ? 0.55 : 0);
  return l > 0.72 ? 4 : l > 0.22 ? 3 : l > -0.42 ? 2 : 1;
}
/** A filled ellipse of one part, shaded by its own surface; long coats get
 * a ragged lower fringe. */
function ell(o: Ras, part: Part, view: View, cx: number, cy: number, rx: number, ry: number, opt: { far?: boolean; flip?: number; fringe?: boolean; ramp?: number[] } = {}) {
  const b = o.b;
  const fringe = opt.fringe ?? (b.long && (part === 'body' || part === 'chest' || part === 'tail' || part === 'rump'));
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++)
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const nx = (x + 0.5 - cx) / rx,
        ny = (y + 0.5 - cy) / ry;
      const e = nx * nx + ny * ny;
      const jag = fringe && ny > 0.45 && ((x * 3 + y) & 3) < 2 ? 0.55 : 0;
      if (e > 1 + jag) continue;
      const u = nx * (opt.flip ?? 1),
        v = ny;
      let i = shade(nx, ny, !!opt.far);
      const mk = !opt.ramp && b.mark(part, u, v, view);
      let R = opt.ramp ?? (mk ? b.A : b.R);
      if (b.stripes && !mk && (part === 'body' || part === 'rump' || part === 'head' || part === 'tail')) {
        const band = view === 'side' ? Math.sin(x * 1.25 + y * 0.35) : view === 'front' ? (part === 'head' ? (ny < -0.2 && (x & 1) === 0 ? 1 : -1) : Math.sin(y * 1.6)) : Math.sin(y * 1.4 + x * 0.2);
        if (band > 0.55) i = Math.max(1, i - 1);
      }
      if (e > 1) i = Math.min(i, 2); // fringe hairs sit in the shade
      px(o, x, y, R[i], R === b.A ? 1 : 0);
      void R;
      R = b.R;
    }
}
/** A leg from hip to paw: lit on the light side, a paler paw. */
function leg(o: Ras, view: View, x0: number, y0: number, x1: number, y1: number, w: number, far: boolean, flip = 1) {
  const b = o.b;
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let k = 0; k <= n; k++) {
    const t = k / n,
      x = x0 + (x1 - x0) * t,
      y = y0 + (y1 - y0) * t;
    for (let i = 0; i < w; i++) {
      const xx = x - w / 2 + i + 0.5;
      const mk = b.mark('leg', 0, t, view) || (t > 0.9 && b.mark('paw', 0, 1, view));
      const R = mk ? b.A : b.R;
      const li = far ? 1 : i === 0 ? 3 : i >= w - 1 ? 1 : 2;
      px(o, xx, y, R[b.long && !far && t < 0.5 && i === w - 1 ? 1 : li], mk ? 1 : 0);
      void flip;
    }
  }
}
function tri(o: Ras, view: View, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, inner: boolean, far = false) {
  const b = o.b;
  const x0 = Math.floor(Math.min(ax, bx, cx)),
    x1 = Math.ceil(Math.max(ax, bx, cx)),
    y0 = Math.floor(Math.min(ay, by, cy)),
    y1 = Math.ceil(Math.max(ay, by, cy));
  const s = (px_: number, py: number, qx: number, qy: number, rx: number, ry: number) => (px_ - rx) * (qy - ry) - (qx - rx) * (py - ry);
  const gx = (ax + bx + cx) / 3,
    gy = (ay + by + cy) / 3;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const X = x + 0.5,
        Y = y + 0.5;
      const d1 = s(X, Y, ax, ay, bx, by),
        d2 = s(X, Y, bx, by, cx, cy),
        d3 = s(X, Y, cx, cy, ax, ay);
      const neg = d1 < 0 || d2 < 0 || d3 < 0,
        pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (neg && pos) continue;
      const centre = Math.hypot(X - gx, Y - gy) < 0.9;
      if (inner && centre && !far) px(o, x, y, b.inner, 2);
      else px(o, x, y, b.R[far ? 1 : X < gx ? 3 : 2], 0);
    }
}

type Pose = {
  mode: 'stand' | 'sit' | 'lie' | 'curl' | 'bow';
  by: number; // body centre height
  stretch: number;
  tilt: number; // front higher (+)
  legs: { nf: [number, number]; nb: [number, number]; ff: [number, number]; fb: [number, number] }; // [paw dx, lift]
  headDy: number;
  headDx: number;
  look: boolean; // head turned to the camera
  down: boolean; // head lowered to the ground (eating)
  eyes: 'open' | 'closed' | 'happy';
  tail: number; // -1 down .. 0 natural .. 1 raised; wag adds sideways sway
  sway: number;
  earsBack: boolean;
  tongue: boolean;
  breathe: number;
};

function pose(b: Breed, act: PetAct, f: number): Pose {
  const p: Pose = {
    mode: 'stand', by: -(b.leg + b.bh), stretch: 0, tilt: 0,
    legs: { nf: [0, 0], nb: [0, 0], ff: [0, 0], fb: [0, 0] },
    headDy: 0, headDx: 0, look: false, down: false, eyes: 'open', tail: 0, sway: 0, earsBack: false, tongue: false, breathe: 0,
  };
  const cat = b.cls === 'cat',
    rab = b.cls === 'rabbit';
  if (cat) p.tail = 0.7;
  switch (act) {
    case 'idle':
      p.breathe = f ? 0.3 : 0;
      p.sway = f ? 0.25 : -0.1;
      break;
    case 'walk': {
      if (rab) {
        const hop = [0, 1.5, 1, 0][f];
        p.by -= hop;
        p.stretch = [-.3, 0.6, 0.3, -0.3][f];
        p.legs.nb = [[0, 0], [-1.5, hop], [-1, hop], [0, 0]][f] as [number, number];
        p.legs.nf = [[0, 0], [1.2, hop], [1, hop - 0.5], [0, 0]][f] as [number, number];
        break;
      }
      const a = (f * Math.PI) / 2,
        d = cat ? 1.3 : 1.6;
      p.legs.nf = [Math.sin(a) * d, Math.max(0, Math.cos(a)) * 0.9];
      p.legs.fb = [Math.sin(a) * d, Math.max(0, Math.cos(a)) * 0.9];
      p.legs.nb = [-Math.sin(a) * d, Math.max(0, -Math.cos(a)) * 0.9];
      p.legs.ff = [-Math.sin(a) * d, Math.max(0, -Math.cos(a)) * 0.9];
      p.by -= f % 2 ? 0.5 : 0;
      p.sway = [0.3, 0, -0.3, 0][f];
      if (cat) p.tail = 0.9;
      break;
    }
    case 'run': {
      if (rab) {
        const hop = [0, 3, 2, 0.5][f];
        p.by -= hop;
        p.stretch = [-0.6, 1.4, 0.8, -0.2][f];
        p.legs.nb = [[0.5, 0], [-3, hop], [-2, hop], [0, 0.5]][f] as [number, number];
        p.legs.nf = [[0, 0], [2.4, hop], [2, hop - 1], [0.5, 0]][f] as [number, number];
        p.earsBack = f === 1 || f === 2;
        break;
      }
      // a gallop: reach, gather (all off the ground), land in front, push
      const reach = cat ? 3.2 : 3;
      const L: [number, number][][] = [
        [[reach, 0.3], [-reach, 0.3], [reach - 1, 0.6], [-reach + 1, 0.6]],
        [[-1, 1.4], [1.6, 1.4], [-0.5, 1.6], [1.2, 1.6]],
        [[1.2, 0], [-1.4, 0.6], [2.2, 0], [-0.4, 0.8]],
        [[-2, 0], [2.2, 0], [-1.2, 0.4], [1.4, 0]],
      ];
      [p.legs.nf, p.legs.nb, p.legs.ff, p.legs.fb] = L[f];
      p.by -= [0.6, 1.6, 0.6, 0][f] + (cat ? -0.6 : 0);
      p.stretch = [1.2, -0.6, 0.3, -0.3][f] + (cat ? 0.6 : 0);
      p.tilt = [0.3, -0.3, -0.5, 0.4][f];
      p.tail = cat ? 0.05 : b.tail === 'curl' ? 0 : -0.2;
      p.earsBack = true;
      p.tongue = !cat;
      break;
    }
    case 'sit':
      p.mode = 'sit';
      p.breathe = f ? 0.3 : 0;
      p.sway = f ? 0.15 : 0;
      break;
    case 'wait':
      p.mode = 'sit';
      p.headDy = f ? -0.5 : 0;
      p.headDx = f ? 0.5 : 0;
      p.look = f === 1;
      break;
    case 'lie':
      p.mode = 'lie';
      p.breathe = f ? 0.3 : 0;
      break;
    case 'sleep':
      p.mode = 'curl';
      p.eyes = 'closed';
      p.breathe = f ? 0.45 : 0;
      p.earsBack = true;
      break;
    case 'stretch':
      p.mode = 'bow';
      p.tail = 1;
      p.sway = f ? 0.5 : -0.5;
      p.headDy = f ? 0.5 : 0;
      break;
    case 'look':
      p.look = true;
      p.headDy = f ? -0.4 : 0;
      break;
    case 'wag':
      p.sway = [-0.8, 0, 0.8, 0][f];
      p.tail = cat ? 0.9 : 0.4;
      p.tongue = !cat && !rab && f % 2 === 1;
      break;
    case 'happy':
      if (cat || rab) p.mode = 'sit';
      p.eyes = 'happy';
      p.earsBack = true;
      p.sway = f ? 0.9 : -0.9;
      p.tail = cat ? 1 : 0.5;
      p.tongue = !cat && !rab;
      p.headDy = f ? -0.5 : 0;
      break;
    case 'eat':
      p.down = true;
      p.headDy = f ? 0.5 : 0;
      break;
  }
  return p;
}

// ---------------------------------------------------------------------------
// Side view, facing right (s = 1) or left (s = -1). Light stays upper left.

function sideView(o: Ras, s: number, P: Pose) {
  const b = o.b;
  const v: View = 'side';
  const cat = b.cls === 'cat',
    rab = b.cls === 'rabbit';
  const bl = b.bl + P.stretch,
    bh = b.bh + P.breathe * 0.4;
  let rump: [number, number], chest: [number, number], headC: [number, number];
  const hd = b.head;
  if (P.mode === 'stand') {
    rump = [-s * bl * 0.55, P.by + P.tilt / 2];
    chest = [s * bl * 0.5, P.by - P.tilt / 2];
  } else if (P.mode === 'sit') {
    rump = [-s * bl * 0.3, -bh * 1.0];
    chest = [s * bl * 0.3, -bh * 1.1 - b.leg * 0.85];
  } else if (P.mode === 'lie') {
    rump = [-s * bl * 0.5, -bh * 1.0];
    chest = [s * bl * 0.45, -bh * 1.05];
  } else if (P.mode === 'curl') {
    rump = [-s * bl * 0.35, -bh * 0.95];
    chest = [s * bl * 0.3, -bh * 0.95];
  } else {
    // bow: hind end up, chest down between the front paws
    rump = [-s * bl * 0.55, P.by - 0.5];
    chest = [s * bl * 0.45, -bh - 0.4];
  }
  if (rab && P.mode === 'stand') {
    rump = [-s * bl * 0.45, P.by + 0.2];
    chest = [s * bl * 0.45, P.by - 0.6];
  }
  // where the head sits
  if (P.mode === 'curl') headC = [s * (bl * 0.55 + 0.5), -hd * 0.85];
  else if (P.down) headC = [s * (bl * 0.6 + hd * 0.9), -hd - 0.2 + P.headDy];
  else if (P.mode === 'bow') headC = [s * (bl * 0.55 + hd * 0.6), chest[1] - bh * 0.6 - hd * 0.4 + P.headDy];
  else if (cat) headC = [s * (bl * 0.6 + hd * 0.5), chest[1] - bh * 0.7 - hd * 0.45 + P.headDy];
  else if (rab) headC = [s * (bl * 0.6 + hd * 0.4), chest[1] - bh * 0.7 - hd * 0.45 + P.headDy];
  else headC = [s * (bl * 0.55 + hd * 0.42 + P.headDx), chest[1] - bh * 0.75 - hd * 0.5 + P.headDy];

  // ---- tail behind the body
  const tailBase: [number, number] = [rump[0] - s * bh * 0.75, rump[1] - bh * 0.35];
  const drawTail = (front: boolean) => {
    const t = b.tail;
    if (t === 'curl') {
      if (!front) return;
      // a curl lying on the back, its cream underside outwards
      const cx = rump[0] + s * 0.4,
        cy = rump[1] - bh - 1.2 - (P.mode === 'curl' ? -1.5 : 0);
      ell(o, 'tail', v, cx, cy, 2.2, 1.8, { flip: s });
      px(o, cx + s * 0.3, cy, b.R[1], 0);
      return;
    }
    if (front !== (P.mode === 'curl' && (t === 'cat' || t === 'plume' || t === 'feather'))) return;
    if (P.mode === 'curl' && (t === 'cat' || t === 'plume' || t === 'feather')) {
      // wrapped round the front of the sleeper
      for (let k = 0; k <= 8; k++) {
        const a = k / 8;
        ell(o, 'tail', v, rump[0] - s * 1 + s * a * (bl * 1.2), -0.9 - Math.sin(a * Math.PI) * 0.4, t === 'cat' ? 0.9 : 1.3, t === 'cat' ? 0.7 : 1.0, { flip: s, fringe: false });
      }
      return;
    }
    if (t === 'stub') {
      ell(o, 'tail', v, tailBase[0] + s * 0.3, tailBase[1] - 0.2, 1.2, 1.2, { flip: s, ramp: [b.R[0], b.R[2], b.R[3], b.R[4], b.R[4]] });
      return;
    }
    if (t === 'puff') {
      ell(o, 'tail', v, tailBase[0] + s * 0.4, tailBase[1], 1.4, 1.3, { flip: s, ramp: b.A });
      return;
    }
    const n = t === 'cat' ? 12 : 9;
    const len = t === 'cat' ? 6.5 : t === 'feather' ? 6 : 5;
    const lift = P.tail; // -1 .. 1
    for (let k = 0; k <= n; k++) {
      const a = k / n;
      let x: number, y: number;
      if (P.mode === 'sit' || P.mode === 'lie') {
        // laid on the ground behind (dogs) or round the paws (cats)
        x = cat ? tailBase[0] + s * a * (bl * 1.4) : tailBase[0] - s * a * len * 0.8;
        y = cat ? -0.8 - Math.sin(a * Math.PI) * 0.6 : tailBase[1] + a * (-tailBase[1] - 1) * 0.95;
      } else if (t === 'cat') {
        // up and over, a hook at the tip, swaying
        x = tailBase[0] - s * (a * 2.4 - a * a * 1.2 * lift + P.sway * a * a * 1.5);
        y = tailBase[1] - a * len * (0.25 + lift * 0.75) + a * a * (1 - lift) * 2;
      } else {
        // hangs, or lifts and sweeps when wagging
        x = tailBase[0] - s * (a * len * (0.55 + 0.2 * (1 - Math.abs(P.sway))));
        y = tailBase[1] + a * len * (0.7 - lift * 1.1) * (t === 'feather' ? 1 : 0.8) - a * a * (t === 'feather' ? -1 + lift * 2.4 : lift * 1.2) + P.sway * a * 0.8;
      }
      const r = t === 'cat' ? 0.8 : t === 'plume' ? 1.5 - a * 0.5 : 1.35 - a * 0.35;
      ell(o, 'tail', v, x, y, r, r * 0.95, { flip: s, far: false });
      if (t === 'feather' && a > 0.82) ell(o, 'tail', v, x, y, r, r, { ramp: b.A });
    }
  };
  drawTail(false);

  // ---- far legs
  const legTop = (c: [number, number]) => c[1] + bh * 0.35;
  const fx = (c: [number, number]) => c[0] + s * 0.6;
  const lw = b.legW;
  if (P.mode === 'stand' || P.mode === 'bow') {
    const ffPaw = P.mode === 'bow' ? [chest[0] + s * (bh + 2.5), -1] : [fx(chest) + s * P.legs.ff[0], -1 - P.legs.ff[1]];
    const fbPaw = [fx(rump) + s * P.legs.fb[0], -1 - P.legs.fb[1]];
    if (P.mode === 'bow') leg(o, v, chest[0] + s * 0.6, chest[1] + 0.6, ffPaw[0] + s * 0.6, ffPaw[1] - 0.6, lw, true);
    else leg(o, v, fx(chest), legTop(chest), ffPaw[0], ffPaw[1], lw, true);
    if (!rab) leg(o, v, fx(rump), legTop(rump), fbPaw[0], fbPaw[1], lw, true);
  } else if (P.mode === 'sit') {
    leg(o, v, chest[0] + s * 1.2, chest[1] + 0.5, chest[0] + s * 1.0, -1, lw, true);
  } else if (P.mode === 'lie') {
    leg(o, v, chest[0] + s * 1.0, -1.8, chest[0] + s * (bh + 2.6), -1.8, lw, true);
  }

  // ---- the body: rump, barrel, chest
  const rr = rab ? bh * 1.15 : bh * 0.98;
  if (P.mode === 'sit') {
    ell(o, 'rump', v, rump[0], rump[1], bh * 1.1, bh * 1.0, { flip: s });
    for (let k = 1; k <= 3; k++) {
      const a = k / 4;
      ell(o, 'body', v, rump[0] + (chest[0] - rump[0]) * a, rump[1] + (chest[1] - rump[1]) * a, bh * 0.95, bh * 0.95, { flip: s });
    }
    ell(o, 'chest', v, chest[0], chest[1], bh * 0.9, bh * 1.05, { flip: s });
    // the hind foot forward on the ground
    ell(o, 'paw', v, rump[0] + s * bh * 0.7, -0.7, 1.6, 0.8, { flip: s, ramp: b.mark('paw', 0, 1, v) ? b.A : undefined });
  } else {
    ell(o, 'rump', v, rump[0], rump[1], rr, bh * 0.96, { flip: s });
    const mid: [number, number] = [(rump[0] + chest[0]) / 2, (rump[1] + chest[1]) / 2 + (P.mode === 'bow' ? -0.6 : 0)];
    ell(o, 'body', v, mid[0], mid[1], Math.abs(chest[0] - rump[0]) * 0.55 + 0.6, bh * 0.94, { flip: s });
    ell(o, 'chest', v, chest[0], chest[1], bh * (cat ? 0.85 : 0.95), bh * (cat ? 0.95 : 1.06), { flip: s });
  }

  // ---- near legs
  if (P.mode === 'stand' || P.mode === 'bow') {
    const nfPaw = P.mode === 'bow' ? [chest[0] + s * (bh + 2.2), -1] : [chest[0] + s * P.legs.nf[0], -1 - P.legs.nf[1]];
    const nbPaw = [rump[0] + s * P.legs.nb[0], -1 - P.legs.nb[1]];
    if (rab) {
      // the hind foot long on the ground, the haunch round over it
      ell(o, 'paw', v, nbPaw[0] + s * 0.6, nbPaw[1] + 0.3, 2.2, 0.9, { flip: s });
      ell(o, 'rump', v, rump[0] + s * 0.4, rump[1] + 0.6, bh * 0.7, bh * 0.75, { flip: s });
      leg(o, v, chest[0] + s * 0.4, chest[1] + 1, nfPaw[0] + s * 0.4, nfPaw[1], 1.4, false);
    } else {
      if (P.mode === 'bow') leg(o, v, chest[0], chest[1] + 0.8, nfPaw[0], nfPaw[1] - 0.2, lw, false);
      else leg(o, v, chest[0], legTop(chest), nfPaw[0], nfPaw[1], lw, false);
      // the hind leg: a thigh, then the hock back and down
      ell(o, 'rump', v, rump[0] + s * 0.2, rump[1] + bh * 0.45, bh * 0.55, bh * 0.75, { flip: s });
      const hock = [rump[0] - s * 0.8 + s * P.legs.nb[0] * 0.5, -b.leg * 0.45 - P.legs.nb[1]];
      leg(o, v, rump[0] + s * 0.2, legTop(rump) + 0.6, hock[0], hock[1], lw, false);
      leg(o, v, hock[0], hock[1], nbPaw[0], nbPaw[1], lw, false);
    }
  } else if (P.mode === 'sit') {
    leg(o, v, chest[0] + s * 0.2, chest[1] + 0.8, chest[0], -1, lw, false);
  } else if (P.mode === 'lie') {
    ell(o, 'rump', v, rump[0] + s * 0.6, -bh * 0.8, bh * 0.75, bh * 0.7, { flip: s });
    ell(o, 'paw', v, rump[0] + s * (bh * 0.9), -0.7, 1.5, 0.8, { flip: s, ramp: b.mark('paw', 0, 1, v) ? b.A : undefined });
    leg(o, v, chest[0] + s * 0.4, -1, chest[0] + s * (bh + 2.4), -1, lw, false);
  } else if (P.mode === 'curl') {
    ell(o, 'paw', v, chest[0] + s * 1.2, -0.7, 1.6, 0.8, { flip: s, ramp: b.mark('paw', 0, 1, v) ? b.A : undefined });
  }

  drawTail(true);

  // ---- neck and head
  if (P.mode !== 'curl' && !P.down) {
    const nx = (chest[0] + headC[0]) / 2,
      ny = (chest[1] - bh * 0.5 + headC[1]) / 2 + 0.4;
    ell(o, 'neck', v, nx, ny, cat || rab ? 1.4 : 1.7, Math.abs(headC[1] - chest[1]) * 0.45 + 0.6, { flip: s });
  } else if (P.down) {
    ell(o, 'neck', v, (chest[0] + headC[0]) / 2, (chest[1] + headC[1]) / 2, 1.8, 2, { flip: s });
  }
  if (P.look) frontHead(o, headC[0], headC[1], P);
  else sideHead(o, s, headC[0], headC[1], P);
}

function sideHead(o: Ras, s: number, hx: number, hy: number, P: Pose) {
  const b = o.b,
    v: View = 'side';
  const hd = b.head;
  const cat = b.cls === 'cat',
    rab = b.cls === 'rabbit';
  const lying = P.mode === 'curl';
  // ears behind the skull
  const earBack = P.earsBack || lying;
  if (b.ear === 'prick' || b.ear === 'cat' || b.ear === 'semi') {
    const back = earBack ? 1.3 : 0;
    const bx0 = hx - s * hd * 0.65,
      bx1 = hx + s * hd * 0.05;
    const ax = hx - s * (hd * 0.35 + back * 1.1),
      ay = hy - hd - b.earH + back * 0.9;
    tri(o, v, bx0, hy - hd * 0.45, bx1, hy - hd * 0.6, ax, ay, true);
    if (b.ear === 'semi' && !earBack) {
      // the tip folds forward
      px(o, ax + s * 0.6, ay + 0.6, b.R[1], 0);
      px(o, ax + s * 1.4, ay + 1.2, b.R[1], 0);
    }
  } else if (b.ear === 'rabbit') {
    const back = earBack ? 1.5 : 0.3;
    for (let k = 0; k < 2; k++) {
      const ex = hx - s * (0.6 + k * 0.9 + back * 0.8),
        ey = hy - hd - b.earH * 0.62 + back * 0.6 + k * 0.4;
      ell(o, 'ear', v, ex, ey, 1.0, b.earH * 0.66, { far: k === 1, ramp: k === 1 ? undefined : b.R });
      if (k === 0) for (let y = ey - b.earH * 0.4; y < ey + b.earH * 0.4; y++) px(o, ex + s * 0.3, y, b.inner, 2);
    }
  }
  // the skull
  ell(o, 'head', v, hx, hy, hd * (cat || rab ? 1.06 : 1.02), hd * (cat ? 0.98 : 0.92), { flip: s, fringe: false });
  // the muzzle
  if (b.snout > 1) {
    const sx = hx + s * (hd * 0.7 + b.snout * 0.42),
      sy = hy + hd * 0.32;
    ell(o, 'snout', v, sx, sy, b.snout * 0.62 + 0.4, hd * 0.48, { flip: s, fringe: false });
    px(o, sx + s * (b.snout * 0.62 + 0.2), sy - hd * 0.25, b.nose, 2);
    if (P.tongue && !lying) {
      px(o, sx + s * 0.2, sy + hd * 0.42, 0xe0707c, 2);
      px(o, sx + s * 0.2, sy + hd * 0.42 + 1, 0xc85866, 2);
    }
  } else {
    // a cat's or rabbit's short face: the nose at the front of the head
    const nx = hx + s * (hd * 0.92),
      ny = hy + hd * 0.18;
    ell(o, 'snout', v, nx - s * 0.4, ny + 0.5, 0.9, 0.8, { flip: s, fringe: false });
    px(o, nx, ny, b.nose, 2);
  }
  // the eye
  const ex = hx + s * hd * 0.36,
    ey = hy - hd * 0.18;
  if (P.eyes === 'open') {
    px(o, ex, ey, b.eye, 2);
    if (cat) px(o, ex, ey + 1, b.eye, 2);
    if (b.R === BLACK) px(o, ex, ey - 1, b.R[2], 0);
  } else if (P.eyes === 'happy') {
    px(o, ex - s * 0.5, ey, b.R[0], 2);
    px(o, ex + s * 0.5, ey - 1, b.R[0], 2);
    px(o, ex + s * 1.5, ey, b.R[0], 2);
  } else {
    px(o, ex, ey + 0.5, b.R[0], 2);
    px(o, ex + s, ey + 0.5, b.R[0], 2);
  }
  // drop ears over the skull
  if (b.ear === 'flop') {
    const back = earBack ? 0.6 : 0;
    ell(o, 'ear', v, hx - s * (hd * 0.28 + back), hy + 0.4 - back * 0.3, 1.35, b.earH * 0.85, { far: false, ramp: [b.R[0], b.R[1], b.R[1], b.R[2], b.R[3]], fringe: b.long });
  }
}

/** The head turned to the camera: used by the front view, and by the side
 * view when the animal looks round. */
function frontHead(o: Ras, hx: number, hy: number, P: Pose) {
  const b = o.b,
    v: View = 'front';
  const hd = b.head;
  const cat = b.cls === 'cat',
    rab = b.cls === 'rabbit';
  const earBack = P.earsBack;
  // ears first when they stand
  if (b.ear === 'prick' || b.ear === 'cat' || b.ear === 'semi') {
    for (const s of [-1, 1]) {
      const out = earBack ? 1.2 : 0;
      const base0 = hx + s * hd * 0.2,
        base1 = hx + s * hd * 0.98;
      const ax = hx + s * (hd * 0.72 + out),
        ay = hy - hd - b.earH + out * 0.8;
      tri(o, v, base0, hy - hd * 0.55, base1, hy - hd * 0.1, ax, ay, true);
      if (b.ear === 'semi' && !earBack) px(o, ax - s * 0.5, ay + 0.6, b.R[1], 0);
    }
  } else if (b.ear === 'rabbit') {
    for (const s of [-1, 1]) {
      const ex = hx + s * (0.9 + (earBack ? 0.8 : 0)),
        ey = hy - hd - b.earH * 0.6 + (earBack ? 0.8 : 0);
      ell(o, 'ear', v, ex, ey, 1.0, b.earH * 0.66);
      for (let y = ey - b.earH * 0.4; y < ey + b.earH * 0.4; y++) px(o, ex, y, b.inner, 2);
    }
  }
  ell(o, 'head', v, hx, hy, hd * (cat ? 1.22 : 1.14), hd * 1.0, { fringe: false });
  if (b.ear === 'flop')
    for (const s of [-1, 1]) ell(o, 'ear', v, hx + s * (hd * 1.02 + (earBack ? 0.3 : 0)), hy + 0.7, 1.4, b.earH * 0.9, { ramp: [b.R[0], b.R[1], b.R[1], b.R[2], b.R[3]], fringe: b.long });
  // muzzle, nose, mouth
  const my = hy + hd * (cat || rab ? 0.42 : 0.5);
  ell(o, 'snout', v, hx, my, b.snoutW, cat || rab ? 1.0 : 1.35, { fringe: false });
  const ny = my - (cat || rab ? 0.6 : 0.8);
  if (cat || rab) px(o, hx - 0.5, ny, b.nose, 2);
  else {
    px(o, hx - 1, ny, b.nose, 2);
    px(o, hx, ny, b.nose, 2);
  }
  if (P.tongue) {
    px(o, hx - 0.5, my + 0.9, 0xe0707c, 2);
  }
  // eyes
  const ex = Math.max(1, Math.round(hd * 0.5)),
    ey = hy - hd * 0.12;
  for (const s of [-1, 1]) {
    const x = hx + s * ex - (s < 0 ? 0 : 1);
    if (P.eyes === 'open') {
      px(o, x, ey, b.eye, 2);
      if (cat) px(o, x, ey - 1, b.eye, 2);
    } else if (P.eyes === 'happy') {
      px(o, x - 0.5, ey, b.R[0], 2);
      px(o, x + 0.5, ey - 1, b.R[0], 2);
      px(o, x + 1.5, ey, b.R[0], 2);
    } else {
      px(o, x - 0.5, ey, b.R[0], 2);
      px(o, x + 0.5, ey, b.R[0], 2);
    }
  }
}

// ---------------------------------------------------------------------------
// Front (facing the camera) and back views.

function frontView(o: Ras, P: Pose) {
  const b = o.b,
    v: View = 'front';
  const cat = b.cls === 'cat',
    rab = b.cls === 'rabbit';
  const bw = b.bh * (cat ? 1.25 : rab ? 1.3 : 1.5),
    bh = b.bh + P.breathe * 0.4;
  let by = P.by;
  const lw = b.legW;
  const deep = b.bl * 0.5; // the body's length, foreshortened up the screen
  // the tail, seen past the body
  const tailSide = () => {
    if (b.tail === 'curl') {
      ell(o, 'tail', v, bw * 0.55, by - bh - 0.6, 1.6, 1.3);
    } else if (b.tail === 'plume' || b.tail === 'feather' || b.tail === 'cat') {
      if (Math.abs(P.sway) > 0.2 || b.tail === 'cat') {
        const sx = (P.sway >= 0 ? 1 : -1) * (bw + (b.tail === 'cat' ? 0.8 : 1.2));
        const up = b.tail === 'cat' ? 3 + P.tail * 2 : 1 + P.tail * 2;
        for (let k = 0; k <= 4; k++) ell(o, 'tail', v, sx * (0.7 + k * 0.08), by - bh * 0.2 - (up * k) / 4, b.tail === 'cat' ? 0.8 : 1.3, 1.1);
      }
    }
  };
  if (P.mode === 'stand' || P.mode === 'bow') {
    if (P.mode === 'bow') by = -bh - 0.2;
    tailSide();
    // the far end first: hind legs and rump up the screen, then the back
    // running down to the chest
    if (!rab) for (const s of [-1, 1]) leg(o, v, s * bw * 0.62, P.by - deep + bh * 0.4, s * bw * 0.64, -1 - deep * 0.9 - (s < 0 ? P.legs.fb[1] : P.legs.nb[1]) * 0.5, lw, true);
    ell(o, 'rump', v, 0, P.by - deep - (P.mode === 'bow' ? 0.8 : 0), bw * 0.88, bh * 0.85);
    ell(o, 'body', v, 0, (by + P.by - deep) / 2, bw * 0.92, bh * 0.75 + deep * 0.5);
    ell(o, 'chest', v, 0, by + 0.6, bw * 0.95, bh * 1.0);
    if (rab) for (const s of [-1, 1]) ell(o, 'paw', v, s * bw * 0.55, -0.8, 1.3, 0.8);
    for (const s of [-1, 1]) {
      const L = s < 0 ? P.legs.nf : P.legs.ff;
      if (P.mode === 'bow') ell(o, 'paw', v, s * bw * 0.45, -0.8, 1.3, 0.9, { ramp: b.mark('paw', 0, 1, v) || b.mark('leg', 0, 1, v) ? b.A : undefined });
      else if (!rab) leg(o, v, s * (bw * 0.45 + 0.4), by + bh * 0.85, s * (bw * 0.45 + 0.4), -1 - L[1], lw + 0.4, false);
    }
  } else if (P.mode === 'sit') {
    const cy = -bh * 1.15 - b.leg * 0.55;
    if (b.tail === 'cat') for (let k = 0; k <= 6; k++) ell(o, 'tail', v, bw * 1.1 - k * 0.45, -0.8 - Math.sin((k / 6) * Math.PI) * 0.3, 0.8, 0.7);
    else tailSide();
    for (const s of [-1, 1]) ell(o, 'rump', v, s * bw * 0.78, -bh * 0.75, bh * 0.85, bh * 0.75);
    ell(o, 'body', v, 0, cy, bw * 0.95, bh * 1.25);
    ell(o, 'chest', v, 0, cy + 0.6, bw * 0.68, bh * 1.05);
    for (const s of [-1, 1]) ell(o, 'paw', v, s * bw * 0.95, -0.6, 1.3, 0.7, { ramp: b.mark('paw', 0, 1, v) ? b.A : undefined });
    if (!rab) for (const s of [-1, 1]) leg(o, v, s * bw * 0.32, cy + bh * 0.6, s * bw * 0.32, -1, lw, false);
    by = cy;
  } else if (P.mode === 'lie' || P.mode === 'curl') {
    const curl = P.mode === 'curl';
    ell(o, 'body', v, curl ? 0.5 : 0, -bh * 0.95, curl ? b.bl * 0.8 : bw * 1.2, bh * 0.95);
    if (curl && b.tail !== 'stub' && b.tail !== 'puff' && b.tail !== 'curl') for (let k = 0; k <= 7; k++) ell(o, 'tail', v, b.bl * 0.7 - k * 0.8, -0.9, b.tail === 'cat' ? 0.8 : 1.2, 0.8);
    if (!curl) {
      ell(o, 'chest', v, 0, -bh * 0.8, bw * 0.7, bh * 0.7);
      for (const s of [-1, 1]) ell(o, 'paw', v, s * bw * 0.42, -0.8, 1.2, 0.9, { ramp: b.mark('paw', 0, 1, v) || b.mark('leg', 0, 1, v) ? b.A : undefined });
    }
    by = curl ? -b.head * 0.1 : -bh * 1.1;
  }
  // the head
  const hd = b.head;
  let hx = P.headDx,
    hy: number;
  if (P.mode === 'curl') {
    hx = -b.bl * 0.35;
    hy = -hd * 0.85;
  } else if (P.down) hy = -hd - 0.6 + P.headDy;
  else if (P.mode === 'bow') hy = -hd - 1.6 + P.headDy;
  else hy = by - bh * (P.mode === 'sit' ? 1 : 0.55) - hd * (cat || rab ? 0.3 : 0.45) + P.headDy;
  frontHead(o, hx, hy, P);
}

function backView(o: Ras, P: Pose) {
  const b = o.b,
    v: View = 'back';
  const cat = b.cls === 'cat',
    rab = b.cls === 'rabbit';
  const bw = b.bh * (cat ? 1.25 : rab ? 1.3 : 1.5),
    bh = b.bh + P.breathe * 0.4;
  const deep = b.bl * 0.5;
  const hd = b.head;
  const lw = b.legW;
  let by = P.by;
  // the head beyond the body, then the body over it
  const head = (hy: number) => {
    if (b.ear === 'prick' || b.ear === 'cat' || b.ear === 'semi') {
      for (const s of [-1, 1]) {
        const out = P.earsBack ? 1.2 : 0;
        tri(o, v, s * hd * 0.2, hy - hd * 0.55, s * hd * 0.98, hy - hd * 0.1, s * (hd * 0.72 + out), hy - hd - b.earH + out * 0.8, false);
      }
    } else if (b.ear === 'rabbit') for (const s of [-1, 1]) ell(o, 'ear', v, s * 0.9, hy - hd - b.earH * 0.6, 1.0, b.earH * 0.66);
    ell(o, 'head', v, 0, hy, hd * (cat ? 1.12 : 1.06), hd * 0.95, { fringe: false });
    if (b.ear === 'flop') for (const s of [-1, 1]) ell(o, 'ear', v, s * hd * 0.9, hy + 0.5, 1.3, b.earH * 0.85, { ramp: [b.R[0], b.R[1], b.R[1], b.R[2], b.R[3]] });
  };
  const tail = (baseY: number) => {
    const t = b.tail;
    if (t === 'stub') ell(o, 'tail', v, 0, baseY - 0.4, 1.3, 1.1, { ramp: [b.R[0], b.R[2], b.R[3], b.R[4], b.R[4]] });
    else if (t === 'puff') ell(o, 'tail', v, 0, baseY + 0.3, 1.5, 1.4, { ramp: b.A });
    else if (t === 'curl') {
      ell(o, 'tail', v, 0.3, baseY - 2, 2.2, 1.8);
      px(o, 0.5, baseY - 2, b.R[1], 0);
    } else {
      const len = t === 'cat' ? 6 : 5;
      for (let k = 0; k <= 8; k++) {
        const a = k / 8;
        const up = t === 'cat' ? 0.6 + P.tail * 0.4 : P.tail * 0.8 - 0.3;
        ell(o, 'tail', v, P.sway * a * 3, baseY - a * len * up + (up < 0 ? 0 : 0) + (1 - up) * a * 1.5, t === 'cat' ? 0.8 : 1.4 - a * 0.4, 1.1);
        if (t === 'feather' && a > 0.85) ell(o, 'tail', v, P.sway * a * 3, baseY - a * len * up + (1 - up) * a * 1.5, 1, 1, { ramp: b.A });
      }
    }
  };
  if (P.mode === 'stand' || P.mode === 'bow') {
    const headY = P.down ? by - deep * 0.9 + 0.5 : P.mode === 'bow' ? -deep - hd * 0.6 : by - deep - bh * 0.6 - hd * 0.3 + P.headDy;
    // front legs and chest beyond, the head over them, then the back and
    // the haunches near the camera
    if (!rab) for (const s of [-1, 1]) leg(o, v, s * bw * 0.45, by - deep, s * bw * 0.45, -1 - deep * 0.9 - (s < 0 ? P.legs.ff[1] : P.legs.nf[1]) * 0.5, lw, true);
    ell(o, 'chest', v, 0, by - deep, bw * 0.8, bh * 0.85);
    head(headY);
    ell(o, 'body', v, 0, by - deep * 0.5, bw * 0.92, bh * 0.75 + deep * 0.5);
    ell(o, 'rump', v, 0, by + 0.5, bw * 0.98, bh * 0.95);
    for (const s of [-1, 1]) {
      const L = s < 0 ? P.legs.nb : P.legs.fb;
      if (rab) ell(o, 'paw', v, s * bw * 0.6, -0.8, 1.2, 1);
      else leg(o, v, s * (bw * 0.45 + 0.3), by + bh * 0.5, s * (bw * 0.45 + 0.3), -1 - L[1], lw, false);
    }
    tail(by - bh * 0.4);
  } else if (P.mode === 'sit') {
    const cy = -bh * 1.15 - b.leg * 0.55;
    head(cy - bh - hd * 0.3 + P.headDy);
    ell(o, 'body', v, 0, cy, bw * 0.9, bh * 1.2);
    ell(o, 'rump', v, 0, -bh * 0.95, bw * 1.15, bh * 0.95);
    if (b.tail === 'cat' || b.tail === 'plume' || b.tail === 'feather') for (let k = 0; k <= 6; k++) ell(o, 'tail', v, -k * 0.7, -0.9, b.tail === 'cat' ? 0.8 : 1.2, 0.8);
    else tail(-bh * 1.2);
    by = cy;
  } else {
    const curl = P.mode === 'curl';
    head(curl ? -hd * 0.9 - 0.5 : -bh * 1.9 - hd * 0.4);
    ell(o, 'body', v, 0, -bh * 0.95, curl ? b.bl * 0.8 : bw * 1.2, bh * 0.95);
    if (curl && b.tail !== 'stub' && b.tail !== 'puff' && b.tail !== 'curl') for (let k = 0; k <= 7; k++) ell(o, 'tail', v, -b.bl * 0.7 + k * 0.8, -0.9, b.tail === 'cat' ? 0.8 : 1.2, 0.8);
    else if (!curl) tail(-bh * 1.0);
  }
}

// ---------------------------------------------------------------------------
// Edges: away from the light (below, right) take the darkest step of the
// ramp they belong to; the lit edges keep their colour (no black outline).

function edges(o: Ras) {
  const b = o.b;
  const out = new Int32Array(o.c);
  const empty = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || o.c[y * W + x] === EMPTY;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (o.c[k] === EMPTY || o.r[k] === 2) continue;
      const down = empty(x, y + 1),
        right = empty(x + 1, y),
        left = empty(x - 1, y),
        up = empty(x, y - 1);
      if (!down && !right && !left && !up) continue;
      const R = o.r[k] === 1 ? b.A : b.R;
      if (down || right) out[k] = R[0];
      else if (left && !up) out[k] = R[1];
    }
  o.c.set(out);
}

const cache = new Map<string, PetArt>();

export function petArt(kind: PetKind, dir: PetDir, act: PetAct, frame: number): PetArt {
  const f = frame % PET_FRAMES[act];
  const key = `${kind}/${dir}/${act}/${f}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const b = BREEDS[kind];
  const o: Ras = { c: new Int32Array(W * H).fill(EMPTY), r: new Int8Array(W * H), b };
  const P = pose(b, act, f);
  if (dir === 'left' || dir === 'right') sideView(o, dir === 'right' ? 1 : -1, P);
  else if (dir === 'down') frontView(o, P);
  else backView(o, P);
  edges(o);
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const c = o.c[i];
    if (c === EMPTY) continue;
    rgba[i * 4] = (c >> 16) & 255;
    rgba[i * 4 + 1] = (c >> 8) & 255;
    rgba[i * 4 + 2] = c & 255;
    rgba[i * 4 + 3] = 255;
  }
  const art = { w: W, h: H, ox: OX, oy: OY, rgba };
  cache.set(key, art);
  return art;
}
