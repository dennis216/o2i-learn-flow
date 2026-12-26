// Round 11: the trees, drawn again from the ground up. A tree is a structure
// first (roots, a trunk that leans, limbs that reach for the light), then
// masses of leaves on those limbs, then single leaves laid like shingles, the
// lower ones first. The light comes from the upper left as on the houses; the
// darks are deep greens, never black. Each kind has three or four growths
// with their own limbs and masses, and each season is a drawing of its own:
// a bare oak in winter shows the very limbs that carried its summer crown.
import { ramp, type Ramp } from './pixel';

export const rnd = (a: number, b: number, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** A drawing board with its origin at the foot of the plant. */
export class Leafy {
  buf: Int32Array; x0 = 1e9; y0 = 1e9; x1 = -1e9; y1 = -1e9;
  constructor(public w: number, public h: number, public ox: number, public oy: number) { this.buf = new Int32Array(w * h).fill(-1); }
  set(x: number, y: number, c: number): this { const X = Math.round(x) + this.ox, Y = Math.round(y) + this.oy; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return this; this.buf[Y * this.w + X] = c; return this; }
  at(x: number, y: number) { const X = Math.round(x) + this.ox, Y = Math.round(y) + this.oy; return X < 0 || Y < 0 || X >= this.w || Y >= this.h ? -1 : this.buf[Y * this.w + X]; }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d')!, im = g.createImageData(this.w, this.h), d = new Uint32Array(im.data.buffer);
    this.buf.forEach((v, i) => { if (v >= 0) d[i] = (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0; }); g.putImageData(im, 0, 0); return c;
  }
}

// ---------------------------------------------------------------- colours
// One palette for all growing things: greens a step darker and cooler than
// the lawn they stand on, so a tree sits in the field instead of shining out.
const SNOW = ramp(0x7f9abc, 0xabc1d8, 0xcfdeeb, 0xe9f1f7, 0xfbfdff);
type Four = [Ramp, Ramp, Ramp, Ramp | null];
const LEAF: Record<string, Four> = {
  oak: [ramp(0x2b5230, 0x3f7436, 0x5f963e, 0x88b84a, 0xb6d66a), ramp(0x1f4632, 0x2f6636, 0x47863a, 0x6ba842, 0x9ac85a), ramp(0x52301f, 0x824c22, 0xac6e2a, 0xcf963a, 0xe8bc5c), null],
  maple: [ramp(0x33562c, 0x4d7c36, 0x70a040, 0x98c050, 0xc2dc72), ramp(0x244c30, 0x387036, 0x54923c, 0x7ab246, 0xa8d060), ramp(0x521e26, 0x86302a, 0xb84c30, 0xda763c, 0xf0a458), null],
  birch: [ramp(0x466828, 0x688c36, 0x90b044, 0xb8ce5a, 0xdce68a), ramp(0x36602e, 0x528238, 0x78a644, 0xa0c454, 0xc8de76), ramp(0x74501c, 0xa47a24, 0xcca032, 0xe8c450, 0xf8e080), null],
  willow: [ramp(0x3c6230, 0x588438, 0x7ca446, 0xa4c25a, 0xcadc80), ramp(0x2c5434, 0x44763a, 0x629444, 0x86b252, 0xaece6e), ramp(0x645022, 0x8c762c, 0xb49c3c, 0xd4bc58, 0xeadc84), null],
  cherry: [ramp(0x944e70, 0xc27092, 0xe29ab0, 0xf4c2d0, 0xfde6ea), ramp(0x244c30, 0x386e38, 0x528c3e, 0x74aa4a, 0xa0c862), ramp(0x622a24, 0x92462a, 0xbe6a34, 0xda9044, 0xeeb866), null],
  fruit: [ramp(0x2c5830, 0x447a38, 0x669a40, 0x8eb84e, 0xb8d470), ramp(0x225032, 0x367038, 0x50903c, 0x74ae46, 0xa0cc5e), ramp(0x5e321c, 0x8e5424, 0xb67c30, 0xd4a446, 0xe8c86c), null],
  ancient: [ramp(0x244e30, 0x376e36, 0x528c3c, 0x78ac48, 0xa4cc64), ramp(0x1b4230, 0x2a5e34, 0x3f7c38, 0x609c40, 0x8cbe56), ramp(0x4c2c1e, 0x764622, 0x9e682a, 0xc09038, 0xdab658), null],
  pine: [ramp(0x173a32, 0x22543a, 0x327040, 0x4a8c48, 0x70ac58), ramp(0x17382f, 0x215038, 0x306a3e, 0x468646, 0x6aa454), ramp(0x18362c, 0x264e36, 0x38663a, 0x507e42, 0x709a50), ramp(0x18343a, 0x244c4a, 0x346450, 0x4a7c5c, 0x6a9670)],
  jungle: [ramp(0x163f33, 0x1f5a39, 0x32783d, 0x559a45, 0x86bd58), ramp(0x163f33, 0x1f5a39, 0x32783d, 0x559a45, 0x86bd58), ramp(0x163f33, 0x1f5a39, 0x32783d, 0x559a45, 0x86bd58), ramp(0x163f33, 0x1f5a39, 0x32783d, 0x559a45, 0x86bd58)], liana: [ramp(0x24502c, 0x3a7034, 0x5a923c, 0x83b24a, 0xb0cf66), ramp(0x24502c, 0x3a7034, 0x5a923c, 0x83b24a, 0xb0cf66), ramp(0x24502c, 0x3a7034, 0x5a923c, 0x83b24a, 0xb0cf66), ramp(0x24502c, 0x3a7034, 0x5a923c, 0x83b24a, 0xb0cf66)],
  shrub: [ramp(0x2a5230, 0x407436, 0x5e943e, 0x84b44c, 0xb0d068), ramp(0x204a30, 0x326a36, 0x4a883c, 0x6ca646, 0x98c65e), ramp(0x543822, 0x7e5a26, 0xa67e30, 0xc6a246, 0xdec468), ramp(0x244644, 0x365c50, 0x4c745c, 0x688e6e, 0x8caa88)],
};
Object.assign(LEAF, {
  // round 15: more kinds, so a wood is a company and not one tree repeated
  elm: [ramp(0x2f5a34, 0x47803c, 0x6aa244, 0x92c050, 0xbedc74), ramp(0x234c36, 0x35703c, 0x509042, 0x74b04a, 0xa2ce64), ramp(0x5e4a1c, 0x8c7026, 0xb89634, 0xd8b84c, 0xeed67c), null],
  poplar: [ramp(0x41642c, 0x5f8a38, 0x86ae46, 0xaecc5c, 0xd4e488), ramp(0x2c5a34, 0x437c3e, 0x639c48, 0x8cba56, 0xb8d878), ramp(0x6c4a18, 0xa07222, 0xcc9a2e, 0xe8c048, 0xf8de80), null],
  hazel: [ramp(0x3c6030, 0x588438, 0x7ca644, 0xa4c456, 0xcce07e), ramp(0x2c5432, 0x427638, 0x5e9640, 0x84b24c, 0xb0cc68), ramp(0x5c3c1c, 0x885a24, 0xb27e2e, 0xd0a240, 0xe6c66a), null],
  larch: [ramp(0x2c5834, 0x467c3e, 0x6ea44c, 0x9ac862, 0xcce68c), ramp(0x1e4a32, 0x30683c, 0x4c8c46, 0x76b256, 0xaed478), ramp(0x6a4418, 0x9a6a20, 0xc6922c, 0xe2b644, 0xf4d878), null],
  cedar: [ramp(0x1c4240, 0x2a5c4c, 0x3e7858, 0x5a9468, 0x82b484), ramp(0x1a3e3c, 0x285848, 0x3a7252, 0x548e62, 0x7cae7e), ramp(0x1e3e38, 0x2e5644, 0x42704e, 0x5c8a5e, 0x82a878), ramp(0x1e3a42, 0x2c5452, 0x406e60, 0x5a8a70, 0x80a88a)],
  holly: [ramp(0x1c4630, 0x2a6236, 0x3e7e3c, 0x5c9c48, 0x8abe64), ramp(0x18402e, 0x245a34, 0x36763a, 0x529244, 0x7eb45e), ramp(0x1e402c, 0x2c5a32, 0x407438, 0x5c9044, 0x86ae5e), ramp(0x1e3e38, 0x2c5642, 0x40704c, 0x5c8c5c, 0x86ac7c)],
});
const EVER = new Set(['cedar', 'holly']);
const BARK: Record<string, Ramp> = {
  oak: ramp(0x34261f, 0x503a2c, 0x6e523c, 0x8c6d50, 0xac8d6a), maple: ramp(0x3a2a24, 0x584034, 0x785a46, 0x98775c, 0xb89a7a),
  birch: ramp(0x5c5a56, 0x8f8c84, 0xbcb8ac, 0xdcd8ca, 0xf2efe4), pine: ramp(0x36241c, 0x543828, 0x745038, 0x946c4c, 0xb28c66),
  willow: ramp(0x3a3024, 0x584a34, 0x766648, 0x968660, 0xb6a87e), cherry: ramp(0x3a2428, 0x583a3a, 0x78524c, 0x986e62, 0xb8907e),
  fruit: ramp(0x3a2a20, 0x5a422e, 0x7c5e40, 0x9e7e56, 0xc0a074), ancient: ramp(0x2e2620, 0x4a3e30, 0x685844, 0x887660, 0xaa9a80),
  jungle: ramp(0x3e3a34, 0x5e574c, 0x827866, 0xa39884, 0xc4baa2), liana: ramp(0x3a3024, 0x5a4a34, 0x7c684a, 0x9e8862, 0xbca882),
  elm: ramp(0x35302a, 0x524a3e, 0x716656, 0x908470, 0xb0a48c), poplar: ramp(0x444238, 0x68665a, 0x8c897a, 0xaeab9a, 0xceccba), hazel: ramp(0x3a2c20, 0x5a4632, 0x7a6248, 0x9a8060, 0xbaa07c),
  larch: ramp(0x3a2820, 0x5a3e30, 0x7c5844, 0x9c745a, 0xba9474), cedar: ramp(0x3c241c, 0x5e3a2c, 0x80523c, 0xa06e50, 0xbe9070), holly: ramp(0x34302a, 0x50493f, 0x6e665a, 0x8e8576, 0xaca494),
  dead: ramp(0x3c3630, 0x5c544a, 0x7e7466, 0xa09686, 0xc2baa8), palm: ramp(0x46321f, 0x6a4e30, 0x8c6c46, 0xae8e60, 0xcfb284),
};

// ------------------------------------------------------------- structure
type Mass = [x: number, y: number, rx: number, ry: number];
type Growth = { h: number; w: number; lean: number; m: Mass[]; roots?: number; open?: boolean };
/** A limb: tapered, bent, round in the light, its bark in long streaks. */
function limb(p: Leafy, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, bend: number, R: Ramp, seed: number) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.ceil(L * 1.6), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  for (let i = 0; i <= n; i++) {
    const t = i / n, b = Math.sin(t * Math.PI) * bend, cx = x0 + (x1 - x0) * t + nx * b, cy = y0 + (y1 - y0) * t + ny * b, w = Math.max(0.5, (w0 + (w1 - w0) * t) / 2);
    const steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
    for (let q = -Math.ceil(w); q <= Math.ceil(w); q++) {
      if (Math.abs(q) > w) continue;
      const u = q / Math.max(1, w), X = steep ? cx + q : cx, Y = steep ? cy : cy + q, streak = w > 3 && rnd(Math.round(q + 40), Math.floor((t * L) / 13), seed) > 0.84;
      const k = u < -0.55 ? 3 : u < 0.1 ? (w > 3 && u < -0.2 ? 4 : 3) : u < 0.6 ? 2 : 1;
      p.set(X, Y, R[Math.max(0, w < 1 ? 2 - (steep ? 0 : 1) : k - (streak ? 1 : 0))]);
    }
  }
}
/** Trunk and roots. The roots spread over the ground toward the viewer too,
 * so the foot is a shape on the ground and not a cut-off post. */
