// The north mine (round 9). Nine levels in three kinds of rock: earth
// galleries with timber and rails (1-3), a blue crystal cave with an
// underground lake (4-6), hot dark rock with lava (7-9). A level is grown
// from its number and the day, so the ore is new each morning. On every
// third level a stone door is sealed with a problem from the site's bank.
import { BLUE, BLUEGREEN, CREAM, EARTH, ORANGE, PURPLE, Px, RED, STEEL, STONE, WOOD, YELLOW, ramp, toCanvas, type Ramp } from './pixel.ts';
import { BRASS, IRON, TEAL } from './furn.ts';
import * as S from './sim.ts';
import type { Did, State } from './sim.ts';
import type { Game } from './game.ts';
import type { Drawn, Plan } from './farmwork.ts';
import type { Spot } from './room.ts';
import { caveFloor, crag } from './rock.ts';
import type { Lamp } from '../light';
import { cue, toolSound } from '../../islandAudio';
const T = 16, FACE = 30;
type Ore = 'stone' | 'coal' | 'copper' | 'iron' | 'gold' | 'quartz' | 'amethyst' | 'topaz';
type Rock = { x: number; y: number; k: Ore; hp: number; v: number; hit: number };
type Deco = { x: number; y: number; c: HTMLCanvasElement; ox: number; oy: number; frames?: HTMLCanvasElement[] };
const LOOK: { top: Ramp; face: Ramp; floor: Ramp; rock: Ramp; air: [number, number, number]; name: [string, string] }[] = [
  { top: ramp(0x1a120e, 0x241a14, 0x30241a, 0x3e2e22, 0x54402e), face: ramp(0x2e1e14, 0x4a3222, 0x634530, 0x7e5a3e, 0xa27a56), floor: ramp(0x4c3524, 0x604631, 0x71543a, 0x806044, 0x957454), rock: STONE, air: [140, 120, 112], name: ['Earth galleries', '土石矿道'] },
  { top: ramp(0x0e1424, 0x141e34, 0x1c2a46, 0x28385a, 0x3a5078), face: ramp(0x1a2844, 0x2a3e64, 0x3c5684, 0x5474a4, 0x80a4cc), floor: ramp(0x2c3c58, 0x384c6c, 0x445a7c, 0x52698c, 0x6c86a8), rock: ramp(0x243048, 0x40526e, 0x5e7490, 0x8098b2, 0xb0c8dc), air: [108, 122, 164], name: ['Crystal cave', '水晶洞'] },
  { top: ramp(0x120808, 0x1c0e0e, 0x2a1616, 0x3a2020, 0x542e2a), face: ramp(0x281414, 0x40201e, 0x5a302c, 0x784440, 0xa0645a), floor: ramp(0x38221f, 0x4a2e2a, 0x5a3a34, 0x6a463e, 0x84594e), rock: ramp(0x2a1c20, 0x443034, 0x62484a, 0x846664, 0xb08e84), air: [166, 120, 106], name: ['Fire rock', '熔岩层'] },
];
const VEIN: Record<Ore, Ramp | null> = { stone: null, coal: ramp(0x08080c, 0x14141c, 0x24242e, 0x3c3c4a, 0x70708a), copper: ramp(0x5a2410, 0xa04a1c, 0xd8782c, 0xf8a454, 0xffdca8), iron: ramp(0x2c3444, 0x5c6c84, 0x90a4bc, 0xc0d0e0, 0xffffff), gold: YELLOW, quartz: ramp(0x5c7890, 0x98b4c8, 0xc8dce8, 0xecf6fc, 0xffffff), amethyst: PURPLE, topaz: ORANGE };
const HP: Record<Ore, number> = { stone: 2, coal: 2, copper: 3, iron: 3, gold: 4, quartz: 3, amethyst: 4, topaz: 4 };
const memo = new Map<string, HTMLCanvasElement>();
const art = (k: string, w: number, h: number, ox: number, oy: number, f: (p: Px) => void) => { let c = memo.get(k); if (!c) { const p = new Px(w, h, ox, oy); f(p); memo.set(k, (c = toCanvas(p.img()))); } return c; };
const rockArt = (k: Ore, v: number, zone: number, hurt: boolean) => art(`rock${k}${v}${zone}${hurt}`, 26, 24, 13, 21, (p) => {
  const r = LOOK[zone].rock, pts: [number, number][] = v % 2 ? [[-9, -1], [-10, -8], [-5, -14], [3, -15], [9, -9], [10, -2], [6, 1], [-5, 1]] : [[-10, -2], [-8, -10], [-2, -14], [5, -12], [10, -6], [9, 0], [2, 2], [-7, 1]];
  p.poly(pts, r, 2);
  for (let y = -15; y < 2; y++) for (let x = -10; x < 11; x++) { const c = p.get(x, y); if (c < 0 || c === r[0]) continue; const l = -x * 0.05 - y * 0.12 - 0.75 + ((x * 7 + y * 13 + v * 5) % 5) * 0.09; p.set(x, y, r[l > 0.62 ? 4 : l > 0.12 ? 3 : l > -0.42 ? 2 : 1]); }
  p.line(-3, -13, -1, -7, r[1]).line(-1, -7, -5, -2, r[1]).line(-1, -7, 5, -5, r[1]);
  const o = VEIN[k];
  if (o) for (const [x, y, s] of v % 2 ? [[-4, -9, 2.6], [4, -9, 2.2], [1, -3, 2.6], [-6, -3, 1.6]] : [[-3, -6, 2.6], [4, -7, 2.4], [0, -11, 1.8], [6, -2, 1.6]]) { if (k === 'quartz' || k === 'amethyst' || k === 'topaz') { p.poly([[x - s, y + 2], [x - s, y - s], [x, y - s - 2.4], [x + s, y - s], [x + s, y + 2]], o, 3); p.set(x - 1, y - s, o[4]); } else { p.ball(x, y, s, s * 0.82, o); p.set(x - 1, y - 1, o[4]); } }
  if (hurt) p.line(-6, -12, 0, -6, r[0]).line(0, -6, -2, 0, r[0]).line(0, -6, 6, -9, r[0]).set(1, -5, r[4]).set(-1, -1, r[4]);
});
const crystal = (v: number, r: Ramp) => art('cry' + v + r[2], 34, 40, 17, 36, (p) => { const l: [number, number, number, number][] = v % 2 ? [[-7, -0.35, 15, 5], [7, 0.4, 13, 5], [0, 0, 26, 7]] : [[-6, -0.3, 20, 6], [6, 0.35, 12, 5], [1, 0.08, 15, 5]]; for (const [x, a, h, w] of l) { const s = Math.sin(a), at = (u: number, q: number): [number, number] => [x + u + q * s, -q]; p.poly([at(-w / 2, 0), at(-w / 2, h * 0.76), at(0, h), at(w / 2, h * 0.76), at(w / 2, 0)], r, 2); for (let q = 1; q < h * 0.76; q++) { p.set(...at(-w / 2 + 1, q), r[4]); p.set(...at(-w / 2 + 2, q), r[3]); p.set(...at(w / 2 - 1, q), r[1]); } } p.ball(0, 0, 9, 2, r); });
const shroom = (v: number) => art('shr' + v, 24, 20, 12, 17, (p) => { const r = v % 2 ? TEAL : ramp(0x5a2c10, 0xa8501c, 0xe08430, 0xf8b860, 0xffe8b0); for (const [x, h, w] of [[-5, 7, 4], [4, 10, 5], [0, 5, 3]]) { p.rect(x - 1, -h, 2, h, CREAM[2]).rect(x - 1, -h, 1, h, CREAM[3]); p.ball(x, -h - 1, w, 3, r); p.set(x - 1, -h - 2, CREAM[4]); } });
const timber = art.bind(null, 'timber', 64, 58, 32, 54);
const cart = (v: number) => art('cart' + v, 34, 30, 17, 26, (p) => { p.poly([[-13, -15], [14, -15], [11, -3], [-10, -3]], IRON, 2); p.rect(-14, -17, 29, 3, IRON[0]).rect(-13, -16, 27, 1, IRON[4]); for (const x of [-7, 7]) { p.ball(x, -1, 4, 4, IRON); p.set(x, -1, STEEL[4]); } const o = [VEIN.copper!, VEIN.coal!, STONE][v % 3]; for (let i = 0; i < 7; i++) p.ball(-9 + i * 3.2, -18 - (i % 2) * 2, 3, 2.6, o); });
const ladder = (down: boolean) => art('lad' + down, 30, 48, 15, down ? 20 : 44, (p) => {
  if (down) { p.ball(0, -4, 13, 9, STONE).ball(0, -4, 11, 7.4, ramp(0x08060a, 0x08060a, 0x0c0a10, 0x100c14, 0x181420), false); for (const x of [-5, 4]) p.rect(x, -16, 2, 18, WOOD[2]).rect(x, -16, 1, 18, WOOD[4]); for (const y of [-14, -10, -6, -2]) p.rect(-5, y, 11, 2, WOOD[3]).rect(-5, y + 1, 11, 1, WOOD[1]); }
  else { for (const x of [-7, 5]) p.rect(x - 1, -42, 4, 43, WOOD[0]).rect(x, -42, 2, 42, WOOD[3]).rect(x, -42, 1, 42, WOOD[4]); for (let y = -39; y < 0; y += 6) p.rect(-6, y, 12, 3, WOOD[0]).rect(-6, y, 12, 1, WOOD[4]).rect(-6, y + 1, 12, 1, WOOD[2]); }
});
const seal = (open: boolean) => art('seal' + open, 46, 54, 23, 50, (p) => {
  p.rect(-20, -48, 40, 49, STONE[0]); for (let j = 0; j < 8; j++) for (const x of [-19, 12]) p.rect(x, -47 + j * 6, 7, 5, STONE[1 + (j % 3)]).rect(x, -47 + j * 6, 7, 1, STONE[4]); p.rect(-20, -48, 40, 7, STONE[0]).rect(-19, -47, 38, 5, STONE[3]).rect(-19, -47, 38, 1, STONE[4]);
  if (open) { p.rect(-12, -41, 24, 42, 0x0a080c); for (const x of [-12, 9]) p.rect(x, -41, 3, 42, STONE[1]); return; }
  p.rect(-12, -41, 24, 42, STONE[1]).rect(-11, -40, 22, 40, STONE[2]).rect(-11, -40, 22, 1, STONE[4]).rect(-1, -40, 2, 40, STONE[0]);
  p.ball(0, -24, 9, 9, BRASS).ball(0, -24, 7, 7, ramp(0x0c2430, 0x14384a, 0x1e5468, 0x2c7488, 0x50a4b4)); const g = 0xb8f4f0; p.line(-4, -21, 4, -21, g).line(-4, -21, 0, -29, g).line(0, -29, 4, -21, g).set(0, -23, g);
  for (const [x, y] of [[-9, -37], [6, -37], [-9, -8], [6, -8]]) p.rect(x, y, 3, 3, 0x58a8a8);
});
const chest = (open: boolean) => art('mchest' + open, 28, 28, 14, 24, (p) => { p.box(-11, -12, 22, 13, WOOD); if (open) { p.box(-11, -22, 22, 8, WOOD); p.rect(-9, -13, 18, 3, 0x20120a); for (let i = 0; i < 5; i++) p.ball(-7 + i * 3.5, -12, 2, 2, [YELLOW, PURPLE, RED, BLUE, YELLOW][i]); } else p.poly([[-11, -12], [-11, -17], [-7, -20], [7, -20], [11, -17], [11, -12]], WOOD, 3); for (const x of [-8, 5]) p.rect(x, open ? -11 : -19, 3, open ? 11 : 19, BRASS[2]).rect(x, open ? -11 : -19, 1, open ? 11 : 19, BRASS[4]); p.box(-2, -13, 5, 6, BRASS); });
const rune = (done: boolean) => art('rune' + done, 26, 40, 13, 36, (p) => { p.poly([[-9, 0], [-8, -28], [-3, -33], [5, -31], [9, -24], [9, 0]], STONE, 2); for (let y = -30; y < 0; y++) p.set(-7, y, STONE[3]).set(8, y, STONE[1]); const g = done ? 0x5c7078 : 0x8cf0e8; for (const [x, y, w] of [[-4, -26, 7], [-4, -21, 4], [2, -21, 2], [-4, -16, 7], [-4, -11, 2], [0, -11, 4]]) p.rect(x, y, w, 2, g); });
const lampArt = (f: number) => art('mlamp' + f, 16, 26, 8, 24, (p) => { p.rect(-1, -23, 2, 8, IRON[2]).rect(-3, -16, 7, 9, IRON[0]).rect(-2, -14, 5, 6, [0xffd878, 0xffe8a0, 0xffcc60][f % 3]).rect(-1, -13, 2, 4, 0xfff8d8).rect(-3, -17, 7, 2, IRON[3]); });

