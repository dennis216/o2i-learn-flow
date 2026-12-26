// The home farm's soil (round G). Soil is worked tile by tile (16 px), but
// it is never drawn as a grid of boxes: the tiles that are worked make one
// field whose edge is found between their centres, so neighbouring tiles
// join into one patch with rounded, slightly ragged corners, and a lone
// tile is a small round bed. Six looks of ground: the lawn not yet broken
// (the ground layer's own grass), tilled, sown, watered, dry, and the
// ground left after a harvest.
//
// The soil is the 6.3 earth family, darker and richer where it is turned:
// crumbs and clods with a lit top and a shaded foot, furrows that come and
// go rather than running as stripes, the grass edge casting a short shadow
// over it, a fringe of blades reaching over its lower edge.
//
// Purely in memory: working the ground here changes nothing in the save,
// the bag, or the farm game's times, prices and rewards.
import type { CropKind } from '@/viewlab/art/crops';
import { FARM_AREA, TILE, UNTILLED, type Patch, type SoilState } from './farmPlan';

export type SoilTile = {
  st: SoilState;
  crop?: CropKind;
  stage: number;
  /** growth timer (s) toward the next stage while wet */
  g: number;
  /** seconds until a wet tile dries */
  dry: number;
  seed: number;
  /** 0..1 while a watered tile darkens (round H) */
  wetT?: number;
  /** a sprinkler stands here */
  sprinkler?: boolean;
  /** pre-laid scenery tile: it does not dry out or grow by itself */
  still?: boolean;
  /** a change under way, spreading over the tile from (ax, ay) in world
   * pixels: seconds still to wait, how far it has come (0..1), how long it
   * takes, and what the tile was before (null: grass) */
  turn?: { wait: number; k: number; dur: number; ax: number; ay: number; was: SoilTile | null };
};

const key = (tx: number, ty: number) => ty * 4096 + tx;
const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vnoise(x: number, y: number, s: number) {
  const fx = x / s,
    fy = y / s,
    ix = Math.floor(fx),
    iy = Math.floor(fy),
    tx = fx - ix,
    ty = fy - iy,
    u = tx * tx * (3 - 2 * tx),
    v = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy),
    b = hash(ix + 1, iy),
    c = hash(ix, iy + 1),
    d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const abgr = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const ramp = (...c: string[]) => c.map(abgr);

// Soil ramps, dark .. light. Turned earth is a deep warm brown, some steps
// under the golden path earth so the two never read as one material;
// water darkens and cools it; dry soil pales toward the path colour.
const SOIL: Record<SoilState, number[]> = {
  tilled: ramp('#4e311c', '#623f23', '#76502c', '#8c6437', '#a67c48'),
  sown: ramp('#4e311c', '#623f23', '#76502c', '#8c6437', '#a67c48'),
  wet: ramp('#2c1c14', '#3a2618', '#48301e', '#573c28', '#6e523c'),
  dry: ramp('#654830', '#775839', '#8a6843', '#9d7a50', '#b69465'),
  harvested: ramp('#5a3b22', '#6a4828', '#7a5530', '#8a633a', '#9c7548'),
};
const hexRGB = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const SOIL_RGB = {
  tilled: ['#4e311c', '#623f23', '#76502c', '#8c6437', '#a67c48'].map(hexRGB),
  wet: ['#2c1c14', '#3a2618', '#48301e', '#573c28', '#6e523c'].map(hexRGB),
};
const BLADE = ramp('#4a8440', '#5f9c44', '#77b34c');
/** earth thrown out over the edge and dried pale there */
const RIM = ramp('#8a6438', '#a67e4a', '#be9860', '#cfac74'), RIM_WET = ramp('#6e4c2c', '#8a663c', '#a17c4c', '#b8925c');
const STRAW = ramp('#9a7a40', '#c8a860', '#e0c880');
const LEAFBIT = ramp('#3f7a3a', '#5a9a44');
const GLINT = ramp('#7f929a', '#a9bcc0', '#5e6262');
const SEED = abgr('#2a1a10');

