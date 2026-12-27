// Plan-D test world data (6400x4800): the 4 px ground grid, roads, objects,
// and the walking rules. Exported from the planning data by
// scratchpad worldE/worlddata.py (no question data in here).
import groundUrl from './assets/ground.png';
import worldJson from './assets/world.json';
import { layOut, regrade } from './land12';

export const M = {
  deep: 0, sea: 1, shallow: 2, reef: 3, sand: 4, wetsand: 5, rockshore: 6, grass: 7, meadow: 8,
  forest: 9, jungle: 10, pine: 11, alpine: 12, rock: 13, scree: 14, river: 15, lake: 16, marsh: 17,
  town: 18, field: 19, face: 20, heath: 21, orchard: 22, farmyard: 23,
  face_granite: 24, face_basalt: 25, face_moss: 26, face_wall: 27,
} as const;

export const isFace = (m: number) => m === 20 || (m >= 24 && m <= 27);
export const F = { stairs: 8, bridge: 16, face: 32, cliff: 64, block: 128 };

export type Road = { kind: string; name: string; w?: number; pts: [number, number][]; box?: [number, number, number, number] };
export type Building = { id: string; name: string; x: number; y: number; w: number; d: number; kind: string; roof: string | null; face: string; refs: string; graybox: boolean };
export type Prop = { k: string; x: number; y: number; w?: number; h?: number };
export type Place = { id: string; tier: string; region: string; name: string; x: number; y: number };
export type Ferry = { a: [number, number]; b: [number, number]; name: string; quayB?: [number, number, 's' | 'e' | 'w', number, number] };
export type Fall = { name: string; x: number; y: number; tiers: number; drop: number };
export type Tree = [number, number, string, number];
export type WorldData = {
  size: [number, number];
  cell: number;
  roads: Road[];
  widths: Record<string, number>;
  buildings: Building[];
  props: Prop[];
  places: Place[];
  ferries: Ferry[];
  mine: { entrance: [number, number]; camp: [number, number]; levels: string[][] };
  falls: Fall[];
  regions: { name: string; x: number; y: number }[];
  start: [number, number];
  trees: Tree[];
};

export type Grid = {
  W: number;
  H: number;
  mat: Uint8Array;
  flag: Uint8Array;
  val: Uint8Array;
};

export const data = worldJson as unknown as WorldData;
layOut(data);
for (const r of data.roads) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of r.pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  r.box = [x0, y0, x1, y1];
}

export async function loadGrid(): Promise<Grid> {
  const img = new Image();
  img.src = groundUrl;
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = img.width;
  cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, img.width, img.height).data;
  const n = img.width * img.height;
  const mat = new Uint8Array(n), flag = new Uint8Array(n), val = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    mat[i] = d[i * 4];
    flag[i] = d[i * 4 + 1];
    val[i] = d[i * 4 + 2];
  }
  const out = { W: img.width, H: img.height, mat, flag, val };
  regrade(out);
  return out;
}

// ------------------------------------------------------------ obstacles
export type Box = { x0: number; y0: number; x1: number; y1: number };
const BUCKET = 64;
export class Solids {
  private map = new Map<number, Box[]>();
  add(b: Box) {
    for (let by = Math.floor(b.y0 / BUCKET); by <= Math.floor(b.y1 / BUCKET); by++)
      for (let bx = Math.floor(b.x0 / BUCKET); bx <= Math.floor(b.x1 / BUCKET); bx++) {
        const k = by * 1000 + bx;
        let l = this.map.get(k);
        if (!l) this.map.set(k, (l = []));
        l.push(b);
      }
  }
  remove(b: Box) {
    for (let by = Math.floor(b.y0 / BUCKET); by <= Math.floor(b.y1 / BUCKET); by++)
      for (let bx = Math.floor(b.x0 / BUCKET); bx <= Math.floor(b.x1 / BUCKET); bx++) {
        const l = this.map.get(by * 1000 + bx), i = l ? l.indexOf(b) : -1;
        if (i >= 0) l!.splice(i, 1);
      }
  }
  /** Does anything solid lie inside this rectangle (edges included)? */
  within(x0: number, y0: number, x1: number, y1: number) {
    for (let by = Math.floor(y0 / BUCKET); by <= Math.floor(y1 / BUCKET); by++) for (let bx = Math.floor(x0 / BUCKET); bx <= Math.floor(x1 / BUCKET); bx++) {
      const l = this.map.get(by * 1000 + bx);
      if (l) for (const b of l) if (x1 >= b.x0 && x0 < b.x1 && y1 >= b.y0 && y0 < b.y1) return true;
    }
    return false;
  }
  hit(x: number, y: number) {
    const l = this.map.get(Math.floor(y / BUCKET) * 1000 + Math.floor(x / BUCKET));
    if (!l) return false;
    for (const b of l) if (x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1) return true;
    return false;
  }
}

