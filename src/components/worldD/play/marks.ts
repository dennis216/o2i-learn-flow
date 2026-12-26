// Round 9: the landmarks that are not houses: the windmill, the lighthouse,
// the ruins, the mine's mouth in its own rock, lookouts, the shrine, the
// drying racks, the sea cave. Drawn with the prop kit (solid shapes, lit
// from the upper left) or, for rock, facet by facet; moving parts (sails,
// the mill wheel, the lamp's beam) are drawn live over them.
import { paintProp, type Prim } from '@/viewlab/art/propKit';
import type { BaseKey } from '@/viewlab/art/palette';
import { block, bluff, CHALK, drape, knoll, maw, OCHRE, SLATE, stones } from './bluff';
import { Px, ramp, WOOD, STEEL, toCanvas, type Ramp } from './pixel';

const C = (n: number) => n as unknown as BaseKey;
export type Mark = { img: HTMLCanvasElement; ox: number; oy: number; foot: [number, number, number, number][]; glow?: [number, number, number][]; parts?: { m: Mark; dx: number; dy: number }[] };
const rnd = (a: number, b: number, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fromPrims = (prims: Prim[], foot: Mark['foot'], seed = 3, glow?: Mark['glow']): Mark => {
  const a = paintProp(prims, seed), c = document.createElement('canvas');
  c.width = a.w; c.height = a.h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), a.w, a.h), 0, 0);
  return { img: c, ox: a.ox, oy: a.oy, foot, glow };
};
const fromPx = (p: Px, foot: Mark['foot'], glow?: Mark['glow']): Mark => {
  const w = p.w, h = p.h, rgba = new Uint8ClampedArray(w * h * 4);
  p.buf.forEach((v, i) => { if (v >= 0) { rgba[i * 4] = v >> 16; rgba[i * 4 + 1] = (v >> 8) & 255; rgba[i * 4 + 2] = v & 255; rgba[i * 4 + 3] = 255; } });
  return { img: toCanvas({ w, h, ox: p.ox, oy: p.oy, rgba }), ox: p.ox, oy: p.oy, foot, glow };
};
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tone: BaseKey, mat?: 'plank' | 'stone' | 'brick' | 'metal', top?: BaseKey): Prim => ({ k: 'box', r: [x0, y0, z0, x1, y1, z1], tone, mat, top });
const cyl = (x: number, y: number, rad: number, z0: number, z1: number, tone: BaseKey, mat?: 'stone' | 'brick' | 'metal' | 'plank', top?: BaseKey): Prim => ({ k: 'cyl', c: [x, y], rad, ry: rad * 0.72, z: [z0, z1], tone, mat, top });

/** A cone roof of shingles: rings stepping in, single shingles a shade off. */
function cone(out: Prim[], x: number, y: number, r: number, z: number, h: number, ramp7: number[]) {
  const n = Math.round(h / 2);
  for (let i = 0; i < n; i++) { const k = i / n, q = r * (1 - k ** 1.25); out.push(cyl(x, y, q, z + i * 2, z + i * 2 + 2, C(ramp7[(i * 3 + (i % 2)) % 3]), undefined, C(ramp7[3]))); for (let a = 0.3 + (i % 2) * 0.3; a < 2.9; a += 0.62) out.push({ k: 'box', r: [x + Math.cos(a) * q - 1.5, y + Math.sin(a) * q * 0.72 - 0.5, z + i * 2, x + Math.cos(a) * q + 1.5, y + Math.sin(a) * q * 0.72 + 0.3, z + i * 2 + 1.6], tone: C(ramp7[a > 1.7 ? 3 : a > 0.9 ? 1 : 0]) }); }
}

function windmill(): Mark {
  const o: Prim[] = [], cy = -14;
  o.push(cyl(0, cy, 21, 0, 5, 'cobble', 'stone', 'stoneWarm'));
  for (let i = 0; i < 7; i++) o.push(cyl(0, cy, 18.5 - i * 0.35, 5 + i * 3, 8 + i * 3, 'stoneWarm', 'stone'));
  for (let i = 0; i < 18; i++) o.push(cyl(0, cy, 16 - i * 0.22, 26 + i * 2, 28 + i * 2, C(i % 6 === 5 ? 0xd2c6aa : 0xeee4cc)));
  // the gallery: a boarded walk round the tower at the first floor
  o.push(cyl(0, cy, 23, 25, 27.5, 'woodWarm', 'plank', 'woodHoney'));
  for (let a = 0.1; a < 3.1; a += 0.33) o.push(box(Math.cos(a) * 22 - 0.8, cy + Math.sin(a) * 16 - 0.6, 27, Math.cos(a) * 22 + 0.8, cy + Math.sin(a) * 16 + 0.6, 35, 'woodDark'));
  for (let a = 0.05; a < 3.1; a += 0.06) o.push(box(Math.cos(a) * 22 - 0.9, cy + Math.sin(a) * 16 - 0.6, 34, Math.cos(a) * 22 + 0.9, cy + Math.sin(a) * 16 + 0.7, 35.6, 'woodHoney'));
  // door, windows with their frames
  const fr = (x: number, z: number, w: number, h: number, y: number, tone: BaseKey) => { o.push(box(x - w / 2 - 1.5, y, z - 1.5, x + w / 2 + 1.5, y + 0.6, z + h + 1.5, 'cream')); o.push(box(x - w / 2, y + 0.4, z, x + w / 2, y + 0.9, z + h, tone)); };
  fr(0, 5, 11, 18, cy + 13.4, 'red'); o.push(box(3, cy + 14.2, 13, 4.4, cy + 14.8, 14.4, C(0xe0b850))); o.push(box(-7, cy + 13, 0, 7, cy + 18, 3, 'stone', 'stone', 'stoneWarm'));
  for (const [x, z] of [[-7, 40], [7, 40]]) { fr(x, z, 6, 8, cy + 10, C(0x5c98b4)); o.push(box(x - 0.5, cy + 10.8, z, x + 0.5, cy + 11.2, z + 8, 'cream')); }
  o.push(cyl(0, cy, 14, 62, 64, 'woodDark'));
  cone(o, 0, cy, 15, 64, 20, [0x9c4a34, 0xb65c40, 0xa85038, 0xd07a56]);
  o.push({ k: 'ball', c: [0, cy, 86], rad: 2, tone: C(0xe0b850) });
  o.push(cyl(0, cy + 12, 3.4, 62, 68, 'woodDark'));
  return fromPrims(o, [[-20, -28, 20, 0]], 5, [[0, -8, 26]]);
}
/** The windmill's sails, turning at the hub. */
export function drawSails(g: CanvasRenderingContext2D, x: number, y: number, t: number, wind = 1) {
  const p = new Px(108, 108, 54, 54), a0 = t * 0.55 * wind;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), L = 48;
    const at = (u: number, v: number): [number, number] => [c * u - s * v, s * u + c * v];
    for (let u = 12; u < L; u += 0.5) for (let v = 1; v < 12; v += 0.5) { const k = Math.floor(u / 6) % 2, e = u > L - 1.2 || u < 13 || v > 10.8; p.set(...at(u, v), e ? 0x5e3c22 : Math.abs((u % 6) - 3) < 0.4 || Math.abs(v - 6) < 0.4 ? 0xa8845a : k ? 0xf6eeda : 0xe8dcc0); }
    p.line(...at(0, 0), ...at(L, 0), 0x3e2616, 2); p.line(...at(2, -0.8), ...at(L - 1, -0.8), 0xb47a3c);
  }
  p.ball(0, 0, 4, 4, WOOD); p.set(-1, -1, 0xffe0a0);
  p.outline(0x3a2618);
  const m = toCanvas(pxImg(p)); g.drawImage(m, Math.round(x) - p.ox, Math.round(y) - p.oy);
}
const pxImg = (p: Px) => { const rgba = new Uint8ClampedArray(p.w * p.h * 4); p.buf.forEach((v, i) => { if (v >= 0) { rgba[i * 4] = v >> 16; rgba[i * 4 + 1] = (v >> 8) & 255; rgba[i * 4 + 2] = v & 255; rgba[i * 4 + 3] = 255; } }); return { w: p.w, h: p.h, ox: p.ox, oy: p.oy, rgba }; };
/** The watermill's wheel, seen a little from the side. */
export function drawWheel(g: CanvasRenderingContext2D, x: number, y: number, t: number, still = false) {
  const p = new Px(28, 62, 14, 31), rx = 9, ry = 26;
  for (let i = 0; i < 10; i++) { const a = t * 0.8 + (i * Math.PI) / 5, X = Math.cos(a) * rx, Y = Math.sin(a) * ry; p.line(0, 0, X, Y, 0x64381c, 2); const w = 6; for (let k = -w; k <= w; k++) { p.set(X * 0.95 + k * 0.7, Y * 0.95, Math.sin(a) > 0.6 ? 0x7ab8d8 : 0xb47a3c); p.set(X * 0.95 + k * 0.7, Y * 0.95 + 1, 0x64381c); } }
  for (let a = 0; a < 6.3; a += 0.03) for (const d of [-4, 4]) { p.set(Math.cos(a) * rx * 0.55 + d, Math.sin(a) * ry, d < 0 ? 0xdcae68 : 0x8c5528); p.set(Math.cos(a) * rx * 0.55 + d, Math.sin(a) * (ry - 1), 0x64381c); }
  p.ball(0, 0, 3, 3, STEEL); p.outline(0x2e1c12);
  g.drawImage(toCanvas(pxImg(p)), Math.round(x) - 14, Math.round(y) - 31);
  if (still) return;
  g.fillStyle = '#d8f2ff'; for (let i = 0; i < 9; i++) { const q = (t * 1.6 + i / 9) % 1; g.fillRect(Math.round(x - 10 + rnd(i, 3) * 20), Math.round(y + 24 - q * 7 + q * q * 9), 2, 1); }
}

