import { FALLS } from '../lib/islandLand.ts';
import { workshop } from './islandBuildings.ts';
import { canvas } from '../lib/islandLayout.ts';
import type { Paint } from './islandPixels';
import { FARM } from './islandHouses.ts';
import { OWL, OWL_BLINK, drawSprite } from '../lib/owlSprite.ts';
export type Point = { x: number; y: number };
const noise = (n: number) => Math.abs(Math.sin(n * 93.7) * 8047) % 1;
export function coastline(
  y: number,
  top: number,
  bottom: number,
  left: number,
  right: number,
) {
  const span = right - left;
  const band = (at: number, w: number) =>
    (1 + Math.cos(Math.PI * Math.min(1, Math.abs(y - at) / w))) / 2;
  // A rounded north, a softer south, and bays and headlands down both sides.
  const north = Math.max(0, 1 - (y - top) / 380) ** 2,
    south = Math.max(0, 1 - (bottom - y) / 150) ** 2;
  const west =
    span * 0.36 * north +
    span * 0.1 * south +
    60 +
    band(-720, 150) * 170 +
    band(-300, 90) * 110 +
    band(120, 130) * 150 -
    band(-470, 120) * 55 -
    band(330, 90) * 50;
  const east =
    span * 0.33 * north +
    span * 0.12 * south +
    60 +
    band(-820, 120) * 130 +
    band(-420, 140) * 190 +
    band(-40, 110) * 120 +
    band(380, 100) * 140 -
    band(-620, 90) * 55 -
    band(170, 110) * 50;
  const surf =
    13 * Math.sin(y / 23) +
    7 * Math.cos(y / 8) +
    3 * Math.sin(y / 4) +
    22 * Math.sin(y / 71 + 1.3);
  return [
    Math.round(left + Math.max(0, west + surf)),
    Math.round(right - Math.max(0, east + surf * 1.4)),
  ];
}
/** How far the north shore dips below `top` at column x: coves and points. */
export function northShore(x: number, left: number, right: number) {
  if (x < left + 72 || x >= right - 72) return 0;
  const taper = Math.min(1, (Math.min(x - left, right - x) - 72) / 44);
  return Math.max(
    0,
    Math.round(
      taper *
        (34 +
          24 * Math.sin(x / 137) +
          16 * Math.sin(x / 53 + 2) +
          6 * Math.sin(x / 15) +
          3 * Math.sin(x / 6)),
    ),
  );
}
/**
 * A walk of irregular flagstones laid flush with the ground along a
 * polyline: stones are the cells of a jittered grid (so every one has its
 * own shape and size), joints are dirt with a little moss, and each stone is
 * shaded softly from the upper left. Flat: no step edges.
 */
export function flagstoneWalk(
  r: Paint,
  points: number[][],
  width: number,
  seed = 0,
) {
  const h = (a: number, b: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + seed * 17.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const CW = 9,
    CH = 6;
  const site = (i: number, j: number): [number, number] => [
    (i + 0.2 + h(i, j) * 0.6) * CW,
    (j + 0.2 + h(j + 9, i) * 0.6) * CH,
  ];
  const xs = points.map((q) => q[0]),
    ys = points.map((q) => q[1]);
  const x0 = Math.floor(Math.min(...xs) - width),
    x1 = Math.ceil(Math.max(...xs) + width),
    y0 = Math.floor(Math.min(...ys) - 2),
    y1 = Math.ceil(Math.max(...ys) + 2);
  // Distance from a point to the polyline.
  const along = (u: number, v: number) => {
    let best = 1e9;
    for (let k = 0; k + 1 < points.length; k++) {
      const [ax, ay] = points[k],
        [bx, by] = points[k + 1],
        dx = bx - ax,
        dy = by - ay,
        t = Math.max(
          0,
          Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)),
        ),
        d = Math.hypot(u - ax - dx * t, v - ay - dy * t);
      if (d < best) best = d;
    }
    return best;
  };
  for (let v = y0; v <= y1; v++)
    for (let u = x0; u <= x1; u++) {
      if (along(u, v) > width / 2 + 5) continue;
      const gi = Math.floor(u / CW),
        gj = Math.floor(v / CH);
      let d1 = 1e9,
        d2 = 1e9,
        id = 0,
        cx = 0,
        cy = 0;
      for (let j = gj - 1; j <= gj + 1; j++)
        for (let i = gi - 1; i <= gi + 1; i++) {
          const [sx, sy] = site(i, j),
            d = Math.hypot((u - sx) / CW, (v - sy) / CH);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            id = i * 131 + j;
            cx = sx;
            cy = sy;
          } else if (d < d2) d2 = d;
        }
      // Whole stones only: a stone is laid if its middle is on the walk, so
      // the edge is the stones' own outline, never a ragged cut.
      if (along(cx, cy) > width / 2 - 1) continue;
      const k = h(id, 3);
      if (d2 - d1 < 0.12) {
        // Joint: dirt, sometimes moss.
        r(u, v, 1, 1, h(u, v) > 0.85 ? 214 : 68);
        continue;
      }
      // Soft light from the upper left across each stone.
      const lit = (cx - u) / CW + (cy - v) / CH,
        base = k > 0.66 ? 230 : k > 0.25 ? 229 : 228;
      const n =
        lit > 0.35 && d2 - d1 > 0.3
          ? Math.min(230, base + 1)
          : lit < -0.45
            ? Math.max(228, base - 1)
            : base;
      r(u, v, 1, 1, n);
    }
}

