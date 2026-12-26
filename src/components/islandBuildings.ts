import { DEPTH, disc, hash, revolve } from './islandSolid.ts';
import { box, castShadow } from './islandBuild.ts';
// Detailed village buildings: shingled roofs, planked walls with grain,
// framed windows, stone footings and soft shadows.
type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

const grain = (i: number) => ((i * 7919) % 97) / 97;

/** Rows of overlapping shingles over a gable, widest at the eaves. */
export function shingles(
  r: Paint,
  cx: number,
  top: number,
  eave: number,
  rows: number,
  light: number,
  dark: number,
) {
  for (let j = 0; j < rows; j++) {
    const half = Math.round(
        eave / 2 - ((rows - 1 - j) * eave) / 2 / rows / 1.6,
      ),
      y = top + j * 3;
    r(cx - half - 1, y, half * 2 + 2, 4, 1);
    r(cx - half, y, half * 2, 3, j % 2 ? light : dark);
    for (let i = -half + (j % 2) * 3; i < half; i += 6)
      r(cx + i, y + 1, 1, 2, 1);
    r(cx - half, y, half * 2, 1, j % 2 ? dark : light);
  }
  r(cx - 2, top - 2, 4, 3, 1);
}

/** A planked wall with knots and a darker grain line every board. */
export function planks(
  r: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  base = 3,
) {
  r(x - 1, y - 1, w + 2, h + 2, 1);
  r(x, y, w, h, base);
  for (let j = 3; j < h; j += 4) r(x, y + j, w, 1, 2);
  for (let i = 0; i < Math.floor((w * h) / 60); i++)
    r(
      x + 2 + grain(i + x) * (w - 4),
      y + 1 + grain(i * 31 + y + 7) * (h - 3),
      2,
      1,
      1,
    );
  r(x, y, w, 1, 27);
}

export function window(
  r: Paint,
  x: number,
  y: number,
  w = 10,
  h = 9,
  lit = false,
) {
  r(x - 1, y - 1, w + 2, h + 2, 1);
  r(x, y, w, h, lit ? 12 : 11);
  r(x, y, w, Math.floor(h / 2), lit ? 21 : 14);
  r(x + 1, y + 1, 2, 2, 15);
  r(x + Math.floor(w / 2), y, 1, h, 2);
  r(x, y + Math.floor(h / 2), w, 1, 2);
  r(x - 2, y + h + 1, w + 4, 2, 15);
  r(x - 2, y + h + 2, w + 4, 1, 27);
}

/** Grey stones set in mortar along the foot of a wall. */
export function footing(r: Paint, x: number, y: number, w: number) {
  r(x - 1, y, w + 2, 5, 16);
  for (let i = 0; i < w; i += 5) {
    r(x + i, y + 1, 4, 3, (i / 5) % 2 ? 17 : 18);
    r(x + i, y + 1, 4, 1, 15);
  }
}

/** The sawmill: a timber workshop with a shingled roof, open bay, saw
 * horse and a stack of log ends. */
