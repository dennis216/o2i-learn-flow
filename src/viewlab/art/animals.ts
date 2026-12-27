// Farm animals and small wildlife: built from a few rounded parts (body,
// head, legs, tail, ears) so every direction and every frame of one animal
// shares the same proportions. Four directions (down, up, left, right),
// actions idle (breathing, a blink), walk (four steps), eat (head down),
// sleep (lying, eyes shut). Light from the upper left, dark outline, the
// island's scale: a chicken reaches the player's knee, a cow its shoulder.
//
// Original drawings; the reference library (动物, 牧场) was studied for
// silhouettes and gaits only.

export type AnimalKind = 'chicken' | 'duck' | 'cow' | 'sheep' | 'goat' | 'pig' | 'horse' | 'cat' | 'rabbit' | 'butterfly' | 'seagull';
export const ANIMALS: AnimalKind[] = ['chicken', 'duck', 'cow', 'sheep', 'goat', 'pig', 'horse', 'cat', 'rabbit', 'butterfly', 'seagull'];
export const ANIMAL_LABEL: Record<AnimalKind, string> = {
  chicken: '鸡',
  duck: '鸭',
  cow: '牛',
  sheep: '绵羊',
  goat: '山羊',
  cat: '猫',
  pig: '猪',
  horse: '马',
  rabbit: '兔子',
  butterfly: '蝴蝶',
  seagull: '海鸥',
};
export type Dir = 'down' | 'up' | 'left' | 'right';
export type Action = 'idle' | 'walk' | 'eat' | 'sleep' | 'fly';
export const FRAMES: Record<Action, number> = { idle: 2, walk: 4, eat: 2, sleep: 2, fly: 4 };

export type AnimalArt = { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray };

const W = 40,
  H = 36,
  OX = 20,
  OY = 32;
type Buf = Int32Array;

function put(b: Buf, x: number, y: number, c: number) {
  const X = Math.round(x) + OX,
    Y = Math.round(y) + OY;
  if (X < 0 || Y < 0 || X >= W || Y >= H || c < 0) return;
  b[Y * W + X] = c;
}
/** A shaded ellipse: lit upper left, a darker belly; `pat` may override. */
function blob(b: Buf, cx: number, cy: number, rx: number, ry: number, R: number[], pat?: (x: number, y: number) => number) {
  for (let y = -ry; y <= ry; y += 0.5)
    for (let x = -rx; x <= rx; x += 0.5) {
      const e = (x * x) / (rx * rx) + (y * y) / (ry * ry);
      if (e > 1) continue;
      const p = pat ? pat(Math.round(cx + x), Math.round(cy + y)) : -1;
      if (p >= 0) {
        put(b, cx + x, cy + y, p);
        continue;
      }
      const lit = x / rx + y / ry < -0.55;
      const dark = y / ry > 0.45 || (e > 0.75 && x / rx + y / ry > 0.6);
      put(b, cx + x, cy + y, lit ? R[3] : dark ? R[1] : R[2]);
    }
}
function line(b: Buf, x0: number, y0: number, x1: number, y1: number, c: number) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) put(b, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
}

