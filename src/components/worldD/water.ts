// Fresh water's edge (round I8). The ground map is a grid of 4 px cells; a
// river or pond drawn from it had a saw-tooth edge. Here the water cells are
// blurred once into a smooth field, and every pixel asks how far it is from
// the shoreline, so the bank, the shallows and the farm's own ground all
// share one line. Walking still goes by the cells.
import { M, type Grid } from './world';

let W = 0, H = 0;
let f: Uint8Array | null = null;
const isWater = (m: number) => m === M.river || m === M.lake;

export function setShore(g: Pick<Grid, 'W' | 'H' | 'mat'>) {
  W = g.W; H = g.H;
  const k = [0.06, 0.24, 0.4, 0.24, 0.06];
  const a = new Uint8Array(W * H), out = new Uint8Array(W * H);
  const { mat } = g;
  // two passes; a row without water is skipped
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!isWater(mat[y * W + x])) continue;
      for (let d = -2; d <= 2; d++) if (x + d >= 0 && x + d < W) a[y * W + x + d] += Math.round(k[d + 2] * 250);
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let s = 0;
      for (let d = -2; d <= 2; d++) if (y + d >= 0 && y + d < H) s += a[i + d * W] * k[d + 2];
      out[i] = Math.round(s);
    }
  f = out;
}
const h2 = (x: number, y: number) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x: number, y: number, s: number) {
  const X = Math.floor(x / s), Y = Math.floor(y / s);
  let u = x / s - X, v = y / s - Y;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (h2(X, Y) * (1 - u) + h2(X + 1, Y) * u) * (1 - v) + (h2(X, Y + 1) * (1 - u) + h2(X + 1, Y + 1) * u) * v;
}
/** Px from the shoreline: + in the water, - on land; about right within 6
 *  px, then it levels off (-9: nowhere near water, 9: well inside). */
export function shoreAt(x: number, y: number) {
  if (!f) return -9;
  const gx = x / 4 - 0.5, gy = y / 4 - 0.5, ix = Math.floor(gx), iy = Math.floor(gy);
  if (ix < 0 || iy < 0 || ix >= W - 1 || iy >= H - 1) return -9;
  const i = iy * W + ix, a = f[i], b = f[i + 1], c = f[i + W], d = f[i + W + 1];
  if (a + b + c + d === 0) return -9;
  if (a + b + c + d > 985) return 9;
  const u = gx - ix, v = gy - iy;
  const s = ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 250;
  return (s - 0.5) * 11 + (noise(x, y, 11) - 0.5) * 3 + (noise(x + 77, y, 5) - 0.5) * 1.4;
}
export const wetAt = (x: number, y: number) => shoreAt(x, y) > 0;

const abgr = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const FRESH = ['#27607a', '#2f7088', '#3a8298', '#4b97a8', '#64adb4', '#8cc8c2'].map(abgr);
const FOAM = abgr('#d8efe4'), EARTH = ['#3c2c22', '#5a412c', '#76573a', '#92704a', '#b08c5c'].map(abgr);
const PEBBLE = ['#6e675c', '#9a9284', '#c2b8a4'].map(abgr), BLADE = ['#24682f', '#3a8434', '#62a83c', '#86c04c'].map(abgr);

/** A water pixel. cells: how many cells from land the map says it is. */
export function waterPixel(x: number, y: number, s: number, cells: number) {
  // the far bank faces the viewer: an earth face stands above the water,
  // its foot dark and wet
  for (let k = 1; k <= 5; k++) {
    if (shoreAt(x, y - k) <= 0) {
      if (k <= 1 && h2(x, y) < 0.35) return BLADE[h2(x, 3) < 0.5 ? 0 : 1];
      const tall = 3 + (noise(x, 0, 9) > 0.5 ? 1 : 0);
      if (k <= tall) {
        if (h2(x >> 1, (y >> 1) + 9) < 0.12) return PEBBLE[k < 3 ? 1 : 0];
        return EARTH[k === 1 ? 3 : k === tall ? 1 : 2];
      }
      if (k === tall + 1) return EARTH[0];
      return h2(x >> 2, y) < 0.55 ? FOAM : FRESH[3];
    }
  }
  if (s < 1.1) return noise(x, y, 6) > 0.42 ? FOAM : FRESH[5];
  // calm bands from the shallows down, their borders wandering; stretched
  // sideways, as water lies
  const d = (s < 5 ? s : Math.max(5, cells * 4)) + (noise(x, y * 2.2, 13) - 0.5) * 5 + (noise(x + 40, y * 3, 5) - 0.5) * 1.6;
  let k = d < 2.6 ? 5 : d < 5.5 ? 4 : d < 10 ? 3 : d < 17 ? 2 : d < 26 ? 1 : 0;
  if (k < 5 && noise(x, y * 3.4, 9) > 0.8) k++;
  else if (k > 0 && noise(x + 200, y * 3, 11) > 0.84) k--;
  // stones on the bed show in the shallows
  if (d > 1.5 && d < 7 && noise(x * 1.3, y * 1.7, 4) > 0.86) return FRESH[Math.max(0, k - 2)];
  return FRESH[k];
}