export function workshop(
  r: Paint,
  x: number,
  y: number,
  upgraded: boolean,
  lit: boolean,
) {
  // Ground shadow and worn earth.
  r(x - 40, y - 2, 86, 6, 5);
  r(x - 36, y + 2, 78, 4, 27);
  // Walls.
  planks(r, x - 34, y - 26, 68, 24);
  footing(r, x - 35, y - 3, 70);
  // Open bay with the saw bench inside.
  r(x - 9, y - 20, 22, 18, 1);
  r(x - 8, y - 19, 20, 17, 1);
  r(x - 6, y - 9, 16, 3, 27);
  r(x - 6, y - 10, 16, 1, 9);
  r(x - 5, y - 6, 2, 4, 2);
  r(x + 7, y - 6, 2, 4, 2);
  for (let i = 0; i < 5; i++) r(x - 2 + i * 2, y - 13 + (i % 2), 1, 3, 18);
  r(x - 10, y - 21, 24, 2, 2);
  // Windows either side.
  window(r, x - 28, y - 20, 11, 9, lit);
  window(r, x + 19, y - 20, 11, 9, lit);
  // Corner posts.
  for (const u of [x - 35, x + 33]) {
    r(u, y - 27, 3, 25, 1);
    r(u + 1, y - 26, 1, 23, 2);
  }
  // Roof with a ridge board and a chimney.
  r(x + 16, y - 52, 7, 14, 1);
  r(x + 17, y - 51, 5, 12, 19);
  for (let j = 0; j < 4; j++) r(x + 17, y - 49 + j * 3, 5, 1, 19);
  shingles(r, x, y - 46, 82, 7, upgraded ? 20 : 27, upgraded ? 19 : 2);
  r(x - 42, y - 27, 84, 2, 1);
  // Sign over the bay: a saw.
  r(x - 7, y - 33, 18, 7, 1);
  r(x - 6, y - 32, 16, 5, 9);
  r(x - 4, y - 30, 10, 2, 18);
  for (let i = 0; i < 5; i++) r(x - 4 + i * 2, y - 28, 1, 1, 16);
  r(x + 6, y - 31, 3, 3, 2);
  // Saw horse with a half-cut log, left of the door.
  const sx = x - 50;
  r(sx - 8, y - 1, 3, 7, 1);
  r(sx + 6, y - 1, 3, 7, 1);
  r(sx - 10, y - 4, 22, 4, 1);
  r(sx - 9, y - 4, 20, 2, 3);
  r(sx + 11, y - 5, 5, 6, 1);
  r(sx + 12, y - 4, 3, 4, 27);
  r(sx + 13, y - 3, 1, 2, 2);
  // Log stack on the right, ends showing rings.
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - j; i++) {
      const u = x + 42 + i * 8 + j * 4,
        v = y - 2 - j * 7;
      r(u - 1, v - 6, 9, 8, 1);
      r(u, v - 5, 7, 6, 27);
      r(u + 2, v - 3, 3, 2, 9);
      r(u + 3, v - 3, 1, 1, 2);
    }
}

/** A brick kiln with an arched mouth that glows when lit. */
export function kiln(r: Paint, x: number, y: number, t: number, lit: boolean) {
  r(x - 15, y - 1, 32, 4, 5);
  for (let j = 0; j < 20; j++) {
    const half = Math.round(Math.sqrt(1 - ((19 - j) / 20) ** 2) * 14);
    r(x - half - 1, y - 20 + j, half * 2 + 2, 1, 1);
    r(x - half, y - 20 + j, half * 2, 1, j % 4 === 3 ? 2 : 19);
    for (let i = -half + (j % 8 < 4 ? 0 : 3); i < half; i += 6)
      if (j % 4 !== 3) r(x + i, y - 20 + j, 1, 1, 2);
  }
  r(x - 9, y - 18, 6, 2, 26);
  // Chimney.
  r(x + 4, y - 30, 6, 12, 1);
  r(x + 5, y - 29, 4, 11, 19);
  r(x + 4, y - 31, 6, 2, 16);
  // Arched mouth.
  r(x - 6, y - 10, 12, 10, 1);
  r(x - 5, y - 11, 10, 2, 1);
  r(x - 5, y - 9, 10, 9, lit ? 20 : 1);
  if (lit) {
    r(x - 3, y - 6 + Math.round(Math.sin(t * 9)), 6, 5, 21);
    r(x - 1, y - 4, 3, 3, 12);
    if (t)
      for (let k = 0; k < 3; k++) {
        const f = (t * 0.4 + k / 3) % 1;
        r(x + 6 + f * 5, y - 34 - f * 18, 3 + f * 3, 2 + f * 2, 18);
      }
  }
  r(x - 8, y - 1, 16, 2, 17);
}

