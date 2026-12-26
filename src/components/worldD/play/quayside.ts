// Round 15: what makes a harbour a harbour: stalls with the morning's catch,
// nets on their frames, a hand crane, a hull on the slip, rough stone against
// the swell, gulls that own the bollards. Drawn like the other small things.
import { BLUE, CREAM, Px, RED, STEEL, STRAW, WOOD, ramp, type Ramp } from './pixel.ts';
import { SLATE, stones } from './bluff.ts';
const rnd = (a: number, b: number, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const TEAL = ramp(0x123a48, 0x1c5a68, 0x2c7f88, 0x4aa8a6, 0x8cd8c8), IRON = ramp(0x1c1e2a, 0x343848, 0x4e5466, 0x70788a, 0xa2aab8), NET = 0xc8b078, NETD = 0x94804e, FISH = ramp(0x3a4a5c, 0x6a7e92, 0x98aebc, 0xc4d4da, 0xf0f8f8);
const post = (p: Px, x: number, y0: number, y1: number, w = 3, R: Ramp = WOOD) => { for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) p.set(x + i, y, i === 0 ? R[3] : i === w - 1 ? R[0] : R[2]); p.rect(x, y0 - 1, w, 1, R[4]); };
const net = (p: Px, x0: number, x1: number, y0: number, y1: (x: number) => number) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1(x); y++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) p.set(x, y, (x + y) % 8 === 0 ? 0xe4d0a0 : (x * 3 + y) % 5 ? NET : NETD); };
/** A striped awning on four posts over a sloping bench of goods. */
function stall(A: Ramp, goods: (p: Px) => void) {
  const p = new Px(56, 56, 28, 50);
  for (const x of [-23, 20]) post(p, x, -38, -6);
  goods(p);
  for (const x of [-24, 21]) post(p, x, -36, 1);
  for (let x = -27; x <= 27; x++) { const s = Math.floor((x + 27) / 6) % 2, sag = (x + 27) % 6, R = s ? CREAM : A; for (let y = -47; y <= -34; y++) p.set(x, y, y === -47 ? R[4] : y < -44 ? R[4] : y < -37 ? R[3] : R[2]); for (let y = -33; y <= (sag > 0 && sag < 5 ? -30 : -31); y++) p.set(x, y, R[1]); p.set(x, -48, A[0]); }
  for (let y = -47; y < -31; y++) p.set(-28, y, A[0]).set(28, y, A[0]);
  return p;
}
const bench = (p: Px) => { for (let y = -20; y <= -8; y++) for (let x = -24; x <= 23; x++) p.set(x, y, y === -20 ? 0x7a96a6 : y > -10 ? WOOD[4] : (x * 5 + y * 3) % 7 < 2 ? 0xffffff : (x + y * 2) % 5 === 0 ? 0xbcdcea : 0xdcecf4); for (let y = -7; y <= 0; y++) for (let x = -24; x <= 23; x++) p.set(x, y, y === 0 ? WOOD[0] : (x + 48) % 8 === 0 ? WOOD[1] : y === -7 ? WOOD[1] : y < -4 ? WOOD[3] : WOOD[2]); };
const fish = (p: Px, x: number, y: number, R: Ramp, d = 1) => { p.ball(x, y, 4, 1.7, R); p.set(x - d * 5, y - 1, R[2]).set(x - d * 5, y + 1, R[1]).set(x - d * 4, y, R[2]).set(x + d * 3, y - 0.6, 0x10141c); };
const boulders = (v: number) => () => { const p = new Px(66, 34, 33, 24); const L: [number, number, number][] = []; for (let i = 0; i < 9; i++) L.push([-24 + (i % 5) * 12 + rnd(i, v) * 5, -6 + Math.floor(i / 5) * 6 + rnd(i, v, 2) * 3, 6 + Math.round(rnd(i, v, 3) * 4)]); for (let x = -31; x < 32; x++) { const y = 5 + Math.round(Math.sin(x / 4 + v) * 1.5); if (rnd(x >> 2, v, 5) > 0.25) p.set(x, y, 0xe8f8ff).set(x, y + 1, 0x9cd4e4); } stones(p, L, SLATE, v * 7 + 3); for (let x = -28; x < 29; x++) if (rnd(x >> 1, v, 6) > 0.4) p.set(x, 3 + Math.round(Math.sin(x / 5 + v)), 0xe8f8ff); return p; };

