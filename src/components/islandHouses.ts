// Island houses in a three-quarter view: big tiled roofs seen from above
// with a shaded side slope, board walls with corner posts, deep window and
// door frames, stone foundations and a soft shadow on the ground.

/**
 * Which farmhouse design is drawn. The comparison designs B and C can only
 * be picked in a development build (localStorage 'isle-house' = 'B' or 'C');
 * players always get the current design until one is chosen.
 */
export const houseDesign: 'A' | 'B' | 'C' = (() => {
  try {
    const env = (import.meta as unknown as { env?: { DEV?: boolean } }).env;
    if (!env?.DEV || typeof localStorage === 'undefined') return 'A';
    const v = localStorage.getItem('isle-house');
    return v === 'B' || v === 'C' ? v : 'A';
  } catch {
    return 'A';
  }
})();
import type { Paint } from './islandPixels';
import { farmAnchorsA, farmRoofA, farmhouseA } from './islandFarmhouse.ts';
import {
  farmRoofB,
  farmRoofC,
  farmhouseB,
  farmhouseC,
} from './islandFarmhouseBC.ts';

const grain = (i: number) => ((i * 7919) % 97) / 97;
type Tones = readonly [number, number, number];

/** Light, body and shadow tones for each roof colour a player can pick. */
export const roofTones: Record<number, Tones> = {
  20: [21, 20, 19],
  19: [20, 19, 1],
  12: [15, 12, 27],
  11: [14, 11, 0],
  25: [26, 25, 24],
  23: [24, 23, 22],
  15: [15, 18, 17],
  17: [18, 17, 16],
  5: [6, 5, 4],
  13: [14, 13, 0],
};

/** One pixel row of roof tiles between columns a and b. */
function tileRow(
  r: Paint,
  v: number,
  a: number,
  b: number,
  course: number,
  k: number,
  [hi, mid, lo]: Tones,
  origin: number,
) {
  if (b <= a) return;
  if (k === 4) {
    r(a, v, b - a, 1, lo === 1 ? 0 : 1);
    return;
  }
  r(a, v, b - a, 1, k === 0 ? hi : k === 3 ? lo : mid);
  if (k === 0) return;
  const off = (course % 2) * 4;
  for (let u = a + ((((origin + off - a) % 8) + 8) % 8); u < b; u += 8) {
    r(u, v, 1, 1, k === 3 ? 1 : lo);
    if (k === 1 && u + 1 < b) r(u + 1, v, 1, 1, hi);
  }
}

/**
 * A hipped roof seen from above: the front face in courses of tiles, a
 * shaded right hip so the roof reads as a solid, a ridge cap and a fascia.
 */
function hipRoof(
  r: Paint,
  cx: number,
  eave: number,
  half: number,
  ridge: number,
  top: number,
  tones: Tones,
) {
  const shade: Tones = [tones[1], tones[2], 1];
  const height = eave - ridge;
  for (let v = ridge; v < eave; v++) {
    const f = (v - ridge) / height,
      a = Math.round(top + (half - top) * f),
      hip = Math.round(top + (half - 11 - top) * f),
      k = (v - ridge) % 5,
      course = Math.floor((v - ridge) / 5);
    r(cx - a - 2, v, 2, 1, 1);
    r(cx + a, v, 2, 1, 1);
    tileRow(r, v, cx - a, cx + hip, course, k, tones, cx);
    tileRow(r, v, cx + hip + 1, cx + a, course, k, shade, cx);
    r(cx + hip, v, 1, 1, 1);
    if (k !== 4) r(cx - a, v, 1, 1, tones[0]);
  }
  // Ridge cap with a lit top edge.
  r(cx - top - 2, ridge - 4, top * 2 + 4, 5, 1);
  r(cx - top - 1, ridge - 3, top * 2 + 2, 3, tones[1]);
  r(cx - top - 1, ridge - 3, top * 2 + 2, 1, tones[0]);
  r(cx + top - 8, ridge - 3, 9, 3, tones[2]);
  // Fascia board along the eave.
  r(cx - half - 3, eave, half * 2 + 6, 4, 1);
  r(cx - half - 2, eave, half * 2 + 4, 2, 2);
  r(cx - half - 2, eave, half * 2 + 4, 1, 27);
}

/**
 * A barn's gambrel roof: a steep lower pitch and a gentler upper one, both
 * in stone tiles, with a dark knee line between them.
 */