/** A stone well with a shingled hood, crank and bucket. */
/**
 * The courtyard well in the island's oblique projection: a round stone
 * shaft whose coped rim and dark water show from above, two timber posts,
 * a windlass with rope and bucket, and a small roof whose front slope is
 * seen from above. (x, y) is the centre of the shaft on the ground.
 */
export function well(
  r: Paint,
  x: number,
  y: number,
  bucket: boolean,
  t: number,
) {
  const R = 11,
    H = 10,
    STONE = [352, 353, 354, 355, 356],
    WOOD = [369, 370, 371, 237, 238],
    ROOF = [342, 343, 344, 345, 346];
  // Shadow to the lower right and a contact ring.
  for (let k = 0; k < 14; k += 2)
    r(
      x - R + 5 + k,
      Math.round(y + R * DEPTH - 1 + k * 0.3),
      R * 2 - k,
      2,
      227,
    );
  // Shaft: fieldstone courses following the curve.
  revolve(
    r,
    x,
    y,
    0,
    H,
    () => R,
    (u, z, l, phi) => {
      const row = Math.floor(z / 3.4),
        f = phi / 0.42 + (row % 2) * 0.5;
      if (z % 3.4 < 0.8 || Math.abs(f - Math.round(f)) < 0.09) return STONE[1];
      if (z < 2.5 && hash(Math.floor(f), 3) < 0.4) return l > 1 ? 216 : 215;
      return STONE[
        Math.max(
          1,
          Math.min(4, l + 1 - (hash(Math.floor(f), row) < 0.2 ? 1 : 0)),
        )
      ];
    },
    STONE[0],
  );
  // Coping ring and the water below it.
  disc(r, x, y, H, R, (u, v) => {
    const d = Math.hypot(u + 0.5, (v + 0.5) / DEPTH);
    if (d > R - 3.2)
      return Math.floor(Math.atan2(v, u) * 2.6) % 2 ? STONE[3] : STONE[4];
    if (d > R - 4.2) return STONE[0];
    // Looking down the shaft: the far wall lit, then dark water.
    if (v < -1) return STONE[1];
    return v === 0 && u > -3 && u < 1 ? 340 : 339;
  });
  // Back post, windlass, front post.
  const top = H + 26,
    beam = H + 18;
  for (const s of [-1, 1]) {
    const u = x + s * (R - 1) - (s > 0 ? 2 : 0);
    r(u - 1, y - top, 4, top - H + 2, WOOD[0]);
    r(u, y - top, 2, top - H + 1, s < 0 ? WOOD[3] : WOOD[1]);
    r(u, y - top, 1, top - H + 1, s < 0 ? WOOD[4] : WOOD[2]);
  }
  // The windlass: a log with lit top and dark underside, and a crank.
  r(x - R + 2, y - beam - 2, R * 2 - 4, 4, WOOD[0]);
  r(x - R + 2, y - beam - 1, R * 2 - 4, 1, WOOD[3]);
  r(x - R + 2, y - beam, R * 2 - 4, 1, WOOD[2]);
  r(x + R + 1, y - beam - 1, 3, 1, 357);
  r(x + R + 3, y - beam - 1, 1, 4, 357);
  r(x + R + 2, y - beam + 3, 3, 1, WOOD[2]);
  // Rope and bucket over the water.
  const sway = Math.round(Math.sin(t * 1.3) * 0.6);
  r(x + sway, y - beam + 2, 1, 8, 238);
  if (bucket) {
    const by = y - beam + 10;
    r(x - 3 + sway, by, 7, 6, WOOD[0]);
    r(x - 2 + sway, by + 1, 5, 4, WOOD[2]);
    r(x - 2 + sway, by + 1, 2, 4, WOOD[3]);
    r(x - 3 + sway, by + 2, 7, 1, 358);
    r(x - 2 + sway, by, 5, 1, 339);
  }
  // Roof: the ridge runs across; the front slope is seen from above, the
  // fascia gives it thickness, and it shades the posts below.
  const ridge = y - top - 9,
    eave = y - top + 2;
  // Shingle rows: staggered rounded tabs, each with a shaded lower lip;
  // lit toward the upper left, darker toward the eave.
  for (let v = ridge; v < eave; v++) {
    const k = v - ridge,
      row = Math.floor(k / 3),
      lip = k % 3 === 2;
    for (let u = x - R - 5; u < x + R + 5; u++) {
      const tab = (u - x + 40 + (row % 2) * 2) % 4,
        lit = u < x - 3 + row;
      let n = lit ? ROOF[3] : ROOF[2];
      if (lip) n = tab === 0 ? ROOF[0] : ROOF[1];
      else if (tab === 0 && k % 3 === 1) n = ROOF[1];
      if (row === 0 && !lip && lit) n = ROOF[4];
      r(u, v, 1, 1, n);
    }
  }
  r(x - R - 5, ridge - 2, R * 2 + 10, 2, ROOF[0]);
  r(x - R - 4, ridge - 2, R * 2 + 6, 1, ROOF[4]);
  r(x - R - 6, ridge - 1, 1, eave - ridge + 1, ROOF[0]);
  r(x + R + 5, ridge - 1, 1, eave - ridge + 1, ROOF[0]);
  r(x - R - 6, eave, R * 2 + 12, 2, WOOD[0]);
  r(x - R - 5, eave, R * 2 + 10, 1, WOOD[2]);
  r(x - R + 1, eave + 2, R * 2 - 2, 2, 227);
}

