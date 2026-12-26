// The hour, the season and the weather over the island (round 9). The hour
// moves the colour of the light continuously and turns the lamps up; it is
// a light map multiplied into the scene, so what stands under a lamp keeps
// its own colours. Seasons recolour leaves and grass through one look-up
// table; the weather is drawn in world space and wets the ground.
import type { Lamp, Pane } from '../light';
import type { Season } from './items.ts';
import type { Weather } from './sim.ts';
type V = [number, number, number];
const KEYS: [number, V, number][] = [ // hour, light, how far lamps are up
  [5.5, [120, 128, 190], 0.8], [6, [244, 212, 190], 0.2], [7, [255, 238, 214], 0], [8.5, [255, 252, 244], 0], [15.5, [255, 253, 246], 0], [17.3, [255, 240, 214], 0.08], [18.6, [246, 206, 180], 0.42], [19.6, [168, 146, 172], 0.78], [20.8, [98, 106, 172], 1], [24, [74, 86, 156], 1], [26, [70, 82, 150], 1],
];
export function lightAt(min: number, w: Weather, season: Season): { c: V; up: number; gold: number } {
  const h = min / 60 + (season === 3 ? 0.7 : season === 1 ? -0.5 : 0) * (min > 15 * 60 ? 1 : 0);
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] < h) i++;
  const [a, ca, ua] = KEYS[i], [b, cb, ub] = KEYS[i + 1], k = Math.max(0, Math.min(1, (h - a) / (b - a)));
  const wet: V = w === 'rain' ? [0.8, 0.86, 0.94] : w === 'cloud' ? [0.92, 0.94, 0.97] : w === 'snow' ? [0.94, 0.97, 1] : [1, 1, 1];
  const c = [0, 1, 2].map((q) => (ca[q] + (cb[q] - ca[q]) * k) * wet[q]) as V;
  // over snow a low sun is rosy, not yellow
  // and a night over snow is a clear cold blue, not violet
  if (season === 3 && c[2] > c[0] + 30) { const k = Math.min(1, (c[2] - c[0] - 30) / 50); c[0] *= 1 - 0.2 * k; c[1] *= 1 + 0.03 * k; c[2] *= 1 - 0.05 * k; }
  if (season === 3 && c[2] < c[0]) { c[1] += (c[0] - c[1]) * 0.3; c[2] += (c[0] - c[2]) * 0.72; }
  return { c: c.map(Math.round) as V, up: Math.min(1, ua + (ub - ua) * k + (w === 'rain' ? 0.12 : 0)), gold: w === 'rain' || w === 'snow' ? 0 : Math.max(0, 1 - Math.abs(h - 18.5) / 1.5) * (w === 'cloud' ? 0.4 : 1) };
}
const map = document.createElement('canvas');
const pools = new Map<string, HTMLCanvasElement>();
/** How light dies away: no rings, no hard rim, never quite full at the heart. Many fine steps, broken by a 4x4 weave. */
const WEAVE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const fall = (d: number, x: number, y: number) => { if (d >= 1) return 0; const k = 1 - d, v = 0.86 * k * k * (3 - 2 * k) * (0.55 + 0.45 * k); return Math.max(0, Math.floor(v * 26 + WEAVE[(y & 3) * 4 + (x & 3)] / 16) / 26); };
type Fire = { x: number; y: number; r: number; k: Lamp[3]; night: boolean; hot: boolean };
const cast = new WeakMap<object, HTMLCanvasElement>();
/** The light of one fire on one room: it stops at the walls and does not reach round corners. */
function fireOn(f: Fire, inside: (x: number, y: number) => boolean) {
  let s = cast.get(f); if (s) return s;
  const r = f.r, c = COL[f.k]; s = document.createElement('canvas'); s.width = r * 2; s.height = Math.round(r * 1.6);
  const g = s.getContext('2d')!, im = g.createImageData(s.width, s.height), H = s.height / 2;
  for (let by = 0; by < s.height; by += 2) for (let bx = 0; bx < s.width; bx += 2) {
    const dx = bx + 1 - r, dy = by + 1 - H, d = Math.hypot(dx / r, dy / H); if (d >= 1) continue;
    let k = 1; const n = Math.ceil(Math.hypot(dx, dy) / 4); for (let i = 1; i <= n && k > 0; i++) if (!inside(f.x + (dx * i) / n, f.y + (dy * i) / n)) k -= 0.5;
    if (k <= 0) continue;
    for (let y = by; y < by + 2 && y < s.height; y++) for (let x = bx; x < bx + 2 && x < s.width; x++) { const o = (y * s.width + x) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = fall(Math.hypot((x - r + 0.5) / r, (y - H + 0.5) / H), x, y) * k * 255; }
  }
  g.putImageData(im, 0, 0); cast.set(f, s); return s;
}
/** Lamps by the water: a broken streak of light under each, moving with the swell. */
export function glints(ctx: CanvasRenderingContext2D, up: number, t: number, rows: (l: Lamp) => number[], hidden: (x: number, y: number) => boolean, lamps: Lamp[], ox: number, oy: number, W: number, H: number) {
  if (up < 0.25) return; ctx.save();
  for (const l of lamps) { const [x, y, r, k] = l; if ((k !== 'lamp' && k !== 'boat') || x < ox - 20 || x > ox + W + 20 || y < oy - 110 || y > oy + H) continue;
    const R = rows(l), y0 = R[0]; for (const yy of R) { const d = yy - y0; if (((yy >> 1) + Math.floor(t * 3)) % 3 === 0 || hidden(x, yy)) continue; const w = 2 + d / 11 + (hash(yy, Math.floor(t * 4 + x)) * 4 | 0), q = Math.sin(t * 2.3 + yy * 0.5) * (1 + d / 18); ctx.globalAlpha = Math.max(0, 0.6 - d / 95) * up * Math.min(1, r / 46); ctx.fillStyle = d < 10 ? '#f0c078' : '#c08a5c'; ctx.fillRect(Math.round(x + q - w / 2), yy, Math.round(w), 1); } }
  ctx.restore();
}
/** Indoors: what is left of the day, then every fire and lamp where it stands. */
export function lightRoom(ctx: CanvasRenderingContext2D, c: V, dusk: number, fires: Fire[], soft: Lamp[], inside: (x: number, y: number) => boolean, ox: number, oy: number, W: number, H: number, flick: (n: number) => number) {
  if (map.width !== W || map.height !== H) { map.width = W; map.height = H; }
  const g = map.getContext('2d')!, dark = Math.min(1, Math.max(0, 1 - Math.max(...c) / 255) * 1.5 + 0.1);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  fires.forEach((f, i) => { const on = f.night ? dusk : 1; if (on <= 0.02) return; const s = fireOn(f, inside); g.globalAlpha = Math.min(1, dark * on * (f.k === 'door' ? 0.94 + flick(i) * 0.1 : 1)); g.drawImage(s, Math.round(f.x - ox - f.r), Math.round(f.y - oy - s.height / 2)); });
  for (const [x, y, r, k] of soft) { const s = pool(r, COL[k]); g.globalAlpha = dark * 0.8; g.drawImage(s, Math.round(x - ox - r), Math.round(y - oy - s.height / 2)); }
  g.globalAlpha = 1; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(map, ox, oy); ctx.globalCompositeOperation = 'lighter';
  for (const f of fires) if (f.hot && (!f.night || dusk > 0.05)) { const s = pool(10, [255, 196, 116]); ctx.globalAlpha = 0.34 * (f.night ? dusk : 1); ctx.drawImage(s, Math.round(f.x - 10), Math.round(f.y - s.height / 2)); }
  ctx.restore();
}
function pool(r: number, c: V) {
  const k = r + ',' + c; let s = pools.get(k);
  if (s) return s;
  s = document.createElement('canvas'); s.width = r * 2; s.height = Math.round(r * 1.5);
  const g = s.getContext('2d')!, im = g.createImageData(s.width, s.height);
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
    const d = Math.hypot((x - r + 0.5) / r, (y - s.height / 2 + 0.5) / (s.height / 2)); if (d >= 1) continue;
    const v = fall(d, x, y), o = (y * s.width + x) * 4;
    im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = v * 255;
  }
  g.putImageData(im, 0, 0); pools.set(k, s); return s;
}
const COL: Record<Lamp[3], V> = { lamp: [255, 206, 138], boat: [255, 206, 138], door: [255, 196, 124], window: [255, 190, 110], me: [178, 158, 124], sky: [150, 196, 218], glow: [92, 200, 176] };
/** Multiply the light in; lamps turned up by `up`; panes glow after. */
export function shadeAt(ctx: CanvasRenderingContext2D, c: V, up: number, ox: number, oy: number, W: number, H: number, lamps: Lamp[], panes: Pane[], flick = 0, gold = 0) {
  if (c[0] > 252 && c[1] > 248 && c[2] > 240 && up < 0.03) return;
  if (map.width !== W || map.height !== H) { map.width = W; map.height = H; }
  const g = map.getContext('2d')!;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, W, H);
  // the low sun comes from the left: warm where it strikes, a cool violet away from it
  if (gold > 0.02) { const q = g.createLinearGradient(0, H * 0.1, W, H * 0.9); q.addColorStop(0, 'rgba(255,226,170,1)'); q.addColorStop(0.45, 'rgba(255,214,184,0.4)'); q.addColorStop(1, 'rgba(178,158,206,1)'); g.globalAlpha = 0.5 * gold; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  // a lamp shows things in its own colour, it never bleaches them: the
  // brighter of the two lights counts, not their sum
  g.globalCompositeOperation = 'lighten';
  const seen = lamps.filter(([x, y, r]) => x > ox - r && x < ox + W + r && y > oy - r && y < oy + H + r);
  if (up > 0.03) for (const [x, y, r, k] of seen) { const s = pool(r, COL[k]); g.globalAlpha = Math.min(1, up * (k === 'me' ? 0.7 : 0.95) * (1 - (k === 'door' ? flick * 0.12 : 0))); g.drawImage(s, Math.round(x - ox - r), Math.round(y - oy - s.height / 2)); }
  g.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(map, ox, oy); ctx.globalCompositeOperation = 'source-over';
  if (up > 0.1) for (const p of panes) {
    if (p.x > ox + W || p.x + p.w < ox || p.y > oy + H || p.y + p.h < oy) continue;
    ctx.globalAlpha = 0.8 * up; ctx.fillStyle = '#ffcf78'; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = '#fff0c0'; ctx.fillRect(p.x, p.y, p.w, 1);
    ctx.globalAlpha = 0.75 * up; ctx.fillStyle = '#8a5430'; if (p.w > 5) ctx.fillRect(p.x + (p.w >> 1), p.y, 1, p.h); if (p.h > 5) ctx.fillRect(p.x, p.y + (p.h >> 1), p.w, 1);
  }
  ctx.globalCompositeOperation = 'lighter';
  if (up > 0.1) for (const [x, y, r, k] of seen) if (k === 'lamp' || k === 'boat') { const s = pool(9, [255, 200, 120]); ctx.globalAlpha = 0.75 * up; ctx.drawImage(s, Math.round(x - 9), Math.round((k === 'boat' ? y : y - r * 0.55) - s.height / 2)); }
  ctx.restore();
}