function gambrel(
  r: Paint,
  cx: number,
  eave: number,
  half: number,
  ridge: number,
  tones: Tones,
) {
  const shade: Tones = [tones[1], tones[2], 1];
  const knee = ridge + Math.round((eave - ridge) * 0.5);
  for (let v = ridge; v < eave; v++) {
    const a =
      v >= knee
        ? Math.round(half - 3 + (3 * (v - knee)) / (eave - knee))
        : Math.round(half - 3 - 16 * ((knee - v) / (knee - ridge)) ** 1.7);
    const k = (v - ridge) % 5,
      course = Math.floor((v - ridge) / 5),
      side = Math.round(a * 0.78);
    r(cx - a - 2, v, 2, 1, 1);
    r(cx + a, v, 2, 1, 1);
    tileRow(r, v, cx - a, cx + side, course, k, tones, cx);
    tileRow(r, v, cx + side, cx + a, course, k, shade, cx);
    if (k !== 4) r(cx - a, v, 1, 1, tones[0]);
  }
  r(cx - half, knee - 1, half * 2, 2, 1);
  r(cx - half + 2, knee + 1, half * 2 - 4, 1, tones[0]);
  const top = half - 19;
  r(cx - top - 2, ridge - 3, top * 2 + 4, 4, 1);
  r(cx - top - 1, ridge - 2, top * 2 + 2, 2, tones[0]);
  r(cx - half - 3, eave, half * 2 + 6, 3, 1);
  r(cx - half - 2, eave, half * 2 + 4, 1, 15);
}

/** Vertical board-and-batten siding: [light, body, seam, shade]. */
function boards(
  r: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  [light, body, seam, shade]: readonly number[],
) {
  r(x, y, w, h, body);
  for (let u = x + 2; u < x + w; u += 6) {
    r(u, y, 1, h, seam);
    if (u + 1 < x + w) r(u + 1, y, 1, h, light);
  }
  for (let i = 0; i < Math.floor((w * h) / 90); i++)
    r(
      x + 3 + grain(i + x) * (w - 6),
      y + 4 + grain(i * 31 + y + 7) * (h - 8),
      1,
      2,
      seam,
    );
  r(x, y + h - 2, w, 2, shade);
}

/** Courses of grey stone, some lighter, a few mossy. */
function stones(r: Paint, x: number, y: number, w: number, h: number) {
  r(x, y, w, h, 16);
  for (let v = y, k = 0; v < y + h; v += 5, k++)
    for (let u = x - (k % 2) * 5; u < x + w; u += 10) {
      const a = Math.max(x, u + 1),
        b = Math.min(x + w, u + 10),
        rows = Math.min(4, y + h - v);
      if (b <= a || rows < 1) continue;
      const tone = grain(u * 3 + v) > 0.6 ? 18 : 17;
      r(a, v, b - a, rows, tone);
      r(a, v, b - a, 1, tone === 18 ? 15 : 18);
      if (rows === 4) r(a, v + 3, b - a, 1, tone === 18 ? 17 : 16);
      if (grain(u + v * 5) > 0.85) r(a + 1, v + rows - 1, 3, 1, 6);
    }
}

/** A stone plinth with a lit top lip. */
function foundation(r: Paint, x: number, y: number, w: number, h: number) {
  r(x - 1, y - h - 1, w + 2, h + 2, 1);
  stones(r, x, y - h, w, h);
  r(x, y - h, w, 1, 18);
}

/** Corner posts give the walls their thickness. */
function posts(
  r: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  face: number,
  edge: number,
) {
  for (const u of [x - 3, x + w - 1]) {
    r(u, y - 1, 5, h + 1, 1);
    r(u + 1, y, 3, h, face);
    r(u + 1, y, 1, h, edge);
  }
}

