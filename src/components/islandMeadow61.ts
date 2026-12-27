// The farmhouse ground sample as it was at round 6.1, kept unchanged as
// the version to fall back to (development only: chosen in the design
// panel). Round 6.2 works on islandMeadow.ts. Original pixel work, built
// on the principles of the farm-game reference shots, never their pixels:
//   - Grass is drawn as blades and leafy clumps placed one by one from a
//     hash of their position: no tile, so nothing repeats. It grows at
//     three levels: short and sunny in the open and beside paths, an
//     ordinary lawn, and lush dark clumps in hollows and under the eaves.
//     Where lush grass begins, the border is the outline of its clumps,
//     not a dither. Tall tufts stand on top as small outlined sprites.
//   - Earth is warm and quiet: large soft changes of tone, a fine grain
//     of single specks, pebbles in small groups. Roads, yards, trodden
//     ground and worn trails each have their own look.
//   - Grass is the higher layer: its edge is a broken fringe of blades
//     (not a regular comb), and it lays a short shadow on the earth below.
//   - The farmhouse has a front yard: layout A keeps the old roads and
//     tidies them; layout B opens the ground in front of the house into
//     one trodden yard the roads run into.
//   - The path from the steps is paved: flagstones, square pavers or a
//     gravel path, each laid stone by stone with joints and light.
//   - Buildings sit on the ground: a narrow contact shadow coloured by
//     what it falls on, lusher grass under the eaves, bare patches at the
//     foot of some walls, a landing at the bottom of the steps.

import { DIRT, DIRT_DARK, DIRT_LIGHT, lawnBand } from './islandGround';
import type { Scheme } from './islandColor';
import type { YardInput } from './islandYard';

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;
type Rect = [number, number, number, number];
type Pt = { x: number; y: number };
type RGB = [number, number, number];