/** The camp: a striped canvas tent, log benches and a pot on a tripod. */
export function camp(r: Paint, x: number, y: number, t: number) {
  // Tent behind and right of the fire.
  const u = x + 28,
    v = y - 16;
  r(u - 18, v + 1, 38, 4, 5);
  for (let j = 0; j < 20; j++) {
    const half = Math.round(j * 0.85) + 1;
    r(u - half - 1, v - 20 + j, half * 2 + 2, 1, 1);
    r(u - half, v - 20 + j, half, 1, 15);
    r(u, v - 20 + j, half, 1, 18);
    if (j % 5 === 2) r(u - half, v - 20 + j, half * 2, 1, 20);
  }
  r(u - 4, v - 8, 8, 9, 1);
  r(u - 3, v - 7, 6, 8, 0);
  r(u - 1, v - 23, 2, 4, 2);
  r(u + 1, v - 24, 5, 3, 21 + Math.round(Math.sin(t * 2)));
  for (const d of [-1, 1]) r(u + d * 20, v, 2, 2, 2);
  // Log benches.
  for (const [a, b] of [
    [x - 22, y - 16],
    [x - 6, y + 15],
  ]) {
    r(a - 1, b - 1, 18, 7, 1);
    r(a, b, 16, 5, 2);
    r(a, b, 16, 1, 27);
    r(a + 15, b, 2, 5, 27);
    r(a + 3, b + 2, 4, 1, 2);
  }
  // Tripod and pot over the fire ring.
  for (const d of [-1, 1])
    for (let j = 0; j < 14; j++) r(x + d * (7 - j / 2), y - 22 + j, 1, 1, 1);
  r(x - 4, y - 14, 9, 6, 1);
  r(x - 3, y - 13, 7, 4, 16);
  r(x - 3, y - 13, 7, 1, 18);
  for (let k = 0; k < 2; k++) {
    const f = (t * 0.5 + k / 2) % 1;
    r(x - 1 + Math.sin(t * 3 + k) * 2, y - 17 - f * 10, 2, 2, 15);
  }
}