/** A deep window: dark outline, trim, recessed glass, sill and shutters. */
function window3d(
  r: Paint,
  cx: number,
  top: number,
  w: number,
  h: number,
  trim: Tones,
  shutter?: Tones,
) {
  const [hi, mid, lo] = trim,
    x = cx - w / 2;
  if (shutter)
    for (const u of [x - 7, x + w + 3]) {
      r(u, top - 2, 5, h + 4, 1);
      r(u + 1, top - 1, 3, h + 2, shutter[1]);
      r(u + 1, top - 1, 1, h + 2, shutter[0]);
      for (let v = top + 1; v < top + h; v += 3) r(u + 1, v, 3, 1, shutter[2]);
    }
  r(x - 3, top - 3, w + 6, h + 5, 1);
  r(x - 2, top - 2, w + 4, h + 3, mid);
  r(x - 2, top - 2, w + 4, 1, hi);
  r(x, top, w, h, 11);
  r(x, top, w, Math.ceil(h / 2) - 1, 14);
  // The recess throws a shadow across the top and left of the glass.
  r(x, top, w, 1, 39);
  r(x, top, 1, h, 39);
  r(x + 2, top + 2, 2, 1, 15);
  r(x + 3, top + 3, 1, 1, 15);
  r(x + Math.floor(w / 2), top, 1, h, mid);
  r(x, top + Math.floor(h / 2), w, 1, mid);
  // Sill.
  r(x - 4, top + h, w + 8, 3, 1);
  r(x - 3, top + h, w + 6, 1, hi);
  r(x - 3, top + h + 1, w + 6, 1, lo);
}

/** A panelled door set back in a trimmed frame, with a glazed top. */
function door3d(
  r: Paint,
  cx: number,
  y: number,
  h: number,
  paint: Tones,
  trim: Tones,
) {
  const [hi, mid, lo] = paint;
  r(cx - 9, y - h - 3, 18, h + 3, 1);
  r(cx - 8, y - h - 2, 16, h + 2, trim[1]);
  r(cx - 8, y - h - 2, 16, 1, trim[0]);
  r(cx - 6, y - h, 12, h, mid);
  r(cx - 6, y - h, 12, 2, 1);
  r(cx - 6, y - h, 1, h, lo);
  for (const u of [-4, 1])
    for (const [v, k] of [
      [9, Math.round(h / 2) - 9],
      [Math.round(h / 2) + 2, Math.round(h / 2) - 5],
    ]) {
      r(cx + u, y - h + v, 4, k, lo);
      r(cx + u, y - h + v, 4, 1, hi);
    }
  r(cx - 4, y - h + 3, 8, 4, 1);
  r(cx - 3, y - h + 4, 6, 2, 14);
  r(cx + 3, y - Math.round(h / 2), 2, 2, 12);
}

/** Wooden steps up to the door. */
function steps(r: Paint, cx: number, y: number) {
  for (let i = 0; i < 2; i++) {
    const w = 22 + i * 6;
    r(cx - w / 2 - 1, y - 2 + i * 3, w + 2, 4, 1);
    r(cx - w / 2, y - 2 + i * 3, w, 2, 27);
    r(cx - w / 2, y - 2 + i * 3, w, 1, 9);
  }
}

/** A stone chimney with a lit cap and a shaded side. */
function chimney(r: Paint, x: number, top: number, bottom: number) {
  r(x - 1, top - 1, 15, bottom - top + 1, 1);
  stones(r, x, top, 10, bottom - top);
  r(x + 10, top, 3, bottom - top, 16);
  r(x - 3, top - 4, 18, 5, 1);
  r(x - 2, top - 3, 16, 2, 18);
  r(x - 2, top - 3, 16, 1, 15);
  r(x + 11, top - 3, 3, 3, 17);
  r(x + 1, top - 5, 10, 1, 0);
}

export type CabinKind = 'home' | 'coop' | 'lookout' | 'harbor';

/**
 * Island houses in a three-quarter view. They share one footprint: walls
 * 80 wide and 30 high on a stone plinth, the roof rising well above them.
 */