function bole(p: Leafy, G: Growth, R: Ramp, seed: number) {
  const n = G.roots ?? 5;
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (k / (n - 1)) + (rnd(k, seed, 3) - 0.5) * 0.4, l = G.w * (0.75 + rnd(k, seed, 4) * 0.55) + 1.5, x = Math.cos(a) * l * 1.15, y = Math.sin(a) * l * 0.42 - 0.5;
    limb(p, Math.cos(a) * G.w * 0.22, -G.w * 0.5, x, y, G.w * 0.46, 1, (rnd(k, seed, 5) - 0.5) * 2, R, seed + k);
  }
  // the trunk itself: a gentle double bend, widest at the foot
  const L = G.h, w = G.w;
  for (let y = 0; y <= L; y++) {
    const t = y / L, cx = G.lean * t * t + Math.sin(t * 3.1 + seed) * w * 0.1, f = w * (1 - t * 0.32) / 2 + Math.max(0, 1 - y / (w * 0.7)) * w * 0.16;
    for (let q = -Math.ceil(f); q <= f; q++) {
      if (Math.abs(q) > f) continue;
      const u = q / f, st = w > 5 && Math.abs(u) < 0.75 && rnd(Math.round(q * 0.6 + 60), Math.floor(y / 11 + rnd(Math.round(q * 0.6) + 60, 1) * 2), seed) > 0.8;
      const k = u < -0.78 ? 2 : u < -0.2 ? 4 : u < 0.3 ? 3 : u < 0.74 ? 2 : 0;
      p.set(cx + q, -y, R[Math.max(0, k - (st ? 1 : 0) - (t > 0.8 ? 1 : 0))]);
    }
  }
}
/** The limbs that carry the leaf masses, with twigs fanning through them. */
function limbs(p: Leafy, G: Growth, R: Ramp, seed: number, bare: boolean, snow: boolean) {
  const tx = G.lean, ty = -G.h;
  G.m.forEach(([x, y, rx, ry], i) => {
    if (i === 0 && G.m.length > 4) return; // the back mass hangs on the others' limbs
    const from = 0.62 + 0.38 * Math.min(1, rnd(i, seed, 8) + 0.3), fx = tx * from * from, fy = ty * from, X = x + (tx - x) * 0.12, Y = y + ry * 0.35;
    if (Y > fy + 6) return;
    limb(p, fx, fy, X, Y, G.w * 0.5, Math.max(1.4, G.w * 0.2), (x < fx ? 1 : -1) * 3, R, seed + i);
    if (!bare) return;
    // twigs: forks off forks, reaching out and up through where the leaves were
    const twig = (x0: number, y0: number, a: number, l: number, w: number, d: number) => {
      const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l * 0.9; limb(p, x0, y0, x1, y1, w, Math.max(0.8, w * 0.55), (rnd(d, Math.round(x0), seed) - 0.5) * 2.4, R, seed + d);
      if (d < 1) return;
      const c = d > 1 ? 3 : 2; for (let k = 0; k < c; k++) twig(x0 + (x1 - x0) * (0.55 + k * 0.22), y0 + (y1 - y0) * (0.55 + k * 0.22), a + (k - (c - 1) / 2) * 0.72 + (rnd(k, d, Math.round(x1) + seed) - 0.5) * 0.5, l * 0.64, w * 0.6, d - 1);
    };
    const out = Math.atan2(y - ry * 0.4 - fy, x - fx); for (const k of [-0.62, 0, 0.62]) twig(X, Y, out + k, (rx + ry) * 0.42, 1.8, 2);
  });
  if (snow) { // it lies along the tops of limbs, thick where they are level
    const add: [number, number, number][] = [];
    for (let y = -p.oy + 2; y < 0; y++) for (let x = -p.ox; x < p.w - p.ox; x++) if (p.at(x, y) >= 0 && p.at(x, y - 1) < 0) { const flat = (p.at(x - 1, y) >= 0 ? 1 : 0) + (p.at(x + 1, y) >= 0 ? 1 : 0), n = rnd(x >> 2, y >> 2, seed); if (flat && n < 0.34 + flat * 0.2) { add.push([x, y, SNOW[rnd(x, y) > 0.5 ? 3 : 2]]); if (flat === 2 && n < 0.3) add.push([x, y - 1, SNOW[4]]); } }
    for (const [x, y, c] of add) p.set(x, y, c);
  }
}