/** A notice board by the post box, pinned with papers. */
export function noticeBoard(r: Paint, x: number, y: number) {
  // Two square posts, a framed board with real thickness and a little
  // shingled hood over it; its shadow falls back like everything else's.
  // Each part throws its own: the posts a thin stroke from their feet,
  // the board and hood only from where they hang (the ground under the
  // board's lower edge stays lit).
  for (const u of [-11, 9])
    castShadow(r, x, y, [
      [u, 0, 0],
      [u + 3, 0, 0],
      [u, 2, 24],
      [u + 3, 2, 24],
    ]);
  castShadow(r, x, y, [
    [-13, 1, 10],
    [13, 1, 10],
    [-16, 7, 27],
    [16, 7, 27],
  ]);
  // A soft contact line where each post meets the ground.
  for (const u of [-11, 9]) r(x + u - 1, y + 2, 5, 1, 227);
  const P = [1, 2, 3, 27];
  for (const u of [-11, 9])
    box(r, x, y, u, u + 3, 0, 2, 0, 24, {
      front: (s) => (s < 1 ? P[2] : P[1]),
      side: () => P[0],
      top: () => P[2],
    });
  // The board: a dark frame, cork inside, a top edge you can see.
  box(r, x, y, -13, 13, 1, 4, 10, 25, {
    front: (s, t) => (s < 1.2 || s > 24.8 || t < 1.2 || t > 13.8 ? 1 : P[3]),
    side: () => 0,
    top: () => 2,
  });
  for (let j = 0; j < 3; j++) r(x - 12, y - 21 + j * 4 - 1, 24, 1, 2);
  for (const [a, b, n] of [
    [-10, -22, 15],
    [-2, -21, 47],
    [5, -23, 15],
    [-7, -16, 26],
    [3, -16, 15],
  ]) {
    r(x + a, y + b - 1, 6, 6, n);
    r(x + a + 1, y + b + 1, 4, 1, 17);
    r(x + a + 1, y + b + 3, 3, 1, 17);
    r(x + a + 2, y + b - 1, 2, 1, 19);
    r(x + a + 5, y + b, 1, 5, 2); // each sheet's own small shadow
  }
  // The hood: a shingled lean-to that overhangs the board in front, so
  // it reads as a little roof seen from above (courses run across, the
  // lower edge lit, a dark drip line under it) and not a flat plank.
  box(r, x, y, -16, 16, -2, 7, 25, 27, {
    front: (s, t) => (t > 1.2 ? 27 : 1),
    side: () => 0,
    top: (s, t) =>
      t > 7.6
        ? 1 // the ridge board at the back
        : t % 2.6 < 0.7
          ? 2 // course lines
          : (s + Math.floor(t / 2.6) * 2) % 5 < 0.7
            ? 2 // shingle joints, staggered
            : t < 2.6
              ? 3 // the lit lower course
              : 27,
  });
}

