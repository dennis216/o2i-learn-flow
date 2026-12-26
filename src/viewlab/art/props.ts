// Props of the art round: the two bridges as 3D solids (schemes A and C),
// and scheme B's hand-drawn props and bridges.
import { furniture, FURNITURE, type Face, type FurnKind } from './furniture';
import {
  h2,
  type Built,
  type Light,
  type Out,
  type PropParams,
  type Proj,
  type Rect,
  type Solid,
} from '@/lib/islandProjection';
import { box6 } from './kit';
import { ashlarMat, fieldStoneMat, SOLID, trimMat } from './materials';
import { R, shadeHue, type BaseKey, type RGBn } from './palette';
import { spr, sprPx, stamp, STONES, TILES, type Spr } from './pixels';
import type { Mat } from '@/lib/islandProjection';

const fl = Math.floor;
const W0 = { grime: 0.3, moss: 0.2, seed: 5 };

// --------------------------------------------------------------------------
// Bridges as solids. Origin: middle of the span, front (south) edge.
// p.w span, p.d width, p.h deck height, p.extra rail height.

export function bridgeWood(p: PropParams, s: number): Out {
  const w = p.w * s,
    d = p.d * s,
    h = p.h * s,
    rh = Math.max(4, p.extra * s);
  const deckTop: Mat = (u, v) => {
    const k = ((u % 4) + 4) % 4;
    const r = R('woodHoney');
    if (k < 1) return r[1];
    return h2(fl(u / 4), 3) < 0.25
      ? r[2]
      : v > d - 1.5 || v < 1
        ? r[2]
        : k < 2
          ? r[4]
          : r[3];
  };
  const beam = trimMat('woodDark');
  const post = trimMat('woodWarm');
  const solids: Solid[] = [
    box6(-w / 2, -d, h - 2.5 * s, w / 2, 0, h, { top: deckTop }, beam, 0),
  ];
  // Piles standing in the water.
  for (const x of [-w / 2 + 14 * s, w / 2 - 14 * s, -w / 6, w / 6])
    for (const y of [-d + 1.5 * s, -1.5 * s])
      solids.push(
        box6(
          x - 1.5 * s,
          y - 1.5 * s,
          0,
          x + 1.5 * s,
          y + 1.5 * s,
          h - 2.5 * s,
          {},
          beam,
          y > -d / 2 ? 1 : 0,
        ),
      );
  // Rails on both sides: posts and a top rail.
  for (const [y, L] of [
    [-d, 0],
    [-2 * s, 1],
  ] as const) {
    const n = Math.max(2, Math.round(w / (12 * s)));
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (w * i) / n;
      solids.push(
        box6(x - 1.2 * s, y, h, x + 1.2 * s, y + 2 * s, h + rh, {}, post, L),
      );
    }
    solids.push(
      box6(
        -w / 2 - 1,
        y,
        h + rh - 2 * s,
        w / 2 + 1,
        y + 2 * s,
        h + rh,
        {},
        post,
        L,
      ),
    );
    solids.push(
      box6(
        -w / 2,
        y + 0.4,
        h + rh * 0.45,
        w / 2,
        y + 1.6 * s,
        h + rh * 0.45 + 1.4 * s,
        {},
        post,
        L,
      ),
    );
  }
  return bridgeOut(solids, w, d, h, [h, h, h], s);
}