function lighthouse(): Mark {
  const o: Prim[] = [], cy = -13;
  o.push(cyl(0, cy, 22, 0, 4, 'cobble', 'stone', 'stoneWarm'), cyl(0, cy, 19, 4, 14, 'stone', 'stone', 'stoneWarm'));
  for (let i = 0; i < 46; i++) { const z = 14 + i * 2, red = Math.floor(i / 9) % 2 === 1; o.push(cyl(0, cy, 15.5 - i * 0.12, z, z + 2, C(red ? 0xc4523e : 0xf0eadc), undefined)); }
  const fr = (x: number, z: number, w: number, h: number, y: number, tone: BaseKey) => { o.push(box(x - w / 2 - 1.5, y, z - 1.5, x + w / 2 + 1.5, y + 0.6, z + h + 1.5, 'cream')); o.push(box(x - w / 2, y + 0.4, z, x + w / 2, y + 0.9, z + h, tone)); };
  fr(0, 4, 11, 19, cy + 14, 'blue'); o.push(box(-8, cy + 13, 0, 8, cy + 19, 3.6, 'stone', 'stone', 'stoneWarm'));
  for (const [x, z] of [[-3, 40], [4, 64], [-2, 86]]) fr(x, z, 5, 8, cy + 9.6, C(0x4c88a8));
  // the gallery and the lantern room
  o.push(cyl(0, cy, 14, 106, 109, 'iron', 'metal', 'stone'));
  for (let a = 0.05; a < 3.1; a += 0.28) o.push(box(Math.cos(a) * 13 - 0.5, cy + Math.sin(a) * 9.4, 109, Math.cos(a) * 13 + 0.5, cy + Math.sin(a) * 9.4 + 0.6, 116, 'iron'));
  for (let a = 0; a < 3.14; a += 0.07) o.push(box(Math.cos(a) * 13 - 0.6, cy + Math.sin(a) * 9.4, 115.4, Math.cos(a) * 13 + 0.6, cy + Math.sin(a) * 9.4 + 0.7, 116.6, C(0x8a8c98)));
  o.push(cyl(0, cy, 8, 109, 122, C(0xffe9a0)));
  for (const a of [0.35, 1, 1.57, 2.14, 2.8]) o.push(box(Math.cos(a) * 8 - 0.7, cy + Math.sin(a) * 5.8 - 0.2, 109, Math.cos(a) * 8 + 0.7, cy + Math.sin(a) * 5.8 + 0.6, 122, 'iron'));
  cone(o, 0, cy, 10.5, 122, 12, [0x9c3a30, 0xb84a3c, 0xaa4236, 0xd86a54]);
  o.push({ k: 'ball', c: [0, cy, 135], rad: 2, tone: C(0xe0b850) });
  return fromPrims(o, [[-20, -26, 20, 1]], 9, [[0, -10, 26]]);
}
/** The lamp's sweep over sea and land after dark. */
export function drawBeam(g: CanvasRenderingContext2D, x: number, y: number, t: number, k: number) {
  if (k < 0.05) return;
  const a = t * 0.35;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const d of [0, Math.PI]) for (const [w, al] of [[0.16, 0.05], [0.1, 0.07], [0.05, 0.1]]) {
    g.fillStyle = `rgba(255,236,170,${(al * k).toFixed(3)})`; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(a + d - w) * 420, y + Math.sin(a + d - w) * 250); g.lineTo(x + Math.cos(a + d + w) * 420, y + Math.sin(a + d + w) * 250); g.fill();
  }
  g.fillStyle = `rgba(255,240,180,${0.5 * k})`; g.fillRect(x - 6, y - 5, 12, 10); g.restore();
}