/** Light, body and shadow tones for each roof colour a player can pick. */
const roofTones: Record<number, [number, number, number]> = {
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

/**
 * A side-gabled roof of scalloped shingle courses, lit from the left, with
 * dark barge boards, a fascia along the eave and a ridge cap.
 */
export function roof(
  r: Paint,
  cx: number,
  eave: number,
  half: number,
  ridge: number,
  top: number,
  colour: number,
) {
  const [hi, mid, lo] = roofTones[colour] ?? roofTones[20];
  // One pixel row at a time so the barge boards run as straight slopes.
  for (let v = ridge; v < eave; v++) {
    const a = Math.round(top + ((half - top) * (v - ridge)) / (eave - ridge)),
      c = Math.floor((eave - 1 - v) / 4),
      k = (eave - 1 - v) % 4;
    r(cx - a - 2, v, 2, 1, 1);
    r(cx + a, v, 2, 1, 1);
    for (let u = -a - 6 + (c % 2) * 3; u < a; u += 6) {
      const s0 = Math.max(-a, u),
        s1 = Math.min(a, u + 6);
      if (s1 <= s0) continue;
      const shade = u + 3 > a * 0.45;
      // Each shingle: lit top row, body, a dark gap on its right, rounded foot.
      const n = k === 3 ? (shade ? mid : hi) : k === 0 ? 1 : shade ? lo : mid;
      r(cx + s0, v, s1 - s0, 1, n);
      if (k !== 0 && u + 5 >= s0 && u + 5 < s1) r(cx + u + 5, v, 1, 1, 1);
      if (k === 0 && u + 1 >= s0 && u + 4 < s1)
        r(cx + u + 1, v, 4, 1, shade ? lo : mid);
    }
  }
  // Ridge cap and eave fascia.
  r(cx - top - 2, ridge - 3, top * 2 + 4, 4, 1);
  r(cx - top - 1, ridge - 2, top * 2 + 2, 2, lo);
  r(cx - top - 1, ridge - 2, top + 1, 1, mid);
  r(cx - half - 3, eave - 1, half * 2 + 6, 4, 1);
  r(cx - half - 2, eave, half * 2 + 4, 2, 2);
  r(cx - half - 2, eave, half * 2 + 4, 1, 27);
}

/** Horizontal logs with round, ringed ends showing at the corners. */
function logs(r: Paint, x: number, y: number, w: number, h: number) {
  r(x - 1, y, w + 2, h, 1);
  for (let v = y; v < y + h - 1; v += 4) {
    r(x, v, w, 3, 3);
    r(x, v, w, 1, 27);
    r(x, v + 2, w, 1, 2);
    for (let i = 0; i < w / 14; i++)
      r(x + 3 + grain(i + v) * (w - 9), v + 1, 3 + (i % 3), 1, 2);
    for (const u of [x - 4, x + w - 1]) {
      r(u, v - 1, 5, 5, 1);
      r(u + 1, v, 3, 3, 27);
      r(u + 2, v + 1, 1, 1, 2);
    }
  }
}

/** Grey stones laid in courses, some lighter, a few mossy. */
function stones(r: Paint, x: number, y: number, w: number, h: number) {
  r(x - 1, y, w + 2, h, 1);
  for (let v = y, k = 0; v < y + h - 1; v += 5, k++)
    for (let u = x - (k % 2) * 4; u < x + w; u += 8) {
      const a = Math.max(x, u),
        b = Math.min(x + w, u + 7);
      if (b <= a) continue;
      const tone = grain(u * 3 + v) > 0.66 ? 18 : 17;
      r(a, v, b - a, 4, tone);
      r(a, v, b - a, 1, tone === 18 ? 15 : 18);
      r(a, v + 3, b - a, 1, 16);
      if (grain(u + v * 5) > 0.86) r(a + 1, v + 3, 3, 1, 6);
    }
}

/** A framed, mullioned window with shutters in the roof colour. */
function shuttered(
  r: Paint,
  cx: number,
  y: number,
  colour: number,
  shutters = true,
) {
  const [, mid, lo] = roofTones[colour] ?? roofTones[20];
  if (shutters)
    for (const u of [cx - 10, cx + 7]) {
      r(u, y - 1, 4, 15, 1);
      r(u + 1, y, 2, 13, mid);
      r(u + 1, y + 4, 2, 1, lo);
      r(u + 1, y + 9, 2, 1, lo);
    }
  r(cx - 6, y - 2, 14, 17, 1);
  r(cx - 5, y - 1, 12, 15, 15);
  r(cx - 4, y, 10, 13, 11);
  r(cx - 4, y, 10, 5, 14);
  r(cx - 3, y + 1, 2, 2, 15);
  r(cx + 2, y + 7, 1, 3, 14);
  r(cx, y, 1, 13, 15);
  r(cx - 4, y + 6, 10, 1, 15);
  r(cx - 7, y + 13, 16, 2, 15);
  r(cx - 7, y + 15, 16, 1, 1);
}

/** A planked door in a trimmed frame, a small window and a brass knob. */
function door(r: Paint, cx: number, y: number, h: number, paint: number) {
  r(cx - 9, y - h - 2, 18, h + 2, 1);
  r(cx - 8, y - h - 1, 16, h + 1, 27);
  r(cx - 6, y - h + 1, 12, h - 1, paint);
  for (const u of [-3, 1]) r(cx + u, y - h + 1, 1, h - 1, 1);
  r(cx - 6, y - h + 1, 12, 1, 3);
  r(cx - 4, y - h + 3, 8, 5, 1);
  r(cx - 3, y - h + 4, 6, 3, 11);
  r(cx - 3, y - h + 4, 3, 1, 14);
  r(cx + 3, y - Math.round(h / 2), 2, 2, 12);
  r(cx - 6, y - 8, 12, 1, 1);
}

/** Stone steps and a woven mat in front of a door. */
function steps(r: Paint, cx: number, y: number) {
  r(cx - 11, y - 1, 22, 3, 1);
  r(cx - 10, y - 1, 20, 2, 17);
  r(cx - 10, y - 1, 20, 1, 18);
  r(cx - 13, y + 2, 26, 3, 1);
  r(cx - 12, y + 2, 24, 2, 16);
  r(cx - 12, y + 2, 24, 1, 17);
  r(cx - 6, y - 2, 12, 2, 19);
  for (let i = 0; i < 6; i++) r(cx - 5 + i * 2, y - 2, 1, 1, 21);
}

/** A stone chimney with a cap. */
function chimney(r: Paint, x: number, y: number, h: number) {
  r(x - 1, y - 1, 12, h + 1, 1);
  for (let v = 0, k = 0; v < h - 1; v += 3, k++)
    for (let u = (k % 2) * 3 - 3; u < 10; u += 6) {
      const a = Math.max(0, u),
        b = Math.min(10, u + 5);
      if (b > a) r(x + a, y + v, b - a, 2, grain(u + v) > 0.5 ? 17 : 18);
    }
  r(x - 2, y - 3, 14, 3, 1);
  r(x - 1, y - 3, 12, 2, 16);
  r(x - 1, y - 3, 12, 1, 18);
  r(x + 2, y - 4, 6, 1, 0);
}

export type CabinKind = 'home' | 'coop' | 'lookout' | 'harbor';

/**
 * Island houses at full detail. The home is a log cabin with a dormer,
 * shuttered windows and a stone chimney; the coop is planked with a hen
 * door; the lookout is stone; the harbour hut is painted planks with a
 * life ring. All share one footprint: 68 wide, eaves 44 above the ground.
 */
export function cabin(
  r: Paint,
  x: number,
  y: number,
  kind: CabinKind,
  colour = 20,
  flag = false,
) {
  for (let i = 0; i < 5; i++) r(x - 42 + i * 2, y - 1 + i, 84 - i * 4, 1, 5);
  r(x - 37, y - 44, 74, 44, 1);
  if (kind === 'home') logs(r, x - 33, y - 43, 66, 37);
  else if (kind === 'lookout') stones(r, x - 34, y - 43, 68, 37);
  else planks(r, x - 34, y - 43, 68, 37, kind === 'harbor' ? 13 : 3);
  if (kind === 'harbor') {
    for (let v = y - 40; v < y - 6; v += 4) r(x - 34, v, 68, 1, 0);
    r(x - 34, y - 43, 68, 1, 14);
  }
  // Under-eave shadow and a stone sill along the foot.
  r(x - 34, y - 43, 68, 3, 1);
  r(x - 34, y - 40, 68, 1, kind === 'harbor' ? 0 : 2);
  stones(r, x - 36, y - 7, 72, 7);
  if (kind === 'home') {
    chimney(r, x + 18, y - 82, 30);
    roof(r, x, y - 44, 42, y - 68, 22, colour);
    // A gabled dormer with a round window.
    r(x - 8, y - 62, 16, 12, 1);
    r(x - 7, y - 61, 14, 11, 3);
    r(x - 7, y - 61, 14, 1, 27);
    r(x - 3, y - 59, 6, 6, 1);
    r(x - 2, y - 58, 4, 4, 11);
    r(x - 2, y - 58, 2, 1, 14);
    r(x, y - 59, 1, 6, 1);
    for (let i = 0; i < 7; i++) {
      const [hi, mid] = roofTones[colour] ?? roofTones[20];
      r(x - 10 + i, y - 63 - i, 20 - i * 2, 2, 1);
      r(x - 9 + i, y - 63 - i, 18 - i * 2, 1, i % 2 ? mid : hi);
    }
    shuttered(r, x - 22, y - 24, colour);
    shuttered(r, x + 20, y - 24, colour);
    door(r, x, y, 26, 2);
    steps(r, x, y + 1);
    // A lantern by the door.
    r(x + 11, y - 27, 4, 6, 1);
    r(x + 12, y - 26, 2, 4, 12);
    r(x + 12, y - 28, 2, 1, 1);
  } else if (kind === 'coop') {
    roof(r, x, y - 44, 42, y - 64, 24, colour);
    shuttered(r, x + 16, y - 26, colour, false);
    // Big barn door with cross bracing and a hen door with a ramp.
    r(x - 26, y - 32, 24, 26, 1);
    r(x - 25, y - 31, 22, 25, 19);
    for (let i = 0; i < 22; i++) {
      r(x - 25 + i, y - 31 + i * 1.1, 2, 2, 15);
      r(x - 4 - i, y - 31 + i * 1.1, 2, 2, 15);
    }
    r(x - 26, y - 33, 24, 2, 15);
    r(x + 4, y - 13, 7, 7, 1);
    r(x + 5, y - 12, 5, 6, 0);
    for (let i = 0; i < 6; i++) r(x + 4 + i, y - 6 + i, 8, 1, i % 2 ? 2 : 3);
    for (let i = 0; i < 5; i++) r(x - 30 + i * 4, y - 1, 2, 2, 12);
  } else if (kind === 'lookout') {
    chimney(r, x - 26, y - 76, 24);
    roof(r, x, y - 44, 42, y - 66, 20, 17);
    shuttered(r, x - 20, y - 26, 5);
    shuttered(r, x + 20, y - 26, 5);
    door(r, x, y, 24, 4);
    steps(r, x, y + 1);
  } else {
    roof(r, x, y - 44, 42, y - 64, 24, 5);
    shuttered(r, x - 20, y - 26, 12, false);
    door(r, x + 6, y, 24, 2);
    steps(r, x + 6, y + 1);
    // A life ring on the wall, a coil of rope and a hanging net.
    r(x + 19, y - 30, 11, 11, 1);
    r(x + 20, y - 29, 9, 9, 15);
    r(x + 22, y - 27, 5, 5, 1);
    r(x + 23, y - 26, 3, 3, 13);
    for (const u of [20, 26]) r(x + u, y - 25, 3, 2, 20);
    r(x + 22, y - 29, 2, 2, 20);
    r(x + 22, y - 21, 2, 2, 20);
    for (let i = 0; i < 6; i++) r(x - 33 + i * 3, y - 42 + (i % 2), 1, 12, 18);
    r(x - 33, y - 36, 16, 1, 18);
    r(x - 33, y - 32, 16, 1, 18);
    r(x + 30, y - 5, 9, 4, 1);
    r(x + 31, y - 5, 7, 3, 3);
    r(x + 33, y - 4, 3, 1, 2);
  }
  if (flag) {
    r(x - 17, y - 90, 2, 28, 1);
    r(x - 15, y - 90, 15, 9, 1);
    r(x - 15, y - 89, 14, 7, 11);
    r(x - 15, y - 89, 14, 2, 14);
  }
}