export function landscape(
  r: Paint,
  home: Point,
  built: boolean,
  woodshop: boolean,
  linked: boolean,
  shop: [number, number] = [0, 0],
  dooryard = true,
) {
  const x = home.x,
    y = home.y;
  // A dooryard worn by feet rather than a painted oval: bare earth is
  // densest at the foot of the steps and thins out into the turf in a
  // ragged, speckled edge; a trodden path leads off toward the road with a
  // few uneven flagstones set in it.
  const speck = (u: number, v: number) => {
    const h = Math.sin(u * 91.7 + v * 47.3) * 43758.5;
    return h - Math.floor(h);
  };
  const s = x + FARM.steps.x,
    sy = y + FARM.steps.y;
  // (The yard art sample draws its own dooryard.)
  if (dooryard)
    for (let v = y + 4; v < y + 86; v++)
      for (let u = x - 46; u < x + 60; u++) {
        // Wear: a blob under the steps, plus a wandering path.
        const pathX = s + 3 * Math.sin((v - sy) / 13) + (v - sy) * 0.08,
          pathW = 7 - Math.min(2, (v - y) / 40),
          onPath = Math.max(0, 1 - Math.abs(u - pathX) / pathW),
          blob = Math.max(
            0,
            1 -
              Math.hypot((u - s) / 26, (v - sy - 8) / 10) -
              0.18 * Math.sin(u / 5 + v / 7),
          ),
          wear = Math.max(onPath * (v > sy + 4 ? 1 : 0), blob * 1.25);
        if (wear <= 0) continue;
        const k = speck(u, v);
        if (wear > 0.55 + k * 0.25) r(u, v, 1, 1, k < 0.15 ? 69 : 68);
        else if (wear > 0.25 + k * 0.5) r(u, v, 1, 1, k < 0.5 ? 69 : 70);
      }
  // A short flagstone walk from the steps into the trodden path.
  if (dooryard)
    flagstoneWalk(
      r,
      Array.from({ length: 6 }, (_, k) => [
        s + 3 * Math.sin((k * 8) / 13) + k * 0.6,
        sy + 4 + k * 8,
      ]),
      11,
      3,
    );
  if (!built) {
    for (const dx of [-31, 30]) {
      r(x + dx, y - 21, 3, 23, 1);
      r(x + dx + 1, y - 21, 1, 22, 9);
      r(x + dx, y - 20, 9, 5, 20);
    }
    for (let j = 0; j < 5; j++) {
      r(x - 24 + j * 2, y - 3 - j * 3, 30, 3, 1);
      r(x - 24 + j * 2, y - 3 - j * 3, 29, 2, 3);
    }
  }
  // Timber yard, saw horses, bark and stacked log ends, wherever the sawmill stands.
  const w: Paint = (u, v, x2, y2, n) => r(u + shop[0], v + shop[1], x2, y2, n);
  workshop(w, 448, -101, woodshop, false);
  for (const [u, v] of [
    [82, -101],
    [-166, -205],
  ]) {
    for (const d of [-1, 1]) {
      r(u + 9 * d, v - 31, 4, 32, 1);
      r(u + 9 * d, v - 30, 2, 28, 3);
    }
    r(u - 11, v - 32, 25, 5, 2);
    r(u - 7, v - 32, 16, 2, 9);
    r(u - 2, v - 30, 5, 6, 16);
    r(u - 1, v - 29, 3, 3, 12);
  }
  if (linked)
    for (let i = 0; i <= 248; i++) {
      const v = -132 - (104 * i) / 248 + Math.sin((i / 248) * Math.PI) * 11;
      r(82 - i, v, 1, 2, 1);
      r(82 - i, v - 2, 1, 1, 17);
    }
  for (const [a, b] of [
    [546, 248],
    [-212, 183],
  ]) {
    for (let i = -32; i <= 32; i++) {
      const h = Math.round(Math.sqrt(1 - (i * i) / 1024) * 12);
      r(a + i, b - h, 1, h * 2, 3);
      r(a + i, b - h, 1, h * 1.7, 2);
    }
    for (let i = 0; i < 26; i++) {
      const u = a + noise(i) * 49 - 24,
        v = b + noise(i + 50) * 12 - 6;
      r(u, v, 4, 2, 1);
      r(u, v + 2, 4, 1, 9);
      if (i % 4 === 0) {
        r(u, v - 2, 2, 3, 25);
        r(u + 1, v - 3, 2, 2, 25);
      }
    }
    for (let i = 0; i < 8; i++) {
      const u = a - 30 + i * 3,
        v = b - 8 + (i % 3);
      r(u, v - 10, 1, 12, 5);
      r(u - 1, v - 14, 3, 6, 9);
    }
    r(a + 21, b - 14, 11, 11, 1);
    r(a + 22, b - 13, 9, 8, 16);
    r(a + 21, b - 14, 11, 2, 18);
    r(a + 25, b - 28, 2, 16, 3);
    r(a + 22, b - 29, 8, 2, 2);
  }
}
// Rock and stone, matching the cliff tileset so the mill's piers and the
// rock face read as one material under one light.
const STONE = {
  out: 328,
  deep: 329,
  dark: 330,
  body: 331,
  light: 332,
  lit: 333,
};
export function falls(r: Paint, t: number, active: boolean) {
  const { x0, x1, lip, foot } = FALLS;
  const drop = foot - lip,
    frame = Math.floor(t * 10);
  // The sheet narrows and swells as it falls, so its sides are never ruled
  // lines; where it pulls in, the wet rock behind shows through.
  const inset = (v: number, seed: number) =>
    Math.max(
      0,
      Math.min(
        3,
        Math.round(
          1.3 +
            Math.sin(v / 6 + seed) * 1.3 +
            Math.sin(v / 2.3 + seed * 2) * 0.6,
        ),
      ),
    );
  // A boulder near the top parts the water.
  const nose = { u: x0 + 9, v0: 7, v1: 13 };
  for (let v = 0; v < drop; v++) {
    const left = x0 + (v < 2 ? 1 - v : inset(v, 1)),
      right = x1 - (v < 2 ? 1 - v : inset(v, 4));
    for (let u = x0; u <= x1; u++) {
      const y = lip + v;
      if (u < left || u > right) {
        // Wet rock beside the sheet, splashed now and then.
        r(u, y, 1, 1, (u + v) % 3 ? STONE.deep : STONE.dark);
        if (noise(u * 7 + v + frame) < 0.04) r(u, y, 1, 1, 340);
        continue;
      }
      const dn = Math.abs(u - nose.u);
      if (v >= nose.v0 && v < nose.v1 && dn < 3 - (v === nose.v0 ? 1 : 0)) {
        r(
          u,
          y,
          1,
          1,
          v === nose.v0 ? STONE.lit : dn === 2 ? STONE.dark : STONE.body,
        );
        continue;
      }
      const side = Math.min(u - left, right - u);
      let c: number;
      // The lake's deep water bends over the lip, then speeds up and pales.
      if (v < 2) c = 338;
      else if (v < 4) c = side < 2 || noise(u + v * 7) < 0.6 ? 337 : 336;
      else
        c =
          side < 1
            ? 338
            : side < 3
              ? 337
              : (u + (v >> 3)) % 4 === 0
                ? 337
                : 336;
      // Foam where the water parts round the boulder.
      if (v >= nose.v1 && v < nose.v1 + 3 && dn < 4) c = 341;
      r(u, y, 1, 1, c);
    }
    if (v >= 4 && v < drop - 2)
      for (let u = left + 2; u <= right - 2; u += 1) {
        const fall = (t * 52 + noise(u) * 60) % drop;
        if (
          Math.abs(lip + 4 + (fall % (drop - 8)) - (lip + v)) <
          2 + noise(u + 9) * 3
        )
          r(u, lip + v, 1, 1, 340);
        else if (
          u % 3 === 0 &&
          Math.abs(((fall + 19) % (drop - 8)) - (v - 4)) < 1
        )
          r(u, lip + v, 1, 1, 341);
      }
  }
  // White water where the sheet hits the pool, its height flickering.
  for (let u = x0 - 4; u <= x1 + 4; u++) {
    const h = 1 + Math.round(noise(u + frame) * 3) - (u < x0 || u > x1 ? 1 : 0);
    if (h > 0) r(u, foot - h + 1, 1, h, u < x0 || u > x1 ? 340 : 341);
    if (noise(u * 3 + Math.floor(t * 5)) < 0.45) r(u, foot + 1, 1, 1, 340);
  }
  // Spray thrown up and falling back.
  for (let j = 0; j < 16; j++) {
    const f = (t * 0.9 + noise(j)) % 1,
      u = x0 + noise(j + 40) * (x1 - x0) + (noise(j + 3) - 0.5) * 10 * f;
    r(u, foot - 1 - Math.sin(f * Math.PI) * (4 + noise(j + 8) * 6), 1, 1, 341);
  }
  // Mist: a thin dithered veil drifting up over the foot of the falls.
  for (let j = 0; j < 46; j++) {
    const f = (t * 0.22 + noise(j + 70)) % 1,
      u = Math.round(
        x0 - 6 + noise(j + 90) * (x1 - x0 + 12) + Math.sin(t + j) * 2,
      ),
      v = Math.round(foot + 2 - f * 16);
    if ((u + v) % 2 === 0 && noise(j * 5 + Math.floor(f * 6)) > f * 0.9)
      r(u, v, 1, 1, 341);
  }
  // Foam drifting away downstream in loose clumps, and broken rings of
  // ripples spreading over the pool.
  for (let j = 0; j < 12; j++) {
    const f = (t * 0.18 + noise(j + 20)) % 1,
      u = 36 + (noise(j + 30) - 0.5) * (30 + 30 * f),
      v = foot + 3 + f * 26;
    r(u, v, f < 0.5 ? 3 : 2, 1, f < 0.7 ? 340 : 336);
    if (f < 0.4) r(u + 1, v + 1, 1, 1, 341);
  }
  for (let k = 0; k < 3; k++) {
    const g = (t * 0.4 + k / 3) % 1,
      rx = 18 + g * 18,
      ry = 3 + g * 6;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      if (
        Math.sin(a) < 0.25 ||
        noise(i * 3 + k * 50 + Math.floor(g * 4)) < 0.45
      )
        continue;
      r(
        36 + Math.cos(a) * rx,
        foot + 3 + Math.sin(a) * ry,
        2,
        1,
        g < 0.5 ? 340 : 337,
      );
    }
  }
  // The mill wheel stands against the face beside the falls, its bottom in
  // the pool. A plank flume takes water out of the lake just above the lip
  // and runs it along the top of the face to pour into the buckets on the
  // wheel's east side, which turns it. The axle rests on a timber frame:
  // a beam into the rock behind, two legs down to stone piers in the pool,
  // and a brace up to the end of the flume.
  const cx = 6,
    cy = -285,
    R = 15;
  const W = { out: 200, dark: 235, wood: 236, light: 237, top: 238 };
  r(cx - 2, cy - 1, 2, 3, W.out);
  for (const d of [-1, 1]) {
    const bx = cx + d * 11,
      by = foot + 3;
    // Piers: rough stone in the cliff's own rock, lit from the upper left.
    r(bx - 4, by - 1, 8, 6, STONE.out);
    r(bx - 3, by - 1, 6, 4, STONE.body);
    r(bx - 3, by - 1, 6, 1, STONE.lit);
    r(bx - 3, by, 2, 2, STONE.light);
    r(bx + 1, by + 1, 2, 2, STONE.dark);
    r(bx - 4, by + 4, 8, 1, 341);
    for (let j = 0; j <= by - cy; j++) {
      const u = Math.round(cx + ((bx - cx) * j) / (by - cy));
      r(u - 1, cy + j, 3, 1, W.out);
      r(u, cy + j, 1, 1, d < 0 ? W.light : W.wood);
    }
  }
  // The flume: from the lake, over the lip, to just east of the wheel top.
  const f0 = { x: x0 + 2, y: lip - 9 },
    f1 = { x: cx + 6, y: cy - R - 6 };
  const n = Math.max(Math.abs(f1.x - f0.x), Math.abs(f1.y - f0.y));
  for (let i = 0; i <= n; i++) {
    const u = Math.round(f0.x + ((f1.x - f0.x) * i) / n),
      v = Math.round(f0.y + ((f1.y - f0.y) * i) / n);
    r(u, v - 3, 1, 7, W.out);
    r(u, v - 3, 1, 1, W.top);
    r(u, v - 2, 1, 4, i % 4 === 0 ? 337 : 336);
    if (Math.floor(i + t * 24) % 7 === 0) r(u, v - 1, 1, 1, 341);
    r(u, v + 2, 1, 1, W.wood);
  }
  // A brace from the flume's end down to the axle frame.
  for (let j = 0; j < 8; j++)
    r(f1.x - 1 + (j >> 2), f1.y + 4 + j, 2, 1, j % 2 ? W.wood : W.out);
  // The water leaves the flume's open end in a short fall onto the buckets.
  for (let j = 0; j < 4; j++) {
    const k = (t * 30 + j * 3) % 6;
    r(f1.x - 2 + j, f1.y + 1 + k, 1, 2, j % 2 ? 340 : 337);
  }
  const a = active ? t * 1.17 : t * 0.27;
  for (let k = 0; k < 120; k++) {
    const th = (k * Math.PI) / 60;
    const ox = Math.cos(th),
      oy = Math.sin(th);
    r(cx + ox * (R + 1), cy + oy * (R + 1), 2, 2, W.out);
    r(cx + ox * R, cy + oy * R, 1, 1, oy < -0.3 ? W.top : W.wood);
    r(cx + ox * (R - 3), cy + oy * (R - 3), 1, 1, W.dark);
  }
  for (let i = 0; i < 10; i++) {
    const th = a + (i * Math.PI) / 5,
      u = Math.cos(th),
      v = Math.sin(th);
    for (let j = 3; j < R - 2; j++) r(cx + u * j, cy + v * j, 1, 1, W.dark);
    const bx = Math.round(cx + u * (R + 2)),
      by = Math.round(cy + v * (R + 2));
    r(bx - 2, by - 1, 4, 3, W.out);
    r(bx - 1, by - 1, 2, 2, v < 0 ? W.top : W.light);
    // Buckets coming down the fed (east) side carry water.
    if (u > 0.2) r(bx - 1, by, 2, 1, 337);
  }
  // Hub: an iron-bound block on the stone colours.
  r(cx - 3, cy - 3, 7, 7, STONE.out);
  r(cx - 2, cy - 2, 5, 5, STONE.dark);
  r(cx - 2, cy - 2, 4, 1, STONE.light);
  r(cx - 1, cy - 1, 2, 2, STONE.body);
  for (let j = 0; j < 6; j++) {
    const f = (t * 1.8 + j / 6) % 1;
    r(cx + R + 2 + (j % 2), cy - 4 + f * 18, 1, 2, 341);
  }
  for (let j = 0; j < 9; j++)
    r(
      cx - 12 + j * 3,
      foot + 1 + ((j + Math.floor(t * 6)) % 2),
      2,
      1,
      j % 3 ? 340 : 341,
    );
}
export function owlerFrames() {
  return [OWL, OWL_BLINK].map((sprite) => {
    const canvas = document.createElement('canvas');
    canvas.width = 24;
    canvas.height = 19;
    drawSprite(canvas, sprite, 1);
    return canvas;
  });
}
export function owlFlight(
  ctx: CanvasRenderingContext2D,
  r: Paint,
  frames: HTMLCanvasElement[],
  x: number,
  y: number,
  t: number,
  heading = 0,
  idle = 0,
) {
  const u = Math.round(x + (heading ? -19 * heading : 22 * Math.sin(0.73 * t))),
    v = Math.round(
      y - (heading ? 27 : 37) + 3 * Math.cos(t * 2.4) - (idle > 8 ? 3 : 0),
    );
  ctx.globalAlpha = 0.23;
  r(u - 4, y + 1, 8, 2, 38);
  ctx.globalAlpha = 1;
  for (const d of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const a = u + d * (4 + k),
        b = v + Math.sin(t * (heading ? 15 : 9)) * k * 0.9;
      r(a, b, 1, 5 - k, 1);
      r(a, b + 1, 1, 4 - k, 3);
    }
  ctx.drawImage(frames[t % 4 < 0.16 ? 1 : 0], u - 7, v - 6, 14, 11);
}