function lookout(hill: boolean): Mark {
  const o: Prim[] = [], z = hill ? 34 : 26;
  for (const [x, y] of [[-15, -20], [13, -20], [-15, 0], [13, 0]]) { o.push(box(x - 1, y - 1, 0, x + 3, y + 2, 3, 'stone', 'stone')); o.push(box(x, y, 0, x + 2.4, y + 2, z + 26, 'woodWarm', undefined, 'woodHoney')); }
  for (let k = 0; k < 24; k++) { o.push(box(-14 + k * 1.15, 0.6, 5 + k * (z - 10) / 24, -12 + k * 1.15, 1.6, 7.5 + k * (z - 10) / 24, 'woodDark')); o.push(box(13 - k * 1.15, 0.2, 5 + k * (z - 10) / 24, 15 - k * 1.15, 1, 7.5 + k * (z - 10) / 24, 'woodDark')); }
  o.push(box(-18, -22, z, 18, 4, z + 3, 'woodWarm', 'plank', 'woodHoney'));
  for (const zz of [z + 9, z + 13]) { o.push(box(-17, 2.6, zz, 17, 3.6, zz + 1.6, 'woodHoney')); o.push(box(-17, -21, zz, -16, 3, zz + 1.4, 'woodHoney')); o.push(box(16, -21, zz, 17, 3, zz + 1.4, 'woodHoney')); }
  for (let x = -16; x < 17; x += 5) o.push(box(x, 2.6, z + 3, x + 1.2, 3.4, z + 13, 'woodDark'));
  // the ladder, the spyglass on its stand
  for (const x of [-4, 4]) o.push(box(x, 5, 0, x + 1.4, 6, z + 12, 'woodHoney')); for (let q = 3; q < z + 4; q += 4) o.push(box(-3, 5.2, q, 5, 6, q + 1.4, 'woodDark'));
  o.push(box(10, -2, z + 3, 11.4, -1, z + 14, 'iron')); for (let k = 0; k < 9; k++) o.push({ k: 'ball', c: [6 + k, -1, z + 13 + k * 0.5], rad: 1.6 + k * 0.08, tone: C(0xc89a48) });
  const R = hill ? [0x3f6e44, 0x4c8450, 0x46784a, 0x6ca45c] : [0x7a5440, 0x926848, 0x865e44, 0xb0865a];
  for (let q = 0; q < 8; q++) { const a = q * 2.1; o.push(box(-21 + a, -25 + q * 1.6, z + 26 + q * 1.8, 21 - a, 7 - q * 1.7, z + 27.8 + q * 1.8, C(R[q % 3]), undefined, C(R[q % 3]))); for (let x = -20 + a + ((q * 3) % 5); x < 19 - a; x += 6) o.push(box(x, 6.2 - q * 1.7, z + 26.4 + q * 1.8, x + 3, 7.3 - q * 1.7, z + 28 + q * 1.8, C(R[3]))); }
  return fromPrims(o, [[-16, -21, -11, 2], [12, -21, 17, 2], [-16, -21, 17, -16]], 7);
}

/** The shrine's roof: four tiled slopes sweeping up at the corners, ribs running to a gilt knob. */
function hippedRoof(): Px {
  const p = new Px(56, 60, 28, 56), T = ramp(0x173c44, 0x2a646c, 0x3c868c, 0x5aa8a6, 0x8fd0c4), top = -51, eave = -22;
  for (let y = top; y <= eave; y++) {
    const k = (y - top) / (eave - top), front = 1.5 + 19.5 * k ** 1.35, out = y < -36 ? 1.5 + 18.5 * ((y - top) / 15) ** 0.8 : 20 + (y + 36) * 0.09;
    for (let x = -Math.round(out); x <= Math.round(out); x++) {
      const face = Math.abs(x) <= front ? 0 : x < 0 ? -1 : 1;
      let n = face ? (face < 0 ? 2.7 : 0.9) : 2;
      if (!face) { const rib = Math.abs(((x / front) * 5 + 50.5) % 1 - 0.5); if (rib > 0.36) n -= 0.9; else if (rib < 0.12) n += 0.7; if ((y - top) % 5 === 4) n -= 0.6; }
      else if ((y - top + Math.floor(Math.abs(x) / 3)) % 4 === 3) n -= 0.7;
      if (Math.abs(Math.abs(x) - front) < 0.8) n = x < 0 ? 4 : 3; // the hips
      if (Math.abs(x) >= Math.round(out)) n = 0;
      p.set(x, y, T[Math.max(0, Math.min(4, Math.round(n)))]);
    }
  }
  // the eave: tile ends, a gilt board, its shadow; the corners turn up
  for (let x = -22; x <= 22; x++) {
    const y = eave + 1 - Math.round((Math.abs(x) / 22) ** 4 * 3);
    p.set(x, y, (x + 44) % 4 < 2 ? T[4] : T[2]).set(x, y + 1, 0xd8a848).set(x, y + 2, 0x8a5a24); if (Math.abs(x) < 20) p.set(x, y + 3, 0x4a2420);
  }
  for (const s of [-1, 1]) p.set(s * 23, eave - 4, 0xf0c860).set(s * 23, eave - 3, 0xb07c30);
  p.ball(0, top - 1, 2.6, 2.6, ramp(0x7a4a14, 0xb8802c, 0xe0b04a, 0xf8d478, 0xfff2c0)); p.set(0, top - 5, 0xf8d478);
  return p;
}
function shrine(): Mark {
  const o: Prim[] = [];
  o.push(box(-18, -18, 0, 18, 4, 3, 'stoneWarm', 'stone', C(0xb8b09c)), box(-13, -15, 3, 13, 0, 6, 'stone', 'stone', C(0xc4bca8)));
  for (const [x, y] of [[-10, -13], [8, -13], [-10, -3], [8, -3]]) o.push(box(x, y, 6, x + 3, y + 3, 26, C(0xb84a3c), undefined, C(0xd8705a)));
  o.push(box(-6, -12, 6, 6, -6, 13, 'stoneWarm', 'stone')); o.push({ k: 'ball', c: [0, -8, 17], rad: 4.4, tone: C(0x6cc0c8) }, { k: 'ball', c: [-1.4, -7, 19], rad: 1.2, tone: C(0xe8fcff) });
  o.push(box(-13, -15, 25, 13, 1, 28, C(0x8a3a30), undefined, C(0xa84c3c)));
  for (const x of [-15, 13]) { o.push(box(x, 0, 3, x + 3, 3, 11, 'stone', 'stone')); o.push(box(x - 0.6, -0.6, 11, x + 3.6, 3.6, 15, C(0xffe08a))); o.push(box(x - 1, -1, 15, x + 4, 4, 16.6, 'stoneWarm')); }
  return over(fromPrims(o, [[-17, -17, 17, 2]], 4, [[-13, -2, 24], [15, -2, 24]]), hippedRoof());
}