export function cabin(
  r: Paint,
  x: number,
  y: number,
  kind: CabinKind,
  colour = 20,
  flag = false,
) {
  if (kind === 'home') {
    void colour;
    (houseDesign === 'B'
      ? farmhouseB
      : houseDesign === 'C'
        ? farmhouseC
        : farmhouseA)(r, x, y);
    if (flag) {
      // The pole stands on the ridge, so it never floats in the air.
      const f = x + FARM.flag,
        foot = y + FARM.peak + 2,
        top = foot - 30;
      r(f, top, 2, 30, 1);
      r(f + 2, top, 16, 10, 1);
      r(f + 2, top + 1, 15, 8, 11);
      r(f + 2, top + 1, 15, 2, 14);
    }
    return;
  }
  // Shadow on the grass: along the front and off to the right.
  for (let i = 0; i < 4; i++) r(x - 46 + i, y + i, 96 - i, 1, 5);
  for (let v = y - 40; v < y + 4; v++)
    r(x + 46, v, Math.min(9, Math.max(0, Math.round((v - y + 40) / 3))), 1, 5);
  const roofCol = kind === 'lookout' ? 17 : kind === 'harbor' ? 5 : colour;
  const tones = roofTones[roofCol] ?? roofTones[20];
  const wall = kind === 'coop' ? [20, 19, 1, 2] : [14, 13, 48, 49];
  r(x - 42, y - 37, 84, 32, 1);
  if (kind === 'lookout') stones(r, x - 40, y - 36, 80, 30);
  else boards(r, x - 40, y - 36, 80, 30, wall);
  if (kind === 'coop') {
    posts(r, x - 40, y - 36, 80, 30, 15, 35);
    r(x - 40, y - 36, 80, 2, 15);
  } else posts(r, x - 40, y - 36, 80, 30, 27, 9);
  // Shade under the eave.
  r(x - 40, y - 36, 80, 3, kind === 'lookout' ? 16 : wall[3]);
  r(x - 40, y - 33, 80, 1, kind === 'lookout' ? 17 : wall[2]);
  foundation(r, x - 45, y, 90, 6);
  const brown: Tones = [27, 2, 1],
    cream: Tones = [35, 15, 18],
    red: Tones = [20, 19, 1];

  if (kind === 'coop') {
    gambrel(r, x, y - 40, 47, y - 84, [18, 17, 16]);
    // A cream-trimmed hay-loft window in the roof.
    r(x - 8, y - 72, 16, 13, 1);
    r(x - 7, y - 71, 14, 11, 15);
    r(x - 5, y - 69, 10, 8, 2);
    r(x - 5, y - 69, 10, 2, 1);
    for (let i = 0; i < 4; i++) r(x - 4 + i * 3, y - 64 + (i % 2), 2, 3, 12);
    // A people door, the rolling door with its track, and an X-braced panel.
    door3d(r, x - 27, y - 6, 24, [3, 2, 1], cream);
    r(x - 10, y - 33, 36, 3, 1);
    r(x - 9, y - 33, 34, 1, 17);
    r(x - 7, y - 30, 30, 25, 1);
    r(x - 6, y - 29, 28, 24, 15);
    for (let v = y - 27; v < y - 6; v += 2) {
      r(x - 4, v, 24, 1, 27);
      r(x - 4, v + 1, 24, 1, 3);
    }
    r(x - 4, y - 27, 24, 1, 1);
    r(x + 6, y - 15, 4, 2, 16);
    r(x + 27, y - 30, 11, 25, 1);
    r(x + 28, y - 29, 9, 23, red[1]);
    r(x + 28, y - 29, 9, 1, 15);
    r(x + 28, y - 7, 9, 1, 15);
    for (let i = 0; i < 9; i++) {
      r(x + 28 + i, y - 29 + Math.round(i * 2.5), 1, 2, 15);
      r(x + 36 - i, y - 29 + Math.round(i * 2.5), 1, 2, 15);
    }
    // The hens' hatch and ramp.
    r(x - 16, y - 15, 7, 9, 1);
    r(x - 15, y - 14, 5, 8, 0);
    for (let i = 0; i < 5; i++) r(x - 16 + i, y - 6 + i, 8, 1, i % 2 ? 2 : 27);
    for (let i = 0; i < 5; i++) r(x - 36 + i * 4, y + 1, 2, 2, 12);
  } else if (kind === 'lookout') {
    chimney(r, x - 33, y - 98, y - 52);
    hipRoof(r, x, y - 40, 47, y - 84, 28, tones);
    for (const u of [-24, 24])
      window3d(r, x + u, y - 29, 10, 12, brown, roofTones[5]);
    door3d(r, x, y - 1, 28, [6, 5, 4], brown);
    steps(r, x, y + 1);
  } else {
    hipRoof(r, x, y - 40, 47, y - 82, 28, tones);
    window3d(r, x - 22, y - 29, 10, 12, cream, roofTones[12]);
    door3d(r, x + 6, y - 1, 28, [21, 20, 19], cream);
    steps(r, x + 6, y + 1);
    // A life ring, a hanging net and a coil of rope.
    r(x + 21, y - 31, 13, 13, 1);
    r(x + 22, y - 30, 11, 11, 15);
    r(x + 25, y - 27, 5, 5, 1);
    r(x + 26, y - 26, 3, 3, 13);
    for (const [u, v] of [
      [22, -26],
      [30, -26],
      [26, -30],
      [26, -22],
    ])
      r(x + u, y + v, 3, 3, 20);
    for (let i = 0; i < 6; i++) r(x - 37 + i * 3, y - 34 + (i % 2), 1, 13, 18);
    r(x - 37, y - 29, 16, 1, 18);
    r(x - 37, y - 25, 16, 1, 18);
    r(x + 32, y - 5, 10, 5, 1);
    r(x + 33, y - 5, 8, 4, 3);
    r(x + 35, y - 4, 4, 1, 2);
  }
  if (flag) {
    r(x - 34, y - 116, 2, 34, 1);
    r(x - 32, y - 116, 16, 10, 1);
    r(x - 32, y - 115, 15, 8, 11);
    r(x - 32, y - 115, 15, 2, 14);
  }
}