export class Soil {
  tiles = new Map<number, SoilTile>();
  readonly x0: number;
  readonly y0: number;
  readonly W: number;
  readonly H: number;
  canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  /** grassAt: is (x, y) open lawn in the farm ground layer (tillable)? */
  constructor(private grassAt: (x: number, y: number) => boolean, area = FARM_AREA, private indoors = false) {
    this.x0 = area.x0; this.y0 = area.y0; this.W = area.x1 - area.x0; this.H = area.y1 - area.y0;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.g = this.canvas.getContext('2d')!;
  }
  /** Lay out a sample farm (development key L): everything worked so far
   * is cleared, the patches are laid down. */
  layout(patches: Patch[]) {
    this.tiles.clear();
    this.g.clearRect(0, 0, this.W, this.H);
    for (const p of patches)
      p.map.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          if (ch === '.') return;
          const tx = p.tx + i,
            ty = p.ty + j;
          const st: SoilState = ch === 'W' || ch === 'o' ? 'wet' : ch === 'D' ? 'dry' : ch === 'H' ? 'harvested' : ch === 'S' ? 'sown' : 'tilled';
          const t: SoilTile = { st, stage: 0, g: 0, dry: 0, seed: hash(tx, ty), still: true, sprinkler: ch === 'o' };
          const r = p.rows[j];
          if (r && ch !== 'o' && st !== 'harvested' && st !== 'tilled' && st !== 'sown') {
            const [kind, stage] = r;
            // pumpkins sprawl: every other tile; a few plants missing, a few
            // a stage behind (sown later)
            const skip = (kind === 'pumpkin' && (i + j) % 2 === 1) || hash(tx * 3, ty * 7) < 0.06;
            if (!skip) {
              t.crop = kind;
              t.stage = Math.max(0, stage - (hash(tx * 5, ty * 3) < 0.16 ? 1 : 0));
            }
          }
          this.tiles.set(key(tx, ty), t);
        }),
      );
    this.paintAll();
  }
  at(tx: number, ty: number) {
    return this.tiles.get(key(tx, ty));
  }
  /** May the ground at tile (tx, ty) be broken? */
  tillable(tx: number, ty: number) {
    const x = tx * TILE + TILE / 2,
      y = ty * TILE + TILE / 2;
    if (x < this.x0 || y < this.y0 || x >= this.x0 + this.W || y >= this.y0 + this.H) return false;
    // round 9: the whole home farm may be worked, except the animals' runs
    if (!this.indoors && UNTILLED.some((b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3])) return false;
    for (const [dx, dy] of [[-6, -5], [6, -5], [-6, 5], [6, 5], [0, 0]]) if (!this.grassAt(x + dx, y + dy)) return false;
    return true;
  }
  set(tx: number, ty: number, t: SoilTile | null) {
    if (t) this.tiles.set(key(tx, ty), t);
    else this.tiles.delete(key(tx, ty));
    this.touch(tx, ty);
  }
  /** Repaint round one tile (its look changed). */
  touch(tx: number, ty: number) {
    this.paintBox(tx * TILE - 12, ty * TILE - 12, tx * TILE + TILE + 12, ty * TILE + TILE + 12);
  }
  /** Every tile, for drawing what grows on them. */
  *each(): Generator<[number, number, SoilTile]> {
    for (const [k, t] of this.tiles) yield [k % 4096, Math.floor(k / 4096), t];
  }
  clear() {
    this.tiles.clear();
    this.g.clearRect(0, 0, this.W, this.H);
  }
  paintAll() {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const k of this.tiles.keys()) {
      const tx = k % 4096,
        ty = Math.floor(k / 4096);
      x0 = Math.min(x0, tx * TILE);
      y0 = Math.min(y0, ty * TILE);
      x1 = Math.max(x1, tx * TILE + TILE);
      y1 = Math.max(y1, ty * TILE + TILE);
    }
    if (x1 > x0) this.paintBox(x0 - 12, y0 - 12, x1 + 12, y1 + 12);
  }
  private occ(tx: number, ty: number) {
    const t = this.tiles.get(key(tx, ty));
    // ground still being broken joins its neighbours once most of it is open
    return !t || (t.turn && !t.turn.was && (t.turn.wait > 0 || t.turn.k < 0.7)) ? 0 : 1;
  }
  /** How the ground at a tile looks from now on, the change running out
   * from where the tool struck. */
  spread(tx: number, ty: number, t: SoilTile, wait: number, dur: number, ax: number, ay: number) {
    const was = this.at(tx, ty) ?? null;
    this.tiles.set(key(tx, ty), { ...t, turn: { wait, k: 0, dur, ax, ay, was: was && { ...was, turn: undefined } } });
    this.moving.add(key(tx, ty)); this.touch(tx, ty);
  }
  private moving = new Set<number>();
  /** One pixel of soil (0: none, the grass shows).
   *
   * Round H: worked ground is laid tile by tile on the 16 px grid, as on a
   * real farm and in the farm games of the reference library (#336, #430,
   * #431): each tile is a square bed; neighbours join with no seam, so any
   * shape the player hoes is one field; only the field's outer edge is
   * drawn. The outer edge is the step down from the lawn to the turned
   * earth: a shadow under the grass along the top, a lit lip along the
   * bottom, the left side a shade darker than the right, outer corners
   * rounded by a pixel or two, and blades of the lawn reaching over the
   * rim. Inside, the furrows and clods run on from tile to tile. */
  pixel(x: number, y: number): number {
    const tx = Math.floor(x / TILE),
      ty = Math.floor(y / TILE);
    let t = this.at(tx, ty);
    if (!t) return 0;
    if (t.turn) {
      const q = t.turn, d = Math.hypot(x + 0.5 - q.ax, (y + 0.5 - q.ay) * 1.15) + (vnoise(x, y, 3) - 0.5) * 7;
      if (q.wait > 0 || d > q.k * 27) { if (!q.was) return 0; t = q.was; }
      else if (!q.was && d > q.k * 27 - 2.2 && q.k < 0.95) return hash(x, y) < 0.5 ? SOIL.tilled[4] : SOIL.tilled[0]; // the lip of the cut
    }
    const lx = x - tx * TILE,
      ly = y - ty * TILE;
    const N = this.occ(tx, ty - 1),
      S = this.occ(tx, ty + 1),
      Wn = this.occ(tx - 1, ty),
      E = this.occ(tx + 1, ty);
    const NW = this.occ(tx - 1, ty - 1),
      NE = this.occ(tx + 1, ty - 1),
      SW = this.occ(tx - 1, ty + 1),
      SE = this.occ(tx + 1, ty + 1);
    // round 9: the outer edge is broken ground, not a box: it wanders a
    // couple of pixels along its length and turns wide, round corners
    const wv = (u: number, k: number) => (this.indoors ? 0 : vnoise(u, k * 31, 5) * 2.3 + (hash(u * 5, k * 3) < 0.13 ? 1 : 0));
    const eN = N ? 99 : ly - wv(x, ty * 2 + 1), eS = S ? 99 : 15 - ly - wv(x, ty * 2 + 2), eW = Wn ? 99 : lx - wv(y, tx * 2 + 401), eE = E ? 99 : 15 - lx - wv(y, tx * 2 + 402);
    let e = Math.min(eN, eS, eW, eE);
    const r0 = this.indoors ? 2.6 : 5.2;
    for (const [a, b] of [[eN, eW], [eN, eE], [eS, eW], [eS, eE]]) if (a < r0 && b < r0) e = Math.min(e, r0 - Math.hypot(r0 - a, r0 - b));
    if (e < 0) return 0;
    const R = this.ramp(t);
    const wet = t.st === 'wet', h = hash(x, y);
    if (!this.indoors) {
      // the lawn's blades reaching over the rim: down over the top edge, up
      // over the bottom one, in from the sides, a tuft here and there longer
      const long = (u: number, k: number) => { const b = hash(u, k); return b < 0.42 ? 1 + Math.floor(b * 9) + (hash(u >> 2, k + 9) < 0.24 ? 2 : 0) : 0; };
      if (eN < 6) { const n = long(x, ty * 7 + 1); if (eN < n) return BLADE[eN < 1 ? 1 : eN > n - 1.4 ? 0 : 1]; }
      if (eS < 6) { const n = long(x + 77, ty * 5 + 2); if (eS < n) return BLADE[eS > n - 1.4 ? 2 : 1]; }
      if (eW < 3 && hash(y >> 1, tx * 3 + 5) < 0.3 && eW < 1 + hash(y, tx) * 2) return BLADE[1];
      if (eE < 3 && hash(y >> 1, tx * 3 + 9) < 0.3 && eE < 1 + hash(y, tx + 5) * 2) return BLADE[1];
    }
    // the outer edge: pale dried crumbs on the lawn's side, then the step
    // down: shadow under the top and left edges, the far edge catching light
    const lip = this.indoors ? 1 : 1.2 + vnoise(x, y, 4) * 2.1;
    if (e < lip) {
      const Q = wet ? RIM_WET : RIM;
      if (eN < 1) return Q[0];
      return Q[h < 0.16 ? 0 : h < 0.5 ? 1 : h < 0.88 ? 2 : 3];
    }
    if (e < lip + 1.1) { const low = Math.min(eS, eE) < Math.min(eN, eW); return low ? R[h < 0.5 ? 3 : 2] : R[0]; }
    if (!wet && !this.indoors && e < lip + 3 && h < 0.16) return RIM[h < 0.07 ? 2 : 1];
    // inner corners: the lawn's corner steps in, one pixel of shadow
    if (N && Wn && !NW && lx < 2 && ly < 2 && lx + ly < 2) return R[0];
    if (N && E && !NE && lx > 13 && ly < 2 && 15 - lx + ly < 2) return R[0];
    if (S && Wn && !SW && lx === 0 && ly === 15) return R[3];
    if (S && E && !SE && lx === 15 && ly === 15) return R[3];
    if (t.st === 'dry') {
      // pale and crumbly, fine cracks where it has dried out
      const cx = Math.floor(x / 7),
        cy = Math.floor(y / 5);
      let d1 = 9,
        d2 = 9;
      for (let j = cy - 1; j <= cy + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          const sx = i * 7 + hash(i, j) * 7,
            sy = j * 5 + hash(j, i + 9) * 5;
          const d = Math.hypot(x - sx, (y - sy) * 1.3);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) d2 = d;
        }
      if (d2 - d1 < 0.7 && vnoise(x, y, 4) > 0.4) return R[1];
      return R[h < 0.06 ? 4 : h < 0.55 ? 3 : 2];
    }
    // furrows (round I: no longer ruled lines like planks): each wanders
    // up and down a pixel or two along its length, the spacing breathes,
    // the trough is broken by crumbs and clods, and the lit ridge shows only
    // in patches, so the bed reads as hoed earth
    const wob = Math.floor(vnoise(x, Math.floor(y / 5), 9) * 2.6 + vnoise(x, y, 3) * 0.9);
    const yy = y + wob;
    const fy = ((yy % 5) + 5) % 5;
    const brk = vnoise(x, Math.floor(yy / 5) * 7, 4) < 0.52 || h > 0.9;
    if (t.st !== 'harvested' && !brk) {
      if (fy === 4) return h < 0.75 ? R[1] : R[2];
      if (fy === 0 && vnoise(x, yy, 3) > 0.35) return h < 0.25 ? R[4] : R[3];
    }
    // clods between the furrows: lit on top, shaded at the foot
    const cx = Math.floor(x / 5),
      cy = Math.floor(yy / 5);
    if (hash(cx * 3 + 1, cy * 5 + 2) < 0.3) {
      const sx = cx * 5 + Math.floor(hash(cx + 3, cy) * 3);
      if (x === sx || x === sx + 1) return fy === 1 ? R[4] : R[2];
    }
    if (wet) { // water lying in the furrows takes the sky
      if (fy === 0 && hash(x >> 1, Math.floor(yy / 5)) < 0.1) return GLINT[x & 1 ? 0 : 1];
      if (h < 0.012) return GLINT[0];
      if (fy === 1 && hash(x >> 2, yy) < 0.12) return GLINT[2];
    }
    if (t.st === 'harvested') {
      // stubble and a few leaves left behind
      const sx = Math.floor(x / 3),
        sy = Math.floor(y / 4);
      if (hash(sx * 2, sy * 3) < 0.16 && x % 3 === 0) {
        const top = sy * 4 + 1;
        if (y === top) return STRAW[2];
        if (y === top + 1) return STRAW[1];
      }
      if (h > 0.985) return LEAFBIT[h > 0.993 ? 1 : 0];
    }
    if (t.st === 'sown') {
      // seed holes along the furrows, each with a crumb above it
      for (const [hx, hy] of [[4, 5], [11, 5], [7, 13]]) {
        const jx = hx + Math.floor(hash(tx * 7 + hx, ty) * 2);
        if (ly === hy && (lx === jx || lx === jx + 1)) return SEED;
        if (ly === hy - 1 && lx === jx) return R[4];
      }
    }
    // the loose heart of the bed is darker than its edge
    const n = vnoise(x, y, 6) - Math.min(0.12, e * 0.012);
    return R[n > 0.62 ? 3 : n < 0.24 ? 1 : 2];
  }
  /** The ramp a tile shows now: a freshly watered tile darkens over a
   * moment (wetT runs 0..1). */
  private ramp(t: SoilTile): number[] {
    if (t.st === 'wet' && t.wetT !== undefined && t.wetT < 1) {
      const a = SOIL_RGB.tilled,
        b = SOIL_RGB.wet;
      const f = t.wetT;
      return a.map((c, i) => {
        const d = b[i];
        const r = Math.round(c[0] + (d[0] - c[0]) * f),
          g = Math.round(c[1] + (d[1] - c[1]) * f),
          bl = Math.round(c[2] + (d[2] - c[2]) * f);
        return (0xff000000 | (bl << 16) | (g << 8) | r) >>> 0;
      });
    }
    return SOIL[t.st];
  }
  private paintBox(bx0: number, by0: number, bx1: number, by1: number) {
    const X0 = Math.max(this.x0, Math.floor(bx0)),
      Y0 = Math.max(this.y0, Math.floor(by0)),
      X1 = Math.min(this.x0 + this.W, Math.ceil(bx1)),
      Y1 = Math.min(this.y0 + this.H, Math.ceil(by1));
    if (X1 <= X0 || Y1 <= Y0) return;
    const img = this.g.createImageData(X1 - X0, Y1 - Y0);
    const px = new Uint32Array(img.data.buffer);
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) px[(y - Y0) * (X1 - X0) + (x - X0)] = this.pixel(x, y);
    this.g.putImageData(img, X0 - this.x0, Y0 - this.y0);
  }
  /** Growth and drying (demo speed: a stage every 1.6 s while wet; a
   * watered bed dries after 14 s). */
  step(dt: number, changed: (tx: number, ty: number) => void) {
    for (const k of this.moving) {
      const t = this.tiles.get(k), q = t?.turn;
      if (!t || !q) { this.moving.delete(k); continue; }
      const was = q.wait > 0 ? -1 : Math.floor(q.k * 9);
      if (q.wait > 0) q.wait -= dt; else q.k = Math.min(1, q.k + dt / q.dur);
      const tx = k % 4096, ty = Math.floor(k / 4096);
      if (q.k >= 1) { t.turn = undefined; this.moving.delete(k); this.touch(tx, ty); } else if (was !== (q.wait > 0 ? -1 : Math.floor(q.k * 9))) this.touch(tx, ty);
    }
    for (const [k, t] of this.tiles) {
      if (t.wetT !== undefined && t.wetT < 1) {
        t.wetT = Math.min(1, t.wetT + dt * 1.4);
        this.touch(k % 4096, Math.floor(k / 4096));
      }
      if (t.st !== 'wet' || t.still) continue;
      if (t.crop && t.stage < 5) {
        t.g += dt;
        if (t.g >= 1.6) {
          t.g = 0;
          t.stage++;
          changed(k % 4096, Math.floor(k / 4096));
        }
      }
      t.dry -= dt;
      if (t.dry <= 0) {
        t.st = 'dry';
        this.touch(k % 4096, Math.floor(k / 4096));
        changed(k % 4096, Math.floor(k / 4096));
      }
    }
  }
}

/** The order of sowing in the trial: each new bed gets the next crop. */
export const SOW_ORDER: CropKind[] = ['carrot', 'tomato', 'strawberry', 'cabbage', 'potato', 'corn', 'blueberry', 'wheat', 'sunflower', 'pumpkin'];
