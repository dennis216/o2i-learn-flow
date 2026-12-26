// Plan-D test world data (6400x4800): the 4 px ground grid, roads, objects,
// and the walking rules. Exported from the planning data by
// scratchpad worldE/worlddata.py (no question data in here).
import groundUrl from './assets/ground.png';
import worldJson from './assets/world.json';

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
export type Ferry = { a: [number, number]; b: [number, number]; name: string };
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
  return { W: img.width, H: img.height, mat, flag, val };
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
    for (const l of this.map.values()) {
      const i = l.indexOf(b);
      if (i >= 0) l.splice(i, 1);
    }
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
    if (f & F.block) return -1;
    if (this.solids.hit(x, y)) return -1;
    if (f & F.bridge) return level; // a bridge keeps the level it was entered at
    const lv = f & 7;
    if (lv === level) return lv;
    // Changing level: by stairs, or on a gentle slope (no cliff on either side)
    if (f & F.stairs) return lv;
    if (Math.abs(lv - level) > 1) return -1;
    if (f & F.cliff) return -1;
    return lv;
  }
  /** Feet box of a walker: three points on its ground line. */
  feet(x: number, y: number, level: number, half = 4) {
    let lv = level;
    for (const [dx, dy] of [[0, 0], [-half, 0], [half, 0], [-half, -2], [half, -2]] as const) {
      const n = this.step(Math.round(x + dx), Math.round(y + dy), lv);
      if (n < 0) return -1;
      if (dx === 0 && dy === 0) lv = n;
    }
    return lv;
  }
}

export const MAT_NAME: Record<number, string> = Object.fromEntries(
  Object.entries(M).map(([k, v]) => [v, k]),
);