export function bridgeStone(p: PropParams, s: number): Out {
  const w = p.w * s,
    d = p.d * s,
    h = p.h * s,
    rh = Math.max(3, p.extra * s * 0.55);
  const R0 = w * 0.3;
  const st = fieldStoneMat('stoneWarm', 7, W0);
  const arch = R('stone');
  const front: Mat = (u, v, pt) => {
    // The arch: dark under the span, voussoirs round it.
    const dx = u - w / 2,
      dz = pt[2] + R0 * 0.4;
    const r = Math.hypot(dx, dz);
    if (r < R0)
      return pt[2] < 1.2 ? 0x2c4658 : r > R0 - 1 ? 0x24242c : 0x34343e;
    if (r < R0 + 4) {
      const a = Math.atan2(dz, dx);
      const k = fl(a / 0.22);
      if (Math.abs(a - (k + 0.5) * 0.22) < 0.05 || r > R0 + 3.2) return arch[1];
      return h2(k, 7) < 0.4 ? arch[4] : arch[3];
    }
    return st(u, v, pt);
  };
  const top: Mat = (u, v) => {
    const k = fl(v / 5),
      uu = u + (k % 2) * 4;
    if (((v % 5) + 5) % 5 < 1 || ((uu % 8) + 8) % 8 < 1) return R('mortar')[3];
    return h2(fl(uu / 8), k) < 0.3 ? R('stone')[3] : R('stone')[4];
  };
  const solids: Solid[] = [];
  const end = 12 * s;
  solids.push(
    box6(
      -w / 2 + end,
      -d,
      0,
      w / 2 - end,
      0,
      h,
      { top, S: shift(front, end), N: shift(front, end) },
      st,
      0,
    ),
  );
  for (const sg of [-1, 1]) {
    const x0 = sg < 0 ? -w / 2 : w / 2 - end;
    solids.push(box6(x0, -d, 0, x0 + end, 0, h * 0.55, { top }, st, 0));
  }
  // Parapets.
  const cap = ashlarMat('stone', 3, W0);
  for (const [y, L] of [
    [-d, 0],
    [-3 * s, 1],
  ] as const) {
    solids.push(
      box6(-w / 2 + end, y, h, w / 2 - end, y + 3 * s, h + rh, {}, cap, L),
    );
    for (const sg of [-1, 1]) {
      const x0 = sg < 0 ? -w / 2 + 2 : w / 2 - end;
      solids.push(
        box6(
          x0,
          y,
          h * 0.55,
          x0 + end - 2,
          y + 3 * s,
          h * 0.55 + rh,
          {},
          cap,
          L,
        ),
      );
    }
  }
  return bridgeOut(solids, w, d, h, [h * 0.55, h, h * 0.55], s);
}

// The middle part's front face spans the whole arch: shift u by `by`.
const shift =
  (m: Mat, by: number): Mat =>
  (u, v, p) =>
    m(u + by, v, p);

function bridgeOut(
  solids: Solid[],
  w: number,
  d: number,
  h: number,
  hs: number[],
  s: number,
): Out {
  const end = 12 * s;
  return {
    solids,
    // The rails block; the deck between them is walkable.
    foot: [
      [-w / 2, -d - 1, w / 2, -d + 2],
      [-w / 2, -3, w / 2, 1],
    ],
    floors: [
      { r: [-w / 2, -d, -w / 2 + end, 0], h: hs[0] },
      { r: [-w / 2 + end, -d, w / 2 - end, 0], h: hs[1] },
      { r: [w / 2 - end, -d, w / 2, 0], h: hs[2] },
    ],
    sorts: [-d + 1, 0],
  };
  void h;
}

// --------------------------------------------------------------------------
// Scheme B: hand-drawn props.