/** Cache contour-following fog on the terrain layer, preserving the surf. */
export function seaMist(
  base: HTMLCanvasElement,
  edges: (y: number) => number[],
  top: number,
  bottom: number,
  west: boolean,
  east: boolean,
  pal: string[],
  // Where the first region ends: fog hides the island beyond until it opens.
  edge = { north: -410, east: 700 },
) {
  if (west && east) return null;
  const layer = document.createElement('canvas');
  layer.width = base.width;
  layer.height = base.height;
  const brush = layer.getContext('2d');
  const east0 = canvas.w - canvas.ox;
  brush.translate(canvas.ox, canvas.oy);
  const sway = (v: number) =>
    9 * Math.sin(v / 39) + 4 * Math.sin(v / 11) + 2 * Math.cos(v / 7);
  for (let k = 0; k < 6; k++) {
    brush.globalAlpha = [0.58, 0.38, 0.27, 0.19, 0.12, 0.06][k];
    brush.fillStyle = pal[k < 2 ? 16 : 17];
    brush.beginPath();
    if (!west) {
      brush.moveTo(-canvas.ox, top);
      for (let y = top; y <= bottom + 5; y += 4)
        brush.lineTo(-26 + k * 9 + sway(y), y);
      brush.lineTo(-canvas.ox, bottom + 5);
      brush.closePath();
      brush.moveTo(east0, top);
      for (let x = east0; x >= -canvas.ox; x -= 4)
        brush.lineTo(x, edge.north - 30 + 8 * k + sway(x));
      brush.lineTo(-canvas.ox, top);
      brush.closePath();
    }
    if (!east) {
      brush.moveTo(east0, bottom + 5);
      for (let y = bottom + 5; y >= top - 5; y -= 4)
        brush.lineTo(edge.east + 35 - k * 9 + sway(y), y);
      brush.lineTo(east0, top);
      brush.closePath();
    }
    brush.fill();
  }
  brush.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 720; i++) {
    const x = -canvas.ox + 60 + noise(i + 4) * (canvas.w - 110),
      y = top + noise(i) * (bottom - top);
    const radius = 26 + noise(i + 18) * 68;
    const cloud = brush.createRadialGradient(x, y, 0, x, y, radius);
    cloud.addColorStop(0, pal[18]);
    cloud.addColorStop(1, pal[18] + '00');
    brush.fillStyle = cloud;
    brush.globalAlpha = 0.15 + noise(i + 9) * 0.25;
    brush.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let y = top; y <= bottom + 5; y++) {
    const [lo, hi] = edges(y);
    brush.clearRect(-canvas.ox, y, canvas.ox + lo + 3, 1);
    brush.clearRect(hi - 3, y, east0 + 4 - hi, 1);
  }
  return layer;
}

/** Slide along steep inlets without gaining speed from horizontal clamping. */
export function coastalStep(
  p: Point,
  dx: number,
  dy: number,
  limits: (y: number) => number[],
) {
  const max = Math.hypot(dx, dy);
  function move(f: number) {
    const y = p.y + dy * f,
      [a, b] = limits(y);
    return { x: Math.min(b, Math.max(a, p.x + dx)), y };
  }
  let next = move(1);
  if (Math.hypot(next.x - p.x, next.y - p.y) <= max + 0.001) return next;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) * 0.5,
      v = move(mid);
    if (Math.hypot(v.x - p.x, v.y - p.y) > max) hi = mid;
    else lo = mid;
  }
  next = move(lo);
  return next;
}
