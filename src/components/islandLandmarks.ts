import type { Paint } from './islandPixels';

// Landmarks give the spread-out island places worth walking to. They are
// scenery, not tasks: walking up to one names it, and each is solid where it
// stands on the ground.
export type Landmark = {
  id: string;
  x: number;
  y: number;
  // How tall and wide it stands, for drawing it over someone behind it.
  tall: number;
  half: number;
  // Ground left clear of trees around it.
  clear: number;
  // Stands on the beach, so it moves down when the south coast is reclaimed.
  shore?: boolean;
  // Solid footprints relative to (x, y): [dx, dy, half width, half depth].
  solid: [number, number, number, number][];
  name: [string, string];
  line: [string, string];
};
export const landmarks: Landmark[] = [
  {
    id: 'jetty',
    x: 66,
    y: 0,
    tall: 44,
    half: 22,
    clear: 46,
    solid: [[0, -4, 16, 6]],
    name: ['Fishing jetty', '河边钓台'],
    line: ['The fish bite best at dawn and dusk.', '清晨和傍晚，鱼最爱咬钩。'],
  },
  {
    id: 'greenhouse',
    x: 548,
    y: -60,
    tall: 54,
    half: 34,
    clear: 46,
    solid: [[0, -6, 29, 9]],
    name: ['Glass greenhouse', '玻璃温室'],
    line: [
      'Warm inside all year: tomatoes even in winter.',
      '里面一年四季都暖和，冬天也结番茄。',
    ],
  },
  {
    id: 'oak',
    x: 470,
    y: -326,
    tall: 104,
    half: 40,
    clear: 50,
    solid: [[0, -2, 8, 5]],
    name: ['Great oak', '百年橡树'],
    line: [
      'Someone hung a swing from its lowest branch long ago.',
      '很久以前，有人在最低的树枝上挂了秋千。',
    ],
  },
  {
    id: 'stones',
    x: 86,
    y: -372,
    tall: 30,
    half: 40,
    clear: 44,
    solid: [
      [-32, 0, 6, 3],
      [-19, -12, 6, 3],
      [0, -15, 6, 3],
      [19, -12, 6, 3],
      [32, 0, 6, 3],
      [0, 2, 9, 4],
    ],
    name: ['Infinity stones', '无穷石阵'],
    line: [
      'Old marks on the stones: ∞, π, Σ, e and √.',
      '石头上刻着古老的记号：∞、π、Σ、e 和 √。',
    ],
  },
  {
    id: 'pumpkins',
    x: 296,
    y: -84,
    tall: 34,
    half: 40,
    clear: 40,
    solid: [[36, -3, 3, 3]],
    name: ['Pumpkin patch', '南瓜田'],
    line: [
      'The scarecrow keeps the crows honest.',
      '稻草人替你看着田，乌鸦不敢乱来。',
    ],
  },
  {
    id: 'ring',
    x: 140,
    y: -184,
    tall: 0,
    half: 0,
    clear: 30,
    solid: [],
    name: ['Fairy ring', '蘑菇圈'],
    line: [
      'A perfect circle of mushrooms. Nobody planted it.',
      '一圈整整齐齐的蘑菇，没人种过它们。',
    ],
  },
  {
    id: 'shelter',
    x: 636,
    y: 226,
    shore: true,
    tall: 36,
    half: 46,
    clear: 50,
    solid: [
      [0, -2, 14, 4],
      [30, 3, 14, 4],
    ],
    name: ['Driftwood shelter', '漂木小棚'],
    line: [
      'A fisher’s shelter built from what the tide brought in.',
      '渔人用潮水冲上岸的木头搭的小棚。',
    ],
  },
  {
    id: 'telescope',
    x: 655,
    y: -345,
    tall: 58,
    half: 26,
    clear: 40,
    solid: [[0, -3, 21, 5]],
    name: ['Star lookout', '观星台'],
    line: [
      'On clear nights the whole sky turns overhead.',
      '晴朗的夜里，整片星空都在头顶转。',
    ],
  },
];
export const landmarkAt = (x: number, y: number) =>
  landmarks.find((l) =>
    l.solid.some(
      ([dx, dy, w, h]) =>
        Math.abs(x - l.x - dx) < w && Math.abs(y - l.y - dy) < h,
    ),
  );