// ---------------------------------------------------------------- leaves
// Round 12: a crown is a few clear masses, and a mass is made of tufts: one
// small bunch of leaves each, light above, its own tone, dark points below,
// laid from the hem upward so that every row laps over the one beneath.
// Nothing smaller than a tuft is ever strewn about. Two hands of drawing
// share the same limbs and masses: 'plain' (large tufts, three tones) and
// 'fine' (smaller tufts, a fourth tone and a few single lit leaves).
export type Hand = 'plain' | 'fine';
let hand: Hand = 'fine';
export const treeHand = () => hand;
export function setTreeHand(h: Hand) { if (h !== hand) { hand = h; cache.clear(); } }
type Stamp = string[];
// a: lit edge, b: body, c: the dark under it, d: the gap between points
const TUFT: Record<'broad' | 'small' | 'maple', Record<Hand, Stamp[]>> = {
  broad: {
    plain: [['....aaa....', '..aaaaabb..', '.aaaabbbbb.', 'aaabbbbbbbb', 'abbbbbbbbbc', 'bbbbbbbbbbc', 'cbbbcbbbbcc', '.cbbccbbcc.', '..cc..cc...'], ['...aaaa....', '.aaaaabbb..', 'aaaabbbbbb.', 'aabbbbbbbbb', 'bbbbbbbbbbb', 'cbbbbbbbbbc', 'ccbbbcbbbc.', '.ccbccbbcc.', '...cc..c...']],
    fine: [['..aaa..', '.aabbb.', 'aabbbbb', 'bbbbbbc', 'cbbcbbc', '.cc.cc.'], ['...aa..', '.aaabb.', 'abbbbbb', 'bbbbbbc', '.cbbcbc', '..c.cc.'], ['..aa...', '.aabbb.', 'aabbbbc', 'bbbbbbc', 'cbcbbc.', '.c..c..']],
  },
  small: {
    plain: [['.aaa..', 'aabbb.', 'abbbbb', 'bbbbbc', 'cbbcbc', '.cc.c.'], ['..aaa.', '.aabbb', 'abbbbb', 'bbbbbc', '.cbcbc', '..c.c.']],
    fine: [['.aa..', 'aabb.', 'abbbc', 'cbbc.', '.c.c.'], ['..aa.', '.abbb', 'abbbc', 'bbcbc', '.c...']],
  },
  maple: {
    plain: [['...aa....', 'a.aaab.b.', 'aaabbbbb.', '.abbbbbbb', 'abbbbbbc.', 'bcbbcbbcc', '..cc..c..'], ['..a..a...', '.aaaabb..', 'aabbbbbbb', '.bbbbbbb.', 'cbbbbbcbc', '.cbc.cbc.', '..c...c..']],
    fine: [['...a...', 'a.aab.b', '.abbbb.', 'abbbbbc', '.cbcbc.', '..c..c.'], ['..a....', '.aab.b.', 'abbbbb.', '.bbbbbc', 'cbcbbc.', '.c..c..']],
  },
};
const cutOf: Record<string, keyof typeof TUFT> = { oak: 'broad', ancient: 'broad', maple: 'maple', birch: 'small', fruit: 'small', cherry: 'small', shrub: 'small', willow: 'small', poplar: 'small', hazel: 'small', larch: 'small', cedar: 'small', holly: 'small', elm: 'broad' };
type Crown = { R: Ramp; leaf: string; gap: number; seed: number; snow?: boolean; shift?: number; second?: Ramp };
export function leaves(p: Leafy, M: Mass[], o: Crown) {
  let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9; for (const [x, y, rx, ry] of M) { X0 = Math.min(X0, x - rx); X1 = Math.max(X1, x + rx); Y0 = Math.min(Y0, y - ry); Y1 = Math.max(Y1, y + ry); }
  const small = X1 - X0 < 40, T = TUFT[small ? 'small' : cutOf[o.leaf] ?? 'broad'][small ? 'fine' : hand], CX = (X0 + X1) / 2, CY = (Y0 + Y1) / 2, WX = (X1 - X0) / 2, WY = (Y1 - Y0) / 2, W = T[0][0].length, H = T[0].length, S = W - 2, V = H - 2.4;
  // which tone a painted pixel has, so shade can step it down
  const tone = new Map<number, [Ramp, number]>(); for (const R of [o.R, o.second, o.snow ? SNOW : undefined]) if (R) R.forEach((c, i) => { if (!tone.has(c)) tone.set(c, [R, i]); });
  M.forEach(([cx, cy, rx, ry], mi) => {
    const sw = o.shift && (mi * 7 + o.seed) % 3 === o.shift - 1 ? 1 : 0, R0 = o.second && rnd(mi, o.seed, 61) < 0.36 ? o.second : o.R;
    // it throws its shade on the masses behind and below it
    if (mi) for (let y = -ry - 1; y <= ry + 5; y++) for (let x = -rx - 2; x <= rx + 4; x++) if (((x - 1.5) / (rx + 2)) ** 2 + ((y - 3) / (ry + 1.5)) ** 2 < 1) { const c = p.at(cx + x, cy + y), t = tone.get(c); if (t) p.set(cx + x, cy + y, t[0][Math.max(0, t[1] - 1 - (y > ry * 0.5 ? 1 : 0))]); }
    // its body, then the tufts, the hem first
    for (let y = -ry * 0.86; y <= ry * 0.8; y++) for (let x = -rx * 0.86; x <= rx * 0.86; x++) if ((x / rx) ** 2 + (y / ry) ** 2 < 0.7) p.set(cx + x + sw, cy + y, R0[1]);
    const n = Math.ceil(ry / V), m = Math.ceil(rx / S) + 1;
    for (let gy = n; gy >= -n; gy--) for (let gx = -m; gx <= m; gx++) {
      const x = (gx + (gy & 1) * 0.5) * S + Math.round((rnd(gx + 50, gy + 50, mi * 31 + o.seed) - 0.5) * 2.4), y = gy * V + Math.round((rnd(gy + 50, gx + 50, mi * 17 + o.seed) - 0.5) * 1.6), u = x / rx, v = y / ry, e = u * u + v * v;
      if (e > 0.8 + rnd(gx + 90, gy, mi + o.seed) * 0.2 || (e > 0.42 && rnd(gx + 20, gy + 70, mi * 5 + o.seed) < o.gap)) continue;
      const wx = cx + x, wy = cy + y, l = 0.62 - v * 0.62 - u * 0.3 - ((wy - CY) / WY) * 0.34 - ((wx - CX) / WX) * 0.2;
      let k = l > 0.6 ? 3 : l > 0.02 ? 2 : 1; for (let q = mi + 1; q < M.length && k > 0; q++) { const [a, b, c, d] = M[q]; if (((wx - 2 - a) / (c + 1)) ** 2 + ((wy - 5 - b) / d) ** 2 < 1 && wy > b) k--; }
      const white = !!o.snow && k > 1 && v < 0.2, R = white ? SNOW : R0, st = T[Math.floor(rnd(gx, gy, mi + o.seed) * T.length)], K = white ? k : k, X = Math.round(wx) + sw - (W >> 1), Y = Math.round(wy) - (H >> 1);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = st[j][i]; if (c !== '.') p.set(X + i, Y + j, R[c === 'a' ? Math.min(4, K + 1) : c === 'b' ? K : c === 'c' ? Math.max(0, K - 1) : 0]); }
    }
  });
  // one quiet dark line under the crown and on its shaded side
  const rim: [number, number][] = [];
  for (let y = Math.floor(Y0 - 6); y <= Y1 + 6; y++) for (let x = Math.floor(X0 - 7); x <= X1 + 7; x++) if (tone.has(p.at(x, y)) && (!tone.has(p.at(x, y + 1)) || !tone.has(p.at(x + 1, y)))) rim.push([x, y]);
  for (const [x, y] of rim) p.set(x, y, o.R[0]);
}

