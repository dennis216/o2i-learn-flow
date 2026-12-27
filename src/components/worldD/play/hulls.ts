// Round 17: the ferries as solid things. Each is a small block model (deck at
// z 0, bow along +u), seen from thirty-two sides, so a boat coming about shows
// its bow, its side and its stern in turn and is never merely flipped. A view
// is two pictures, behind and before whoever is on deck, and what the water
// gives back of it.
import { BLUE, CREAM, RED, STEEL, STRAW, WOOD, ramp, type Ramp } from './pixel.ts';
import { BOAT, type BoatKind } from './boats.ts';

const WHITE = ramp(0x545a72, 0x9aa4b4, 0xcdd6dc, 0xeff2ec, 0xffffff), DECK = ramp(0x5a3a20, 0x94683a, 0xb98850, 0xcfa066, 0xe8c48c), GLASS = ramp(0x1c3450, 0x2f6488, 0x58a0bc, 0x9cdae0, 0xe8fbf8), DARK = ramp(0x1c1c2c, 0x2c2e44, 0x40445e, 0x5a607c, 0x8a90a8), LAMP = ramp(0x8a5a14, 0xf0c040, 0xffe07a, 0xfff2b0, 0xfffbe0);
export const TURNS = 32;
export type View = { back: HTMLCanvasElement; front: HTMLCanvasElement; glass: HTMLCanvasElement; ox: number; oy: number };
/** Half the beam at u, for the hull at deck level (k 1) or lower. */
function beam(L: number, D: number, st: number, u: number) {
  if (Math.abs(u) > L) return 0;
  if (u < -L + st) return D * (0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - ((-L + st - u) / st) ** 2)));
  return u > L * 0.18 ? D * Math.sqrt(Math.max(0, 1 - ((u - L * 0.18) / (L * 0.82)) ** 2.3)) : D;
}
type Model = { R: Ramp[]; U: number; V: number; Z0: number; Z1: number; m: Uint8Array };
const models = new Map<BoatKind, Model>();
/** Where somebody aboard stands: along the hull and across it. */
export const ABOARD: Record<string, { stand: [number, number]; pet: [number, number]; mate: [number, number] }> = {
  big: { stand: [19, 0], pet: [36, 1], mate: [6, 6] }, launch: { stand: [11, 0], pet: [21, 0], mate: [-20, 0] }, rowboat: { stand: [-3, 0], pet: [9, 0], mate: [-13, 0] },
};
export const aboard = (k: BoatKind) => ABOARD[BOAT[k].L > 50 ? 'big' : k === 'launch' ? 'launch' : 'rowboat'];
const DETAIL = 5; // each stuff in five shades: -2 .. +2 about its own
function build(k: BoatKind): Model {
  const had = models.get(k); if (had) return had;
  const h = BOAT[k], big = h.L > 50, U = h.L + 3, V = h.D + 4, Z0 = -h.H - 3, Z1 = big ? 58 : k === 'launch' ? 32 : 14;
  const R: Ramp[] = [h.side, h.trim, h.bottom, DECK, WHITE, GLASS, WOOD, STEEL, DARK, RED, STRAW, LAMP, CREAM], m = new Uint8Array((U * 2 + 1) * (V * 2 + 1) * (Z1 - Z0 + 1));
  const put = (u: number, v: number, z: number, r: number, d = 0) => { if (Math.abs(u) > U || Math.abs(v) > V || z < Z0 || z > Z1) return; m[((z - Z0) * (V * 2 + 1) + v + V) * (U * 2 + 1) + u + U] = 1 + r * DETAIL + d + 2; };
  const box = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, f: (u: number, v: number, z: number) => [number, number]) => { for (let z = z0; z <= z1; z++) for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const [r, d] = f(u, v, z); put(u, v, z, r, d); } };
  const rise = (u: number) => (u > 0 ? (u / h.L) ** 2 * (big ? 9 : 4.5) : (u / h.L) ** 2 * 2); // the sheer: bow and stern sweep up
  for (let u = -h.L; u <= h.L; u++) {
    const b = beam(h.L, h.D, h.stern, u), top = Math.round(rise(u)), wall = big ? 4 : k === 'launch' ? 3 : 2;
    for (let v = -h.D - 1; v <= h.D + 1; v++) for (let z = -h.H - 2; z <= top + wall; z++) {
      const low = z < 0 ? 1 - (z / h.H) ** 2 * (u > h.L * 0.3 ? 0.3 : 0.12) : 1 + (z / 40), bz = b * low + (z > 0 ? 0.3 : 0), a = Math.abs(v), rake = u > 0 ? h.L - (z < 0 ? -z * 0.42 : 0) : h.L;
      if (a > bz || b < 0.6 || Math.abs(u) > rake) continue;
      const skin = a > bz - 1.7 || Math.abs(u) > rake - 2, gate = big && u >= 12 && u <= 26 && z > 0;
      if (z > top && !skin) continue; // inside the bulwark
      if (gate && z > top) continue;
      if (z > top || (skin && z > top - 1)) { put(u, v, z, z >= top + wall ? 1 : 0, z >= top + wall ? 1 : 0); continue; }
      if (z === top && !skin) { const p = ((v + 40) % (big ? 4 : 3)) === 0; put(u, v, z, 3, p ? -2 : ((u * 7 + Math.floor((v + 40) / 4) * 23) % 37 + 37) % 37 === 0 ? -2 : a < b * 0.4 ? 0 : -1); continue; }
      if (skin) { const t = top - z, H = h.H + top; if (z < -h.H + 3) put(u, v, z, 2, z === -h.H + 2 ? 1 : 0); else if (k === 'rowboat') put(u, v, z, 0, (z + 40) % 3 === 0 ? -1 : 0); else if (t > 2 && t < 5) put(u, v, z, 1, 0); else put(u, v, z, 0, t > H * 0.6 ? -1 : (u + 90) % 23 === 0 ? -1 : 0); }
    }
  }
  if (big) {
    // the saloon aft, low, its roof a step below the wheelhouse further aft
    box(-46, -5, -10, 10, 0, 19, (u, v, z) => { const end = u === -46 || u === -5, w = end ? (v + 40) % 9 : (u + 60) % 9, glass = z > 6 && z < 16 && w > 1 && w < 8 && Math.abs(v) < 10 + (end ? -1 : 1), door = u === -5 && Math.abs(v) < 4; return door ? (z < 15 && Math.abs(v) < 3 ? [6, z > 8 && Math.abs(v) < 2 ? -1 : 0] : [1, -1]) : glass ? [5, z > 12 ? 1 : 0] : z < 4 ? [1, z === 3 ? 1 : -1] : [4, z === 17 ? -1 : 0]; });
    box(-48, -1, -12, 12, 20, 23, (u, v, z) => [1, z === 20 ? -1 : (u + 80) % 8 === 0 ? -1 : Math.abs(v) > 10 || u < -46 || u > -4 ? 1 : 0]);
    box(-43, -24, -8, 8, 24, 38, (u, v, z) => { const end = u === -43 || u === -24, w = end ? (v + 40) % 6 : (u + 60) % 7, glass = z > 28 && z < 36 && w > 0 && w < 6; return glass ? [5, z > 33 ? 1 : 0] : [4, z < 26 ? -1 : 0]; });
    box(-45, -21, -10, 10, 39, 41, (u, v, z) => [1, z === 39 ? -1 : Math.abs(v) > 8 || u > -23 ? 1 : 0]);
    for (let z = 24; z < 37; z++) for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) if (Math.hypot(u, v) < 5) put(-15 + u, v, z, k === 'ferryRed' ? 0 : 9, z > 34 ? -2 : z > 29 && z < 33 ? 2 : 0); // the funnel
    if (k === 'ferryRed') for (let z = 24; z < 37; z++) for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) if (Math.hypot(u, v) < 5) put(-15 + u, v, z, z > 34 ? 8 : z > 29 && z < 33 ? 4 : 1, 0);
    for (let z = 42; z < 57; z++) for (const a of [0, 1]) put(-34 + a, 0, z, 6, 0); for (let z = 50; z < 56; z++) for (let u = 0; u < 10 - Math.abs(z - 53) * 2; u++) put(-36 - u, 0, z, 9, u % 5 === 0 ? 1 : 0);
    // benches along the rails, the bow lamp, a capstan, the ring on the saloon wall
    for (const s of [-1, 1]) box(31, 44, s > 0 ? 8 : -9, s > 0 ? 9 : -8, 2, 5, (u, v, z) => [6, z === 5 ? 1 : -1]);
    box(48, 51, -2, 2, 6, 12, (u, v, z) => [7, z > 10 ? 1 : -1]); for (let z = 8; z < 24; z++) put(56, 0, z, 6, 0), put(57, 0, z, 6, -1); box(54, 58, -2, 2, 22, 27, (u, v, z) => (z === 22 || z === 27 ? [8, 0] : [11, 0]));
    for (let a = 0; a < 6.3; a += 0.06) for (const s of [-1, 1]) { put(Math.round(-1 + Math.cos(a) * 3), s * 12, Math.round(12 + Math.sin(a) * 3), 9, Math.floor(a / 0.785) % 2 ? 0 : 2); }
    // an open rail above the bulwark: stanchions and a white line
    for (let u = -52; u <= 50; u++) { if (u > 10 && u < 28) continue; const v = Math.round(beam(h.L, h.D, h.stern, u)), t = Math.round(rise(u)); for (const s of [-1, 1]) { put(u, s * v, t + 9, 4, 1); if ((u + 60) % 8 === 0) for (let z = t + 5; z < t + 9; z++) put(u, s * v, z, 4, 0); } }
  } else if (k === 'launch') {
    box(-12, -4, -4, 4, 0, 5, (u, v, z) => [3, z === 5 ? 1 : -1]); for (const u of [-28, -14]) for (const v of [-6, 6]) for (let z = 1; z < 24; z++) put(u, v, z, 6, 0);
    box(-31, -11, -8, 8, 24, 26, (u, v, z) => [Math.floor((u + 30) / 5) % 2 ? 12 : 1, z === 24 ? -1 : 1]); box(1, 4, -6, 6, 1, 4, (u, v, z) => [3, z === 4 ? 1 : -1]);
    for (let z = 3; z < 17; z++) put(27, 0, z, 6, 0); box(25, 28, -2, 2, 15, 19, (u, v, z) => (z === 15 || z === 19 ? [8, 0] : [11, 0]));
  } else {
    for (const u of [-11, 0, 10]) box(u - 2, u + 1, -Math.floor(beam(h.L, h.D, h.stern, u)) + 1, Math.floor(beam(h.L, h.D, h.stern, u)) - 1, 2, 3, (_u, v, z) => [3, z === 3 ? 1 : -1]);
    for (const s of [-1, 1]) for (let i = -10; i <= 10; i++) { put(-2 + i, s * (h.D - 3), 4, 6, 1); if (i > 5) put(-2 + i, s * (h.D - 2), 4, 6, 1); }
  }
  const o = { R, U, V, Z0, Z1, m }; models.set(k, o); return o;
}
const views = new Map<string, View>();
const rgbOf = (c: number) => (255 << 24) | ((c & 255) << 16) | (c & 0xff00) | (c >> 16);
/** The boat from one side: t in 0 .. TURNS, 0 with its bow to the right, turning clockwise on the screen. */
export function viewOf(k: BoatKind, t: number): View {
  t = ((Math.round(t) % TURNS) + TURNS) % TURNS; const key = k + t, had = views.get(key); if (had) return had;
  const M = build(k), { U, V, Z0, Z1, m, R } = M, a = (t / TURNS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), hx = Math.ceil(Math.abs(U * c) + Math.abs(V * s)) + 2, hy = Math.ceil(Math.abs(U * s) + Math.abs(V * c)) + 2, W = hx * 2 + 1, top = hy + Z1, H = top + hy - Z0 + 2, nu = U * 2 + 1, nv = V * 2 + 1;
  const at = (gx: number, gy: number, z: number) => { if (z < Z0 || z > Z1) return 0; const u = Math.round(gx * c + gy * s), v = Math.round(gy * c - gx * s); return Math.abs(u) > U || Math.abs(v) > V ? 0 : m[((z - Z0) * nv + v + V) * nu + u + U]; };
  const { L, D, stern } = BOAT[k], gx0 = (gx: number, gy: number) => gx * c + gy * s;
  const hit = new Int16Array(W * H), dep = new Float32Array(W * H).fill(-999), lum = new Int8Array(W * H), hz = new Int16Array(W * H);
  const ring: [number, number][] = []; for (let i = 0; i < 12; i++) ring.push([Math.cos((i / 12) * 6.283), Math.sin((i / 12) * 6.283)]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x - hx, sy = y - top;
    for (let z = Math.min(Z1, hy - sy); z >= Z0; z--) {
      const gy = sy + z; if (gy < -hy) break; const q = at(sx, gy, z); if (!q) continue;
      const i = y * W + x; hit[i] = q; dep[i] = gy; hz[i] = z;
      if (!at(sx, gy, z + 1) || (Math.floor((q - 1) / DETAIL) === 3 && z < 12 && k !== 'rowboat')) lum[i] = 3; else if (z < 4 && Math.floor((q - 1) / DETAIL) < 3) { const u = gx0(sx, gy), v = gy * c - sx * s, b = beam(L, D, stern, Math.min(L, u + 2)) - beam(L, D, stern, Math.max(-L, u - 2)), e = v >= 0 ? 1 : -1, bow = u < -L + 2 ? -9 : 0, nu = -b / 4 + bow, nx = nu * c - e * s, f = nx / Math.hypot(nu, 1); lum[i] = f < -0.5 ? 3 : f > 0.5 ? 1 : 2; } else { let nx = 0, ny = 0; for (const [p, r] of ring) if (!at(sx + p * 2.6, gy + r * 2.6, z)) { nx += p; ny += r; } const f = nx / (Math.hypot(nx, ny) || 1); lum[i] = f < -0.45 ? 3 : f > 0.55 ? 1 : 2; }
      break;
    }
  }
  const mk = () => { const q = document.createElement('canvas'); q.width = W; q.height = H; return q; }, back = mk(), front = mk(), gb = back.getContext('2d')!, gf = front.getContext('2d')!, ib = gb.createImageData(W, H), jf = gf.createImageData(W, H), B = new Uint32Array(ib.data.buffer), F = new Uint32Array(jf.data.buffer);
  const st = aboard(k).stand, py = st[0] * s + st[1] * c;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, q = hit[i]; if (!q) continue;
    const r = Math.floor((q - 1) / DETAIL), d = ((q - 1) % DETAIL) - 2, thin = r === 4 && hz[i] < 20 && hz[i] > 4;
    const bare = (j: number) => !hit[j], rim = !thin && (x === 0 || x === W - 1 || y === 0 || bare(i - 1) || bare(i + 1) || bare(i - W)), step = !thin && !rim && (dep[i - W] < dep[i] - 5 || dep[i - 1] < dep[i] - 7 || dep[i + 1] < dep[i] - 7);
    const v = rim ? 0 : Math.max(step ? 1 : 0, Math.min(4, lum[i] + d - (step ? 1 : 0) + (r === 4 || r === 11 ? (lum[i] === 3 ? 0 : 0) : 0)));
    const col = rgbOf(R[r][r === 11 && !rim ? Math.max(2, v) : v]);
    if (dep[i] > py + 3 && !(r === 3 && lum[i] === 3 && hz[i] < 12)) F[i] = col; else B[i] = col;
  }
  gb.putImageData(ib, 0, 0); gf.putImageData(jf, 0, 0);
  // what the water gives back: the same solid hung upside down from the water line
  const glass = document.createElement('canvas'), wl = -BOAT[k].H; glass.width = W; glass.height = hy * 2 + 46; const gg = glass.getContext('2d')!, ig = gg.createImageData(W, glass.height), G = new Uint32Array(ig.data.buffer);
  for (let y = 0; y < glass.height; y++) for (let x = 0; x < W; x++) {
    const sx = x - hx, sy = y - hy; // measured from the water line under the middle
    for (let z = Math.max(0, sy - hy); z <= Math.min(Z1 - wl, sy + hy); z++) { const q = at(sx, sy - z, wl + z); if (!q) continue; const r = Math.floor((q - 1) / DETAIL), d = ((q - 1) % DETAIL) - 2; G[y * W + x] = rgbOf(R[r][Math.max(0, Math.min(4, 2 + d))]); break; }
  }
  gg.putImageData(ig, 0, 0);
  const o = { back, front, glass, ox: hx, oy: top }; views.set(key, o); return o;
}
export const turnOf = (heading: number) => ((Math.round((heading / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS;
/** A place on deck, on the screen, for the side the boat is showing. */
export function onDeck(k: BoatKind, x: number, y: number, heading: number, q: readonly [number, number]): [number, number] { const a = (turnOf(heading) / TURNS) * Math.PI * 2; return [Math.round(x + q[0] * Math.cos(a) - q[1] * Math.sin(a)), Math.round(y + q[0] * Math.sin(a) + q[1] * Math.cos(a))]; }