export const PROP_SPR: Record<string, { s: Spr; tone: BaseKey }> = {
  barrel: {
    tone: 'woodWarm',
    s: spr([
      '..00000000..',
      '.0544444450.',
      '054333333450',
      '.0544444450.',
      '0UUUUUUUUUU0',
      '041333333320',
      '041333333320',
      '041333332320',
      '0UUUUUUUUUU0',
      '041333333320',
      '041333233320',
      '041333333320',
      '0UUUUUUUUUU0',
      '.0222222220.',
      '..00000000..',
    ]),
  },
  crate: {
    tone: 'woodHoney',
    s: spr([
      '00000000000000',
      '05555555555550',
      '04444444444440',
      '03333333333330',
      '00000000000000',
      '04333333333120',
      '04233333331320',
      '04323333313320',
      '04332333133320',
      '04333213333320',
      '04333133233320',
      '01111111111110',
      '00000000000000',
    ]),
  },
  table: {
    tone: 'woodWarm',
    s: spr([
      '0000000000000000000000',
      '0555555555555555555550',
      '0444444444444444444440',
      '0433333334333333333340',
      '0111111111111111111110',
      '0444444444444444444440',
      '0333333333333333334330',
      '0000000000000000000000',
      '.02222222222222222220.',
      '.00000000000000000000.',
      '.01................10.',
      '.01................10.',
      '.01................10.',
      '.00................00.',
    ]),
  },
  chair: {
    tone: 'woodWarm',
    s: spr([
      '.0000000.',
      '.0544440.',
      '.0433330.',
      '.0111110.',
      '.0433330.',
      '.0111110.',
      '.0433330.',
      '.01...10.',
      '.01...10.',
      '000000000',
      '055555550',
      '044444440',
      '011111110',
      '.01...10.',
      '.01...10.',
      '.01...10.',
      '.01...10.',
      '.00...00.',
    ]),
  },
  mailbox: {
    tone: 'white',
    s: spr([
      '..00000..',
      '.0555550.',
      '054444450',
      '054444450',
      '0r4444450',
      '0r4444450',
      '0r3333320',
      '.0000000.',
      '...0u0...',
      '...0u0...',
      '...0u0...',
      '...0u0...',
      '...0u0...',
      '...0u0...',
      '..0uuu0..',
      '..00000..',
    ]),
  },
  pot: {
    tone: 'brick',
    s: spr([
      '..e.e.e..',
      '.eEeEeEe.',
      'eEyeEreEe',
      '.EeEeEeE.',
      '000000000',
      '055555550',
      '.0444440.',
      '.0333330.',
      '.0222220.',
      '..00000..',
    ]),
  },
};

/** A Built image from a painter on a small canvas. */
function canvasBuilt(
  w: number,
  h: number,
  ox: number,
  oy: number,
  paint: (put: (x: number, y: number, c: number, L?: number) => void) => void,
  nLayers: number,
  sorts: number[],
  foot: Rect[],
  floors: Built['floors'],
  height: number,
  shadowRect: [number, number, number, number] | null,
  light: Light,
  outline: number,
  hue: number,
  oval = false,
): Built {
  const col = new Int32Array(w * h).fill(-1);
  const lay = new Int8Array(w * h);
  const put = (x: number, y: number, c: number, L = 0) => {
    x = fl(x + ox);
    y = fl(y + oy);
    if (x < 0 || y < 0 || x >= w || y >= h || c < 0) return;
    col[y * w + x] = c;
    lay[y * w + x] = L;
  };
  paint(put);
  const out = new Int32Array(col);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (col[i] < 0) continue;
      if (col[i + w] < 0 || col[i + 1] < 0)
        out[i] = shadeHue(col[i], 1 - 0.45 * outline, hue);
    }
  const shadow = new Uint8ClampedArray(w * h);
  if (shadowRect && light.len > 0) {
    const [a, b, c, d] = shadowRect;
    const mx = (a + c) / 2,
      my = (b + d) / 2,
      rx = (c - a) / 2,
      ry = (d - b) / 2;
    for (let y = fl(b); y < d; y++)
      for (let x = fl(a); x < c; x++) {
        const X = fl(x + ox),
          Y = fl(y + oy);
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        if (!oval) {
          shadow[Y * w + X] = 255;
          continue;
        }
        // Soft oval: dark core, lighter stepped rim.
        const e = ((x + 0.5 - mx) / rx) ** 2 + ((y + 0.5 - my) / ry) ** 2;
        if (e <= 1) shadow[Y * w + X] = e < 0.45 ? 255 : e < 0.8 ? 160 : 80;
      }
  }
  const layers = sorts.slice(0, nLayers).map((sort, L) => {
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      if (out[i] < 0 || lay[i] !== L) continue;
      rgba[i * 4] = (out[i] >> 16) & 255;
      rgba[i * 4 + 1] = (out[i] >> 8) & 255;
      rgba[i * 4 + 2] = out[i] & 255;
      rgba[i * 4 + 3] = 255;
    }
    return { sort, rgba };
  });
  return { w, h, ox, oy, layers, shadow, foot, floors, height };
}

