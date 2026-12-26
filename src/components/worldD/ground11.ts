// Round 11: the ground, as materials that meet the way they do outdoors.
// Eighteen materials, each with its own colours, grain and way of ending:
//   - grass creeps over whatever is trodden: its edge is blades, not a line;
//   - laid stone ends in whole stones, the outer ones loose, grass between;
//   - earth, gravel and sand thin out into each other grain by grain;
//   - the wood's floor begins as single leaves and moss under the outer
//     trees and closes over only where the crowns meet;
//   - snow lies in drifts, thin on paths and under pines, gone by walls.
// Everything is worked out from distances to hand-drawn ways and places
// (land11.ts) and from the trees that really stand there, so no edge ever
// repeats and nothing is a tile. A season is painted, not recoloured.
import { FLOOR_OF, rnd } from './play/flora';

export type Mat = 'short' | 'lush' | 'forest' | 'litter' | 'earth' | 'tilled' | 'mud' | 'sandy' | 'gravel' | 'rock' | 'flag' | 'cobble' | 'beach' | 'wet' | 'deck' | 'moss' | 'snow' | 'thaw';
export const MATS: [Mat, string][] = [['short', '普通短草地'], ['lush', '茂密草地'], ['forest', '森林地面'], ['litter', '落叶地面'], ['earth', '裸露泥土'], ['tilled', '农场耕地'], ['mud', '湿润泥土'], ['sandy', '砂石地面'], ['gravel', '碎石地面'], ['rock', '山地岩石'], ['flag', '石板广场'], ['cobble', '鹅卵石道路'], ['beach', '海滩沙地'], ['wet', '河岸湿地'], ['deck', '木质平台'], ['moss', '苔藓地面'], ['snow', '冬季积雪'], ['thaw', '融雪后的混合地面']];

// -------------------------------------------------------------- noise
const LAT = new Float32Array(65536); for (let i = 0; i < 65536; i++) LAT[i] = rnd(i & 255, i >> 8, 91);
const lat = (x: number, y: number) => LAT[(x & 255) + ((y & 255) << 8)];
export function vn(x: number, y: number, s: number, o = 0) { const X = x / s + o * 17.3, Y = y / s + o * 9.7, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = lat(i, j), q = lat(i + 1, j), r = lat(i, j + 1), t = lat(i + 1, j + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v; }
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------- colours
type R = number[];
const G4: R[] = [
  [0x2c5a38, 0x3f783a, 0x57923f, 0x73a946, 0x92bf57, 0xb8d678], // spring: fresh, a little yellow
  [0x24513a, 0x34703a, 0x48883c, 0x62a040, 0x7fb24e, 0xa4c868], // summer
  [0x44482a, 0x5e5e2e, 0x7c7836, 0x989042, 0xb4a452, 0xcfbe74], // autumn
  [0x6f8bb0, 0x93afca, 0xb6ccde, 0xd3e0ec, 0xe7eff6, 0xf8fbfd], // winter
];
const WOOD4: R[] = [
  [0x24452e, 0x325a34, 0x446f3a, 0x5a8440, 0x769a4c],
  [0x1f3f2e, 0x2b5434, 0x3a683a, 0x4d7c40, 0x66924a],
  [0x3a3a22, 0x545028, 0x706630, 0x8c7c3a, 0xa8964a],
  [0x6480a4, 0x86a2c0, 0xa8c0d6, 0xc6d8e6, 0xdfe9f2],
];
const EARTH: R = [0x6a4a2c, 0x856038, 0xa07846, 0xb68e56, 0xcaa66c], HUMUS: R = [0x3a2f22, 0x4c3e2a, 0x5f4e34, 0x735f40, 0x88734e], MUD: R = [0x3e3024, 0x54402e, 0x6a523a, 0x826748, 0xa89070], SANDY: R = [0x8c7450, 0xa88e64, 0xc0a678, 0xd2ba8c, 0xe2cea4];
const PEB: R = [0x5c564e, 0x7c746a, 0x989084, 0xb2aa9c, 0xccc4b4], FLAG: R = [0x6c6458, 0x8e8474, 0xa89c88, 0xbcb09a, 0xcfc4ae, 0xe0d6c2], COOL: R = [0x5e6264, 0x7e8484, 0x989e9c, 0xaeb4b0, 0xc2c8c2, 0xd6dad4], BEACH: R = [0xc4a870, 0xd8be88, 0xe6d09e, 0xf0deb4, 0xf8ecca], DECK: R = [0x4c3420, 0x6e4c2e, 0x8c643e, 0xa67c50, 0xbe9666], MOSS: R = [0x2e4c2a, 0x426634, 0x58803c, 0x729a48, 0x92b45e], ROCK: R = [0x4e4a48, 0x6a6560, 0x86807a, 0xa09a92, 0xbab4aa, 0xd2ccc2];
const LEAFC: R[] = [[0x8a8a40, 0x6e6e38, 0xa89a4c, 0x7a5c38], [0x7a6a34, 0x94803e, 0x6a5a30, 0xa8924c], [0xb8602c, 0xd08a38, 0x9c4028, 0xe0ac50, 0x8a6a2c], [0x7a6048, 0x94785a, 0x64503c, 0xa88c6c]];
const PETAL: R = [0xe8b8c4, 0xf4d6da, 0xd89aae, 0xf8e8e8];
const NEEDLE: R = [0x6a4e2e, 0x80603a, 0x563e26, 0x94744a];

/** Uneven cells (stones): id, how far to the edge, and the light on it. */
let cE = 0, cId = 0, cX = 0, cY = 0, cL = 0;
function cells(x: number, y: number, w: number, h: number, jit: number, s: number) {
  const gx = Math.floor(x / w), gy = Math.floor(y / h); let a = 1e9, b = 1e9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const I = gx + i, J = gy + j, px = (I + 0.5 + (J & 1) * 0.5 - 0.25 + (lat(I * 3 + s, J * 7) - 0.5) * jit) * w, py = (J + 0.5 + (lat(J * 5 + s, I * 3 + 9) - 0.5) * jit) * h, dx = (x - px) / w, dy = (y - py) / h, d = dx * dx + dy * dy;
    if (d < a) { b = a; a = d; cX = px; cY = py; cL = -dx - dy * 1.4; cId = lat(I * 11 + s, J * 13 + 5); } else if (d < b) b = d;
  }
  cE = (Math.sqrt(b) - Math.sqrt(a)) * Math.min(w, h);
}