type Spec = {
  body: [number, number]; // side half-width, half-height
  bodyF: [number, number]; // front/back half-width, half-height
  lift: number; // body centre height above the ground
  head: [number, number];
  headAt: [number, number]; // side: forward, up from body centre
  legs: number; // leg length
  legC: number;
  R: number[]; // body ramp: outline-ish, dark, mid, light
  HR?: number[]; // head ramp
  pat?: (x: number, y: number) => number;
  four: boolean;
};
const SPEC: Record<Exclude<AnimalKind, 'butterfly' | 'seagull'>, Spec> = {
  chicken: { body: [4.5, 3.5], bodyF: [3.5, 3.5], lift: 6, head: [2.2, 2.2], headAt: [4, 4], legs: 3, legC: 0xe8a030, R: [0x8a8478, 0xd8d0c0, 0xf2ece0, 0xffffff], four: false },
  duck: { body: [5.5, 3.2], bodyF: [3.8, 3.2], lift: 5, head: [2.3, 2.1], headAt: [4.5, 4.5], legs: 2, legC: 0xf09030, R: [0x6a5a40, 0x9a7a54, 0xb89870, 0xd8bc94], HR: [0x1a3a2a, 0x2a6a4a, 0x3a8a5a, 0x6ab07a], four: false },
  cow: { body: [10, 6], bodyF: [6.5, 6], lift: 12, head: [3.6, 3.4], headAt: [10, 3], legs: 7, legC: 0xc8c0b4, R: [0x8a8478, 0xd0c8bc, 0xf2ece4, 0xffffff], HR: [0x8a8478, 0xd0c8bc, 0xf2ece4, 0xffffff], four: true },
  sheep: { body: [7.5, 5.5], bodyF: [5.5, 5.5], lift: 9, head: [2.6, 3], headAt: [7.5, 2.5], legs: 4, legC: 0x3e3634, R: [0xa89c84, 0xd8ccb0, 0xf0e6cc, 0xfff8e8], HR: [0x1a1818, 0x2e2a2a, 0x46403e, 0x605856], four: true },
  goat: { body: [7, 4.5], bodyF: [4.5, 4.5], lift: 9, head: [2.6, 2.6], headAt: [7, 5], legs: 5, legC: 0x4a3a2e, R: [0x6a5440, 0xa88a6a, 0xc8aa86, 0xe4cca8], four: true },
  cat: { body: [5, 2.8], bodyF: [3, 3], lift: 5, head: [2.8, 2.5], headAt: [5, 3.5], legs: 3, legC: 0xc0702e, R: [0x8a4a1e, 0xc8702e, 0xe8944a, 0xf8bc78], four: true },
  // a round pink pig, short legs, a big snout, flopped ears, a curly tail
  pig: { body: [8, 5], bodyF: [5.5, 5], lift: 7.5, head: [3.6, 3.2], headAt: [8.5, 1], legs: 3, legC: 0xb87a76, R: [0x9a5e5c, 0xd88e8a, 0xf0aca6, 0xfccac2], four: true },
  // a bay horse: long legs, a long head held high, dark mane and tail
  horse: { body: [11, 5.5], bodyF: [5.5, 5.5], lift: 15, head: [2.6, 4.2], headAt: [11, 7.5], legs: 10, legC: 0x4a2e1e, R: [0x5a3018, 0x8e5228, 0xb06c36, 0xcc8c4e], HR: [0x5a3018, 0x8e5228, 0xb06c36, 0xcc8c4e], four: true },
  rabbit: { body: [4, 3.4], bodyF: [3.2, 3.4], lift: 4, head: [2.4, 2.2], headAt: [3.6, 3.5], legs: 1, legC: 0x9a8a78, R: [0x6a5e54, 0x9a8a7a, 0xbcac9a, 0xdccebc], four: true },
};
// cow patches, wool bumps, tabby stripes
SPEC.cow.pat = (x, y) => ((Math.sin(x * 0.55) + Math.cos(y * 0.7 + x * 0.2)) > 1.1 ? 0x2a2626 : -1);
SPEC.sheep.pat = (x, y) => (((x + y * 3) & 3) === 0 ? 0xd8ccb0 : -1);
SPEC.cat.pat = (x, y) => (((x + (y >> 1)) % 4) === 0 ? 0xb85e22 : -1);

