// Rooms (round 9). One standard for every interior: a dark surround, a thick
// timber frame, a back wall 46 px high (nearly two heroes) with its paper
// and wainscot, floors in the building's own material, a doorway in the
// front wall with a mat, soft shade under the walls, and daylight falling
// through the windows. A room may be several joined rectangles.
import { Px, STRAW, rnd, toCanvas, type Ramp } from './pixel.ts';
import { CREAM, EARTH, STONE, WOOD, ramp } from './pixel.ts';
import './furn2.ts';
import './furn3.ts';
import { DARKW, furn, GREENW, PALE, REDW } from './furn.ts';
import { caveFloor, crag, hash2, soft } from './rock.ts';
export const WALL = 46, RIM = 7;
export type Rect = { x: number; y: number; w: number; h: number; floor?: FloorKind; paper?: PaperKind; /** px taken off each corner (tl, tr, br, bl) */ cut?: number | [number, number, number, number]; /** an oval or a drum instead of a box */ round?: boolean };
/** A patch of another floor inside a room: a hearth, a kitchen, a raised stage. */
export type Zone = { x: number; y: number; w: number; h: number; floor: FloorKind; edge?: 'trim' | 'step'; round?: boolean };
/** A cave: hollows joined by passages, with water standing in it. */
export type CaveDef = { look: 0 | 1 | 2; seed: number; hubs: [number, number, number, number][]; ways: [number, number, number][]; pools?: [number, number, number, number][]; /** daylight falling through a crack */ beams?: [number, number, number][] };
export type FloorKind = 'plank' | 'darkplank' | 'pale' | 'check' | 'flag' | 'earth' | 'tile' | 'parquet' | 'carpet' | 'rock' | 'pool' | 'lawn' | 'marble' | 'deck' | 'slate';
export type PaperKind = 'rose' | 'sage' | 'blue' | 'cream' | 'barn' | 'stone' | 'plum' | 'glass' | 'brick' | 'hall' | 'cave';
/** kind, x, y (foot), variant, and an optional lift for things on a wall */
export type Put = [string, number, number, number?];
export type Spot = { x: number; y: number; r?: number; id: string; label: [string, string]; who?: string; face?: 'side' | 'down' | 'up' };
export type Glow = [x: number, y: number, r: number, kind: 'lamp' | 'door' | 'window' | 'me' | 'sky' | 'glow'];
export type RoomDef = {
  id: string; name: [string, string]; rects: Rect[]; zones?: Zone[]; cave?: CaveDef; door: { x: number; y: number }; put: Put[]; spots?: Spot[];
  /** the frame's timber */ frame?: Ramp; lamps?: Glow[]; /** how dark it is without lamps, 0 .. 1 */ dim?: number;
  beds?: { x: number; y: number; w: number; h: number }; people?: { who: string; x: number; y: number; face?: 'side' | 'down' | 'up'; dir?: 1 | -1 }[];
  beasts?: { sheet: string; x: number; y: number; w: number; h: number; n?: number; acts: string[] }[]; music?: string;
};
const noise = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Irregular slabs: how far from a seam, and which slab. */
const shelf = (x: number, y: number, s: number): [number, number] => { const cx = Math.floor(x / s), cy = Math.floor(y / s); let a = 1e9, b = 1e9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = cx + i, Y = cy + j, d = Math.hypot((X + noise(X, Y)) * s - x, (Y + noise(Y + 71, X)) * s - y); if (d < a) { b = a; a = d; id = X * 131 + Y; } else if (d < b) b = d; } return [b - a, id]; };
const dim = (c: number, k: number) => ((Math.round((c >> 16) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k));
const FLOOR: Record<FloorKind, (x: number, y: number) => number> = {
  plank: (x, y) => boards(x, y, ramp(0x5c3418, 0x8c5428, 0xa8683a, 0xbc7c48, 0xd0945c), 8),
  darkplank: (x, y) => boards(x, y, ramp(0x2c180e, 0x4c2e1a, 0x623e24, 0x744c2e, 0x8a5e3a), 9),
  pale: (x, y) => boards(x, y, ramp(0x7c5a2c, 0xb08c50, 0xc8a464, 0xd8b678, 0xe8cc94), 7),
  check: (x, y) => { const a = x % 12, b = y % 9, o = ((Math.floor(x / 12) + Math.floor(y / 9)) & 1) === 0, n = noise(x, y); return a === 0 || b === 0 ? (o ? 0xa89c88 : 0x3c5668) : o ? (a === 1 || b === 1 ? 0xfaf2e0 : n > 0.94 ? 0xd4c8b0 : 0xe8dcc4) : a === 1 || b === 1 ? 0x7c9cac : n > 0.94 ? 0x4c6c80 : 0x5c7e90; },
  tile: (x, y) => { const a = x % 14, b = y % 10, o = noise(Math.floor(x / 14), Math.floor(y / 10)); return a === 0 || b === 0 ? 0x8c5038 : a === 1 || b === 1 ? 0xe09c74 : o < 0.3 ? 0xb8684a : o < 0.7 ? 0xc87856 : 0xd08662; },
  flag: (x, y) => { const r = Math.floor(y / 13), a = (x + (r % 2) * 11 + Math.floor(noise(r, 3) * 6)) % 22, b = y % 13, o = noise(Math.floor((x + (r % 2) * 11 + Math.floor(noise(r, 3) * 6)) / 22), r), n = noise(x, y); return a === 0 || b === 0 ? 0x4c4c56 : a === 1 || b === 1 ? 0xa8a8a4 : n > 0.95 ? 0x686870 : o < 0.35 ? 0x7a7a80 : o < 0.75 ? 0x86868a : 0x929292; },
  earth: (x, y) => { const n = noise(x >> 1, y >> 1), m = noise(x >> 4, y >> 3); return n > 0.93 ? 0x9c7448 : n < 0.08 ? 0x54361e : m > 0.6 ? 0x7c5632 : 0x74502e; },
  parquet: (x, y) => { const cx = Math.floor(x / 12), cy = Math.floor(y / 12), v = (cx + cy) & 1, a = x % 12, b = y % 12, k = v ? a % 4 : b % 4; return a === 0 || b === 0 ? 0x6c4424 : k === 0 ? 0x8c5c30 : k === 1 ? 0xc89454 : noise(x, y) > 0.92 ? 0x9c6c3c : 0xb07c44; },
  // worn cave floor: big flat shelves with dark seams, grit in the hollows
  rock: (x, y) => { const [d, id] = shelf(x, y * 1.5, 21), n = noise(x, y), b = noise(id, 5); return d < 1.1 ? 0x2e2c34 : d < 2.2 ? 0x4a4850 : n > 0.95 ? 0x7c7a80 : n < 0.05 ? 0x48464e : b < 0.35 ? 0x5c5a62 : b < 0.75 ? 0x666470 : 0x706e76; },
  marble: (x, y) => { const a = x % 20, b = y % 15, o = ((Math.floor(x / 20) + Math.floor(y / 15)) & 1) === 0, v = Math.abs(soft(x / 13, y / 8, 4) - 0.5) < 0.02; return a === 0 || b === 0 ? 0xa49c90 : o ? (v ? 0xccc4b8 : a === 1 || b === 1 ? 0xfaf6ea : 0xe8e2d4) : v ? 0xa8b0ac : a === 1 || b === 1 ? 0xd4dcd4 : 0xbcc6c0; },
  slate: (x, y) => { const a = (x + (Math.floor(y / 12) % 2) * 12) % 24, b = y % 12, o = noise(Math.floor((x + (Math.floor(y / 12) % 2) * 12) / 24), Math.floor(y / 12)); return a === 0 || b === 0 ? 0x2c3844 : a === 1 || b === 1 ? 0x788a98 : noise(x, y) > 0.95 ? 0x4a5a68 : o < 0.35 ? 0x566674 : o < 0.75 ? 0x60707e : 0x6a7a88; },
  deck: (x, y) => boards(x, y, ramp(0x50443a, 0x84745e, 0x9c8a70, 0xb09e82, 0xc8b698), 7),
  lawn: (x, y) => { const m = soft(x / 18, y / 12, 6), n = noise(x, y >> 1); return n > 0.93 ? 0x9cc464 : n < 0.08 ? 0x4c7c38 : m > 0.6 ? 0x74a84c : 0x689c46; },
  pool: (x, y) => { const m = soft(x / 13, y / 5, 7); return noise(x >> 2, y) > 0.96 ? 0xa4dcec : m > 0.62 ? 0x2c6c94 : m < 0.34 ? 0x4c98bc : 0x3c82a8; },
  carpet: (x, y) => { const a = (x + y) % 16, b = (x - y + 1600) % 16; return a === 0 || b === 0 ? 0x7c98b4 : noise(x, y) > 0.8 ? 0x3e5878 : 0x46648a; },
};
function boards(x: number, y: number, r: Ramp, h: number) {
  const j = Math.floor(y / h), b = y % h, off = Math.floor(noise(j, 7) * 40), i = Math.floor((x + off) / 44), e = (x + off) % 44, tone = noise(i, j), n = noise(x >> 2, y + j * 31);
  return b === h - 1 || e === 0 ? r[0] : b === 0 ? r[3] : (e === 2 || e === 42) && b === 3 ? r[0] : n > 0.86 ? r[1] : n < 0.1 ? r[4] : tone > 0.6 ? r[3] : r[2];
}
/** A wall pixel: k counts down from the top, 0 .. WALL-1. */
const PAPER: Record<PaperKind, { face: (x: number, k: number) => number; dado: Ramp | null }> = {
  rose: { dado: WOOD, face: (x, k) => { const a = x % 10, b = (k + (Math.floor(x / 10) % 2) * 5) % 10; return a === 0 ? 0xd8b088 : (Math.abs(a - 5) + Math.abs(b - 5) < 2 ? 0xc85c54 : Math.abs(a - 5) + Math.abs(b - 5) === 2 ? 0xe8a088 : 0xf2dcb8); } },
  sage: { dado: PALE, face: (x, k) => { const a = x % 12; return a < 6 ? (a === 0 ? 0x7c9c70 : 0x9cb888) : noise(x, k) > 0.96 ? 0xc0d4a4 : 0xaec898; } },
  blue: { dado: WOOD, face: (x, k) => { const a = x % 14, b = (k + (Math.floor(x / 14) % 2) * 6) % 12; return Math.abs(a - 7) + Math.abs(b - 6) < 2 ? 0xd8dcc0 : a === 0 ? 0x5c8494 : 0x749cac; } },
  cream: { dado: PALE, face: (x, k) => (k % 11 === 0 ? 0xd8c8a0 : x % 16 === 0 ? 0xe0d0a8 : 0xf0e4c4) },
  barn: { dado: null, face: (x, k) => { const a = x % 9, n = noise(x, k >> 2); return a === 0 ? 0x3a2012 : a === 1 ? 0x9c6434 : k % 46 > 20 && k % 46 < 25 ? (k % 46 === 21 ? 0xa87040 : 0x64381c) : n > 0.84 ? 0x64381c : 0x7c4a28; } },
  stone: { dado: null, face: (x, k) => { const r = Math.floor(k / 9), o = (x + (r % 2) * 9) % 18, b = k % 9, t = noise(Math.floor((x + (r % 2) * 9) / 18), r + 9); return o === 0 || b === 8 ? 0x3e3e48 : b === 0 || o === 1 ? 0xa0a0a0 : t < 0.3 ? 0x6c6c74 : t < 0.7 ? 0x7c7c82 : 0x88888a; } },
  brick: { dado: null, face: (x, k) => { const r = Math.floor(k / 6), o = (x + (r % 2) * 6) % 12, b = k % 6, t = noise(Math.floor((x + (r % 2) * 6) / 12), r + 5); return o === 0 || b === 5 ? 0x5c3428 : b === 0 ? 0xd08c6c : t < 0.35 ? 0x9c4c38 : t < 0.8 ? 0xac5a42 : 0xbc6a50; } },
  cave: { dado: null, face: (x, k) => { const [d, id] = shelf(x, k * 1.15 + 900, 17), n = noise(x, k), b = noise(id, 9), lit = shelf(x + 1.6, k * 1.15 + 902, 17)[1] !== id; return d < 1.2 ? 0x24222c : lit ? 0x82808a : n > 0.93 ? 0x74727c : k > 38 ? (n < 0.3 ? 0x34323c : 0x44424c) : b < 0.3 ? 0x4c4a54 : b < 0.7 ? 0x585660 : 0x64626c; } },
  plum: { dado: DARKW, face: (x, k) => { const a = x % 16, b = k % 14; return a === 8 && b > 3 && b < 10 ? 0xd8b870 : a === 0 ? 0x5c3c68 : 0x74527e; } },
  hall: { dado: ramp(0x2c1a14, 0x5c3824, 0x805434, 0xa4744a, 0xd0a06c), face: (x, k) => { const a = x % 28; return a === 0 || a === 27 ? 0x1c4448 : a === 1 ? 0x58989c : k === 6 ? 0xdcb860 : noise(x >> 1, k >> 1) > 0.93 ? 0x3c7c80 : 0x347074; } },
  glass: { dado: ramp(0x3c3c44, 0x64646c, 0x8c8c90, 0xb0b0ac, 0xd4d4cc), face: (x, k) => { const a = x % 22; return a < 2 ? (a === 0 ? 0xf0f4ec : 0x9cb0a4) : k < 3 || (k > 19 && k < 22) ? (k === 0 || k === 20 ? 0xf0f4ec : 0x9cb0a4) : (x + k) % 22 < 4 ? 0xd4f0f0 : k > 22 ? 0x8cc0a0 : 0xa4d8dc; } },
};

/** Caves: the dark rock overhead, the wall, the floor, and the water. */
const CAVES: { top: Ramp; face: Ramp; floor: Ramp; water: Ramp }[] = [
  { top: ramp(0x0e0b0e, 0x1a1518, 0x262024, 0x3a3134, 0x585052), face: ramp(0x231c20, 0x3a3034, 0x544a4a, 0x726660, 0x9c9084), floor: ramp(0x3a302c, 0x514540, 0x655850, 0x7a6b60, 0x968676), water: ramp(0x14303e, 0x1e4a5a, 0x2c6676, 0x4a8e98, 0xb4e0dc) },
  { top: ramp(0x120d0a, 0x1e1611, 0x2c2119, 0x443425, 0x685038), face: ramp(0x2a1d14, 0x46331f, 0x644a30, 0x886844, 0xb49468), floor: ramp(0x44321f, 0x5c452c, 0x74593a, 0x8a6c48, 0xa88a60), water: ramp(0x183438, 0x245054, 0x346c6c, 0x58948c, 0xbce0cc) },
  { top: ramp(0x0a1016, 0x121c24, 0x1c2a34, 0x2c4048, 0x4a646a), face: ramp(0x1a2a32, 0x2e444c, 0x456068, 0x638288, 0x94b2b0), floor: ramp(0x5c5442, 0x7a7058, 0x968a6c, 0xb0a482, 0xcec4a2), water: ramp(0x10404e, 0x186070, 0x268494, 0x4cb0b4, 0xc8f4e8) },
];
/** Painted timber has no place round a whole room: only plain woods, stone and white iron. */
const frameOf = (r?: Ramp) => { if (!r) return WOOD; const m = r[2], a = m >> 16, b = m & 255, g = (m >> 8) & 255; return b > a + 14 || g > a + 14 || a > Math.max(b, g) + 84 ? WOOD : r; };

/** What gives light: height above its foot, reach, colour, only after dark, and whether it shows a bright heart. */
const LIT: Record<string, [number, number, Glow[3], boolean, boolean]> = { fireplace: [10, 104, 'door', false, false], forge: [26, 96, 'door', false, false], oven: [16, 74, 'door', false, false], stove: [12, 46, 'door', false, false], candles: [20, 62, 'lamp', true, true], sconce: [28, 60, 'lamp', true, true], pendant: [24, 78, 'lamp', true, true], nightstand: [22, 52, 'lamp', true, true], lantern: [8, 72, 'lamp', false, true], glowcap: [8, 40, 'glow', false, false], crystal: [16, 44, 'me', false, false], aquarium: [22, 70, 'sky', false, false], seatank: [24, 96, 'sky', false, false], drum: [30, 58, 'sky', false, false], lens: [40, 90, 'lamp', true, false], walllamp: [28, 84, 'lamp', true, true], desk: [24, 46, 'lamp', true, false], bigdesk: [26, 52, 'lamp', true, false], floorlamp: [32, 66, 'lamp', true, true], desklamp: [22, 48, 'lamp', true, true], studydesk: [30, 104, 'lamp', true, false], console: [16, 40, 'sky', false, false], campfire: [6, 90, 'door', false, false] };
export class Room {
  c: HTMLCanvasElement;
  w: number; h: number;
  /** where the def's (0, 0) lies in the picture */
  ox: number; oy: number;
  private solid: Uint8Array;
  spots: Spot[];
  windows: { x: number; y: number }[] = [];
  items: { kind: string; v: number; x: number; y: number; f: ReturnType<typeof furn> }[] = [];
  /** the animals in it, stepped and drawn like the outdoor herd */
  herd: unknown[] = [];
  /** floor or wall face, as against the dark outside: light does not leave it */
  inside: (x: number, y: number) => boolean = () => true;
  dark = 0; wet?: (x: number, y: number) => boolean;
  get id() { return this.def.id; }
  get name() { return this.def.name; }
  spawn: { x: number; y: number };
  /** every fire, lamp and candle in it, where it really stands: x, y, reach, kind, and whether it only burns after dark */
  fires: { x: number; y: number; r: number; k: Glow[3]; night: boolean; hot: boolean }[] = [];
  exit: { x: number; y: number };
  /** what is drawn of it, frame and all: the camera fits this */
  span: { x0: number; x1: number; y0: number; y1: number };
  constructor(public def: RoomDef) {
    const R = def.rects, x0 = Math.min(...R.map((r) => r.x)), y0 = Math.min(...R.map((r) => r.y)), x1 = Math.max(...R.map((r) => r.x + r.w)), y1 = Math.max(...R.map((r) => r.y + r.h));
    this.ox = 40 - x0; this.oy = WALL + 40 - y0; this.w = x1 - x0 + 80; this.h = y1 - y0 + WALL + 76;
    const W = this.w, H = this.h, F = new Int8Array(W * H).fill(-1), K = new Int16Array(W * H).fill(-1), P = new Int8Array(W * H), px = new Px(W, H), wood = frameOf(def.frame), cave = def.cave, look = cave ? CAVES[cave.look] : CAVES[0], wet = cave?.pools ? new Uint8Array(W * H) : null;
    // floors, with the corners cut like a timber hall's
    const hit = (x: number, y: number, me: Rect) => R.some((q) => q !== me && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
    if (cave) {
      const dist = (x: number, y: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        let f = -9;
        for (const [a, b, rx, ry] of cave.hubs) f = Math.max(f, 1 - Math.hypot((x - a) / rx, (y - b) / ry));
        for (const [a, b, w] of cave.ways) f = Math.max(f, (w - dist(x, y, cave.hubs[a], cave.hubs[b])) / 42);
        f += (soft(x / 26, y / 22, cave.seed) - 0.5) * 0.42 + (soft(x / 9, y / 8, cave.seed + 9) - 0.5) * 0.14;
        if (f > 0) { const i = (y + this.oy) * W + x + this.ox; F[i] = 0; if (wet && cave.pools!.some(([a, b, rx, ry]) => Math.hypot((x - a) / rx, (y - b) / ry) + (soft(x / 13, y / 9, cave.seed + 4) - 0.5) * 0.5 < 1)) wet[i] = 1; }
      }
    } else R.forEach((r, n) => {
      const c = typeof r.cut === 'number' ? [r.cut, r.cut, r.cut, r.cut] : r.cut ?? (Math.min(r.w, r.h) < 50 ? [0, 0, 0, 0] : [8, 8, 6, 6]);
      // a corner that another room touches stays square
      const at: [number, number, number, number][] = [[r.x, r.y, -1, -1], [r.x + r.w - 1, r.y, 1, -1], [r.x + r.w - 1, r.y + r.h - 1, 1, 1], [r.x, r.y + r.h - 1, -1, 1]];
      const cut = c.map((v, k) => { const [x, y, sx, sy] = at[k]; return v && !hit(x + sx * 2, y - sy * 2, r) && !hit(x - sx * 2, y + sy * 2, r) && !hit(x, y, r) ? v : 0; });
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        const a = x - r.x, b = y - r.y, u = r.w - 1 - a, v = r.h - 1 - b;
        if (r.round ? Math.hypot((a - r.w / 2 + 0.5) / (r.w / 2), (b - r.h / 2 + 0.5) / (r.h / 2)) > 1 : a + b < cut[0] || u + b < cut[1] || u + v < cut[2] || a + v < cut[3]) continue;
        F[(y + this.oy) * W + x + this.ox] = n;
      }
    });
    const zoneAt = (x: number, y: number) => { for (let i = (def.zones?.length ?? 0) - 1; i >= 0; i--) { const z = def.zones![i]; if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h && (!z.round || Math.hypot((x - z.x - z.w / 2 + 0.5) / (z.w / 2), (y - z.y - z.h / 2 + 0.5) / (z.h / 2)) <= 1)) return z; } return null; };
    const door = { x: def.door.x + this.ox, y: def.door.y + this.oy };
    if (!cave) for (let y = door.y; y < door.y + 14; y++) for (let x = door.x - 13; x < door.x + 13; x++) F[y * W + x] = 0;
    // the back walls stand over every upper edge
    for (let x = 0; x < W; x++) for (let y = 1; y < H; y++) if (F[y * W + x] >= 0 && F[(y - 1) * W + x] < 0 && y < door.y - 2) for (let k = cave ? WALL - 30 - Math.floor(soft(x / 17, 3, cave.seed + 40) * 16) : 0; k < WALL; k++) { const q = (y - WALL + k) * W + x; if (y - WALL + k >= 0 && F[q] < 0) { K[q] = k; P[q] = F[y * W + x]; } }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x, wx = x - this.ox + 4000, wy = y - this.oy + 4000;
        if (cave) {
          if (F[i] >= 0) {
            let k = 0; for (let d = 1; d <= 10; d++) if (F[i - d * W] < 0) { k = d < 5 ? 2 : 1; break; }
            if (F[i - 1] < 0 || F[i - 3] < 0) k = Math.max(k, 1);
            if (wet?.[i]) { const e = !wet[i - W] || !wet[i - W * 3], f = !wet[i + W] || !wet[i - 1] || !wet[i + 1]; px.buf[i] = e ? look.floor[0] : f ? look.water[4] : hash2(x >> 2, y, cave.seed) > 0.96 ? look.water[3] : soft(x / 14, y / 6, 3) > 0.6 ? look.water[1] : look.water[2]; continue; }
            const damp = wet && (wet[i + 3] || wet[i - 3] || wet[i + W * 3] || wet[i - W * 3]) ? 1 : 0;
            px.buf[i] = look.floor[Math.max(0, caveFloor(x, y, cave.seed) - k - damp)];
          } else if (K[i] >= 0) { let up = 1; while (up < WALL && F[i + up * W] < 0) up++; px.buf[i] = look.face[crag(x, y, K[i - W] < 0 ? 0 : K[i - 2 * W] < 0 ? 1 : 2, up, cave.seed)]; }
          continue;
        }
        if (F[i] >= 0) {
          const r = R[F[i]];
          const X = x - this.ox, Y = y - this.oy, z = zoneAt(X, Y);
          let c = FLOOR[z?.floor ?? r.floor ?? 'plank'](wx, wy);
          if (z?.floor === 'pool') { const hi = zoneAt(X, Y - 3) !== z, lo = zoneAt(X, Y + 3) !== z || zoneAt(X - 3, Y) !== z || zoneAt(X + 3, Y) !== z, out = zoneAt(X, Y - 1) !== z || zoneAt(X, Y + 1) !== z || zoneAt(X - 1, Y) !== z || zoneAt(X + 1, Y) !== z; if (out) c = 0x4c4c56; else if (hi) c = 0x24506c; else if (lo) c = 0xb0a89c; } if (z?.edge) { const lo = zoneAt(X, Y + 1) !== z, hi = zoneAt(X, Y - 1) !== z, sd = zoneAt(X - 1, Y) !== z || zoneAt(X + 1, Y) !== z; if (z.edge === 'step') { const low = !lo && (zoneAt(X, Y + 2) !== z ? 1 : zoneAt(X, Y + 5) !== z ? 2 : 0); c = lo ? 0x241410 : low === 1 ? WOOD[1] : low === 2 ? WOOD[4] : sd ? WOOD[3] : c; } else if (lo || hi || sd) c = WOOD[1]; }
          // shade falls from the back wall and the left side
          let k = 1;
          for (let d = 1; d <= 7; d++) if (y - d >= 0 && F[(y - d) * W + x] < 0) { k = d < 3 ? 0.66 : d < 5 ? 0.78 : 0.9; break; }
          for (let d = 1; d <= 4; d++) if (F[i - d] < 0) { k = Math.min(k, d < 3 ? 0.8 : 0.9); break; }
          if (F[i + 1] < 0 || F[i + 2] < 0) k = Math.min(k, 0.9);
          if (k < 1) c = dim(c, k);
          px.buf[i] = c;
        } else if (K[i] >= 0) {
          const pp = PAPER[R[P[i]].paper ?? 'rose'], k = K[i], dd = pp.dado;
          let c: number;
          if (dd && k > WALL - 16) { const j = k - (WALL - 16), a = wx % 12; c = j === 1 ? dd[0] : j === 2 ? dd[4] : j === 3 ? dd[2] : j === 4 ? dd[0] : j === 15 ? dd[0] : a === 0 ? dd[0] : a === 1 || j === 5 ? dd[4] : a === 11 ? dd[1] : dd[2]; }
          else c = pp.face(wx, k);
          if (k < 5) c = dim(c, k < 2 ? 0.6 : 0.8);
          if (F[i - 1] < 0 && K[i - 1] < 0 || F[i - 2] < 0 && K[i - 2] < 0) c = dim(c, 0.82);
          px.buf[i] = c;
        }
      }
    this.inside = (x, y) => { const i = Math.round(y) * W + Math.round(x); return F[i] >= 0 || K[i] >= 0; };
    // the timber frame round everything
    const inn = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (F[y * W + x] >= 0 || K[y * W + x] >= 0);
    const D = new Uint8Array(W * H).fill(99);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inn(x, y)) D[y * W + x] = 0;
    for (let d = 1; d <= RIM + 1; d++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (D[i] === 99 && (D[i - 1] === d - 1 || D[i + 1] === d - 1 || D[i - W] === d - 1 || D[i + W] === d - 1 || (d % 2 === 0 && (D[i - W - 1] === d - 1 || D[i - W + 1] === d - 1 || D[i + W - 1] === d - 1 || D[i + W + 1] === d - 1)))) D[i] = d; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, d = D[i]; if (cave) { if (d === 0) continue; const lip = K[Math.min(W * H - 1, i + W * Math.min(d, 4))] >= 0 && F[Math.min(W * H - 1, i + W * Math.min(d, 4))] < 0; px.buf[i] = d === 99 ? (soft(x / 24, y / 18, 5) > 0.62 && x > 2 && y > 2 && x < W - 2 && y < H - 2 ? look.top[0] : 0x0c0807) : lip && d <= 2 ? look.top[4] : lip && d <= 4 ? look.top[3] : d <= 2 ? look.top[2] : hash2(x >> 2, y >> 2, 3) > 0.86 ? look.top[2] : look.top[1]; continue; } if (d === 0 || d === 99) continue; const vert = inn(x + d, y) || inn(x - d, y), g = noise(vert ? x : x >> 3, vert ? y >> 3 : y); px.buf[i] = d === 1 ? wood[0] : d === RIM + 1 ? 0x120a08 : d === 2 ? wood[4] : d === RIM ? wood[1] : g > 0.8 ? wood[1] : g > 0.35 ? wood[2] : wood[3]; }
    // solids: walls, then the furniture's feet
    this.solid = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (F[i] < 0 || wet?.[i] || (def.zones && F[i] >= 0 && zoneAt((i % W) - this.ox, Math.floor(i / W) - this.oy)?.floor === 'pool')) this.solid[i] = 1;
    if (wet) this.wet = (x, y) => !!wet[Math.round(y) * W + Math.round(x)];
    const put = (q: Put) => { const [kind, x, y, v = 0] = q, f = furn(kind, v); this.items.push({ kind, v, x: x + this.ox, y: y + this.oy, f }); if (f.foot) for (let b = f.foot[1]; b <= f.foot[3]; b++) for (let a = f.foot[0]; a <= f.foot[2]; a++) { const X = x + this.ox + a, Y = y + this.oy + b; if (X >= 0 && Y >= 0 && X < W && Y < H) this.solid[Y * W + X] = 1; } const lit = LIT[kind]; if (lit) this.fires.push({ x: x + this.ox, y: y + this.oy - lit[0], r: lit[1], k: lit[2], night: lit[3], hot: lit[4] }); if (kind === 'window') this.windows.push({ x: x + this.ox, y: y + this.oy }); };
    def.put.forEach(put);
    this.c = toCanvas(px.img());
    // things on the walls and on the floor are part of the picture
    const g = this.c.getContext('2d')!;
    if (def.beds) {
      // the growing bed: a low timber kerb round dark, raked earth
      const b = def.beds, X = b.x + this.ox, Y = b.y + this.oy, w = b.w * 16, h = b.h * 16, f = (c: string, x: number, y: number, a: number, d: number) => { g.fillStyle = c; g.fillRect(X + x, Y + y, a, d); };
      f('#2a160c', -6, -6, w + 12, h + 12); f('#a87444', -5, -5, w + 10, 4); f('#dcae68', -5, -5, w + 10, 1); f('#8c5528', -5, -1, 4, h + 2); f('#b47a3c', -5, -1, 1, h + 2); f('#8c5528', w + 1, -1, 4, h + 2); f('#b47a3c', w + 1, -1, 1, h + 2); f('#a87444', -5, h + 1, w + 10, 4); f('#dcae68', -5, h + 1, w + 10, 1); f('#5c3820', -5, h + 4, w + 10, 1);
      f('#5a3a26', 0, 0, w, h); f('#3e2619', 0, 0, w, 2); f('#3e2619', 0, 0, 1, h);
      let n = 9176; const r = () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) >> 8) / 8388608;
      for (let i = 0; i < w * h / 26; i++) { const x = r() * (w - 4), y = 2 + r() * (h - 4), k = r(); f(k < 0.4 ? '#6c4830' : k < 0.75 ? '#4a2e1e' : '#7c5638', x | 0, y | 0, k < 0.2 ? 3 : 2, 1); }
      for (let i = 1; i < b.w; i++) for (let y = 4; y < h; y += 16) f('#4e3222', i * 16, y + 4, 1, 3);
    }
    for (const it of this.items) if (it.f.flat || (it.f.wall && !it.f.frames)) {
      // what hangs from a cave roof follows the roof, column by column
      if (cave && it.f.wall && it.kind !== 'hands' && it.kind !== 'shelf') { for (let a = 0; a < it.f.c.width; a++) { const X = it.x - it.f.ox + a; let y = Math.max(1, it.y - 70); while (y < H && K[y * W + X] < 0) y++; if (y < H && y < it.y + 30) g.drawImage(it.f.c, a, 0, 1, it.f.c.height, X, y, 1, it.f.c.height); } }
      else g.drawImage(it.f.c, it.x - it.f.ox, it.y - it.f.oy);
    }
    for (const it of this.items) if (!it.f.flat && !it.f.wall && it.f.foot) { const [a, b, c2, d] = it.f.foot, deep = Math.max(3, d - b), out = Math.min(9, 3 + Math.round((it.f.oy - 4) / 9)); // a tight dark line under it, then a soft one falling away from the light
      g.fillStyle = 'rgba(28,12,10,.34)'; g.fillRect(it.x + a - 1, it.y + b + 1, c2 - a + 3, d - b); g.fillRect(it.x + a, it.y + d + 1, c2 - a + 2, 1);
      g.fillStyle = 'rgba(28,12,10,.2)'; g.fillRect(it.x + a + 2, it.y + d + 2, c2 - a + 2, 1);
      for (let q = 0; q < deep; q++) { const w = Math.round(out * (0.45 + (0.55 * (q + 1)) / deep)); g.fillRect(it.x + c2 + 1, it.y + b + 2 + q, w, 1); } }
    this.items = this.items.filter((it) => !it.f.flat && !(it.f.wall && !it.f.frames)).sort((a, b) => a.y - b.y);
    // the doorway: a lighter sill where the day comes in
    if (!cave) { g.fillStyle = 'rgba(255,240,200,.28)'; g.fillRect(door.x - 13, door.y + 4, 26, 10); g.fillStyle = 'rgba(255,240,200,.16)'; g.beginPath(); g.moveTo(door.x - 13, door.y + 4); g.lineTo(door.x + 13, door.y + 4); g.lineTo(door.x + 19, door.y - 22); g.lineTo(door.x - 19, door.y - 22); g.fill(); }
    if (!cave && !def.put.some((p) => p[0] === 'mat')) { const m = furn('mat', 0); g.drawImage(m.c, door.x - m.ox, door.y - 6 - m.oy); }
    this.exit = { x: door.x, y: door.y + 8 }; this.spawn = { x: door.x, y: door.y - 12 }; this.span = { x0: 32, x1: W - 32, y0: 32, y1: Math.max(door.y + 22, H - 28) };
    let seed = 77;
    for (const b of def.beasts ?? []) for (let i = 0; i < (b.n ?? 1); i++) { seed = seed * 31 + 7919; const x = b.x + this.ox + (i ? ((i * 37) % b.w) - b.w / 2 : 0), y = b.y + this.oy + (i ? ((i * 23) % b.h) - b.h / 2 : 0); this.herd.push({ kind: b.sheet.split('_')[0], x, y, hx: b.x + this.ox, hy: b.y + this.oy, r: Math.max(b.w, b.h) / 2, dir: i % 2 ? 'left' : 'right', act: 'idle', t: i + 1, tx: x, ty: y, f: 0, seed: seed % 2147483647, lv: 0, sheet: b.sheet, dist: 0 }); }
    this.spots = (def.spots ?? []).map((s) => ({ ...s, x: s.x + this.ox, y: s.y + this.oy }));
  }
  stand(x: number, y: number) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < this.w && y < this.h && !this.solid[y * this.w + x]; }
  feet(x: number, y: number, half = 4) { return this.stand(x, y) && this.stand(x - half, y) && this.stand(x + half, y) && this.stand(x - half, y - 2) && this.stand(x + half, y - 2); }
  block(x0: number, y0: number, x1: number, y1: number, on = 1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.solid[y * this.w + x] = on; }
  /** Daylight: slanting shafts from each window over the floor. */
  /** After dark the panes are dark too: k from 0 (day) to 1 (night). */
  panes(g: CanvasRenderingContext2D, k: number) {
    if (k <= 0.03) return;
    for (const { x, y } of this.windows) {
      g.fillStyle = `rgba(22,32,74,${(k * 0.9).toFixed(3)})`; g.fillRect(x - 9, y - 37, 8, 8); g.fillRect(x + 1, y - 37, 8, 8); g.fillRect(x - 9, y - 27, 8, 8); g.fillRect(x + 1, y - 27, 8, 8);
      if (k > 0.6) { g.fillStyle = 'rgba(220,228,255,.8)'; g.fillRect(x - 6 + (x % 4), y - 34, 1, 1); g.fillRect(x + 4, y - 35 + (x % 3), 1, 1); g.fillRect(x + 7 - (x % 3), y - 31, 1, 1); }
    }
  }
  shafts(g: CanvasRenderingContext2D, a: number, warm: boolean) {
    if (a <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [bx, by, bw] of this.def.cave?.beams ?? []) {
      // a crack in the roof: a slanting shaft, and a pale patch where it lands
      const X = bx + this.ox, Y = by + this.oy;
      for (let y = Y - 78; y < Y; y++) { const k = (y - Y + 78) / 78; for (let q = 0; q < 3; q++) { const w = Math.round(bw * (0.5 + k * 0.5) * [1, 0.62, 0.26][q]), x = Math.round(X - 24 * (1 - k) - w / 2); if (!this.inside(x + w / 2, y)) continue; g.fillStyle = `rgba(214,232,232,${(a * 0.1 * (0.5 + k * 0.5)).toFixed(3)})`; g.fillRect(x, y, w, 1); } }
      for (let q = 0; q < 4; q++) { const w = bw * (1.3 - q * 0.26), h = w * 0.36; g.fillStyle = `rgba(222,236,220,${(a * 0.1).toFixed(3)})`; for (let y = -h; y < h; y++) { const l = Math.round(w * 0.5 * Math.sqrt(1 - (y / h) ** 2)); g.fillRect(Math.round(X) - l, Math.round(Y + y), l * 2, 1); } }
    }
    for (const w of this.windows) for (let j = 0; j < 58; j++) { const y = w.y - 14 + j; if (j > 14 && !this.stand(w.x + j * 0.35, y) && !this.stand(w.x + 8 + j * 0.35, y)) continue; g.fillStyle = `rgba(${warm ? '255,190,110' : '255,244,206'},${(a * 0.2 * (1 - j / 62)).toFixed(3)})`; const x = Math.round(w.x - 9 + j * 0.35), n = 8 + Math.floor(j / 16); g.fillRect(x, y, n, 1); g.fillRect(x + n + 2, y, n, 1); }
    g.restore();
  }
}
void STRAW; void CREAM; void EARTH; void STONE; void GREENW; void REDW; void rnd;