// -------------------------------------------------- the materials' grain
/** Grass: a calm base in small steps, clusters of blades with rest between. */
function blades(x: number, y: number, c: number, tall: number, rest: number, chance: number, s: number) {
  const i0 = Math.floor((x - 4) / c), i1 = Math.floor((x + 4) / c), j0 = Math.floor(y / c), j1 = Math.floor((y + tall + 1) / c);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const u = i * c + ((lat(i * 7 + s, j) * c) | 0), v = j * c + ((lat(j * 5 + s, i + 31) * c) | 0);
    if (y > v + 1 || y < v - tall - 1 || Math.abs(x - u) > 4 || vn(u, v, 46, 3) < rest || lat(u * 3 + s, v * 7) > chance) continue;
    const n = 3 + (lat(v + s, u) > 0.55 ? 1 : 0), sun = lat(v * 13, u + s) < 0.3;
    for (let b = 0; b < n; b++) { const o = b - (n - 1) / 2, H = Math.max(1, Math.round(tall * (1 - Math.abs(o) / n) * (0.7 + lat(u + b, v) * 0.5))), bx = u + Math.round(o * 1.4), root = v + (lat(bx, v + b) > 0.5 ? 1 : 0); if (x === bx && y <= root && y > root - H) return sun ? (y === root ? -1 : 1) : H > 2 && y === root - H + 1 && lat(bx, v) > 0.5 ? 1 : -1; if (H > 2 && Math.abs(o) >= 1 && x === bx + Math.sign(o) && y === root - H + 1) return sun ? 1 : -1; }
  }
  return 0;
}
const mixc = (a: number, b: number, f: number) => { const r = (a >> 16) + ((b >> 16) - (a >> 16)) * f, g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * f, l = (a & 255) + ((b & 255) - (a & 255)) * f; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(l); };
/** A tone between two neighbours of a ramp, in quarters. */
const step4 = (P: R, t: number) => { const q = clamp(Math.round(t * 4) / 4, 0, P.length - 1), i = Math.floor(q); return q === i ? P[i] : mixc(P[i], P[i + 1], q - i); };
const drift = (x: number, y: number) => (vn(x, y, 120) - 0.5) * 0.9 + (vn(x, y, 38, 1) - 0.5) * 0.5 + (vn(x, y, 6, 2) - 0.5) * 0.14;
function grass(x: number, y: number, se: number, wood: number, lush: number, worn: number, dim: number) {
  if (se === 3) return snowy(x, y, 1, dim);
  const G = G4[se], W = WOOD4[se], w = ease(wood), pick = w > 0.06 + 0.88 * (0.6 * vn(x, y, 7, 5) + 0.4 * vn(x, y, 19, 6)), t = drift(x, y) - dim * 0.9 + worn * 0.55 - lush * 0.35;
  const b = blades(x, y, wood > 0.5 ? 8 : lush > 0.4 ? 7 : 10, lush > 0.4 || wood > 0.5 ? 4 : 3 - (worn > 0.4 ? 1 : 0), 0.27 - lush * 0.2 + worn * 0.25 - w * 0.06, 0.6 + lush * 0.25, pick ? 40 : 3);
  // the two greens close on each other across the wood's edge
  const base = mixc(step4(G, 3 + t), step4(W, 2.35 + t), w);
  if (!b) return base;
  const k = (pick ? 2 : 3) + b * 1; return mixc(base, (pick ? W : G)[clamp(k + (dim > 0.6 && b > 0 ? -1 : 0), 0, (pick ? W : G).length - 1)], b < 0 ? 0.62 : 0.7);
}
/** Snow: long low drifts, a blue hollow under each, a few stalks through. */
function snowy(x: number, y: number, deep: number, dim: number) {
  const h = vn(x, y * 1.7, 44, 1) * 1 + vn(x, y * 1.6, 15, 2) * 0.4, h2 = vn(x + 3, y * 1.7 + 5, 44, 1) + vn(x + 3, y * 1.6 + 5, 15, 2) * 0.4, l = (h - h2) * 7;
  const S = G4[3], k = 4 + clamp(l * 1.2, -1.1, 0.9) - dim * 1.1 - (1 - deep) * 0.8; if (deep > 0.7 && lat(x * 3, y * 5) > 0.9982) return 0xffffff;
  return step4(S, k);
}
function leafy(x: number, y: number, P: R, s: number, dens: number): number {
  // single fallen leaves, each its own way round, a lit half and a dark one
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) {
    const gx = Math.floor(x / 5) - i, gy = Math.floor(y / 4) - j, h = lat(gx * 7 + s, gy * 11); if (h > dens) continue;
    const dx = x - gx * 5 - Math.floor(lat(gx, gy + s) * 3), dy = y - gy * 4 - Math.floor(lat(gy, gx + s) * 2), o = Math.floor(((h * 977) % 1) * 5); if (dx < 0 || dy < 0 || dx > 3 || dy > 2) continue;
    const on = o === 0 ? dy < 2 && dx < 3 && !(dy === 0 && dx === 0) : o === 1 ? dx + dy > 0 && dx < 3 && dy < 3 && dx - dy < 2 && dy - dx < 2 : o === 2 ? dy === 1 || (dy === 0 && dx === 1) : o === 3 ? dx < 2 && dy < 3 && !(dx === 0 && dy === 2) : dy < 2 && dx > 0 && dx < 3;
    if (!on) continue; const c = P[Math.floor(lat(gx * 3, gy * 5 + s) * P.length)]; return dy >= (o === 1 ? 2 : 1) ? mixc(c, 0x2a2418, 0.24) : c;
  }
  return -1;
}
function soilTex(x: number, y: number, P: R, grit: number, dim: number) {
  const n = vn(x, y, 17, 4) * 0.6 + vn(x, y * 1.4, 5, 5) * 0.4, k = 1.2 + n * 2 - dim * 0.7, gx = Math.floor(x / 9), gy = Math.floor(y / 7), h = lat(gx * 5 + 1, gy * 3);
  if (h < grit * 0.2) { const a = x - gx * 9 - Math.floor(lat(gx, gy) * 6), b = y - gy * 7 - Math.floor(lat(gy, gx) * 5); if (a >= 0 && b >= 0 && b < 2 && a < 2 + (h < 0.08 ? 1 : 0)) return h < 0.05 ? (b ? PEB[1] : PEB[3]) : b ? P[0] : P[Math.min(4, Math.round(k) + 1)]; }
  return step4(P, k);
}
function stones(x: number, y: number, P: R, w: number, h: number, s: number, joint: number, dim: number, mix = false) {
  cells(x, y, w, h, 0.62, s); if (cE < joint) return -1;
  // warm and cool stones lie mixed, more of one here, of the other there
  if (mix && vn(cX, cY, 80, 2) * 0.7 + cId * 0.3 > 0.56) P = COOL;
  const k = 2.6 + (cId - 0.5) * 1.5 + (cE < joint + 1.1 ? (cL > 0.2 ? 0.9 : cL < -0.2 ? -1 : 0) : 0) + (vn(x, y, 4, 7) - 0.5) * 0.5 - dim * 0.8; return P[clamp(Math.round(k), 0, P.length - 1)];
}
/** One pixel of a material by itself (the atlas; also the painter's parts). */
export function matPixel(m: Mat, x: number, y: number, se = 1, dim = 0): number {
  const r = lat(x * 3 + 7, y * 5 + 3);
  switch (m) {
    case 'short': return grass(x, y, se, 0, 0, 0, dim);
    case 'lush': return grass(x, y, se, 0, 1, 0, dim + 0.35);
    case 'forest': { const c = vn(x, y, 26, 8) + vn(x, y, 8, 9) * 0.4; if (se === 3) return c > 0.85 ? soilTex(x, y, HUMUS, 1, dim) : snowy(x, y, 0.7, dim + 0.4); const l = leafy(x, y, LEAFC[se], 17, se === 2 ? 0.3 : 0.1); if (l >= 0) return mixc(l, 0x2a3020, 0.18 + dim * 0.2); return c > 0.78 ? soilTex(x, y, HUMUS, 1, dim) : c > 0.7 && r > 0.5 ? HUMUS[2] : c < 0.42 ? matPixel('moss', x, y, se, dim + 0.4) : grass(x, y, se, 1, 0.3, 0, dim); }
    case 'litter': { const l = leafy(x, y, LEAFC[se], 5, 0.62); return l >= 0 ? mixc(l, 0x2a2418, dim * 0.25) : soilTex(x, y, HUMUS, 1, dim); }
    case 'earth': return soilTex(x, y, EARTH, 1, dim);
    case 'tilled': { const v = ((y % 8) + 8) % 8, w = vn(x, y, 5, 3) * 1.4; const k = v + w; return k < 1.4 ? HUMUS[0] : k < 3 ? HUMUS[1] : k < 6 ? (r > 0.9 ? EARTH[1] : HUMUS[3]) : r > 0.85 ? EARTH[2] : HUMUS[4]; }
    case 'mud': { const p = vn(x, y * 1.5, 20, 5) + vn(x, y, 7, 6) * 0.3; if (p > 0.86) return p > 0.9 && (y + (x >> 3)) % 5 === 0 ? 0x9fb4b4 : 0x5a6a68; if (p > 0.83) return MUD[0]; return soilTex(x, y, MUD, 0.6, dim); }
    case 'sandy': { if (r > 0.965) return PEB[Math.floor(lat(x, y) * 4) + 1]; if (lat(x, y - 1) > 0.965 && lat(x * 3 + 7, (y - 1) * 5 + 3) > 0.965) return SANDY[0]; return soilTex(x, y, SANDY, 1.6, dim); }
    case 'gravel': { const s = stones(x, y, PEB, 5, 4, 2, 0.75, dim); return s >= 0 ? s : r < 0.4 ? HUMUS[2] : PEB[0]; }
    case 'rock': { cells(x + vn(x, y, 15) * 7, y + vn(y, x, 13) * 5, 25, 15, 0.7, 5); if (cE < 0.9) return r < 0.3 ? MOSS[1] : ROCK[0]; if (vn(x, y, 24, 4) > 0.74 && r < 0.6) return MOSS[r < 0.3 ? 2 : 1]; return ROCK[clamp(Math.round(2.6 + (cId - 0.5) * 1.4 + (cE < 2.2 ? (cL > 0 ? 1 : -1) : 0) + (vn(x, y, 5, 2) - 0.5)), 1, 5)]; }
    case 'flag': { const s = stones(x, y, FLAG, 17, 11, 7, 0.85, dim, true); return s >= 0 ? s : r < 0.22 && se < 3 ? MOSS[1] : FLAG[0]; }
    case 'cobble': { const s = stones(x, y, FLAG, 8, 6, 3, 0.8, dim, true); return s >= 0 ? s : r < 0.2 && se < 3 ? MOSS[1] : HUMUS[2]; }
    case 'beach': { const q = (x * 0.3 + y * 1.1 + vn(x, y, 18) * 12) % 9; return r > 0.994 ? 0xf8f0e4 : BEACH[q < 1 ? 1 : q < 2 ? 4 : vn(x, y, 24, 2) > 0.6 ? 2 : 3]; }
    case 'wet': { const p = vn(x, y * 1.4, 16, 6) + vn(x, y, 6, 1) * 0.3; if (p > 0.88) return (y + (x >> 2)) % 6 === 0 ? 0x9cc4c0 : 0x4c7c84; if (p > 0.8) return MUD[p > 0.84 ? 0 : 1]; const b = blades(x, y, 6, 6, 0.1, 0.85, 9); return b ? (b > 0 ? 0xa8b060 : 0x3e5c34) : step4([0x3e5a34, 0x4e6c3a, 0x648242, 0x7c9850], 1.6 + drift(x, y)); }
    case 'deck': { const b = Math.floor(y / 7), v = y - b * 7, off = Math.floor(lat(b, 3) * 40), sx = (x + off) % 46; if (v === 6) return DECK[0]; if (sx === 0) return DECK[0]; if (sx === 2 && (v === 2 || v === 4)) return 0x3a2a1c; const g = vn(x, y * 6, 22, 3) + lat(b, Math.floor((x + off) / 46)) * 0.7; return DECK[v === 0 ? 4 : g > 1.05 ? 3 : g > 0.55 ? 2 : v === 5 ? 1 : 2]; }
    case 'moss': { if (se === 3) return snowy(x, y, 0.8, dim); cells(x, y, 13, 9, 0.9, 21); const k = 1.9 + clamp(cL, -0.6, 0.6) * 1.1 + (cId - 0.5) * 0.7 - (cE < 1 ? 0.6 : 0) + (vn(x, y, 3, 4) - 0.5) * 0.7 - dim * 0.8; const c = r > 0.988 ? MOSS[4] : step4(MOSS, k); return se === 2 ? mixc(c, 0x7a6e34, 0.42) : c; }
    case 'snow': return snowy(x, y, 1, dim);
    case 'thaw': { const h = vn(x, y * 1.3, 30, 7) + vn(x, y, 9, 8) * 0.3; if (h > 0.72) return h < 0.76 ? G4[3][1] : snowy(x, y, 0.9, dim); if (h > 0.6 && h < 0.69) return matPixel('mud', x, y, 0, dim); return grass(x, y, 2, 0.1, 0, 0.3, dim + 0.35); }
  }
}

