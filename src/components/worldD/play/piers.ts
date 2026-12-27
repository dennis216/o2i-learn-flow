// Round 17: the piers as built things. Thick boards on cross beams and piles,
// a kerb round the head, tyres to take a boat's side, a ring, a lamp, rope.
// The sea runs on beneath; where a pier leaves the land it sits on a sill.
import type { Pier } from './harbour.ts';
type G2 = CanvasRenderingContext2D;
const W = ['#3b2517', '#5d3d25', '#7f5635', '#9d6f45', '#ba8a58', '#d6aa76'], T = ['#15151c', '#262630', '#3c3c48', '#5a5a68'], ROPE = ['#6b5230', '#a88a54', '#d8c088'], ST = ['#5b564f', '#80796d', '#a29a8b', '#c0b8a6', '#dad2c0'], SNOW = ['#b9c8dd', '#dce6f1', '#f6fafd'];
const hash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const R = (g: G2, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
export const WIDE = 24, HALF = 12, DEEP = 24; // the head: half its width, the shaft's half, how far it reaches back
type Pic = { c: HTMLCanvasElement; x: number; y: number };
const pics = new Map<string, Pic>();
/** Board tones: laid across the way, every one its own, worn lighter along the middle. */
function boards(g: G2, x0: number, y0: number, w: number, h: number, across: 'x' | 'y', seed: number, wear: number) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = across === 'x' ? y : x, q = across === 'x' ? x : y, len = across === 'x' ? w : h, i = Math.floor(t / 6), u = t % 6, tone = hash(i, seed), base = tone < 0.2 ? 2 : tone > 0.78 ? 4 : 3;
    let k = u === 5 ? 0 : u === 0 ? base + 1 : u === 4 ? base - 1 : base;
    if (u > 0 && u < 4 && hash(i * 9 + u, (q >> 3) + seed) < 0.2) k--; if ((q === 3 || q === len - 4) && u === 2) k = 0;
    if (u < 5 && tone > 0.45 && q === Math.floor(len * (0.3 + hash(i, 7) * 0.4))) k = 1;
    if (wear && u > 0 && u < 5 && Math.abs(q - len / 2) < len * 0.2 && hash(x, y) < 0.22) k++;
    R(g, x0 + x, y0 + y, 1, 1, W[Math.max(0, Math.min(5, k))]);
    if (u < 5 && hash(x + seed, y * 3) < 0.012) R(g, x0 + x, y0 + y, 1, 1, '#e8efe8'); // dried salt
  }
}
function pic(p: Pier, cold: boolean): Pic {
  const key = p.x + ',' + p.y + p.dir + p.len + +cold, had = pics.get(key); if (had) return had;
  const c = document.createElement('canvas'), g = c.getContext('2d')!, side = p.dir !== 's', HEAD = p.slim ? HALF : WIDE;
  const x0 = side ? (p.dir === 'e' ? p.x : p.x - p.len) : p.x - HEAD, x1 = side ? (p.dir === 'e' ? p.x + p.len : p.x) : p.x + HEAD, y0 = side ? p.y - HEAD : p.y, y1 = side ? p.y + HEAD : p.y + p.len, X = x0 - 8, Y = y0 - 8;
  c.width = x1 - x0 + 16; c.height = y1 - y0 + 34; g.translate(-X, -Y);
  const shade = 'rgba(8,26,48,.46)';
  const front = (a: number, b: number, y: number, full: boolean) => { // the edge towards us: boards' ends, the beam, what holds it up
    g.fillStyle = shade; g.fillRect(a + 1, y + 4, b - a + 3, full ? 13 : 9);
    if (full) for (let x = a + 4; x < b - 4; x += 15) { for (let k = 0; k < 11; k++) { R(g, x + k, y + 5 + Math.round(k * 0.6), 1, 2, W[1]); } R(g, x - 2, y + 5, 5, 11, W[0]); R(g, x - 1, y + 5, 3, 11, W[2]); R(g, x - 1, y + 5, 1, 11, W[3]); R(g, x - 1, y + 12, 3, 3, '#3f5a44'); R(g, x - 3, y + 16, 7, 1, '#a9dcd8'); }
    for (let x = a; x < b; x++) R(g, x, y, 1, 2, (x - a) % 6 === 5 ? W[0] : W[3]);
    R(g, a, y + 2, b - a, 1, W[4]); R(g, a, y + 3, b - a, 2, W[2]); R(g, a, y + 5, b - a, 1, W[0]);
  };
  if (!side) {
    const yh = y1 - DEEP, cx = p.x;
    g.fillStyle = shade; g.fillRect(cx + HALF, y0 + 10, 5, yh - y0 - 10); g.fillRect(cx - HALF - 3, y0 + 10, 3, yh - y0 - 10); g.fillRect(cx + HEAD, yh + 4, 4, DEEP);
    for (let y = y0 + 14; y < yh - 6; y += 22) for (const x of [cx - HALF - 3, cx + HALF - 1]) { R(g, x - 1, y, 6, 13, W[0]); R(g, x, y, 4, 12, W[2]); R(g, x, y, 1, 12, W[4]); R(g, x, y + 8, 4, 3, '#3f5a44'); R(g, x - 2, y + 12, 8, 1, '#a9dcd8'); }
    front(cx - HEAD, cx + HEAD, y1, true);
    boards(g, cx - HALF, y0, HALF * 2, yh - y0, 'x', p.x, 1); for (const x of [cx - HALF - 2, cx + HALF]) { R(g, x, y0 + 5, 2, yh - y0 - 5, W[1]); R(g, x + (x < cx ? 0 : 1), y0 + 5, 1, yh - y0 - 5, W[0]); }
    boards(g, cx - HEAD, yh, HEAD * 2, DEEP, 'x', p.y, 1);
    // the kerb round the head, open where one walks on
    for (const x of [cx - HEAD, cx + HEAD - 3]) { R(g, x, yh, 3, DEEP, W[2]); R(g, x, yh, 1, DEEP, W[5]); R(g, x + 2, yh, 1, DEEP, W[0]); }
    for (const [a, b] of [[cx - HEAD, cx - HALF], [cx + HALF, cx + HEAD]]) { R(g, a, yh, b - a, 2, W[4]); R(g, a, yh + 2, b - a, 1, W[0]); }
    // where it leaves the land: a sill beam between two stones
    R(g, cx - HALF, y0, HALF * 2, 1, W[0]); R(g, cx - HALF, y0 + 1, HALF * 2, 2, W[2]); for (const x of [cx - HALF - 7, cx + HALF + 1]) { R(g, x, y0 - 2, 6, 7, ST[0]); R(g, x + 1, y0 - 2, 4, 5, ST[2]); R(g, x + 1, y0 - 2, 3, 1, ST[4]); }
  } else {
    const e = p.dir === 'e', xh0 = e ? x1 - DEEP : x0, xh1 = xh0 + DEEP, a = e ? x0 : xh1, b = e ? xh0 : x1;
    g.fillStyle = shade; g.fillRect(xh1, y0 + 6, 4, HEAD * 2);
    front(a, b, p.y + HALF, true); boards(g, a, p.y - HALF, b - a, HALF * 2, 'y', p.x, 1); R(g, a, p.y - HALF - 1, b - a, 1, W[0]);
    front(xh0, xh1, p.y + HEAD, true); boards(g, xh0, p.y - HEAD, DEEP, HEAD * 2, 'y', p.y, 1);
    const x = e ? xh1 - 3 : xh0; R(g, xh0, p.y - HEAD, DEEP, 2, W[4]); R(g, xh0, p.y - HEAD + 2, DEEP, 1, W[0]); void x;
    const l = e ? x0 : x1 - 3; R(g, l, p.y - HALF, 3, HALF * 2, W[1]); R(g, l, p.y - HALF, 1, HALF * 2, W[4]);
  }
  if (cold) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const on = side ? (Math.abs(y - p.y) < HALF || (p.dir === 'e' ? x > x1 - DEEP : x < x0 + DEEP)) : Math.abs(x - p.x) < HALF || y > y1 - DEEP; if (!on) continue; const n = hash(x >> 1, y >> 1) * 0.5 + hash(x >> 3, y >> 2) * 0.5; if (n > 0.6) R(g, x, y, 1, 1, SNOW[n > 0.74 ? 2 : 1]); }
  const o = { c, x: X, y: Y }; pics.set(key, o); return o;
}
export const pierBox = (p: Pier): [number, number, number, number] => { const HEAD = p.slim ? HALF : WIDE; return p.dir === 's' ? [p.x - HEAD, p.y, p.x + HEAD, p.y + p.len] : [Math.min(p.x, p.x + (p.dir === 'e' ? p.len : -p.len)), p.y - HEAD, Math.max(p.x, p.x + (p.dir === 'e' ? p.len : -p.len)), p.y + HEAD]; };
export function pierDecks(g: G2, ps: Pier[], ox: number, oy: number, vw: number, vh: number, cold: (x: number, y: number) => boolean) {
  for (const p of ps) { const [x0, y0, x1, y1] = pierBox(p); if (x1 < ox - 10 || x0 > ox + vw + 10 || y1 < oy - 30 || y0 > oy + vh + 10) continue; const q = pic(p, cold(p.x, p.y)); g.drawImage(q.c, q.x, q.y); }
}
/** Tyres hung on the head where a boat lies along it. */
export function tyre(g: G2, x: number, y: number, edge = false) {
  if (edge) { R(g, x, y - 7, 1, 5, ROPE[1]); R(g, x - 2, y - 3, 4, 9, T[0]); R(g, x - 1, y - 2, 2, 7, T[2]); R(g, x - 1, y - 2, 1, 3, T[3]); return; }
  R(g, x, y - 5, 1, 4, ROPE[1]); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d > 4.4 || d < 1.7) continue; R(g, x + i, y + j, 1, 1, d > 3.7 ? T[0] : i + j < -2 ? T[3] : T[1]); }
}
/** The ring and its line, on a board by the shaft. */
export function ringPost(g: G2, x: number, y: number) {
  R(g, x - 2, y - 21, 4, 22, W[0]); R(g, x - 1, y - 20, 2, 20, W[3]); R(g, x - 6, y - 22, 12, 13, W[0]); R(g, x - 5, y - 21, 10, 11, '#f3ead2');
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j); if (d > 4.9 || d < 2.1) continue; R(g, x + i, y - 16 + j, 1, 1, Math.abs(i) < 1.2 || Math.abs(j) < 1.2 ? '#ffffff' : i + j < 0 ? '#e8604a' : '#c23a30'); }
}
export function pierLamp(g: G2, x: number, y: number, lit: boolean, snow: boolean) {
  R(g, x - 2, y - 30, 4, 31, W[0]); R(g, x - 1, y - 30, 2, 30, W[2]); R(g, x - 1, y - 30, 1, 30, W[4]); R(g, x - 1, y - 31, 9, 2, W[1]); R(g, x + 6, y - 29, 1, 2, '#23262e');
  R(g, x + 3, y - 27, 7, 8, '#23262e'); R(g, x + 4, y - 26, 5, 6, lit ? '#ffe9a0' : '#d8c890'); R(g, x + 6, y - 26, 1, 6, lit ? '#fffbe0' : '#efe4c0'); if (snow) R(g, x - 2, y - 33, 10, 2, SNOW[2]);
}
export function ropeCoil(g: G2, x: number, y: number) { for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i / 6, j / 3); if (d > 1) continue; R(g, x + i, y + j, 1, 1, d < 0.3 ? ROPE[0] : Math.floor(d * 6) % 2 ? ROPE[1] : ROPE[2]); } R(g, x + 5, y + 1, 4, 1, ROPE[1]); }
