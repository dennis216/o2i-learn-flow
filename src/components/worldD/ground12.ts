// Round 12: the ground, calm. Every material is one flat colour with a few
// marks of a definite shape on it (a tuft, a pebble, a rut, a drift's lip),
// never noise; and a colour changes only where something real is the cause:
// the shade of a crown, the lee of a wall, the bank of a stream, feet.
//   - grass closes over earth in blades, from both sides of a way;
//   - all stone is one stone: paving, kerbs, steps and walls share a ramp
//     and a pixel; paving is flat (soft joints), walls and steps have height;
//   - snow is laid in layers: white, a blue step under each lip, a clean
//     bank along everything that is kept open.
import { FLOOR_OF, NEEDLED, rnd } from './play/flora';

export type Mat = 'earth' | 'sandy' | 'gravel' | 'mud' | 'pave' | 'cobble' | 'flag' | 'deck' | 'moss' | 'litter' | 'bed' | 'trail';
export const MATS: [Mat | 'short' | 'lush' | 'forest' | 'snow' | 'wall' | 'steps', string][] = [['short', '普通草地'], ['lush', '茂密草地'], ['forest', '林下草地'], ['earth', '泥土小路'], ['sandy', '沙土主路'], ['gravel', '碎石'], ['mud', '湿泥'], ['bed', '花圃土'], ['cobble', '小镇街道'], ['pave', '广场铺装'], ['flag', '入口步石'], ['wall', '挡土墙'], ['steps', '石阶'], ['deck', '木平台'], ['moss', '青苔'], ['snow', '积雪']];

const LAT = new Float32Array(65536); for (let i = 0; i < 65536; i++) LAT[i] = rnd(i & 255, i >> 8, 91);
const lat = (x: number, y: number) => LAT[(x & 255) + ((y & 255) << 8)];
export function vn(x: number, y: number, s: number, o = 0) { const X = x / s + o * 17.3, Y = y / s + o * 9.7, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = lat(i, j), q = lat(i + 1, j), r = lat(i, j + 1), t = lat(i + 1, j + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v; }
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mixc = (a: number, b: number, f: number) => { const r = (a >> 16) + ((b >> 16) - (a >> 16)) * f, g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * f, l = (a & 255) + ((b & 255) - (a & 255)) * f; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(l); };

// ------------------------------------------------------------- colours
type R = number[];
/** deep shade, shade, the lawn, worn, tip */
const G4: R[] = [
  [0x4a8440, 0x5f9c44, 0x77b34c, 0x8bc258, 0xa6d46c],
  [0x3b7a3c, 0x4c913f, 0x60a843, 0x76b84e, 0x92cb60],
  [0x726a32, 0x8a803a, 0xa29844, 0xb4a850, 0xcabc64],
  [0xa3b8d2, 0xc6d6e8, 0xe3ecf5, 0xeef4fa, 0xfbfdff],
];
const WOOD4: R[] = [[0x386b38, 0x457c3c, 0x578f42, 0x6aa24a, 0x84b656], [0x2c5f36, 0x376f3a, 0x46803e, 0x589446, 0x72a850], [0x584e2a, 0x6a5e30, 0x7e7038, 0x928242, 0xaa984e], G4[3]];
const EARTH: R = [0x7c5a36, 0x92693f, 0xa97e4c, 0xb98d58, 0xcaa06a], SANDY: R = [0x957648, 0xb08f58, 0xc7a669, 0xd3b478, 0xe2c78e], HUMUS: R = [0x4a3826, 0x5c462e, 0x6f5638, 0x826644, 0x967a54], MUD: R = [0x4a3828, 0x5e4833, 0x735a40, 0x876c4e, 0x9c8262];
export const STONE: R = [0x6b6154, 0x8c8171, 0xa59a87, 0xb5aa96, 0xc3b9a5, 0xd6cdbb];
const DECK: R = [0x4c3420, 0x6e4c2e, 0x8c643e, 0xa67c50, 0xbe9666], MOSS: R = [0x365a30, 0x4a7238, 0x5e8840, 0x769e4c, 0x92b45e];
const LEAFC: R[] = [[0x7a9a44, 0x5c7c38], [0x4f7a38, 0x6c8a3c], [0xc8702e, 0xdc9a3c, 0xaa4a2a, 0xe4b450], [0x8a7460, 0x74604c]], PETAL: R = [0xf0b8c8, 0xfadce2, 0xe49cb2], NEEDLE: R = [0x7a5a36, 0x8e6c44];

// ----------------------------------------------------- marks with a shape
// l light, d dark; anything else is the ground itself
const TUFTS = [['..l..', 'd.l.d', '.dld.', '..d..'], ['l..d', '.ld.', '.dd.'], ['d.l', '.dd', '.d.'], ['.l..l', 'd.ld.', '.dddd', '..d..']];
const TALL = [['..l.....', '..l..l..', 'l..l.ld.', '.d.ldd.d', '.ddlddd.', '..ddddd.'], ['....l...', '.l..l..d', '..l.ld.d', 'd.dlddd.', '.ddddd..', '..ddd...'], ['.l...l.', '..l.l.d', 'd.lld.d', '.dddddd', '..ddd..']];
/** A mark from a set, one to a cell at most, set where it falls. -1 dark, 1 light. */
function mark(x: number, y: number, set: string[][], cw: number, ch: number, chance: number, s: number): number {
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) {
    const gx = Math.floor(x / cw) - i, gy = Math.floor(y / ch) - j, h = lat(gx * 7 + s, gy * 11 + s); if (h > chance) continue;
    const m = set[Math.floor(lat(gx * 3 + s, gy * 5) * set.length)], u = x - gx * cw - Math.floor(lat(gx + s, gy * 3) * (cw - 3)), v = y - gy * ch - Math.floor(lat(gy + s, gx * 3) * (ch - 3)); if (v < 0 || u < 0 || v >= m.length || u >= m[v].length) continue;
    const c = m[v][u]; if (c === 'l') return 1; if (c === 'd') return -1;
  }
  return 0;
}
const PEB = [['ll', 'dd'], ['lll', 'ddd'], ['l', 'd']], DASH = [['ddd'], ['dd'], ['dddd', '.dd.']];
const LEAFM = [['ll.', '.ld'], ['.l', 'ld'], ['lld'], ['l.', 'dl']];
/** Lawn: flat, with tufts in company and bare quiet between. */
function lawn(x: number, y: number, se: number, tone: number, lush: number, wood: boolean): number {
  if (se === 3) return snow(x, y, tone);
  const P = (wood ? WOOD4 : G4)[se], base = P[clamp(tone, 0, 4)];
  const t = lush > 0.45 ? mark(x, y, TALL, 9, 6, 0.86, 31) : 0; if (t) return P[clamp(tone + (t > 0 ? 1 : -1), 0, 4)];
  const co = vn(x, y, 84, 3), m = mark(x, y, TUFTS, 15, 12, co > 0.52 ? 0.5 : co > 0.4 ? 0.16 : 0.03, 7); if (!m) return base;
  return m > 0 ? mixc(base, P[clamp(tone + 1, 0, 4)], 0.85) : mixc(base, P[clamp(tone - 1, 0, 4)], 0.8);
}
// what grows wild in open grass: clover, bent dry blades, small flowers
const CLOVER = [['.l.l', 'ldld', '.dd.'], ['l.l.', 'dldl', '.d.d'], ['.l.', 'ldl', '.d.']], BENT = [['l...', '.l.l', '..ld', '..d.'], ['...l', 'l.l.', 'dl..', '.d..'], ['.l..', '.l.l', 'd.l.', '.dd.']], BLOOM = [['l', 'd'], ['l.l', 'dd.'], ['.l', 'ld', 'd.']];
const DRY: R = [0xc4bf62, 0xbdb858, 0xb0803c], FLOW: R[] = [[0xf6f2e4, 0xf4d95c, 0xf6f2e4, 0xe9a6bc], [0xf4d95c, 0xf6f2e4, 0xa9b8ec, 0xf4d95c], [0xe2a05a, 0xe8d8b0, 0xc88a94, 0xe2a05a]];
/** Open grass nobody has turned over yet, on the same ground as every lawn:
 * drifts of longer and of shorter grass that end in blades, clover in
 * company, a few flowers and dry stalks, here and there thin earth showing.
 * trod: how far from a way; bank: how far from water. */