/** A land pixel on the bank (s in -5..0), or 0 where the grass takes over. */
export function bankPixel(x: number, y: number, s: number) {
  const wide = 1.6 + noise(x + 9, y, 15) * 3.2;
  if (-s > wide) {
    if (-s < wide + 1.4 && h2(x, y) < 0.4) return BLADE[h2(y, x) < 0.6 ? 0 : 1];
    return 0;
  }
  // a near bank (water above it) shows only its grassy lip
  if (shoreAt(x, y - 4) > 0 && shoreAt(x, y + 4) < s) {
    if (-s < 1) return EARTH[0];
    return -s < 2.2 ? BLADE[h2(x, y >> 1) < 0.5 ? 1 : 2] : h2(x, y) < 0.5 ? BLADE[1] : 0;
  }
  if (h2(x >> 1, y >> 1) < 0.13) return PEBBLE[(h2(x, y) * 3) | 0];
  if (-s < 1) return EARTH[1];
  return EARTH[noise(x, y, 4) > 0.55 ? 3 : 2 + (-s > wide - 1 ? 2 : 0)];
}

/** Where reeds and lily pads grow round the farm's pond: picked once along
 *  the shoreline, away from places where people and ducks go in and out. */
export function waterPlants(x0: number, y0: number, x1: number, y1: number, clear: [number, number, number][]) {
  const out: { x: number; y: number; k: 'reed' | 'lily'; v: number }[] = [];
  for (let y = y0; y < y1; y += 5)
    for (let x = x0; x < x1; x += 6) {
      const px = x + Math.floor(h2(x, y) * 5), py = y + Math.floor(h2(y, x) * 4);
      const s = shoreAt(px, py);
      if (clear.some(([a, b, r]) => Math.hypot(px - a, (py - b) * 1.3) < r)) continue;
      const patch = noise(px, py, 34);
      if (s > -1 && s < 4 && patch > 0.5 && h2(px * 3, py) < 0.62) out.push({ x: px, y: py, k: 'reed', v: Math.floor(h2(px, py * 5) * 4) });
      else if (s > 5 && s < 9 && patch < 0.42 && h2(px * 7, py) < 0.3) out.push({ x: px, y: py, k: 'lily', v: Math.floor(h2(px, py * 7) * 3) });
    }
  return out;
}
/** One plant, drawn at 1:1. Reeds lean a pixel with the wind. */
export function drawPlant(g: CanvasRenderingContext2D, p: { x: number; y: number; k: 'reed' | 'lily'; v: number }, t: number) {
  const r = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(p.x + x, p.y + y, w, h); };
  if (p.k === 'lily') {
    const w = p.v === 2 ? 5 : 7;
    r(-3, 1, w, 1, '#1f5468'); r(-2, -2, w - 2, 1, '#6db045'); r(-3, -1, w, 1, '#569a3e'); r(-3, 0, w, 1, '#3f8038'); r(0, -1, 1, 1, '#2f7088');
    if (p.v === 0) { r(1, -4, 3, 2, '#f7dbe4'); r(2, -5, 1, 1, '#fff6f0'); r(2, -3, 1, 1, '#f2c84a'); }
    return;
  }
  const n = 5 + (p.v % 3);
  for (let i = 0; i < n; i++) {
    const hgt = 8 + ((i * 5 + p.v * 3) % 8), x = i * 2 - n, lean = (i - n / 2) * 0.16 + Math.sin(t * 1.3 + p.x * 0.05 + i * 0.3) * 0.09;
    const c = i % 3 === 0 ? '#2c6a34' : i % 3 === 1 ? '#4a8f3a' : '#74ae46';
    for (let k = 0; k < hgt; k++) r(Math.round(x + lean * k), -k, 1, 1, k > hgt - 3 ? '#9cc25a' : c);
    if (i % 3 === 1 && p.v % 2 === 0) { const tx = Math.round(x + lean * hgt); r(tx, -hgt - 4, 2, 5, '#6b4226'); r(tx, -hgt - 4, 1, 4, '#9a6638'); r(tx, -hgt - 6, 1, 2, '#c8b070'); }
  }
}