function quad(b: Buf, kind: Exclude<AnimalKind, 'butterfly' | 'seagull'>, dir: Dir, act: Action, f: number) {
  const s = SPEC[kind];
  const side = dir === 'left' || dir === 'right';
  const sleep = act === 'sleep',
    eat = act === 'eat',
    walk = act === 'walk';
  const bob = walk && f % 2 === 1 ? -1 : act === 'idle' && f === 1 ? -0.5 : 0;
  const lift = sleep ? Math.max(2, s.body[1]) : s.lift + bob;
  const [bw, bh] = side ? s.body : s.bodyF;
  const HR = s.HR ?? s.R;
  // legs (behind the body), stepping in pairs when walking
  if (!sleep) {
    const step = walk ? [1, 0, -1, 0][f] : 0;
    const xs = side ? (s.four ? [-bw * 0.6, -bw * 0.35, bw * 0.4, bw * 0.65] : [-1, 1]) : s.four ? [-bw * 0.55, bw * 0.55, -bw * 0.25, bw * 0.25] : [-1.2, 1.2];
    xs.forEach((x, i) => {
      const off = side ? (i % 2 ? step : -step) : 0;
      const up = !side && walk ? (i % 2 ? Math.max(0, step) : Math.max(0, -step)) : 0;
      const top = -lift + bh * 0.5;
      line(b, x, top, x + off, -up, i >= 2 && !side ? s.legC : s.legC);
      if (s.legs > 3) put(b, x + off, -up, 0x1a1414); // hoof
    });
  }
  // tail
  const tailC = kind === 'cat' ? s.R[2] : kind === 'rabbit' ? 0xffffff : s.R[1];
  if (side) {
    const tx = dir === 'right' ? -bw : bw;
    if (kind === 'cat') line(b, tx, -lift, tx + (dir === 'right' ? -3 : 3), -lift - 5 + (f % 2), tailC);
    else if (kind === 'pig') {
      const k = dir === 'right' ? -1 : 1;
      put(b, tx + k, -lift - 1, s.R[1]);
      put(b, tx + k * 2, -lift - 2, s.R[1]);
      put(b, tx + k * 1.5, -lift - 3, s.R[1]);
    } else if (kind === 'horse') {
      const k = dir === 'right' ? -1 : 1;
      for (let i = 0; i < 9; i++) line(b, tx, -lift - 3 + i * 0.3, tx + k * (1.5 + i * 0.15 + (f % 2) * 0.4), -lift + i * 1.1, i % 3 ? 0x2a1810 : 0x3e2416);
    }
    else if (kind === 'cow') line(b, tx, -lift - 2, tx + (dir === 'right' ? -1 : 1), -lift + 4, 0x3a3030);
    else if (kind === 'chicken' || kind === 'duck') blob(b, tx * 0.95, -lift - 2.5, 1.6, 2, s.R);
    else blob(b, tx, -lift - 1, 1.2, 1.2, [0, 0xd8d0c0, 0xf2ece0, 0xffffff]);
  } else if (dir === 'up') {
    if (kind === 'cat') line(b, 0, -lift + 1, 1 + (f % 2), -lift - 6, tailC);
  }
  // the body
  const headBehind = dir === 'up';
  const headX = side ? (dir === 'right' ? s.headAt[0] : -s.headAt[0]) : 0;
  const headY = eat ? -s.head[1] - 0.5 : sleep ? -lift + 0.5 : -lift - s.headAt[1] + (dir === 'down' ? s.head[1] * 0.6 : 0);
  const drawHead = () => {
    const hx = sleep && side ? headX * 0.7 : headX;
    blob(b, hx, headY, s.head[0], s.head[1], HR);
    // face details
    if (dir !== 'up') {
      const fx = side ? hx + (dir === 'right' ? 1 : -1) : hx;
      const eye = sleep ? s.R[0] : 0x141012;
      if (side) put(b, fx, headY - 0.5, eye);
      else {
        put(b, fx - 1, headY - 0.5, eye);
        put(b, fx + 1, headY - 0.5, eye);
      }
      if (act === 'idle' && f === 1 && !sleep) {
        // blink
        if (side) put(b, fx, headY - 0.5, HR[1]);
      }
      const nose = side ? hx + (dir === 'right' ? s.head[0] : -s.head[0]) : hx;
      if (kind === 'chicken') {
        put(b, nose + (dir === 'left' ? -1 : 1) * (side ? 1 : 0), headY + 0.5, 0xf0b030);
        put(b, hx, headY - s.head[1], 0xd83030);
        put(b, hx + (side ? (dir === 'right' ? -1 : 1) : 0), headY - s.head[1] - 0.5, 0xd83030);
        put(b, nose, headY + 1.5, 0xd83030);
      } else if (kind === 'duck') {
        line(b, nose, headY + 0.5, nose + (side ? (dir === 'right' ? 2 : -2) : 0), headY + (side ? 0.5 : 1.5), 0xf09030);
        if (!side) put(b, hx, headY + 1.5, 0xf09030);
      } else if (kind === 'cow') {
        blob(b, nose * 0.95, headY + 1.5, side ? 1.8 : 2.4, 1.4, [0, 0xc89090, 0xe8b0a8, 0xf8d0c8]);
        put(b, hx - 2.5, headY - s.head[1], 0xe8dcc0); // horns
        put(b, hx + 2.5, headY - s.head[1], 0xe8dcc0);
      } else if (kind === 'sheep') {
        blob(b, hx, headY - s.head[1] + 0.5, s.head[0] * 0.9, 1.2, s.R);
      } else if (kind === 'goat') {
        line(b, hx - 1, headY - s.head[1], hx - 2, headY - s.head[1] - 2, 0x6a5a48);
        line(b, hx + 1, headY - s.head[1], hx + 2, headY - s.head[1] - 2, 0x6a5a48);
        put(b, nose, headY + 2, 0xe4cca8); // beard
      } else if (kind === 'cat') {
        put(b, hx - 2, headY - s.head[1] - 0.5, s.R[2]);
        put(b, hx + 2, headY - s.head[1] - 0.5, s.R[2]);
        put(b, nose, headY + 1, 0xe87a8a);
      } else if (kind === 'rabbit') {
        put(b, nose, headY + 1, 0xe87a8a);
      } else if (kind === 'pig') {
        // the snout disc with two nostrils, ears flopped forward
        const sx = side ? nose + (dir === 'right' ? 0.5 : -0.5) : hx;
        blob(b, sx, headY + 1, side ? 1.2 : 1.9, 1.4, [0, 0xd88e8a, 0xf4b4ae, 0xfccac2]);
        put(b, sx - (side ? 0 : 1), headY + 1, 0x8a4a4a);
        if (!side) put(b, sx + 1, headY + 1, 0x8a4a4a);
        for (const e of side ? [dir === 'right' ? -0.5 : 0.5] : [-2.2, 2.2]) blob(b, hx + e, headY - s.head[1] + 0.8, 1.3, 1.1, [0, 0xc07a76, 0xd88e8a, 0xf0aca6]);
      } else if (kind === 'horse') {
        // a muzzle, a white blaze, pricked ears and the mane down the neck
        put(b, nose, headY + s.head[1] - 1, 0x2e1c14);
        if (!side) for (let y = -2; y < 2; y++) put(b, hx, headY + y, 0xf0e4d0);
        put(b, hx - (side ? 0 : 1.5), headY - s.head[1] - 1, 0x5a3018);
        put(b, hx + (side ? (dir === 'right' ? -1 : 1) : 1.5), headY - s.head[1] - 1, 0x5a3018);
        if (side) line(b, hx + (dir === 'right' ? -2 : 2), headY - s.head[1] + 1, hx + (dir === 'right' ? -5 : 5), headY + 5, 0x2a1810);
      }
    }
    if (kind === 'rabbit') {
      const ex = side ? hx + (dir === 'right' ? -1 : 1) : hx;
      const lay = sleep ? 3 : 0;
      line(b, ex - (side ? 0 : 1), headY - s.head[1], ex - (side ? 0 : 1) + (side && dir === 'right' ? -lay : lay), headY - s.head[1] - 5 + lay, s.R[2]);
      line(b, ex + (side ? 1 : 1), headY - s.head[1], ex + 1 + (side && dir === 'right' ? -lay : lay), headY - s.head[1] - 5 + lay, s.R[3]);
    }
    if (kind === 'cat' && dir === 'up') {
      put(b, hx - 2, headY - s.head[1] - 0.5, s.R[1]);
      put(b, hx + 2, headY - s.head[1] - 0.5, s.R[1]);
    }
  };
  if (headBehind) drawHead();
  blob(b, 0, -lift, bw, sleep ? bh * 0.85 : bh, s.R, s.pat);
  if (!headBehind) drawHead();
  if (sleep && f === 1) {
    put(b, bw + 2, -lift - bh - 2, 0xf4f0e0);
    put(b, bw + 3, -lift - bh - 4, 0xf4f0e0);
  }
}

