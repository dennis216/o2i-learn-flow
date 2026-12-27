// The farmhouse area as one hand-made ground sample (round 6.2; the 6.1
// version is kept unchanged in islandMeadow61.ts to fall back to). Original
// pixel work, built on the principles of the farm-game reference shots,
// never on their pixels:
//   - Grass is drawn as clumps of blades fanned from a root, each placed
//     from a hash of its position: no tile, so nothing repeats. Blades vary
//     in lean, length and number; in lush grass a clump has a dark root and
//     lit tips, so lush ground reads as directional clumps, not as denser
//     dots. Four levels: short, lawn, lush, tall. Tall tufts grow only
//     where nobody mows: wall corners, tree feet, the quiet edges of roads
//     and now and then deep in lush grass.
//   - Colour drifts across the lawn: yellow-green in the sun, blue-green in
//     the shade, never one flat green; an olive band where grass meets
//     earth, and short blades creeping into the earth at its edge.
//   - Earth is golden and quiet. Roads widen into the yard as a funnel,
//     paths taper and thin to trodden grass, and an old track fades as a
//     continuous worn trace in the lawn, never as islands of earth.
//   - The path from the steps is paved with flat, broad flagstones: a full
//     landing at the steps, fewer stones further out, the last sinking into
//     the earth; the stones take a little of the earth's colour.
//   - Buildings sit on the ground: a contact shadow coloured by what it
//     falls on, lusher grass under the eaves (broken, not a ring, and
//     walked short at the doors), grass walked short in patches at the
//     foot of some walls, a landing at the bottom of the steps.
//   - The sample's edge mixes into the island's own ground pixel by pixel.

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

// ---------------------------------------------------------------- blades
// Grass is drawn blade by blade. A clump is a few 1-px blades from one
// root, fanned a little and leaning with the wind of its patch, so a lawn
// has a direction of growth; how many blades, how long, how dark at the
// root follow how lush the grass is there. Light from the upper left: a
// blade leaning left catches more of it than one leaning right.

/** Parts of a blade: shade at the root, body, lit upper half, tip. */
export type Blade = [dx: number, dy: number, part: 0 | 1 | 2 | 3, lean: number];

/** One clump of n blades about len long, leaning (px across per px up). */
export function clump(n: number, len: number, lean: number, seed: number) {
  const px: Blade[] = [];
  const seen = new Set<number>();
  for (let b = 0; b < n; b++) {
    const spread = n === 1 ? 0 : (b / (n - 1) - 0.5) * 2;
    // Blades rise from one root, at most a pixel apart, and fan out as they
    // grow: a tuft, never a row of roots side by side.
    const root = Math.round(spread * 0.6 + (hash(seed, b + 1.5) - 0.5) * 0.8);
    const s = clamp(
      lean + spread * 0.42 + (hash(b + 2.5, seed) - 0.5) * 0.25,
      -0.8,
      0.8,
    );
    const l = Math.max(
      2,
      Math.round(
        len * (0.6 + 0.5 * hash(seed + b, 3.7)) - Math.abs(spread) * 1.2,
      ),
    );
    for (let t = 0; t < l; t++) {
      const dx = root + Math.round(s * t),
        key = dx * 64 - t;
      // Where blades share a pixel near the root, draw it once.
      if (t < 2 && seen.has(key)) continue;
      seen.add(key);
      const part = t === 0 ? 0 : t === l - 1 ? 3 : t >= l / 2 ? 2 : 1;
      px.push([dx, -t, part, s]);
    }
  }
  return px;
}

/** A tall tuft: longer blades, wider at the root, its shaded (right) side
 * edged dark low down: an outline only where the shape needs one. */
export function tallTuft(seed: number, lean: number) {
  const n = 5 + Math.floor(hash(seed, 1.1) * 4);
  const len = 6 + hash(seed, 2.2) * 4;
  const px = clump(n, len, lean, seed);
  // Leaves: two blades doubled at the root, a width of 2 px.
  for (const [dx, dy, part, s] of px.slice())
    if (dy > -2 && part < 2 && hash(dx + seed, dy) < 0.4)
      px.push([dx + (s < 0 ? 1 : -1), dy, 1, s]);
  return px;
}