export type MeadowInput = YardInput & {
  /** Other buildings in the sample: foot rects and a door to reach. */
  extra: { foot: Rect; door: Pt }[];
  /** Objects standing on the ground (the first is the shipping bin):
   * x, y of their foot, radius kept clear. */
  props: [number, number, number][];
  /** A: the old roads, tidied. B: an open trodden yard. */
  layout?: 'A' | 'B';
  /** The path from the steps. */
  paving?: 'stone' | 'brick' | 'gravel';
  /** A colour test, or none for the game's own colours. */
  look?: Scheme | null;
};

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const LAT = (() => {
  const t = new Float32Array(256 * 256);
  for (let i = 0; i < t.length; i++)
    t[i] = hash(i % 256, Math.floor(i / 256) + 4.5);
  return t;
})();
/** Smooth value noise, 0..1. */
function noise(x: number, y: number, cell: number, seed: number) {
  const fx = x / cell + seed * 31.7,
    fy = y / cell + seed * 17.3;
  const gx = Math.floor(fx),
    gy = Math.floor(fy),
    u = fx - gx,
    v = fy - gy;
  const at = (i: number, j: number) => LAT[(i & 255) + (j & 255) * 256];
  const a = at(gx, gy),
    b = at(gx + 1, gy),
    c = at(gx, gy + 1),
    d = at(gx + 1, gy + 1);
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) =>
  (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const rgb = (c: string): RGB => {
  const n = parseInt((c || '#000000').slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, f: number): RGB => [
  a[0] + (b[0] - a[0]) * f,
  a[1] + (b[1] - a[1]) * f,
  a[2] + (b[2] - a[2]) * f,
];

// ---------------------------------------------------------------- stamps
// Hand-drawn marks, root at the bottom. l lit blade, d blade in shade,
// D deep shade at a clump's root, t tip in the sun, m a clump's body.
// The light comes from the upper left.

/** Short grass: small light ticks, sparse. */
const SHORT: string[][] = [['l.l'], ['l', 'd'], ['.l', 'l.'], ['l.', '.l']];
/** The ordinary lawn: chevrons of two or three blades from one root,
 * a little lighter than the ground, leaning either way. */
const NORMAL: string[][] = [
  ['l.l', '.d.'],
  ['l...l', '.l.l.', '..d..'],
  ['l..', '.l.', '.d.'],
  ['..l', '.l.', '.d.'],
  ['l.l.l', '.d.d.'],
  ['l..l', '.ll.', '.d..'],
];
/** Lush grass: the same chevrons, denser, with a deep shade at the root
 * and a sunlit tip now and then. */
const LUSH: string[][] = [
  ['t...t', '.l.l.', '.dld.', '..D..'],
  ['l.l', 'ldl', '.D.'],
  ['t.l.t', '.ldl.', '..D..'],
  ['l...l', 'dl.ld', '.dDd.'],
  ['l.t', '.l.', 'dD.'],
  ['t..', '.l.', '.dl', '.D.'],
];
/** Tall tufts: small sprites with an outline (o), standing on the lawn. */
const TALL: string[][] = [
  [
    '..t...t..',
    '.tl..tl..',
    '.lm.tlm.t',
    'olm.lmmtl',
    'omlmlmmlo',
    'ommmmmmmo',
    '.oDmmmDo.',
    '..ooooo..',
  ],
  ['...t...', '.t.lt..', '.lmlm.t', 'olmmmtl', 'ommlmmo', 'oDmmmDo', '.ooooo.'],
  ['..t..t..', '.tlt.lt.', 'olmlolmo', 'omlmmmmo', 'oDmmmmDo', '.oooooo.'],
];
export const STAMPS = { SHORT, NORMAL, LUSH, TALL };

const T_SHORT = 0.38,
  T_LUSH = 0.68;

// Materials of the ground.
const GRASS = 0,
  ROAD = 1,
  YARD = 2,
  TRAIL = 3,
  PAVE = 4,
  JOINT = 5;

export function makeMeadow(o: MeadowInput) {
  const winter = o.season === 3;
  const layout = o.layout ?? 'B';
  const paving = o.paving ?? 'stone';
  const look = o.look ?? null;
  const r = [0, 1, 2, 3, 4, 5].map((i) => rgb(o.pal[304 + o.season * 6 + i]));
  const dirt = rgb(o.pal[DIRT]),
    dirtL = rgb(o.pal[DIRT_LIGHT]),
    dirtD = rgb(o.pal[DIRT_DARK]);
  // Stone takes a little of the earth it lies in.
  const stone = (look?.stone ?? ['#6c6864', '#a49c8e', '#c0b6a4', '#dcd3c0'])
    .map(rgb)
    .map((c) => (winter ? mix(c, [210, 220, 232], 0.4) : mix(c, dirt, 0.14)));
  // Shadow takes the colour of what it falls on.
  const shadeOn = {
    grass: look ? rgb(look.shadow.grass) : r[0],
    dirt: look ? rgb(look.shadow.dirt) : mix(dirtD, [70, 40, 30], 0.35),
    stone: look ? rgb(look.shadow.stone) : mix(stone[0], [60, 64, 80], 0.3),
  };

  // The three levels of grass, each base / shade / lit / deep / tip.
  type Tones = { b: RGB; d: RGB; l: RGB; D: RGB; t: RGB; m: RGB };
  const lv: Tones[] = [
    {
      b: mix(r[3], r[4], 0.42),
      d: mix(r[3], r[2], 0.25),
      l: mix(r[4], r[5], 0.3),
      D: r[2],
      t: r[5],
      m: mix(r[3], r[4], 0.42),
    },
    {
      b: r[3],
      d: mix(r[2], r[3], 0.4),
      l: mix(r[3], r[4], 0.6),
      D: r[2],
      t: r[4],
      m: r[3],
    },
    {
      b: mix(r[2], r[1], 0.3),
      d: r[1],
      l: mix(r[2], r[3], 0.75),
      D: mix(r[0], r[1], 0.4),
      t: mix(r[3], r[4], 0.5),
      m: r[2],
    },
  ];

  // ---- the area
  const h = o.home;
  const x0 = Math.floor(h.x - 190),
    x1 = Math.ceil(h.x + 240),
    y0 = Math.floor(h.y - 150),
    y1 = Math.ceil(h.y + 130);
  const W = x1 - x0,
    H = y1 - y0,
    F = 30; // the rim where it fades into the island's grass
  const weight = (x: number, y: number) => {
    const d = Math.min(x - x0, x1 - x, y - y0, y1 - y);
    const wob = (noise(x, y, 23, 9) - 0.5) * 18;
    return clamp((d + wob) / F, 0, 1);
  };

  // ---- the plan: how much of each cell (3 px) is bare earth, of which
  // kind, and how much is paved.
  const C = 3;
  const GW = Math.ceil(W / C) + 2,
    GH = Math.ceil(H / C) + 2;
  const cov = new Float32Array(GW * GH);
  const kind = new Uint8Array(GW * GH);
  const pav = new Float32Array(GW * GH);
  const cellOf = (x: number, y: number) =>
    [Math.floor((x - x0) / C), Math.floor((y - y0) / C)] as const;
  const each = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    f: (k: number, d: number) => void,
  ) => {
    const [cx0, cy0] = cellOf(x - rx, y - ry),
      [cx1, cy1] = cellOf(x + rx, y + ry);
    for (let gy = Math.max(0, cy0); gy <= Math.min(GH - 1, cy1); gy++)
      for (let gx = Math.max(0, cx0); gx <= Math.min(GW - 1, cx1); gx++) {
        const px = x0 + gx * C + C / 2,
          py = y0 + gy * C + C / 2;
        const d = Math.hypot((px - x) / rx, (py - y) / ry);
        if (d <= 1) f(gy * GW + gx, d);
      }
  };
  /** Bare earth over a disc: v how solid (1 a road, ~0.6 a worn trail). */
  const earth = (x: number, y: number, rad: number, v: number, k: number) =>
    each(x, y, rad, rad, (i) => {
      if (v > cov[i] + 0.01 || (v >= cov[i] - 0.01 && k === YARD)) {
        cov[i] = Math.max(cov[i], v);
        kind[i] = k;
      }
    });
  const pave = (x: number, y: number, rx: number, ry: number, v: number) =>
    each(x, y, rx, ry, (i) => (pav[i] = Math.max(pav[i], v)));

  // The house and the steps.
  const foot = o.house?.foot ?? [];
  const floors = o.house?.floors ?? [];
  const steps = o.house?.steps ?? { x: h.x, y: h.y + 14 };
  const inRect = (x: number, y: number, f: Rect, pad = 0) =>
    x >= f[0] - pad && x < f[2] + pad && y >= f[1] - pad && y < f[3] + pad;
  const underHouse = (x: number, y: number) =>
    foot.some((f) => inRect(x, y, f)) || floors.some((f) => inRect(x, y, f));
  // The flight of steps: the lowest floor under the door.
  const stepRect = floors
    .filter((f) => steps.x >= f[0] && steps.x < f[2])
    .sort((a, b) => b[3] - a[3])[0];
  const stepY = Math.max(steps.y, stepRect ? stepRect[3] : steps.y);
  const stepW = stepRect ? Math.min(stepRect[2] - stepRect[0], 22) : 16;

  const all = [...foot, ...floors];
  const hz = all.length
    ? [
        Math.min(...all.map((f) => f[0])),
        Math.min(...all.map((f) => f[1])),
        Math.max(...all.map((f) => f[2])),
        Math.max(...all.map((f) => f[3])),
      ]
    : [h.x - 40, h.y - 30, h.x + 40, h.y + 10];
  const Z = [hz[0] - 10, hz[1] - 12, hz[2] + 10, steps.y + 22];
  const Fy = steps.y + 34; // layout A: the line of the road in front
  const inZ = (q: Pt) => q.x > Z[0] && q.x < Z[2] && q.y > Z[1] && q.y < Z[3];
  const nearB = (q: Pt, pad: number) =>
    o.extra.some((b) => inRect(q.x, q.y, b.foot, pad));

  // ---- roads: the old network, split where it runs under a building.
  type RP = Pt & { w: number };
  const inBox = (q: Pt) =>
    q.x > x0 - 30 && q.x < x1 + 30 && q.y > y0 - 30 && q.y < y1 + 30;
  const pieces: RP[][] = [];
  let cur: RP[] = [],
    prev: RP | null = null;
  // Ends that were cut short by a building (not by the edge of the area,
  // nor where two legs of road meet).
  const cuts = new Set<RP>();
  let dropped = false;
  const flush = () => {
    if (cur.length) pieces.push(cur);
    cur = [];
  };
  for (const q of o.road) {
    if (prev && Math.hypot(q.x - prev.x, q.y - prev.y) > 5) {
      flush();
      dropped = false;
    }
    prev = q;
    if (!inBox(q)) {
      flush();
      dropped = false;
      continue;
    }
    if (inZ(q) || nearB(q, 6)) {
      if (cur.length) cuts.add(cur[cur.length - 1]);
      flush();
      dropped = true;
    } else {
      if (dropped && !cur.length) cuts.add(q);
      dropped = false;
      cur.push(q);
    }
  }
  flush();
  const cut = (q: RP) => cuts.has(q);
  const kept = pieces.filter((pc) => {
    const both = cut(pc[0]) && cut(pc[pc.length - 1]);
    return !(both && pc.length < 30);
  });
  const byDoor = (q: Pt) =>
    o.extra.some((b) => Math.hypot(b.door.x - q.x, b.door.y - q.y) < 70);
  // A road that reaches the house from behind is cut back a good way off.
  const gapZ = (q: Pt) =>
    Math.hypot(
      Math.max(Z[0] - q.x, 0, q.x - Z[2]),
      Math.max(Z[1] - q.y, 0, q.y - Z[3]),
    );
  for (const pc of kept) {
    const tail = cut(pc[pc.length - 1]),
      head = cut(pc[0]);
    const end = tail ? pc[pc.length - 1] : head ? pc[0] : null;
    if (!end || end.y >= Z[3] - 6 || byDoor(end)) continue;
    const keep = layout === 'B' ? 40 : 34;
    if (tail) {
      while (pc.length > 1 && gapZ(pc[pc.length - 1]) < keep) pc.pop();
      cuts.add(pc[pc.length - 1]);
    } else {
      while (pc.length > 1 && gapZ(pc[0]) < keep) pc.shift();
      cuts.add(pc[0]);
    }
  }
  const stubs: RP[] = [];
  for (const pc of kept)
    for (const q of [pc[0], pc[pc.length - 1]])
      if (cut(q) && Math.hypot(q.x - steps.x, q.y - steps.y) < 190)
        stubs.push(q);
  const front = stubs.filter((q) => q.y >= Z[3] - 6);
  const J: RP = front.length
    ? front.reduce((a, b) =>
        Math.abs(a.x - steps.x) < Math.abs(b.x - steps.x) ? a : b,
      )
    : { x: steps.x + 36, y: Fy, w: 11 };
  const heading = (e: RP) => {
    const pc = kept.find((k) => k[0] === e || k[k.length - 1] === e)!;
    const tail = pc[pc.length - 1] === e;
    const b = tail
      ? pc[Math.max(0, pc.length - 8)]
      : pc[Math.min(pc.length - 1, 7)];
    const l = Math.hypot(e.x - b.x, e.y - b.y) || 1;
    return { x: (e.x - b.x) / l, y: (e.y - b.y) / l };
  };
  // Points of a cubic curve.
  const cubic = (a: Pt, b: Pt, c: Pt, d: Pt, n = 30) => {
    const out: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t;
      out.push({
        x:
          u * u * u * a.x +
          3 * u * u * t * b.x +
          3 * u * t * t * c.x +
          t ** 3 * d.x,
        y:
          u * u * u * a.y +
          3 * u * u * t * b.y +
          3 * u * t * t * c.y +
          t ** 3 * d.y,
      });
    }
    return out;
  };
  /** Earth along a line of points, every 2 px; half width and solidity
   * may change along it. */
  const along = (
    pts: Pt[],
    half: (t: number) => number,
    v: (t: number) => number,
    k: number,
  ) => {
    let total = 0;
    for (let i = 1; i < pts.length; i++)
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    let s = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        l = Math.hypot(b.x - a.x, b.y - a.y),
        n = Math.max(1, Math.ceil(l / 2));
      for (let j = 0; j < n; j++) {
        const t = (s + (l * j) / n) / (total || 1);
        earth(
          a.x + ((b.x - a.x) * j) / n,
          a.y + ((b.y - a.y) * j) / n,
          half(t),
          v(t),
          k,
        );
      }
      s += l;
    }
  };

  // The roads themselves: the width wanders a little; a main road is
  // wider than a lane, and both narrow as they come near the house.
  const tapers = new Map<RP, number>(); // per point: 1 full, toward 0 fading
  if (layout === 'B')
    for (const pc of kept) {
      // B: a road that stops behind the house thins out and fades into
      // the grass over its last stretch, instead of going round.
      const tail = cut(pc[pc.length - 1]),
        head = cut(pc[0]);
      const end = tail ? pc[pc.length - 1] : head ? pc[0] : null;
      if (!end || end.y >= Z[3] - 6 || byDoor(end)) continue;
      const n = Math.min(pc.length, 26);
      for (let i = 0; i < n; i++)
        tapers.set(tail ? pc[pc.length - 1 - i] : pc[i], i / n);
    }
  kept.forEach((pc) =>
    pc.forEach((q, i) => {
      const t = tapers.get(q) ?? 1;
      const wide = 0.8 + 0.3 * noise(i * 2.3, q.x * 0.01, 9, 3);
      const near = clamp((gapZ(q) - 10) / 50, 0, 1);
      const w = q.w * wide * (0.82 + 0.18 * near) * (0.55 + 0.45 * t);
      earth(q.x, q.y, w + 1, t < 1 ? 0.62 + 0.38 * t : 1, ROAD);
    }),
  );

  const bin = o.props[0];
  const yard = {
    x: steps.x + 17,
    y: stepY + 24,
    rx: 64,
    ry: 25,
  };
  if (layout === 'A') {
    // A: the roads that stop behind the house come round its nearer end
    // as a lane and join the road in front of the porch; a short yard
    // widens where the path from the steps meets it.
    for (const e of stubs) {
      if (front.includes(e) || byDoor(e)) continue;
      const west = e.x < steps.x;
      const cx = west ? Z[0] - 14 : Z[2] + 14;
      const d = heading(e);
      const end = { x: cx + (west ? 30 : -30), y: Fy };
      const c1 = {
        x: west
          ? Math.min(e.x + d.x * 24, cx + 6)
          : Math.max(e.x + d.x * 24, cx - 6),
        y: e.y + d.y * 24,
      };
      const pts = [
        ...cubic(e, c1, { x: cx, y: Fy + 2 }, end),
        { x: (end.x + J.x) / 2, y: Fy + 1 },
        { x: J.x, y: J.y },
      ];
      const w = e.w * 0.62;
      along(
        pts,
        (t) => w * (0.9 + 0.35 * t) + 1,
        () => 1,
        ROAD,
      );
    }
    each(steps.x + 4, Fy - 2, 30, 11, (i, d) => {
      if (d < 0.92 + (hash(i, 3) - 0.5) * 0.16) {
        cov[i] = 1;
        kind[i] = YARD;
      }
    });
  } else {
    // B: one open yard in front of the house, a little to the east where
    // the post road comes in; its border wanders.
    each(yard.x, yard.y, yard.rx + 10, yard.ry + 8, (i) => {
      const gx = i % GW,
        gy = Math.floor(i / GW);
      const px = x0 + gx * C + C / 2,
        py = y0 + gy * C + C / 2;
      const a = Math.atan2((py - yard.y) / yard.ry, (px - yard.x) / yard.rx);
      const rr =
        1 +
        (noise(Math.cos(a) * 40 + 100, Math.sin(a) * 40 + 100, 22, 7) - 0.5) *
          0.36;
      const d = Math.hypot((px - yard.x) / yard.rx, (py - yard.y) / yard.ry);
      if (d < rr) {
        cov[i] = 1;
        kind[i] = YARD;
      }
    });
    // A worn trail from where the road behind the house fades out, round
    // the west gable, toward the yard: walked, never made.
    for (const e of stubs) {
      if (front.includes(e) || byDoor(e) || e.x > steps.x) continue;
      const end = { x: yard.x - yard.rx + 14, y: yard.y + 4 };
      const pts = cubic(
        e,
        { x: Math.min(e.x, Z[0] - 16), y: e.y + 26 },
        { x: Z[0] - 14, y: end.y - 4 },
        end,
      );
      along(
        pts,
        (t) => 3.2 + 1.2 * Math.sin(t * 9),
        (t) => 0.6 - 0.14 * Math.sin(t * Math.PI),
        TRAIL,
      );
    }
  }

  // Each other building (the greenhouse) gets a patch of trodden earth at
  // its door; in B a narrow foot path runs from it to the yard, passing
  // on the house side of the shipping bin; in A a lane to the road.
  for (const b of o.extra) {
    each(b.door.x, b.door.y + 8, 15, 8, (i, d) => {
      if (d < 0.85 + (hash(i, 9) - 0.5) * 0.3) {
        cov[i] = Math.max(cov[i], 1);
        kind[i] = YARD;
      }
    });
    if (layout === 'B') {
      // Down the far side of the bin and the notice board (the house's
      // wing is close on the near side), then into the yard's east lobe.
      const to = { x: yard.x + yard.rx * 0.8, y: yard.y + yard.ry * 0.35 };
      const bx = bin ? bin[0] + bin[2] + 6 : to.x + 30;
      const pts = cubic(
        { x: b.door.x, y: b.door.y + 12 },
        { x: Math.max(b.door.x + 4, bx - 2), y: b.door.y + 40 },
        { x: bx, y: to.y - 8 },
        to,
      );
      along(
        pts,
        (t) => 3.6 + 1.6 * t,
        () => 1,
        YARD,
      );
    } else {
      // To the nearest road in front of the door.
      let best: Pt | null = null,
        bd = 1e9;
      for (const pc of kept)
        for (const q of pc) {
          if (q.y < b.door.y + 10 || underHouse(q.x, q.y)) continue;
          const d = Math.hypot(q.x - b.door.x, (q.y - b.door.y) * 1.2);
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
      if (best) {
        const mid = {
          x: b.door.x,
          y: b.door.y + clamp((best.y - b.door.y) / 2, 8, 20),
        };
        along(
          cubic({ x: b.door.x, y: b.door.y + 8 }, mid, mid, best, 20),
          () => 5,
          () => 1,
          ROAD,
        );
      }
    }
  }

  // The path from the steps.
  const sx0 = steps.x - stepW / 2,
    sx1 = steps.x + stepW / 2;
  if (layout === 'A') {
    // Straight out to the road in front, the steps' own width, and a
    // row into it so the two meet.
    let into = 0;
    for (let y = stepY + 2; y < Fy + 12 && into < 2; y += 2) {
      const [gx, gy] = cellOf(steps.x, y);
      if (
        y > stepY + 10 &&
        gx >= 0 &&
        gy >= 0 &&
        gx < GW &&
        gy < GH &&
        cov[gy * GW + gx] >= 0.99
      )
        into++;
      pave(steps.x, y, stepW / 2 + 1, 2.5, 1);
    }
  } else if (paving === 'brick') {
    // A square apron of pavers at the foot of the steps.
    each(steps.x, stepY + 8, stepW / 2 + 9, 8, (i) => (pav[i] = 1));
  } else {
    // A short run into the yard that ends stone by stone.
    for (let y = stepY + 2; y < stepY + 26; y += 2) {
      const t = (y - stepY) / 26;
      pave(steps.x + t * 4, y, stepW / 2 + 1 + t * 5, 2.5, 1 - t * 0.75);
    }
  }

  // Bare earth at the foot of some walls (rain off the eaves, feet along
  // them), in patches, never a ring; the greenhouse less than the house.
  const walls: Rect[] = [...foot, ...floors, ...o.extra.map((b) => b.foot)];
  for (const [n, f] of [...foot, ...o.extra.map((b) => b.foot)].entries()) {
    const keepOut = n >= foot.length ? 0.72 : 0.6;
    for (let x = f[0] + 4; x < f[2] - 4; x += 6) {
      const v = noise(x, f[3] + n * 50, 13, 12);
      if (v < keepOut || hash(x, n + 2) < 0.35) continue;
      const rad = 2.5 + hash(x, 7.1) * 2.5;
      earth(
        x + (hash(x, 5.3) - 0.5) * 4,
        f[3] + 1 + rad * 0.5,
        rad,
        0.82,
        TRAIL,
      );
    }
  }
  // The shipping bin and the notice board stand on a little worn ground.
  for (const [px, py, pr] of o.props.slice(0, 1).concat(o.props.slice(2)))
    earth(px, py + 2, pr * 0.55, 0.66, TRAIL);

  // Nothing under the buildings.
  for (let gy = 0; gy < GH; gy++)
    for (let gx = 0; gx < GW; gx++) {
      const px = x0 + gx * C + C / 2,
        py = y0 + gy * C + C / 2;
      if (underHouse(px, py) || o.extra.some((b) => inRect(px, py, b.foot))) {
        cov[gy * GW + gx] = 0;
        pav[gy * GW + gx] = 0;
      }
    }

  // ---- per pixel
  const bil = (f: Float32Array, x: number, y: number) => {
    const fx = (x - x0) / C - 0.5,
      fy = (y - y0) / C - 0.5;
    const gx = Math.floor(fx),
      gy = Math.floor(fy),
      u = fx - gx,
      w = fy - gy;
    const at = (i: number, j: number) =>
      i < 0 || j < 0 || i >= GW || j >= GH ? 0 : f[j * GW + i];
    return (
      at(gx, gy) * (1 - u) * (1 - w) +
      at(gx + 1, gy) * u * (1 - w) +
      at(gx, gy + 1) * (1 - u) * w +
      at(gx + 1, gy + 1) * u * w
    );
  };
  const kindAt = (x: number, y: number) => {
    const [gx, gy] = cellOf(x, y);
    return gx < 0 || gy < 0 || gx >= GW || gy >= GH ? 0 : kind[gy * GW + gx];
  };

  // Paving, stone by stone. Each returns a stone id (>= 0), JOINT (-1)
  // for the joint between stones, or -2 for no paving here.
  const pavAt = (x: number, y: number) => bil(pav, x, y);
  const SX = 7,
    SY = 5;
  const seedOf = (i: number, j: number): Pt => ({
    x: i * SX + 1 + hash(i * 1.7, j * 2.9) * (SX - 2),
    y: j * SY + 1 + hash(j * 3.1, i * 1.3) * (SY - 2),
  });
  const seedIn = (p: Pt) =>
    pavAt(p.x, p.y) + (noise(p.x, p.y, 7, 14) - 0.5) * 0.3 > 0.5;
  function flag(x: number, y: number) {
    if (pavAt(x, y) < 0.05) return -2;
    const ci = Math.floor(x / SX),
      cj = Math.floor(y / SY);
    let d1 = 1e9,
      d2 = 1e9,
      id = -2,
      inside = false;
    for (let j = cj - 1; j <= cj + 1; j++)
      for (let i = ci - 1; i <= ci + 1; i++) {
        const s = seedOf(i, j);
        // Stones wider than they are deep: the ground is seen at a slant.
        const d = Math.hypot(x + 0.5 - s.x, (y + 0.5 - s.y) * 1.3);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = j * 4096 + i;
          inside = seedIn(s);
        } else if (d < d2) d2 = d;
      }
    if (!inside || d1 > 5.2) return -2;
    return d2 - d1 < 1.05 ? -1 : id & 0x7fffffff;
  }
  function brick(x: number, y: number) {
    const BH = 5,
      BW = 8;
    const row = Math.floor(y / BH);
    const off = row & 1 ? BW / 2 : 0;
    const col = Math.floor((x + off) / BW);
    const cx = col * BW - off + BW / 2,
      cy = row * BH + BH / 2;
    if (pavAt(cx, cy) < 0.5) return -2;
    const u = x + off - col * BW,
      v = y - row * BH;
    return u === BW - 1 || v === BH - 1
      ? -1
      : (row * 4096 + col + 2048) & 0x7fffffff;
  }
  function pebbly(x: number, y: number) {
    const p = pavAt(x, y) + (noise(x, y, 5, 15) - 0.5) * 0.35;
    return p > 0.5 ? 0 : -2;
  }
  const paveAt =
    paving === 'stone' ? flag : paving === 'brick' ? brick : pebbly;

  // The ground materials, pixel by pixel.
  const mat = new Uint8Array(W * H);
  const sid = new Int32Array(W * H).fill(-2);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = x0 + i,
        y = y0 + j;
      if (underHouse(x, y)) continue;
      const p = paveAt(x, y);
      if (p !== -2) {
        mat[j * W + i] = p === -1 ? JOINT : PAVE;
        sid[j * W + i] = p;
        continue;
      }
      const fd = bil(cov, x, y);
      if (fd < 0.2) continue;
      const k = kindAt(x, y) || ROAD;
      // The edge wobbles, and the grass reaches over it in blades: notches
      // one or two pixels wide, of no fixed spacing, upright on a top or
      // bottom edge and lying along a side edge.
      const rough =
        (noise(x, y, 5, 1) - 0.5) * 0.3 + (noise(x, y, 13, 2) - 0.5) * 0.2;
      const gx = bil(cov, x + 1, y) - bil(cov, x - 1, y),
        gy = bil(cov, x, y + 1) - bil(cov, x, y - 1);
      const teeth =
        Math.abs(gy) > Math.abs(gx)
          ? hash(x, Math.floor(y / 3)) > 0.55
            ? 0.12
            : 0
          : hash(Math.floor(x / 3), y) > 0.55
            ? 0.12
            : 0;
      // A worn trail is broken: grass and earth in small patches.
      const worn = k === TRAIL ? (noise(x, y, 4, 16) - 0.5) * 0.6 : 0;
      if (fd + rough - teeth + worn > 0.5) mat[j * W + i] = k;
    }
  // Tidy: a single pixel of earth or grass alone reads as a mistake.
  for (let j = 1; j < H - 1; j++)
    for (let i = 1; i < W - 1; i++) {
      const k = j * W + i,
        v = mat[k];
      if (v === PAVE || v === JOINT) continue;
      const same = [k - 1, k + 1, k - W, k + W].filter(
        (q) => (mat[q] === GRASS) === (v === GRASS),
      ).length;
      if (same === 0) mat[k] = v === GRASS ? mat[k - 1] || mat[k + 1] : GRASS;
    }
  const M = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? GRASS : mat[j * W + i];
  };
  const S = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? -2 : sid[j * W + i];
  };

  // ---- how lush the grass grows
  const covered = (x: number, y: number) => walls.some((f) => inRect(x, y, f));
  const eave = (x: number, y: number) => {
    let e = 0;
    for (const f of walls) {
      if (x < f[0] - 8 || x >= f[2] + 8) continue;
      const below = y - f[3];
      if (below >= 0 && below < 12) e = Math.max(e, 1 - below / 12);
      if (y >= f[1] - 4 && y < f[3] + 4) {
        const side = Math.min(Math.abs(x - f[0] + 1), Math.abs(x - f[2]));
        if (side < 9) e = Math.max(e, 0.8 * (1 - side / 9));
      }
    }
    return e;
  };
  const Lb = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = x0 + i,
        y = y0 + j;
      let L = noise(x, y, 42, 4) * 0.62 + noise(x, y, 15, 5) * 0.38;
      // Short and sunny beside paths (trodden), lush under the eaves.
      L -= clamp(bil(cov, x, y) * 1.4 + bil(pav, x, y), 0, 0.7) * 0.5;
      L += eave(x, y) * 0.3;
      Lb[j * W + i] = L;
    }
  const Lat = (x: number, y: number) => {
    const i = clamp(x - x0, 0, W - 1),
      j = clamp(y - y0, 0, H - 1);
    return Lb[j * W + i];
  };
  const levelOf = (L: number) => (L < T_SHORT ? 0 : L > T_LUSH ? 2 : 1);

  // ---- the blades, stamped one by one (no tile, so nothing repeats)
  const sb = new Uint8Array(W * H); // 0 none, else the code + 1
  const sl = new Uint8Array(W * H); // the stamp's level
  const CODE: Record<string, number> = { d: 1, l: 2, D: 3, t: 4, m: 5 };
  const stamp = (
    shape: string[],
    x: number,
    y: number,
    flip: boolean,
    l: number,
  ) => {
    const hgt = shape.length,
      wid = shape[0].length;
    for (let j = 0; j < hgt; j++)
      for (let i = 0; i < wid; i++) {
        const ch = shape[j][flip ? wid - 1 - i : i];
        if (ch === '.') continue;
        const px = x + i - (wid >> 1),
          py = y + j - hgt + 1;
        const a = px - x0,
          b = py - y0;
        if (a < 0 || b < 0 || a >= W || b >= H) continue;
        if (mat[b * W + a] !== GRASS || covered(px, py)) continue;
        sb[b * W + a] = CODE[ch] + 1;
        sl[b * W + a] = l;
      }
  };
  const scatter = (
    cw: number,
    ch: number,
    ox: number,
    oy: number,
    pass: number,
  ) => {
    for (let gy = Math.floor((y0 - oy) / ch); gy * ch + oy < y1; gy++)
      for (let gx = Math.floor((x0 - ox) / cw); gx * cw + ox < x1; gx++) {
        const hx = hash(gx * 1.31 + pass * 7.7, gy * 2.17 - pass);
        const x = gx * cw + ox + Math.floor(hash(gx * 3.3, gy + pass * 5) * cw),
          y = gy * ch + oy + Math.floor(hash(gy * 2.7, gx - pass * 3) * ch);
        const l = levelOf(Lat(x, y) + 0.03);
        const skip = l === 0 ? 0.62 : l === 1 ? 0.42 : 0.08;
        if (hx < skip) continue;
        const lib = l === 0 ? SHORT : l === 1 ? NORMAL : LUSH;
        const shape = lib[Math.floor(hash(x * 0.7, y * 1.9) * lib.length)];
        stamp(shape, x, y, l < 2 && hash(y, x) < 0.5, l);
      }
  };
  scatter(5, 4, 0, 0, 0);

  // ---- colour
  const grassAt = (x: number, y: number): RGB => {
    const k = (y - y0) * W + (x - x0);
    const code = sb[k];
    if (code) {
      const T = lv[sl[k]];
      return [T.d, T.l, T.D, T.t, T.m][code - 2];
    }
    // The level's own ground colour. Its border with the next level is
    // notched upright, the way blades stand, not dithered.
    const notch = (hash(x, Math.floor((y + hash(x, 1) * 4) / 4)) - 0.5) * 0.1;
    return lv[levelOf(Lat(x, y) + notch)].b;
  };

  // The earth's tones: large soft changes, warm in the light.
  const earthBase = (x: number, y: number, m: number): RGB => {
    const v = noise(x, y, 36, 6);
    let c = mix(
      mix(dirt, dirtL, clamp((v - 0.5) * 0.5, 0, 0.14)),
      dirtD,
      clamp((0.5 - v) * 0.3, 0, 0.1),
    );
    if (m === YARD) {
      // A yard is lighter where it is walked most, by the door.
      const near = Math.hypot((x - steps.x) / 28, (y - stepY - 10) / 14);
      c = mix(c, mix(dirt, dirtL, 0.25), clamp(1 - near, 0, 1) * 0.5);
    }
    if (m === TRAIL) c = mix(c, dirtD, 0.12);
    return c;
  };
  // Pebbles in small groups: a 2 x 1 or 2 x 2 stone, lit on its top.
  const PEB = 16;
  const pebble = (x: number, y: number, m: number): RGB | null => {
    const cx = Math.floor(x / PEB),
      cy = Math.floor(y / PEB);
    if (hash(cx * 1.3 + 7, cy * 2.1) > (m === YARD ? 0.09 : 0.06)) return null;
    const n = 1 + Math.floor(hash(cx, cy + 9) * 3);
    for (let k = 0; k < n; k++) {
      const px = cx * PEB + 3 + Math.floor(hash(cx + k, cy * 3) * 10),
        py = cy * PEB + 3 + Math.floor(hash(cy + k, cx * 5) * 10);
      const big = hash(px, py) > 0.6;
      if (x < px || x > px + 1 || y < py || y > py + (big ? 2 : 1)) continue;
      const v = y - py;
      if (v === (big ? 2 : 1)) return mix(dirtD, shadeOn.dirt, 0.3);
      return v === 0 && x === px ? stone[3] : v === 0 ? stone[2] : stone[1];
    }
    return null;
  };
  const earthAt = (x: number, y: number, m: number): RGB => {
    const p = m === TRAIL ? null : pebble(x, y, m);
    if (p) return p;
    let c = earthBase(x, y, m);
    // A fine grain of single specks, a few joined on a slant.
    const g = hash(x * 1.37, y * 2.11);
    const g2 = hash((x - 1) * 1.37, (y - 1) * 2.11);
    const dens = m === ROAD ? 0.03 : 0.045;
    if (g < dens || g2 < dens * 0.3) c = mix(c, dirtD, 0.3);
    else if (g > 1 - dens * 0.7) c = mix(c, dirtL, 0.45);
    return c;
  };

  // Paved stones: a tone for each stone, a lit edge to the upper left, a
  // shaded edge to the lower right; joints are earth or grass.
  const stoneAt = (x: number, y: number, id: number): RGB => {
    const t = hash(id * 0.37, 11.3);
    let c = mix(stone[1], stone[2], 0.25 + 0.5 * t);
    if (paving === 'brick') c = mix(c, dirt, 0.12 + 0.12 * hash(id, 2));
    const up = S(x, y - 1) !== id,
      left = S(x - 1, y) !== id,
      down = S(x, y + 1) !== id,
      right = S(x + 1, y) !== id;
    if (down) return mix(stone[0], c, 0.45);
    if (right) return mix(stone[0], c, 0.7);
    if (up) return mix(c, stone[3], 0.7);
    if (left) return mix(c, stone[3], 0.4);
    return hash(x * 2.3, y * 1.7) < 0.04 ? mix(c, stone[0], 0.22) : c;
  };
  const gravelPath = (x: number, y: number): RGB => {
    // A bed of fine grit, greyer than the yard, with whole stones set in
    // it: each has a lit top, a shaded right side and a dark foot.
    const base = mix(mix(earthBase(x, y, YARD), stone[1], 0.3), dirtL, 0.1);
    const cx = Math.floor(x / 5),
      cy = Math.floor(y / 4);
    for (let j = cy - 1; j <= cy; j++)
      for (let i = cx - 1; i <= cx; i++) {
        if (hash(i * 2.9, j * 1.9) < 0.12) continue;
        const wide = 2 + Math.floor(hash(i + 7, j) * 3); // 2..4
        const tall = wide > 2 && hash(j, i + 3) > 0.5 ? 3 : 2;
        const sx = i * 5 + Math.floor(hash(i, j + 4) * (6 - wide)),
          sy = j * 4 + Math.floor(hash(j, i + 4) * (5 - tall));
        const u = x - sx,
          v = y - sy;
        if (u < 0 || u >= wide || v < 0 || v > tall) continue;
        const tint = mix(stone[1], stone[2], hash(i, j));
        if (v === tall)
          return u === 0 || u === wide - 1 ? base : mix(stone[0], base, 0.3);
        if (v === 0) return u === wide - 1 ? tint : mix(tint, stone[3], 0.55);
        return u === wide - 1 ? mix(stone[0], tint, 0.55) : tint;
      }
    // Grit: a speck now and then.
    return hash(x * 1.9, y * 2.7) < 0.08 ? mix(base, stone[0], 0.25) : base;
  };

  // The contact shadow: narrow, close under each wall, darker in the
  // first row; on the sides only a pixel or two.
  const wallShade = (x: number, y: number) => {
    if (covered(x, y)) return 0;
    let s = 0;
    for (const f of walls) {
      if (x < f[0] - 1 || x >= f[2] + 1) continue;
      const below = y - f[3];
      if (below >= 0 && below < 4)
        s = Math.max(s, [0.62, 0.32, 0.13, 0.04][below]);
      if (y >= f[1] && y < f[3] + 1) {
        const side = Math.min(Math.abs(x - f[0] + 1), Math.abs(x - f[2]));
        if (side < 2) s = Math.max(s, [0.34, 0.12][side]);
      }
    }
    // The landing at the foot of the steps.
    if (stepRect && x >= sx0 && x < sx1) {
      const below = y - stepY;
      if (below >= 0 && below < 2) s = Math.max(s, [0.5, 0.2][below]);
    }
    return s;
  };
  // Small objects: a short soft shadow under each one's foot.
  const propShade = (x: number, y: number) => {
    let s = 0;
    for (const [px, py, pr] of o.props) {
      const d = Math.hypot((x - px) / (pr * 0.55), (y - py - 1) / 2.6);
      if (d < 1) s = Math.max(s, 0.38 * (1 - d * d));
    }
    return s;
  };

  function colour(x: number, y: number): RGB {
    const m = M(x, y);
    let c: RGB;
    let under = shadeOn.grass;
    if (m === GRASS) {
      c = grassAt(x, y);
      // Grass over earth: blades fringe its lower edge in shade (broken,
      // not a drawn line); its top edge catches the sun here and there.
      const below = M(x, y + 1),
        above = M(x, y - 1);
      if (below !== GRASS && below !== JOINT && hash(x, 7.7) > 0.22)
        c = mix(c, lv[2].d, 0.55);
      else if (above !== GRASS && above !== JOINT && hash(x, 3.3) > 0.45)
        c = mix(c, lv[0].l, 0.6);
      else if (
        (M(x - 1, y) !== GRASS || M(x + 1, y) !== GRASS) &&
        hash(x, y) > 0.5
      )
        c = mix(c, lv[1].d, 0.5);
    } else if (m === PAVE) {
      const id = S(x, y);
      c = paving === 'gravel' ? gravelPath(x, y) : stoneAt(x, y, id);
      under = shadeOn.stone;
    } else if (m === JOINT) {
      // A joint shows what the stones are laid in: earth in the yard,
      // short dark grass in the lawn.
      c = bil(cov, x, y) > 0.5 ? mix(dirtD, shadeOn.dirt, 0.35) : lv[2].d;
      under = shadeOn.stone;
    } else {
      c = earthAt(x, y, m);
      under = shadeOn.dirt;
      // Grass is the higher layer: a short shadow below it and a little
      // to its right, uneven along its length.
      const up =
        M(x, y - 1) === GRASS ? 0.42 : M(x, y - 2) === GRASS ? 0.16 : 0;
      const left = M(x - 1, y) === GRASS ? 0.2 : 0;
      const sh = Math.max(up, left) * (0.7 + 0.3 * hash(x, 5.1));
      if (sh) c = mix(c, shadeOn.dirt, sh);
    }
    const s = Math.max(wallShade(x, y), propShade(x, y));
    if (s) c = mix(c, under, s);
    return c;
  }

  /** Paint the ground into the terrain canvas (world transform ox, oy). */
  function ground(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    const X0 = Math.max(0, x0 + ox),
      Y0 = Math.max(0, y0 + oy),
      X1 = Math.min(ctx.canvas.width, x1 + ox),
      Y1 = Math.min(ctx.canvas.height, y1 + oy);
    if (X1 <= X0 || Y1 <= Y0) return;
    const img = ctx.getImageData(X0, Y0, X1 - X0, Y1 - Y0),
      d = img.data,
      w = X1 - X0;
    for (let j = 0; j < Y1 - Y0; j++)
      for (let i = 0; i < w; i++) {
        const x = X0 + i - ox,
          y = Y0 + j - oy;
        const wt = weight(x, y);
        if (wt <= 0 || !o.land(x, y) || o.wet(x, y)) continue;
        let c: RGB | null = null;
        if (wt < 1) {
          // The rim: the new grass keeps its blades but its colour eases
          // into the island's own lawn (no dither, which reads as a
          // checkerboard); where the old ground is not grass (a flower, an
          // old road) it stays. Old and new roads are never mixed: the
          // new road simply runs on.
          const k = (j * w + i) * 4;
          const oldGrass = d[k + 1] > d[k] && d[k + 1] > d[k + 2];
          if (M(x, y) === GRASS) {
            if (!oldGrass || wt < bayer(x, y) * 0.3) continue;
            c = mix(r[lawnBand(x, y)], colour(x, y), wt);
          } else if (wt < 0.25) continue;
        }
        c = c ?? colour(x, y);
        const k = (j * w + i) * 4;
        d[k] = c[0];
        d[k + 1] = c[1];
        d[k + 2] = c[2];
      }
    ctx.putImageData(img, X0, Y0);
  }

  // ---- details: tall tufts in the lush grass, where nobody walks and
  // nothing stands; one drift of flowers by the porch. Not everywhere.
  const g = (k: number) => 304 + o.season * 6 + k;
  const clear = (x: number, y: number, rad: number) => {
    for (let v = -rad; v <= rad; v += 3)
      for (let u = -rad; u <= rad; u += 3)
        if (M(x + u, y + v) !== GRASS || underHouse(x + u, y + v)) return false;
    if (
      walls.some(
        (f) =>
          x > f[0] - rad &&
          x < f[2] + rad &&
          y > f[1] - rad &&
          y < f[3] + rad + 4,
      )
    )
      return false;
    return !o.props.some(
      ([px, py, pr]) => Math.hypot(px - x, py - y) < pr + rad,
    );
  };
  const spots: [number, number, number][] = [];
  for (let gy = y0 + 24; gy < y1 - 24; gy += 18)
    for (let gx = x0 + 24; gx < x1 - 24; gx += 22) {
      const x = gx + Math.floor(hash(gx, gy) * 16) - 8,
        y = gy + Math.floor(hash(gy, gx) * 12) - 6;
      const L = Lat(x, y);
      if (L > 0.56 && hash(x * 0.3, y * 0.7) < 0.55 && clear(x, y, 8))
        spots.push([x, y, L]);
    }
  function details(rr: Paint) {
    if (winter) return;
    const tone: Record<string, number> = {
      o: g(0),
      D: g(1),
      m: g(2),
      l: g(3),
      t: g(4),
    };
    for (const [x, y, L] of spots) {
      const n = 1 + Math.floor(hash(x, y + 3) * (L > 0.7 ? 3 : 2));
      for (let i = 0; i < n; i++) {
        const u = x + Math.round((hash(x + i, y) - 0.5) * 12),
          v = y + Math.round((hash(y + i, x) - 0.5) * 6);
        const shape = TALL[Math.floor(hash(u, v) * TALL.length)];
        const hgt = shape.length,
          wid = shape[0].length;
        const flip = hash(v, u) < 0.5;
        // A pixel of shadow on the ground under it, to the right.
        rr(u - (wid >> 1) + 2, v + 1, wid - 3, 1, g(0));
        shape.forEach((row, j) =>
          [...row].forEach((_, k) => {
            const ch = row[flip ? wid - 1 - k : k];
            if (ch === '.') return;
            rr(u - (wid >> 1) + k, v - hgt + 1 + j, 1, 1, tone[ch]);
          }),
        );
      }
    }
    // One drift of a single flower colour by the porch corner, as a
    // gardener would leave it, if there is room.
    if (o.season < 2 && foot.length) {
      const right = Math.max(...foot.map((f) => f[2]));
      const fr = Math.max(...foot.map((f) => f[3]));
      const fx = right - 10,
        fy = fr + 10;
      const petal = o.season === 0 ? 25 : 12;
      for (let i = 0; i < 6; i++) {
        const u = fx + Math.round((hash(i, 3) - 0.5) * 16),
          v = fy + Math.round((hash(3, i) - 0.5) * 6);
        if (M(u, v) !== GRASS || underHouse(u, v)) continue;
        rr(u, v - 2, 1, 3, g(1));
        rr(u - 1, v - 3, 3, 1, petal);
        rr(u, v - 4, 1, 1, petal);
        rr(u, v - 3, 1, 1, 20);
      }
    }
  }

  return {
    variant: 'S' as const,
    box: [x0, y0, x1, y1] as Rect,
    /** Inside the sample: the old scatter stays out. */
    inside: (x: number, y: number) => weight(x, y) > 0.05,
    weight,
    material: M,
    ground,
    details,
  };
}
