import { workshop } from './islandBuildings.ts';
import { canvas } from '../lib/islandLayout.ts';
import type { Paint } from './islandPixels';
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
export function landscape(
  r: Paint,
  home: Point,
  built: boolean,
  woodshop: boolean,
  linked: boolean,
  shop: [number, number] = [0, 0],
) {
  const x = home.x,
    y = home.y;
  for (let j = -42; j <= 42; j++) {
    const h = Math.floor(Math.sqrt(1 - (j * j) / 1764) * 16);
    r(x + j, y - h, 1, 2 * h, 7);
    r(x + j, y - h + 3, 1, Math.max(0, 2 * h - 6), 10);
  }
  // Stepping stones and a picket fence lead off the porch steps, which sit
  // under the farmhouse door.
  const s = x + 13;
  for (let j = 0; j < 9; j++) {
    r(s - 4 + (j % 2), y + 7 + j * 5, 9, 4, 2);
    r(s - 3 + (j % 2), y + 7 + j * 5, 7, 3, 9);
  }
  for (const d of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const a = s + d * (16 + k * 8);
      r(a, y + 3, 3, 9, 1);
      r(a, y + 3, 2, 7, 3);
      r(a, y + 2, 3, 2, 9);
      r(a - 3, y + 7, 8, 2, 2);
    }
    r(s + d * 25, y + 11, 4, 3, 5);
    r(s + d * 25, y + 10, 2, 2, 25);
  }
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
export function falls(r: Paint, t: number, active: boolean) {
  // Rock shelves, mossy ledges and a branching stream above the lip.
  for (let i = -73; i <= 73; i++) {
    const edge = Math.abs(i) / 74,
      foot = -260 - Math.round(edge * edge * 20 + Math.sin(i / 4) * 2);
    const lip = -326 + Math.round(36 * edge ** 3 + Math.cos(i / 5) * 2);
    const x = 36 + i;
    r(x, lip, 1, foot - lip, 16);
    for (let j = 0; j < 3; j++) {
      const v =
        lip + Math.round((foot - lip) * j * 0.29 + Math.sin(i / 6 + j) * 2);
      const ridge = (i + j * 7 + 96) % 19;
      r(x, v + 1, 1, Math.floor((foot - lip) * 0.23), ridge < 4 ? 16 : 17);
      if (ridge > 3) r(x, v + 2, 1, 2, 18);
      if (ridge > 6 && j !== 1) r(x, v - 1, 1, 3, j === 0 ? 6 : 5);
      if (ridge === 12) r(x, v, 1, 6 + noise(i) * 6, 5);
    }
    r(x, lip - 2, 1, 4, 5);
    r(x, lip - 3, 1, 2, 7);
    if (Math.abs(i) < 28) r(x, lip - 3, 1, 9, 13);
  }
  for (let j = 0; j < 16; j++) {
    const x = 36 + (j % 2 ? 1 : -1) * (26 + noise(j) * 35),
      y = -260 - noise(j + 53) * 12;
    r(x, y, 8, 5, 16);
    r(x + 1, y - 1, 6, 4, 17);
    r(x + 2, y - 2, 4, 2, 18);
    if (j % 3 === 0) {
      r(x + 1, y - 7, 2, 6, 5);
      r(x - 1, y - 8, 4, 2, 7);
    }
  }
  for (let j = 0; j < 49; j++) {
    const u = 12 + j,
      v = -324 + Math.cos(j / 5) * 2;
    r(u, v, 1, 53, j % 5 ? 13 : 14);
    r(u, v, 1, 4 + noise(j) * 4, 18);
    r(u, v + ((t * 45 + j * 11) % 42), 1, 8 + noise(j) * 6, j % 3 ? 14 : 15);
  }
  for (let j = 0; j < 32; j++) {
    const f = (t * 1.5 + noise(j)) % 1;
    const u = 10 + j * 1.7,
      v = -272 + Math.cos(t * 5 + j) * 2;
    r(u, v, 5, 3, 18);
    r(u, v - 2, 3, 3, 15);
    r(u + f * 5, v - 12 * Math.sin(f * Math.PI), 1, 2, 15);
  }
  for (let i = 0; i < 4; i++) r(-26 + i * 8, -288, 3, 37, 2);
  r(-33, -282, 42, 4, 1);
  r(-33, -281, 42, 2, 9);
  const a = active ? t * 1.17 : t * 0.27;
  for (let k = 0; k < 144; k++) {
    const th = (k * Math.PI) / 72;
    for (const d of [19, 23])
      r(-10 + Math.cos(th) * d, -276 + Math.sin(th) * d, 3, 3, 1);
    r(-10 + Math.cos(th) * 21, -276 + Math.sin(th) * 21, 2, 2, 3);
  }
  for (let i = 0; i < 12; i++) {
    const u = Math.cos(a + (i * Math.PI) / 6),
      v = Math.sin(a + (i * Math.PI) / 6);
    for (let j = 0; j < 20; j++) r(-10 + u * j, -276 + v * j, 2, 2, 2);
    r(-12 + u * 24, -278 + v * 24, 6, 5, 1);
    r(-11 + u * 24, -277 + v * 24, 5, 3, 9);
  }
  r(-13, -279, 9, 9, 1);
  r(-12, -278, 7, 7, 9);
  r(-10, -276, 3, 3, 16);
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