export { FURNITURE, type Face, type FurnKind };
export type PropB =
  | 'barrel'
  | 'crate'
  | 'table'
  | 'chair'
  | 'mailbox'
  | 'pot'
  | 'fence'
  | 'fencePost'
  | 'stonewall'
  | 'stonewallV'
  | 'bridgeWood'
  | 'bridgeStone';

/** Furniture of the second round: rule-drawn pixels, soft oval shadow. */
export function paintFurnB(
  kind: FurnKind,
  face: Face,
  seed: number,
  light: Light,
  outline: number,
  hue: number,
): Built {
  const px = furniture(kind, face, seed);
  const W = px.w + 10,
    H = px.h + 6;
  const ox = Math.ceil(px.w / 2) + 4,
    oy = px.h + 2;
  // Footprint: the width of the piece, as deep as its top face.
  const fw = Math.max(4, px.w - 2),
    fd =
      kind === 'table'
        ? 9
        : kind === 'chair'
          ? 5
          : kind === 'mailbox'
            ? 3
            : Math.max(3, Math.round(px.h * 0.35));
  return canvasBuilt(
    W,
    H,
    ox,
    oy,
    (put) => {
      for (let y = 0; y < px.h; y++)
        for (let x = 0; x < px.w; x++)
          put(x - Math.ceil(px.w / 2), y - px.h + 1, px.col[y * px.w + x]);
    },
    1,
    [0],
    [[-fw / 2, -fd, fw / 2, 0]],
    [],
    px.h,
    [-px.w / 2 - 1, -fd * 0.7 - 1, px.w / 2 + 3, 3],
    light,
    outline,
    hue,
    true,
  );
}

/** Scheme B prop: hand-drawn sprite or hand-painted piece. */
export function paintPropB(
  kind: PropB,
  p: PropParams,
  q: Proj,
  light: Light,
  outline: number,
  hue: number,
): Built {
  const s = p.scale;
  const ang = (light.dir * Math.PI) / 180;
  const shx = Math.cos(ang) * light.len;
  const def = PROP_SPR[kind];
  if (def) {
    const sw = Math.round(def.s.w * s),
      sh = Math.round(def.s.h * s);
    const lean = Math.round(sh * shx * 0.5);
    const W = sw + 12 + Math.abs(lean),
      H = sh + 10;
    const ox = Math.round(sw / 2) + 6,
      oy = sh + 4;
    const fw = p.w * s,
      fd = p.d * s * q.ky;
    return canvasBuilt(
      W,
      H,
      ox,
      oy,
      (put) =>
        stamp((x, y, c) => put(x, y, c), def.s, -sw / 2, -sh + 1, def.tone, {
          w: sw,
          h: sh,
        }),
      1,
      [0],
      [[-fw / 2, -p.d * s, fw / 2, 0]],
      [],
      p.h * s,
      [-sw / 2 + 2, -fd * 0.5, sw / 2 + 2 + lean, 3],
      light,
      outline,
      hue,
    );
  }
  if (kind === 'fence' || kind === 'fencePost')
    return fenceB(p, q, light, kind === 'fencePost', outline, hue);
  if (kind === 'stonewall' || kind === 'stonewallV')
    return wallB(p, q, light, kind === 'stonewallV', outline, hue);
  return bridgeB(kind === 'bridgeStone', p, q, light, outline, hue);
}