/** Drying racks: poles, lines of fish, a net over the end. */
function racks(): Mark {
  const p = new Px(76, 50, 38, 44);
  for (const y of [-12, 0]) {
    for (const x of [-32, -11, 10, 31]) p.bar(x, y, x + (y ? 1 : 0), y - 26, 1.6, WOOD);
    for (const z of [25, 14]) { p.line(-32, y - z, 31, y - z, 0x64381c); p.line(-32, y - z - 1, 31, y - z - 1, 0xdcae68);
      for (let x = -28; x < 30; x += 7) if (Math.abs(x + 11) > 2) { const r = rnd(x, y + z); const R: Ramp = r > 0.5 ? STEEL : ramp(0x5a3018, 0x9a5a34, 0xc88050, 0xe8a878, 0xffd8a8); p.ball(x, y - z + 4.5, 1.6, 3.6, R); p.set(x - 1, y - z + 9, R[1]).set(x + 1, y - z + 9, R[1]).set(x, y - z + 1, 0xe8dcc0); } }
  }
  for (let j = 0; j < 22; j++) for (let i = 0; i < 16; i++) if ((i + j) % 4 === 0 || (i - j + 40) % 4 === 0) p.set(16 + i, -25 + j + Math.round(Math.sin(i / 5) * 2), 0xe8e0c8);
  return fromPx(p, [[-33, -13, 33, 0]]);
}

/** Rock, facet by facet: cracked blocks, each lit by its own slope. */
const GREY = ramp(0x2a2a34, 0x4a4a56, 0x6c6a72, 0x928e8e, 0xbcb6ac), WARM = ramp(0x3a2a24, 0x64493a, 0x8a6a50, 0xb08c68, 0xd8b890);
export function rock(p: Px, x0: number, x1: number, top: (x: number) => number, base: (x: number) => number, R: Ramp, seed: number, cell = 13) {
  const P = (cx: number, cy: number): [number, number] => [(cx + 0.15 + rnd(cx, cy, seed) * 0.7) * cell, (cy + 0.15 + rnd(cy, cx, seed + 9) * 0.7) * cell * 0.8];
  for (let x = Math.floor(x0); x <= x1; x++) for (let y = Math.floor(top(x)); y <= base(x); y++) {
    const cx = Math.floor(x / cell), cy = Math.floor(y / (cell * 0.8)); let b1 = 1e9, b2 = 1e9, bx = 0, by = 0, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const [px, py] = P(cx + i, cy + j), d = Math.hypot(x - px, (y - py) * 1.15); if (d < b1) { b2 = b1; b1 = d; bx = x - px; by = y - py; id = rnd(cx + i, cy + j, seed + 3); } else if (d < b2) b2 = d; }
    const edge = b2 - b1, l = -bx * 0.05 - by * 0.085 + (id - 0.5) * 0.55 + (top(x) + 9 > y ? 0.45 : 0) - Math.max(0, (y - base(x) + 14) / 30);
    let k = edge < 1.1 ? 0 : l > 0.5 ? 4 : l > 0.12 ? 3 : l > -0.28 ? 2 : 1;
    if (k > 1 && rnd(x, y, seed) > 0.965) k -= 1; if (y - top(x) < 1.2) k = 0; else if (edge > 1.1 && edge < 2.2 && bx < 0 && by < 0) k = Math.min(4, k + 1);
    p.set(x, y, R[k]);
  }
}
function tufts(p: Px, x0: number, x1: number, top: (x: number) => number, seed: number) {
  const G = [0x24572c, 0x37803a, 0x5aa648, 0x8cc85a];
  for (let x = x0; x <= x1; x++) { const n = 3 + rnd(x, 5, seed) * 5 + Math.sin(x / 7 + seed) * 2; for (let j = -2; j < n; j++) p.set(x, top(x) + j, j < -1 ? G[3] : j > n - 2 ? G[0] : G[1 + Math.floor(rnd(x, j, seed) * 2.6)]); }
}

/** The mine: a shoulder of rock with its timbered mouth, lanterns, rails
 * running out to a loaded cart, spoil either side. */
function mine(): Mark {
  const p = new Px(196, 138, 98, 116), top = (x: number) => -96 + Math.abs(x + 6) * 0.42 + Math.sin(x / 9) * 4 + Math.sin(x / 23 + 1) * 7 + Math.max(0, Math.abs(x) - 70) ** 1.5 * 0.35, base = (x: number) => 2 - Math.abs(x) * 0.07 + Math.sin(x / 11) * 2;
  void base; knoll(p, 0, -48, 92, 54, 3);
  bluff(p, [
    { x: 4, y: -36, w: 96, h: 58, d: 18, green: 0.85 }, { x: -56, y: -16, w: 60, h: 62, d: 16, green: 0.75, lean: 2 }, { x: 58, y: -18, w: 58, h: 52, d: 15, green: 0.8 },
    { x: -30, y: -2, w: 34, h: 66, d: 11, green: 0.4, lean: 3 }, { x: 31, y: -2, w: 34, h: 62, d: 11, green: 0.35, lean: -3 }, { x: 0, y: -40, w: 70, h: 34, d: 12, green: 0.7 },
    { x: -78, y: 1, w: 30, h: 30, d: 10, green: 0.6 }, { x: -54, y: 3, w: 28, h: 38, d: 9, green: 0.2 }, { x: 56, y: 3, w: 32, h: 34, d: 10, green: 0.3 }, { x: 80, y: 0, w: 28, h: 24, d: 9, green: 0.6 },
  ], OCHRE, 31);
  drape(p, -34, 34, (x) => -76 + Math.abs(x) * 0.1, 4, 7);
  for (const [x, y] of [[-52, -40], [66, -22]]) { p.ball(x, y, 5 + rnd(x, y) * 4, 2.6, ramp(0x24572c, 0x37803a, 0x5aa648, 0x8cc85a, 0xc0e47c)); p.ball(x - 4, y + 1, 3, 2, ramp(0x24572c, 0x37803a, 0x5aa648, 0x8cc85a, 0xc0e47c)); }
  // the mouth: dark, a little lamplight far in
  for (let y = -40; y <= 2; y++) for (let x = -19; x <= 19; x++) { if (y < -32 && Math.abs(x) > 19 - (-32 - y) * 1.5) continue; const d = Math.hypot(x / 9, (y + 14) / 14); p.set(x, y, d < 0.55 ? 0x5a3a20 : d < 0.9 ? 0x3a2618 : d < 1.4 ? 0x241812 : 0x140e0c); }
  for (let y = -8; y <= 2; y++) for (let x = -18; x <= 18; x++) if (rnd(x, y, 8) > 0.6) p.set(x, y, 0x4a3424);
  for (const s of [-1, 1]) { p.box(s > 0 ? 15 : -21, -42, 7, 45, WOOD); for (let y = -38; y < 2; y += 6) p.rect(s > 0 ? 17 : -19, y + 2, 1, 3, 0x64381c); p.box(s > 0 ? 14 : -22, -1, 9, 5, GREY); p.poly(s > 0 ? [[5, -36], [15, -27], [15, -22], [1, -36]] : [[-5, -36], [-15, -27], [-15, -22], [-1, -36]], WOOD, 2); }
  p.box(-27, -49, 54, 9, WOOD); for (let x = -24; x < 26; x += 9) p.rect(x, -45, 5, 1, 0x64381c).set(x - 1, -47, 0x3a2012); for (const x of [-23, 21]) p.rect(x, -47, 2, 5, STEEL[2]);
  p.box(-15, -61, 30, 13, WOOD); p.line(-6, -57, 5, -51, 0xf0f6ff, 2).line(5, -57, -6, -51, 0xf0f6ff, 2); for (const s of [-1, 1]) p.line(s * 5 - 1, -58, s * 8 - 1, -56, 0x868ca0, 2);
  for (const s of [-1, 1]) { const x = s * 32; p.line(x, -42, x - s * 5, -42, 0x3a2012).line(x, -42, x, -39, 0x3a2012); p.box(x - 3, -39, 7, 9, STEEL); p.rect(x - 1, -37, 3, 5, 0xffd860).rect(x - 1, -36, 1, 3, 0xfff6c8); }
  // rails and sleepers out of the mouth
  for (let y = -10; y < 21; y += 4) { const w = 11 + (y + 10) * 0.09; p.rect(-w, y, w * 2, 2, 0x64381c).rect(-w, y, w * 2, 1, 0x9a6a3c); }
  for (let y = -11; y < 21; y++) { const w = 7 + (y + 10) * 0.07; for (const s of [-1, 1]) p.set(s * w, y, 0xd0d6e0).set(s * w + 1, y, 0x565a6c); }
  // boulders and spoil at the foot
  stones(p, [[-40, 5, 8], [-54, 7, 6], [-30, 7, 4], [38, 6, 7], [52, 8, 9], [68, 5, 5], [-70, 5, 7], [28, 9, 3]], OCHRE, 7);
  return fromPx(p, [[-90, -44, -15, 0], [15, -44, 90, 0], [-90, -44, 90, -9]], [[-32, -26, 34], [32, -26, 34], [0, -6, 28]]);
}