function meadow(x: number, y: number, se: number, tone: number, trod: number, bank: number): number {
  const P = G4[se], tooth = (lat(x, y >> 2) - 0.5) * 0.05 + (lat(x >> 1, y >> 3) - 0.5) * 0.03;
  const tall = vn(x, y, 62, 31) * 0.66 + vn(x, y, 19, 32) * 0.34 + tooth + clamp(1 - (bank - 14) / 26) * 0.16, thin = vn(x, y, 34, 41) * 0.62 + vn(x, y, 11, 42) * 0.38 - tooth + clamp(1 - trod / 20) * 0.17;
  let c = P[tone];
  if (tone === 2) {
    if (tall > 0.72) c = mixc(P[2], P[1], 0.52); else if (tall > 0.61) c = mixc(P[2], P[1], 0.24); else if (tall < 0.31) c = mixc(P[2], P[3], 0.34);
    if (thin > 0.81) { // earth between the roots
      if (thin > 0.835) { const k = mark(x, y, TUFTS, 9, 7, 0.55, 13); return k > 0 ? P[3] : k < 0 ? P[1] : mark(x, y, PEB, 15, 11, 0.2, 57) > 0 ? EARTH[4] : mixc(EARTH[3], c, se === 2 ? 0.1 : 0.22); }
      c = mixc(c, EARTH[4], 0.34);
    }
  }
  if (tall > 0.66) { const t = mark(x, y, TALL, 13, 10, tall > 0.74 ? 0.62 : 0.34, 31); if (t) return mixc(c, P[t > 0 ? 3 : 0], t > 0 ? 0.6 : 0.5); }
  const cl = vn(x, y, 27, 36); if (cl > 0.72 && tall < 0.66) { const t = mark(x, y, CLOVER, 6, 5, 0.72, 37); if (t) return t > 0 ? mixc(P[2], P[3], 0.5) : mixc(P[1], P[0], 0.25); }
  const fl = vn(x, y, 44, 38); if (fl > 0.6) { const f = mark(x, y, BLOOM, 13, 11, (fl - 0.56) * 1.3, 39); if (f > 0) return FLOW[se][Math.floor(vn(x, y, 30, 40) * 4) & 3]; if (f < 0) return P[1]; }
  const d = mark(x, y, BENT, 31, 23, tall < 0.42 ? 0.34 : 0.14, 47); if (d) return d > 0 ? mixc(c, DRY[se], 0.62) : mixc(c, P[1], 0.6);
  const co = vn(x, y, 84, 3), m = mark(x, y, TUFTS, 12, 10, co > 0.52 ? 0.56 : co > 0.38 ? 0.36 : 0.2, 7); if (!m) return c;
  return m > 0 ? mixc(c, P[clamp(tone + 1, 0, 4)], 0.8) : mixc(c, P[clamp(tone - 1, 0, 4)], 0.72);
}
/** Snow in layers. Long lips of drifts: white above, a blue step below. */
function snow(x: number, y: number, tone: number): number {
  const S = G4[3], base = S[clamp(tone, 0, 4)], cw = 46, ch = 20;
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) { const gx = Math.floor(x / cw) - i, gy = Math.floor(y / ch) - j; if (lat(gx * 7 + 3, gy * 13) > 0.34) continue; const L = 14 + Math.floor(lat(gx, gy * 3) * 22), u = x - gx * cw - Math.floor(lat(gx * 5, gy) * 20); if (u < 0 || u >= L) continue; const q = u / L, v = y - gy * ch - 4 - Math.floor(lat(gy * 5, gx) * 8) + Math.round(Math.sin(q * Math.PI) * 3), w = q > 0.2 && q < 0.8; if (v === 0) return S[4]; if (v === 1) return w ? S[clamp(tone - 1, 0, 4)] : base; if (v === 2 && q > 0.34 && q < 0.66) return S[clamp(tone - 1, 0, 4)]; }
  return base;
}
const ROOTM = [['..ll......', 'llddll....', 'dd..ddlll.', '......dddl', '.........d'], ['.....lll..', '..lllddd..', 'lldd......', 'dd........'], ['ll.....', 'ddll...', '..ddll.', '....dd.']], CRUMB = [['l'], ['d'], ['ld'], ['l', 'd']];
/** Round 17: earth by use. t: 0 at its edge, 1 along the middle, where feet
 * have packed it pale; the sides stay darker and hold the loose stones; a
 * wide road keeps the marks of wheels, a narrow one a few blades. */