function ovalOf(r: Paint) {
  return (x: number, y: number, a: number, b: number, n: number) => {
    for (let j = -b; j <= b; j++) {
      const l = Math.round(a * Math.sqrt(1 - (j * j) / b / b));
      r(x - l, y + j, l * 2 + 1, 1, n);
    }
  };
}
const glyphs: Record<string, string[]> = {
  inf: ['.#.#.', '#.#.#', '.#.#.'],
  pi: ['#####', '.#.#.', '.#.#.', '.#..#'],
  sigma: ['####', '#...', '.#..', '#...', '####'],
  e: ['.##.', '####', '#...', '.##.'],
  root: ['..###', '#.#..', '.##..', '..#..'],
};
function glyph(
  r: Paint,
  key: string,
  x: number,
  y: number,
  n: number,
  size = 1,
) {
  glyphs[key].forEach((row, j) =>
    [...row].forEach(
      (ch, i) => ch === '#' && r(x + i * size, y + j * size, size, size, n),
    ),
  );
}

export function landmark(
  r: Paint,
  l: Landmark,
  time: number,
  season: number,
  night: boolean,
) {
  const oval = ovalOf(r);
  const { x, y } = l;
  if (l.id === 'jetty') {
    // A fisher's hut with a fish sign, and a plank jetty out over the river.
    const end = x - 66;
    for (let i = 0; i < 9; i++) {
      const u = end + i * 5;
      r(u, y - 7, 5, 10, 1);
      r(u, y - 7, 4, 9, i % 2 ? 3 : 27);
      r(u, y - 7, 4, 1, 9);
    }
    for (const u of [end + 1, end + 22, end + 41]) {
      r(u, y + 3, 3, 6, 1);
      r(u, y + 3, 2, 5, 2);
    }
    const dip = Math.round(Math.sin(time * 2.2) * 1.5);
    r(end + 6, y - 12, 2, 6, 2);
    for (let i = 0; i < 16; i++) r(end + 7 - i, y - 13 - i * 0.9, 1, 1, 1);
    for (let j = 0; j < 22; j++) r(end - 9, y - 28 + j * 1.6, 1, 1, 15);
    r(end - 11, y + 7 + dip, 4, 2, 20);
    r(end - 11, y + 7 + dip, 4, 1, 15);
    r(end + 14, y - 12, 7, 6, 1);
    r(end + 15, y - 11, 5, 5, 17);
    r(end + 16, y - 14, 2, 3, 11);
    oval(x, y + 1, 22, 4, 5);
    r(x - 16, y - 26, 32, 26, 1);
    for (let j = 0; j < 6; j++) {
      r(x - 15, y - 25 + j * 4, 30, 3, 3);
      r(x - 15, y - 23 + j * 4, 30, 1, 2);
    }
    r(x - 4, y - 15, 9, 15, 1);
    r(x - 3, y - 14, 7, 14, 2);
    r(x + 2, y - 8, 1, 2, 12);
    for (let j = 0; j < 9; j++) {
      const half = 21 - j * 2;
      r(x - half - 1, y - 27 - j * 2, half * 2 + 2, 2, 1);
      r(x - half, y - 27 - j * 2, half * 2, 1, j % 3 ? 20 : 19);
    }
    if (season === 3) r(x - 18, y - 28, 36, 2, 15);
    r(x + 7, y - 22, 9, 6, 1);
    r(x + 8, y - 21, 7, 4, 10);
    r(x + 9, y - 20, 4, 2, 11);
    r(x + 13, y - 21, 1, 4, 11);
    r(x + 9, y - 20, 1, 1, 0);
    for (let j = 0; j < 4; j++) {
      r(x - 14, y - 21 + j * 3, 8, 1, 9);
      r(x - 13 + j * 2, y - 22, 1, 11, 9);
    }
  } else if (l.id === 'greenhouse') {
    // White-framed glass house; rows of plants show through the panes.
    oval(x, y + 1, 34, 5, 5);
    r(x - 31, y - 32, 62, 32, 1);
    r(x - 30, y - 31, 60, 30, 13);
    for (let j = 0; j < 30; j += 2) r(x - 30, y - 31 + j, 60, 1, 14);
    for (let k = 0; k < 3; k++) {
      const v = y - 22 + k * 8;
      r(x - 28, v + 3, 56, 3, 2);
      for (let i = 0; i < 7; i++) {
        const u = x - 25 + i * 8 + (k % 2) * 3;
        r(u, v - 1, 3, 4, k === 1 ? 7 : 6);
        r(u + 1, v - 3, 2, 2, 6);
        r(u - 1, v, 2, 2, [20, 21, 25][(i + k) % 3]);
      }
    }
    for (const u of [-31, -16, -1, 14, 29]) r(x + u, y - 32, 2, 32, 18);
    r(x - 31, y - 17, 62, 2, 18);
    r(x - 31, y - 2, 62, 2, 18);
    for (let j = 0; j < 14; j++) {
      const half = 32 - Math.round(j * 2.3);
      r(x - half - 1, y - 33 - j, half * 2 + 2, 1, 1);
      r(x - half, y - 33 - j, half * 2, 1, season === 3 && j < 4 ? 15 : 14);
      if (j % 4 === 1) r(x - half + 2, y - 33 - j, half * 2 - 4, 1, 15);
    }
    for (const u of [-16, 0, 16]) r(x + u, y - 46, 1, 14, 18);
    r(x - 1, y - 48, 3, 2, 18);
    r(x - 6, y - 16, 12, 16, 1);
    r(x - 5, y - 15, 10, 15, 14);
    r(x - 1, y - 15, 1, 15, 18);
    r(x + 2, y - 8, 1, 2, 12);
    if (season === 3) r(x - 30, y - 33, 60, 1, 15);
  } else if (l.id === 'oak') {
    // A broad old oak with a rope swing on its lowest branch.
    oval(x, y + 1, 30, 7, 5);
    r(x - 13, y - 3, 7, 4, 1);
    r(x + 7, y - 3, 7, 4, 1);
    r(x - 12, y - 3, 6, 3, 2);
    r(x + 7, y - 3, 6, 3, 2);
    r(x - 8, y - 40, 16, 40, 1);
    r(x - 7, y - 40, 14, 40, 2);
    r(x - 5, y - 40, 4, 38, 3);
    for (let j = 0; j < 7; j++) r(x + 2 - (j % 2) * 5, y - 36 + j * 5, 1, 3, 1);
    oval(x + 1, y - 20, 3, 5, 1);
    for (let i = 0; i < 26; i++) {
      r(x + 6 + i, y - 42 - i * 0.35, 3, 4, 1);
      r(x + 6 + i, y - 41 - i * 0.35, 3, 2, 2);
    }
    const sway = Math.round(Math.sin(time * 1.7) * 3);
    for (let j = 0; j < 30; j++) {
      const k = j / 30;
      r(x + 20 + sway * k, y - 46 + j, 1, 1, 9);
      r(x + 30 + sway * k, y - 49 + j * 1.1, 1, 1, 9);
    }
    r(x + 18 + sway, y - 16, 15, 3, 1);
    r(x + 19 + sway, y - 16, 13, 2, 3);
    const leaf =
      season === 2
        ? [19, 20, 21]
        : season === 3
          ? [5, 6, 15]
          : season === 0
            ? [6, 7, 8]
            : [5, 6, 7];
    for (const [u, v, d] of [
      [0, -50, 24],
      [-26, -56, 18],
      [26, -58, 20],
      [-14, -78, 19],
      [14, -80, 19],
      [0, -92, 14],
    ]) {
      oval(x + u, y + v, d + 1, Math.round(d * 0.78) + 1, 4);
      oval(x + u, y + v, d, Math.round(d * 0.78), leaf[0]);
      oval(x + u - 3, y + v - 3, d - 5, Math.round((d - 5) * 0.72), leaf[1]);
      oval(x + u - 6, y + v - 6, d - 12, Math.round((d - 12) * 0.6), leaf[2]);
    }
    for (let i = 0; i < 26; i++) {
      const u = x - 34 + ((i * 37) % 68),
        v = y - 100 + ((i * 23) % 56);
      r(u, v, 2, 2, season === 0 && i % 3 === 0 ? 25 : leaf[2]);
    }
  } else if (l.id === 'stones') {
    // Five standing stones around a low altar, each carved with a sign.
    oval(x, y - 4, 44, 19, 7);
    const marks = ['inf', 'pi', 'sigma', 'e', 'root'];
    const glow = night ? 14 : 13;
    oval(x, y + 2, 12, 4, 1);
    oval(x, y + 1, 11, 3, 17);
    oval(x, y, 9, 2, 18);
    glyph(r, 'inf', x - 4, y - 1, glow);
    [
      [-32, 0, 30],
      [-19, -12, 34],
      [0, -15, 40],
      [19, -12, 33],
      [32, 0, 29],
    ].forEach(([u, v, h], i) => {
      const sx = x + u,
        sy = y + v;
      oval(sx, sy + 1, 9, 2, 4);
      r(sx - 7, sy - h, 14, h, 1);
      r(sx - 6, sy - h + 1, 12, h - 1, 17);
      r(sx - 6, sy - h + 1, 3, h - 2, 18);
      r(sx + 3, sy - h + 2, 3, h - 2, 16);
      r(sx - 5, sy - h - 1, 10, 2, 1);
      r(sx - 4, sy - h, 8, 1, 18);
      r(sx - 6, sy - 5, 4, 4, 6);
      r(sx + 2, sy - 3, 3, 2, 6);
      const g = glyphs[marks[i]];
      glyph(
        r,
        marks[i],
        sx - g[0].length,
        sy - h + 8,
        night || i === 2 ? 14 : glow,
        2,
      );
    });
  } else if (l.id === 'pumpkins') {
    // Three furrows of pumpkins through the year, watched by a scarecrow.
    r(x - 30, y - 20, 60, 24, 1);
    r(x - 29, y - 19, 58, 22, 2);
    for (let row = 0; row < 3; row++) {
      const v = y - 15 + row * 7;
      r(x - 28, v, 56, 4, 1);
      r(x - 28, v, 56, 1, 27);
      for (let k = 0; k < 5; k++) {
        const u = x - 22 + k * 11 + (row % 2) * 4;
        if (season === 0) {
          r(u, v - 2, 1, 3, 7);
          r(u - 1, v - 3, 3, 1, 8);
        } else if (season === 1) {
          r(u - 3, v - 1, 7, 1, 6);
          oval(u, v - 2, 2, 2, 7);
        } else if (season === 2) {
          oval(u, v - 2, 4, 3, 1);
          oval(u, v - 2, 3, 2, 21);
          r(u - 1, v - 4, 1, 4, 20);
          r(u + 1, v - 4, 1, 4, 20);
          r(u, v - 6, 1, 2, 5);
        } else if (k === 0) {
          // Winter: the furrows lie under snow, a few late pumpkins poking out.
          r(x - 28, v - 2, 56, 3, 15);
          r(x - 28, v + 1, 56, 1, 18);
          for (let d = 0; d < 7; d++)
            r(x - 26 + d * 8 + row * 2, v - 1, 3, 1, 18);
          if (row !== 1) {
            const a = x - 14 + row * 12;
            oval(a, v - 1, 4, 3, 1);
            oval(a, v - 1, 3, 2, 20);
            r(a - 1, v - 3, 1, 3, 19);
            r(a + 1, v - 3, 1, 3, 19);
            oval(a, v - 3, 3, 1, 15);
            r(a, v - 6, 1, 2, 2);
          }
        }
      }
    }
    const sx = x + 36,
      sy = y - 3;
    r(sx, sy - 30, 2, 31, 1);
    r(sx - 11, sy - 24, 24, 2, 2);
    r(sx - 6, sy - 24, 14, 12, 1);
    r(sx - 5, sy - 23, 12, 10, 23);
    r(sx, sy - 23, 2, 10, 22);
    for (const u of [-13, 12]) r(sx + u, sy - 24, 2, 4, 12);
    oval(sx + 1, sy - 30, 4, 4, 1);
    oval(sx + 1, sy - 30, 3, 3, 10);
    r(sx - 1, sy - 31, 1, 1, 1);
    r(sx + 2, sy - 31, 1, 1, 1);
    r(sx - 5, sy - 34, 13, 2, 1);
    r(sx - 2, sy - 39, 7, 6, 1);
    r(sx - 1, sy - 38, 5, 5, 27);
    r(sx - 4, sy - 34, 11, 1, 27);
  } else if (l.id === 'ring') {
    oval(x, y, 20, 8, 7);
    oval(x, y, 15, 5, 8);
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2;
      const u = Math.round(x + Math.cos(a) * 20),
        v = Math.round(y + Math.sin(a) * 9),
        big = k % 3 === 0;
      // Stalk, then a domed red cap with white spots and a dark rim.
      r(u - 1, v - 4, 3, 5, 1);
      r(u, v - 4, 1, 4, 15);
      if (big) {
        r(u - 4, v - 8, 9, 4, 1);
        r(u - 3, v - 9, 7, 1, 1);
        r(u - 3, v - 8, 7, 3, 19);
        r(u - 2, v - 9, 5, 1, 20);
        r(u - 2, v - 7, 1, 1, 15);
        r(u + 1, v - 8, 2, 1, 15);
        if (season === 3) r(u - 3, v - 10, 7, 1, 15);
      } else {
        r(u - 2, v - 6, 6, 3, 1);
        r(u - 1, v - 6, 4, 2, 20);
        r(u, v - 6, 1, 1, 15);
        if (season === 3) r(u - 1, v - 7, 4, 1, 15);
      }
    }
    for (let k = 0; k < 5; k++) {
      const rise = (time * 0.4 + k * 0.2) % 1;
      r(
        x - 12 + k * 6 + Math.sin(time + k) * 2,
        y - 4 - rise * 18,
        1,
        1,
        night ? 12 : 15,
      );
    }
  } else if (l.id === 'shelter') {
    // Driftwood A-frame with a patched sail, an upturned boat and a net.
    oval(x, y + 1, 22, 4, 27);
    for (let j = 0; j < 26; j++) {
      const half = Math.round(4 + j * 0.55);
      r(x - half - 1, y - 26 + j, 2, 1, 1);
      r(x + half, y - 26 + j, 2, 1, 1);
      r(x - half + 1, y - 26 + j, half * 2 - 1, 1, j % 8 < 4 ? 15 : 11);
    }
    r(x - 3, y - 12, 6, 12, 1);
    r(x - 2, y - 30, 2, 8, 3);
    r(x + 1, y - 30, 2, 8, 3);
    // A small rowboat pulled up on the sand, oars across its bench.
    oval(x + 30, y + 3, 16, 3, 27);
    oval(x + 30, y, 16, 6, 1);
    oval(x + 30, y, 15, 5, 2);
    oval(x + 30, y - 1, 13, 4, 3);
    oval(x + 30, y - 2, 11, 3, 10);
    r(x + 18, y - 1, 24, 1, 27);
    r(x + 28, y - 5, 3, 8, 2);
    r(x + 16, y - 4, 30, 1, 1);
    r(x + 13, y - 5, 4, 3, 3);
    r(x + 43, y - 5, 4, 3, 3);
    for (const u of [-38, -26]) r(x + u, y - 20, 2, 21, 2);
    for (let j = 0; j < 4; j++) {
      r(x - 37, y - 18 + j * 4, 12, 1, 9);
      r(x - 36 + j * 3, y - 19, 1, 15, 9);
    }
    r(x - 12, y + 4, 3, 1, 21);
    r(x - 11, y + 3, 1, 3, 21);
  } else if (l.id === 'telescope') {
    // A round stone observatory: a domed roof with its shutter open and the
    // telescope's brass barrel pointing out at the sky.
    oval(x, y + 1, 26, 4, 5);
    for (let j = 0; j < 26; j++) {
      const v = y - 26 + j;
      r(x - 20, v, 40, 1, 1);
      r(x - 19, v, 38, 1, j % 5 === 4 ? 16 : 17);
      if (j % 5 !== 4)
        for (let i = -19 + (Math.floor(j / 5) % 2) * 5; i < 19; i += 10)
          r(x + i, v, 1, 1, 16);
    }
    for (let i = -19; i < 19; i += 2) r(x + i, y - 26, 1, 1, 18);
    r(x - 19, y - 26, 3, 26, 18);
    r(x + 16, y - 26, 3, 26, 16);
    // Door with steps, and a round window.
    r(x - 5, y - 15, 11, 15, 1);
    r(x - 4, y - 14, 9, 14, 2);
    r(x - 4, y - 14, 9, 1, 3);
    r(x + 2, y - 8, 2, 2, 12);
    r(x - 7, y - 1, 15, 2, 18);
    r(x - 6, y + 1, 13, 1, 16);
    oval(x - 12, y - 17, 3, 3, 1);
    oval(x - 12, y - 17, 2, 2, night ? 12 : 11);
    oval(x + 12, y - 17, 3, 3, 1);
    oval(x + 12, y - 17, 2, 2, night ? 12 : 11);
    // Dome with panel seams and an open shutter.
    for (let j = 0; j < 22; j++) {
      const half = Math.round(Math.sqrt(1 - ((21 - j) / 22) ** 2) * 22);
      r(x - half - 1, y - 48 + j, half * 2 + 2, 1, 1);
      r(x - half, y - 48 + j, half * 2, 1, j < 4 ? 18 : 17);
      r(x - half, y - 48 + j, 2, 1, 18);
      for (const k of [-12, 12])
        if (Math.abs(k) < half) r(x + k, y - 48 + j, 1, 1, 16);
    }
    r(x - 23, y - 27, 46, 2, 1);
    r(x - 22, y - 27, 44, 1, 12);
    r(x - 4, y - 47, 8, 20, 1);
    r(x - 3, y - 46, 6, 19, night ? 0 : 16);
    // The telescope tilted up through the slot.
    for (let i = 0; i < 14; i++) {
      r(x - 3 + i, y - 34 - i, 4, 4, 1);
      r(x - 2 + i, y - 33 - i, 3, 2, i % 6 === 0 ? 20 : 12);
    }
    r(x + 12, y - 50, 4, 3, 21);
    if (night)
      for (let k = 0; k < 4; k++) {
        const tw = Math.sin(time * 3 + k * 2) > 0.3;
        if (tw) r(x - 30 + k * 19, y - 58 - (k % 2) * 6, 1, 1, 15);
      }
  }
}