function seacave(): Mark {
  const p = new Px(168, 128, 84, 100), W = [0x1c4a6c, 0x265c80, 0x3a7ca0, 0x7cc0d4];
  knoll(p, 4, -34, 76, 46, 7);
  bluff(p, [
    { x: 6, y: -24, w: 74, h: 46, d: 15, green: 0.8 }, { x: -44, y: -9, w: 46, h: 50, d: 13, green: 0.6, lean: 2 }, { x: 48, y: -10, w: 44, h: 38, d: 13, green: 0.7 },
    { x: 68, y: 1, w: 26, h: 20, d: 8, green: 0.6 }, { x: -66, y: 2, w: 28, h: 24, d: 9, green: 0.5 }, { x: -30, y: 4, w: 24, h: 36, d: 9, lean: 3 }, { x: 31, y: 5, w: 26, h: 30, d: 9, lean: -3, green: 0.3 },
  ], SLATE, 77);
  maw(p, 0, 6, 40, 42, 9, [0x265c80, 0x1c3c58]);
  block(p, { x: -4, y: -31, w: 52, h: 16, d: 9, green: 0.8 }, SLATE, 91);
  drape(p, -44, 48, (x) => -47 + Math.abs(x) * 0.14, 12, 8);
  // the spring inside runs out into a small clear pool with a stony rim
  for (let y = 0; y <= 22; y++) for (let x = -30; x <= 30; x++) { const e = Math.hypot((x - Math.sin(y / 4) * 3) / (19 + y * 0.35), (y - 6) / 15) + (rnd(x >> 2, y >> 1, 4) - 0.5) * 0.1; if (e > 1) continue; p.set(x, y, e > 0.92 ? 0x4c463e : (y + (x >> 3)) % 7 === 0 && rnd(x >> 2, y, 6) > 0.45 ? W[2] : e > 0.78 ? 0x2f6e90 : W[1]); }
  for (const [x, y] of [[-15, -3], [-12, -1], [14, -2], [11, 0], [16, 0]]) p.leaf(x, y, -1.5, 7, 4, ramp(0x1c5a78, 0x2c88a8, 0x54c0d8, 0x9ce8f0, 0xf0ffff));
  stones(p, [[-32, 14, 6], [31, 13, 7], [22, 21, 4], [-20, 22, 5], [-42, 8, 5], [44, 8, 4], [2, 24, 3]], SLATE, 5);
  return fromPx(p, [[-80, -32, -18, 1], [18, -32, 80, 1], [-66, -58, 70, -6], [-27, 0, 27, 20]], [[0, -10, 30]]);
}

/** The old observatory: a paved round, broken columns, a standing arch, a
 * dial of stone set in the floor. Walk in among them. */
function ruins(): Mark {
  const S = ramp(0x3e4438, 0x6a6e5c, 0x969a80, 0xbec0a2, 0xe6e6c8), M = ramp(0x1f4a2a, 0x336e38, 0x56944a, 0x86b85c, 0xb8dc80);
  const p = new Px(172, 142, 86, 98);
  for (let y = -58; y <= 34; y++) for (let x = -76; x <= 76; x++) {
    const d = Math.hypot(x / 74, (y + 12) / 44); if (d > 1 + (rnd(x >> 2, y >> 2, 6) - 0.7) * 0.12) continue;
    const r = Math.hypot(x, (y + 12) * 1.65), ring = Math.floor(r / 12), seg = Math.floor(((Math.atan2((y + 12) * 1.65, x) + 4) * (ring * 2 + 3)) / 3), gap = r % 12 < 1.3 || (((Math.atan2((y + 12) * 1.65, x) + 4) * (ring * 2 + 3)) / 3) % 1 < 1.1 / Math.max(4, r / 5);
    const h = rnd(ring, seg, 5); if (h > 0.93) { continue; }
    p.set(x, y, gap ? (rnd(x, y, 2) > 0.55 ? M[1] : S[1]) : ring === 1 ? 0xc8b070 : h > 0.75 ? M[2] : h > 0.45 ? S[3] : S[2]);
    if (!gap && rnd(x, y, 7) > 0.93) p.set(x, y, S[1]);
  }
  for (let a = 0; a < 6.28; a += 0.523) p.line(Math.cos(a) * 8, -12 + Math.sin(a) * 5, Math.cos(a) * 17, -12 + Math.sin(a) * 10, 0x6a5a30);
  for (let i = 0; i < 14; i++) { const x = -70 + rnd(i, 1) * 140, y = -40 + rnd(i, 2) * 66; if (Math.hypot(x / 60, (y + 12) / 34) > 0.7) p.ball(x, y, 2 + rnd(i, 3) * 2.4, 1.6 + rnd(i, 4), S); }
  const parts: NonNullable<Mark['parts']> = [], foot: Mark['foot'] = [];
  // each column stands by itself, so people pass before and behind it
  const col = (p: Px, x: number, y: number, h: number, whole = false) => { p.box(x - 7, y - 4, 14, 6, S); for (let j = 0; j < h; j++) for (let i = -5; i <= 4; i++) { const e = i === -5 || i === 4; if (!whole && j > h - 4 && rnd(i, j, h) > 0.5) continue; p.set(x + i, y - 5 - j, e ? S[0] : (i + 5) % 3 === 0 ? S[1] : i < -1 ? S[4] : i < 2 ? S[3] : S[2]); if (j % 13 === 12) p.set(x + i, y - 5 - j, S[1]); } if (whole) p.box(x - 7, y - 9 - h, 14, 5, S); else p.rect(x - 4, y - 5 - h, 8, 1, S[4]); for (let k = 0; k < Math.min(9, h / 2.6); k++) { const yy = y - 6 - k * 2.4; p.set(x + 3 + Math.sin(k) * 1.5, yy, M[2]).set(x + 4 + Math.sin(k) * 1.5, yy + 1, M[3]); } };
  const a = new Px(66, 72, 33, 66); col(a, -20, 0, 40, true); col(a, 20, 0, 40, true); a.box(-30, -56, 60, 9, S); for (let x = -26; x < 28; x += 7) a.rect(x, -53, 3, 3, S[1]); a.leaf(-8, -48, 1.3, 9, 4, M).leaf(6, -48, 1.8, 11, 4, M).leaf(18, -48, 1.4, 8, 4, M);
  parts.push({ m: fromPx(a, []), dx: 0, dy: -42 }); foot.push([-27, -46, -13, -40], [13, -46, 27, -40]);
  for (const [x, y, h] of [[-54, -30, 26], [56, -32, 15], [-66, -4, 12], [64, 0, 28], [-40, 20, 9]]) { const q = new Px(18, 52, 9, 48); col(q, 0, 0, h); parts.push({ m: fromPx(q, []), dx: x, dy: y }); foot.push([x - 7, y - 4, x + 7, y + 2]); }
  const d = new Px(34, 18, 17, 14); for (const [x, y] of [[-6, 0], [6, 2]]) { d.ball(x, y - 4, 7, 5, S); d.ball(x, y - 4, 3, 2.2, ramp(S[1], S[1], S[2], S[2], S[3])); }
  parts.push({ m: fromPx(d, []), dx: 40, dy: 22 }); foot.push([27, 16, 54, 24]);
  return { ...fromPx(p, foot), parts };
}