// -------------------------------------------------------------- the kinds
const GROW: Record<string, Growth[]> = {
  // broad and uneven, low limbs spread wide
  oak: [
    { h: 30, w: 9, lean: 2, m: [[-24, -40, 14, 9], [22, -44, 15, 10], [-9, -50, 19, 12], [13, -58, 17, 11], [-14, -66, 16, 10], [3, -74, 13, 9]] },
    { h: 26, w: 9, lean: -4, roots: 4, m: [[25, -38, 15, 9], [-27, -46, 14, 10], [4, -46, 20, 11], [-14, -58, 18, 11], [17, -57, 15, 10], [-3, -68, 15, 9]] },
    { h: 38, w: 7, lean: 5, roots: 3, open: true, m: [[-19, -46, 12, 7], [22, -52, 13, 8], [-2, -58, 16, 9], [17, -70, 13, 8], [-9, -74, 14, 9], [5, -86, 11, 8]] },
    { h: 22, w: 12, lean: 0, roots: 6, m: [[-28, -36, 13, 8], [-8, -42, 17, 10], [24, -40, 17, 10], [-20, -54, 15, 10], [8, -56, 19, 11], [-5, -65, 13, 8]] },
  ],
  // storeys of leaves with air between them
  maple: [
    { h: 32, w: 8, lean: -2, roots: 4, m: [[-20, -40, 14, 7], [17, -43, 15, 7], [-2, -52, 21, 8], [-13, -63, 14, 7], [11, -66, 15, 8], [-1, -77, 11, 8]] },
    { h: 32, w: 6, lean: 4, roots: 3, open: true, m: [[24, -38, 13, 7], [-15, -44, 17, 8], [14, -52, 17, 8], [-7, -61, 18, 8], [13, -70, 12, 7], [2, -80, 9, 7]] },
    { h: 38, w: 7, lean: 1, m: [[-15, -46, 13, 7], [14, -52, 13, 7], [-6, -60, 17, 8], [10, -71, 13, 8], [-6, -80, 12, 8], [2, -90, 7, 6]] },
  ],
  birch: [
    { h: 50, w: 4.6, lean: 3, roots: 3, m: [[-11, -46, 9, 7], [13, -52, 10, 7], [-3, -60, 13, 8], [9, -70, 10, 8], [0, -79, 9, 8]] },
    { h: 56, w: 4, lean: -5, roots: 3, open: true, m: [[9, -48, 8, 6], [-14, -56, 9, 7], [1, -62, 11, 7], [-10, -72, 10, 8], [-3, -84, 8, 8]] },
    { h: 46, w: 5, lean: 0, roots: 4, m: [[-14, -42, 9, 6], [15, -45, 9, 6], [-6, -54, 12, 8], [10, -60, 11, 7], [-2, -70, 11, 8], [4, -80, 7, 6]] },
  ],
  cherry: [
    { h: 22, w: 8, lean: 5, m: [[-22, -34, 14, 8], [24, -36, 15, 9], [0, -42, 18, 9], [-13, -52, 16, 9], [14, -53, 15, 9], [2, -61, 12, 7]] },
    { h: 26, w: 6, lean: -6, roots: 4, open: true, m: [[-29, -40, 13, 8], [17, -36, 13, 7], [-9, -46, 17, 9], [13, -50, 14, 8], [-19, -56, 13, 8], [-3, -62, 13, 8]] },
    { h: 20, w: 9, lean: 2, m: [[27, -30, 13, 7], [-25, -32, 13, 7], [11, -42, 17, 9], [-14, -45, 16, 9], [2, -56, 15, 8]] },
  ],
  // the rainforest's own: a tall pale stem on wings of root, the crown a
  // wide flat table high up (round 14)
  jungle: [
    { h: 52, w: 11, lean: 3, roots: 7, m: [[-32, -52, 17, 8], [31, -55, 18, 8], [0, -58, 23, 10], [-20, -68, 18, 9], [19, -70, 19, 9], [1, -80, 17, 8]] },
    { h: 60, w: 10, lean: -5, roots: 6, m: [[34, -58, 15, 8], [-34, -62, 16, 8], [6, -64, 22, 10], [-16, -72, 20, 9], [16, -80, 17, 8], [-6, -88, 13, 7]] },
    { h: 46, w: 14, lean: 0, roots: 8, open: true, m: [[-36, -46, 15, 8], [36, -50, 15, 8], [-10, -54, 21, 9], [17, -60, 20, 9], [-24, -66, 17, 8], [3, -74, 19, 9]] },
  ],
  liana: [
    { h: 44, w: 6, lean: 4, roots: 4, m: [[-14, -44, 12, 7], [17, -48, 12, 7], [0, -56, 15, 8], [6, -67, 11, 7]] },
    { h: 50, w: 5.5, lean: -4, roots: 4, open: true, m: [[14, -46, 11, 7], [-16, -52, 12, 7], [-2, -62, 14, 8], [8, -72, 9, 6]] },
  ],
  // pruned low and open in the middle, for picking
  fruit: [
    { h: 17, w: 6.5, lean: 1, roots: 4, m: [[-14, -26, 11, 8], [14, -28, 11, 8], [0, -34, 14, 9], [-8, -44, 11, 8], [9, -45, 10, 7]] },
    { h: 15, w: 7, lean: -3, roots: 4, m: [[13, -23, 11, 7], [-17, -28, 11, 8], [2, -33, 14, 9], [-9, -41, 12, 8], [8, -47, 8, 6]] },
    { h: 19, w: 6, lean: 3, roots: 4, m: [[-13, -28, 10, 7], [16, -32, 10, 8], [-1, -37, 13, 9], [10, -46, 10, 7], [-5, -49, 9, 7]] },
  ],
  ancient: [
    { h: 34, w: 22, lean: 3, roots: 7, m: [[-44, -46, 17, 10], [42, -50, 18, 11], [-20, -52, 22, 12], [21, -60, 22, 13], [-36, -66, 18, 11], [0, -70, 25, 14], [31, -78, 17, 11], [-17, -84, 20, 12], [11, -92, 18, 10]] },
    { h: 30, w: 24, lean: -5, roots: 7, m: [[46, -42, 16, 9], [-46, -52, 17, 11], [14, -52, 24, 12], [-22, -60, 23, 13], [36, -62, 18, 11], [4, -74, 24, 13], [-32, -78, 16, 10], [20, -86, 17, 10], [-8, -92, 16, 9]] },
    { h: 38, w: 20, lean: 6, roots: 6, m: [[-32, -50, 18, 10], [38, -54, 16, 11], [0, -62, 24, 13], [-25, -72, 19, 12], [27, -76, 20, 12], [2, -88, 22, 12], [-13, -100, 15, 9], [18, -100, 12, 8]] },
  ],
};
// round 15: a tall vase, a column, a many-stemmed bush, two more conifers
// and a small dark evergreen for the middle storey
const cone = (n: number, W: number, foot: number, step: number, lean: number, flat: number): Mass[] => { const o: Mass[] = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = W * (1 - t * 0.84), y = -foot - i * step, c = lean * t; if (w > 9) o.push([c - w * 0.56, y + 2, w * 0.56, flat], [c + w * 0.56, y + 2.5, w * 0.56, flat]); o.push([c, y - 1, w * 0.62, flat + 1]); } return o; };
Object.assign(GROW, {
  elm: [
    { h: 34, w: 8, lean: 2, roots: 5, m: [[-15, -48, 13, 9], [16, -50, 13, 9], [-24, -62, 14, 9], [24, -64, 14, 9], [0, -62, 17, 10], [-13, -76, 15, 9], [13, -78, 15, 9], [0, -88, 13, 7]] },
    { h: 40, w: 7, lean: -3, roots: 4, open: true, m: [[14, -52, 11, 8], [-18, -56, 12, 8], [20, -68, 14, 8], [-3, -66, 16, 9], [-20, -76, 13, 8], [10, -84, 14, 8], [-6, -92, 11, 7]] },
  ],
  poplar: [
    { h: 26, w: 6, lean: 1, roots: 4, open: true, m: [[-4, -28, 9, 8], [5, -36, 10, 9], [-4, -46, 11, 9], [4, -56, 11, 9], [-3, -67, 10, 9], [2, -78, 9, 8], [0, -90, 7, 8]] },
    { h: 24, w: 5.4, lean: -2, roots: 3, open: true, m: [[4, -26, 8, 7], [-4, -35, 10, 8], [3, -45, 10, 8], [-3, -55, 10, 8], [1, -66, 9, 8], [-2, -77, 7, 8]] },
    { h: 30, w: 6, lean: 2, roots: 4, open: true, m: [[5, -34, 9, 8], [-5, -42, 11, 9], [5, -52, 12, 9], [-4, -63, 12, 9], [3, -74, 11, 9], [-1, -85, 10, 8], [1, -97, 7, 8]] },
  ],
  hazel: [
    { h: 14, w: 4, lean: 3, roots: 5, m: [[-15, -22, 11, 7], [14, -24, 11, 7], [0, -30, 14, 8], [-9, -39, 10, 7], [9, -41, 10, 7]] },
    { h: 16, w: 3.6, lean: -4, roots: 5, open: true, m: [[16, -20, 9, 6], [-17, -26, 11, 7], [3, -30, 13, 8], [-7, -41, 11, 7], [11, -39, 9, 6]] },
  ],
  larch: [
    { h: 74, w: 6, lean: 1, roots: 4, open: true, m: cone(7, 21, 20, 11, 1, 5) },
    { h: 62, w: 5.4, lean: -2, roots: 4, open: true, m: cone(6, 19, 18, 11, -2, 5) },
    { h: 86, w: 6.6, lean: 3, roots: 4, open: true, m: cone(8, 20, 26, 11, 3, 5) },
  ],
  cedar: [
    { h: 62, w: 10, lean: 2, roots: 6, open: true, m: [[-22, -34, 17, 5], [24, -38, 17, 5], [0, -40, 18, 6], [-20, -52, 16, 5], [19, -56, 16, 5], [-1, -58, 16, 6], [-11, -70, 14, 5], [11, -73, 13, 5], [0, -84, 12, 5]] },
    { h: 54, w: 9, lean: -4, roots: 5, open: true, m: [[26, -32, 16, 5], [-24, -38, 17, 5], [2, -42, 18, 6], [18, -52, 15, 5], [-17, -56, 15, 5], [-3, -66, 15, 5], [-4, -76, 9, 5]] },
  ],
  holly: [
    { h: 10, w: 4.4, lean: 1, roots: 3, m: [[-8, -16, 9, 7], [8, -17, 9, 7], [0, -25, 11, 8], [-3, -35, 8, 7], [2, -43, 5, 5]] },
    { h: 9, w: 4, lean: -1, roots: 3, m: [[-9, -13, 8, 6], [8, -14, 9, 6], [-1, -21, 10, 7], [1, -30, 7, 6]] },
  ],
});
// Seen from above and in front, as the houses are: the crown comes down over
// the trunk and shows its depth, and a back mass fills what the limbs leave.
const DROP: Record<string, [drop: number, tall: number]> = { oak: [7, 1.42], maple: [7, 1.6], birch: [8, 1.45], cherry: [6, 1.45], fruit: [3, 1.35], jungle: [7, 1.5], liana: [6, 1.45], ancient: [8, 1.34], elm: [7, 1.4], poplar: [6, 1.2], hazel: [4, 1.35], larch: [4, 1.25], cedar: [6, 1.3], holly: [3, 1.2] };
for (const [k, [d, tall]] of Object.entries(DROP)) for (const G of GROW[k]) {
  G.m = G.m.map(([x, y, rx, ry]) => [x * 0.94, y + d, rx * 1.02, ry * tall] as Mass);
  const ys = G.m.map((m) => m[1]), xs = G.m.map((m) => m[0]), cy = (Math.min(...ys) + Math.max(...ys)) / 2, w = (Math.max(...xs) - Math.min(...xs)) / 2;
  if (!G.open) G.m.unshift([(Math.min(...xs) + Math.max(...xs)) / 2, cy + 2, w * 0.82, (Math.max(...ys) - Math.min(...ys)) * 0.5 + 4]);
}
// Every kind gets further growths of its own: turned the other way, taller or
// squatter, a mass shifted here and one lost there. The hand-made ones come
// first, so whatever was set by hand stands as it was set.
const MORE: Record<string, number> = { oak: 11, maple: 9, birch: 9, cherry: 6, jungle: 9, liana: 6, elm: 7, poplar: 6, hazel: 7, larch: 8, cedar: 6, holly: 5 };
for (const [k, n] of Object.entries(MORE)) { const base = GROW[k].length; for (let i = base; i < n; i++) {
  const G = GROW[k][i % base], f = (i / base | 0) & 1 ? -1 : 1, q = (a: number) => rnd(i * 7 + a, k.length * 13 + k.charCodeAt(0), 77), sx = 0.84 + q(1) * 0.3, sy = 0.82 + q(2) * 0.34, thin = G.m.length > 5 ? 2 + Math.floor(q(3) * (G.m.length - 3)) : -1;
  GROW[k].push({ ...G, h: Math.round(G.h * sy), w: G.w * (0.86 + q(4) * 0.3), lean: G.lean * f + (q(5) - 0.5) * 4, roots: 3 + Math.floor(q(6) * 4), m: G.m.filter((_, j) => j !== thin || k === 'poplar' || k === 'larch').map(([x, y, rx, ry], j) => [(x * f + (q(20 + j) - 0.5) * (k === 'poplar' || k === 'larch' ? 2 : 7)) * sx, (y + (q(40 + j) - 0.5) * 5) * sy, rx * (0.9 + q(60 + j) * 0.2) * Math.sqrt(sx), ry * (0.92 + q(80 + j) * 0.18)] as Mass) });
} }
/** No two of a kind are the same green: a little sun or a little blue, and in
 * autumn some turn late. */