/** Walking rules on the grid: water, faces, cliffs, stairs, bridges. */
export class Walk {
  constructor(public grid: Grid, public solids: Solids) {}
  idx(x: number, y: number) {
    const gx = x >> 2, gy = y >> 2;
    if (gx < 0 || gy < 0 || gx >= this.grid.W || gy >= this.grid.H) return -1;
    return gy * this.grid.W + gx;
  }
  level(x: number, y: number) {
    if (x>=2721 && x<2743 && y>=2745 && y<2760) return 1;
    const i = this.idx(x, y);
    return i < 0 ? 0 : this.grid.flag[i] & 7;
  }
  material(x: number, y: number) {
    const i = this.idx(x, y);
    return i < 0 ? M.deep : this.grid.mat[i];
  }
  /** Can a walker on `level` stand at (x, y)? Returns the new level or -1. */
  step(x: number, y: number, level: number): number {
    const i = this.idx(x, y);
    if (i < 0) return -1;
    const f = this.grid.flag[i];
    // The small landing below F24 is raised over the pond.
    if (x>=2721 && x<2743 && y>=2745 && y<2760 && level===1 && !this.solids.hit(x,y)) return 1;
    if (f & F.block) return -1;
    if (this.solids.hit(x, y)) return -1;
    if (f & F.bridge) { const lv = f & 7; return Math.abs(lv - level) <= 1 ? lv : level; } // a bridge leads from one bank's level to the other's
    const lv = f & 7;
    if (lv === level) return lv;
    // Changing level: by stairs, or on a gentle slope (no cliff on either side)
    if (f & F.stairs) return lv;
    if (Math.abs(lv - level) > 1) return -1;
    if (f & F.cliff && !this.tread(x, y)) return -1; // (the last tread ends on the ledge itself: down is as open as up)
    return lv;
  }
  /** A ledge within a foot's breadth: here the ground may not change level, or heels would catch on it
   * (small steps stuck, long ones leapt the rock). Stairs and bridges are always open. */
  private tread(x: number, y: number) { return [[0, -4], [0, 4], [-4, 0], [4, 0]].some(([u, v]) => { const k = this.idx(x + u, y + v); return k >= 0 && (this.grid.flag[k] & F.stairs) > 0; }); }
  private deck(x: number, y: number) { return [[0, 0], [0, -4], [0, 4], [-4, 0], [4, 0]].some(([u, v]) => { const k = this.idx(x + u, y + v); return k >= 0 && (this.grid.flag[k] & F.bridge) > 0; }); }
  private lip(x: number, y: number) {
    const i = this.idx(x, y);
    if (i >= 0 && this.grid.flag[i] & (F.stairs | F.bridge) || this.tread(x, y)) return false;
    for (let v = -6; v <= 6; v += 3) for (let u = -6; u <= 6; u += 3) { const k = this.idx(x + u, y + v); if (k >= 0 && this.grid.flag[k] & F.cliff && !(this.grid.flag[k] & (F.stairs | F.bridge))) return true; }
    return false;
  }
  /** Feet box of a walker: three points on its ground line. */
  feet(x: number, y: number, level: number, half = 4) {
    // the whole sole, not only its corners: a rail is thinner than a stride
    const rx = Math.round(x), ry = Math.round(y); if (this.solids.within(rx - half, ry - 2, rx + half, ry)) return -1;
    let lv = level;
    for (const [dx, dy] of [[0, 0], [-half, 0], [half, 0], [-half, -2], [half, -2]] as const) {
      const n = this.step(Math.round(x + dx), Math.round(y + dy), lv);
      // on a narrow plank that crosses at a slant the middle of the foot decides: its edge may hang over the water
      if (n < 0 && (dx || dy) && this.deck(rx, ry) && !this.solids.hit(rx + dx, ry + dy)) continue;
      if (n < 0) return -1;
      if (dx === 0 && dy === 0) { if (n !== level && this.lip(Math.round(x), Math.round(y))) return -1; lv = n; }
    }
    return lv;
  }
}

export const MAT_NAME: Record<number, string> = Object.fromEntries(
  Object.entries(M).map(([k, v]) => [v, k]),
);