function bird(b: Buf, kind: 'butterfly' | 'seagull', dir: Dir, act: Action, f: number) {
  if (kind === 'butterfly') {
    const open = [2, 1, 0, 1][f % 4];
    const col = [0xf2cc3a, 0xe8a83a, 0x8a6a1e];
    const y0 = act === 'fly' ? -10 - (f % 2) : -2;
    put(b, 0, y0, 0x2a2018);
    put(b, 0, y0 + 1, 0x2a2018);
    for (const s of [-1, 1]) {
      const w = 1 + open;
      for (let i = 1; i <= w; i++) {
        put(b, s * i, y0 - 1, col[i === w ? 2 : 0]);
        put(b, s * i, y0, col[1]);
        if (i < w) put(b, s * i, y0 + 1, col[0]);
      }
    }
    return;
  }
  // seagull: white body, grey back, black tips; flap or stand
  const side = dir === 'left' || dir === 'right';
  const R = [0x8a8a92, 0xc8ccd4, 0xeef0f4, 0xffffff];
  if (act === 'fly') {
    const y0 = -18;
    const up = [-3, -1, 1, -1][f % 4];
    blob(b, 0, y0, side ? 4 : 2.5, 2, R);
    for (const s of [-1, 1]) {
      line(b, s * 2, y0, s * 6, y0 + up, 0xa8acb4);
      line(b, s * 6, y0 + up, s * 9, y0 + up + 1, 0x2a2a2e);
    }
    put(b, side ? (dir === 'right' ? 4 : -4) : 0, y0, 0xf0b030);
    return;
  }
  line(b, -1, -4, -1, 0, 0xf0b030);
  line(b, 1, -4, 1, 0, 0xf0b030);
  blob(b, 0, -6, side ? 4.5 : 3, 2.6, R);
  blob(b, side ? (dir === 'right' ? -1 : 1) : 0, -7, side ? 3.5 : 2.6, 1.4, [0, 0x9aa0aa, 0xb8bcc6, 0xd0d4dc]);
  const hx = side ? (dir === 'right' ? 3.5 : -3.5) : 0;
  const hy = act === 'eat' ? -3 : -9;
  blob(b, hx, hy, 2, 1.8, R);
  if (dir !== 'up') {
    put(b, hx + (side ? (dir === 'right' ? 2 : -2) : 0), hy + 0.5, 0xf0b030);
    put(b, hx + (side ? (dir === 'right' ? 0.5 : -0.5) : -1), hy - 0.5, 0x141012);
    if (!side) put(b, hx + 1, hy - 0.5, 0x141012);
  }
}