const hue = new Map<string, Ramp>();
function shadeOf(kind: string, v: number, season: number): Ramp | null {
  const R = LEAF[kind][season]; if (!R || kind === 'cherry' && season === 0) return R; const n = (v * 5 + kind.length) % 6, key = `${kind}|${season}|${n}`, hit = hue.get(key); if (hit) return hit;
  const [to, f] = [[0, 0], [0xd6d65a, 0.13], [0x1e5a52, 0.15], [0xe8f0a0, 0.1], [0x14402c, 0.16], [0x9ab838, 0.12]][n], S = LEAF[kind][1]!, late = season === 2 && !EVER.has(kind) && kind !== 'pine' ? [0, 0, 0.42, 0, 0, 0.24][n] : 0;
  const mix = (a: number, b: number, t: number) => (Math.round((a >> 16) + ((b >> 16) - (a >> 16)) * t) << 16) | (Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t) << 8) | Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  const out = R.map((c, i) => mix(late ? mix(c, S[i], late) : c, to, (season === 2 && !EVER.has(kind) ? 0.5 : 1) * f * (n === 1 || n === 3 || n === 5 ? 0.25 + i * 0.3 : 1.3 - i * 0.2))) as unknown as Ramp; hue.set(key, out); return out;
}
/** A board just large enough for this growth. */
const board = (G: Growth) => { const X = Math.ceil(Math.max(...G.m.map(([x, , rx]) => Math.abs(x) + rx)) + 10), T = Math.ceil(Math.max(G.h + 8, ...G.m.map(([, y, , ry]) => ry - y + 9))); return new Leafy(X * 2, T + 11, X, T); };
const put = (p: Leafy): { img: HTMLCanvasElement; ox: number; oy: number } => ({ img: p.canvas(), ox: p.ox, oy: p.oy });
/** What a fruit tree carries: the crop's colours. */
export const FRUITS: Record<string, [number, number, number]> = { apple: [0x7c1f24, 0xc23a34, 0xee8a6a], orange: [0x9a4a14, 0xe0842c, 0xf8c068], peach: [0xa4485a, 0xe88a86, 0xfccab0], pomegranate: [0x6c1830, 0xb03450, 0xe07c80], cherry: [0x5a1020, 0xa82438, 0xe86a6c], pear: [0x7a7a24, 0xb8b844, 0xe4e08c], banana: [0x9a7a1c, 0xe4c040, 0xf8e890], mango: [0x9a5a1c, 0xeaa43c, 0xf4d06c] };

/** A broadleaved tree. season 0..3; f is the sway frame (0 still, 1..2). */
function broad(kind: string, v: number, season: number, f: number, fruit?: string) {
  const G = GROW[kind][v % GROW[kind].length], big = kind === 'ancient', p = board(G), seed = v * 13 + kind.length * 7, R = shadeOf(kind, v, season), B = BARK[kind], cold = season === 3 && EVER.has(kind);
  if ((season === 3 && !cold) || !R) { limbs(p, G, B, seed, true, true); bole(p, G, B, seed); if (kind === 'birch') score(p, G, seed); capRoots(p, seed); return put(p); }
  limbs(p, G, B, seed, false, false); bole(p, G, B, seed); if (kind === 'birch') score(p, G, seed);
  if (big && v % 3 === 1) { const cx = 2; for (let y = 8; y < 20; y++) for (let x = -3; x <= 3; x++) if ((x / 3.4) ** 2 + ((y - 14) / 6) ** 2 < 1) p.set(cx + x, -y, x < -1 ? 0x2a2018 : 0x1e1812); for (let k = 0; k < 26; k++) p.set(-9 + rnd(k, 5) * 13, -2 - rnd(k, 6) * 26, 0x5c7a3c); }
  // shade under the crown falls on the trunk
  const hem = Math.max(...G.m.map((m) => (Math.abs(m[0]) < 16 ? m[1] + m[3] : -99))); for (let y = -G.h - 2; y < Math.min(-6, hem + 7); y++) for (let x = -G.w; x < G.w + 4; x++) { const c = p.at(x, y); const i = B.indexOf(c); if (i > 0) p.set(x, y, B[i - 1]); }
  if (kind === 'hazel') for (const [a, l] of [[-0.5, 20], [0.42, 22], [-0.18, 25]]) limb(p, a * 6, 1, a * 30, -l, 3.2, 1.6, a * 4, B, seed + l);
  const gap = kind === 'birch' ? 0.24 : kind === 'larch' ? 0.3 : kind === 'poplar' || kind === 'hazel' ? 0.13 : kind === 'cherry' ? 0.12 : 0.05;
  leaves(p, G.m, { R, leaf: kind, gap: gap + (season === 2 ? 0.2 : season === 0 ? 0.07 : 0), seed, shift: f, snow: cold, second: season === 2 ? LEAF[kind][2] && (kind === 'maple' ? ramp(0x5a2a1c, 0x8c4a24, 0xbc7430, 0xdca048, 0xf2cc78) : kind === 'oak' ? ramp(0x3c3a22, 0x5c5a2a, 0x807a36, 0xa49a48, 0xc8bc68) : undefined) : season === 0 && kind === 'cherry' ? ramp(0x9a5a74, 0xc48296, 0xe4aab6, 0xf4ced4, 0xfff0ee) : undefined });
  if (kind === 'jungle' || kind === 'liana') for (let k = 0; k < (kind === 'liana' ? 9 : 5); k++) { // lianas let down from the hem, leaves in pairs
    const m = G.m[1 + (k % (G.m.length - 1))], x = Math.round(m[0] + (rnd(k, seed, 41) - 0.5) * m[2] * 1.5), y0 = Math.round(m[1] + m[3] * 0.5), l = 10 + rnd(k, seed, 42) * (kind === 'liana' ? 30 : 18);
    if (Math.abs(x) < G.w) continue; for (let y = 0; y < l; y++) { const X = x + Math.round(Math.sin(y * 0.16 + k) * 1.2) + (f === 1 && y > l * 0.5 ? 1 : 0); p.set(X, y0 + y, R[1]); if (y % 4 === 1) p.set(X - 1, y0 + y, R[3]).set(X - 2, y0 + y + 1, R[2]); if (y % 4 === 3) p.set(X + 1, y0 + y, R[2]).set(X + 2, y0 + y + 1, R[1]); }
  }
  // an orchard tree says its stage ("apple:4"): 3 blossom, 4 green, 5 ripe
  const [fk, fs] = (fruit ?? '').split(':'), stage = !fk ? 2 : fs ? +fs : season === 0 ? 3 : 5;
  if (FRUITS[fk] && stage > 3) { const C = stage === 4 ? [0x5a7a2c, 0x86a840, 0xb4cc68] : FRUITS[fk]; for (let k = 0; k < 13; k++) { const m = G.m[k % G.m.length], a = rnd(k, seed, 9) * 6.28, r = 0.35 + rnd(k, seed, 10) * 0.45, x = Math.round(m[0] + Math.cos(a) * m[2] * r), y = Math.round(m[1] + Math.abs(Math.sin(a)) * m[3] * r + 2); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (!((i === 0 || i === 3) && (j === 0 || j === 3))) p.set(x + i, y + j, C[j === 3 || i === 3 ? 0 : i < 2 && j < 2 ? 2 : 1]); p.set(x + 2, y - 1, B[1]); } }
  if (stage === 3) for (let k = 0; k < 60; k++) { const m = G.m[k % G.m.length], a = rnd(k, seed, 19) * 6.28, r = rnd(k, seed, 20) * 0.85, x = m[0] + Math.cos(a) * m[2] * r, y = m[1] + Math.sin(a) * m[3] * r; p.set(x, y, 0xfdf4f0).set(x + 1, y, 0xf6d8dc).set(x, y + 1, 0xe6b4be); }
  foot(p, G, season);
  return put(p);
}
/** The lawn closes round the foot of a tree: a few blades over the roots. */
const BLADE: [number, number][] = [[0x5f9c44, 0x8bc258], [0x4c913f, 0x76b84e], [0x8a803a, 0xb4a850], [0, 0]];
function foot(p: Leafy, G: Growth, season: number) {
  if (season === 3) return; const [d, l] = BLADE[season], w = G.w * 1.5 + 2, s = Math.round(G.w * 7 + G.lean);
  for (let k = 0; k < 5; k++) { const x = Math.round((k / 4 - 0.5) * 2 * w * (0.75 + rnd(k, s) * 0.4)), y = Math.round(1 + (1 - Math.abs(k / 4 - 0.5) * 2) * G.w * 0.26); p.set(x, y, d).set(x, y - 1, d).set(x - 1, y, d).set(x + 1, y, d).set(x - 1, y - 1, l).set(x + 1, y - 2, l).set(x + 2, y, d); }
}
/** Birch bark: short dark scores, uneven, thicker low down. */
function score(p: Leafy, G: Growth, seed: number) { for (let y = 2; y < G.h; y++) if (rnd(y, seed, 2) < 0.3 - (y / G.h) * 0.08) { const t = y / G.h, cx = G.lean * t * t + Math.sin(t * 3.1 + seed) * G.w * 0.1, l = 1 + Math.floor(rnd(y, seed, 6) * 2.4), s = rnd(y, seed, 7) < 0.5 ? -1.6 : 0; for (let i = 0; i < l; i++) if (p.at(cx + s + i, -y) >= 0) p.set(cx + s + i, -y, 0x4a4642); } }
function capRoots(p: Leafy, seed: number) { for (let x = -16; x < 17; x++) for (let y = -6; y < 7; y++) if (p.at(x, y) >= 0 && p.at(x, y - 1) < 0 && rnd(x >> 1, y, seed) < 0.6) p.set(x, y, SNOW[3]); }

/** A pine: storeys of boughs like wide skirts, one over the next, each hem
 * in clear points; the left side in the light, a dark band under each. */
const PINE = [{ h: 98, w: 8, n: 6, W: 28, lean: 1 }, { h: 80, w: 7, n: 5, W: 27, lean: -2 }, { h: 112, w: 8, n: 7, W: 27, lean: 2 }, { h: 90, w: 6, n: 5, W: 21, lean: -2 },
  // slim, squat, half grown, very tall, and one bent by the wind
  { h: 100, w: 6, n: 8, W: 18, lean: 1 }, { h: 68, w: 7, n: 4, W: 29, lean: 2 }, { h: 56, w: 5, n: 4, W: 20, lean: -1 }, { h: 118, w: 9, n: 8, W: 29, lean: -2 }, { h: 86, w: 7, n: 6, W: 23, lean: 7 }, { h: 74, w: 6, n: 6, W: 20, lean: -5 }];