/**
 * The farmhouse, drawn the way the reference farmhouse is: a tall front
 * gable whose two tiled slopes are seen from above, cream board walls, a
 * plank porch along the front with steps, firewood stacked under a lean-to
 * on the left and a stone chimney through the right slope. (x, y) is the
 * middle of the porch's front edge on the ground.
 */
export function farmhouse(r: Paint, x: number, y: number, colour = 19) {
  const [hi, mid, lo] = roofTones[colour] ?? roofTones[19];
  const cx = x - 2,
    peak = y - 106,
    eave = y - 56,
    span = eave - peak;
  // Ground shadow to the lower right.
  for (let i = 0; i < 4; i++) r(x - 44 + i * 3, y + 1 + i, 94 - i * 2, 1, 5);
  r(x + 40, y - 40, 7, 41, 5);

  // Woodpile under a lean-to on the left.
  r(x - 47, y - 44, 15, 34, 0);
  r(x - 46, y - 42, 13, 31, 1);
  for (let v = 0; v < 5; v++)
    for (let u = 0; u < 3; u++) {
      const lx = x - 46 + u * 4 + (v % 2) * 2,
        ly = y - 40 + v * 6;
      if (lx + 4 > x - 33) continue;
      r(lx + 1, ly, 3, 5, 2);
      r(lx, ly + 1, 5, 3, 2);
      r(lx + 1, ly + 1, 3, 3, 27);
      r(lx + 2, ly + 1, 1, 3, 9);
      r(lx + 1, ly + 2, 3, 1, 9);
      r(lx + 2, ly + 2, 1, 1, 3);
    }
  // The lean-to roof, sloping down to the left.
  for (let i = 0; i < 9; i++) {
    const a = x - 52 + Math.floor(i * 0.5);
    r(
      a,
      y - 52 + i,
      x - 32 - a,
      1,
      i === 0 ? 0 : i < 3 ? hi : i < 7 ? mid : lo,
    );
    r(a, y - 52 + i, 1, 1, 0);
  }
  r(x - 52, y - 43, 21, 1, 0);

  // Right side wall seen at an angle (darker boards).
  r(x + 30, y - 56, 10, 47, 0);
  r(x + 31, y - 54, 8, 44, 27);
  for (let u = x + 33; u < x + 39; u += 3) r(u, y - 54, 1, 44, 2);
  r(x + 31, y - 54, 8, 4, 2);

  // Front wall: cream boards with dark seams and corner posts.
  r(x - 35, y - 57, 66, 47, 0);
  r(x - 34, y - 56, 64, 46, 10);
  for (let u = x - 32; u < x + 30; u += 5) {
    r(u, y - 56, 1, 46, 9);
    r(u + 1, y - 56, 1, 46, 47);
  }
  for (let i = 0; i < 20; i++)
    r(x - 32 + grain(i * 13) * 60, y - 52 + grain(i * 7 + 3) * 38, 1, 2, 9);
  r(x - 34, y - 56, 64, 3, 9);
  r(x - 34, y - 53, 64, 1, 27);
  r(x - 35, y - 56, 3, 46, 27);
  r(x - 34, y - 56, 1, 46, 3);
  r(x + 27, y - 56, 3, 46, 27);
  r(x + 27, y - 56, 1, 46, 3);
  r(x - 34, y - 14, 64, 4, 27);
  r(x - 34, y - 14, 64, 1, 9);

  // Window with shutters and a flower box, left of the door.
  const win = (wx: number, wy: number) => {
    r(wx - 9, wy - 1, 18, 14, 0);
    r(wx - 8, wy, 16, 12, colour === 19 || colour === 20 ? 19 : 2);
    r(wx - 8, wy, 1, 12, 20);
    r(wx + 7, wy, 1, 12, 20);
    r(wx - 7, wy, 14, 12, 0);
    r(wx - 6, wy + 1, 12, 10, 47);
    r(wx - 5, wy + 2, 10, 8, 11);
    r(wx - 5, wy + 2, 10, 3, 36);
    r(wx - 5, wy + 2, 3, 2, 14);
    r(wx, wy + 2, 1, 8, 47);
    r(wx - 5, wy + 6, 10, 1, 47);
    r(wx - 8, wy + 12, 16, 3, 0);
    r(wx - 7, wy + 12, 14, 2, 2);
    r(wx - 7, wy + 12, 14, 1, 3);
  };
  win(x - 15, y - 44);
  // Red door with a small window and a door mat.
  r(x + 6, y - 39, 15, 29, 0);
  r(x + 7, y - 38, 13, 28, 19);
  r(x + 7, y - 38, 13, 1, 20);
  r(x + 8, y - 37, 1, 26, 20);
  r(x + 10, y - 35, 7, 5, 0);
  r(x + 11, y - 34, 5, 3, 36);
  r(x + 11, y - 34, 2, 1, 14);
  r(x + 9, y - 27, 9, 1, 1);
  r(x + 9, y - 21, 9, 1, 1);
  r(x + 17, y - 24, 2, 2, 12);
  r(x + 6, y - 11, 15, 2, 5);
  r(x + 7, y - 11, 13, 1, 6);

  // Front gable and roof slopes, row by row from the peak to the eave.
  for (let v = peak; v < eave; v++) {
    const t = (v - peak) / span,
      outer = Math.round(11 + 36 * t),
      g = Math.max(0, Math.round(34 * ((t - 0.1) / 0.9))),
      k = (v - peak) % 4,
      course = Math.floor((v - peak) / 4);
    r(cx - outer - 1, v, outer * 2 + 2, 1, 0);
    const slope = (a: number, b: number, side: number) => {
      if (b <= a) return;
      const [l, m, d] = side < 0 ? [hi, mid, lo] : [mid, lo, 1];
      r(a, v, b - a, 1, k === 0 ? l : k === 3 ? d : m);
      if (k === 1 || k === 2) {
        const off = (course % 2) * 3;
        for (let u = a + ((((cx + off - a) % 6) + 6) % 6); u < b; u += 6)
          r(u, v, 1, 1, d);
      }
    };
    if (g <= 0) {
      slope(cx - outer, cx, -1);
      slope(cx, cx + outer, 1);
      continue;
    }
    slope(cx - outer, cx - g - 3, -1);
    slope(cx + g + 3, cx + outer, 1);
    // Fascia boards along both gable edges.
    r(cx - g - 3, v, 3, 1, 0);
    r(cx - g - 2, v, 1, 1, 3);
    r(cx + g, v, 3, 1, 0);
    r(cx + g + 1, v, 1, 1, 3);
    // Gable wall in cream boards.
    r(cx - g, v, g * 2, 1, 10);
    for (let u = x - 32; u < cx + g; u += 5)
      if (u > cx - g) {
        r(u, v, 1, 1, 9);
        if (u + 1 < cx + g) r(u + 1, v, 1, 1, 47);
      }
  }
  // Ridge cap.
  r(cx - 12, peak - 3, 24, 4, 0);
  r(cx - 11, peak - 2, 22, 2, hi);
  r(cx - 11, peak - 1, 22, 1, mid);
  // Eave fascia across the front.
  r(cx - 48, eave, 96, 3, 0);
  r(cx - 47, eave, 94, 1, lo);
  // Gable window.
  r(cx - 8, y - 84, 16, 12, 0);
  r(cx - 7, y - 83, 14, 10, 47);
  r(cx - 6, y - 82, 12, 8, 11);
  r(cx - 6, y - 82, 12, 3, 36);
  r(cx - 6, y - 82, 3, 2, 14);
  r(cx - 1, y - 82, 1, 8, 47);
  r(cx - 6, y - 78, 12, 1, 47);

  // Stone chimney through the right slope.
  r(x + 18, y - 116, 13, 38, 0);
  r(x + 19, y - 115, 11, 36, 16);
  for (let v = 0; v < 9; v++)
    for (let u = (v % 2) * 3; u < 11; u += 6) {
      const a = Math.max(0, u),
        b = Math.min(11, u + 5);
      r(
        x + 19 + a,
        y - 114 + v * 4,
        b - a,
        3,
        grain(u + v * 3) > 0.5 ? 18 : 17,
      );
      r(x + 19 + a, y - 114 + v * 4, b - a, 1, 33);
    }
  r(x + 17, y - 118, 15, 4, 0);
  r(x + 18, y - 117, 13, 2, 18);
  r(x + 20, y - 116, 9, 1, 1);

  // Plank porch across the front, with posts at its corners and steps.
  r(x - 47, y - 12, 92, 13, 0);
  r(x - 46, y - 11, 90, 6, 3);
  for (let v = 0; v < 6; v += 2) r(x - 46, y - 11 + v, 90, 1, 27);
  for (let u = x - 44; u < x + 44; u += 11)
    r(u, y - 10 + ((u >> 2) % 2) * 2, 1, 2, 2);
  r(x - 46, y - 5, 90, 5, 2);
  for (let u = x - 45; u < x + 44; u += 4) r(u, y - 5, 2, 5, 27);
  r(x - 46, y - 5, 90, 1, 1);
  const d = x + FARM.door;
  r(d - 10, y - 5, 20, 9, 0);
  r(d - 9, y - 4, 18, 3, 3);
  r(d - 9, y - 4, 18, 1, 9);
  r(d - 9, y, 18, 3, 27);
  r(d - 9, y, 18, 1, 3);
}