function finish(src: Buf): AnimalArt {
  const out = new Int32Array(src);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (src[i] >= 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx,
          Y = y + dy;
        if (X >= 0 && Y >= 0 && X < W && Y < H && src[Y * W + X] >= 0) {
          // round H: the outline takes a deep shade of what it borders
          // (maroon on the pig, brown on the horse, warm grey on white
          // coats), as in the reference animals, not one flat near-black
          const c = src[Y * W + X];
          const r = (c >> 16) & 255,
            g = (c >> 8) & 255,
            bl = c & 255;
          const k = 0.36;
          out[i] = (Math.round(r * k + 0x1e * 0.4) << 16) | (Math.round(g * k + 0x1a * 0.4) << 8) | Math.round(bl * k + 0x1c * 0.4);
          break;
        }
      }
    }
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const c = out[i];
    if (c < 0) continue;
    rgba[i * 4] = (c >> 16) & 255;
    rgba[i * 4 + 1] = (c >> 8) & 255;
    rgba[i * 4 + 2] = c & 255;
    rgba[i * 4 + 3] = 255;
  }
  return { w: W, h: H, ox: OX, oy: OY, rgba };
}

const cache = new Map<string, AnimalArt>();
/** One frame of one animal. */
export function animalArt(kind: AnimalKind, dir: Dir, act: Action, frame: number): AnimalArt {
  const key = `${kind}:${dir}:${act}:${frame}`;
  let a = cache.get(key);
  if (!a) {
    const b = new Int32Array(W * H).fill(-1);
    const f = frame % FRAMES[act];
    if (kind === 'butterfly' || kind === 'seagull') bird(b, kind, dir, act, f);
    else quad(b, kind, dir, act === 'fly' ? 'walk' : act, f);
    a = finish(b);
    cache.set(key, a);
  }
  return a;
}