function pine(v: number, season: number, f: number) {
  const P = PINE[v % PINE.length], p = new Leafy(84, 146, 42, 134), R = shadeOf('pine', v, season)!, B = BARK.pine, seed = v * 19 + 5, base = -17 - (v % 2) * 3, plain = hand === 'plain';
  bole(p, { h: P.h * 0.4, w: P.w, lean: P.lean * 0.3, roots: 3 + (v % 3), m: [] }, B, seed);
  const step = (P.h + base) / (P.n + 0.5), pitch = plain ? 7 : 5;
  for (let i = 0; i < P.n; i++) {
    const t = i / P.n, W = Math.round(P.W * (1 - t * 0.8) * (0.94 + rnd(i, seed) * 0.12)), cy = Math.round(base - i * step), cx = P.lean * t + (f && (i + f) % 3 === 0 && i > 1 ? 1 : 0), H = step * 1.75, r = W * 0.24;
    const hem = (x: number) => { const u = Math.min(1, Math.abs(x) / W), k = (((x + 60 + Math.floor(rnd(i, seed, 3) * pitch)) % pitch) + pitch) % pitch, tooth = (1 - Math.abs(k - (pitch - 1) / 2) / ((pitch - 1) / 2)) * (plain ? 4 : 3.4); return r * Math.sqrt(1 - u * u) - 2 + tooth + u * u * 2; };
    const row = (q: number, dark: number) => { // q: 1 the hem, less: a row of points higher up the skirt
      for (let x = -W; x <= W; x++) { const X = x * q, y1 = q === 1 ? hem(x) : -H * (1 - q) * 0.92 + hem(x) * 0.9, y0 = -H + (Math.abs(X) / W) * H * 0.94; for (let y = Math.round(y0); y <= y1; y++) { const u = X / W, d = y1 - y, l = 0.55 - u * 0.75 + (t - 0.4) * 0.25 + (d < 1.2 ? -0.55 : d < 4 ? 0.18 : 0) - (q === 1 ? (d > 6 ? 0.3 : 0) : 0); let k = l > 0.74 ? 3 : l > 0.16 ? 2 : l > -0.36 ? 1 : 0; k = Math.max(0, k - dark); p.set(cx + X, cy + y, R[k]); } }
    };
    if (i) for (let x = -W - 1; x <= W + 1; x++) for (let y = -2; y <= hem(Math.max(-W, Math.min(W, x))) + 4; y++) { const c = R.indexOf(p.at(cx + x, cy + y)); if (c > 0) p.set(cx + x, cy + y, R[Math.max(0, c - 2)]); }
    row(1, 0); if (!plain || W > 14) row(0.6, 0);
    if (season === 3) for (let x = -W; x <= W; x++) { const d = 3.5 + rnd(Math.floor((x + 60) / 4), i, seed) * 4 - (x / W) * 1.6; for (const q of [1, 0.6]) { const y0 = q === 1 ? r * Math.sqrt(1 - (x / W) ** 2) - 3 - d : -H * 0.37 + hem(x) * 0.9 - 2 - d * 0.7; for (let y = 0; y < d; y++) if (p.at(cx + x * q, cy + y0 + y) >= 0) p.set(cx + x * q, cy + y0 + y, SNOW[y < 1 ? 4 : y < d - 1.5 ? (x < W * 0.4 ? 4 : 3) : 2]); } }
  }
  // the leader, and a dark line down the shaded side
  let top = -P.h - 14; while (top < -40 && p.at(P.lean, top) < 0) top++; for (let y = 1; y < 5; y++) p.set(P.lean, top - y, R[y > 3 ? 3 : 2]);
  foot(p, { h: 0, w: P.w, lean: P.lean, m: [] }, season);
  const rim: [number, number][] = []; for (let y = -P.h - 14; y < base + 12; y++) for (let x = -34; x < 35; x++) if (p.at(x, y) >= 0 && B.indexOf(p.at(x, y)) < 0 && (p.at(x + 1, y) < 0 || p.at(x, y + 1) < 0 || B.indexOf(p.at(x, y + 1)) >= 0)) rim.push([x, y]); for (const [x, y] of rim) p.set(x, y, R[0]);
  if (season === 3) capRoots(p, seed); else if (!plain && v % 2 === 0) for (let k = 0; k < 4; k++) { const i = 1 + Math.floor(rnd(k, seed, 30) * (P.n - 3)), x = Math.round((rnd(k, seed, 31) - 0.5) * P.W * (1.2 - i / P.n)), y = Math.round(base - i * step); p.set(x, y, B[3]).set(x, y + 1, B[2]).set(x + 1, y, B[2]).set(x + 1, y + 1, B[1]); }
  return put(p);
}
/** Willow: arching limbs, long withes that hang in uneven curtains. */
const WILLOW: Growth[] = [{ h: 32, w: 10, lean: 4, roots: 6, m: [[-26, -50, 15, 8], [25, -54, 15, 8], [-6, -58, 20, 10], [12, -68, 16, 9], [-10, -70, 13, 8]] }, { h: 28, w: 11, lean: -6, roots: 6, m: [[28, -46, 14, 8], [-28, -52, 16, 9], [4, -56, 20, 10], [-14, -66, 16, 9], [10, -68, 12, 7]] }, { h: 36, w: 9, lean: 2, roots: 5, m: [[-20, -56, 15, 8], [22, -58, 14, 8], [0, -66, 19, 10], [-8, -78, 13, 8]] }];
function willow(v: number, season: number, f: number) {
  const G = WILLOW[v % 3], p = new Leafy(112, 104, 56, 92), R = shadeOf('willow', v, season), B = BARK.willow, seed = v * 23 + 9;
  limbs(p, G, B, seed, season === 3, false);
  const withe = (back: boolean) => { for (const [mi, [cx, cy, rx, ry]] of G.m.entries()) for (let k = -Math.floor(rx); k <= rx; k += back ? 4 : 5) {
    const n = rnd(k + 60, mi, seed + (back ? 1 : 2)); if (n < (back ? 0.12 : 0.3) + (season === 2 ? 0.12 : 0)) continue;
    const e = k / rx, l = Math.round((back ? 30 : 22) * (0.6 + n * 0.6) * (0.75 + 0.4 * Math.abs(e))), y0 = cy + ry * Math.sqrt(Math.max(0, 1 - e * e)) * 0.4;
    for (let y = 0; y < l; y++) { const X = Math.round(cx + k * (1 + y * 0.005) + (f && y > l * 0.4 ? (f === 2 ? -1 : 1) : 0)); if (season === 3) { if (!back) p.set(X, y0 + y, y < 3 ? SNOW[3] : B[2]); continue; }
      const T0 = back ? 0 : 1, w = y > l - 3 ? 1 : y > l - 7 ? 2 : 3; for (let q = 0; q < w; q++) p.set(X + q - 1, y0 + y, R![T0 + (q === 0 && !back ? (y < l * 0.5 ? 2 : 1) : q === 1 ? 1 : 0)]); } } };
  withe(true); bole(p, G, B, seed);
  if (R) leaves(p, G.m, { R, leaf: 'birch', gap: season === 2 ? 0.2 : 0.04, seed, shift: f });
  withe(false); if (season === 3) capRoots(p, seed);
  return put(p);
}
/** Undergrowth, young growth and old wood. */
const SHRUB: Mass[][] = [[[-6, -6, 8, 5], [6, -7, 8, 6], [-1, -12, 8, 6]], [[4, -5, 9, 5], [-6, -8, 7, 6]], [[-10, -5, 7, 5], [9, -5, 8, 5], [0, -8, 9, 6], [-5, -13, 6, 5], [6, -13, 5, 4]], [[0, -5, 7, 5], [3, -10, 5, 5]]];
function shrub(v: number, season: number) {
  const p = new Leafy(42, 30, 21, 24), R = LEAF.shrub[season]!, B = BARK.oak, seed = v * 7 + 3; for (const k of [-4, 0, 4]) limb(p, k * 0.6, 1, k * 1.6, -7, 2, 1, 0.5, B, v + k);
  leaves(p, SHRUB[v % 4], { R, leaf: 'shrub', gap: season === 3 ? 0.12 : 0.03, seed, snow: season === 3 });
  if (v === 0 && season > 0) for (let k = 0; k < 8; k++) p.set(-10 + rnd(k, 2) * 20, -15 + rnd(k, 3) * 11, 0xb8413a);
  if (v === 2 && season < 2) for (let k = 0; k < 10; k++) { const x = -13 + rnd(k, 4) * 26, y = -15 + rnd(k, 5) * 11; p.set(x, y, 0xf4ead8).set(x + 1, y, 0xdccab8); }
  return put(p);
}
function sapling(v: number, season: number) {
  const con = v % 4 === 3, p = new Leafy(34, 46, 17, 41), B = BARK[v % 4 === 1 ? 'birch' : 'maple'], seed = v * 3 + 1;
  if (con) { const R = LEAF.pine[season]!; limb(p, 0, 0, 0, -26, 2.4, 1, 0.5, B, 1); for (let i = 0; i < 4; i++) { const W = 9 - i * 2.1, cy = -7 - i * 7; for (let q = -W; q <= W; q++) for (let n = 0; n < 4; n++) { const x = q + Math.sign(q) * n * 0.3, y = cy + Math.abs(q) * 0.42 + n - 3; p.set(x, y, (season === 3 && n === 0 && rnd(Math.round(q), i) < 0.6 ? SNOW : R)[n === 3 ? 0 : q < 0 ? 3 - (n > 1 ? 1 : 0) : n === 0 ? 2 : 1]); } } return put(p); }
  const G: Growth = [{ h: 17, w: 2.6, lean: 2, roots: 3, m: [[-6, -20, 6, 5], [6, -23, 6, 5], [0, -30, 6, 6]] as Mass[] }, { h: 20, w: 2.2, lean: -2, roots: 3, m: [[5, -20, 5, 4], [-5, -26, 5, 5], [-1, -34, 5, 5]] as Mass[] }, { h: 13, w: 2.8, lean: 1, roots: 3, m: [[-5, -16, 7, 5], [6, -18, 6, 5], [1, -24, 7, 5]] as Mass[] }][v % 4], R = LEAF[v % 4 === 1 ? 'birch' : v % 4 === 2 ? 'maple' : 'oak'][season];
  limbs(p, G, B, seed, season === 3, season === 3); bole(p, G, B, seed); if (R) leaves(p, G.m, { R, leaf: 'birch', gap: 0.06, seed });
  return put(p);
}
function dead(v: number, season: number) {
  const G: Growth = [{ h: 40, w: 9, lean: 6, m: [[-20, -52, 11, 9], [20, -62, 11, 9], [4, -74, 9, 9]] as Mass[] }, { h: 26, w: 11, lean: -3, m: [[16, -40, 10, 8], [-17, -48, 9, 9]] as Mass[] }, { h: 48, w: 7, lean: -8, m: [[-24, -62, 10, 8], [6, -66, 9, 8]] as Mass[] }][v % 3], p = new Leafy(84, 104, 42, 94), B = BARK.dead, seed = v * 29 + 2;
  limbs(p, G, B, seed, true, season === 3); bole(p, G, B, seed);
  // a broken top, a split, and moss on the shaded foot
  for (let y = 6; y < G.h * 0.6; y++) if (rnd(y >> 1, v) > 0.25) p.set(G.lean * (y / G.h) ** 2 + Math.sin(y * 0.3) * 0.8, -y, B[0]);
  if (season < 3) for (let k = 0; k < 40; k++) { const x = G.w * (rnd(k, v) * 0.9 - 0.2), y = 2 - rnd(k, v, 2) * 12; if (p.at(x, y) >= 0) p.set(x, y, rnd(k, 3) > 0.5 ? 0x5c7a3c : 0x44602e); }
  return put(p);
}