function soil(x: number, y: number, P: R, tone: number, se: number, grit = 0.3, t = 0.6, half = 8): number {
  const side = clamp(1 - t * 1.5), wob = (vn(x, y, 21, 6) - 0.5) * 0.5 + (vn(x, y, 7, 16) - 0.5) * 0.22, u = t + wob;
  const p = mark(x, y, PEB, 17, 13, grit * (0.22 + side * 0.85), 51); if (p) return p > 0 ? mixc(P[4], 0xd8d0c0, 0.4) : P[0];
  const cr = mark(x, y, CRUMB, 7, 6, 0.1 + side * 0.32, 77); if (cr) return cr > 0 ? P[clamp(tone + 1, 0, 4)] : P[clamp(tone - 1, 0, 4)];
  let c = u < 0.16 ? mixc(P[1], P[2], 0.35) : u < 0.3 ? mixc(P[1], P[2], 0.75) : u < 0.62 ? P[2] : u < 0.92 ? P[3] : mixc(P[3], P[4], 0.45); if (tone < 2) c = mixc(c, P[1], 0.4);
  if (half > 10) { const w = Math.abs(t - 0.52 + (vn(x, y, 60, 9) - 0.5) * 0.16) * half; if (w < 1.5 && vn(x, y, 24, 19) > 0.38) c = mixc(c, P[1], w < 0.8 ? 0.55 : 0.3); }
  else if (se < 3 && t > 0.6 && vn(x, y, 30, 27) > 0.66) { const g = mark(x, y, TUFTS, 9, 8, 0.32, 63); if (g) return g > 0 ? G4[se][3] : G4[se][1]; }
  if (side > 0.35 && se < 3) { const g = mark(x, y, TUFTS, 11, 9, 0.34 * side, 67); if (g) return g > 0 ? G4[se][2] : G4[se][0]; }
  const m = mark(x, y, DASH, 19, 12, grit * 0.8, 23); if (m) return mixc(c, P[1], 0.45); return se === 3 ? mixc(c, 0xb8c4d2, 0.35) : c;
}
/** A path under trees: dark mould, leaves of the year before, roots across it. */
function trail(x: number, y: number, se: number, t: number): number {
  const r = mark(x, y, ROOTM, 34, 21, 0.4, 83); if (r) return r > 0 ? 0x9a7a52 : 0x3a2a1c;
  const l = mark(x, y, LEAFM, 8, 6, 0.2 + (1 - t) * 0.5, 9); if (l) { const c = LEAFC[2][Math.floor(lat(x >> 3, y >> 2) * 4)]; return l > 0 ? mixc(c, HUMUS[3], 0.4) : HUMUS[0]; }
  const u = t + (vn(x, y, 17, 6) - 0.5) * 0.6; if (se === 3) return mixc(u > 0.5 ? 0xaebdce : 0x98a6b8, HUMUS[3], 0.25); return u < 0.2 ? HUMUS[1] : u < 0.62 ? HUMUS[2] : u < 0.95 ? HUMUS[3] : mixc(HUMUS[3], HUMUS[4], 0.6);
}
// ------------------------------------------------------------ laid stone
let sE = 0, sId = 0, sX = 0, sY = 0;
/** Coursed stone: rows of slabs, joints that do not line up. sE: 0 in a joint. */
function course(x: number, y: number, w: number, h: number, s: number) {
  const r = Math.floor(y / h), off = Math.floor(lat(r * 7 + s, 3) * w), X = x + off, i = Math.floor(X / w), j0 = i * w + Math.floor((lat(i * 5 + s, r * 3) - 0.5) * w * 0.5), j1 = (i + 1) * w + Math.floor((lat(i * 5 + 5 + s, r * 3) - 0.5) * w * 0.5), k = X < j0 ? i - 1 : X >= j1 ? i + 1 : i, a = k === i ? j0 : k < i ? (i - 1) * w + Math.floor((lat((i - 1) * 5 + s, r * 3) - 0.5) * w * 0.5) : j1;
  sE = y - r * h === h - 1 || X === a ? 0 : 1; sId = lat(k * 11 + s, r * 13 + 5); sX = a - off + w / 2; sY = r * h + h / 2;
}
const slabTone = (id: number) => (id < 0.2 ? 2 : id > 0.84 ? 4 : 3);
/** Stones of several sizes that still close up: a bay is left whole or cut in
 * two, three or four, never like its neighbour. sX, sY: the stone's middle;
 * sU, sV: from its upper and left edge; sB: from its lower right. */
let sU = 0, sV = 0, sB = 0;
function ashlar(x: number, y: number, w: number, h: number, s: number) {
  const r = Math.floor(y / h), off = Math.floor(lat(r * 7 + s, 3) * w), X = x + off, i = Math.floor(X / w), v = y - r * h, u = X - i * w, k = lat(i * 5 + s, r * 9 + 1), c = Math.round(w * (0.36 + lat(i, r * 3 + s) * 0.28)), d = Math.round(h * (0.42 + lat(i * 3 + s, r) * 0.16));
  let x0 = 0, x1 = w, y0 = 0, y1 = h, n = 0;
  if (k < 0.2) { /* whole */ } else if (k < 0.46) { if (u < c) x1 = c; else { x0 = c; n = 1; } } else if (k < 0.6) { if (v < d) y1 = d; else { y0 = d; n = 1; } }
  else if (k < 0.8) { if (u < c) { x1 = c; if (v < d) y1 = d; else { y0 = d; n = 1; } } else { x0 = c; n = 2; } } else if (k < 0.92) { if (u >= c) { x0 = c; if (v < d) { y1 = d; n = 1; } else { y0 = d; n = 2; } } else x1 = c; }
  else { if (u < c) x1 = c; else { x0 = c; n = 1; } if (v < d) y1 = d; else { y0 = d; n += 2; } }
  sV = u - x0; sU = v - y0; sB = Math.min(x1 - 1 - u, y1 - 1 - v); sE = sB === 0 ? 0 : 1; sId = lat(i * 11 + n * 37 + s, r * 13 + n * 5 + 5); sX = i * w - off + (x0 + x1) / 2; sY = r * h + (y0 + y1) / 2;
}
const WARM: R = [0x6e6250, 0x8f826e, 0xa69a84, 0xb7ab95, 0xc5baa4, 0xd8cfbb], PALE: R = [0x6f6a60, 0x908a7e, 0xa8a294, 0xb9b3a5, 0xc7c1b3, 0xd9d5c8], COOL: R = [0x5a5f64, 0x7b8184, 0x949a9a, 0xa6acaa, 0xb6bcb8, 0xcdd2cd];
/** Paving. kind: a square of large mixed slabs, a street, or a lane of small
 * worn stones with grass between. t: 0 at the edge, 1 in the middle, where it
 * has been walked smooth. sea: 0 dry .. 1 at the water's edge. */