// ------------------------------------------------------------ seasons
const luts: (Uint32Array | null)[] = [null, null, null, null, null, null, null, null];
const LAWN = [[0x77, 0xb3, 0x4c], [0x60, 0xa8, 0x43], [0x9e, 0x96, 0x44]], SN = [[150, 172, 204], [190, 206, 228], [214, 225, 240], [226, 234, 245]];
/** 15-bit colour to abgr: only greens (leaves, grass) and, in winter, bare earth move. */
function lut(season: Season, ground = false) {
  const at = ground ? [6, 7, 5, 4][season] : season;
  if (luts[at]) return luts[at]!;
  const L = new Uint32Array(32768);
  for (let i = 0; i < 32768; i++) {
    let r = ((i >> 10) & 31) * 8 + 4, g = ((i >> 5) & 31) * 8 + 4, b = (i & 31) * 8 + 4; const r0 = r, g0 = g, b0 = b;
    const green = g > r * 1.04 && g > b * 1.12, lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    // the ground takes the samples' own colours: old gold in autumn, and in
    // winter a few flat steps of snow instead of a cloudy blur
    if (green && ground) {
      if (season < 3) { const k = Math.min(1.1, lum / [0.475, 0.5, 0.56][season]), A = LAWN[season], w = season === 2 ? 1 : 0.85; r = Math.min(255, A[0] * k * w + r * (1 - w)); g = Math.min(255, A[1] * k * w + g * (1 - w)); b = Math.min(255, A[2] * k * w + b * (1 - w)); }
      else [r, g, b] = SN[lum < 0.24 ? 0 : lum < 0.36 ? 1 : lum < 0.44 ? 2 : 3];
    } else if (green) {
      if (season === 1) { r = Math.min(255, r * 1.1 + 6); g = g * 0.985; b = b * 0.84; }
      else if (season === 2) { const k = Math.min(1, (g - b) / 90); r = Math.min(255, r + (g - r) * 0.82 * k + 62 * k * lum + 12); g = g * (0.94 - 0.1 * k); b = b * 0.72; }
      else if (season === 3) { const v = ground ? 0.66 + lum * 0.72 : 0.3 + lum * 1.32, t = Math.min(1, v); r = 78 + t * 168; g = 100 + t * 150; b = 138 + t * 116; if (lum < 0.3 && !ground) { r = r * 0.62; g = g * 0.72; b = b * 0.76; } }
    } else if (season === 3 && r > b * 1.25 && lum > 0.36) { r = r * 0.84 + 30; g = g * 0.88 + 32; b = b * 0.9 + 42; }
    if (r === r0 && g === g0 && b === b0) { L[i] = 0; continue; }
    L[i] = ((255 << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
  }
  return (luts[at] = L);
}
export type Thaw = { reach: number; broad(x: number, y: number): number; fine(x: number, y: number): number };
/** Recolour a canvas in place. Ground (`flat`) has its own scale; `green` leaves a part of it as it is, with a rim of both between. */
export function tint(c: HTMLCanvasElement, season: Season, green?: Thaw, flat = !!green) {
  if (season === 0 && !flat) return c;
  const g = c.getContext('2d')!, im = g.getImageData(0, 0, c.width, c.height), d = new Uint32Array(im.data.buffer), L = lut(season, flat), W = c.width, H = c.height;
  const dye = (i: number, half: boolean) => {
    const v = d[i], a = v >>> 24; if (!a) return; const n = L[((v & 0xf8) << 7) | ((v >> 6) & 0x3e0) | ((v >> 19) & 31)]; if (!n) return;
    const m = half ? ((((n & 0xfe00fe) >>> 1) + ((v & 0xfe00fe) >>> 1)) & 0xff00ff) | ((((n & 0xfe00) >>> 1) + ((v & 0xfe00) >>> 1)) & 0xff00) : n & 0xffffff;
    d[i] = (m | (a << 24)) >>> 0;
  };
  if (!green) { for (let i = 0; i < d.length; i++) dye(i, false); g.putImageData(im, 0, 0); return c; }
  const A = 8, cw = Math.ceil(W / A) + 1, ch = Math.ceil(H / A) + 1, q = new Float32Array(cw * ch), R = green.reach + 9;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) q[y * cw + x] = green.broad(x * A, y * A);
  for (let cy = 0; cy < H; cy += A) for (let cx = 0; cx < W; cx += A) {
    const o = (cy / A) * cw + cx / A, a = q[o], b = q[o + 1], e = q[o + cw], f = q[o + cw + 1]; if (Math.min(a, b, e, f) > R) continue;
    const cold = Math.max(a, b, e, f) < -R;
    for (let y = cy; y < Math.min(H, cy + A); y++) for (let x = cx; x < Math.min(W, cx + A); x++) {
      if (cold) { dye(y * W + x, false); continue; }
      const u = (x - cx) / A, v = (y - cy) / A, w = (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + f * u) * v + green.fine(x, y);
      if (w < 9) dye(y * W + x, w > -9);
    }
  }
  g.putImageData(im, 0, 0); return c;
}
const seasoned = new WeakMap<HTMLCanvasElement, (HTMLCanvasElement | null)[]>();
/** A sprite in its season's colours, made once. */
export function inColour(c: HTMLCanvasElement, season: Season) {
  if (season === 0) return c;
  let l = seasoned.get(c); if (!l) seasoned.set(c, (l = [null, null, null, null]));
  if (!l[season]) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d')!.drawImage(c, 0, 0); l[season] = tint(n, season); }
  return l[season]!;
}

const caps = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const put = (a: Uint8ClampedArray, i: number, c: number) => { a[i] = c >> 16; a[i + 1] = (c >> 8) & 255; a[i + 2] = c & 255; };
/** A house's winter picture: where the painter laid flat white, snow that has
 * drifted, slid and settled. The slopes keep their light and shade (read from
 * the summer roof), the lower edge hangs unevenly, here and there it has let go. */
export function drifted<T extends { img: HTMLCanvasElement; front?: HTMLCanvasElement; ox: number; oy: number }>(warm: T, cold: T): T {
  const one = (w: HTMLCanvasElement, c: HTMLCanvasElement) => {
    const W = c.width, H = c.height, n = document.createElement('canvas'); n.width = W; n.height = H;
    const g = n.getContext('2d')!; g.drawImage(c, 0, 0); const im = g.getImageData(0, 0, W, H), a = im.data;
    const t = document.createElement('canvas'); t.width = W; t.height = H; const tg = t.getContext('2d')!; tg.drawImage(w, cold.ox - warm.ox, cold.oy - warm.oy); const b = tg.getImageData(0, 0, W, H).data;
    const on = new Uint8Array(W * H), lum = new Float32Array(W * H); let sum = 0, cnt = 0;
    for (let i = 0; i < W * H; i++) { const q = i * 4; if (a[q + 3] < 200) continue; const wl = b[q + 3] > 200 ? (b[q] * 3 + b[q + 1] * 6 + b[q + 2]) / 2550 : -1; lum[i] = wl; if (a[q] > 214 && a[q + 1] > 222 && a[q + 2] > 232 && !(b[q + 3] > 200 && Math.abs(a[q] - b[q]) + Math.abs(a[q + 2] - b[q + 2]) < 24)) { on[i] = 1; if (wl >= 0) { sum += wl; cnt++; } } }
    if (cnt < 40) return c; const mean = sum / cnt;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      if (!on[y * W + x]) continue; let e = y; while (e + 1 < H && on[(e + 1) * W + x]) e++;
      const L = e - y + 1;
      for (let k = y; k <= e; k++) {
        const i = k * W + x, q = i * 4, up = k - y, dn = e - k; let l = 0, m = 0; for (let j = -3; j <= 3; j++) for (let o = -3; o <= 3; o += 3) { const z = lum[(k + o) * W + x + j]; if (z > 0) { l += z; m++; } }
        const shade = m ? l / m - mean : 0, bare = L > 12 && lum[i] >= 0 && up > 3 && noise(x / 13 + 5, k / 7) > 0.79 - (dn < 7 ? 0.1 : 0), soft = noise(x / 19, k / 8 + 40);
        let c = shade < -0.035 ? (soft > 0.62 ? 0xe2ebf5 : 0xd3dfed) : soft < 0.3 ? 0xe6eef7 : 0xf5f9fc;
        if (L > 14 && (k % 6) === 0 && hash(x >> 2, k) > 0.66) c = shade < -0.035 ? 0xc3d2e5 : 0xdce7f2;
        if (up === 0 && L > 5) c = 0xffffff;
        if (L > 5 && dn <= 1) c = dn === 0 ? 0xa9bdd8 : 0xcfdcec; else if (L > 10 && dn === 2 && hash(x >> 1, 7) > 0.5) c = 0xdfe9f4;
        if (bare) { const f = 0.3; c = ((b[q] * (1 - f) + 200 * f) << 16) | ((b[q + 1] * (1 - f) + 214 * f) << 8) | (b[q + 2] * (1 - f) + 236 * f); if (noise(x / 13 + 5, (k - 1) / 7) <= 0.79 - (dn + 1 < 7 ? 0.1 : 0)) c = 0x9fb3cf; }
        put(a, q, c);
      }
      y = e;
    }
    // icicles where the eave is long
    for (let x = 2; x < W - 2; x++) for (let y = 4; y < H - 6; y++) if (on[y * W + x] && !on[(y + 1) * W + x] && on[(y - 4) * W + x] && on[y * W + x - 1] && on[y * W + x + 1] && hash(x, y) > 0.86) { const l = 2 + Math.floor(hash(y, x) * 3); for (let k = 1; k <= l; k++) { const q = ((y + k) * W + x) * 4; if (a[q + 3] > 200) put(a, q, k === l ? 0xeaf6ff : 0xc4dcf2); } }
    g.putImageData(im, 0, 0); return n;
  };
  return { ...cold, img: one(warm.img, cold.img), front: cold.front && warm.front && cold.front.width > 1 ? one(warm.front, cold.front) : cold.front };
}
/** Broad tops and how deep the snow lies on them. */
const DEEP: Record<string, number> = { gazebo: 24, well: 9, producestand: 7, fishstall: 11, shellstall: 11, parasol: 7, cafetable: 6, upturned: 7, slip: 3, W01: 15, F14: 9, W13: 6, S20: 6, F06: 8, F08: 9, N06: 9, pergola: 3, noticeboard: 3, playground: 2, bandstand: 14, gazebo_: 24 };
/** Things whose own colours stay: only leaves and rocks with turf on them change theirs. */
const MADE = new Set(['fishstall', 'shellstall', 'netframe', 'crane', 'anchor', 'slip', 'pots', 'dolphin', 'gull', 'bunting', 'handcart', 'lifering', 'mast', 'rose', 'upturned', 'parasol', 'deckchair', 'gazebo', 'well', 'producestand', 'W01', 'F14', 'W13', 'S20', 'F06', 'F08', 'N06', 'F09', 'bandstand', 'cafetable', 'noticeboard', 'statue', 'playground', 'lamppost', 'bench', 'beehive', 'dock', 'beacon', 'timber', 'anvil']);
const turfs = new WeakMap<HTMLCanvasElement, HTMLCanvasElement[]>();
/** Turf on a rock: the very colours of the lawn at its foot, where leaves would go gold. */
const turf = (c: HTMLCanvasElement, season: Season) => { let l = turfs.get(c); if (!l) turfs.set(c, (l = [])); if (!l[season]) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d')!.drawImage(c, 0, 0); l[season] = tint(n, season, undefined, true); } return l[season]; };
/** A thing out of doors in the season's colours: turf and moss turn with the grass around them, built things keep theirs. */
export const turned = (c: HTMLCanvasElement, kind: string, season: Season) => (season === 3 ? snowed(c, kind) : season === 0 || MADE.has(kind) ? c : turf(c, season));
/** Winter on a thing out of doors: its greens gone, snow lying along every edge that faces up. */
export function snowed(c: HTMLCanvasElement, kind = '') {
  let n = caps.get(c); if (n) return n;
  n = document.createElement('canvas'); n.width = c.width; n.height = c.height;
  const g = n.getContext('2d')!; g.drawImage(MADE.has(kind) ? c : inColour(c, 3), 0, 0); if (kind === 'rose' || kind === 'gull' || kind === 'dolphin') { caps.set(c, n); return n; }
  const im = g.getImageData(0, 0, c.width, c.height), a = im.data, W = c.width, solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < c.height && a[(y * W + x) * 4 + 3] > 200;
  const top: number[] = [], deep = DEEP[kind] ?? 0;
  for (let y = 0; y < c.height - 3; y++) for (let x = 0; x < W; x++) if (solid(x, y) && !solid(x, y - 1) && !solid(x, y - 3) && solid(x, y + 2) && (solid(x - 1, y) || solid(x + 1, y) || solid(x - 1, y + 1) || solid(x + 1, y + 1))) top.push(y * W + x);
  const run = (k: number) => { let l = 0; while (l < 40 && k + l * W < W * c.height && a[(k + l * W) * 4 + 3] > 200) l++; return l; }, seen = new Uint8Array(W);
  for (const k of top) {
    const x = k % W, y = (k / W) | 0, L = run(k); let h = 2;
    if (deep && !seen[x] && L > deep) { seen[x] = 1; let side = 0; while (side < 5 && solid(x - side - 1, y + 3) && solid(x + side + 1, y + 3)) side++; h = Math.max(2, Math.round((kind === 'W01' && Math.abs(x - W / 2) > 41 ? 27 : deep) * (0.5 + 0.65 * noise(x / 7, c.height)) * (0.45 + side * 0.11))); }
    else if (L > 5 && hash(x >> 2, y) > 0.45) h = 3;
    for (let d = 0; d < h; d++) put(a, (k + d * W) * 4, d === h - 1 ? 0xb4c7de : d === 0 ? 0xffffff : h > 5 && (d % 5 === 4) && hash(x >> 2, y + d) > 0.6 ? 0xd6e2ef : noise(x / 9, (y + d) / 5) < 0.32 ? 0xe2ebf5 : 0xf4f8fc);
  }
  g.putImageData(im, 0, 0); caps.set(c, n); return n;
}

// ------------------------------------------------------------- weather
const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Under the actors: rings where drops land. */
export function drawPuddles(g: CanvasRenderingContext2D, t: number, ox: number, oy: number, W: number, H: number) {
  const n = 70, f = Math.floor(t * 9);
  for (let i = 0; i < n; i++) {
    const age = (f + i * 5) % 6; if (age > 3) continue;
    const k = Math.floor((f + i * 5) / 6), x = Math.floor(ox / W) * W + hash(i, k) * W, y = Math.floor(oy / H) * H + hash(k, i + 77) * H;
    for (const [X, Y] of [[x, y], [x + W, y], [x, y + H], [x + W, y + H]]) { if (X < ox || Y < oy || X > ox + W || Y > oy + H) continue; g.fillStyle = `rgba(214,236,248,${0.6 - age * 0.14})`; const px = Math.round(X), py = Math.round(Y); if (age === 0) g.fillRect(px, py - 1, 1, 2); else { g.fillRect(px - age, py, 1, 1); g.fillRect(px + age, py, 1, 1); g.fillRect(px - age + 1, py - 1, age * 2 - 1, 1); g.fillRect(px - age + 1, py + 1, age * 2 - 1, 1); } }
  }
}
/** Over everything: rain, snow, leaves on the wind, cloud shadows. */
export function drawWeather(g: CanvasRenderingContext2D, w: Weather, season: Season, t: number, ox: number, oy: number, W: number, H: number) {
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  if (w === 'rain') {
    for (let i = 0; i < 190; i++) {
      const sp = 430 + hash(i, 3) * 160, x = wrap(hash(i, 1) * W * 1.2 - t * 90 - ox, W + 20) + ox - 10, y = wrap(hash(i, 2) * H + t * sp - oy, H + 30) + oy - 15, l = 7 + Math.floor(hash(i, 4) * 5);
      g.fillStyle = i % 3 ? 'rgba(186,214,238,.45)' : 'rgba(224,240,252,.62)';
      for (let k = 0; k < l; k += 2) g.fillRect(Math.round(x - k * 0.2), Math.round(y + k), 1, 2);
    }
  } else if (w === 'snow') {
    for (let i = 0; i < 150; i++) { const x = wrap(hash(i, 1) * W + Math.sin(t * 0.9 + i) * 14 - t * 12 - ox, W + 10) + ox - 5, y = wrap(hash(i, 2) * H + t * (22 + hash(i, 5) * 24) - oy, H + 10) + oy - 5, s = hash(i, 6) < 0.3 ? 2 : 1; g.fillStyle = i % 4 ? 'rgba(255,255,255,.92)' : 'rgba(214,230,250,.9)'; g.fillRect(Math.round(x), Math.round(y), s, s); }
  } else if (w === 'wind' || season === 2 || season === 0) {
    const n = w === 'wind' ? 34 : 9, C = season === 0 ? ['#ffd0dc', '#f8a8c0', '#fff0f0'] : season === 2 ? ['#e8922c', '#c8541c', '#f0c040'] : season === 3 ? ['#ffffff', '#dce8f8', '#ffffff'] : ['#74bd48', '#b2e070', '#46943a'];
    for (let i = 0; i < n; i++) { const v = w === 'wind' ? 120 : 26, x = wrap(hash(i, 1) * W + t * v * (0.7 + hash(i, 7) * 0.6) - ox, W + 20) + ox - 10, y = wrap(hash(i, 2) * H + t * (14 + hash(i, 5) * 10) + Math.sin(t * 2.2 + i) * 9 - oy, H + 20) + oy - 10, turn = Math.floor(t * 7 + i) % 4; g.fillStyle = C[i % 3]; g.fillRect(Math.round(x), Math.round(y), turn % 2 ? 2 : 1, turn === 2 ? 2 : 1); }
  }
  if (w === 'cloud' || w === 'wind') {
    g.fillStyle = 'rgba(28,44,72,.1)';
    const cw = 460, ch = 300;
    for (let j = Math.floor((oy - ch) / ch); j <= Math.floor((oy + H) / ch) + 1; j++) for (let i = Math.floor((ox - t * 16 - cw) / cw); i <= Math.floor((ox - t * 16 + W) / cw) + 1; i++) {
      if (hash(i, j) < 0.4) continue;
      const x = i * cw + t * 16 + hash(j, i) * 120, y = j * ch + hash(i + 9, j) * 90; g.beginPath();
      for (const [a, b, r] of [[0, 0, 70], [60, -16, 84], [130, 4, 66], [70, 26, 70]]) { g.moveTo(x + a + r, y + b); g.ellipse(x + a, y + b, r, r * 0.42, 0, 0, 6.3); } g.fill('nonzero');
    }
  }
}

/** Where rain gathers: hollows in roads and paving, found once from the painted ground of a chunk. */
export type Pool = { x: number; y: number; v: number };
export function poolsIn(c: HTMLCanvasElement | ImageBitmap, X0: number, Y0: number, ok: (x: number, y: number) => boolean): Pool[] {
  const W = c.width, n = document.createElement('canvas'); n.width = n.height = W; const q = n.getContext('2d', { willReadFrequently: true })!; q.drawImage(c, 0, 0);
  const d = q.getImageData(0, 0, W, W).data, out: Pool[] = [];
  // bare ground: earth, sand, gravel or stone, never grass or water
  const bare = (x: number, y: number) => { if (x < 0 || y < 0 || x >= W || y >= W) return false; const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2]; return r > 84 && r >= g - 2 && g >= b - 4 && b < r + 6; };
  for (let j = 0; j < W / 26; j++) for (let i = 0; i < W / 36; i++) {
    const h = hash(X0 + i * 7, Y0 + j * 13); if (h > 0.68) continue;
    const x = Math.round((i + 0.2 + hash(i + X0, j) * 0.6) * 36), y = Math.round((j + 0.2 + hash(j, i + Y0) * 0.6) * 26), v = Math.floor(h * 100) % 6, [hw, hh] = SHAPE[v];
    let n = 0; for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7]]) if (bare(Math.round(x + a * (hw + 2)), Math.round(y + b * (hh + 2)))) n++;
    if (n < 8 || !ok(X0 + x, Y0 + y)) continue;
    out.push({ x: X0 + x, y: Y0 + y, v });
  }
  return out;
}
const SHAPE: [number, number][] = [[8, 3], [11, 4], [14, 5], [6, 2], [10, 5], [13, 4]];
const poolArt: HTMLCanvasElement[] = [];
/** A puddle: the sky lies in it, its far edge is dark, drops ring it. */
export function drawPool(g: CanvasRenderingContext2D, p: Pool, t: number) {
  const [hw, hh] = SHAPE[p.v]; let s = poolArt[p.v];
  if (!s) {
    s = poolArt[p.v] = document.createElement('canvas'); s.width = hw * 2 + 6; s.height = hh * 2 + 6; const q = s.getContext('2d')!, cx = hw + 3, cy = hh + 3;
    const lobes = [[0, 0, 0.8, 0.86], [-0.34, 0.16, 0.62, 0.7], [0.4, -0.14, 0.58, 0.72], [(p.v % 3) * 0.16 - 0.1, 0.34, 0.5, 0.6]];
    const inn = (x: number, y: number) => lobes.some(([a, b, w, h]) => ((x - cx - a * hw) / (w * hw)) ** 2 + ((y - cy - b * hh) / (h * hh)) ** 2 <= 1);
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { if (!inn(x, y)) { if (inn(x, y - 1)) { q.fillStyle = 'rgba(40,44,56,.14)'; q.fillRect(x, y, 1, 1); } continue; }
      const top = !inn(x, y - 1), foot = !inn(x, y + 1), k = (y - cy) / hh, streak = hash(y, p.v) > 0.62 && Math.abs(x - cx + (hash(y, 9) - 0.5) * hw) < hw * 0.34;
      q.fillStyle = top ? 'rgba(48,56,72,.6)' : foot ? 'rgba(206,222,232,.5)' : streak ? 'rgba(196,216,230,.62)' : k < -0.1 ? 'rgba(98,120,144,.6)' : 'rgba(128,154,178,.58)'; q.fillRect(x, y, 1, 1); }
  }
  g.drawImage(s, p.x - hw - 3, p.y - hh - 3);
  const f = Math.floor(t * 8) + p.x, a = f % 9, k = Math.floor(f / 9); if (a > 3) return;
  const x = Math.round(p.x + (hash(k, p.y) - 0.5) * hw), y = Math.round(p.y + (hash(p.y, k) - 0.5) * hh * 0.8); g.fillStyle = `rgba(232,244,252,${0.7 - a * 0.14})`;
  if (!a) g.fillRect(x, y - 1, 1, 2); else { g.fillRect(x - a - 1, y, 1, 1); g.fillRect(x + a + 1, y, 1, 1); g.fillRect(x - a, y - 1, a * 2 + 1, 1); g.fillRect(x - a, y + 1, a * 2 + 1, 1); }
}