function fenceB(
  p: PropParams,
  q: Proj,
  light: Light,
  postOnly: boolean,
  outline: number,
  hue: number,
): Built {
  const s = p.scale,
    h = Math.round(p.h * s * q.kz),
    len = Math.round(p.extra * s);
  const r = R('woodWarm');
  const W = len + 10,
    H = h + 10;
  return canvasBuilt(
    W,
    H,
    4,
    h + 4,
    (put) => {
      // Post: light left edge, rounded top, a dark grain line.
      for (let y = -h; y < 1; y++)
        for (let x = -1; x <= 1; x++) {
          let c = x < 0 ? r[4] : x > 0 ? r[2] : r[3];
          if (y === -h && x !== 0) continue;
          if (y === -h) c = r[4];
          if (x === 0 && (y + h) % 5 === 3) c = r[2];
          put(x, y, c);
        }
      if (postOnly) return;
      for (const z of [0.35, 0.72]) {
        const y = -Math.round(h * z);
        for (let x = 2; x < len - 1; x++) {
          put(x, y - 1, r[4]);
          put(x, y, h2(fl(x / 5), y) < 0.2 ? r[2] : r[3]);
          put(x, y + 1, r[1]);
        }
      }
    },
    1,
    [0],
    postOnly ? [[-2, -2, 2, 1]] : [[-2, -2, len, 1]],
    [],
    p.h * s,
    null,
    light,
    outline,
    hue,
  );
}

function wallB(
  p: PropParams,
  q: Proj,
  light: Light,
  vertical: boolean,
  outline: number,
  hue: number,
): Built {
  const s = p.scale;
  const L = p.w * s,
    T = p.d * s;
  const [w, d] = vertical ? [T, L] : [L, T];
  const h = Math.round(p.h * s * q.kz),
    dd = Math.round(d * q.ky);
  const r = R('stone');
  const W = Math.ceil(w) + 8,
    H = h + dd + 8;
  return canvasBuilt(
    W,
    H,
    Math.ceil(w / 2) + 4,
    h + 4,
    (put) => {
      // Top: flat capstones, seen from above.
      for (let y = -h - dd; y < -h + 1; y++)
        for (let x = -fl(w / 2); x < w / 2; x++) {
          const k = fl((x + 40 + (fl(y / 3) % 2) * 3) / 6);
          const edge =
            (((x + 40 + (fl(y / 3) % 2) * 3) % 6) + 6) % 6 < 1 ||
            (y + 99) % 3 === 0;
          put(x, y, edge ? r[2] : h2(k, y) < 0.4 ? r[4] : r[5]);
        }
      // Face: field stones.
      for (let y = -h + 1; y < 1; y++)
        for (let x = -fl(w / 2); x < w / 2; x++) {
          const z = -y;
          const row = fl(z / 4),
            vy = 3 - (((z % 4) + 4) % 4);
          let xx = -fl(h2(row, 2) * 6) - 40,
            i = 0,
            c = -1;
          while (xx <= x) {
            const st = STONES[fl(h2(i, row + 1) * STONES.length)];
            if (x < xx + st.w) {
              c = sprPx(st, x - xx, vy, r, -1);
              break;
            }
            xx += st.w + 1;
            i++;
          }
          put(x, y, c < 0 ? R('mortar')[1] : c);
        }
    },
    1,
    [0],
    [[-w / 2, -d, w / 2, 0]],
    [],
    p.h * s,
    [-w / 2 + 2, -d * q.ky, w / 2 + 3, 2],
    light,
    outline,
    hue,
  );
}