export function paving(kind: 'square' | 'street' | 'lane', x: number, y: number, se: number, t: number, sea = 0): number {
  if (kind === 'square') ashlar(x, y, 30, 20, 7); else if (kind === 'street') ashlar(x, y, 23, 15, 3); else ashlar(x, y, 14, 10, 29);
  const id = sId, P = sea > 0 ? COOL : id > 0.62 ? PALE : WARM, worn = clamp(t * 1.2) * (vn(x, y, 34, 71) - 0.25), wet = sea > 0 ? sea + (vn(x, y, 24, 72) - 0.5) * 0.9 : 0;
  if (!sE) { // the joint: earth, moss where few people step, sand by the sea
    const damp = vn(x, y, 19, 73) + (1 - t) * 0.3 + sea * 0.25; if (se < 3 && damp > (kind === 'lane' ? 0.62 : 0.86)) return damp > (kind === 'lane' ? 0.8 : 0.98) ? MOSS[1] : mixc(MOSS[1], P[1], 0.5); return chill(mixc(P[1], P[2], 0.55), se); }
  let c = P[id < 0.13 ? 2 : id > 0.88 ? 4 : 3]; if (id > 0.3 && id < 0.42) c = mixc(c, 0xb49a78, 0.24); else if (id > 0.5 && id < 0.6) c = mixc(c, 0x8e9698, 0.22);
  if (worn > 0.18) c = mixc(c, P[4], 0.5); const chip = lat(Math.round(sX) + 9, Math.round(sY)); // a corner gone, a crack across
  if (chip > 0.8 && sV + sU < 3) return chill(P[1], se); if (chip < 0.12 && sB > 1 && Math.abs(sV - sU * 1.3 - 3 + (lat(x, y >> 1) > 0.5 ? 1 : 0)) < 0.8) return chill(mixc(c, P[1], 0.6), se);
  if (sU === 0 || sV === 0) c = mixc(c, P[5], sU === 0 ? 0.42 : 0.24); else if (sB === 1) c = mixc(c, P[1], 0.24);
  const sp = mark(x, y, CRUMB, 9, 7, 0.16, 91); if (sp) c = mixc(c, sp > 0 ? P[5] : P[1], 0.3);
  if (wet > 0.62 && se < 3) c = mixc(c, 0x4a5a60, 0.34); else if (sea > 0 && wet > 0.4 && mark(x, y, PEB, 13, 9, 0.3, 93) > 0) c = 0xe4e8e2; if (sea > 0.3 && se < 3 && vn(x, y, 15, 74) > 0.78) c = mixc(c, MOSS[1], 0.45);
  if (kind === 'lane' && se < 3 && t < 0.5) { const g = mark(x, y, TUFTS, 13, 10, 0.3 * (1 - t), 95); if (g) return g > 0 ? G4[se][3] : G4[se][1]; }
  return chill(c, se);
}
/** Which stone of a lane this is, so that an edge follows whole stones. */
const sLane = (x: number, y: number) => { ashlar(x, y, 14, 10, 29); return sX * 0.37 + sY * 1.9; };
let cE = 0, cId = 0, cX = 0, cY = 0;
function cells(x: number, y: number, w: number, h: number, jit: number, s: number) {
  const gx = Math.floor(x / w), gy = Math.floor(y / h); let a = 1e9, b = 1e9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const I = gx + i, J = gy + j, px = (I + 0.5 + (J & 1) * 0.5 - 0.25 + (lat(I * 3 + s, J * 7) - 0.5) * jit) * w, py = (J + 0.5 + (lat(J * 5 + s, I * 3 + 9) - 0.5) * jit) * h, dx = (x - px) / w, dy = (y - py) / h, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; cX = px; cY = py; cId = lat(I * 11 + s, J * 13 + 5); } else if (d < b) b = d; }
  cE = (Math.sqrt(b) - Math.sqrt(a)) * Math.min(w, h);
}
const chill = (c: number, se: number) => (se === 3 ? mixc(c, 0x9fb2c8, 0.34) : c);
/** A retaining wall: v pixels below its top, h its height. */
export function wallPixel(x: number, v: number, h: number, se: number): number {
  if (v < 5) { if (se === 3) return v < 3 ? G4[3][4] : v < 4 ? G4[3][1] : chill(STONE[3], 3); const q = (x + 400) % 13; return v === 4 ? STONE[1] : q === 0 ? STONE[2] : v === 0 ? STONE[5] : STONE[4]; }
  if (h - v <= 2) return chill(v === h - 1 ? 0x4e483c : STONE[0], se);
  course(x, v - 5, 12, 7, 17); if (!sE) return chill(STONE[1], se); const top = (v - 5) % 7 === 0;
  if (se < 3 && sId > 0.93) return MOSS[top ? 2 : 1]; return chill(STONE[clamp(slabTone(sId) - 1 + (top ? 1 : 0), 0, 5)], se);
}
/** A flight of steps: v pixels below its top; side: from its nearer edge. */
export function stepPixel(v: number, side: number, x: number, se: number): number {
  if (side < 4) return side === 3 ? STONE[1] : se === 3 ? G4[3][side === 0 ? 1 : 4] : side === 0 ? STONE[3] : STONE[5];
  const q = ((v % 7) + 7) % 7; if (se === 3 && q < 3 && lat(x >> 2, Math.floor(v / 7) * 5) > 0.55) return G4[3][q === 2 ? 2 : 4];
  return chill(q === 0 ? STONE[5] : q < 4 ? ((x + Math.floor(v / 7) * 9) % 19 === 0 ? STONE[3] : STONE[4]) : q === 4 ? STONE[2] : STONE[1], se);
}
/** One pixel of a material by itself. d: how deep inside its edge (<0). */
export function matPixel(m: (typeof MATS)[number][0], x: number, y: number, se = 1, d = -20, half = 14): number {
  switch (m) {
    case 'short': return lawn(x, y, se, 2, 0, false);
    case 'lush': return lawn(x, y, se, 1, 1, false);
    case 'forest': return lawn(x, y, se, 2, 0.2, true);
    case 'snow': return snow(x, y, 2);
    case 'earth': case 'sandy': {
      const P = m === 'earth' ? EARTH : SANDY;
      if (se === 3) { // trodden snow; the wide road shows two dark ruts
        if (half > 11 && Math.abs(d + half * 0.52) < 1.6 && lat(x >> 3, y >> 3) > 0.3) return 0x9c9186; const k = mark(x, y, DASH, 15, 10, 0.4, 23); return k ? 0xaebdce : 0xc9d5e2; }
      return soil(x, y, P, 2, se, m === 'sandy' ? 0.4 : 0.3, clamp(-d / Math.max(5, half)), half);
    }
    case 'bed': { const v = ((y % 6) + 6) % 6; return se === 3 ? (v < 2 ? 0xb4c2d2 : G4[3][2]) : v === 0 ? HUMUS[1] : v === 3 ? HUMUS[3] : HUMUS[2]; }
    case 'mud': { const p = vn(x, y * 1.6, 22, 5); return p > 0.74 ? (se === 3 ? 0xb8cce0 : p > 0.8 && (y & 3) === 0 && lat(x >> 3, y) > 0.6 ? 0xa8bcbc : 0x6a7472) : p > 0.7 ? MUD[0] : soil(x, y, MUD, 2, se, 0.2); }
    case 'gravel': { // loose stones of three sizes in their own dust
      const t = clamp(-d / Math.max(5, half)) + (vn(x, y, 19, 76) - 0.5) * 0.6, big = vn(x, y, 26, 75) > 0.56 && t < 0.75; if (big) cells(x, y, 8, 6, 0.6, 2); else cells(x, y, 5, 4, 0.55, 2); const dust = mixc(STONE[2], 0xb8a888, 0.55); if (cId < 0.3 + t * 0.4) return chill(mark(x, y, CRUMB, 8, 6, 0.3, 53) < 0 ? STONE[1] : mixc(dust, STONE[4], clamp(t) * 0.35), se);
      const up = y < cY, c = cE < 0.8 ? STONE[1] : STONE[(cId < 0.55 ? 3 : cId > 0.86 ? 5 : 4) - (up ? 0 : 1)]; return chill(mixc(c, 0xb8a888, 0.16), se); }
    case 'pave': case 'cobble': return paving(m === 'pave' ? 'square' : half < 10 ? 'lane' : 'street', x, y, se, clamp(-d / Math.max(6, half)));
    case 'trail': return trail(x, y, se, clamp(-d / Math.max(5, half)));
    case 'flag': { cells(x, y, 12, 8, 0.42, 7); return chill(cE < 1.1 ? STONE[1] : STONE[slabTone(cId)], se); }
    case 'deck': { const b = Math.floor(y / 7), v = y - b * 7, sx = (x + Math.floor(lat(b, 3) * 40)) % 46; return v === 6 || sx === 0 ? DECK[0] : v === 0 ? DECK[4] : lat(b, Math.floor(x / 46)) > 0.6 ? DECK[3] : DECK[2]; }
    case 'moss': { const k = mark(x, y, TUFTS, 8, 6, 0.5, 5); return se === 3 ? snow(x, y, 2) : MOSS[2 + (k > 0 ? 1 : k < 0 ? -1 : 0)]; }
    case 'litter': { const l = mark(x, y, LEAFM, 6, 5, 0.6, 9), c = LEAFC[se][Math.floor(lat(x >> 3, y >> 2) * LEAFC[se].length)]; return l ? (l > 0 ? c : mixc(c, 0x3a2a1c, 0.3)) : se === 3 ? snow(x, y, 2) : HUMUS[2]; }
    case 'wall': return wallPixel(x, ((y % 40) + 40) % 40, 40, se);
    case 'steps': return stepPixel(y, 20, x, se);
  }
}