const noise = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 69069) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (noise(X, Y, s) * (1 - u) + noise(X + 1, Y, s) * u) * (1 - v) + (noise(X, Y + 1, s) * (1 - u) + noise(X + 1, Y + 1, s) * u) * v; };

export class MineLevel {
  id: string; name: [string, string]; c: HTMLCanvasElement; w = 736; h = 544; zone: number;
  spawn = { x: 0, y: 0 }; exit = { x: 0, y: 0 }; spots: Spot[] = []; lamps: Lamp[] = []; air: [number, number, number]; dark = 0.6; herd: unknown[] = [];
  rocks: Rock[] = []; private deco: Deco[] = []; private solid: Uint8Array; private pool: Uint8Array; private shake = 0;
  down: { x: number; y: number } | null = null; door: { x: number; y: number; open: boolean } | null = null; box: { x: number; y: number; open: boolean } | null = null; stone: { x: number; y: number; done: boolean } | null = null;
  constructor(public level: number, public day: number, s: State) {
    const z = (this.zone = Math.min(2, Math.floor((level - 1) / 3))), L = LOOK[z], seed = level * 1009 + day * 31, R = S.rng(seed), W = this.w, H = this.h, GW = W / T, GH = H / T;
    this.id = 'mine' + level; this.air = L.air; this.name = [`Mine, level ${level} · ${L.name[0]}`, `矿洞第 ${level} 层 · ${L.name[1]}`];
    // ---- rooms strung on a winding gallery
    const n = 5 + Math.floor(R() * 2), hub: [number, number, number, number][] = [];
    for (let i = 0; i < n; i++) { const a = i / (n - 1), x = 8 + a * (GW - 16), y = GH / 2 + Math.sin(a * 5.2 + seed) * (GH / 2 - 9) + (R() - 0.5) * 3; hub.push([x, Math.max(8, Math.min(GH - 6, y)), 3.6 + R() * 2, 2.8 + R() * 1.5]); }
    if (R() < 0.5) hub.reverse();
    const side: [number, number, number, number][] = [2, 3].map((i) => { const b = hub[i]; return [Math.max(7, Math.min(GW - 7, b[0] + (R() - 0.5) * 8)), b[1] > GH / 2 ? 8 : GH - 6, 3.4, 2.6]; });
    const F = new Float32Array(W * H).fill(-1), dist = (x: number, y: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
    const open = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / T, v = y / T; let f = -9;
      for (const [a, b, rx, ry] of [...hub, ...side]) f = Math.max(f, 1 - Math.hypot((u - a) / rx, (v - b) / ry));
      for (let i = 1; i < hub.length; i++) f = Math.max(f, (1.55 - dist(u, v, hub[i - 1], hub[i])) / 3);
      side.forEach((q, i) => { f = Math.max(f, (1.35 - dist(u, v, hub[2 + i], q)) / 3); });
      f += (smooth(u * 0.55, v * 0.55, seed) - 0.5) * 0.5 + (smooth(u * 1.7, v * 1.7, seed + 9) - 0.5) * 0.18;
      // the ground may ripple the walls, but never pinch the way through
      for (let i = 1; i < hub.length; i++) if (dist(u, v, hub[i - 1], hub[i]) < 0.95) f = Math.max(f, 0.06);
      side.forEach((q, i) => { if (dist(u, v, hub[2 + i], q) < 0.95) f = Math.max(f, 0.06); });
      F[y * W + x] = f; if (f > 0 && x > 28 && y > 44 && x < W - 28 && y < H - 22) open[y * W + x] = 1;
    }
    // ---- an underground lake (crystal), lava (fire rock) in the side caves
    // (never across the gallery itself: that would cut the level in two)
    const onWay = (u: number, v: number) => hub.some((_, i) => i > 0 && dist(u, v, hub[i - 1], hub[i]) < 1.5);
    const wet = (this.pool = new Uint8Array(W * H));
    if (z > 0) for (const q of side.slice(0, z === 1 ? 2 : 1)) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open[y * W + x] && Math.hypot((x / T - q[0]) / 2.7, (y / T - q[1] - 0.2) / 1.75) + (smooth(x / 9, y / 9, seed + 4) - 0.5) * 0.24 < 1 && !onWay(x / T, y / T)) wet[y * W + x] = 1;
    // ---- painting
    const px = new Px(W, H), top = (i: number) => !open[i];
    for (let x = 0; x < W; x++) {
      let below = 99; // rows from here down to open floor
      for (let y = H - 1; y >= 0; y--) {
        const i = y * W + x;
        if (open[i]) {
          below = 0;
          let k = 0; for (let d = 1; d <= 9; d++) if (y >= d && top(i - d * W)) { k = d < 4 ? 2 : 1; break; }
          if (top(i - 1) || top(i - 3)) k = Math.max(k, 1);
          if (wet[i]) { const e = !wet[i - W * 3] || !wet[i - W] , f = !wet[i + W] || !wet[i - 1] || !wet[i + 1], w = z === 2 ? ramp(0x7c1c0c, 0xc83c10, 0xf07020, 0xfcb040, 0xfff0a0) : ramp(0x163a5c, 0x1e5078, 0x2c6c98, 0x4c94bc, 0xa8dcf0); px.buf[i] = e ? L.face[0] : f ? w[4] : noise(x >> 2, y, seed) > 0.95 ? w[3] : smooth(x / 14, y / 6, 3) > 0.62 ? w[1] : w[2]; continue; }
          
          px.buf[i] = L.floor[Math.max(0, caveFloor(x, y, seed) - k)];
        } else {
          below++;
          if (below <= FACE) {
            // the rock wall: broken facets, lit at the lip, dark at its foot
            const d = FACE - below; px.buf[i] = L.face[crag(x, y, d, below, seed)];
          } else {
            const e = below <= FACE + 2 ? 4 : below <= FACE + 5 ? 3 : 0, near = open[Math.min(W * H - 1, i + 4)] || open[i - 4] || (y > 4 && open[i - W * 4]);
            px.buf[i] = e ? L.top[e] : near ? L.top[3] : noise(x >> 2, y >> 2, seed) > 0.9 ? L.top[2] : smooth(x / 26, y / 20, 5) > 0.6 ? L.top[1] : L.top[0];
          }
        }
      }
    }
    // ---- rails from the ladder through the first caves (earth levels)
    const rail = (a: number[], b: number[]) => {
      const pts: [number, number][] = [], X0 = a[0] * T, Y0 = a[1] * T, X1 = b[0] * T, Y1 = b[1] * T, N = 90; for (let i = 0; i <= N; i++) { const k = i / N, e = k * k * (3 - 2 * k); pts.push([X0 + (X1 - X0) * k, Y0 + (Y1 - Y0) * e]); }
      pts.forEach(([x, y], i) => { if (i % 4 === 0) for (let q = -7; q <= 7; q++) for (let w = 0; w < 3; w++) { const j = Math.round(y + q) * W + Math.round(x) + w; if (open[j] && !wet[j]) px.buf[j] = w ? WOOD[1] : WOOD[2]; } });
      for (let i = 1; i < pts.length; i++) for (let u = 0; u < 4; u++) { const x = pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * u) / 4, y = pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * u) / 4; for (const q of [-5, 5]) for (const w of [0, 1]) { const j = Math.round(y + q + w) * W + Math.round(x); if (open[j]) px.buf[j] = w ? STEEL[0] : STEEL[3]; } }
    };
    if (z === 0) { rail(hub[0], hub[1]); rail(hub[1], hub[2]); }
    this.c = toCanvas(px.img());
    this.solid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) this.solid[i] = open[i] && !wet[i] ? 0 : 1;
    // ---- what stands in it
    // (dry: where one can walk from the ladder, so nothing lands across the water)
    let dry: Uint8Array | null = null;
    const spot = (q: number[], fits: (x: number, y: number) => boolean = () => true): { x: number; y: number } => { for (let r = 0; r < 260; r += 3) for (let a = 0; a < 6.3; a += 0.5) { const x = Math.round(q[0] * T + Math.cos(a) * r), y = Math.round(q[1] * T + Math.sin(a) * r * 0.7); if (this.feet(x, y, 13) && this.feet(x, y - 8, 11) && this.feet(x, y + 8, 11) && (!dry || dry[(y >> 2) * (W >> 2) + (x >> 2)]) && fits(x, y)) return { x, y }; } return { x: Math.round(q[0] * T), y: Math.round(q[1] * T) }; };
    const wall = (x: number, y: number) => { while (y > 50 && open[y * W + x]) y--; return y; };
    // (against a wall with open floor in front of it, or one would step off into a crack)
    const up = spot(hub[0], (x, y) => { const w = wall(x, y); return this.feet(x, w + 20, 12) && this.feet(x, w + 26, 12) && this.feet(x, w + 16, 4); }); let wy = up.y; while (wy > 50 && open[wy * W + up.x]) wy--; // the ladder leans on the wall
    this.exit = { x: up.x, y: wy + 6 }; this.spawn = { x: up.x, y: wy + 20 };
    this.deco.push({ x: up.x, y: wy + 3, c: ladder(false), ox: 15, oy: 44 });
    this.spots.push({ x: up.x, y: wy + 12, r: 18, id: 'up', label: level === 1 ? ['Climb out', '爬出矿洞'] : ['Climb up', '上一层'] });
    dry = this.reach(this.spawn);
    const last = hub[hub.length - 1], sealed = level % 3 === 0, end = spot(last);
    if (level < 9) this.down = end;
    if (sealed) { let y = end.y; while (y > 50 && open[y * W + end.x]) y--; const isOpen = s.mine.seals.includes(level); this.door = { x: end.x, y: y + 4, open: isOpen }; this.down = null; this.block(end.x - 19, y, end.x + 19, y + 4); this.spots.push({ x: end.x, y: y + 14, r: 24, id: 'seal', label: isOpen ? (level < 9 ? ['Through the door, down', '穿过石门往下走'] : ['The treasure vault', '宝库']) : ['The sealed door', '刻着题目的石门'] }); }
    else if (this.down) { this.block(end.x - 11, end.y - 11, end.x + 11, end.y - 2); this.deco.push({ x: end.x, y: end.y - 1, c: ladder(true), ox: 15, oy: 20 }); this.spots.push({ x: end.x, y: end.y + 6, r: 20, id: 'down', label: ['Climb down', '下一层'] }); }
    // a chest or a rune stone in the side caves
    // (each has to leave room to walk up to it, and may not close the way to the others)
    const way = this.door ? { x: end.x, y: this.door.y + 14 } : { x: end.x, y: end.y + 8 };
    const fit = (hw: number, up2: number, also: { x: number; y: number }[]) => (x: number, y: number) => { const was = this.solid.slice(); this.block(x - hw, y - up2, x + hw, y); const seen = this.reach(this.spawn); this.solid = was; return [way, ...also, { x, y: y + 8 }].every((q) => this.near(seen, q)); };
    const a0 = spot([side[0][0] + (z ? 3.1 : 0), side[0][1]], level % 2 ? undefined : fit(10, 9, []));
    if (level % 2 === 0) { this.box = { ...a0, open: s.log.includes(`chest${level}@${day}`) }; this.block(a0.x - 10, a0.y - 9, a0.x + 10, a0.y); this.spots.push({ x: a0.x, y: a0.y + 6, r: 20, id: 'mchest', label: ['Open the chest', '打开宝箱'] }); }
    const b0 = spot([side[1][0] - (z === 1 ? 3.1 : 0), side[1][1]], (x, y) => Math.hypot(x - a0.x, y - a0.y) > 40 && fit(8, 7, [{ x: a0.x, y: a0.y + 8 }])(x, y));
    this.stone = { ...b0, done: s.log.includes(`rune${level}@${day}`) }; this.block(b0.x - 8, b0.y - 7, b0.x + 8, b0.y); this.spots.push({ x: b0.x, y: b0.y + 6, r: 20, id: 'rune', label: ['The rune stone', '会发光的石碑'] });
    // timber frames across the gallery on the earth levels; crystals; mushrooms
    // clear of where the ladders let you off, too: they stand at the
    // foot of the wall, which is not where the cave was dug from
    const clear = (x: number, y: number, r: number) => [up, end, a0, b0, this.spawn, ...this.spots].every((q) => Math.hypot(q.x - x, q.y - y) > r) && !this.rocks.some((q) => Math.hypot(q.x - x, q.y - y) < 19);
    // posts, carts and crystals cannot be dug away, so none may not close a passage
    const goals = [way, { x: b0.x, y: b0.y + 8 }, { x: a0.x, y: a0.y + 8 }];
    const passable = () => { const seen = this.reach(this.spawn); return goals.every((q) => this.near(seen, q)); };
    const post = (...b: number[][]) => { const was = this.solid.slice(); for (const [x0, y0, x1, y1] of b) this.block(x0, y0, x1, y1); if (passable()) return true; this.solid = was; return false; };
    if (z === 0) for (let i = 1; i < 4; i++) { const q = spot([(hub[i][0] + hub[i - 1][0]) / 2, (hub[i][1] + hub[i - 1][1]) / 2]); if (!clear(q.x, q.y, 30) || !post([q.x - 27, q.y + 2, q.x - 21, q.y + 6], [q.x + 21, q.y + 2, q.x + 27, q.y + 6])) continue; const c = timber((p) => { for (const x of [-27, 21]) p.box(x, -46, 7, 47, WOOD); p.box(-31, -53, 63, 9, WOOD); p.bar(-20, -36, -12, -45, 2, WOOD).bar(20, -36, 12, -45, 2, WOOD); for (const x of [-24, 24]) p.set(x, -49, STEEL[4]); }); this.deco.push({ x: q.x, y: q.y + 6, c, ox: 32, oy: 54 }); this.lamps.push([q.x, q.y - 16, 74, 'lamp']); this.deco.push({ x: q.x, y: q.y + 6.5, c: lampArt(0), ox: 8, oy: 66, frames: [0, 1, 2].map(lampArt) }); }
    if (z === 0) { const q = spot([hub[1][0] + 1.4, hub[1][1]]); if (clear(q.x, q.y, 28) && post([q.x - 13, q.y - 8, q.x + 13, q.y])) { this.deco.push({ x: q.x, y: q.y, c: cart(level), ox: 17, oy: 26 }); } }
    for (let i = 0, tr = 0; i < (z === 1 ? 15 : z === 2 ? 7 : 4) && tr < 300; tr++) { const x = 40 + Math.floor(R() * (W - 80)), y = 50 + Math.floor(R() * (H - 80)); if (!this.feet(x, y, 9) || !clear(x, y, 34) || !open[y * W + x]) continue; const wall = !open[(y - 16) * W + x]; if (!wall && R() < 0.8) continue; i++; const v = Math.floor(R() * 4); if (z === 0 || R() < 0.25) { this.deco.push({ x, y, c: shroom(v), ox: 12, oy: 17 }); this.lamps.push([x, y - 5, 30, 'me']); } else { const r = z === 1 ? [ramp(0x1c4c78, 0x2c78b0, 0x50a8dc, 0x90d8f8, 0xe4fcff), PURPLE, BLUEGREEN][v % 3] : [RED, ORANGE][v % 2]; if (!post([x - 8, y - 5, x + 8, y])) continue; this.deco.push({ x, y, c: crystal(v, r), ox: 17, oy: 36 }); this.lamps.push([x, y - 10, 46, z === 1 ? 'me' : 'window']); } }
    if (z === 2) for (let y = 60; y < H; y += 24) for (let x = 40; x < W; x += 34) if (wet[y * W + x]) this.lamps.push([x, y, 56, 'window']);
    if (z === 1) for (let y = 60; y < H; y += 30) for (let x = 40; x < W; x += 40) if (wet[y * W + x]) this.lamps.push([x, y, 34, 'me']);
    this.lamps.push([up.x, wy, 70, 'lamp'], [end.x, end.y - 16, 66, 'lamp']);
    // rocks and ore: most against the walls and in the side caves
    const mix: [Ore, number][] = [[['stone', 0.52], ['copper', 0.24], ['coal', 0.2], ['quartz', 0.04]], [['stone', 0.36], ['iron', 0.26], ['coal', 0.12], ['copper', 0.08], ['quartz', 0.1], ['amethyst', 0.08]], [['stone', 0.34], ['iron', 0.16], ['gold', 0.24], ['coal', 0.12], ['topaz', 0.14]]][z] as [Ore, number][];
    for (let i = 0, tr = 0; i < 40 + level * 2 && tr < 3000; tr++) { const x = 40 + Math.floor(R() * (W - 80)), y = 50 + Math.floor(R() * (H - 80)); if (!this.feet(x, y, 9) || !this.feet(x, y - 6, 9) || !clear(x, y, 32)) continue; const edge = [[-22, 0], [22, 0], [0, -20], [0, 16]].some(([a, b]) => !open[(y + b) * W + x + a]); if (!edge && R() < 0.72) continue; let r = R(), k: Ore = 'stone'; for (const [o, p] of mix) { if (r < p) { k = o; break; } r -= p; } this.rocks.push({ x, y, k, hp: HP[k], v: Math.floor(R() * 4), hit: 0 }); i++; }
    for (const q of this.rocks) this.block(q.x - 8, q.y - 7, q.x + 8, q.y);
    // the way from the ladder to the end must be open: clear rocks off it
    for (const q of goals) this.unblock(this.spawn, q);
  }
  private block(x0: number, y0: number, x1: number, y1: number, on = 1) { for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.solid[y * this.w + x] = on; }
  private drop(r: Rock) { this.rocks.splice(this.rocks.indexOf(r), 1); this.block(r.x - 8, r.y - 7, r.x + 8, r.y, 0); for (const q of this.rocks) if (Math.abs(q.x - r.x) < 18 && Math.abs(q.y - r.y) < 10) this.block(q.x - 8, q.y - 7, q.x + 8, q.y); }
  /** what can be walked to from a, on a 4 px grid */
  private reach(a: { x: number; y: number }) {
    const G = 4, W = Math.floor(this.w / G), H = Math.floor(this.h / G), seen = new Uint8Array(W * H), q = [Math.floor(a.y / G) * W + Math.floor(a.x / G)]; seen[q[0]] = 1;
    for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = Math.floor(q[i] / W); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, k = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || seen[k] || !this.feet(X * G + 2, Y * G + 2, 7) || [1, 2, 3].some((n) => !this.feet(x * G + 2 + dx * n, y * G + 2 + dy * n, 4))) continue; seen[k] = 1; q.push(k); } }
    return seen;
  }
  private near(seen: Uint8Array, b: { x: number; y: number }) { const W = Math.floor(this.w / 4), bx = Math.floor(b.x / 4), by = Math.floor(b.y / 4); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (seen[(by + j) * W + bx + i]) return true; return false; }
  /** flood from a; while b is cut off, take away the rock nearest the line */
  private unblock(a: { x: number; y: number }, b: { x: number; y: number }) {
    const G = 4, W = Math.floor(this.w / G);
    for (let tries = 0; tries < 40; tries++) {
      const seen = this.reach(a);
      const ok = this.near(seen, b);
      if (ok || !this.rocks.length) return;
      // the rock that touches the reached part and lies nearest the goal
      const touch = this.rocks.filter((r) => { for (let j = -6; j <= 4; j++) for (let i = -6; i <= 6; i++) if (seen[(Math.floor(r.y / G) + j) * W + Math.floor(r.x / G) + i]) return true; return false; });
      if (!touch.length) return; // not a rock that is in the way
      const r = touch.sort((p, q2) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q2.x - b.x, q2.y - b.y))[0]; this.drop(r);
    }
  }
  stand(x: number, y: number) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < this.w && y < this.h && !this.solid[y * this.w + x]; }
  feet(x: number, y: number, half = 4) { return this.stand(x, y) && this.stand(x - half, y) && this.stand(x + half, y) && this.stand(x - half, y - 2) && this.stand(x + half, y - 2); }
  wet(x: number, y: number) { x = Math.round(x); y = Math.round(y); return this.zone === 1 && x >= 0 && y >= 0 && x < this.w && y < this.h && !!this.pool[y * this.w + x]; }
  arrive(s: State, g: Game) { s.mine.deepest = Math.max(s.mine.deepest, this.level); if (this.level < 3) S.bump(s, 'mine', this.level); else if (s.mine.seals.includes(3)) S.bump(s, 'mine', 3); g.touch(); }
  step(dt: number) { for (const r of this.rocks) if (r.hit > 0) r.hit -= dt; if (this.shake > 0) this.shake -= dt; }
  plan(id: string, x: number, y: number, g: Game, fx: { burst: (x: number, y: number, n: number, c: string[], up?: number, sp?: number) => void; fly: (id: string, x: number, y: number, d?: number) => void }): Plan | null {
    if (id !== 'pick') { if (id === 'hoe' || id === 'axe' || id === 'scythe') return { kind: id as 'hoe', ok: false, run: () => { toolSound(id === 'scythe' ? 'swish' : 'clink'); return { ok: false, why: ['You need a pickaxe for rock', '石头要用镐子敲'] }; } }; const f = S.held(g.s), e = f && f.id; return e && ['bread', 'soup', 'salad'].includes(e) || (e && S.held(g.s) && /^(egg|duckegg|milk|carrot|potato|tomato|corn|strawberry|blueberry|grape|cabbage|apple|orange|peach|pear|cherry)$/.test(e)) ? { kind: 'eat', ok: true, run: () => { const d = S.eat(g.s, g.s.sel); if (d.ok) cue('loot'); return d; } } : null; }
    let r: Rock | null = null, bd = 17; for (const q of this.rocks) { const d = Math.hypot(q.x - x, q.y - 4 - y); if (d < bd) { bd = d; r = q; } }
    const rock = r;
    return { kind: 'pick', ok: !!rock, run: (): Did | void => {
      const s = g.s; toolSound('clink'); if (!rock || !this.rocks.includes(rock)) return;
      rock.hp--; rock.hit = 0.16; fx.burst(rock.x, rock.y - 6, 6, ['#dcdcd8', '#86868e', '#5c5c68'], 0.9);
      if (rock.hp > 0) return;
      const v = VEIN[rock.k], id2 = rock.k, n = id2 === 'stone' ? 2 : id2 === 'coal' || id2 === 'copper' || id2 === 'iron' ? 1 + Math.floor(Math.random() * 2) : 1;
      if (!S.room(s.bag, id2, n)) { rock.hp = 1; return { ok: false, why: ['The bag is full', '背包满了'] }; }
      S.give(s.bag, id2, n); s.stats.mined++; this.drop(rock); fx.burst(rock.x, rock.y - 4, 14, v ? ['#' + v[3].toString(16).padStart(6, '0'), '#' + v[2].toString(16).padStart(6, '0'), '#86868e'] : ['#b0b0b2', '#86868e', '#5c5c68'], 1.2); for (let i = 0; i < n; i++) fx.fly(id2, rock.x - 4 + i * 8, rock.y, 0.2 + i * 0.1); cue('rock');
      return { ok: true, got: [{ id: id2, n }] };
    } };
  }
  things(clock: number): Drawn[] {
    const out: Drawn[] = [];
    for (const d of this.deco) out.push({ y: d.y, draw: (g) => g.drawImage(d.frames ? d.frames[Math.floor(clock * 6 + d.x) % d.frames.length] : d.c, d.x - d.ox, d.y - d.oy) });
    for (const r of this.rocks) out.push({ y: r.y, draw: (g) => { g.fillStyle = 'rgba(10,6,8,.34)'; g.fillRect(r.x - 9, r.y - 1, 20, 3); g.drawImage(rockArt(r.k, r.v, this.zone, r.hp < HP[r.k]), r.x - 13 + (r.hit > 0 ? Math.round(Math.sin(clock * 60)) : 0), r.y - 21); if (r.k !== 'stone' && r.k !== 'coal' && (Math.floor(clock * 5 + r.x) % 17) === 0) { g.fillStyle = '#fff'; g.fillRect(r.x - 3, r.y - 12, 1, 3); g.fillRect(r.x - 4, r.y - 11, 3, 1); } } });
    if (this.door) { const d = this.door; out.push({ y: d.y, draw: (g) => g.drawImage(seal(d.open), d.x - 23, d.y - 50) }); }
    if (this.box) { const d = this.box; out.push({ y: d.y, draw: (g) => g.drawImage(chest(d.open), d.x - 14, d.y - 24) }); }
    if (this.stone) { const d = this.stone; out.push({ y: d.y, draw: (g) => { g.drawImage(rune(d.done), d.x - 13, d.y - 36); if (!d.done) { g.globalAlpha = 0.16 + 0.1 * Math.sin(clock * 2.4); g.fillStyle = '#8cf0e8'; g.fillRect(d.x - 10, d.y - 34, 20, 34); g.globalAlpha = 1; } } }); }
    return out;
  }
}
const kept = new Map<number, MineLevel>();
export function mineOf(level: number, s: State) { const k = kept.get(level); if (k && k.day === s.day) return k; const m = new MineLevel(level, s.day, s); kept.set(level, m); return m; }