/**
 * Where the farmhouse's parts sit, relative to the point it is drawn at, so
 * smoke, lit windows, snow and holiday trim line up with the sprite.
 */
const anchorsA = farmAnchorsA();
export const FARM = {
  // Relative to the house's centre and the foot of its front wall. These
  // are the solid farmhouse A (islandFarmhouse.ts), which the game draws;
  // screen positions follow the projection in use.
  door: anchorsA.door,
  doorTop: anchorsA.doorTop,
  doorWidth: anchorsA.doorWidth,
  doorHeight: anchorsA.doorHeight,
  window: anchorsA.window,
  gableWindow: anchorsA.gableWindow,
  chimney: anchorsA.chimney,
  peak: anchorsA.peak,
  eave: anchorsA.eave,
  half: 50,
  left: -50,
  right: 50,
  porch: 11,
  // More windows that light up at dusk, whether the main window has a
  // flower box drawn over it, how the roof is shaped (for snow), where the
  // flag flies, and where the foot of the steps meets the yard.
  extra: [] as { x: number; y: number; w: number; h: number }[],
  box: false,
  roof: 'kit' as 'gable' | 'hip' | 'front' | 'kit',
  mask: farmRoofA as ((u: number, v: number) => number) | undefined,
  flag: 36,
  steps: anchorsA.steps,
  /** Where holiday things stand in the yard. */
  yard: { x: -40, y: 16 },
};
// Where the parts of designs B and C sit, so the lit windows, smoke and
// snow follow whichever house is drawn. The door stays put in all three.
if (houseDesign === 'B')
  Object.assign(FARM, {
    doorTop: -30,
    doorHeight: 30,
    doorWidth: 16,
    window: { x: -31, y: -29, w: 9, h: 9 },
    gableWindow: { x: -11, y: -29, w: 0, h: 0 },
    extra: [{ x: -11, y: -29, w: 9, h: 9 }],
    chimney: { x: 61, y: -91 },
    peak: -75,
    eave: -32,
    half: 49,
    porch: 4,
    mask: farmRoofB,
    steps: { x: 14, y: 5 },
  });
if (houseDesign === 'C')
  Object.assign(FARM, {
    doorTop: -31,
    doorHeight: 26,
    window: { x: -3, y: -27, w: 8, h: 13 },
    gableWindow: { x: 15, y: -57, w: 8, h: 10 },
    extra: [
      { x: 35, y: -27, w: 8, h: 13 },
      { x: -34, y: -24, w: 12, h: 9 },
    ],
    chimney: { x: -23, y: -71 },
    peak: -87,
    eave: -38,
    half: 52,
    porch: 11,
    mask: farmRoofC,
    flag: 36,
    steps: { x: 7, y: 12 },
  });