/** The floor beneath trees, for ground the finished zones do not cover. w: how
 * closed the crowns are, foot: how near a trunk (0..1), nd: 2 under needles. */
export function woodPixel(x: number, y: number, w: number, foot: number, nd: number): number {
  const wood = w + (vn(x, y, 64, 11) - 0.5) * 0.3 + (vn(x, y, 6, 12) - 0.5) * 0.12, inWood = wood > 0.46;
  if (wood <= 0.34 && foot <= 0) return -1;
  if (foot > 0.05) { const l = mark(x, y, LEAFM, 7, 5, foot * (nd === 2 ? 0.42 : 0.16), 5); if (l) { const P = nd === 2 ? NEEDLE : LEAFC[1], k = P[Math.floor(lat(x >> 3, y >> 2) * P.length)]; return l > 0 ? k : mixc(k, 0x2c3420, 0.28); } }
  const mould = moulder(x, y, wood); if (mould >= 0) return mould;
  const sh = foot + (vn(x, y, 5, 8) - 0.5) * 0.16; if (!inWood && wood > 0.34) { const c = lawn(x, y, 1, sh > 0.24 ? 1 : 2, 0, false); return mixc(c, lawn(x, y, 1, 2, 0, true), 0.45); }
  if (!inWood && sh <= 0.24) return -1;
  return lawn(x, y, 1, sh > (inWood ? 0.42 : 0.24) ? 1 : 2, 0, inWood);
}
/** Hollows of old leaves where the wood is closest. */
function moulder(x: number, y: number, wood: number, se = 1): number {
  if (wood < 0.74 || se === 3) return -1; const n = vn(x, y, 40, 14) + (vn(x, y, 7, 15) - 0.5) * 0.2 + Math.min(0.12, (wood - 0.9) * 0.3); if (n < 0.66) return -1;
  if (n < 0.69) return WOOD4[se][0]; const l = mark(x, y, LEAFM, 6, 5, 0.5, 9); if (!l) return mixc(HUMUS[2], WOOD4[se][1], 0.3); const c = LEAFC[2][Math.floor(lat(x >> 3, y >> 2) * 4)]; return l > 0 ? mixc(c, HUMUS[3], 0.55) : HUMUS[0];
}

