// Scheme B: hand-drawn layered pixel art.
//
// No ray casting and no light calculation. The building spec is laid out in
// 2D (positions follow the view's depth and height scales; texture pixels
// stay one game pixel each), and every surface is painted the way a pixel
// artist builds a sprite: wall and roof textures are hand-drawn tiles
// (pixels.ts) stamped with small per-piece tone shifts; doors, windows,
// shutters, flower boxes, log ends and the chimney cap are hand-drawn
// sprites; the shadow under the eaves, the rake boards, the fascia and the
// outline are placed by fixed rules, not computed. The result is two
// layers (house, porch) plus a hand-shaped ground shadow, like a sprite
// sheet an artist could open and retouch.
import {
  h2,
  type Built,
  type Light,
  type Proj,
  type Rect,
} from '@/lib/islandProjection';
import type { Block, Open, Spec } from './kit';
import { R, shadeHue, type BaseKey, type RGBn } from './palette';
import {
  CHIMCAP,
  DOOR,
  DOOR_PLAIN,
  FLOWERBOX,
  LOGEND,
  ROUND,
  SHUTTER,
  STONES,
  TILES,
  TUFT,
  WINDOW,
  sprPx,
  stamp,
  type Spr,
} from './pixels';

export type BStyle = {
  outline: number; // 0..1
  hue: number;
  detail: number; // 0..1: tufts, moss, flowers
  eaveShadow: number; // px of hand-placed shadow under eaves
};
export const B_BASE: BStyle = {
  outline: 0.85,
  hue: 0.8,
  detail: 0.7,
  eaveShadow: 3,
};

const fl = Math.floor;
const wrap = (a: number, n: number) => ((a % n) + n) % n;

class Canvas {
  col: Int32Array;
  lay: Int8Array;
  w: number;
  h: number;
  ox: number;
  oy: number;
  constructor(w: number, h: number, ox: number, oy: number) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.col = new Int32Array(w * h).fill(-1);
    this.lay = new Int8Array(w * h);
  }
  layer = 0;
  put = (x: number, y: number, c: number) => {
    x = fl(x + this.ox);
    y = fl(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || c < 0) return;
    this.col[y * this.w + x] = c;
    this.lay[y * this.w + x] = this.layer;
  };
  get = (x: number, y: number) => {
    x = fl(x + this.ox);
    y = fl(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1;
    return this.col[y * this.w + x];
  };
}

/** A tile pixel with a per-cell tone shift (-1, 0, 0, +1). */
export function tilePx(
  t: Spr,
  u: number,
  v: number,
  ramp: RGBn[],
  cellX: number,
  cellY: number,
  seed: number,
  vary = true,
) {
  const k = vary ? h2(cellX * 7 + seed, cellY * 13 + 3) : 0.5;
  const shift = k < 0.18 ? -1 : k > 0.86 ? 1 : 0;
  return sprPx(t, wrap(fl(u), t.w), wrap(fl(v), t.h), ramp, shift);
}

// Wall texture at face coordinates (u from the left, z up).
export function wallPx(
  bl: Block,
  u: number,
  z: number,
  len: number,
  seed: number,
): number {
  const upper = bl.upper && z >= bl.upper;
  const kind = upper ? bl.upperWall : bl.wall;
  const tone = upper ? bl.upperTone : bl.tone;
  const r = R(tone);
  const zz = fl(z);
  switch (kind) {
    case 'boards': {
      const b = fl(u / 6);
      return tilePx(TILES.boards, u, -zz + fl(h2(b, seed) * 12), r, b, 0, seed);
    }
    case 'lap': {
      const row = fl(z / 4);
      return tilePx(
        TILES.lap,
        u + h2(row, seed) * 16,
        -zz,
        r,
        fl((u + h2(row, seed) * 16) / 16),
        row,
        seed,
      );
    }
    case 'logs': {
      const row = fl(z / 6);
      return tilePx(
        TILES.logs,
        u + row * 5,
        5 - wrap(zz, 6),
        r,
        fl(u / 12),
        row,
        seed,
      );
    }
    case 'fieldstone':
    case 'ashlar':
      return stonePx(u, z, r, seed, kind === 'ashlar');
    case 'brick': {
      const row = fl(z / 3);
      const uu = u + (row % 2) * 3;
      if (wrap(zz, 3) === 2 || wrap(fl(uu), 7) === 0) return R('plaster')[1];
      return r[h2(fl(uu / 7), row) < 0.2 ? 2 : 3];
    }
    case 'halftimber': {
      const tb = R('woodDark'),
        z0 = bl.upper || bl.plinth,
        z1 = bl.h + bl.roof.rise;
      if (z - z0 < 3) return z - z0 < 1 ? tb[1] : tb[3];
      if (Math.abs(z - bl.h) < 1.5) return tb[3];
      const gap = Math.max(14, len / Math.max(1, Math.round(len / 18)));
      const fu = wrap(u, gap);
      if (fu < 3 || u > len - 3) return fu < 1 ? tb[4] : tb[2];
      if (fl(u / gap) % 2 === 0 && z < bl.h) {
        const t = (z - z0) / Math.max(1, bl.h - z0);
        if (Math.abs(fu - 3 - t * (gap - 6)) < 1.6) return tb[3];
      }
      void z1;
      const n = h2(fl(u), zz);
      return n < 0.05 ? r[2] : n > 0.96 ? r[4] : r[3];
    }
  }
  return r[3];
}