export type Tree11 = { img: HTMLCanvasElement; ox: number; oy: number };
const cache = new Map<string, Tree11>();
export const KINDS11 = ['oak', 'maple', 'pine', 'birch', 'willow', 'cherry', 'fruit', 'ancient', 'sapling', 'dead', 'shrub', 'palm', 'jungle', 'liana', 'banana', 'elm', 'poplar', 'hazel', 'larch', 'cedar', 'holly'];
export const GROWTHS: Record<string, number> = { ...MORE, pine: PINE.length, willow: 3, fruit: 3, ancient: 3, sapling: 4, dead: 3, shrub: 4, palm: 3, banana: 3 };
/** The needle trees: what they let fall, and what stays green. */
export const NEEDLED = new Set(['pine', 'larch', 'cedar']);
/** The tree of this kind, growth and season; f: sway frame. */
/** Without the empty margin round it: a wood draws a hundred of these a frame. */
function trim(t: Tree11): Tree11 {
  const w = t.img.width, h = t.img.height, d = t.img.getContext('2d')!.getImageData(0, 0, w, h).data; let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return t;
  y1 = Math.max(y1, Math.min(h - 1, t.oy)); // down to its foot, which the shadow starts from
  const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext('2d')!.drawImage(t.img, -x0, -y0);
  return { ...t, img: c, ox: t.ox - x0, oy: t.oy - y0 };
}
export function tree11(kind: string, v: number, season: number, f = 0, fruit?: string): Tree11 {
  const key = `${kind}|${v % (GROWTHS[kind] ?? 12)}|${season}|${f}|${fruit ?? ''}`; let t = cache.get(key);
  if (!t) cache.set(key, (t = trim(kind === 'palm' ? palm(v % 3, f) : kind === 'banana' ? banana(v % 3, f) : kind === 'pine' ? pine(v, season, f) : kind === 'willow' ? willow(v, season, f) : kind === 'shrub' ? shrub(v, season) : kind === 'sapling' ? sapling(v, season) : kind === 'dead' ? dead(v, season) : GROW[kind] ? broad(kind, v % GROWTHS[kind], season, f, fruit) : low(kind, v, season))));
  return t;
}

/** How each kind marks the ground: [crown's shade, reach of its litter, roots]. */
export const FLOOR_OF: Record<string, [number, number, number]> = { oak: [38, 34, 11], maple: [34, 32, 9], pine: [28, 26, 9], birch: [24, 24, 6], willow: [42, 30, 12], cherry: [36, 32, 10], fruit: [24, 20, 7], ancient: [60, 54, 27], jungle: [46, 40, 15], liana: [28, 24, 7], banana: [18, 14, 5], elm: [36, 32, 10], poplar: [18, 18, 6], hazel: [24, 20, 6], larch: [24, 24, 7], cedar: [34, 30, 11], holly: [18, 14, 5], sapling: [9, 8, 3], dead: [14, 18, 9], shrub: [12, 9, 5], palm: [22, 16, 6] };
const FERN = ramp(0x24442a, 0x345c32, 0x4a763a, 0x669046, 0x88aa58), DRY = ramp(0x5a4426, 0x7a6032, 0x9a7e42, 0xb89a56, 0xd0b674);
/** Low growth of the floor: ferns, toadstools, twigs, tufts, stones, reeds. */
export const LOW = ['fern', 'shroom', 'twig', 'tuft', 'pebble', 'reed', 'bloom', 'hedge', 'log', 'stump'];
function low(kind: string, v: number, season: number): Tree11 {
  const p = new Leafy(64, 40, 32, 33), s = v * 37 + kind.length, F = season === 2 ? DRY : season === 3 ? ramp(0x5c6a58, 0x7a8670, 0x98a48a, 0xc4d0d4, 0xeef4f8) : FERN;
  if (kind === 'fern') { const n = 6 + (v % 3); for (let k = 0; k < n; k++) { const a = -Math.PI * (0.06 + 0.88 * (k / (n - 1))), l = 9 + rnd(k, s) * 5; let x = 0, y = 0; for (let i = 0; i < l; i++) { const t = i / l; x += Math.cos(a) * 1; y += Math.sin(a) * 0.8 + t * 0.75; const w = Math.sin(Math.PI * Math.min(1, t + 0.15)) * 2.4; p.set(x, y, F[2]); if (i % 2 === 0) for (let q = 1; q <= w; q++) { p.set(x + q * 0.4, y + q, F[1]); p.set(x - q * 0.4, y - q * 0.8, F[k < n / 2 ? 2 : 3]); } } } p.set(0, 0, F[0]).set(1, 0, F[0]).set(-1, 0, F[0]); }
  if (kind === 'shroom' && season < 3) for (const [x, y, k] of [[-4, 0, 1], [3, 1, 0], [0, -3, 0]].slice(0, 2 + (v % 2))) { const C = v % 2 ? [0x6c4a30, 0x9c7048, 0xc89c6c] : [0x7c2c24, 0xb04a38, 0xd88c6c], w = k ? 3 : 2; for (let j = 0; j < 3; j++) p.set(x, y - j, 0xd8ccb0).set(x + 1, y - j, 0xb0a284); for (let i = -w; i <= w + 1; i++) { p.set(x + i, y - 3, C[0]); if (Math.abs(i - 0.5) < w) p.set(x + i, y - 4, C[i < 0 ? 2 : 1]); if (k && Math.abs(i - 0.5) < w - 1) p.set(x + i, y - 5, C[2]); } }
  if (kind === 'twig') { limb(p, -8 + rnd(s, 1) * 3, 0, 8, -2 + rnd(s, 2) * 3, 2, 1, 1.5, BARK.dead, s); limb(p, 0, -1, 4, -5, 1.2, 0.8, 0, BARK.dead, s + 1); if (v % 2) limb(p, -4, -1, -7, -4, 1, 0.8, 0, BARK.dead, s + 2); }
  if (kind === 'tuft') { const G = season === 2 ? DRY : season === 3 ? DRY : ramp(0x2c5836, 0x3f733a, 0x579040, 0x76ac4c, 0x9cc866); for (let k = 0; k < 9 + (v % 3) * 2; k++) { const x0 = (rnd(k, s) - 0.5) * 9, h = 4 + rnd(k, s, 2) * 6, ln = (x0 / 5 + (rnd(k, s, 3) - 0.5) * 0.6) * 2.4; for (let y = 0; y < h; y++) p.set(x0 + ln * (y / h) ** 2, -y + rnd(k, 3) * 2, G[y > h - 2 ? 3 : y > h / 2 ? 2 : 1]); } }
  if (kind === 'pebble') { const S = ramp(0x55504a, 0x77706a, 0x969088, 0xb2aca2, 0xccc6ba); for (const [x, y, a, b] of [[-3, 0, 4, 2.6], [4, 1, 2.6, 1.8], [1, -3, 2, 1.4]].slice(0, 1 + (v % 3))) for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) if ((i / a) ** 2 + (j / b) ** 2 <= 1) p.set(x + i, y + j, S[j > b * 0.5 ? 0 : i + j * 1.6 < -a * 0.5 ? 4 : i + j < 0 ? 3 : 2]); if (season < 3 && v % 2) for (let k = 0; k < 5; k++) p.set(-6 + rnd(k, s) * 5, -1 - rnd(k, s, 2) * 2, 0x5c7a3c); }
  if (kind === 'reed') for (let k = 0; k < 9; k++) { const x0 = (k - 4) * 1.8, h = 12 + rnd(k, s) * 11, G = season === 2 || season === 3 ? DRY : FERN; for (let y = 0; y < h; y++) p.set(x0 + (x0 / 9) * (y / h) ** 2 * 4, -y, G[y > h * 0.7 ? 3 : y > h * 0.3 ? 2 : 1]); if (k % 3 === 1) for (let y = 0; y < 5; y++) p.set(x0 + (x0 / 9) * 3, -h + y - 1, y < 1 ? 0x8a6a44 : 0x5e4128); }
  if (kind === 'bloom' && season < 3) { const C = [[0xf2e8dc, 0xe4c05a], [0xe0a2b4, 0xc46a86], [0xa8b4e0, 0x7684c4], [0xf0cc6a, 0xd09a3c]][v % 4], n = season === 2 ? 5 : 11; for (let k = 0; k < n; k++) { const x = (rnd(k, s) - 0.5) * 20, y = (rnd(k, s, 2) - 0.5) * 9, h = 3 + rnd(k, s, 3) * 3; for (let q = 0; q < h; q++) p.set(x, y - q, F[q < 1 ? 0 : 1]); p.set(x, y - h, C[1]).set(x - 1, y - h, C[0]).set(x + 1, y - h, C[0]).set(x, y - h - 1, C[0]); if (k % 2) p.set(x + 1, y - 1, F[2]); } }
  if (kind === 'hedge') { const R = LEAF.shrub[season]!; leaves(p, [[-9, -6, 8, 6], [9, -6, 8, 6], [0, -7, 10, 7], [-5, -10, 7, 4], [6, -10, 7, 4]], { R, leaf: 'shrub', gap: 0.02, seed: s, snow: season === 3 }); }
  if (kind === 'log' || kind === 'stump') { const B = BARK.oak, C = [0x6e523c, 0xb08c60, 0xd0ae80]; if (kind === 'log') { const d = v % 2 ? 1 : -1; for (let i = -19; i <= 17; i++) for (let j = -4; j <= 4; j++) { const st = rnd(j + 9, (i + 40) >> 3, s) > 0.7 ? 1 : 0; p.set(i * d, -5 + j, B[Math.max(0, (j < -2 ? 4 : j < 0 ? 3 : j < 3 ? 2 : 0) - st)]); } for (let j = -4; j <= 4; j++) for (let i = -2; i <= 2; i++) if ((i / 2.6) ** 2 + (j / 4.6) ** 2 < 1) p.set(18 * d + i, -5 + j, Math.abs(j) < 2 && Math.abs(i) < 2 ? C[1] : C[2]); limb(p, -6 * d, -8, -10 * d, -15, 3, 1.6, 1, B, s); } else { bole(p, { h: 8, w: 13, lean: 0, m: [] }, B, s); for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) if ((i / 6.6) ** 2 + (j / 3.4) ** 2 < 1) { const q = Math.hypot(i / 6.6, j / 3.4); p.set(i, -9 + j, q > 0.85 ? B[2] : Math.floor(q * 5) % 2 ? C[1] : C[2]); } } if (season < 3) for (let k = 0; k < 46; k++) { const x = -15 + rnd(k, s) * 26, y = -10 + rnd(k, s, 2) * 4; if (p.at(x, y) >= 0) p.set(x, y, rnd(k, 1) > 0.5 ? 0x5a7c3c : 0x446430); } else capRoots(p, s); }
  if (season === 3 && (kind === 'pebble' || kind === 'twig')) for (let y = -12; y < 3; y++) for (let x = -14; x < 15; x++) if (p.at(x, y) >= 0 && p.at(x, y - 1) < 0) p.set(x, y, SNOW[3]);
  return put(p);
}