// --------------------------------------------------------------- the land
export type Way = { k: Mat; w: number; pts: [number, number][]; rough?: number };
export type Spot = { k: Mat; x: number; y: number; rx: number; ry: number; rough?: number; box?: boolean };
export type Zone = { id: string; x0: number; y0: number; x1: number; y1: number; rim: number; ways: Way[]; spots: Spot[]; lush?: Spot[]; /** open grass with things growing in it */ wild?: boolean; /** by the sea: damp, moss and salt in its paving */ sea?: boolean; woods?: [number, number, number, number, number][] };
export type Stand = { x: number; y: number; k: string; v: number };
/** A built thing of stone in the ground: steps (way: 'y' down the page, 'x' across). */
export type Steps = { x0: number; y0: number; x1: number; y1: number; way: 'x' | 'y' };
export type Ctx = {
  wood: (x: number, y: number) => number;
  open: (x: number, y: number) => boolean;
  water: (x: number, y: number) => boolean;
  walls: [number, number, number, number][];
  trees: Stand[];
  /** Is this cell the face of a retaining wall of ours? */
  face?: (x: number, y: number) => boolean;
  steps?: Steps[];
};
const LOOSE = new Set<Mat>(['earth', 'sandy', 'trail', 'gravel', 'mud']);
const Q = 2, RANK: Record<string, number> = { litter: 0, moss: 0, trail: 1, mud: 1, earth: 2, bed: 2.5, sandy: 3, gravel: 4, flag: 5, cobble: 6, pave: 7, deck: 8 };
export class Land {
  private W: number; private H: number; private kinds: Mat[]; private D: Float32Array[]; private half: Float32Array[]; private rough: Map<Mat, number> = new Map();
  private woodF: Float32Array; private cano: Float32Array; private floor: Float32Array; private pinef: Float32Array; private petal: Float32Array; private bank: Float32Array; private trod: Float32Array; private wall: Float32Array; private lushF: Float32Array; private open: Uint8Array; private rim: Float32Array;
  private ox: number; private oy: number; private ey: number;
  /** `win`: only this part of the zone is wanted (a chunk and a margin round it); what lies outside is not worked out. */
  constructor(public z: Zone, private c: Ctx, win: { x0: number; y0: number; x1: number; y1: number } = z) {
    const ox = (this.ox = z.x0 + Math.max(0, Math.floor((win.x0 - z.x0) / Q)) * Q), oy = (this.oy = z.y0 + Math.max(0, Math.floor((win.y0 - z.y0) / Q)) * Q), ex = Math.min(z.x1, win.x1), ey = (this.ey = Math.min(z.y1, win.y1));
    const W = (this.W = Math.ceil((ex - ox) / Q) + 2), H = (this.H = Math.ceil((ey - oy) / Q) + 2), n = W * H, F = (v = 0) => new Float32Array(n).fill(v);
    this.kinds = [...new Set([...z.ways, ...z.spots].map((q) => q.k))].sort((a, b) => RANK[a] - RANK[b]); this.D = this.kinds.map(() => F(99)); this.half = this.kinds.map(() => F(14));
    this.woodF = F(); this.cano = F(); this.floor = F(); this.pinef = F(); this.petal = F(); this.bank = F(99); this.trod = F(99); this.wall = F(99); this.lushF = F(); this.open = new Uint8Array(n); this.rim = F();
    const box = (x0: number, y0: number, x1: number, y1: number, f: (i: number, x: number, y: number) => void) => { const a = Math.max(0, Math.floor((x0 - ox) / Q)), b = Math.min(W - 1, Math.ceil((x1 - ox) / Q)), d = Math.max(0, Math.floor((y0 - oy) / Q)), e = Math.min(H - 1, Math.ceil((y1 - oy) / Q)); for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) f(j * W + i, ox + i * Q, oy + j * Q); };
    for (const w of z.ways) {
      const K = this.kinds.indexOf(w.k), D = this.D[K], HF = this.half[K], P = bend(w.pts), R0 = w.w / 2, rg = w.rough ?? 1; this.rough.set(w.k, Math.max(this.rough.get(w.k) ?? 0, rg));
      for (let s = 1; s < P.length; s++) { const [ax, ay] = P[s - 1], [bx, by] = P[s], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, m = R0 + 26; box(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, (i, x, y) => { const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2), d = Math.hypot(x - ax - dx * t, (y - ay - dy * t) * 1.1) - R0 * (1 + ((vn(x, y, 78, 4) - 0.5) * 0.62 + (vn(x, y, 27, 24) - 0.5) * 0.34) * rg); if (d < D[i]) { D[i] = d; HF[i] = R0; } if (d < this.trod[i]) this.trod[i] = d; }); }
    }
    for (const q of z.spots) {
      const K = this.kinds.indexOf(q.k), D = this.D[K], HF = this.half[K]; this.rough.set(q.k, Math.max(this.rough.get(q.k) ?? 0, q.rough ?? 1));
      box(q.x - q.rx - 26, q.y - q.ry - 26, q.x + q.rx + 26, q.y + q.ry + 26, (i, x, y) => { const u = Math.abs(x - q.x), v = Math.abs(y - q.y); let d: number; if (q.box) { const a = u - q.rx, b = v - q.ry; d = Math.max(a, b) < 0 ? Math.max(a, b) : Math.hypot(Math.max(0, a), Math.max(0, b)); } else d = (Math.hypot(u / q.rx, v / q.ry) - 1) * Math.min(q.rx, q.ry); if (d < D[i]) { D[i] = d; HF[i] = 10; } if (q.k !== 'moss' && q.k !== 'litter' && d < this.trod[i]) this.trod[i] = d; });
    }
    for (const q of z.lush ?? []) box(q.x - q.rx, q.y - q.ry, q.x + q.rx, q.y + q.ry, (i, x, y) => { this.lushF[i] = Math.max(this.lushF[i], ease((1 - Math.hypot((x - q.x) / q.rx, (y - q.y) / q.ry)) * 2)); });
    box(z.x0, z.y0, z.x1 + 4, z.y1 + 4, (i, x, y) => { let w = 0; for (const [a, b] of [[0, 0], [16, 0], [-16, 0], [0, 14], [0, -14], [30, 0], [-30, 0], [0, 26], [0, -26]]) w += c.wood(x + a, y + b); this.woodF[i] = w / 9; this.open[i] = c.open(x, y) ? 1 : 0; if (c.water(x, y)) this.bank[i] = 0; const e = Math.min(x - z.x0, y - z.y0, z.x1 - x, z.y1 - y); this.rim[i] = clamp((e - vn(x, y, 90, 21) * 34 - vn(x, y, 26, 22) * 12) / (z.rim * 0.8)); });
    { const b = this.bank, k = (i: number, j: number, d: number) => { if (b[j] + d < b[i]) b[i] = b[j] + d; };
      for (let j = 1; j < H; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; k(q, q - 1, Q); k(q, q - W, Q); k(q, q - W - 1, Q * 1.4); k(q, q - W + 1, Q * 1.4); }
      for (let j = H - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const q = j * W + i; k(q, q + 1, Q); k(q, q + W, Q); k(q, q + W + 1, Q * 1.4); k(q, q + W - 1, Q * 1.4); } }
    for (const [wx, wy, rx, ry, a] of z.woods ?? []) box(wx - rx, wy - ry, wx + rx, wy + ry, (i, x, y) => { const e = ease((1 - Math.hypot((x - wx) / rx, (y - wy) / ry)) * 1.8); this.woodF[i] = a > 0 ? Math.max(this.woodF[i], e * a) : this.woodF[i] * (1 - e * -a); });
    for (const [x0, y0, x1, y1] of c.walls) box(x0 - 22, y0 - 22, x1 + 22, y1 + 22, (i, x, y) => { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1), d = Math.hypot(dx, dy); if (d < this.wall[i]) this.wall[i] = d; });
    for (const t of c.trees) { const f = FLOOR_OF[t.k]; if (!f) continue; const [rc, rl] = f;
      box(t.x - rc * 1.4, t.y - rc, t.x + rc * 1.4, t.y + rc, (i, x, y) => { const d = Math.hypot((x - t.x) / (rc * 1.1), (y - t.y + 1) / (rc * 0.56)); if (d < 1) this.cano[i] = Math.max(this.cano[i], 1 - d); const l = Math.hypot((x - t.x) / rl, (y - t.y - 1) / (rl * 0.55)); if (l < 1) { this.floor[i] = Math.max(this.floor[i], 1 - l); if (t.k === 'cherry') this.petal[i] = Math.max(this.petal[i], 1 - l); if (NEEDLED.has(t.k)) this.pinef[i] = Math.max(this.pinef[i], 1 - l); } }); }
  }
  private at(F: Float32Array, x: number, y: number) { const X = (x - this.ox) / Q, Y = (y - this.oy) / Q, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, k = j * this.W + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + this.W] * (1 - u) + F[k + this.W + 1] * u) * v; }
  isOpen(x: number, y: number) { const i = Math.floor((x - this.ox) / Q), j = Math.floor((y - this.oy) / Q); return i >= 0 && j >= 0 && i < this.W - 1 && j < this.H - 1 && !!this.open[j * this.W + i]; }
  /** How near a way or yard: below 0 is on it. */
  way(x: number, y: number) { const { z } = this; return x < z.x0 || y < z.y0 || x >= z.x1 || y >= z.y1 ? 99 : this.at(this.trod, x, y); }
  /** An edge, a little uneven: long slow bends and a few small ones. */
  private edge(F: Float32Array, x: number, y: number, r: number) { return this.at(F, x, clamp(y, this.oy, this.ey - 1)) + ((vn(x, y, 26, 1) - 0.5) * 7 + (vn(x, y, 8, 2) - 0.5) * 3.4) * r; }
  pixel(x: number, y: number, se: number): number {
    const { z, c } = this;
    for (const s of c.steps ?? []) if (x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) return s.way === 'y' ? stepPixel(y - s.y0, Math.min(x - s.x0, s.x1 - 1 - x), x, se) : stepPixel(x - s.x0, Math.min(y - s.y0, s.y1 - 1 - y), y, se);
    if (c.face?.(x, y)) { let u = 0, d = 0; while (u < 60 && c.face(x, y - u - 1)) u++; while (d < 60 && c.face(x, y + d + 1)) d++; if (u + d < 58) return wallPixel(x, u, u + d + 1, se); /* a wall that runs up the page: its top */ let l = 0; while (l < 12 && c.face(x - l - 1, y)) l++; let r = 0; while (r < 12 && c.face(x + r + 1, y)) r++; const q = ((y % 13) + 13) % 13; return se === 3 ? (r === 0 ? G4[3][1] : G4[3][4]) : r === 0 || l === 0 ? STONE[1] : q === 0 ? STONE[2] : l === 1 ? STONE[5] : STONE[4]; }
    if (!this.isOpen(x, y)) return -1;
    const wall = this.at(this.wall, x, y); if (wall < 1.4) return se === 3 ? 0x8493a8 : 0x3f4a2c;
    const lee = c.face?.(x, y - 3) || c.face?.(x, y - 6) || wall < 5;
    const bk = this.at(this.bank, x, y), trod = this.at(this.trod, x, y);
    if (bk < 22 && trod > 1) { const e = bk + (vn(x, y, 30, 2) - 0.5) * 8 + (vn(x, y, 7, 1) - 0.5) * 3; if (e < 5) return se === 3 ? 0x90a6c0 : MUD[e < 2.4 ? 1 : 2]; if (e < 7) return se === 3 ? G4[3][1] : MUD[4]; if (e < 15 && se < 3) return lawn(x, y, se, 1, 1, false); }
    // ---- laid and trodden ground, the hardest first
    for (let q = this.kinds.length - 1; q >= 0; q--) {
      const k = this.kinds[q], F = this.D[q], d0 = this.at(F, x, y); if (d0 > 9) continue; const rough = this.rough.get(k) ?? 1, half = this.at(this.half[q], x, y);
      if (k === 'pave' || k === 'cobble') { // straight kerbs of longer stones, then the courses
        const d = d0 + (vn(x, y, 40, 1) - 0.5) * 2; if (d >= 0) continue;
        if (se === 3 && d > -5 + (vn(x, y, 11, 3) - 0.5) * 4) return d > -2 ? G4[3][3] : G4[3][1];
        if (k === 'cobble' && half < 10 && se < 3) { /* a lane has no kerb: its last stones lie loose in the grass */ const e = d + (lat(Math.round(sLane(x, y)), 7) * 5); if (e > -1) continue; if (e > -2.2) return mixc(STONE[1], G4[se][1], 0.5); }
        else if (d > -4) { if (d > -1) return chill(STONE[1], se); const j = ((x + y * 2) % 23 + 23) % 23 === 0; return chill(j ? STONE[2] : STONE[4], se); }
        const hb = z.sea ? clamp(1 - bk / 46) * 0.8 + 0.05 : 0, c1 = paving(k === 'pave' ? 'square' : half < 10 ? 'lane' : 'street', x, y, se, clamp(-d / Math.max(6, half)), hb); return lee ? mixc(c1, 0x4a4438, 0.28) : c1;
      }
      if (k === 'flag') { cells(x, y, 12, 8, 0.42, 7); const e = cE, sx = cX, sy = cY, id = cId, dS = this.at(F, clamp(sx, z.x0, z.x1 - 1), clamp(sy, z.y0, z.y1 - 1)); if (dS + (id * 5 - 2) * rough < -1 && e >= 1.1) { const c1 = STONE[slabTone(id)]; return se === 3 ? (lat(Math.round(sx), Math.round(sy)) > 0.62 ? G4[3][2] : chill(c1, 3)) : lee ? mixc(c1, 0x4a4438, 0.25) : c1; } continue; }
      if (k === 'moss' || k === 'litter') { if (se < 3 && this.edge(F, x, y, 1.4) < 0) return matPixel(k, x, y, se); continue; }
      if (k === 'deck') { if (d0 < 0) { if (se < 3) return matPixel('deck', x, y, se); const n = vn(x, y * 1.7, 26, 8) * 0.65 + vn(x, y, 8, 9) * 0.35 + (d0 > -5 ? 0.16 : 0), j = ((y % 7) + 7) % 7; /* boards swept by feet, snow left at the edges and in the joints */ return n > 0.6 ? G4[3][n > 0.66 ? 3 : 1] : j === 6 && n > 0.36 ? G4[3][1] : mixc(matPixel('deck', x, y, 1), 0xa8b8cc, 0.2); } if (d0 < 2) return se === 3 ? (vn(x, y, 9, 4) > 0.42 ? G4[3][1] : 0x8c8c9c) : 0x3c2c1c; continue; }
      if (LOOSE.has(k) && d0 > -9 && d0 < 9) { // the verge: tongues of grass reach in, bare places are trodden out beyond it
        const fr = vn(x, y, 15, 81) * 0.62 + vn(x, y, 5, 82) * 0.38, hang = d0 + (fr - 0.5) * 17 * Math.min(1, half / 9) * Math.min(1, rough + 0.2); if (hang > 0 && d0 < 0) { if (trod < -half * 0.75) { /* the crown of the road stays bare */ } else { const c1 = lawn(x, y, se, se === 3 ? 2 : fr > 0.7 ? 1 : 2, fr > 0.74 ? 0.5 : 0, false); return hang < 1.3 && se < 3 ? mixc(G4[se][0], G4[se][1], 0.5) : c1; } }
        if (d0 >= 0 && hang < -1 && se < 3) { const c1 = matPixel(k, x, y, se, -0.6, half); return hang > -2.2 ? mixc(c1, G4[se][1], 0.5) : mixc(c1, G4[se][2], 0.16); }
      }
      const e = this.edge(F, x, y, rough); if (e >= 0) { if (se === 3 && e < 2.2 && trod >= -1) return G4[3][4]; continue; }
      const under = this.kinds.some((_, o) => o < q && this.at(this.D[o], x, y) < -3);
      if (!under) {
        if (se === 3) { if (e > -2) return G4[3][this.edge(F, x, y - 3, rough) >= 0 ? 0 : 1]; }
        else { // blades from the lawn above hang in, from the lawn below stand up
          const f = 1 + Math.floor(lat(x >> 1, 7) * 2.6 + lat(x, y >> 4) * 1.6), W = this.at(this.woodF, x, y) > 0.5 ? WOOD4 : G4;
          for (let j = 1; j <= f; j++) { if (this.edge(F, x, y - j, rough) >= 0) return j === f ? W[se][0] : W[se][1]; if (this.edge(F, x, y + j, rough) >= 0) return j === f ? W[se][2] : W[se][1]; }
          if (this.edge(F, x, y - f - 2, rough) >= 0) return (k === 'sandy' ? SANDY : k === 'gravel' ? STONE : EARTH)[1];
        }
      }
      const c1 = matPixel(k, x, y, se, e, half); return lee || this.at(this.cano, x, y) > 0.4 ? mixc(c1, 0x4a3c28, 0.2) : c1;
    }
    // ---- what the crowns let fall: leaves, needles, petals, one by one
    const fl = this.at(this.floor, x, y), wood = this.at(this.woodF, x, y) + (vn(x, y, 64, 11) - 0.5) * 0.3 + (vn(x, y, 6, 12) - 0.5) * 0.12, inWood = wood > 0.46;
    if (fl > 0.02) { const pf = this.at(this.pinef, x, y), pt = se === 0 && this.at(this.petal, x, y) > 0, P = pt ? PETAL : pf > 0.05 ? NEEDLE : LEAFC[se], dn = fl * (se === 2 ? 0.9 : pt ? 0.8 : se === 3 ? 0 : pf > 0.05 ? 0.3 : 0.12), l = mark(x, y, LEAFM, 7, 5, dn, 5); if (l) { const k = P[Math.floor(lat(x >> 3, y >> 2) * P.length)]; return l > 0 ? k : mixc(k, 0x2c3420, pt ? 0.12 : 0.28); } }
    if (inWood && trod > 4) { const m = moulder(x, y, wood, se); if (m >= 0) return m; }
    // ---- grass, in the light it has here
    const sh = this.at(this.cano, x, y) + (vn(x, y, 5, 8) - 0.5) * 0.16, evergreenShade = se === 3 ? this.at(this.pinef, x, y) + (vn(x, y, 6, 8) - 0.5) * 0.2 > 0.22 : sh > (inWood ? 0.42 : 0.24);
    const worn = !inWood && trod < 7 && trod > 0 && se < 3 && trod + (vn(x, y, 7, 4) - 0.5) * 6 < 3.5, tone = se === 3 ? (lee ? 0 : evergreenShade ? 1 : 2) : lee ? 0 : evergreenShade ? 1 : worn ? 3 : 2;
    const lushed = Math.max(this.at(this.lushF, x, y), wall < 11 ? 0.6 : 0);
    if (z.wild && se < 3 && !inWood && wood <= 0.34 && lushed <= 0.45) return meadow(x, y, se, worn && trod + (vn(x, y, 5, 44) - 0.5) * 5 > 2.4 ? 2 : tone, trod, bk);
    if (!inWood && wood > 0.34 && se < 3) return mixc(lawn(x, y, se, tone, 0, false), WOOD4[se][2], 0.45);
    return lawn(x, y, se, tone, lushed, inWood);
  }
  /** Paint part of the zone (rows r0..r1) into a chunk's pixels; at its rim it
   * passes into the island's older ground in a few even steps. */
  paint(px: Uint32Array, W: number, cx: number, cy: number, r0: number, r1: number, se: number) {
    const { z } = this, a = Math.max(0, z.x0 - cx), b = Math.min(W, z.x1 - cx);
    for (let j = Math.max(r0, z.y0 - cy); j < Math.min(r1, z.y1 - cy); j++) for (let i = a; i < b; i++) {
      let c = this.pixel(cx + i, cy + j, se); if (c < 0) continue; const o = j * W + i, rim = this.at(this.rim, cx + i, cy + j);
      if (rim < 1) { const f = Math.floor(clamp(rim + (vn(cx + i, cy + j, 9, 8) - 0.5) * 0.16) * 5) / 5; if (f <= 0) continue; if (f < 1) { const p = px[o]; c = mixc(((p & 255) << 16) | (p & 0xff00) | ((p >> 16) & 255), c, f); } }
      px[o] = (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;
    }
  }
}
/** A way's own curve through its points (Catmull-Rom), as feet would go. */
export function bend(p: [number, number][]): [number, number][] {
  if (p.length < 3) return p; const o: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 10)); for (let k = 0; k < n; k++) { const t = k / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } }
  o.push(p[p.length - 1]); return o;
}