// --------------------------------------------------------------- the land
export type Way = { k: Mat; w: number; pts: [number, number][]; rough?: number; fade?: number };
export type Spot = { k: Mat; x: number; y: number; rx: number; ry: number; rough?: number; box?: boolean };
export type Zone = { id: string; x0: number; y0: number; x1: number; y1: number; rim: number; ways: Way[]; spots: Spot[]; lush?: Spot[]; woods?: [number, number, number, number, number][] };
export type Stand = { x: number; y: number; k: string; v: number };
export type Ctx = {
  wood: (x: number, y: number) => number;
  /** Ours to paint? Not water, cliff, stair or bridge. */
  open: (x: number, y: number) => boolean;
  water: (x: number, y: number) => boolean;
  walls: [number, number, number, number][];
  trees: Stand[];
};
const Q = 2, RANK: Record<string, number> = { mud: 1, earth: 2, sandy: 3, gravel: 4, litter: 0, moss: 0, cobble: 6, flag: 7, deck: 8, wet: 1, beach: 2, rock: 5, tilled: 2.5 };
/** Fields over a zone, two pixels a cell; then any rectangle of it on call. */
export class Land {
  private W: number; private H: number; private kinds: Mat[]; private D: Float32Array[]; private rough: Map<Mat, number> = new Map();
  private woodF: Float32Array; private cano: Float32Array; private floor: Float32Array; private pinef: Float32Array; private petal: Float32Array; private bank: Float32Array; private trod: Float32Array; private wall: Float32Array; private lushF: Float32Array; private root: Float32Array; private open: Uint8Array; private rim: Float32Array;
  constructor(public z: Zone, c: Ctx) {
    const W = (this.W = Math.ceil((z.x1 - z.x0) / Q) + 2), H = (this.H = Math.ceil((z.y1 - z.y0) / Q) + 2), n = W * H, F = (v = 0) => new Float32Array(n).fill(v);
    this.kinds = [...new Set([...z.ways, ...z.spots].map((q) => q.k))].sort((a, b) => (RANK[a] ?? 2) - (RANK[b] ?? 2)); this.D = this.kinds.map(() => F(99));
    this.woodF = F(); this.cano = F(); this.floor = F(); this.pinef = F(); this.petal = F(); this.bank = F(99); this.trod = F(99); this.wall = F(99); this.lushF = F(); this.root = F(); this.open = new Uint8Array(n); this.rim = F();
    const box = (x0: number, y0: number, x1: number, y1: number, f: (i: number, x: number, y: number) => void) => { const a = Math.max(0, Math.floor((x0 - z.x0) / Q)), b = Math.min(W - 1, Math.ceil((x1 - z.x0) / Q)), d = Math.max(0, Math.floor((y0 - z.y0) / Q)), e = Math.min(H - 1, Math.ceil((y1 - z.y0) / Q)); for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) f(j * W + i, z.x0 + i * Q, z.y0 + j * Q); };
    for (const w of z.ways) {
      const D = this.D[this.kinds.indexOf(w.k)], P = bend(w.pts), R0 = w.w / 2; this.rough.set(w.k, Math.max(this.rough.get(w.k) ?? 0, w.rough ?? 1));
      for (let s = 1; s < P.length; s++) { const [ax, ay] = P[s - 1], [bx, by] = P[s], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, m = R0 + 26; box(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, (i, x, y) => { const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2), d = Math.hypot(x - ax - dx * t, (y - ay - dy * t) * 1.12) - R0 * (0.86 + 0.3 * vn(x, y, 60, 4)); if (d < D[i]) D[i] = d; if (d < this.trod[i]) this.trod[i] = d; }); }
    }
    for (const q of z.spots) {
      const D = this.D[this.kinds.indexOf(q.k)]; this.rough.set(q.k, Math.max(this.rough.get(q.k) ?? 0, q.rough ?? 1));
      box(q.x - q.rx - 26, q.y - q.ry - 26, q.x + q.rx + 26, q.y + q.ry + 26, (i, x, y) => { const u = Math.abs(x - q.x), v = Math.abs(y - q.y); let d: number; if (q.box) { const a = u - q.rx, b = v - q.ry; d = Math.max(a, b) < 0 ? Math.max(a, b) : Math.hypot(Math.max(0, a), Math.max(0, b)); } else d = (Math.hypot(u / q.rx, v / q.ry) - 1) * Math.min(q.rx, q.ry); if (d < D[i]) D[i] = d; if (q.k !== 'moss' && q.k !== 'litter' && d < this.trod[i]) this.trod[i] = d; });
    }
    for (const q of z.lush ?? []) box(q.x - q.rx, q.y - q.ry, q.x + q.rx, q.y + q.ry, (i, x, y) => { this.lushF[i] = Math.max(this.lushF[i], ease((1 - Math.hypot((x - q.x) / q.rx, (y - q.y) / q.ry)) * 2)); });
    // the wood's own weight, softened over some forty pixels
    box(z.x0, z.y0, z.x1 + 4, z.y1 + 4, (i, x, y) => { let w = 0; for (const [a, b] of [[0, 0], [16, 0], [-16, 0], [0, 14], [0, -14], [30, 0], [-30, 0], [0, 26], [0, -26], [20, 18], [-20, 18], [20, -18], [-20, -18]]) w += c.wood(x + a, y + b); this.woodF[i] = w / 13; this.open[i] = c.open(x, y) ? 1 : 0; if (c.water(x, y)) this.bank[i] = 0; const e = Math.min(x - z.x0, y - z.y0, z.x1 - x, z.y1 - y); this.rim[i] = clamp(e / z.rim); });
    // how far inland: two sweeps over the grid
    { const b = this.bank, k = (i: number, j: number, d: number) => { if (b[j] + d < b[i]) b[i] = b[j] + d; };
      for (let j = 1; j < H; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; k(q, q - 1, Q); k(q, q - W, Q); k(q, q - W - 1, Q * 1.4); k(q, q - W + 1, Q * 1.4); }
      for (let j = H - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const q = j * W + i; k(q, q + 1, Q); k(q, q + W, Q); k(q, q + W + 1, Q * 1.4); k(q, q + W - 1, Q * 1.4); } }
    for (const [wx, wy, rx, ry, a] of z.woods ?? []) box(wx - rx, wy - ry, wx + rx, wy + ry, (i, x, y) => { const e = ease((1 - Math.hypot((x - wx) / rx, (y - wy) / ry)) * 1.8); this.woodF[i] = a > 0 ? Math.max(this.woodF[i], e * a) : this.woodF[i] * (1 - e * -a); });
    for (const [x0, y0, x1, y1] of c.walls) box(x0 - 22, y0 - 22, x1 + 22, y1 + 22, (i, x, y) => { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1), d = Math.hypot(dx, dy); if (d < this.wall[i]) this.wall[i] = d; });
    for (const t of c.trees) { const f = FLOOR_OF[t.k]; if (!f) continue; const [rc, rl, rr] = f, sx = 0.8 + rnd(t.x, t.y, 1) * 0.5, off = (rnd(t.x, t.y, 2) - 0.5) * rl * 0.5;
      box(t.x - rc * 1.4, t.y - rc, t.x + rc * 1.4, t.y + rc, (i, x, y) => { const d = Math.hypot((x - t.x) / (rc * 1.25), (y - t.y + 3) / (rc * 0.78)); if (d < 1) this.cano[i] = Math.min(1.3, this.cano[i] + (1 - d) * 0.9); const l = Math.hypot((x - t.x - off) / (rl * sx), (y - t.y - 2) / (rl * 0.62)); if (l < 1) { this.floor[i] = Math.max(this.floor[i], 1 - l); if (t.k === 'cherry') this.petal[i] = Math.max(this.petal[i], 1 - l); if (t.k === 'pine') this.pinef[i] = Math.max(this.pinef[i], 1 - l); } const r = Math.hypot((x - t.x) / rr, (y - t.y) / (rr * 0.55)); if (r < 1.8) this.root[i] = Math.max(this.root[i], 1.8 - r); }); }
  }
  private at(F: Float32Array, x: number, y: number) { const X = (x - this.z.x0) / Q, Y = (y - this.z.y0) / Q, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, k = j * this.W + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + this.W] * (1 - u) + F[k + this.W + 1] * u) * v; }
  isOpen(x: number, y: number) { const i = Math.floor((x - this.z.x0) / Q), j = Math.floor((y - this.z.y0) / Q); return i >= 0 && j >= 0 && i < this.W - 1 && j < this.H - 1 && !!this.open[j * this.W + i]; }
  /** How near a way or yard: below 0 is on it. */
  way(x: number, y: number) { const { z } = this; return x < z.x0 || y < z.y0 || x >= z.x1 || y >= z.y1 ? 99 : this.at(this.trod, x, y); }
  pixel(x: number, y: number, se: number): number {
    const { z } = this; if (!this.isOpen(x, y)) return -1;
    const rim = this.at(this.rim, x, y); if (rim < 1 && rim < 0.05 + 0.95 * (vn(x, y, 5, 8) * 0.55 + vn(x, y, 14, 9) * 0.45)) return -1;
    const w0 = this.at(this.woodF, x, y), wood = clamp(w0 + ((vn(x, y, 34, 11) - 0.5) * 1.5 + (vn(x, y, 8, 12) - 0.5) * 0.7) * w0 * (1 - w0) * 1.6), cano = this.at(this.cano, x, y), fl = this.at(this.floor, x, y), root = this.at(this.root, x, y), wall = this.at(this.wall, x, y), trod = this.at(this.trod, x, y);
    const dim = Math.min(0.85, cano * 0.5), n = vn(x, y, 9, 1) * 0.62 + vn(x, y, 3.4, 2) * 0.38, r = lat(x * 7 + 5, y * 3 + 1);
    // a darker line where a wall or trunk meets the ground
    if (wall < 1.6) return se === 3 ? 0x7c8698 : 0x3c3a2a; const grim = wall < 5 ? (5 - wall) * 0.14 : 0;
    // ---- the water's edge: wet mud, then rushes and moss, then the meadow
    const bk = this.at(this.bank, x, y); if (bk < 30 && trod > 2) {
      const e = bk + (n - 0.5) * 15 + (vn(x, y, 40, 2) - 0.5) * 16;
      if (e < 8) return se === 3 ? (n > 0.5 ? 0x9cb0c4 : 0x7e8ea4) : matPixel('mud', x, y, se, dim + (e < 3 ? 0.7 : 0.2));
      if (e < 21 && se !== 3) { const b = blades(x, y, 7, 6, 0.12, 0.8, 9); return b ? (b > 0 ? (se === 2 ? 0xb8a458 : 0x9aa852) : 0x3e5c34) : r < (e - 14) * 0.12 ? grass(x, y, se, wood, 1, 0, dim + 0.4) : mixc(G4[se][2], MUD[2], e < 12 ? 0.42 : 0.24); }
    }
    // ---- laid and trodden ground, the hardest first
    for (let q = this.kinds.length - 1; q >= 0; q--) {
      const k = this.kinds[q], d0 = this.at(this.D[q], x, y); if (d0 > 9) continue; const rough = this.rough.get(k) ?? 1;
      if (k === 'cobble' || k === 'flag') { // whole stones or none; the outer ones come loose
        const big = k === 'flag'; cells(x, y, big ? 17 : 8, big ? 11 : 6, 0.62, big ? 7 : 3); const e = cE, sx = cX, sy = cY, id = cId, dS = this.at(this.D[q], clamp(sx, z.x0, z.x1 - 1), clamp(sy, z.y0, z.y1 - 1)), keep = dS < -5 || dS + (id * 9 - 4) * rough < 0;
        if (keep && e >= (big ? 0.85 : 0.8)) { const c = matPixel(k, x, y, se, dim * 0.8 + grim); if (se === 3) { const s = vn(x, y, 13, 3) + vn(x, y, 40, 5) * 0.5; if (s > 0.78 - (dS > -5 ? 0.2 : 0)) return snowy(x, y, 0.5, dim); return mixc(c, 0xb8c6d6, 0.28); } return dS > -4 ? mixc(c, 0x5c6040, 0.12) : c; }
        if (d0 < -1.5 || keep) { if (se === 3) return r < 0.5 ? 0xb4c4d4 : 0x8c98a8; return dS > -7 && r < 0.62 ? G4[se][r < 0.3 ? 1 : 2] : r < 0.24 ? MOSS[1] : HUMUS[big ? 3 : 2]; }
        if (d0 < 5 + n * 3) { if (se === 3) break; if (n + d0 * 0.06 < 0.62) return soilTex(x, y, EARTH, 1, dim + 0.35); } // the bed they lie in
        continue;
      }
      if (k === 'moss' || k === 'litter') { if (d0 + (n - 0.5) * 16 * rough < 0) return matPixel(k, x, y, se, dim); continue; }
      if (k === 'deck') { if (d0 < 0) return se === 3 && vn(x, y, 12, 3) > 0.45 ? snowy(x, y, 0.6, 0) : matPixel('deck', x, y, se, grim); if (d0 < 2) return 0x3c2c1c; continue; }
      const e = d0 + (n - 0.5) * 9 * rough;
      if (e < 0) {
        if (se === 3) { const s = vn(x, y, 17, 6) * 0.7 + vn(x, y, 5, 7) * 0.4 + (d0 > -4 ? 0.18 : 0); return s > 0.56 ? snowy(x, y, 0.4, dim + 0.25) : mixc(matPixel(k, x, y, se, dim), 0x8a94a4, 0.3); }
        // the grass hangs over the edge: blades, then their shade
        const f = 1 + Math.floor(lat(x, y >> 3) * 3.4); for (let j = 1; j <= f; j++) { const up = this.at(this.D[q], x, Math.max(z.y0, y - j)) + ((vn(x, y - j, 9, 1) * 0.62 + vn(x, y - j, 3.4, 2) * 0.38) - 0.5) * 9 * rough; if (up >= 0 && !this.kinds.some((_, o) => o < q && this.at(this.D[o], x, Math.max(z.y0, y - j)) < -2)) return j < f || lat(x, 5) > 0.5 ? G4[se][j === f ? 1 : 2] : mixc(EARTH[0], HUMUS[1], 0.5); }
        const bare = this.kinds.some((_, o) => o < q && this.at(this.D[o], x, y) < -3);
        if (e > -2.4 && r < 0.5 && !bare) return mixc(matPixel(k, x, y, se, dim + 0.5), G4[se][1], 0.35); // olive where roots reach in
        if (wood > 0.45 || fl > 0.2) { const l = leafy(x, y, LEAFC[se], 31, (se === 2 ? 0.3 : 0.1) + fl * 0.12); if (l >= 0) return l; }
        const tuft = !bare && e > -7 && blades(x, y, 9, 3, 0.62, 0.5, 12); if (tuft) return G4[se][tuft > 0 ? 3 : 1];
        return matPixel(k, x, y, se, dim * 0.9 + (wood > 0.4 ? 0.3 : 0) + grim);
      }
    }
    // ---- at the foot of a tree: bare earth in no shape at all, roots' mould
    if (se !== 3 && root > 0) { const e = root + (n - 0.5) * 1.5; if (e > 1.5) return HUMUS[1]; if (e > 0.82) return n > 0.62 && r < 0.6 ? MOSS[r < 0.3 ? 1 : 2] : soilTex(x, y, wood > 0.4 ? HUMUS : EARTH, 1, dim + 0.7); }
    if (se === 3 && root > 0 && root + (n - 0.5) * 1.6 > 1) return n > 0.55 ? HUMUS[3] : 0x9aa8b8;
    // ---- what lies under the crowns
    if (fl > 0) { const pf = this.at(this.pinef, x, y), pt = se === 0 && this.at(this.petal, x, y) > fl * 0.6, P = pt ? PETAL : pf > fl * 0.6 ? NEEDLE : LEAFC[se], dn = fl * (se === 2 ? 0.95 : se === 3 ? 0.24 : pf > 0 ? 0.7 : pt ? 0.5 : 0.2) * (0.4 + 1.2 * vn(x, y, 15, 3)), l = leafy(x, y, P, 5, dn); if (l >= 0) return mixc(l, 0x243020, pt ? 0.04 : 0.1 + dim * 0.25); }
    if (se === 2 && wood < 0.4 && fl <= 0) { const l = leafy(x, y, LEAFC[2], 9, 0.012); if (l >= 0) return l; }
    if (wood > 0.3 && se !== 3) { // the wood's floor opens under closed crowns
      const o = vn(x, y, 30, 8) * 0.7 + vn(x, y, 9, 9) * 0.3 + (cano - 0.4) * 0.22 + (wood - 1) * 0.5; if (o > 0.66) { const l = leafy(x, y, LEAFC[se], 17, 0.3); return l >= 0 ? mixc(l, 0x2a3020, 0.25) : soilTex(x, y, HUMUS, 1, dim + 0.1); } if (o < 0.17 && vn(x, y, 12, 4) > 0.42) return matPixel('moss', x, y, se, dim + 0.5);
      const l = leafy(x, y, LEAFC[se], 23, se === 2 ? 0.2 : 0.035); if (l >= 0) return mixc(l, 0x2a3020, 0.25);
    }
    if (se === 3 && wood > 0.4 && vn(x, y, 24, 8) + cano * 0.35 > 0.98) return leafy(x, y, LEAFC[3], 5, 0.4) >= 0 ? HUMUS[3] : HUMUS[2];
    if (wall < 6 && se !== 3 && n + wall * 0.09 < 0.66) return soilTex(x, y, EARTH, 1, 0.75 + grim); // rain-washed foot of a wall
    const worn = trod < 16 ? ease(1 - trod / 16) * 0.7 : 0;
    if (se === 3) { const b = blades(x, y, 17, 4, 0.62, 0.42, 14); if (b) return b > 0 ? 0xa89a68 : 0x7c7450; }
    return grass(x, y, se, wood, Math.max(this.at(this.lushF, x, y), wall < 12 ? 0.6 : 0), worn, dim * 0.75);
  }
  /** Paint part of the zone (rows y0..y1) into a chunk's pixels. */
  paint(px: Uint32Array, W: number, cx: number, cy: number, r0: number, r1: number, se: number) {
    const { z } = this, a = Math.max(0, z.x0 - cx), b = Math.min(W, z.x1 - cx); for (let j = Math.max(r0, z.y0 - cy); j < Math.min(r1, z.y1 - cy); j++) for (let i = a; i < b; i++) { const c = this.pixel(cx + i, cy + j, se); if (c >= 0) px[j * W + i] = (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0; }
  }
}
/** A way's own curve through its points (Catmull-Rom), as feet would go. */
export function bend(p: [number, number][]): [number, number][] {
  if (p.length < 3) return p; const o: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 10)); for (let k = 0; k < n; k++) { const t = k / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } }
  o.push(p[p.length - 1]); return o;
}