/** Hand-drawn pixels laid over a mark (roofs on a body of solids). */
function over(m: Mark, p: Px): Mark {
  const t = fromPx(p, []), l = Math.max(m.ox, t.ox), u = Math.max(m.oy, t.oy), w = l + Math.max(m.img.width - m.ox, t.img.width - t.ox), h = u + Math.max(m.img.height - m.oy, t.img.height - t.oy);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
  g.drawImage(m.img, l - m.ox, u - m.oy); g.drawImage(t.img, l - t.ox, u - t.oy);
  return { ...m, img: c, ox: l, oy: u };
}
/** The observatory's roofs: slates on the wings like the town's, and a dome of
 * copper sheets, each a shade of its own, in rows between raised seams. */
function starRoofs(): Px {
  const p = new Px(200, 150, 100, 146), T = ramp(0x2b3350, 0x3e4a6c, 0x506088, 0x6678a0, 0x8fa2c4), CU = [0x1c4650, 0x2a5f66, 0x3a7a7c, 0x4e9490, 0x6cb0a4, 0x96ccba], TRIM = ramp(0x6a4a34, 0xb08a64, 0xd8bc92, 0xf0dcb4, 0xfcf0d4);
  for (const s of [-1, 1]) {
    for (let y = -74; y <= -39; y++) {
      const k = (y + 74) / 35, hip = 71 + k * 17, end = hip - 9 * k - 1; // the hip runs out to the corner
      for (let x = 37; x <= hip; x++) {
        const side = x > end + 3 * (1 - k), row = Math.floor((y + 74) / 4), v = (y + 74) % 4, j = Math.floor((x + (row % 2) * 4 + 1) / 8), edge = (x + (row % 2) * 4 + 1) % 8 === 0, q = rnd(j * s, row, 5);
        let n = q < 0.22 ? 1.4 : q > 0.8 ? 2.8 : 2; if (v === 0) n += 0.8; if (v === 3) n = 0.6; if (edge) n -= 1; if (side) n += s < 0 ? 0.7 : -0.9; if (s > 0 && x < 37 + 9 * (1 - k * 0.4)) n -= 1.1; // the drum's shade
        p.set(s * x, y, T[Math.max(0, Math.min(4, Math.round(n)))]);
      }
      p.set(s * (hip + 1), y, T[0]); if (k < 0.95) p.set(s * (end + 3 * (1 - k)), y, T[s < 0 ? 4 : 3]);
    }
    for (let x = 37; x <= 72; x++) { p.set(s * x, -76, T[0]).set(s * x, -75, x % 6 === 0 ? T[2] : T[4]).set(s * x, -74, x % 6 === 0 ? T[1] : T[3]); }
    for (let x = 36; x <= 89; x++) { p.set(s * x, -38, T[1]).set(s * x, -37, TRIM[3]).set(s * x, -36, TRIM[2]).set(s * x, -35, TRIM[0]); if (x < 84) p.set(s * x, -34, 0x9c7c5c); }
  }
  // the ring the dome turns on
  const R = 38, F = 27, H = 34, Y = -88;
  for (let x = -40; x <= 40; x++) { const y = Y + 28 * Math.sqrt(1 - (x / 40.5) ** 2); for (let i = -1; i < 5; i++) p.set(x, y + i, i === 4 ? 0x3a2c28 : i === -1 ? 0x2a3444 : i === 0 ? TRIM[4] : i < 3 ? TRIM[x < -8 ? 3 : x > 20 ? 1 : 2] : TRIM[1]); }
  const M = Math.hypot(F, H), D = Math.atan2(H, F), ROW = [0.16, 0.34, 0.53, 0.72, 0.9, 1.07, 1.23, 1.38, 1.6];
  for (let y = -140; y <= -60; y++) for (let x = -R; x <= R; x++) {
    const u = x / (R + 0.3), m2 = 1 - u * u; if (m2 <= 0) continue; const m = Math.sqrt(m2), q = (y - Y) / (m * M); if (q < -1 || q > 1) continue;
    const t = D + Math.asin(q); if (t > 1.5708) continue; const v = m * Math.sin(t), w = m * Math.cos(t);
    const lat = Math.acos(Math.min(1, w)), lon = Math.atan2(v, u) / (Math.PI / 11), row = ROW.findIndex((a) => lat < a), top = row ? ROW[row - 1] : 0, bay = Math.floor(lon + 0.5), off = Math.abs(lon + 0.5 - bay - 0.5) , seam = Math.abs(lon - Math.round(lon) ) ;
    const lit = -0.52 * u + 0.36 * v + 0.72 * w; let n = 1.1 + lit * 3.1 + (rnd(bay, row, 9) - 0.5) * 0.7;
    const px = Math.max(0.0001, Math.sin(lat)) * R * (Math.PI / 11); // a bay's width here, in pixels
    if (row > 0) { if ((ROW[row] - lat) * R < 1) n -= 1.2; else if ((lat - top) * R < 1.1) n += 0.7; if (px > 3 && (0.5 - seam) * px < 0.6) n -= 1.1; else if (px > 5 && (0.5 - seam) * px < 1.6 && lon - Math.round(lon) < 0) n += 0.8; }
    void off;
    p.set(x, y, CU[Math.max(0, Math.min(5, Math.round(n)))]);
  }
  // its outline
  const at = (x: number, y: number) => p.get(x, y); const rim: [number, number][] = [];
  for (let y = -141; y < -62; y++) for (let x = -R - 1; x <= R + 1; x++) if (at(x, y) < 0 && (at(x + 1, y) >= 0 || at(x - 1, y) >= 0 || at(x, y + 1) >= 0)) rim.push([x, y]);
  for (const [x, y] of rim) p.set(x, y, 0x16333e);
  // the opening: two shutters run back on their rails, the dark between them
  const yOf = (x: number, lat: number) => { const u = x / R, w = Math.cos(lat), v = Math.sqrt(Math.max(0, 1 - u * u - w * w)); return Y + F * v - H * w; };
  for (let x = -12; x <= 12; x++) { const y0 = Math.round(yOf(x, 0.36)), y1 = Math.round(yOf(x, 1.24)), a = Math.abs(x); for (let y = y0; y <= y1; y++) { const e = y === y0 || y === y1;
    if (a <= 5) { const deep = (y - y0) / (y1 - y0); p.set(x, y, a === 5 ? 0x0e1626 : x === -4 ? 0x141e34 : deep > 0.86 ? 0x3a3a4c : (y - y0) % 11 === 5 ? 0x25345a : 0x1b2744); }
    else if (a === 6) p.set(x, y, e ? 0x7a4c1c : x < 0 ? 0xf0cc70 : 0xc08a34);
    else p.set(x, y, e || a === 12 ? CU[0] : (y - y0) % 9 === 4 ? CU[1] : a === 7 || a === 11 ? CU[x < 0 ? 5 : 3] : CU[x < 0 ? 4 : 2]); } }
  for (const x of [-9, 9]) for (let lat = 0.46; lat < 1.2; lat += 0.2) p.set(x, yOf(x, lat), 0xe8c060);
  // the telescope looks out, up and to the left
  p.bar(2, -72, -3, -96, 6.4, ramp(0x4a4a58, 0x948e86, 0xc8c0b0, 0xe8e2d2, 0xffffff)); p.bar(1.4, -76, 0.8, -79, 7.4, ramp(0x7a4c1c, 0xa87428, 0xd8a840, 0xf0cc70, 0xfce8a8)); p.bar(-2.6, -94, -3.6, -99, 8, ramp(0x7a4c1c, 0xa87428, 0xd8a840, 0xf0cc70, 0xfce8a8)); p.ball(-3.8, -100, 3.6, 2, ramp(0x1c3050, 0x2c5078, 0x4c80a8, 0x84b8d4, 0xd8f0f8));
  // the crown
  p.ball(0, Y - H - 1, 5, 2.4, ramp(CU[0], CU[1], CU[3], CU[4], CU[5])); p.bar(0, Y - H - 2, 0, Y - H - 10, 1.4, ramp(0x7a4c1c, 0xa87428, 0xd8a840, 0xf0cc70, 0xfce8a8)); p.ball(0, Y - H - 11, 2.2, 2.2, ramp(0x7a4c1c, 0xa87428, 0xd8a840, 0xf0cc70, 0xfce8a8));
  return p;
}
/** Round 14: the observatory. A round stone drum under a copper dome with its
 * slit open, two low wings with lit windows, a flight of steps. */