/** A banana plant: a soft sheathed stem, a few broad leaves that arch out,
 * each with its pale rib and torn edges; the odd one carries a bunch. */
export function banana(v: number, f: number): Tree11 {
  const p = new Leafy(90, 80, 45, 72), R = ramp(0x2c5a2c, 0x427c34, 0x649e3e, 0x8dbd4c, 0xc2dc74), S = ramp(0x4e5a2c, 0x6e7a3a, 0x94984a, 0xb8b662, 0xd2cf86), h = 20 + v * 4, sd = v * 31 + 7;
  for (let y = 0; y <= h; y++) { const w = 3.4 - y * 0.05 + (y < 3 ? 1 : 0); for (let x = -w; x <= w; x++) p.set(x + y * 0.06 * (v - 1), -y, S[x < -w * 0.3 ? 3 : x < w * 0.4 ? 2 : 1]); if (y % 7 === 3) for (let x = -w; x <= w; x++) p.set(x + y * 0.06 * (v - 1), -y - Math.round(x * 0.4), S[0]); }
  const n = 7 + (v % 2), F = Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.283 + rnd(k, sd) * 0.5; return { a, s: Math.sin(a), l: 25 + rnd(k, sd, 2) * 9 }; }).sort((q, r) => q.s - r.s), tx = h * 0.06 * (v - 1), ty = -h;
  for (const { a, s, l } of F) { const cx = Math.cos(a), lit = cx < 0.25;
    for (let i = 0; i <= l; i += 0.5) { const t = i / l, x = tx + cx * i, y = ty + s * i * 0.4 - Math.sin(t * Math.PI * 0.8) * l * (0.62 - s * 0.24) + t * t * l * 0.34 + (f && t > 0.6 ? 1 : 0), w = Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.92)) * 6.4, torn = rnd(Math.floor(i / 4), Math.round(a * 9), sd) < 0.26 && i % 4 < 1.2;
      if (torn && t > 0.25) { p.set(x, y, R[1]); continue; } for (let q = -w; q <= w; q++) p.set(x + s * q * 0.5, y + q * (0.55 + Math.abs(cx) * 0.35), R[Math.max(0, (q < -w * 0.5 ? 3 : q < 0 ? 2 : q < w * 0.7 ? 2 : 1) + (lit ? 0 : -1) + (s < -0.3 ? -1 : 0) + (lit && q < -w * 0.7 ? 1 : 0))]); }
    for (let i = 0; i <= l; i++) { const t = i / l; p.set(tx + cx * i, ty + s * i * 0.4 - Math.sin(t * Math.PI * 0.8) * l * (0.62 - s * 0.24) + t * t * l * 0.34 + (f && t > 0.6 ? 1 : 0), R[lit ? 4 : 3]); } }
  if (v === 1) for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) for (let y = 0; y < 4; y++) p.set(4 + i * 2 + j, ty + 6 + j * 3 + y, [0xf0d868, 0xe0b840, 0xb88a2c][y >> 1 > 0 ? 1 : 0]).set(5 + i * 2 + j, ty + 6 + j * 3 + y, 0xb88a2c);
  const rim: [number, number][] = []; for (let y = -70; y < 3; y++) for (let x = -44; x < 44; x++) if (p.at(x, y) >= 0 && p.at(x, y + 1) < 0) rim.push([x, y]); for (const [x, y] of rim) p.set(x, y, y > -4 ? S[0] : R[0]);
  foot(p, { h: 0, w: 5, lean: 0, m: [] }, 1); return put(p);
}

/** A palm: a leaning ringed stem, fronds that arch out and hang, each with
 * its own leaflets; three habits (leaning, tall, a pair from one foot). */
const PALM = ramp(0x1f4a34, 0x2f6a3c, 0x4a8a42, 0x72a84c, 0xa4c864), STEM = ramp(0x4a3826, 0x6c5236, 0x8e7048, 0xae8e60, 0xcaac7c);
export function palm(v: number, f: number): Tree11 {
  const p = new Leafy(150, 140, 75, 126);
  const one = (h: number, lean: number, w: number, n: number, L: number, seed: number) => {
    const at = (t: number): [number, number] => [lean * t * t, -h * t];
    for (let y = 0; y <= h; y++) { const t = y / h, [cx] = at(t), W = w * (1 - t * 0.35) + (t < 0.08 ? 3 - t * 30 : 0); for (let x = -W; x <= W; x++) p.set(cx + x, -y, STEM[Math.max(0, (x < -W * 0.3 ? 3 : x < W * 0.4 ? 2 : 1) - ((y + Math.round(x * 0.4)) % 5 === 0 ? 1 : 0) - (t > 0.88 ? 1 : 0))]); }
    const [tx, ty] = at(1), F = [...Array(n)].map((_, k) => { const a = (k / n) * Math.PI * 2 + rnd(k, seed) * 0.35; return { a, s: Math.sin(a), l: L * (0.84 + rnd(k, seed, 2) * 0.3) }; }).sort((q, r) => q.s - r.s);
    for (const { a, s, l } of F) { const cx = Math.cos(a), up = 0.75 - s * 0.35, bob = f && rnd(a * 9, seed) > 0.4 ? 1 : 0;
      for (let i = 0; i <= l; i++) { const t = i / l, x = tx + cx * i * 0.96, y = ty + s * i * 0.42 - Math.sin(t * Math.PI * 0.72) * l * up * 0.34 + t * t * l * 0.5 + (t > 0.5 ? bob : 0), lit = cx < 0.2 ? 1 : 0, wd = Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * 8.6;
        for (let q = 0; q <= wd; q++) { const k = q > wd - 1.6 ? 0 : q > wd * 0.5 ? 1 : 2; if ((i + q) % 3 !== 2) { p.set(x + cx * q * 0.55, y + q * 0.86, PALM[k + (s > 0 ? lit : 0)]); if (q < wd * 0.55) p.set(x + cx * q * 0.7, y - q * 0.55, PALM[Math.min(4, k + 1 + lit)]); } }
        p.set(x, y, PALM[lit ? 4 : 3]); } }
    if (v !== 1) for (const [x, y] of [[-3, 3], [2, 4], [-1, 6]]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (!((i === 0 || i === 3) && (j === 0 || j === 3))) p.set(tx + x + i, ty + y + j, [0x5a3c24, 0x8a6238, 0xb88a54][j === 3 || i === 3 ? 0 : i < 2 && j < 2 ? 2 : 1]);
  };
  if (v % 3 === 0) one(58, 18, 3.4, 9, 45, 3); else if (v % 3 === 1) one(78, -8, 3.2, 11, 40, 7); else { one(66, -20, 3, 8, 38, 11); one(46, 19, 2.8, 8, 35, 17); }
  for (let k = 0; k < 16; k++) { const x = (rnd(k, v) - 0.5) * 20; p.set(x, -rnd(k, v, 2) * 4, PALM[rnd(k, 5) > 0.5 ? 2 : 1]); }
  return put(p);
}
