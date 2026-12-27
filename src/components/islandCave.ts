import type { Paint } from './islandPixels';

type Oval = (x: number, y: number, a: number, b: number, n: number) => void;
type Rock = (x: number, y: number, d: number) => void;
// Palette rows: body, shade, facet light, tip.
const hues = [
  [25, 24, 61, 35],
  [14, 13, 33, 35],
  [23, 22, 60, 35],
];
// The crystal cave: a walled cavern lit by torches and glowing crystal.
export function cavern(
  r: Paint,
  c: CanvasRenderingContext2D,
  oval: Oval,
  rock: Rock,
  rand: (n: number) => number,
  own: (id: string) => boolean,
) {
  // Soft light: stacked faint rings, brightest at the centre.
  const glow = (
    x: number,
    y: number,
    a: number,
    b: number,
    n: number,
    k = 0.22,
  ) => {
    for (let i = 4; i > 0; i--) {
      c.globalAlpha = k / 4;
      oval(x, y, (a * i) / 4, (b * i) / 4, n);
    }
    c.globalAlpha = 1;
  };
  const shard = (
    x: number,
    y: number,
    h: number,
    lean: number,
    hue: number,
  ) => {
    const [body, shade, light, tip] = hues[hue];
    for (let k = 0; k < h; k++) {
      const half = k > h - 4 ? Math.max(0, h - 1 - k) : 2,
        u = Math.round(x + (lean * k) / h);
      r(u - half, y - k, half, 1, body);
      r(u, y - k, half + 1, 1, shade);
    }
    r(Math.round(x + lean) - 1, y - h + 1, 1, 2, tip);
    r(Math.round(x + lean * 0.4) - 1, y - Math.round(h * 0.6), 1, 3, light);
  };
  const cluster = (x: number, y: number, hue: number, size = 1) => {
    glow(x, y - 7 * size, 18 * size, 12 * size, hues[hue][0]);
    oval(x, y + 1, 9 * size, 3, 38);
    for (const [dx, h, lean] of [
      [-7, 6, -4],
      [7, 5, 4],
      [-4, 10, -3],
      [4, 11, 3],
      [0, 15, 0],
    ])
      shard(x + dx * size, y, Math.round(h * size), lean * size, hue);
  };
  // Rock floor, darker at the edges, with worn patches and grit.
  oval(275, 156, 250, 142, 41);
  oval(275, 158, 230, 124, 16);
  for (let i = 0; i < 46; i++)
    oval(
      90 + rand(i + 3) * 370,
      96 + rand(i + 7) * 150,
      6 + (i % 5) * 3,
      2 + (i % 3),
      58,
    );
  for (let j = 0; j < 220; j++)
    r(
      80 + rand(j + 4) * 390,
      90 + rand(j) * 165,
      1 + (j % 3),
      1,
      j % 4 ? 38 : 59,
    );
  // Back wall: a layered rock face with dripping stalactites.
  for (let x = 50; x <= 500; x++) {
    const u = (x - 275) / 230,
      edge = Math.round(158 - 124 * Math.sqrt(Math.max(0, 1 - u * u))),
      tall = 34 + Math.round(Math.sin(x / 13) * 4 + Math.cos(x / 5) * 2);
    r(x, edge - tall, 1, tall + 3, 38);
    r(x, edge - tall, 1, 3, 59);
    if (x % 6 < 2) r(x, edge - tall + 5, 1, tall - 8, 58);
    r(x, edge, 1, 3, 0);
    if (x % 11 === 0) {
      const len = 4 + (x % 3) * 3;
      for (let k = 0; k < len; k++)
        r(
          x - Math.max(0, 1 - k / 3),
          edge - tall + 3 + k,
          k < len - 2 ? 2 : 1,
          1,
          59,
        );
    }
  }
  // Boulders ring the lower edge.
  for (let i = 0; i <= 26; i++) {
    const a = (Math.PI * i) / 26;
    rock(275 + Math.cos(a) * 222, 162 + Math.sin(a) * 112, 9 + (i % 4) * 2);
  }
  // Crystal seam on the west wall, and stray clusters across the floor.
  cluster(130, 106, 0, 1.15);
  cluster(150, 100, 1, 1.3);
  cluster(168, 108, 2, 1);
  for (const [x, y, hue] of [
    [108, 150, 1],
    [448, 150, 0],
    [402, 228, 2],
    [150, 238, 1],
    [420, 99, 1],
  ])
    cluster(x, y, hue, 0.6);
  // Fossil bed: a split slab with an ammonite.
  oval(220, 104, 19, 8, 38);
  oval(220, 103, 17, 6, 59);
  for (let k = 0; k < 40; k++) {
    const a = k * 0.42,
      d = 1 + k * 0.17;
    r(
      Math.round(214 + Math.cos(a) * d),
      Math.round(103 + Math.sin(a) * d * 0.6),
      1,
      1,
      18,
    );
  }
  r(226, 101, 7, 1, 18);
  r(228, 104, 5, 1, 17);
  // Mine cart track with a loaded cart.
  for (let x = 196; x < 372; x += 8) {
    r(x, 133, 4, 17, 62);
    r(x, 133, 4, 2, 2);
  }
  for (const y of [136, 146]) {
    r(194, y + 1, 180, 2, 0);
    r(194, y, 180, 1, 18);
  }
  r(338, 124, 24, 15, 0);
  r(339, 125, 22, 12, 38);
  r(339, 125, 22, 2, 18);
  for (let k = 0; k < 7; k++)
    oval(343 + k * 3, 125 - (k % 2), 2, 2, k % 3 ? 12 : 21);
  oval(343, 139, 2, 2, 0);
  oval(357, 139, 2, 2, 0);
  // Ore seam: copper and gold flecks in the mine rocks.
  for (let i = 0; i < 7; i++) {
    rock(339 + i * 10, 104, 10);
    r(335 + i * 10, 98, 2, 2, i % 2 ? 21 : 12);
    r(340 + i * 10, 96, 1, 1, 46);
  }
  if (own('drill')) r(370, 71, 6, 44, 12);
  // A rock-rimmed spring with glowing minnows.
  oval(285, 197, 55, 25, 38);
  oval(285, 196, 51, 22, 50);
  oval(285, 195, 46, 19, 11);
  oval(285, 193, 36, 13, 51);
  for (let k = 0; k < 6; k++) r(258 + k * 9, 186 + (k % 3) * 5, 6, 1, 53);
  for (let k = 0; k < 5; k++) r(262 + k * 11, 197 + (k % 2) * 4, 2, 1, 14);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    oval(285 + Math.cos(a) * 52, 199 + Math.sin(a) * 23, 4, 2, i % 2 ? 59 : 17);
  }
  // Glow-cap mushrooms.
  for (let i = 0; i < 9; i++) {
    const x = 100 + rand(i + 40) * 350,
      y = 160 + rand(i + 50) * 80;
    if (Math.hypot((x - 285) / 62, (y - 196) / 30) < 1) continue;
    glow(x, y - 4, 8, 5, 36, 0.18);
    for (const [dx, h] of [
      [0, 6],
      [4, 4],
    ]) {
      r(x + dx, y - h, 1, h, 33);
      oval(x + dx, y - h, 2, 1, 36);
      r(x + dx - 1, y - h - 1, 1, 1, 34);
    }
  }
  // Torches on stone posts, throwing warm light.
  for (let j = 0; j < 8; j++) {
    const x = 99 + j * 46,
      y = 235 + Math.sin(j) * 9;
    glow(x, 200, 26, 18, 46, 0.16);
    rock(x, y, 8);
    r(x - 1, 206, 3, y - 212, 62);
    r(x - 2, 203, 5, 3, 1);
    oval(x, 199, 2, 3, 20);
    oval(x, 200, 1, 2, 12);
    r(x, 196, 1, 1, 46);
  }
}