function observatory(): Mark {
  const o: Prim[] = [], cy = -24, SL = C(0xb9b2a4), CR = C(0xe6dcc4);
  const win = (x: number, z: number, w: number, h: number, y: number) => { o.push(box(x - w / 2 - 1.5, y, z - 1.5, x + w / 2 + 1.5, y + 0.6, z + h + 1.5, 'cream')); o.push(box(x - w / 2, y + 0.4, z, x + w / 2, y + 0.9, z + h, C(0x5c98b4))); o.push(box(x - w / 2, y + 0.8, z + h - 4, x + w / 2 - 3, y + 1, z + h - 1, C(0xa8d4e0))); o.push(box(x - 0.5, y + 0.8, z, x + 0.5, y + 1.2, z + h, 'cream')); };
  for (const s of [-1, 1]) {
    const a = s < 0 ? -84 : 34, b = s < 0 ? -34 : 84;
    o.push(box(a, -38, 0, b, -4, 7, 'cobble', 'stone', 'stoneWarm'), box(a + 1.5, -16, 7, b - 1.5, -5.5, 36, CR), box(a + 0.5, -15, 34, b - 0.5, -4.5, 37, 'white'));
    for (const x of [a + 12, (a + b) / 2, b - 12]) win(x, 13, 9, 15, -5.5);
    for (const x of [a + 3, b - 3]) o.push(box(x - 2, -5.5, 7, x + 2, -4, 36, 'white'));
  }
  o.push(cyl(0, cy, 40, 0, 8, 'cobble', 'stone', 'stoneWarm'));
  for (let i = 0; i < 16; i++) o.push(cyl(0, cy, 37, 8 + i * 3, 11 + i * 3, SL, 'stone'));
  o.push(cyl(0, cy, 38.5, 34, 37, 'white'), cyl(0, cy, 40, 56, 60, 'white'), cyl(0, cy, 38, 60, 64, C(0x4a5a70)));
  for (const a of [0.62, 1.12, 2.02, 2.52]) { const x = Math.cos(a) * 36, y = cy + Math.sin(a) * 26.6 + 0.4; win(x, 41, 6, 11, y); win(x, 16, 6, 12, y); }
  // the door in its stone frame, steps, lamps
  const fy = cy + 26.6; o.push(box(-13, fy, 0, 13, fy + 7, 36, 'stoneWarm', 'stone'), box(-15, fy - 0.5, 34, 15, fy + 8, 38, 'white')); o.push(box(-9, fy + 7, 6, 9, fy + 7.6, 33, 'cream'), box(-7, fy + 7.4, 6, 7, fy + 8, 31, C(0x3c5c84)), box(-0.5, fy + 7.8, 6, 0.5, fy + 8.2, 31, C(0x24405e)), box(2, fy + 8, 17, 3.6, fy + 8.8, 19, C(0xe0b850)), box(-3.6, fy + 8, 17, -2, fy + 8.8, 19, C(0xe0b850)));
  o.push(box(-14, fy + 7, 0, 14, fy + 13, 6, 'stone', 'stone', 'stoneWarm'), box(-11, fy + 13, 0, 11, fy + 18, 3, 'stone', 'stone', 'stoneWarm'));
  for (const x of [-11.5, 11.5]) o.push(box(x - 1.4, fy + 7.2, 22, x + 1.4, fy + 9, 27, C(0xffe0a0)));
  return over(fromPrims(o, [[-84, -38, 84, -3], [-24, -8, 24, 0], [-14, 0, 14, 15]], 11, [[-11, 6, 22], [11, 6, 22], [-60, -4, 26], [60, -4, 26]]), starRoofs());
}
/** The cape's small light: white over blue, a third of the great one. */
function capeLight(): Mark {
  const o: Prim[] = [], cy = -9;
  o.push(cyl(0, cy, 15, 0, 4, 'cobble', 'stone', 'stoneWarm'));
  for (let i = 0; i < 22; i++) { const z = 4 + i * 2; o.push(cyl(0, cy, 10.5 - i * 0.12, z, z + 2, C(z > 18 && z < 30 ? 0x4c7ca4 : 0xf0eadc))); }
  o.push(box(-5.5, cy + 7, 3, 5.5, cy + 8.2, 22, 'cream'), box(-4, cy + 8, 3, 4, cy + 8.8, 20, 'red'), box(1.6, cy + 8.8, 11, 2.8, cy + 9.4, 12.4, C(0xe0b850)), box(-6, cy + 8, 0, 6, cy + 13, 3, 'stone', 'stone', 'stoneWarm'));
  o.push(box(-3.5, cy + 6.2, 34, 3.5, cy + 7, 42, 'cream'), box(-2.2, cy + 6.8, 35, 2.2, cy + 7.4, 41, C(0x4c88a8)));
  o.push(cyl(0, cy, 11, 48, 50, 'iron', 'metal', 'stone'));
  for (let a = 0.1; a < 3.1; a += 0.33) o.push(box(Math.cos(a) * 10 - 0.5, cy + Math.sin(a) * 7.2, 50, Math.cos(a) * 10 + 0.5, cy + Math.sin(a) * 7.2 + 0.6, 55, 'iron'));
  o.push(cyl(0, cy, 6, 50, 60, C(0xffe9a0))); for (const a of [0.4, 1.57, 2.74]) o.push(box(Math.cos(a) * 6 - 0.7, cy + Math.sin(a) * 4.3 - 0.2, 50, Math.cos(a) * 6 + 0.7, cy + Math.sin(a) * 4.3 + 0.6, 60, 'iron'));
  cone(o, 0, cy, 8, 60, 9, [0x3a648c, 0x4a78a0, 0x426e96, 0x6a98bc]);
  o.push({ k: 'ball', c: [0, cy, 70], rad: 1.6, tone: C(0xe0b850) });
  return fromPrims(o, [[-13, -18, 13, 2]], 9, [[0, -2, 18]]);
}
/** A cave one can walk into: a low back of rock with a dark mouth, ferns above. */
function mouth(k: number): Mark {
  const T = k === 1 ? CHALK : k === 2 ? OCHRE : SLATE, p = new Px(150, 112, 75, 92), g = k === 1 ? 0.95 : 0.7, f = k === 2 ? -1 : 1;
  if (k !== 2) knoll(p, 0, -34, 68, 44, 5 + k * 3); else knoll(p, 6, -26, 60, 36, 9);
  bluff(p, [
    { x: 2, y: -20, w: 66, h: 42, d: 14, green: g }, { x: f * -40, y: -8, w: 40, h: 42, d: 12, green: g, lean: f * 2 }, { x: f * 41, y: -10, w: 38, h: 33, d: 11, green: g },
    { x: f * 60, y: 0, w: 26, h: 19, d: 8, green: 0.6 }, { x: f * -58, y: 1, w: 24, h: 22, d: 8, green: 0.5 },
    { x: f * -27, y: 3, w: 25, h: 33, d: 9, lean: f * 3, green: 0.3 }, { x: f * 27, y: 4, w: 25, h: 28, d: 9, lean: f * -3, green: 0.4 },
  ], T, 31 + k * 40, k === 2);
  maw(p, 0, 5, 32, 36, 5 + k, k === 2 ? [0xc8ac78, 0x8a7450] : [0x6a5238, 0x46362a]);
  block(p, { x: f * -3, y: -25, w: 44, h: 15, d: 9, green: g }, T, 71 + k * 5, k === 2); // what bridges it
  drape(p, -40, 40, (x) => -40 + Math.abs(x) * 0.16, 8 + k, k === 1 ? 13 : 7);
  for (let i = 0; i < (k === 2 ? 0 : 6); i++) { const x = -12 + i * 4.6, l = 5 + rnd(i, k, 4) * (k === 1 ? 16 : 8); for (let j = 0; j < l; j++) p.set(x + Math.sin(j / 2 + i) * 0.8, -26 + j, j % 3 ? 0x3c7a34 : 0x6aa84a); }
  stones(p, k === 2 ? [[-26, 8, 5], [22, 9, 6], [36, 6, 4], [-42, 7, 4], [13, 11, 2]] : [[-24, 9, 6], [24, 9, 5], [35, 8, 3], [-38, 7, 4], [-14, 11, 2], [46, 5, 5]], T, 3 + k);
  return fromPx(p, [[-70, -30, -15, 1], [15, -30, 70, 1], [-60, -52, 60, -8]], k === 2 ? [[0, -6, 22]] : []);
}
const MARKS: Record<string, () => Mark> = { X01: () => mouth(0), X02: () => mouth(1), X03: () => mouth(2), W01: observatory, W13: capeLight, S20: capeLight, F06: windmill, F08: () => lookout(false), N06: () => lookout(true), F09: lighthouse, F14: shrine, V04: racks, F16: mine, I04: seacave, F12: ruins };
const made = new Map<string, Mark>();
export const MARK_IDS = new Set(Object.keys(MARKS));
export const stockMark = (id: string, m: Mark) => { if (!made.has(id)) made.set(id, m); };
export function markArt(id: string): Mark | null {
  if (!MARKS[id]) return null;
  if (!made.has(id)) made.set(id, MARKS[id]());
  return made.get(id)!;
}

