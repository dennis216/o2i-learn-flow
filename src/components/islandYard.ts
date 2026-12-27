// The farmhouse yard as one designed scene (the art sample): ground,
// roads, the path from the steps, the strip along the walls and the
// plants, all worked out together round the house, in three switchable
// looks. Only an irregular area round the house is painted; its rim
// dissolves into the island's ordinary grass, so the rest of the map is
// untouched until the sample is approved.
//
// Layers, bottom to top:
//   1. base colour on the season's grass ramp, drifting slowly over large
//      areas (no per-pixel noise), in whole and half steps only;
//   2. context: trodden grass near roads and the steps, bare earth where
//      feet wear through, dry or mossy patches, soil along the walls;
//   3. roads repainted with a clean edge (dark bank on the far side, grass
//      lapping over it), the path from the steps;
//   4. blade clusters from a small hand-drawn set, placed by context and
//      left out of quiet areas; flowers grow in drifts of one colour; beds
//      along the walls; a few grouped stones.

import { DIRT, DIRT_DARK, DIRT_LIGHT } from './islandGround';

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;
type Rect = [number, number, number, number];
type Pt = { x: number; y: number };

export type YardVariant = 'A' | 'B' | 'C';
export const YARD_LABEL: Record<YardVariant, [string, string]> = {
  A: ['Cozy country', '温馨乡村'],
  B: ['Natural woodland', '自然森林'],
  C: ['Fine pixel country', '精致像素乡村'],
};

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const LAT = (() => {
  const t = new Float32Array(256 * 256);
  for (let i = 0; i < t.length; i++)
    t[i] = hash(i % 256, Math.floor(i / 256) + 9.5);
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
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

type Spec = {
  tone: number; // base step on the season ramp (0 deep .. 5 tip)
  vary: number; // broad drift, in ramp steps
  patch: number; // mid-scale patches
  moss: number; // darker mossy patches
  dry: number; // straw-coloured patches
  blades: number; // cluster density 0..1
  cell: number; // cluster spacing
  tall: number; // share of tall clumps
  clover: number; // clover patches
  flowers: number; // flowers in drifts
  flowerSet: number[];
  bed: 'flowers' | 'ferns' | 'gravel';
  path: 'stones' | 'trail' | 'flags';
  stones: number; // loose stone groups
};
export const YARD_SPECS: Record<YardVariant, Spec> = {
  // Warm, light, tidy: soft drifts, a few white and yellow flowers,
  // stepping stones, flowering shrubs along the walls.
  A: {
    tone: 3.1,
    vary: 0.7,
    patch: 0.35,
    moss: 0,
    dry: 0.35,
    blades: 0.5,
    cell: 8,
    tall: 0.15,
    clover: 0.2,
    flowers: 0.5,
    flowerSet: [244, 245, 246],
    bed: 'flowers',
    path: 'stones',
    stones: 0.25,
  },
  // Deeper greens, moss, ferns and tall grass at the edges, a worn
  // footpath, wild blue and purple flowers.
  B: {
    tone: 2.35,
    vary: 1,
    patch: 0.45,
    moss: 0.9,
    dry: 0,
    blades: 0.9,
    cell: 6,
    tall: 0.55,
    clover: 0,
    flowers: 0.45,
    flowerSet: [247, 22, 244],
    bed: 'ferns',
    path: 'trail',
    stones: 0.6,
  },
  // Even, crisp turf with clover, a laid flagstone path with gravel, a
  // gravel strip and trimmed shrubs along the walls; flowers in beds only.
  C: {
    tone: 2.85,
    vary: 0.5,
    patch: 0.3,
    moss: 0,
    dry: 0.15,
    blades: 0.62,
    cell: 7,
    tall: 0.1,
    clover: 0.55,
    flowers: 0,
    flowerSet: [246, 244, 21],
    bed: 'gravel',
    path: 'flags',
    stones: 0.1,
  },
};

export type YardInput = {
  variant: YardVariant;
  season: number;
  pal: string[];
  home: Pt;
  /** The house, in world coordinates: walls, porch floors and steps. */
  house: { foot: Rect[]; floors: Rect[]; steps: Pt } | null;
  road: { x: number; y: number; w: number }[];
  land: (x: number, y: number) => boolean;
  wet: (x: number, y: number) => boolean;
  field: (x: number, y: number) => boolean;
};

export type Yard = ReturnType<typeof makeYard>;

const rgb = (c: string) => {
  const n = parseInt((c || '#000000').slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: number[], b: number[], f: number) => [
  a[0] + (b[0] - a[0]) * f,
  a[1] + (b[1] - a[1]) * f,
  a[2] + (b[2] - a[2]) * f,
];

// Blade clusters, drawn bottom-up from a root: d dark root, m body,
// l lit tip. Each is a hand-made shape; none is a single stray pixel.
const TUFTS: string[][] = [
  ['l...l', '.m.m.', '..d..'],
  ['..l..', 'l.m.l', 'm.m.m', '.ddd.'],
  ['...l', '..m.', '.mm.', '.d..'],
  ['l..', '.m.', '.md'],
  ['l.l', 'mdm'],
  ['.l.l.', 'l.m.m', '.mdm.'],
];
const TALL: string[][] = [
  ['l..l..l', 'm.lm.m.', '.m.mm.m', '.mmmmm.', '..ddd..'],
  ['.l...l', '.m.l.m', 'm.mm.m', '.mmmm.', '.dddd.'],
  ['..l.l..', '.lm.m.l', 'm.mmm.m', '.mmmmm.', '.ddddd.'],
];
const CLOVER = ['.l.l.', 'lmlml', '.mdm.'];
const FERN = ['l.....l', '.m.l.m.', 'l.mmm.l', '.mmdmm.', '..ddd..'];

export function makeYard(o: YardInput) {
  const S = YARD_SPECS[o.variant];
  const winter = o.season === 3;
  const ramp = [0, 1, 2, 3, 4, 5].map((i) =>
    rgb(o.pal[304 + o.season * 6 + i]),
  );
  const g = (n: number) => 304 + o.season * 6 + clamp(Math.round(n), 0, 5);
  const dirt = rgb(o.pal[DIRT]),
    dirtL = rgb(o.pal[DIRT_LIGHT]),
    dirtD = rgb(o.pal[DIRT_DARK]);
  const straw = [201, 180, 106];
  const soil = mix(dirtD, dirt, 0.35),
    soilTop = mix(dirtD, [40, 30, 20], 0.3);

  // The area: an irregular oval round the house and its yard.
  const cx = o.home.x,
    cy = o.home.y + 6;
  const RX = 236,
    RY = 170;
  const x0 = Math.floor(cx - RX - 16),
    y0 = Math.floor(cy - RY - 16),
    W = 2 * RX + 32,
    H = 2 * RY + 32;
  const weightAt = (x: number, y: number) => {
    const d =
      Math.hypot((x - cx) / RX, (y - cy) / RY) +
      (noise(x, y, 46, 5) - 0.5) * 0.24 +
      (noise(x, y, 15, 6) - 0.5) * 0.07;
    return clamp((1 - d) / 0.16, 0, 1);
  };
  const wgt = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) wgt[j * W + i] = weightAt(x0 + i, y0 + j);
  const idx = (x: number, y: number) => {
    const i = Math.round(x) - x0,
      j = Math.round(y) - y0;
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  const weight = (x: number, y: number) => {
    const k = idx(x, y);
    return k < 0 ? 0 : wgt[k];
  };

  // Roads: normalised distance from the nearest road point (1 = edge) and
  // which side of it (far side = -1).
  const rd = new Float32Array(W * H).fill(9),
    rside = new Int8Array(W * H);
  for (const q of o.road) {
    if (
      q.x < x0 - 20 ||
      q.x > x0 + W + 20 ||
      q.y < y0 - 20 ||
      q.y > y0 + H + 20
    )
      continue;
    const ax = q.w + 1,
      ay = q.w * 0.6 + 1;
    for (let v = Math.floor(q.y - ay * 1.4); v <= q.y + ay * 1.4; v++)
      for (let u = Math.floor(q.x - ax * 1.4); u <= q.x + ax * 1.4; u++) {
        const k = idx(u, v);
        if (k < 0) continue;
        const d = Math.hypot((u - q.x) / ax, (v - q.y) / ay);
        if (d < rd[k]) {
          rd[k] = d;
          rside[k] = v < q.y ? -1 : 1;
        }
      }
  }
  const roadAt = (x: number, y: number) => {
    const k = idx(x, y);
    return k < 0 ? 9 : rd[k];
  };

  // The path from the foot of the steps to the nearest road below.
  const path: Pt[] = [];
  const steps = o.house?.steps;
  if (steps) {
    let best: Pt | null = null,
      bd = Infinity;
    for (const q of o.road) {
      if (q.y < steps.y + 26) continue;
      const d = Math.hypot((q.x - steps.x) * 1.2, q.y - steps.y);
      if (d < bd && d < 150) {
        bd = d;
        best = q;
      }
    }
    const end = best ?? { x: steps.x + 10, y: steps.y + 70 };
    const a = { x: steps.x, y: steps.y + 2 },
      m = {
        x: (a.x + end.x) / 2 + (end.x > a.x ? -10 : 10),
        y: a.y + (end.y - a.y) * 0.45,
      };
    for (let i = 0; i <= 48; i++) {
      const t = i / 48,
        s = 1 - t;
      path.push({
        x: s * s * a.x + 2 * s * t * m.x + t * t * end.x,
        y: s * s * a.y + 2 * s * t * m.y + t * t * end.y,
      });
    }
  }
  // Distance to the path, and how far along it.
  const pd = new Float32Array(W * H).fill(99),
    pt = new Float32Array(W * H),
    pa = new Float32Array(W * H), // along, in pixels
    pc = new Float32Array(W * H); // across, signed, in pixels
  const cum = [0];
  for (let i = 1; i < path.length; i++)
    cum.push(
      cum[i - 1] +
        Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y),
    );
  if (path.length) {
    const minX = Math.min(...path.map((q) => q.x)) - 14,
      maxX = Math.max(...path.map((q) => q.x)) + 14,
      minY = Math.min(...path.map((q) => q.y)) - 10,
      maxY = Math.max(...path.map((q) => q.y)) + 10;
    for (let v = Math.floor(minY); v <= maxY; v++)
      for (let u = Math.floor(minX); u <= maxX; u++) {
        const k = idx(u, v);
        if (k < 0) continue;
        let b = 99,
          bt = 0,
          ba = 0,
          bc = 0;
        for (let i = 0; i + 1 < path.length; i++) {
          const p = path[i],
            q = path[i + 1],
            dx = q.x - p.x,
            dy = q.y - p.y,
            l2 = dx * dx + dy * dy || 1;
          const t = clamp(((u - p.x) * dx + (v - p.y) * dy) / l2, 0, 1);
          const d = Math.hypot(u - p.x - dx * t, v - p.y - dy * t);
          if (d < b) {
            b = d;
            bt = (i + t) / (path.length - 1);
            ba = cum[i] + t * Math.sqrt(l2);
            bc = Math.sign(dx * (v - p.y) - dy * (u - p.x)) * d;
          }
        }
        pd[k] = b;
        pt[k] = bt;
        pa[k] = ba;
        pc[k] = bc;
      }
  }
  const pathW = (t: number) =>
    S.path === 'flags'
      ? 7
      : S.path === 'trail'
        ? 3.2 + 0.9 * Math.sin(t * 9)
        : 5;

  // Walls, porch and steps: beds along their fronts, soil at their sides.
  const foot = (o.house?.foot ?? []).filter(
    (r) => r[2] - r[0] > 8 && r[3] - r[1] > 8,
  );
  const floors = o.house?.floors ?? [];
  const porch = floors.filter((f) => f[3] - f[1] > 6);
  const stepRects = floors.filter((f) => !porch.includes(f));
  const covered = (x: number, y: number) =>
    foot.some((r) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) ||
    floors.some(
      (r) => x >= r[0] - 1 && x < r[2] + 1 && y >= r[1] && y < r[3] + 1,
    );
  const bedDepth = S.bed === 'flowers' ? 7 : S.bed === 'ferns' ? 5 : 5;
  const bed = new Uint8Array(W * H); // 1 front bed, 2 side soil
  for (const r of [...foot, ...porch])
    for (let v = Math.floor(r[1]); v < r[3] + bedDepth; v++)
      for (let u = Math.floor(r[0]) - 3; u < r[2] + 3; u++) {
        const k = idx(u, v);
        if (k < 0 || covered(u, v)) continue;
        if (
          stepRects.some((s) => u >= s[0] - 3 && u < s[2] + 3 && v < s[3] + 6)
        )
          continue;
        if (pd[k] < pathW(pt[k]) + 3) continue;
        const front = v >= r[3] && u >= r[0] && u < r[2];
        const side = !front && v < r[3] + 2;
        if (front) bed[k] = 1;
        else if (side && bed[k] !== 1) bed[k] = 2;
      }
  // Wear: the foot of the steps, along the path, the road verges.
  const wearAt = (x: number, y: number) => {
    const k = idx(x, y);
    if (k < 0) return 0;
    let w = 0;
    const d = rd[k];
    if (d > 1 && d < 1.7) w = Math.max(w, ((1.7 - d) / 0.7) * 0.55);
    if (steps) {
      const b = Math.hypot((x - steps.x) / 15, (y - steps.y - 5) / 8);
      w = Math.max(w, (1.15 - b) * 1.1);
    }
    const p = pd[k],
      pw = pathW(pt[k]);
    if (p < pw + 6)
      w = Math.max(w, ((pw + 6 - p) / 6) * (S.path === 'stones' ? 0.75 : 0.45));
    return clamp(w + (noise(x, y, 7, 12) - 0.5) * 0.35, 0, 1);
  };
  const toneAt = (x: number, y: number) => {
    let t =
      S.tone +
      (noise(x, y, 130, 1) - 0.5) * S.vary +
      (noise(x, y, 46, 2) - 0.5) * S.patch +
      (noise(x, y, 9, 3) - 0.5) * 0.08;
    // Moss: whole half-step patches with a soft, single edge.
    if (S.moss && noise(x, y, 70, 9) > 0.62) t -= S.moss * 0.5;
    // Shaded ground right behind and beside the house reads deeper.
    const k = idx(x, y);
    if (k >= 0 && bed[k] === 2) t -= 0.5;
    return t;
  };
  const rampAt = (t: number) => {
    const q = clamp(Math.round(t * 2) / 2, 0, 5),
      a = Math.floor(q);
    return q === a ? ramp[a] : mix(ramp[a], ramp[Math.min(5, a + 1)], 0.5);
  };
  const grassColour = (x: number, y: number) => {
    const t = toneAt(x, y);
    const w = wearAt(x, y);
    let c = rampAt(t + w * 0.7);
    // Dry patches: one faint straw tint, never a bleached blotch.
    if (!winter && S.dry && noise(x, y, 80, 11) > 0.7)
      c = mix(c, straw, S.dry * 0.45);
    if (w > 0.45) c = mix(c, dirtL, w > 0.7 ? 0.45 : 0.22);
    if (w > 0.86) c = winter ? mix(c, dirtL, 0.3) : dirt;
    return c;
  };

  // Flagstones: a jittered cell grid in the path's own frame.
  const flag = (x: number, y: number) => {
    const k = idx(x, y);
    const along = pa[k],
      across = pc[k];
    const cs = 6.5;
    const fx = along / cs,
      fy = (across + 7) / cs;
    let b1 = 9,
      b2 = 9,
      id = 0;
    for (let j = Math.floor(fy) - 1; j <= Math.floor(fy) + 1; j++)
      for (let i = Math.floor(fx) - 1; i <= Math.floor(fx) + 1; i++) {
        const sx = i + 0.2 + hash(i, j + 40) * 0.6,
          sy = j + 0.2 + hash(i + 40, j) * 0.6,
          d = Math.hypot(fx - sx, (fy - sy) * 1.1);
        if (d < b1) {
          b2 = b1;
          b1 = d;
          id = i * 97 + j;
        } else if (d < b2) b2 = d;
      }
    return { edge: (b2 - b1) * cs, id };
  };

  /** Layers 1-3 into the terrain canvas (world transform ox, oy). */
  function ground(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    const X0 = Math.max(0, x0 + ox),
      Y0 = Math.max(0, y0 + oy),
      X1 = Math.min(ctx.canvas.width, x0 + W + ox),
      Y1 = Math.min(ctx.canvas.height, y0 + H + oy);
    if (X1 <= X0 || Y1 <= Y0) return;
    const img = ctx.getImageData(X0, Y0, X1 - X0, Y1 - Y0),
      d = img.data,
      w = X1 - X0;
    for (let j = 0; j < Y1 - Y0; j++)
      for (let i = 0; i < w; i++) {
        const x = X0 + i - ox,
          y = Y0 + j - oy,
          k = idx(x, y);
        if (k < 0 || wgt[k] <= bayer(x, y) || !o.land(x, y) || o.wet(x, y))
          continue;
        let c: number[];
        const p = pd[k],
          pw = pathW(pt[k]);
        if (bed[k] === 1 && !winter) {
          // Bed soil: a darker line right under the wall, then crumbs.
          const up = idx(x, y - 1);
          c =
            up >= 0 && bed[up] !== 1 ? soilTop : hash(x, y) < 0.1 ? dirt : soil;
        } else if (bed[k] === 2 && !winter) {
          c = mix(
            soil,
            rampAt(toneAt(x, y)),
            noise(x, y, 4, 14) > 0.55 ? 0.6 : 0.15,
          );
        } else if (S.path === 'trail' && p < pw) {
          const far =
            idx(x, y - 1) >= 0 && pd[idx(x, y - 1)] >= pathW(pt[idx(x, y - 1)]);
          c = far ? dirtD : p < pw * 0.45 ? dirtL : dirt;
          if (winter) c = mix(c, [235, 240, 245], 0.55);
        } else if (S.path === 'flags' && p < pw + 2 && rd[k] > 1.05) {
          if (p >= pw) {
            // Gravel border: two fine tones, no single dark specks.
            c = hash(x >> 1, y) < 0.5 ? [196, 188, 170] : [172, 165, 150];
          } else {
            const f = flag(x, y);
            if (f.edge < 1.1) c = [128, 122, 108];
            else {
              const tone = hash(f.id, 3);
              const base =
                tone < 0.33
                  ? [176, 178, 170]
                  : tone < 0.66
                    ? [190, 190, 180]
                    : [166, 168, 162];
              // Lit on the upper-left of each stone, shaded at its foot.
              const above = flag(x, y - 1).id !== f.id,
                below = flag(x, y + 1).id !== f.id;
              c = above
                ? mix(base, [236, 236, 228], 0.5)
                : below
                  ? mix(base, [90, 88, 80], 0.35)
                  : base;
            }
          }
          if (winter) c = mix(c, [235, 240, 245], 0.6);
        } else {
          c = grassColour(x, y);
          // Roads: repaint the dirt with a clean edge.
          const r = rd[k];
          if (r <= 1.0) {
            const far = rside[k] < 0;
            c =
              (far && r > 0.84) || (!far && r > 0.95)
                ? far
                  ? dirtD
                  : dirt
                : r < 0.5 + (noise(x, y, 11, 15) - 0.5) * 0.3
                  ? dirtL
                  : dirt;
            if (winter) c = mix(c, [235, 240, 245], 0.5);
          }
        }
        const q = (j * w + i) * 4;
        d[q] = c[0];
        d[q + 1] = c[1];
        d[q + 2] = c[2];
        d[q + 3] = 255;
      }
    ctx.putImageData(img, X0, Y0);
  }

  const sprite = (
    r: Paint,
    rows: string[],
    x: number,
    y: number,
    t: number,
    flip = false,
  ) => {
    const h = rows.length,
      w = rows[0].length;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const ch = rows[j][flip ? w - 1 - i : i];
        if (ch === '.') continue;
        // Relative to the ground step under the cluster: body one step
        // darker, root two, tips one lighter.
        const b = Math.floor(t + 0.25);
        const n =
          ch === 'd' ? b - 2 : ch === 'm' ? b - 1 : ch === 'l' ? b + 1 : b + 2;
        r(x - (w >> 1) + i, y - h + 1 + j, 1, 1, g(n));
      }
  };
  const open = (x: number, y: number, pad = 0) => {
    const k = idx(x, y);
    return (
      k >= 0 &&
      wgt[k] > 0.35 &&
      o.land(x, y) &&
      !o.wet(x, y) &&
      !o.field(x, y) &&
      rd[k] > 1.15 + pad * 0.1 &&
      pd[k] > pathW(pt[k]) + 1.5 + pad &&
      !bed[k] &&
      !covered(x, y)
    );
  };

  /** Layer 4: plants, path stones, beds, stones (drawn with r on the
   * terrain canvas, after the roads). */
  function details(r: Paint) {
    // The path's stepping stones (A).
    if (S.path === 'stones' && path.length) {
      let last = -99;
      for (let i = 0; i < path.length; i++) {
        const q = path[i];
        const along =
          i *
          (Math.hypot(
            path[path.length - 1].x - path[0].x,
            path[path.length - 1].y - path[0].y,
          ) /
            path.length);
        if (along - last < 9 || roadAt(q.x, q.y) < 1.1) continue;
        last = along;
        const w = 8 + Math.round(hash(i, 2) * 3),
          x = Math.round(q.x - w / 2 + (hash(i, 5) - 0.5) * 3),
          y = Math.round(q.y - 2);
        // Contact shadow, body, lit top edge, darker foot.
        r(x + 1, y + 4, w - 1, 1, g(S.tone - 1.5));
        r(x + 1, y, w - 2, 4, 229);
        r(x, y + 1, w, 2, 229);
        r(x + 1, y, w - 3, 1, 230);
        r(x, y + 1, 1, 1, 230);
        r(x + 1, y + 3, w - 2, 1, 228);
        if (winter) r(x + 1, y, w - 2, 2, 244);
      }
    }
    // Beds along the walls.
    for (const rr of [...foot, ...porch]) {
      const yb = rr[3];
      for (let u = Math.floor(rr[0]) + 2; u < rr[2] - 2; u++) {
        const k = idx(u, yb + 2);
        if (k < 0 || bed[k] !== 1) continue;
        const h = hash(u, yb);
        if (S.bed === 'flowers') {
          if (u % 13 === 0 && bed[idx(u + 3, yb + 2)] === 1)
            shrub(r, u + 1, yb + 6, 7, 5, h);
          else if (u % 13 === 7 && !winter)
            posy(r, u, yb + 5, S.flowerSet[Math.floor(h * 3)], 4);
        } else if (S.bed === 'ferns') {
          if (u % 9 === 0) sprite(r, FERN, u, yb + 4, S.tone, h < 0.5);
          else if (u % 9 === 5)
            sprite(r, TALL[Math.floor(h * 3)], u, yb + 4, S.tone, h < 0.5);
        } else {
          // Gravel strip: fine two-tone grit, edging stones along its front.
          if (!winter)
            for (let v = yb + 1; v < yb + bedDepth - 1; v++)
              if (bed[idx(u, v)] === 1 && hash(u, v) < 0.45)
                r(u, v, 1, 1, hash(v, u) < 0.5 ? 229 : 230);
          if (bed[idx(u, yb + bedDepth)] !== 1 && u % 3 === 0) {
            r(u, yb + bedDepth - 1, 2, 1, 229);
            r(u, yb + bedDepth, 2, 1, 228);
          }
          const cornerL = u === Math.floor(rr[0]) + 4,
            cornerR = u === Math.ceil(rr[2]) - 5;
          if ((cornerL || cornerR) && bed[idx(u, yb + 3)] === 1)
            shrub(r, u, yb + 4, 8, 7, 0.9);
        }
      }
    }
    // Clusters over the open grass.
    const cell = S.cell;
    for (let y = y0; y < y0 + H; y += cell)
      for (let x = x0; x < x0 + W; x += cell) {
        const u = Math.round(x + hash(y * 0.37, x * 0.19) * cell),
          v = Math.round(y + hash(x * 0.29, y * 0.43) * cell);
        if (!open(u, v, 1)) continue;
        const k = idx(u, v);
        const wear = wearAt(u, v);
        if (wear > 0.45) continue;
        // Quiet ground: whole areas left clean.
        const quiet = noise(u, v, 48, 7);
        if (quiet < 0.38) continue;
        const dens = S.blades * (0.4 + quiet) * (1 - wear) * (winter ? 0.3 : 1);
        if (hash(u * 1.7, v * 2.3) > dens) continue;
        const t = toneAt(u, v);
        const rim = 1 - wgt[k];
        if (winter) {
          // Under snow only a few dry stalks show, at the yard's edges and
          // by the walls; no specks over the open snow.
          if (rim < 0.4 && noise(u, v, 30, 19) < 0.8) continue;
          if (hash(u, v * 1.7) > 0.35) continue;
          r(u, v - 3, 1, 4, 236);
          r(u + 2, v - 2, 1, 3, 237);
          r(u + 1, v, 2, 1, g(2));
          continue;
        }
        const tall =
          S.tall * (0.6 + noise(u, v, 60, 8)) + rim * 0.6 >
          0.55 + hash(v, u) * 0.4;
        const h = hash(u * 3.1, v);
        if (S.clover && noise(u, v, 26, 13) > 1 - S.clover * 0.5 && !winter)
          sprite(r, CLOVER, u, v, t + 0.5);
        else if (tall)
          sprite(r, TALL[Math.floor(h * TALL.length)], u, v, t, h < 0.5);
        else sprite(r, TUFTS[Math.floor(h * TUFTS.length)], u, v, t, h < 0.5);
        // Flowers grow in drifts of one kind.
        const drift = noise(u, v, 38, 21);
        if (
          !winter &&
          S.flowers &&
          drift > 1 - S.flowers * 0.6 &&
          hash(v * 2.1, u) < 0.55
        ) {
          const kind =
            S.flowerSet[
              Math.floor(
                hash(Math.floor(u / 38), Math.floor(v / 38)) *
                  S.flowerSet.length,
              )
            ];
          posy(r, u + 3, v - 1, kind, 1 + Math.floor(hash(u, v * 5) * 3));
        }
      }
    // Grass lapping over the road edges: short blades along the far bank.
    for (let y = y0; y < y0 + H; y += 2)
      for (let x = x0; x < x0 + W; x += 3) {
        const k = idx(x, y);
        if (k < 0 || wgt[k] < 0.4) continue;
        const r0 = rd[k];
        if (r0 < 1.0 || r0 > 1.12 || hash(x, y * 1.3) > 0.45) continue;
        const t = toneAt(x, y);
        const far = rside[k] < 0;
        if (far) {
          r(x, y + 1, 1, 2, g(t - 0.5));
          r(x + 1, y + 1, 1, 1, g(t + 1));
        } else r(x, y - 1, 1, 2, g(t - 0.5));
      }
    // Grouped stones near the path and road verges.
    const tries = Math.round(28 * S.stones);
    for (let i = 0; i < tries; i++) {
      const u = Math.round(x0 + hash(i, 71) * W),
        v = Math.round(y0 + hash(71, i) * H);
      if (!open(u, v, 3)) continue;
      const nearWay = roadAt(u, v) < 1.8 || pd[idx(u, v)] < 16;
      if (!nearWay && S.path !== 'trail') continue;
      for (let s = 0; s < 2 + Math.floor(hash(i, 9) * 2); s++) {
        const a = u + s * 4 - 2 + Math.round(hash(i, s) * 2),
          b = v + Math.round((hash(s, i) - 0.5) * 3);
        const w = 2 + Math.round(hash(i + s, 3) * 2);
        r(a, b + 1, w, 1, 228);
        r(a, b, w, 1, 229);
        r(a, b, 1, 1, 230);
        if (S.moss && s === 0) r(a + w - 1, b, 1, 1, g(2));
      }
    }
  }

  /** A small round shrub on a soft contact shadow, lit from the left. */
  function shrub(
    r: Paint,
    x: number,
    y: number,
    w: number,
    h: number,
    seed: number,
  ) {
    const t = S.tone;
    r(x - (w >> 1), y, w, 1, g(t - 2));
    for (let j = 0; j < h; j++) {
      const span = Math.round(
        w * Math.sqrt(1 - ((j - h / 2 + 0.5) / (h / 2 + 0.3)) ** 2),
      );
      const x1 = x - (span >> 1);
      r(x1, y - h + j, span, 1, g(t - 1));
      if (j < h - 2) r(x1, y - h + j, Math.max(1, span - 2), 1, g(t));
      if (j < 2)
        r(x1 + 1, y - h + j, Math.max(1, (span >> 1) - 1), 1, g(t + 1));
    }
    if (winter) r(x - (w >> 1) + 1, y - h, w - 2, 2, 244);
    else if (S.bed === 'flowers' && seed > 0.3) {
      // Blossom on the sunny side.
      r(x - 2, y - h + 1, 1, 1, 246);
      r(x + 1, y - h + 2, 1, 1, 246);
      r(x - 1, y - h + 3, 1, 1, 244);
    }
  }
  /** A few flowers on stems, one kind. */
  function posy(r: Paint, x: number, y: number, c: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = x + [0, 3, -2, 2][i],
        b = y + [0, 1, 1, -1][i];
      r(a, b - 2, 1, 3, g(S.tone - 1));
      r(a - 1, b - 3, 3, 1, c);
      r(a, b - 4, 1, 3, c);
      r(a, b - 3, 1, 1, c === 245 ? 21 : 245);
    }
  }

  return {
    variant: o.variant,
    box: [x0, y0, x0 + W, y0 + H] as Rect,
    /** Inside the sample: the old scatter stays out. */
    inside: (x: number, y: number) => weight(x, y) > 0.05,
    weight,
    path,
    ground,
    details,
  };
}