// Stones packed in rows; the mortar is whatever no stone covers.
export function stonePx(
  u: number,
  z: number,
  r: RGBn[],
  seed: number,
  coursed: boolean,
) {
  const rowH = coursed ? 6 : 5;
  const row = fl(z / rowH);
  const vy = rowH - 1 - wrap(fl(z), rowH);
  // Walk along the row: stones of hand-picked shapes, one px of mortar.
  let x = -fl(h2(row, seed) * 8);
  let i = 0;
  while (x <= u) {
    const s = STONES[fl(h2(i * 5 + row, seed) * STONES.length)];
    const w = coursed ? 7 + fl(h2(i, row) * 5) : s.w;
    if (u < x + w) {
      const sx = coursed ? (u - x < 1 ? 4 : u - x > w - 2 ? 2 : 3) : -1;
      if (coursed) {
        if (vy >= rowH - 1) break;
        const c = vy === 0 ? 4 : vy === rowH - 2 ? 2 : sx;
        const k = h2(i * 3, row + seed);
        return r[
          Math.max(1, Math.min(5, c + (k < 0.2 ? -1 : k > 0.85 ? 1 : 0)))
        ];
      }
      const yy = vy - fl((rowH - s.h) / 2);
      const k = h2(i * 3, row + seed);
      const c = sprPx(s, fl(u - x), yy, r, k < 0.25 ? -1 : k > 0.85 ? 1 : 0);
      if (c >= 0) return c;
      break;
    }
    x += w + 1;
    i++;
  }
  return R('mortar')[2];
}

// Roof texture at (along, up): rows of tabs from the eave up.
export function roofPx(
  kind: string,
  along: number,
  up: number,
  ramp: RGBn[],
  seed: number,
) {
  const t =
    kind === 'slate'
      ? TILES.slate
      : kind === 'shake'
        ? TILES.shake
        : TILES.shingle;
  const row = fl(up / t.h);
  const uu = along + h2(row, seed) * t.w;
  return tilePx(
    t,
    uu,
    t.h - 1 - wrap(fl(up), t.h),
    ramp,
    fl(uu / t.w),
    row,
    seed,
  );
}

