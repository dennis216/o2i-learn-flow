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
    r(x + 2 + grain(i + x) * (w - 4), y + 1 + grain(i + y) * (h - 3), 2, 1, 1);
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
export function well(
  r: Paint,
  x: number,
  y: number,
  bucket: boolean,
  t: number,
) {
  r(x - 15, y - 1, 30, 4, 5);
  // Round stone wall.
  r(x - 13, y - 12, 26, 13, 1);
  r(x - 12, y - 11, 24, 11, 17);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++) {
      const u = x - 12 + i * 6 + (j % 2) * 3,
        v = y - 11 + j * 4;
      r(u, v, 5, 3, (i + j) % 2 ? 18 : 17);
      r(u, v, 5, 1, 15);
    }
  r(x - 13, y - 14, 26, 3, 16);
  r(x - 11, y - 14, 22, 1, 0);
  r(x - 10, y - 13, 20, 1, 11);
  // Posts, crank and rope.
  for (const u of [x - 12, x + 10]) {
    r(u, y - 33, 3, 21, 1);
    r(u + 1, y - 32, 1, 19, 3);
  }
  r(x - 10, y - 26, 20, 2, 2);
  r(x + 12, y - 27, 5, 2, 1);
  r(x + 15, y - 27, 2, 5, 18);
  const sway = Math.round(Math.sin(t * 1.3));
  r(x, y - 24, 1, 6, 15);
  if (bucket) {
    r(x - 3 + sway, y - 19, 7, 6, 1);
    r(x - 2 + sway, y - 18, 5, 4, 27);
    r(x - 2 + sway, y - 18, 5, 1, 18);
  }
  // Little gable roof.
  for (let j = 0; j < 6; j++) {
    const half = 6 + j * 2.4;
    r(x - half - 1, y - 43 + j * 2, half * 2 + 2, 3, 1);
    r(x - half, y - 43 + j * 2, half * 2, 2, j % 2 ? 19 : 20);
  }
  r(x - 2, y - 45, 4, 2, 1);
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
  r(x - 13, y - 1, 26, 3, 5);
  for (const u of [x - 11, x + 9]) {
    r(u, y - 24, 3, 24, 1);
    r(u + 1, y - 23, 1, 22, 2);
  }
  r(x - 13, y - 25, 26, 15, 1);
  r(x - 12, y - 24, 24, 13, 27);
  for (let j = 0; j < 3; j++) r(x - 12, y - 21 + j * 4, 24, 1, 2);
  for (const [a, b, n] of [
    [-10, -22, 15],
    [-2, -21, 47],
    [5, -23, 15],
    [-7, -16, 26],
    [3, -16, 15],
  ]) {
    r(x + a, y + b, 6, 6, n);
    r(x + a + 1, y + b + 2, 4, 1, 17);
    r(x + a + 1, y + b + 4, 3, 1, 17);
    r(x + a + 2, y + b, 2, 1, 19);
  }
  for (let j = 0; j < 4; j++) {
    const half = 15 - j;
    r(x - half, y - 29 + j, half * 2, 1, j ? 2 : 1);
  }
}