// The lawn's value (0 sunny and short .. 1 deep and lush) where each band
// of ground colour begins: five small steps, never a jump to dark.
const BANDS = [0.34, 0.52, 0.64, 0.76];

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

  // ---- the area
  const h = o.home;
  const x0 = Math.floor(h.x - 190),
    x1 = Math.ceil(h.x + 240),
    y0 = Math.floor(h.y - 150),
    y1 = Math.ceil(h.y + 130);
  const W = x1 - x0,
    H = y1 - y0,
    F = 40; // the rim where it fades into the island's grass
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
  // Trodden grass: still grass, but short and yellowing, a trace of feet.
  const worn = new Float32Array(GW * GH);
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
  const wear = (x: number, y: number, rx: number, ry: number, v: number) =>
    each(x, y, rx, ry, (i, d) => {
      worn[i] = Math.max(worn[i], v * clamp((1 - d) * 2.2, 0, 1));
    });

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
      // Where a road fades out it turns into a trodden trace in the grass,
      // one continuous track, not patches of earth.
      if (t > 0.45) earth(q.x, q.y, w + 1, t < 1 ? 0.72 + 0.28 * t : 1, ROAD);
      if (t < 1) wear(q.x, q.y, w + 4, (w + 4) * 0.8, 0.95 - 0.35 * t);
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
      // The border wanders at two scales: broad lobes and small bays.
      const rr =
        1 +
        (noise(Math.cos(a) * 40 + 100, Math.sin(a) * 40 + 100, 22, 7) - 0.5) *
          0.3 +
        (noise(px, py, 9, 31) - 0.5) * 0.24;
      const d = Math.hypot((px - yard.x) / yard.rx, (py - yard.y) / yard.ry);
      if (d < rr) {
        cov[i] = 1;
        kind[i] = YARD;
      } else if (d < rr + 0.3)
        // Round it the grass is walked short: a wide, soft margin.
        worn[i] = Math.max(worn[i], 0.85 * (1 - (d - rr) / 0.3));
    });
    // Roads open out as they come into the yard, like a funnel.
    for (const pc of kept)
      for (const q of pc) {
        const d = Math.hypot(
          (q.x - yard.x) / yard.rx,
          (q.y - yard.y) / yard.ry,
        );
        if (d < 2.1 && d > 0.6)
          earth(q.x, q.y, q.w + 1 + (2.1 - d) * 4.5, 1, ROAD);
      }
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
      // A trace of feet in the grass, low and continuous.
      for (const q of pts)
        wear(q.x, q.y, 5, 4, 0.58 - 0.18 * Math.sin((q.y - e.y) / 9));
    }
  }

  // Each other building (the greenhouse) gets a patch of trodden earth at
  // its door; in B a narrow foot path runs from it to the yard, passing
  // on the house side of the shipping bin; in A a lane to the road.
  for (const b of o.extra) {
    // Trodden ground at the door, wider than the door, its edge uneven;
    // the grass round it walked short.
    each(b.door.x + 2, b.door.y + 10, 21, 10, (i, d) => {
      const gx = i % GW,
        gy = Math.floor(i / GW);
      const v = noise(x0 + gx * C, y0 + gy * C, 8, 33);
      if (d < 0.7 + (v - 0.5) * 0.5) {
        cov[i] = Math.max(cov[i], 1);
        kind[i] = YARD;
      }
    });
    wear(b.door.x + 2, b.door.y + 12, 34, 17, 0.8);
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
      // Wider where it leaves the door and where it meets the yard, a
      // narrow foot path between; the grass beside it walked short.
      const half = (t: number) => 4.4 - 1.6 * Math.sin(t * Math.PI) + 0.8 * t;
      along(pts, half, () => 1, YARD);
      for (const [i, q] of pts.entries())
        wear(
          q.x,
          q.y,
          half(i / pts.length) + 6,
          half(i / pts.length) + 5,
          0.75,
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
  } else if (paving === 'stone') {
    // A whole, flat landing under the steps, then a run into the yard
    // that thins out stone by stone and sinks into the earth.
    for (let y = stepY + 1; y < stepY + 9; y += 2)
      pave(steps.x, y, stepW / 2 + 3, 2.5, 1);
    for (let y = stepY + 9; y < stepY + 34; y += 2) {
      const t = (y - stepY - 9) / 25;
      pave(steps.x + t * 5, y, stepW / 2 + 2 + t * 6, 2.5, 0.9 - t * 0.72);
    }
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
  // At the foot of some walls the grass is walked short (feet along the
  // wall, rain off the eaves): in patches, never a ring, never a square of
  // bare earth; the greenhouse less than the house.
  for (const [n, f] of [...foot, ...o.extra.map((b) => b.foot)].entries()) {
    const keepOut = n >= foot.length ? 0.66 : 0.56;
    for (let x = f[0] + 3; x < f[2] - 3; x += 5) {
      const v = noise(x, f[3] + n * 50, 13, 12);
      if (v < keepOut || hash(x, n + 2) < 0.3) continue;
      wear(
        x + (hash(x, 5.3) - 0.5) * 4,
        f[3] + 2,
        6 + hash(x, 7.1) * 4,
        3.5,
        0.8,
      );
    }
  }
  // Only the shipping bin, used every day, stands on worn earth; the
  // others on grass walked short.
  for (const [k, [px, py, pr]] of o.props.entries())
    if (k === 0) earth(px, py + 2, pr * 0.5, 0.66, TRAIL);
    else wear(px, py + 2, pr * 0.9, pr * 0.5, 0.7);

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
  // The plan's fields at each pixel, interpolated once (they are read many
  // times a pixel).
  const perPx = (f: Float32Array) => {
    const out = new Float32Array(W * H);
    for (let j = 0; j < H; j++) {
      const fy = j / C - 0.5,
        gy = Math.floor(fy),
        w = fy - gy;
      for (let i = 0; i < W; i++) {
        const fx = i / C - 0.5,
          gx = Math.floor(fx),
          u = fx - gx;
        const a00 = gx >= 0 && gy >= 0 ? f[gy * GW + gx] : 0,
          a10 = gx + 1 < GW && gy >= 0 ? f[gy * GW + gx + 1] : 0,
          a01 = gx >= 0 && gy + 1 < GH ? f[(gy + 1) * GW + gx] : 0,
          a11 = gx + 1 < GW && gy + 1 < GH ? f[(gy + 1) * GW + gx + 1] : 0;
        out[j * W + i] =
          a00 * (1 - u) * (1 - w) +
          a10 * u * (1 - w) +
          a01 * (1 - u) * w +
          a11 * u * w;
      }
    }
    return (x: number, y: number) => {
      const i = x - x0,
        j = y - y0;
      return i >= 0 &&
        j >= 0 &&
        i < W &&
        j < H &&
        (x | 0) === x &&
        (y | 0) === y
        ? out[j * W + i]
        : bil(f, x, y);
    };
  };
  const covAt = perPx(cov),
    wornAt = perPx(worn);

  // Paving, stone by stone. Each returns a stone id (>= 0), JOINT (-1)
  // for the joint between stones, or -2 for no paving here.
  const pavAt = perPx(pav);
  // Flagstones: broad and shallow (the ground is seen at a slant), laid
  // flat into the earth.
  const SX = 9,
    SY = 6;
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
        const d = Math.hypot(x + 0.5 - s.x, (y + 0.5 - s.y) * 1.45);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = j * 4096 + i;
          inside = seedIn(s);
        } else if (d < d2) d2 = d;
      }
    if (!inside || d1 > 6.4) return -2;
    return d2 - d1 < 1 ? -1 : id & 0x7fffffff;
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
      const fd = covAt(x, y);
      if (fd < 0.2) continue;
      const k = kindAt(x, y) || ROAD;
      // The edge wobbles, and the grass reaches over it in blades: notches
      // one or two pixels wide, of no fixed spacing, upright on a top or
      // bottom edge and lying along a side edge.
      const rough =
        (noise(x, y, 5, 1) - 0.5) * 0.3 + (noise(x, y, 13, 2) - 0.5) * 0.2;
      const gx = covAt(x + 1, y) - covAt(x - 1, y),
        gy = covAt(x, y + 1) - covAt(x, y - 1);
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

  // ---- how far each earth pixel lies from the grass (0 on grass), for
  // the olive band at the edge and the short grass that creeps onto it.
  const dist = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) dist[k] = mat[k] === GRASS ? 0 : 9;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (i) dist[k] = Math.min(dist[k], dist[k - 1] + 1);
      if (j) dist[k] = Math.min(dist[k], dist[k - W] + 1);
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      const k = j * W + i;
      if (i < W - 1) dist[k] = Math.min(dist[k], dist[k + 1] + 1);
      if (j < H - 1) dist[k] = Math.min(dist[k], dist[k + W] + 1);
    }
  const D = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? 0 : dist[j * W + i];
  };

  // ---- how lush the grass grows
  // Under a wall: worked out once, as a mask (it is asked for every blade).
  const wallMask = new Uint8Array(W * H);
  for (const f of walls)
    for (let y = Math.max(y0, Math.ceil(f[1])); y < Math.min(y1, f[3]); y++)
      for (let x = Math.max(x0, Math.ceil(f[0])); x < Math.min(x1, f[2]); x++)
        wallMask[(y - y0) * W + (x - x0)] = 1;
  const covered = (x: number, y: number) => {
    const i = x - x0,
      j = y - y0;
    return i >= 0 && j >= 0 && i < W && j < H
      ? wallMask[j * W + i] === 1
      : walls.some((f) => inRect(x, y, f));
  };
  // Under the eaves the grass is shaded and grows lush, but not as an even
  // ring: it comes and goes along a wall, and stays short where people
  // walk in and out (by the steps, by the greenhouse door).
  const doors = [{ x: steps.x, y: stepY }, ...o.extra.map((b) => b.door)];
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
    if (!e) return 0;
    const along = 0.45 + 0.75 * noise(x, y, 11, 26);
    const walked = Math.min(
      ...doors.map((d) =>
        clamp(Math.hypot((x - d.x) / 26, (y - d.y) / 18) - 0.4, 0, 1),
      ),
    );
    return e * along * walked;
  };
  const Lb = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = x0 + i,
        y = y0 + j;
      let L =
        0.5 +
        (noise(x, y, 46, 4) * 0.78 + noise(x, y, 19, 5) * 0.22 - 0.5) * 1.5;
      // Short and sunny beside paths (trodden), lush under the eaves and
      // round the foot of a tree, where nobody mows.
      L -= clamp(covAt(x, y) * 1.4 + pavAt(x, y), 0, 0.7) * 0.5;
      L -= wornAt(x, y) * 0.55;
      L += eave(x, y) * 0.32;
      Lb[j * W + i] = L;
    }
  const Lat = (x: number, y: number) => {
    const i = clamp(x - x0, 0, W - 1),
      j = clamp(y - y0, 0, H - 1);
    return Lb[j * W + i];
  };

  // The ground colour under the blades: five small steps of value, and
  // the hue turns with them, yellow-green in the sun, blue-green in the
  // shade; large soft patches lean one way or the other.
  const drift = look?.drift
    ? look.drift.map(rgb)
    : [mix(r[4], [196, 200, 92], 0.25), mix(r[2], [36, 112, 88], 0.25)];
  const edgeC: RGB = look?.edge
    ? rgb(look.edge)
    : mix(mix(r[3], dirt, 0.4), [140, 146, 52], 0.3);
  const band = [
    mix(r[3], r[4], 0.45),
    mix(r[3], r[4], 0.12),
    mix(r[3], r[2], 0.4),
    mix(r[2], r[3], 0.15),
    mix(r[2], r[1], 0.35),
  ];
  const bandOf = (L: number) => {
    let b = 0;
    while (b < 4 && L >= BANDS[b]) b++;
    return b;
  };
  const tint = (c: RGB, x: number, y: number, L: number): RGB => {
    const sun =
      clamp((noise(x, y, 52, 23) - 0.4) * 2.2, 0, 1) *
      clamp(1.15 - L * 1.3, 0, 1);
    const shade = clamp((L - 0.56) * 2.4, 0, 1);
    return mix(mix(c, drift[0], sun * 0.5), drift[1], shade * 0.34);
  };
  const wornC = mix(band[0], edgeC, 0.32);

  // ---- the blades, clump by clump (no tile, so nothing repeats). Clumps
  // are laid from the back row to the front, so nearer blades overlap.
  const bl = new Uint8Array(W * H * 3);
  const has = new Uint8Array(W * H);
  type Root = { x: number; y: number; L: number; creep: boolean };
  /** Clumps on the grid cells within a box, then laid back to front. */
  const sow = (bx0: number, by0: number, bx1: number, by1: number) => {
    const roots: Root[] = [];
    // One clump to a cell of 6 x 4 at most, so clumps stand apart with
    // ground between them: a blade reads as a shape only with space round it.
    for (let gy = Math.floor(by0 / 5); gy * 5 < by1; gy++)
      for (let gx = Math.floor(bx0 / 7); gx * 7 < bx1; gx++) {
        const x = gx * 7 + Math.floor(hash(gx * 3.3, gy + 5) * 7),
          y = gy * 5 + Math.floor(hash(gy * 2.7, gx - 3) * 5);
        const m = M(x, y);
        const d = D(x, y);
        // Short grass creeps a few pixels onto the earth at its edge.
        const creep =
          m !== GRASS && m !== PAVE && m !== JOINT && d > 0 && d < 5;
        if (m !== GRASS && !creep) continue;
        if (covered(x, y) || underHouse(x, y)) continue;
        const L = creep ? 0.1 : Lat(x, y);
        // How many clumps: few in short grass, the lawn sparse, lush dense.
        const p = creep
          ? 0.5 * (1 - d / 5)
          : L < BANDS[0]
            ? 0.2
            : L < BANDS[1]
              ? 0.36
              : L < BANDS[2]
                ? 0.46
                : L < BANDS[3]
                  ? 0.62
                  : 0.78;
        if (hash(gx * 1.31, gy * 2.17) > p) continue;
        roots.push({ x, y, L, creep });
      }
    roots.sort((a, b) => a.y - b.y);
    for (const q of roots) lay(q);
  };
  const lay = (q: Root) => {
    const { x, y, L } = q;
    const lush = clamp((L - 0.4) / 0.45, 0, 1);
    const n = q.creep
      ? 1 + +(hash(x, y) > 0.5)
      : 3 + Math.round(lush * 2 + hash(x, y + 1) * 1.2);
    const len = q.creep ? 2.2 : 4.2 + lush * 2.4 + hash(y, x) * 1.6;
    // The wind of the patch: neighbouring clumps lean the same way.
    const lean =
      (noise(x, y, 64, 21) - 0.5) * 0.8 + (hash(x * 2.1, y) - 0.5) * 0.2;
    const B = tint(band[bandOf(L)], x, y, L);
    // A blade reads as a shape when it is one stroke of one tone. In the
    // lawn: strokes a step darker than the ground. In lush grass, which
    // lies darker: a dark root, and the blade rising lighter out of it,
    // its tip catching the sun if it leans toward the light.
    let tone: (part: number, s: number) => RGB;
    if (q.creep) {
      const c = [mix(edgeC, r[2], 0.35), mix(edgeC, r[3], 0.45)];
      tone = (part) => c[part >= 2 ? 1 : 0];
    } else if (lush < 0.45) {
      // One tone for the whole blade, a clear step darker than the ground;
      // a few clumps in the sun light at the tips instead.
      // Blades leaning to the light (left) catch it; the others, and the
      // root, are a clear step darker than the ground: a clump has a lit
      // and a shaded side, and so a shape.
      const dk = mix(B, mix(r[1], r[2], 0.5), 0.55 + 0.2 * lush),
        lit = mix(B, r[4], 0.5);
      tone = (part, s) => (part >= 2 && s < -0.12 ? lit : dk);
    } else {
      // Lush: the clump is a dark fan (its blades shade each other), its
      // tips lit where they lean toward the light.
      const body = mix(B, mix(r[1], r[0], 0.35), 0.5),
        up = mix(B, r[3], 0.45),
        tip = mix(B, r[4], 0.55);
      tone = (part, s) =>
        part === 3 && s < 0.25 ? tip : part === 2 && s < -0.25 ? up : body;
    }
    for (const [dx, dy, part, s] of clump(n, len, lean, x * 7 + y * 13)) {
      const px = x + dx,
        py = y + dy;
      const a = px - x0,
        b = py - y0;
      if (a < 0 || b < 0 || a >= W || b >= H) continue;
      const m = mat[b * W + a];
      if (m === PAVE || m === JOINT || covered(px, py)) continue;
      if (m !== GRASS && !q.creep) continue;
      const c = tone(part, s);
      const k = b * W + a;
      bl[k * 3] = c[0];
      bl[k * 3 + 1] = c[1];
      bl[k * 3 + 2] = c[2];
      has[k] = 1;
    }
  };
  sow(x0, y0, x1, y1);

  // ---- colour
  const grassAt = (x: number, y: number): RGB => {
    const k = (y - y0) * W + (x - x0);
    let c: RGB;
    if (has[k]) c = [bl[k * 3], bl[k * 3 + 1], bl[k * 3 + 2]];
    else {
      // The band's own ground colour. Where two bands meet the border is
      // notched upright, the way blades stand, not dithered.
      const notch =
        (hash(x, Math.floor((y + hash(x, 1) * 5) / 5)) - 0.5) * 0.05;
      const L = Lat(x, y);
      c = tint(band[bandOf(L + notch)], x, y, L);
    }
    // Trodden grass: short, a little yellow, now and then a speck of earth.
    const w = wornAt(x, y);
    if (w > 0.05) {
      c = mix(c, wornC, clamp(w, 0, 1) * 0.6);
      if (w > 0.6 && hash(x * 1.7, y * 2.3) < 0.018 * w)
        c = mix(wornC, dirt, 0.55);
    }
    return c;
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
    if (paving === 'stone') {
      // Flat stones: one broad top face, the earth's warmth in it (more
      // where the run thins out and the stones sink), a faint lit lip to
      // the upper left, a faint shaded one below: no thickness.
      const sunk = clamp((0.85 - pavAt(x, y)) * 1.4, 0, 0.5);
      c = mix(c, dirt, 0.12 + 0.08 * hash(id, 5) + sunk * 0.5);
      if (sunk > 0.2 && hash(x * 1.3, y * 2.9) < sunk * 0.25)
        return mix(dirt, dirtD, 0.25);
      const up = S(x, y - 1) !== id,
        left = S(x - 1, y) !== id,
        down = S(x, y + 1) !== id,
        right = S(x + 1, y) !== id;
      if (down) return mix(c, stone[0], 0.2);
      if (up) return mix(c, stone[3], 0.38);
      if (left) return mix(c, stone[3], 0.16);
      if (right) return mix(c, stone[0], 0.08);
      // A worn, mottled top, never speckled.
      return mix(c, stone[0], (noise(x, y, 3, id % 97) - 0.5) * 0.14 + 0.04);
    }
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

  const edgeLit = mix(band[0], edgeC, 0.45),
    fringe = mix(r[1], r[2], 0.5);
  function colour(x: number, y: number): RGB {
    const m = M(x, y);
    let c: RGB;
    let under = shadeOn.grass;
    if (m === GRASS) {
      c = grassAt(x, y);
      // Grass over earth: it is the higher layer, so its lower edge is a
      // broken fringe of shaded blades; its top edge, where earth lies
      // above, is short and sunlit, olive where it is thin.
      const below = M(x, y + 1),
        above = M(x, y - 1);
      const earthy = (v: number) => v !== GRASS && v !== JOINT;
      if (earthy(below) && hash(x, 7.7) > 0.3) c = mix(c, fringe, 0.42);
      else if (earthy(above) && hash(x, 3.3) > 0.35) c = mix(c, edgeLit, 0.5);
      else if (
        (earthy(M(x - 1, y)) || earthy(M(x + 1, y))) &&
        hash(x, y) > 0.45
      )
        c = mix(c, edgeC, 0.3);
    } else if (m === PAVE) {
      const id = S(x, y);
      c = paving === 'gravel' ? gravelPath(x, y) : stoneAt(x, y, id);
      under = shadeOn.stone;
    } else if (m === JOINT) {
      // A joint shows what the stones are laid in: earth in the yard,
      // short dark grass in the lawn.
      c =
        covAt(x, y) > 0.5
          ? mix(dirtD, shadeOn.dirt, 0.3)
          : mix(band[3], r[1], 0.4);
      under = shadeOn.stone;
    } else {
      const k = (y - y0) * W + (x - x0);
      under = shadeOn.dirt;
      if (has[k]) c = [bl[k * 3], bl[k * 3 + 1], bl[k * 3 + 2]];
      else {
        c = earthAt(x, y, m);
        // Where earth meets grass it is olive for a pixel or three, wider
        // in some places than others: the two colours never simply touch.
        const d = D(x, y);
        if (d < 4) {
          const f = [0, 0.34, 0.17, 0.07][d] * (0.6 + 0.8 * noise(x, y, 9, 27));
          c = mix(c, edgeC, f);
        }
        // Grass is the higher layer: a short shadow below it and a little
        // to its right, uneven along its length.
        const up =
          M(x, y - 1) === GRASS ? 0.36 : M(x, y - 2) === GRASS ? 0.13 : 0;
        const left = M(x - 1, y) === GRASS ? 0.16 : 0;
        const sh = Math.max(up, left) * (0.7 + 0.3 * hash(x, 5.1));
        if (sh) c = mix(c, shadeOn.dirt, sh);
      }
    }
    const s = Math.max(wallShade(x, y), propShade(x, y));
    if (s) c = mix(c, under, s);
    return c;
  }

  /** Paint the ground into the terrain canvas (world transform ox, oy). */
  function ground(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    clip: Rect = [x0, y0, x1, y1],
  ) {
    const X0 = Math.max(0, Math.max(x0, clip[0]) + ox),
      Y0 = Math.max(0, Math.max(y0, clip[1]) + oy),
      X1 = Math.min(ctx.canvas.width, Math.min(x1, clip[2]) + ox),
      Y1 = Math.min(ctx.canvas.height, Math.min(y1, clip[3]) + oy);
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
            if (!oldGrass) continue;
            // Mixed with the island's own pixel, not a flat lawn colour, so
            // the old grass's texture runs on into the new and no edge of
            // the sample can be seen.
            const e = wt * wt * (3 - 2 * wt);
            c = mix([d[k], d[k + 1], d[k + 2]], colour(x, y), e);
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

  // ---- details: tall grass where nobody mows: in the corners of walls,
  // along the less used edges of roads, round the foot of trees (added
  // once the trees are planted, below), now and then deep in lush grass.
  // Never spread evenly. A few herbs along the greenhouse wall; one drift
  // of flowers by the porch.
  const g = (k: number) => 304 + o.season * 6 + k;
  const free = (x: number, y: number) => {
    for (const [u, v] of [
      [0, 0],
      [-3, 0],
      [3, 0],
      [0, 2],
    ])
      if (M(x + u, y + v) !== GRASS || underHouse(x + u, y + v)) return false;
    if (walls.some((f) => inRect(x, y, f, 1))) return false;
    if (doors.some((d) => Math.hypot(x - d.x, (y - d.y) * 1.4) < 24))
      return false;
    return !o.props.some(
      ([px, py, pr]) => Math.hypot(px - x, (py - y) * 1.3) < pr + 4,
    );
  };
  const spots: [number, number, number][] = []; // x, y, how many
  const spot = (x: number, y: number, n: number) => {
    x = Math.round(x);
    y = Math.round(y);
    if (free(x, y) && !spots.some(([u, v]) => Math.hypot(u - x, v - y) < 10))
      spots.push([x, y, n]);
  };
  // Corners of walls (not the ones by a door).
  for (const f of [...foot, ...o.extra.map((b) => b.foot)])
    for (const [cx, side] of [
      [f[0] - 3, -1],
      [f[2] + 2, 1],
    ] as const)
      if (hash(cx, f[3]) < 0.75)
        spot(cx + side, f[3] + 2, 2 + +(hash(f[3], cx) > 0.5));
  // Edges of roads, away from the yard and the doors.
  for (const pc of kept)
    for (let i = 4; i < pc.length - 4; i += 7) {
      const q = pc[i];
      if (hash(q.x * 0.7, q.y * 1.3) > 0.2) continue;
      if (Math.hypot((q.x - yard.x) / yard.rx, (q.y - yard.y) / yard.ry) < 1.8)
        continue;
      const dx = pc[i + 2].x - pc[i - 2].x,
        dy = pc[i + 2].y - pc[i - 2].y,
        l = Math.hypot(dx, dy) || 1;
      const side = hash(q.y, q.x) < 0.5 ? -1 : 1;
      spot(
        q.x + (-dy / l) * (q.w + 5) * side,
        q.y + (dx / l) * (q.w + 5) * side,
        1 + +(hash(q.x, 3) > 0.6),
      );
    }
  // Deep in the lush grass, now and then.
  for (let gy = y0 + 20; gy < y1 - 20; gy += 26)
    for (let gx = x0 + 20; gx < x1 - 20; gx += 30) {
      const x = gx + Math.floor(hash(gx, gy) * 20) - 10,
        y = gy + Math.floor(hash(gy, gx) * 14) - 7;
      if (Lat(x, y) > 0.8 && hash(x * 0.3, y * 0.7) < 0.4) spot(x, y, 1);
    }

  const tuft = (rr: Paint, x: number, y: number, seed: number) => {
    const lean = (noise(x, y, 64, 21) - 0.5) * 1.1;
    const px = tallTuft(seed, lean);
    const at = new Set(px.map(([dx, dy]) => dx * 64 + dy));
    const top = Math.min(...px.map((q) => q[1]));
    // An edge round the lower half only, where the blades crowd: dark on
    // the shaded right, a softer dark on the left; the tips stand free.
    for (const [dx, dy] of px) {
      if (dy < top * 0.55) continue;
      if (!at.has((dx + 1) * 64 + dy)) rr(x + dx + 1, y + dy, 1, 1, g(0));
      if (!at.has((dx - 1) * 64 + dy)) rr(x + dx - 1, y + dy, 1, 1, g(1));
    }
    for (const [dx, dy, part, s] of px) {
      const k =
        part === 0
          ? 1
          : part === 1
            ? s > 0.3
              ? 2
              : 3
            : part === 2
              ? s > 0.3
                ? 3
                : 4
              : s > 0.3
                ? 4
                : 5;
      rr(x + dx, y + dy, 1, 1, g(k));
    }
    // Its shadow on the ground, a pixel under it to the right.
    rr(x - 1, y + 1, 5, 1, g(1));
  };
  const group = (rr: Paint, x: number, y: number, n: number) => {
    for (let i = 0; i < n; i++)
      tuft(
        rr,
        x + Math.round((hash(x + i, y) - 0.5) * 9),
        y + Math.round((hash(y + i, x) - 0.5) * 4),
        x * 3 + y * 5 + i * 17,
      );
  };

  // Herbs along the greenhouse's front wall, either side of its door:
  // small leafy plants, not grass (leaf tones 4-8: outline to glint).
  const HERB = [
    ['.l.t.', 'lmlml', 'oDmDo'],
    ['..t..', '.lml.', 'lmDml', 'oDDDo'],
    ['.t.', 'lml', 'oDo'],
  ];
  const herbTone: Record<string, number> = { o: 4, D: 5, m: 6, l: 7, t: 8 };

  function details(rr: Paint) {
    if (winter) return;
    for (const [x, y, n] of spots) group(rr, x, y, n);
    for (const b of o.extra) {
      const f = b.foot;
      for (let x = f[0] + 4; x < f[2] - 3; x += 5) {
        if (Math.abs(x - b.door.x) < 9 || hash(x, f[3]) < 0.3) continue;
        const sh = HERB[Math.floor(hash(x, 4.4) * HERB.length)];
        const y = f[3] + 2 + Math.floor(hash(x, 1.9) * 2);
        if (M(x, y) !== GRASS) continue;
        sh.forEach((row, j) =>
          [...row].forEach((ch, i) => {
            if (ch !== '.')
              rr(
                x + i - (row.length >> 1),
                y - sh.length + 1 + j,
                1,
                1,
                herbTone[ch],
              );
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

  /** Once the trees are planted: the grass round each one's foot grows
   * lush (nobody mows there) and a tuft or two of tall grass stands by it.
   * Only that patch of ground is painted again. */
  function trees(
    list: Pt[],
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    rr: Paint,
  ) {
    if (winter) return;
    for (const t of list) {
      const tx = Math.round(t.x),
        ty = Math.round(t.y);
      if (weight(tx, ty) < 0.4 || M(tx, ty) !== GRASS) continue;
      const box: Rect = [tx - 30, ty - 14, tx + 30, ty + 18];
      for (let y = box[1]; y < box[3]; y++)
        for (let x = box[0]; x < box[2]; x++) {
          const i = x - x0,
            j = y - y0;
          if (i < 0 || j < 0 || i >= W || j >= H) continue;
          const d = Math.hypot((x - tx) / 24, (y - ty - 3) / 13);
          if (d < 1.4) Lb[j * W + i] += 0.32 * Math.exp(-d * d * 1.8);
        }
      sow(box[0], box[1], box[2], box[3]);
      ground(ctx, ox, oy, box);
      for (const [dx, n] of [
        [-11, 2],
        [10, 1],
      ])
        if (hash(tx + dx, ty) < 0.8) {
          const x = tx + dx,
            y = ty + 4 + Math.floor(hash(ty, tx + dx) * 3);
          if (free(x, y)) group(rr, x, y, n);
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
    trees,
  };
}