/** Cut years into a sound house: holes in the roof with its rafters
 * showing, a boarded window, moss. */
export function weather(c: HTMLCanvasElement, ox: number, oy: number, seed: number) {
  const g = c.getContext('2d')!, d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  const put = (x: number, y: number, v: number) => { const i = ((y + oy) * c.width + x + ox) * 4; if (a[i + 3] > 200) { a[i] = v >> 16; a[i + 1] = (v >> 8) & 255; a[i + 2] = v & 255; } };
  for (const [hx, hy, rx, ry] of seed % 2 ? [[14, -56, 15, 11], [-18, -40, 8, 6]] : [[-10, -52, 13, 10], [17, -44, 9, 7]])
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const e = Math.hypot(x / rx, y / ry) + (rnd(x >> 1, y >> 1, seed) - 0.5) * 0.4; if (e > 1) continue;
      put(hx + x, hy + y, e > 0.86 ? 0x2a1a14 : (x + 60) % 8 < 2 ? 0x7a5636 : Math.abs(y - 1) < 1 ? 0x5e4028 : 0x17110f);
    }
  for (let i = 0; i < 260; i++) { const x = Math.round((rnd(i, 1, seed) - 0.5) * 60), y = -Math.round(26 + rnd(i, 2, seed) * 42); if (rnd(x >> 3, y >> 2, seed + 4) > 0.55) { put(x, y, 0x5a8a40); put(x + 1, y, 0x7aa850); put(x, y + 1, 0x3c6a34); } }
  g.putImageData(d, 0, 0);
}