function bridgeB(
  stone: boolean,
  p: PropParams,
  q: Proj,
  light: Light,
  outline: number,
  hue: number,
): Built {
  const s = p.scale;
  const w = Math.round(p.w * s),
    d = p.d * s,
    h = p.h * s;
  const dd = Math.round(d * q.ky),
    hh = Math.round(h * q.kz),
    rh = Math.round((stone ? 6 : 8) * s * q.kz);
  const W = w + 20,
    H = dd + hh + rh + 34;
  const out = stone ? bridgeStone(p, s) : bridgeWood(p, s);
  const half = fl(w / 2);
  return canvasBuilt(
    W,
    H,
    half + 10,
    hh + rh + 8,
    (put) => {
      const r = stone ? R('stone') : R('woodHoney');
      const dark = stone ? R('stoneWarm') : R('woodDark');
      const water = [0x2a4a62, 0x355a76, 0x4a7896, 0x9cc6da];
      // Stone deck rises to the middle of the span; ends meet the path.
      const end = 14 * s;
      const deckH = (x: number) => {
        if (!stone) return hh;
        const t = Math.min(1, (half - Math.abs(x)) / end);
        return Math.round(hh * (0.5 + 0.5 * Math.sin((t * Math.PI) / 2)));
      };
      for (let x = -half; x < w - half; x++) {
        const top = -deckH(x) - dd;
        // ---- Deck top (layer 0)
        for (let y = top; y < top + dd; y++) {
          const v = y - top; // 0 back .. dd-1 front
          let c: number;
          if (stone) {
            // Setts: small stones in rows, a worn lighter track down the
            // middle where people walk.
            const row = fl(v / 3),
              xx = x + 99 + (row % 2) * 2;
            const joint = v % 3 === 2 || xx % 5 === 0;
            const k = h2(fl(xx / 5), row + 40);
            c = joint ? dark[1] : k < 0.3 ? r[2] : k > 0.85 ? r[4] : r[3];
            if (!joint && Math.abs(v - dd / 2) < dd * 0.22 && k > 0.4) c = r[4];
            if (v === 0 || v === dd - 1) c = dark[2];
          } else {
            // Long boards run along the span, their butt joints staggered,
            // nails over the cross beams, the walked middle paler.
            const row = fl(v / 3),
              k = v % 3;
            const off = fl(h2(row, 5) * 23);
            const seg = fl((x + 99 + off) / 23),
              sx = (((x + 99 + off) % 23) + 23) % 23;
            const tone = h2(seg, row + 5);
            c =
              k === 2 || sx === 0
                ? dark[1]
                : k === 0
                  ? r[4]
                  : tone < 0.25
                    ? r[2]
                    : r[3];
            if (k === 1 && row > 0 && row < fl(dd / 3) - 1 && tone > 0.55)
              c = r[4];
            if (k === 1 && (((x + 99) % 19) + 19) % 19 === 0) c = dark[2];
            if (v === 0) c = dark[3];
          }
          put(x, y, c, 0);
        }
        // ---- Front face, down to the water line (layer 0)
        const ft = -deckH(x);
        for (let y = ft; y < 4; y++) {
          const z = -y;
          let c = -1;
          if (stone) {
            const R0 = w * 0.3,
              zc = -R0 * 0.35;
            const rr = Math.hypot(x, z - zc);
            if (z < 0) {
              // Water at the foot, the arch reflected in it.
              if (rr < R0 + 4) c = (x + y) % 3 === 0 ? water[2] : water[1];
              else c = z > -2 ? dark[1] : -1;
            } else if (rr < R0) {
              // Under the arch: shade above, water seen through below.
              c =
                z < 2
                  ? h2(x >> 1, 3) < 0.3
                    ? water[3]
                    : water[2]
                  : z < 5
                    ? water[0]
                    : 0x24242e;
            } else if (rr < R0 + 4) {
              const a = Math.atan2(z - zc, x);
              const kk = fl(a / 0.2);
              const joint =
                Math.abs(a - (kk + 0.5) * 0.2) < 0.05 || rr > R0 + 3.3;
              const key = Math.abs(a - Math.PI / 2) < 0.1;
              c = joint ? dark[1] : key ? r[5] : h2(kk, 7) < 0.4 ? r[4] : r[3];
            } else if (y < ft + 2) {
              c = y === ft ? r[5] : r[4]; // coping
            } else {
              const row = fl(z / 4),
                vy = 3 - (((z % 4) + 4) % 4);
              let xx = -fl(h2(row, 2) * 6) - 70,
                i = 0;
              c = R('mortar')[2];
              while (xx <= x) {
                const st = STONES[fl(h2(i, row + 3) * STONES.length)];
                if (x < xx + st.w) {
                  const vv = sprPx(st, x - xx, vy, dark);
                  if (vv >= 0) c = vv;
                  break;
                }
                xx += st.w + 1;
                i++;
              }
            }
          } else {
            // Front beam over open water; piles below it.
            if (y < ft + 3)
              c = y === ft ? dark[4] : y === ft + 1 ? dark[3] : dark[2];
            else {
              const piles = [-half + 6, -fl(w / 6), fl(w / 6), w - half - 7];
              const pi = piles.findIndex((px) => Math.abs(x - px) <= 1);
              if (pi >= 0)
                c =
                  y >= 2
                    ? y === 2
                      ? water[3]
                      : water[1]
                    : x < piles[pi]
                      ? dark[3]
                      : dark[1];
              else if (y <= ft + 5) c = y === ft + 3 ? 0x1a242a : 0x22384a; // shade under the deck
            }
          }
          if (c >= 0) put(x, y, c, 0);
        }
      }
      // ---- Rails / parapets: back one with the deck (layer 0), front one
      // over the walker (layer 1).
      for (const [yOff, L] of [
        [-dd, 0],
        [0, 1],
      ] as const) {
        for (let x = -half; x < w - half; x++) {
          const base = -deckH(x) + yOff;
          if (stone) {
            // A low parapet with a coping; taller piers at the ends.
            const pier = Math.abs(x) > half - 4;
            const ph = pier ? rh + 2 : rh;
            for (let k = 0; k < ph; k++) {
              const course =
                k % 3 === 2 || (x + 99 + (fl(k / 3) % 2) * 3) % 6 === 0;
              put(
                x,
                base - k - 1,
                k >= ph - 2
                  ? r[5]
                  : course
                    ? R('mortar')[2]
                    : k < 1
                      ? dark[2]
                      : r[3],
                L,
              );
            }
            put(x, base - ph - 1, r[5], L);
            put(x, base - ph - 2, r[4], L); // coping top, seen from above
          } else {
            // Posts every so often, a top rail and a thin middle rail: the
            // deck stays visible between them.
            const n = Math.max(2, Math.round(w / 19));
            const isPost = Array.from({ length: n + 1 }, (_, i) =>
              Math.round(-half + ((w - 1) * i) / n),
            ).some((px) => Math.abs(px - x) < 1);
            const wd = R('woodWarm');
            if (isPost)
              for (let k = 0; k < rh; k++)
                put(x, base - k - 1, x % 2 ? wd[4] : wd[2], L);
            put(x, base - rh, wd[4], L);
            put(x, base - rh + 1, wd[2], L);
            put(x, base - Math.round(rh * 0.5), wd[3], L);
          }
        }
      }
      // ---- Bridge heads: stones at both ends where the path meets it.
      for (const sx of [-1, 1])
        for (let k = 0; k < 8; k++) {
          const x0 = sx < 0 ? -half - 8 + k : w - half + k;
          const ht = stone ? 3 : 2;
          for (let y = -ht; y < 2; y++)
            if (h2(x0, y + 7) < 0.85 && (k < 6 || y > -1))
              put(
                x0,
                y,
                y === -ht
                  ? R('stone')[4]
                  : (x0 + y) % 4 === 0
                    ? dark[1]
                    : R('stone')[3],
                0,
              );
        }
    },
    2,
    out.sorts,
    out.foot,
    out.floors,
    h + p.extra * s,
    null,
    light,
    outline,
    hue,
  );
}

export type { RGBn, Rect };
export const _unused = { SOLID, TILES };