export function paintSpec(sp: Spec, q: Proj, light: Light, st: BStyle): Built {
  const ky = q.ky,
    kz = q.kz,
    kx = q.kx;
  const S = (x: number, y: number, z: number): [number, number] => [
    x * kx,
    y * ky - z * kz,
  ];
  // Bounds.
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    top = 0;
  const ang = (light.dir * Math.PI) / 180;
  const sx = Math.cos(ang) * light.len,
    sy = Math.sin(ang) * light.len;
  const grow = (x: number, y: number, z: number) => {
    for (const [X, Y] of [S(x, y, z), S(x + z * sx, y + z * sy, 0)]) {
      x0 = Math.min(x0, X);
      y0 = Math.min(y0, Y);
      x1 = Math.max(x1, X);
      y1 = Math.max(y1, Y);
    }
  };
  const boxes: [Rect, number][] = [];
  for (const b of sp.blocks) {
    const e = Math.max(b.roof.eave, b.roof.rake) + 2;
    boxes.push([
      [b.r[0] - e, b.r[1] - e, b.r[2] + e, b.r[3] + e],
      b.h + b.roof.rise + b.roof.thick + 3,
    ]);
  }
  for (const c of sp.chimneys) boxes.push([c.r, c.z1 + 2]);
  if (sp.deck) boxes.push([sp.deck.r, sp.deck.h + 11]);
  if (sp.steps) boxes.push([sp.steps.r, sp.steps.h]);
  for (const [r, z] of boxes) {
    top = Math.max(top, z);
    for (const x of [r[0], r[2]])
      for (const y of [r[1], r[3]]) for (const zz of [0, z]) grow(x, y, zz);
  }
  const m = Math.ceil(light.contactW) + 4;
  const ox = Math.ceil(-x0) + m,
    oy = Math.ceil(-y0) + m;
  const W = Math.ceil(x1 - x0) + 2 * m,
    H = Math.ceil(y1 - y0) + 2 * m;
  const cv = new Canvas(W, H, ox, oy);
  const put = cv.put;
  const seed = sp.weather.seed;

  // ---- Layer 0: walls (back to front), roofs (low to high), chimneys.
  const blocks = [...sp.blocks].sort(
    (a, b) => a.r[3] - b.r[3] || a.r[1] - b.r[1],
  );
  for (const bl of blocks) paintFront(bl);
  for (const bl of [...blocks].sort(
    (a, b) => a.h + a.roof.rise - (b.h + b.roof.rise),
  ))
    paintRoof(bl);
  for (const c of sp.chimneys) paintChimney(c);

  // ---- Layer 1: porch deck, rails, steps.
  cv.layer = 1;
  if (sp.deck) paintDeck();
  if (sp.steps) paintSteps();

  // ---- Grass tufts against the foundation.
  cv.layer = 0;
  if (st.detail > 0)
    for (const bl of sp.blocks) {
      const n = fl(((bl.r[2] - bl.r[0]) / 14) * st.detail);
      for (let i = 0; i < n; i++) {
        const k = h2(i, seed + 40);
        const x = bl.r[0] + 2 + k * (bl.r[2] - bl.r[0] - 8);
        const [X, Y] = S(x, bl.r[3], 0);
        if (
          sp.deck &&
          x > sp.deck.r[0] - 4 &&
          x < sp.deck.r[2] + 4 &&
          sp.deck.r[3] > bl.r[3]
        )
          continue;
        stamp(put, TUFT, X, Y - 4, 'leaf', { flip: k > 0.5 });
      }
    }

  // ---- Hand outline: dark below and right, softer above and left.
  const out = new Int32Array(cv.col);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x,
        c = cv.col[i];
      if (c < 0) continue;
      if (cv.col[i + W] < 0 || cv.col[i + 1] < 0)
        out[i] = shadeHue(c, 1 - 0.6 * st.outline, st.hue);
      else if (cv.col[i - W] < 0 || cv.col[i - 1] < 0)
        out[i] = shadeHue(c, 1 - 0.3 * st.outline, st.hue);
    }

  // ---- Ground shadow: each block's mass and roof slid along the sun,
  // painted as one flat shape, then a contact band.
  const shadow = new Uint8ClampedArray(W * H);
  if (light.len > 0)
    for (const bl of sp.blocks) {
      const zt = bl.h + bl.roof.rise * 0.7;
      const [a, b, c, d] = bl.r;
      for (let yy = b; yy <= d + zt * sy + 1; yy += 0.5)
        for (let xx = a; xx <= c + zt * sx + 1; xx += 0.5) {
          // Inside the swept box?
          let inside = false;
          for (let t = 0; t <= 1.0001 && !inside; t += 0.1) {
            const ox2 = xx - t * zt * sx,
              oy2 = yy - t * zt * sy;
            if (ox2 >= a && ox2 <= c && oy2 >= b && oy2 <= d) inside = true;
          }
          if (!inside) continue;
          const [X, Y] = S(xx, yy, 0);
          const px = fl(X + ox),
            py = fl(Y + oy);
          if (px >= 0 && py >= 0 && px < W && py < H) shadow[py * W + px] = 255;
        }
    }
  if (light.contact > 0)
    for (let py = 0; py < H; py++)
      for (let px = 0; px < W; px++) {
        const gx = (px - ox) / kx,
          gy = (py - oy) / ky;
        let dmin = Infinity;
        for (const bl of sp.blocks) {
          const dx = Math.max(bl.r[0] - gx, 0, gx - bl.r[2]),
            dy = Math.max(bl.r[1] - gy, 0, gy - bl.r[3]);
          dmin = Math.min(dmin, Math.hypot(dx, dy));
        }
        if (dmin < light.contactW) {
          // Two flat steps, not a gradient.
          const a = dmin < light.contactW / 2 ? 0.6 : 0.3;
          shadow[py * W + px] = Math.max(
            shadow[py * W + px],
            Math.round(255 * a * light.contact),
          );
        }
      }

  const sorts = [Math.max(...sp.blocks.map((b) => b.r[3]))];
  if (sp.deck)
    sorts.push(Math.max(sp.deck.r[3], sp.steps ? sp.steps.r[3] : -1e9));
  const layers = sorts.map((sort, L) => {
    const rgba = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      if (out[i] < 0 || cv.lay[i] !== L) continue;
      rgba[i * 4] = (out[i] >> 16) & 255;
      rgba[i * 4 + 1] = (out[i] >> 8) & 255;
      rgba[i * 4 + 2] = out[i] & 255;
      rgba[i * 4 + 3] = 255;
    }
    return { sort, rgba };
  });
  const foot: Rect[] = sp.blocks.map((b) => b.r);
  const floors = [] as Built['floors'];
  if (sp.deck) floors.push({ r: sp.deck.r, h: sp.deck.h });
  if (sp.steps) {
    const s = sp.steps;
    const vert = s.side === 'S' || s.side === 'N';
    const run = ((vert ? s.r[3] - s.r[1] : s.r[2] - s.r[0]) || 1) / s.n;
    for (let i = 0; i < s.n; i++) {
      const h = (s.h * (s.n - i)) / (s.n + 1);
      let r: Rect;
      if (s.side === 'S')
        r = [s.r[0], s.r[1] + i * run, s.r[2], s.r[1] + (i + 1) * run];
      else if (s.side === 'N')
        r = [s.r[0], s.r[3] - (i + 1) * run, s.r[2], s.r[3] - i * run];
      else if (s.side === 'E')
        r = [s.r[0] + i * run, s.r[1], s.r[0] + (i + 1) * run, s.r[3]];
      else r = [s.r[2] - (i + 1) * run, s.r[1], s.r[2] - i * run, s.r[3]];
      floors.push({ r, h });
    }
  }
  return { w: W, h: H, ox, oy, layers, shadow, foot, floors, height: top };

  // ------------------------------------------------------------------
  // Painters (closures over the canvas).

  function paintFront(bl: Block) {
    const [a, , c, d] = bl.r;
    const len = c - a;
    const gable = bl.roof.kind === 'gable' && bl.roof.axis === 'y';
    const zTop = (u: number) => {
      if (!gable) return bl.h;
      const half = len / 2;
      return bl.h + bl.roof.rise * (1 - Math.abs(u - half) / half);
    };
    const [Xa] = S(a, d, 0);
    const [Xc] = S(c, d, 0);
    for (let X = fl(Xa); X < Xc; X++) {
      const u = X / kx - a;
      const zt = zTop(u);
      const [, Yb] = S(0, d, 0);
      const [, Yt] = S(0, d, zt);
      for (let Y = fl(Yt); Y < Yb; Y++) {
        const z = (Yb - Y - 0.5) / kz;
        if (z < 0) continue;
        let col: number;
        if (z < bl.plinth)
          col = stonePx(u + 3, z, R(bl.plinthTone), seed + 9, false);
        else if (bl.open === 'S' && z < bl.h) col = woodpilePx(u, z, len, bl.h);
        else col = wallPx(bl, u, z, len, seed);
        // Corner boards / log ends.
        if (
          bl.corners &&
          z >= bl.plinth &&
          z < bl.h &&
          (u < 3 || u > len - 3) &&
          bl.open !== 'S'
        ) {
          const tr = R(
            bl.wall === 'halftimber' || bl.wall === 'fieldstone'
              ? 'woodDark'
              : bl.tone,
          );
          col =
            bl.wall === 'logs'
              ? sprPx(
                  LOGEND,
                  wrap(fl(u < 3 ? u + 1 : u - len + 4), 5),
                  wrap(fl(-z), 5),
                  tr,
                )
              : u < 1 || (u > len - 3 && u < len - 2)
                ? tr[4]
                : tr[2];
          if (col < 0) col = tr[1];
        }
        // Hand-placed shadow under the eaves.
        if (!gable && bl.h - z < st.eaveShadow && z < bl.h)
          col = shadeHue(col, 0.72, st.hue);
        if (gable && zt - z < st.eaveShadow) col = shadeHue(col, 0.72, st.hue);
        put(X, Y, col);
      }
    }
    // Openings on this face.
    for (const o of sp.opens)
      if (o.side === 'S' && Math.abs(o.py - d) < 0.5 && o.px > a && o.px < c)
        paintOpen(o, d);
  }

  function woodpilePx(u: number, z: number, len: number, h: number) {
    const dk = R('woodDark');
    if (u < 2.5 || u > len - 2.5) return u < 1 ? dk[4] : dk[2];
    if (z > h - 5) return dk[0];
    const row = fl(z / 5),
      uu = u + (row % 2) * 2.5;
    const c = sprPx(
      LOGEND,
      wrap(fl(uu), 5),
      4 - wrap(fl(z), 5),
      R('woodHoney'),
      h2(fl(uu / 5), row) < 0.3 ? -1 : 0,
    );
    return c < 0 ? dk[1] : c;
  }

  function paintOpen(o: Open, faceY: number) {
    const [Xc, Yb] = S(o.px, faceY, o.z);
    const [, Yt] = S(o.px, faceY, o.z + o.h);
    const hh = Yb - Yt;
    if (o.kind === 'round') {
      stamp(put, ROUND, Xc - (o.w + 2) / 2, Yt - 1, 'cream', {
        w: o.w + 2,
        h: hh + 2,
      });
      return;
    }
    if (o.kind === 'door') {
      const s = o.glazed ? DOOR : DOOR_PLAIN;
      stamp(put, s, Xc - (o.w + 4) / 2, Yt - 2, o.color, {
        w: o.w + 4,
        h: hh + 2,
      });
      return;
    }
    if (o.shutters) {
      const sw = Math.max(4, Math.round(o.w * 0.4));
      stamp(put, SHUTTER, Xc - o.w / 2 - 2 - sw, Yt, o.shutters, {
        w: sw,
        h: hh,
      });
      stamp(put, SHUTTER, Xc + o.w / 2 + 2, Yt, o.shutters, {
        w: sw,
        h: hh,
        flip: true,
      });
    }
    stamp(put, WINDOW, Xc - (o.w + 4) / 2, Yt - 2, 'cream', {
      w: o.w + 4,
      h: hh + 4,
    });
    if (o.box)
      stamp(put, FLOWERBOX, Xc - (o.w + 4) / 2, Yb + 1, 'woodWarm', {
        w: o.w + 4,
      });
  }

  function paintRoof(bl: Block) {
    const rf = bl.roof;
    const [a, b, c, d] = bl.r;
    const ramp = R(rf.tone);
    const fas = R(rf.tone === 'roofTeal' ? 'woodHoney' : 'woodDark');
    const rs = h2(seed, 31) * 97;
    const moss = sp.weather.moss * st.detail;
    const mossR = R('roofMoss');
    const withMoss = (col: number, X: number, Y: number) =>
      moss > 0 && h2(fl(X / 3), fl(Y / 2) + seed) < moss * 0.35
        ? mossR[h2(X, Y) < 0.5 ? 3 : 2]
        : col;
    if (rf.kind === 'shed' || rf.axis === 'x') {
      // Sloping toward the viewer: a band of courses from the eave up.
      const k =
        rf.kind === 'shed' ? rf.rise / (d - b) : rf.rise / ((d - b) / 2);
      const yHigh = rf.kind === 'shed' ? b : (b + d) / 2;
      const zHigh = bl.h + rf.rise + rf.thick;
      const ye = d + rf.eave;
      const ze = zHigh - k * (ye - yHigh);
      const [Xl, Ye] = S(a - rf.rake, ye, ze);
      const [Xr] = S(c + rf.rake, ye, ze);
      const [, Yr] = S(0, yHigh, zHigh);
      // The back slope shows above the ridge when the roof is shallow.
      if (rf.kind === 'gable') {
        const yb = b - rf.eave,
          zb = zHigh - k * (yHigh - yb);
        const [, Yb] = S(0, yb, zb);
        for (let Y = fl(Yb); Y < Yr; Y++)
          for (let X = fl(Xl); X < Xr; X++)
            put(
              X,
              Y,
              roofPx(
                rf.mat,
                X + rs,
                Yr - Y + 40,
                R(rf.tone).map((v) => shadeHue(v, 0.8, st.hue)),
                seed,
              ),
            );
      }
      for (let Y = fl(Yr); Y < Ye; Y++)
        for (let X = fl(Xl); X < Xr; X++) {
          const up = Ye - Y - 1;
          let col = roofPx(rf.mat, X + rs, up, ramp, seed);
          col = withMoss(col, X, Y);
          // Fascia: two px at the eave; rake edges at the ends.
          if (up < rf.thick) col = up < 1 ? fas[1] : fas[3];
          else if (X - Xl < 1.5 || Xr - X <= 1.5)
            col = X - Xl < 1.5 ? fas[4] : fas[2];
          put(X, Y, col);
        }
      if (rf.kind === 'gable')
        for (let X = fl(Xl); X < Xr; X++)
          for (let j = 0; j < 3; j++)
            put(X, fl(Yr) + j - 1, sprPx(TILES.ridge, wrap(X, 4), j, ramp));
      return;
    }
    // Ridge runs front to back: the gable faces the viewer. Each slope is
    // a band whose courses run parallel to its rake.
    const xm = (a + c) / 2,
      half = (c - a) / 2;
    const k = rf.rise / half;
    const zr = bl.h + rf.rise + rf.thick;
    const yf = d + rf.rake,
      yb = b - rf.rake;
    for (const side of [-1, 1]) {
      const xe = side < 0 ? a - rf.eave : c + rf.eave;
      const ze = zr - k * Math.abs(xe - xm);
      const [Xe, Yfe] = S(xe, yf, ze);
      const [Xm, Yfm] = S(xm, yf, zr);
      const [, Ybe] = S(xe, yb, ze);
      const X0 = Math.min(Xe, Xm),
        X1 = Math.max(Xe, Xm);
      for (let X = fl(X0); X < X1; X++) {
        const t = (X + 0.5 - Xe) / (Xm - Xe);
        const Yfront = Yfe + (Yfm - Yfe) * t; // the rake line
        const Yback = Ybe + (Yfm - Yfe) * t;
        for (let Y = fl(Yback); Y < Yfront; Y++) {
          const d0 = Yfront - Y; // height above the rake line
          const along = Math.abs(X - Xm);
          let col = roofPx(
            rf.mat,
            along + rs,
            d0,
            ramp,
            seed + (side > 0 ? 5 : 0),
          );
          if (side > 0) col = shadeHue(col, 0.88, st.hue); // the far slope a step darker
          col = withMoss(col, X, Y);
          // Rake board along the front edge.
          if (d0 < rf.thick + 1)
            col = d0 < 1 ? fas[1] : side < 0 ? fas[4] : fas[3];
          put(X, Y, col);
        }
      }
    }
    // Ridge cap: a column of round tiles going back from the apex.
    const [Xm, Yfm] = S(xm, yf, zr + 1);
    const [, Ybm] = S(xm, yb, zr + 1);
    for (let Y = fl(Ybm); Y < Yfm; Y++)
      for (let i = -2; i <= 1; i++)
        put(Xm + i, Y, sprPx(TILES.ridge, i + 2, wrap(fl(Y - Yfm), 4), ramp));
  }

  function paintChimney(c: Spec['chimneys'][number]) {
    const ramp = R(c.tone);
    const [Xa, Yt] = S(c.r[0], c.r[3], c.z1);
    const [Xb] = S(c.r[2], c.r[3], c.z1);
    // It shows from where it leaves the roof.
    const bl = sp.blocks[0];
    const rf = bl.roof;
    const cx = (c.r[0] + c.r[2]) / 2;
    let zRoof = bl.h + rf.rise;
    if (rf.axis === 'y')
      zRoof =
        bl.h +
        rf.rise *
          (1 -
            Math.abs(cx - (bl.r[0] + bl.r[2]) / 2) / ((bl.r[2] - bl.r[0]) / 2));
    else
      zRoof =
        bl.h +
        rf.rise *
          (1 -
            Math.abs(c.r[3] - (bl.r[1] + bl.r[3]) / 2) /
              ((bl.r[3] - bl.r[1]) / 2));
    const [, Yb] = S(cx, c.r[3], zRoof - 2);
    for (let X = fl(Xa); X < Xb; X++)
      for (let Y = fl(Yt); Y < Yb; Y++) {
        const col = stonePx(X - Xa, Yb - Y, ramp, seed + 3, false);
        put(X, Y, Y > Yb - 2 ? shadeHue(col, 0.7, st.hue) : col);
      }
    // The top of the chimney, seen from above.
    const [, Ytop] = S(cx, c.r[1], c.z1);
    stamp(put, CHIMCAP, Xa - 1, Math.min(Ytop, Yt - 4), c.tone, {
      w: Xb - Xa + 2,
      h: Math.max(4, Yt - Ytop + 2),
    });
  }

  function paintDeck() {
    const dk = sp.deck!;
    const [a, b, c, d] = dk.r;
    const ramp = R(dk.tone),
      dark = R('woodDark');
    const [Xa, Yfront] = S(a, d, 0);
    const [Xc] = S(c, d, 0);
    const [, Yft] = S(a, d, dk.h);
    const [, Ybt] = S(a, b, dk.h);
    // Top boards.
    for (let Y = fl(Ybt); Y < Yft; Y++)
      for (let X = fl(Xa); X < Xc; X++) {
        const v = Yft - Y - 1;
        const row = fl(v / 4);
        put(
          X,
          Y,
          tilePx(
            TILES.plank,
            X + h2(row, seed) * 24,
            3 - wrap(fl(v), 4),
            ramp,
            fl((X + h2(row, seed) * 24) / 24),
            row,
            seed,
          ),
        );
      }
    // Skirt: dark slats.
    for (let Y = fl(Yft); Y < Yfront; Y++)
      for (let X = fl(Xa); X < Xc; X++)
        put(
          X,
          Y,
          Y < Yft + 1 ? ramp[4] : sprPx(TILES.slats, wrap(X, 5), 0, dark),
        );
    // Rails along the open sides; a gap at the steps.
    if (!dk.rail.length) return;
    const gap = sp.steps ? [sp.steps.r[0], sp.steps.r[2]] : null;
    const railZ = dk.h + 9;
    if (dk.rail.includes('S')) {
      const [, Yr] = S(a, d, railZ);
      const n = Math.max(1, Math.round((c - a) / 14));
      for (let i = 0; i <= n; i++) {
        const x = a + ((c - a) * i) / n;
        if (gap && x > gap[0] - 1 && x < gap[1] + 1) continue;
        const [X] = S(x, d, 0);
        for (let Y = fl(Yr); Y < Yft; Y++) {
          put(X - 1, Y, ramp[4]);
          put(X, Y, ramp[2]);
        }
      }
      for (let X = fl(Xa); X < Xc; X++) {
        const x = X / kx;
        if (gap && x > gap[0] && x < gap[1]) continue;
        put(X, Yr, ramp[4]);
        put(X, Yr + 1, ramp[2]);
      }
    }
    for (const side of ['E', 'W'] as const)
      if (dk.rail.includes(side)) {
        const x = side === 'W' ? a : c - 1;
        const [X, Yb2] = S(x, b, railZ);
        const [, Yf2] = S(x, d, railZ);
        for (let Y = fl(Yb2); Y < Yf2 + 9 * kz; Y++)
          put(X, Y, Y < Yf2 ? ramp[3] : ramp[2]);
      }
  }

  function paintSteps() {
    const s = sp.steps!;
    const ramp = R(s.tone),
      dark = R('woodDark');
    const vert = s.side === 'S';
    if (!vert) return; // side steps are hidden behind the deck in this view
    const run = (s.r[3] - s.r[1]) / s.n;
    for (let i = 0; i < s.n; i++) {
      const h = (s.h * (s.n - i)) / (s.n + 1);
      const yb = s.r[1] + i * run,
        yf = yb + run;
      const [Xa, Yt] = S(s.r[0], yb, h);
      const [Xc, Yf] = S(s.r[2], yf, h);
      const [, Yg] = S(s.r[0], yf, 0);
      for (let X = fl(Xa); X < Xc; X++) {
        for (let Y = fl(Yt); Y < Yf; Y++)
          put(X, Y, Y < Yt + 1 ? ramp[4] : ramp[3]);
        for (let Y = fl(Yf); Y < Yg; Y++)
          put(X, Y, Y < Yf + 1 ? ramp[2] : dark[2]);
      }
    }
  }
}

export type { BaseKey };