export const QUAY: Record<string, () => Px> = {
  fishstall: () => stall(BLUE, (p) => { bench(p); for (const [x, y, d] of [[-17, -16, 1], [-8, -17, -1], [-15, -11, 1], [-5, -12, 1]] as const) fish(p, x, y, FISH, d); for (const [x, y] of [[5, -16], [8, -12], [4, -11]]) fish(p, x, y, ramp(0x5c2418, 0xa04a34, 0xd47050, 0xf0a084, 0xfcd8c8)); for (const [x, y] of [[15, -16], [19, -14], [16, -11], [20, -10]]) p.ball(x, y, 2.4, 1.7, RED); }),
  shellstall: () => stall(TEAL, (p) => { bench(p); for (const [x, y] of [[-19, -16], [-14, -13], [-18, -11], [-11, -17]]) p.ball(x, y, 2.6, 1.8, ramp(0x2a2c3c, 0x44485c, 0x646c80, 0x8c96a8, 0xc0c8d4)); for (const [x, y] of [[-4, -16], [1, -13], [-3, -11]]) { p.ball(x, y, 3, 2, CREAM); p.set(x, y - 1, 0xb08a70); } for (const [x, y] of [[9, -17], [14, -15], [10, -12], [18, -12], [20, -17]]) p.ball(x, y, 2.4, 2, STRAW); p.box(-8, -32, 16, 8, CREAM); p.rect(-5, -29, 10, 1, 0x5a4a3a).rect(-5, -27, 7, 1, 0x5a4a3a); }),
  netframe: () => { const p = new Px(60, 46, 30, 41); for (const x of [-25, 22]) post(p, x, -34, 1); p.bar(-27, -33, 26, -33, 2.4, WOOD); net(p, -22, 21, -31, (x) => -11 + Math.abs(x) * 0.18 + Math.sin(x / 5) * 3); for (let x = -20; x <= 20; x += 8) p.ball(x, -11 + Math.abs(x) * 0.18 + Math.sin(x / 5) * 3, 2.2, 2, x % 16 ? RED : STRAW); return p; },
  crane: () => { const p = new Px(66, 84, 30, 78); p.box(-13, -7, 27, 9, WOOD); for (let x = -10; x < 13; x += 5) p.rect(x, -4, 1, 4, WOOD[1]); post(p, -3, -64, -7, 6); p.bar(1, -58, 27, -70, 3, WOOD); p.bar(2, -30, 20, -65, 2, WOOD); p.line(27, -69, 27, -34, 0x3a2c20); p.line(-1, -62, 26, -71, 0x3a2c20); p.box(24, -36, 7, 5, IRON); p.line(28, -31, 28, -28, IRON[1]).line(28, -28, 25, -27, IRON[1]); p.ball(-5, -20, 5, 5, IRON); p.ball(-5, -20, 2, 2, STRAW); p.line(-5, -20, -13, -25, IRON[2], 2); for (let y = -24; y < -15; y += 2) p.rect(3, y, 4, 1, STRAW[2]); p.line(4, -25, 1, -61, 0x5a4632); return p; },
  anchor: () => { const p = new Px(40, 48, 20, 42); stones(p, [[-10, 0, 6], [9, 1, 6], [0, 2, 8]], SLATE, 4); p.bar(0, -32, 0, -4, 3, IRON); p.bar(-9, -27, 9, -27, 2.6, IRON); p.ball(0, -35, 3.6, 3.6, IRON); p.set(0, -35, 0x20232e).set(1, -35, 0x20232e).set(0, -34, 0x20232e); for (let a = 0.15; a < 3; a += 0.05) { const x = Math.cos(a) * 13, y = -15 + Math.sin(a) * 10; p.set(x, y, IRON[3]).set(x, y + 1, IRON[2]).set(x, y + 2, IRON[0]); } for (const s of [-1, 1]) p.poly([[s * 15, -19], [s * 9, -15], [s * 14, -10]], IRON, 2); return p; },
  slip: () => { // a fishing hull shored up on the slip, half its new paint on
    const p = new Px(96, 58, 48, 48), S = TEAL; for (const x of [-30, -6, 20]) { p.bar(x, 3, x + 5, -9, 2.4, WOOD); p.bar(x + 16, 3, x + 9, -9, 2.4, WOOD); p.box(x - 1, 0, 20, 4, WOOD); }
    for (let x = -40; x <= 42; x++) { const t = x > 8 ? Math.sqrt(Math.max(0, 1 - ((x - 8) / 35) ** 2.4)) : x < -34 ? 0.8 : 1, top = -27 - (x > 0 ? (x / 42) ** 2 * 9 : (x / 40) ** 2 * 3), bot = -27 + 22 * t; for (let y = Math.round(top); y <= bot; y++) { const v = (y - top) / Math.max(1, bot - top), seam = Math.round(y - top) % 5 === 4, wood = x < -8 + Math.sin(y / 3) * 3, R = v > 0.66 ? RED : wood ? WOOD : S; p.set(x, y, y - top < 1.5 ? CREAM[4] : y - top < 3 ? CREAM[2] : seam ? R[1] : v < 0.4 ? R[3] : R[2]); } p.set(x, bot + 1, 0x2a1c18); }
    p.bar(41, -37, 38, -20, 2.4, WOOD); p.box(-16, -41, 17, 13, CREAM); p.box(-14, -38, 6, 6, BLUE); p.box(-19, -44, 23, 4, RED);
    p.box(-46, -4, 8, 7, STEEL); p.rect(-45, -4, 6, 2, S[3]); p.bar(-42, -4, -36, -12, 1.4, WOOD); return p; },
  pots: () => { const p = new Px(46, 36, 23, 31); for (const [x, y] of [[-12, 0], [6, 1], [-3, -12]]) { p.ball(x, y - 6, 9, 6.4, WOOD); for (let i = -8; i <= 8; i++) for (let j = -11; j <= -2; j++) if (((i + j) % 3 === 0 || (i - j + 30) % 3 === 0) && (i / 8.4) ** 2 + ((j + 6) / 5.8) ** 2 < 1) p.set(x + i, y + j, NET); p.ball(x + 4, y - 5, 2.6, 2.8, ramp(0x18141c, 0x20202c, 0x2c2c3a, 0x3a3a48, 0x4a4a58)); p.rect(x - 9, y - 1, 18, 2, WOOD[1]); } p.ball(16, 0, 3.4, 3, RED); p.rect(13, -1, 7, 1, CREAM[4]); return p; },
  dolphin: () => { const p = new Px(30, 46, 15, 34); for (const [x, y] of [[-5, -3], [3, -4], [-1, 1]]) { post(p, x - 2, y - 24, y + 3, 5); p.ball(x + 0.5, y - 24, 2.8, 1.6, ramp(0x4e3420, 0xa87848, 0xc89c64, 0xe0bc84, 0xf4dcb0)); } for (const y of [-15, -13]) p.rect(-7, y, 14, 1, 0xd8c090); for (let x = -11; x < 11; x++) if (rnd(x, 3) > 0.25) p.set(x, 5 + Math.round(Math.sin(x / 2)), 0xe8f8ff).set(x, 6 + Math.round(Math.sin(x / 2)), 0x9cd4e4); return p; },
  // the square's centre: the mast of the first ship, dressed with signal flags,
  // on a compass rose of dark and pale stone
  rose: () => {
    const p = new Px(132, 50, 66, 28), PALE = ramp(0x7a7060, 0xa89c86, 0xcabfa6, 0xe2d8c0, 0xf4ecd8), DARKS = ramp(0x23405a, 0x2e5674, 0x3c6e8e, 0x5688a6, 0x86b0c4);
    for (let y = -26; y <= 18; y++) for (let x = -62; x <= 62; x++) { // the rose, laid flat
      const u = x / 60, v = (y + 4) / 21, r = Math.hypot(u, v); if (r > 1) continue;
      const a = Math.atan2(v, u), q = a / (Math.PI / 4), n = Math.round(q), off = Math.abs(q - n), long = ((n % 2) + 2) % 2 === 0, tip = long ? 0.86 : 0.58, inn = off < 0.5 * (1 - r / tip);
      const c = r > 0.93 ? DARKS[1] : r > 0.88 ? PALE[2] : r < tip && inn ? (q > n ? DARKS[long ? 2 : 1] : DARKS[long ? 3 : 2]) : (x * 7 + y * 13) % 29 === 0 ? PALE[1] : (Math.floor(r * 9) + Math.floor(a * 5)) % 5 === 0 ? PALE[3] : PALE[2];
      p.set(x, y, c); }
    return p;
  },
  mast: () => {
    const p = new Px(120, 158, 60, 138);
    for (let y = -12; y <= 4; y++) for (let x = -15; x <= 15; x++) { const e = (x / 15) ** 2 + ((y + 9) / 6) ** 2; if (y < -9 ? e > 1 : (x / 15) ** 2 + ((y - -2) / 6) ** 2 > 1 && y > -2) continue; p.set(x, y, y < -6 && e < 1 ? SLATE[4] : x < -8 ? SLATE[3] : x > 8 ? SLATE[1] : (y + 12) % 5 === 0 ? SLATE[1] : SLATE[2]); }
    p.bar(0, -10, 0, -122, 4.4, WOOD); p.bar(-34, -88, 34, -88, 3, WOOD); p.bar(-22, -110, 22, -110, 2.4, WOOD); p.ball(0, -124, 3, 3, STRAW); p.box(-8, -98, 17, 5, WOOD);
    for (const s of [-1, 1]) { p.line(0, -120, s * 52, -8, 0x4a3a2c); p.line(0, -100, s * 34, -88, 0x4a3a2c); p.rect(s * 52 - 1, -10, 3, 5, IRON[2]); }
    const F: [Ramp, Ramp][] = [[RED, CREAM], [BLUE, STRAW], [CREAM, BLUE], [STRAW, RED], [TEAL, CREAM]];
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = 0.16 + i * 0.16, x = s * 52 * t, y = -120 + 112 * t, [A, B] = F[(i + (s > 0 ? 2 : 0)) % 5]; for (let j = 0; j < 10; j++) for (let k = 0; k < 9; k++) p.set(x + (s > 0 ? k - 9 : k) , y + j + 1, (i % 3 === 0 ? k > 2 && k < 6 && j > 2 && j < 7 : i % 3 === 1 ? j > 4 : k > 4) ? B[j > 7 ? 2 : 3] : A[j > 7 ? 2 : 3]); }
    p.poly([[1, -122], [18, -119], [1, -115]], RED, 3); p.box(-6, -7, 13, 6, STRAW);
    return p;
  },
  // a dinghy turned over above the tide line, its oars beside it
  upturned: () => { const p = new Px(70, 32, 35, 25); for (let x = -28; x <= 28; x++) { const w = Math.sqrt(Math.max(0, 1 - (x / 29) ** 2)), top = -4 - 13 * w; for (let y = Math.round(top); y <= 0; y++) { const v = (y - top) / (0.1 - top); p.set(x, y, y - top < 1 ? CREAM[4] : Math.abs(v - 0.36) < 0.05 || Math.abs(v - 0.68) < 0.05 ? TEAL[1] : v < 0.36 ? TEAL[4] : v < 0.68 ? TEAL[3] : TEAL[2]); } p.set(x, 1, TEAL[0]); } p.bar(-24, -4 - 13 * 0.5, 24, -4 - 13 * 0.5, 1.2, CREAM); p.bar(-31, 4, 22, 2, 1.4, WOOD); p.leaf(22, 2, 0, 9, 4, WOOD); return p; },
  gull: () => { const p = new Px(18, 16, 9, 13), W = ramp(0x5a6474, 0xa4b0bc, 0xdce4ea, 0xf8fafa, 0xffffff); p.ball(-1, -5, 5, 3, W); p.leaf(0, -6, 2.95, 9, 4, ramp(0x3a4250, 0x6c7888, 0x94a0ae, 0xb4bec8, 0xd8e0e6)); p.ball(4, -9, 2.4, 2.3, W); p.set(7, -9, 0xf0a830).set(8, -9, 0xd88020).set(5, -10, 0x141820); p.line(-1, -2, -1, 0, 0xe09030).line(2, -2, 2, 0, 0xe09030); return p; },
  bunting: () => { const p = new Px(132, 62, 66, 56); for (const x of [-62, 60]) { post(p, x, -48, 1); p.ball(x + 1, -50, 2.4, 2.4, STRAW); } const C = [RED, CREAM, BLUE, STRAW, TEAL]; for (let x = -60; x <= 60; x++) { const y = -46 + (1 - (x / 60) ** 2) * 12; p.set(x, y, 0x5a4632); if ((x + 60) % 12 === 6) { const R = C[((x + 60) / 12 | 0) % 5]; for (let j = 1; j < 9; j++) for (let i = -4; i <= 4; i++) if (Math.abs(i) <= 4 - j * 0.5) p.set(x + i, y + j, j === 1 ? R[4] : i > 1 ? R[1] : R[3]); } } return p; },
  handcart: () => { const p = new Px(56, 34, 28, 29); p.bar(12, -10, 25, -17, 1.8, WOOD); p.box(-19, -15, 33, 11, WOOD); for (let x = -15; x < 12; x += 7) p.rect(x, -12, 1, 7, WOOD[1]); for (const [x, y] of [[-13, -16], [-4, -17], [6, -16], [-9, -18], [1, -19]]) fish(p, x, y, FISH, x > -5 ? 1 : -1); p.ball(-9, -3, 6, 6, WOOD); p.ball(-9, -3, 3.6, 3.6, ramp(0x2a1c14, 0x3a281c, 0x4a3626, 0x5a4432, 0x6a5440)); p.line(-14, -3, -4, -3, WOOD[3]).line(-9, -8, -9, 2, WOOD[3]); p.ball(-9, -3, 1.4, 1.4, IRON); post(p, 10, -5, 2, 2); return p; },
  lifering: () => { const p = new Px(22, 38, 11, 34); post(p, -1, -29, 1); p.box(-8, -28, 17, 17, CREAM); for (let a = 0; a < 6.283; a += 0.05) for (let r = 4; r < 6.8; r += 0.5) p.set(0.5 + Math.cos(a) * r, -19.5 + Math.sin(a) * r, Math.floor(a / 0.785) % 2 ? RED[3] : 0xffffff); return p; },
  riprap: boulders(0), riprap1: boulders(1), riprap2: boulders(2),
};
