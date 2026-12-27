// The farmhouse interior (map 1), drawn as a room with real depth: a thick
// wall seen from above all round, a tall back wall of boards with a crown
// and a skirting board, a plank floor and a tiled kitchen, and furniture
// that shows a top, a front and a shaded right side, every piece outlined,
// with rounded corners and a contact shadow where it meets the floor.
//
// The layout and proportions were studied from the farmhouse-interior and
// furniture reference photos; every piece here is drawn from scratch.
//
// Each piece is its own small sprite, so the game can collide with it,
// route round it and draw it again over someone standing behind it.

type Ramp = readonly [string, string, string, string, string];
// Light to dark. Shadows lean cool, lights warm (as in the outdoor art).
const OAK: Ramp = ['#f7cd8c', '#e5a862', '#c98640', '#9a5c2c', '#64381c'];
const WALNUT: Ramp = ['#c98c58', '#a86a3c', '#864c29', '#62341c', '#3e1f11'];
const PINE: Ramp = ['#f9dca4', '#ecc07c', '#d59d58', '#ad773c', '#7a4f26'];
const CREAM: Ramp = ['#fff6e0', '#f3e2bb', '#dcc498', '#b79c72', '#86704e'];
const RED: Ramp = ['#f0927a', '#d6634a', '#b14834', '#843226', '#561e16'];
const BLUE: Ramp = ['#b2d0f2', '#82a8dc', '#5c82c2', '#425e98', '#2b3d68'];
const GREEN: Ramp = ['#b6d896', '#8cbc6c', '#66984e', '#476f3c', '#2d4a2b'];
const BRICK: Ramp = ['#e7966c', '#c96a44', '#a44f31', '#7b3823', '#4d2216'];
const STONE: Ramp = ['#e2dccd', '#c2baa8', '#9d9583', '#766f62', '#4c4840'];
const IRON: Ramp = ['#9a9eaa', '#71768a', '#50546a', '#373a4b', '#22232e'];
const LEAF: Ramp = ['#c4e889', '#8fcb5e', '#5fa449', '#3e7a3a', '#285229'];
const TERRA: Ramp = ['#f0a77a', '#d97e52', '#b6603b', '#8a442a', '#5a2a1a'];
const OUT = '#2f1b10';

export type Pix = {
  c: CanvasRenderingContext2D;
  f: (x: number, y: number, w: number, h: number, col: string) => void;
};

function pix(w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  const f = (x: number, y: number, ww: number, hh: number, col: string) => {
    if (ww <= 0 || hh <= 0) return;
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh));
  };
  return { cv, p: { c, f } as Pix };
}

const hash = (a: number, b = 0) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/** A filled rectangle with its corners cut by r steps (pixel rounding). */
function round(
  p: Pix,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  r = 1,
) {
  for (let j = 0; j < h; j++) {
    const k = j < r ? r - j : j >= h - r ? j - (h - r) + 1 : 0;
    const cut = k ? Math.round(k * (k / r) * 0.9 + 0.2) : 0;
    p.f(x + cut, y + j, w - 2 * cut, 1, col);
  }
}

/** An outline one pixel outside a rounded rectangle, then the fill. */
function rounded(
  p: Pix,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  r = 1,
) {
  round(p, x - 1, y - 1, w + 2, h + 2, OUT, r + 1);
  round(p, x, y, w, h, col, r);
}

/**
 * A wooden box: its top seen from above (d rows), its front (h rows), a
 * shaded right side strip, light on the top's front edge, dark at the foot.
 * (x, y) is the top left of the top face.
 */
function box(
  p: Pix,
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
  m: Ramp,
  r = 1,
) {
  round(p, x - 1, y - 1, w + 2, d + h + 2, OUT, r + 1);
  round(p, x, y, w, d, m[1], r);
  p.f(x + 1, y, w - 2, 1, m[0]);
  p.f(x, y + d - 1, w, 1, m[0]);
  p.f(x, y + d, w, h, m[2]);
  p.f(x + w - 2, y + d, 2, h, m[3]);
  p.f(x, y + d + h - 1, w, 1, m[3]);
  p.f(x, y + d, w, 1, m[3]);
}

/** Wood grain on a face: broken darker strokes along the boards. */
function grain(
  p: Pix,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  seed: number,
  step = 3,
) {
  for (let j = 1; j < h - 1; j += step)
    for (let i = 0; i < w; i += 2)
      if (hash(i + seed, j) > 0.72) p.f(x + i, y + j, 2 + (i % 3), 1, col);
}

// ---------------------------------------------------------------------------
// Pieces. Each draws in its own sprite; (0, 0) is the sprite's top left.

export type Piece = {
  id: string;
  /** Where the sprite's top left goes in the room. */
  x: number;
  y: number;
  img: HTMLCanvasElement;
  /** The floor line: people north of it are behind the piece. */
  foot: number;
  /** Ground it stands on (room coordinates), or null for wall pieces. */
  solid: [number, number, number, number] | null;
  /** Things against the back wall never stand in front of anyone. */
  wall?: boolean;
  /** Contact shadow under it on the floor: x0, x1 and how deep. */
  shadow?: [number, number, number];
};

function piece(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  draw: (p: Pix) => void,
  solid: [number, number, number, number] | null,
  wall = false,
): Piece {
  const { cv, p } = pix(w, h);
  draw(p);
  return {
    id,
    x,
    y,
    img: cv,
    foot: y + h,
    solid,
    wall,
    shadow: [x + 1, x + w - 1, wall ? 3 : 4],
  };
}

/** A double bed against the wall: carved headboard, pillows, quilt. */
function bed(p: Pix, quilt: boolean) {
  const W = 46;
  // Headboard: an arched panel between two posts with turned knobs.
  rounded(p, 3, 4, W - 6, 14, WALNUT[2], 3);
  round(p, 4, 5, W - 8, 3, WALNUT[1], 2);
  p.f(6, 8, W - 12, 8, WALNUT[3]);
  for (let i = 0; i < 5; i++) p.f(9 + i * 7, 9, 4, 6, WALNUT[2]);
  for (const u of [1, W - 6]) {
    rounded(p, u, 2, 5, 18, WALNUT[2], 1);
    p.f(u + 1, 2, 1, 18, WALNUT[1]);
    rounded(p, u, 0, 5, 3, WALNUT[1], 1);
  }
  // Mattress top (seen from above) and two pillows.
  rounded(p, 3, 18, W - 6, 34, CREAM[1], 2);
  p.f(4, 18, W - 8, 1, CREAM[0]);
  for (const u of [6, 24]) {
    rounded(p, u, 20, 16, 8, CREAM[0], 2);
    p.f(u + 1, 26, 14, 2, CREAM[2]);
    p.f(u + 3, 22, 4, 1, '#ffffff');
  }
  // The quilt: folded back at the top, patchwork when the player made one.
  rounded(p, 2, 30, W - 4, 22, quilt ? RED[2] : BLUE[2], 2);
  p.f(3, 30, W - 6, 3, quilt ? RED[0] : BLUE[0]);
  p.f(3, 33, W - 6, 1, quilt ? RED[3] : BLUE[3]);
  if (quilt)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const col = [RED[1], CREAM[1], '#e0b44c', GREEN[1]][(i + j * 3) % 4];
        p.f(4 + i * 7, 35 + j * 6, 6, 5, col);
        p.f(4 + i * 7, 39 + j * 6, 6, 1, RED[3]);
      }
  else
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 9; i++)
        if ((i + j) % 2 === 0) p.f(5 + i * 4, 36 + j * 5, 2, 2, BLUE[0]);
  // The quilt hangs over the side: a darker strip down the right.
  p.f(W - 4, 32, 2, 20, quilt ? RED[3] : BLUE[3]);
  // Footboard: front face with posts and knobs.
  rounded(p, 2, 52, W - 4, 7, WALNUT[2], 1);
  p.f(3, 52, W - 6, 1, WALNUT[0]);
  p.f(3, 57, W - 6, 1, WALNUT[3]);
  for (const u of [0, W - 5]) {
    rounded(p, u + 1, 49, 4, 11, WALNUT[2], 1);
    p.f(u + 2, 49, 1, 10, WALNUT[1]);
    rounded(p, u + 1, 48, 4, 2, WALNUT[0], 1);
  }
}

function nightstand(p: Pix) {
  box(p, 1, 12, 14, 5, 11, OAK, 1);
  p.f(3, 20, 10, 1, OAK[4]);
  p.f(7, 22, 2, 1, PINE[0]);
  p.f(3, 27, 10, 1, OAK[3]);
  // A lamp with a cloth shade: a cylinder foot, a cone of shade.
  rounded(p, 5, 8, 6, 5, TERRA[2], 1);
  p.f(6, 8, 2, 4, TERRA[1]);
  rounded(p, 3, 0, 10, 7, CREAM[1], 2);
  p.f(4, 0, 3, 7, CREAM[0]);
  p.f(11, 1, 1, 5, CREAM[3]);
  p.f(3, 6, 10, 1, CREAM[2]);
}

/** A tall wardrobe: crown, two panelled doors, a drawer, bracket feet. */
function wardrobe(p: Pix) {
  const W = 22;
  box(p, 1, 2, W - 2, 4, 42, WALNUT, 1);
  p.f(0, 1, W, 3, WALNUT[1]);
  p.f(0, 1, W, 1, WALNUT[0]);
  for (const u of [3, 11]) {
    p.f(u, 9, 7, 24, WALNUT[3]);
    p.f(u + 1, 10, 5, 22, WALNUT[2]);
    p.f(u + 1, 10, 1, 22, WALNUT[1]);
  }
  p.f(9, 19, 1, 3, PINE[0]);
  p.f(12, 19, 1, 3, PINE[0]);
  p.f(3, 35, W - 6, 5, WALNUT[3]);
  p.f(4, 36, W - 8, 3, WALNUT[2]);
  p.f(W / 2 - 1, 37, 2, 1, PINE[0]);
  p.f(1, 47, 3, 2, WALNUT[4]);
  p.f(W - 4, 47, 3, 2, WALNUT[4]);
}

/** A bookcase: shelves of books of every height and colour. */
function bookcase(p: Pix, seed: number) {
  const W = 24;
  box(p, 1, 2, W - 2, 3, 44, OAK, 1);
  p.f(0, 1, W, 2, OAK[1]);
  const cols = [RED, BLUE, GREEN, CREAM, TERRA, WALNUT, IRON];
  for (let s = 0; s < 4; s++) {
    const y = 8 + s * 10;
    p.f(3, y, W - 6, 8, OAK[4]);
    let u = 3;
    while (u < W - 4) {
      const k = hash(seed + u, s),
        bw = 2 + Math.floor(k * 2),
        bh = 5 + Math.floor(hash(u, seed + s) * 3);
      if (k > 0.86) {
        u += 2;
        continue;
      }
      const m = cols[Math.floor(hash(u * 3, s + seed) * cols.length)];
      p.f(u, y + 8 - bh, bw, bh, m[1]);
      p.f(u, y + 8 - bh, 1, bh, m[0]);
      p.f(u + bw - 1, y + 8 - bh, 1, bh, m[3]);
      p.f(u, y + 9 - bh + 1, bw, 1, m[2]);
      u += bw;
    }
    p.f(2, y + 8, W - 4, 2, OAK[2]);
    p.f(2, y + 8, W - 4, 1, OAK[1]);
  }
}

/** A brick fireplace with a chimney breast up the wall and a mantel. */
function fireplace(p: Pix, lit: boolean) {
  const W = 40;
  // Chimney breast.
  rounded(p, 10, 0, 20, 30, BRICK[2], 0);
  for (let j = 0; j < 30; j += 4)
    for (let i = (j / 4) % 2 ? 0 : 3; i < 20; i += 6) {
      p.f(10 + i, j, 5, 3, BRICK[1 + (hash(i, j) > 0.6 ? 1 : 0)]);
      p.f(10 + i, j, 5, 1, BRICK[0]);
    }
  p.f(28, 0, 2, 30, BRICK[3]);
  // Mantel shelf: a thick oak top seen from above.
  box(p, 2, 28, W - 4, 4, 3, OAK, 1);
  // A candle and a small clock on the mantel.
  p.f(8, 23, 3, 5, CREAM[0]);
  p.f(9, 21, 1, 2, '#ffd36a');
  rounded(p, 27, 22, 6, 6, WALNUT[2], 2);
  p.f(29, 24, 2, 2, CREAM[0]);
  // The hearth body: brick front with an arched firebox.
  p.f(3, 35, W - 6, 22, BRICK[2]);
  for (let j = 35; j < 57; j += 4)
    for (let i = ((j - 35) / 4) % 2 ? 3 : 0; i < W - 6; i += 6) {
      p.f(3 + i, j, 5, 3, BRICK[1 + (hash(i + 7, j) > 0.55 ? 1 : 0)]);
      p.f(3 + i, j, 5, 1, BRICK[0]);
    }
  p.f(W - 5, 35, 2, 22, BRICK[3]);
  round(p, 2, 34, 1, 24, OUT, 0);
  round(p, W - 3, 34, 1, 24, OUT, 0);
  // Firebox: dark arch, iron grate, embers or a fire.
  round(p, 10, 40, 20, 17, OUT, 6);
  round(p, 11, 41, 18, 16, '#1d120c', 6);
  p.f(12, 54, 16, 2, IRON[3]);
  for (let i = 0; i < 4; i++) p.f(13 + i * 4, 51, 3, 3, WALNUT[3]);
  if (lit) {
    p.f(14, 47, 12, 5, '#e2582c');
    p.f(16, 44, 8, 4, '#f39a3a');
    p.f(18, 42, 4, 4, '#ffd36a');
  } else for (let i = 0; i < 5; i++) p.f(14 + i * 3, 52, 2, 1, '#c8502c');
  // Stone hearth slab on the floor, seen from above.
  box(p, 0, 57, W, 6, 2, STONE, 1);
}

/** A kitchen run: base cupboards, worktop, sink, cooker, shelves above. */
function kitchen(p: Pix, stove: boolean) {
  const W = 132;
  // Wall shelves with plates and jars.
  for (const [u, n] of [
    [4, 3],
    [92, 3],
  ] as const) {
    p.f(u, 14, 34, 2, OAK[2]);
    p.f(u, 14, 34, 1, OAK[1]);
    p.f(u, 16, 34, 1, OUT);
    for (let i = 0; i < n; i++) {
      rounded(p, u + 2 + i * 11, 6, 8, 8, i % 2 ? CREAM[0] : BLUE[1], 3);
      p.f(u + 5 + i * 11, 9, 2, 2, i % 2 ? CREAM[2] : BLUE[3]);
    }
  }
  // Hanging pans on a rail.
  p.f(48, 8, 36, 1, IRON[2]);
  for (const u of [52, 64, 76]) {
    p.f(u + 2, 9, 1, 4, IRON[2]);
    rounded(p, u, 13, 6, 6, IRON[1], 2);
    p.f(u + 1, 14, 2, 2, IRON[0]);
  }
  // Base cupboards: worktop seen from above, doors and drawers in front.
  box(p, 1, 26, W - 2, 8, 16, PINE, 1);
  for (let i = 0; i < 8; i++) {
    const u = 3 + i * 16;
    if (u > W - 14) break;
    p.f(u, 37, 14, 3, PINE[3]);
    p.f(u + 1, 37, 12, 2, PINE[2]);
    p.f(u + 6, 38, 2, 1, IRON[1]);
    p.f(u, 41, 14, 8, PINE[3]);
    p.f(u + 1, 41, 12, 7, PINE[2]);
    p.f(u + 1, 41, 1, 7, PINE[1]);
    p.f(u + 11, 44, 1, 2, IRON[1]);
  }
  // A white sink set in the worktop, with a tap on the wall.
  rounded(p, 10, 27, 20, 6, STONE[1], 2);
  p.f(12, 28, 16, 4, STONE[3]);
  p.f(12, 28, 16, 1, STONE[4]);
  p.f(19, 20, 2, 7, IRON[1]);
  p.f(19, 20, 5, 2, IRON[1]);
  // A chopping board with vegetables; jars.
  rounded(p, 98, 28, 16, 5, OAK[1], 1);
  for (let i = 0; i < 3; i++) rounded(p, 100 + i * 5, 28, 3, 3, TERRA[1], 1);
  for (let i = 0; i < 3; i++) {
    rounded(p, 118 + i * 4, 19 + (i % 2), 3, 8 - (i % 2), GREEN[0], 1);
    p.f(118 + i * 4, 19 + (i % 2), 3, 1, CREAM[3]);
  }
  // The cooker: black iron range with hot plates, oven door, a flue.
  const u = 50;
  if (stove) {
    p.f(u + 12, 0, 6, 22, IRON[3]);
    p.f(u + 13, 0, 1, 22, IRON[1]);
    box(p, u, 22, 30, 8, 20, IRON, 1);
    for (const v of [4, 17]) {
      rounded(p, u + v, 24, 9, 4, IRON[3], 2);
      p.f(u + v + 2, 25, 5, 1, IRON[0]);
    }
    rounded(p, u + 4, 34, 22, 12, IRON[3], 1);
    p.f(u + 6, 36, 18, 8, '#2b1c16');
    p.f(u + 7, 41, 16, 2, '#e0703a');
    p.f(u + 4, 33, 22, 1, PINE[0]);
    rounded(p, u + 20, 20, 7, 4, IRON[2], 1);
  }
}

/** The dining table: thick top seen from above, apron, four legs. */
function table(p: Pix) {
  const W = 42;
  round(p, 0, 0, W, 20, OUT, 3);
  round(p, 1, 1, W - 2, 18, OAK[1], 2);
  for (let j = 3; j < 18; j += 5) p.f(2, j, W - 4, 1, OAK[2]);
  grain(p, 2, 2, W - 4, 16, OAK[0], 3, 2);
  p.f(2, 1, W - 4, 1, OAK[0]);
  // Edge thickness and apron.
  p.f(1, 19, W - 2, 3, OAK[2]);
  p.f(1, 21, W - 2, 1, OAK[3]);
  p.f(1, 22, W - 2, 1, OUT);
  for (const u of [2, W - 6]) {
    p.f(u - 1, 22, 6, 9, OUT);
    p.f(u, 22, 4, 8, OAK[3]);
    p.f(u, 22, 1, 8, OAK[2]);
  }
  // A cloth runner, a bowl of fruit and a jug.
  p.f(14, 1, 14, 18, CREAM[1]);
  p.f(14, 1, 14, 1, CREAM[0]);
  p.f(14, 18, 14, 1, CREAM[3]);
  rounded(p, 16, 6, 10, 6, TERRA[1], 3);
  rounded(p, 18, 5, 3, 3, RED[1], 1);
  rounded(p, 22, 5, 3, 3, '#e8c04a', 1);
  rounded(p, 33, 4, 5, 8, BLUE[1], 1);
  p.f(34, 5, 1, 6, BLUE[0]);
}

/** A ladder-back chair in four facings. */
function chair(p: Pix, face: 'down' | 'up' | 'left' | 'right') {
  const m = OAK;
  if (face === 'down' || face === 'up') {
    // Seat seen from above, back either behind (down) or in front (up).
    const back = () => {
      rounded(p, 1, face === 'down' ? 0 : 9, 12, 11, m[2], 1);
      p.f(2, face === 'down' ? 1 : 10, 10, 1, m[0]);
      for (let j = 0; j < 3; j++)
        p.f(3, (face === 'down' ? 3 : 12) + j * 3, 8, 1, m[3]);
    };
    if (face === 'down') back();
    rounded(p, 1, 9, 12, 7, m[1], 1);
    p.f(2, 9, 10, 1, m[0]);
    p.f(1, 15, 12, 2, m[3]);
    p.f(2, 17, 2, 4, m[3]);
    p.f(10, 17, 2, 4, m[3]);
    if (face === 'up') back();
    return;
  }
  // Side view: back post rises on one side.
  const L = face === 'right';
  rounded(p, 2, 9, 11, 6, m[1], 1);
  p.f(3, 9, 9, 1, m[0]);
  p.f(2, 15, 11, 2, m[3]);
  p.f(3, 17, 2, 4, m[3]);
  p.f(10, 17, 2, 4, m[3]);
  const bx = L ? 2 : 10;
  rounded(p, bx, 0, 3, 15, m[2], 1);
  p.f(bx, 1, 1, 13, m[0]);
}

/** A two-seat sofa: rounded back and arms, two cushions, short feet. */
function sofa(p: Pix, m: Ramp) {
  const W = 44;
  rounded(p, 2, 1, W - 4, 12, m[2], 3);
  p.f(4, 2, W - 8, 2, m[1]);
  p.f(5, 2, W - 10, 1, m[0]);
  for (const u of [1, W - 9]) {
    rounded(p, u, 7, 8, 16, m[2], 3);
    p.f(u + 1, 8, 6, 2, m[1]);
    p.f(u + 1, 8, 2, 12, m[1]);
  }
  for (const u of [9, 22]) {
    rounded(p, u, 10, 13, 9, m[1], 2);
    p.f(u + 1, 10, 11, 1, m[0]);
    p.f(u + 1, 17, 11, 2, m[3]);
  }
  p.f(3, 21, W - 6, 3, m[3]);
  p.f(3, 23, W - 6, 1, OUT);
  p.f(4, 24, 2, 2, WALNUT[3]);
  p.f(W - 6, 24, 2, 2, WALNUT[3]);
  // A thrown cushion.
  rounded(p, 26, 7, 8, 6, CREAM[1], 2);
  p.f(27, 8, 3, 1, CREAM[0]);
}

/** A woven rug, rounded, with a border and a pattern. */
function rug(p: Pix, w: number, h: number, base: string, edge: string) {
  round(p, 0, 0, w, h, OUT, 4);
  round(p, 1, 1, w - 2, h - 2, edge, 4);
  round(p, 4, 3, w - 8, h - 6, base, 3);
  for (let i = 8; i < w - 8; i += 6) {
    p.f(i, 5, 3, 1, edge);
    p.f(i, h - 6, 3, 1, edge);
  }
  const cx = w / 2,
    cy = h / 2;
  for (let k = 0; k < 4; k++) {
    const r = 3 + k * 4;
    p.f(cx - r, cy - 1, 2, 2, k % 2 ? edge : CREAM[0]);
    p.f(cx + r - 2, cy - 1, 2, 2, k % 2 ? edge : CREAM[0]);
  }
  rounded(p, cx - 3, cy - 3, 6, 6, edge, 2);
  // Fringe at both short ends.
  for (let j = 3; j < h - 3; j += 2) {
    p.f(0, j, 1, 1, CREAM[2]);
    p.f(w - 1, j, 1, 1, CREAM[2]);
  }
}

/** A potted plant: a round terracotta pot, leaves in clumps. */
function plant(p: Pix, tall: boolean, seed: number) {
  const W = 20,
    H = tall ? 34 : 24;
  const py = H - 10;
  // Leaves: clumps, light from the upper left, a dark core.
  const clumps = tall ? 7 : 5;
  for (let k = 0; k < clumps; k++) {
    const a = hash(seed, k) * Math.PI - Math.PI,
      d = 3 + hash(k, seed) * (tall ? 8 : 5);
    const x = W / 2 + Math.cos(a) * d - 4,
      y = py - 6 - (tall ? k * 3 : k * 2) + Math.sin(a) * 2;
    rounded(p, x, y, 8, 6, LEAF[2], 2);
    p.f(x + 1, y, 4, 2, LEAF[1]);
    p.f(x + 1, y, 2, 1, LEAF[0]);
    p.f(x + 3, y + 4, 4, 2, LEAF[3]);
  }
  // Pot: a rim seen from above, a tapered body.
  rounded(p, 4, py, 12, 3, TERRA[1], 1);
  p.f(5, py + 1, 10, 1, TERRA[4]);
  for (let j = 0; j < 7; j++) {
    const inset = Math.floor(j / 3);
    p.f(5 + inset, py + 3 + j, 10 - 2 * inset, 1, TERRA[2]);
    p.f(5 + inset, py + 3 + j, 2, 1, TERRA[1]);
    p.f(13 - inset, py + 3 + j, 2, 1, TERRA[3]);
  }
  p.f(5, py + 3, 10, 1, TERRA[3]);
  p.f(6, py + 9, 8, 1, OUT);
}

/** The window over the bed: deep frame, sill seen from above, curtains. */
function windowPiece(p: Pix, big: boolean, curtains: boolean, night = false) {
  const W = big ? 42 : 26,
    H = 26;
  const x0 = (48 - W) / 2;
  rounded(p, x0, 2, W, H, OAK[2], 1);
  p.f(x0 + 2, 4, W - 4, H - 6, night ? '#26345a' : '#9fd2ea');
  if (!night) {
    p.f(x0 + 2, 4, W - 4, 5, '#c8e9f5');
    for (let i = 0; i < 3; i++) p.f(x0 + 4 + i * 6, 14 - i, 4, 1, '#ffffff');
    p.f(x0 + 2, H - 6, W - 4, 4, '#7cb07a');
  }
  p.f(x0 + W / 2 - 1, 4, 2, H - 6, OAK[2]);
  p.f(x0 + 2, 13, W - 4, 2, OAK[2]);
  p.f(x0 + 2, 4, W - 4, 1, OAK[3]);
  p.f(x0 + 2, 4, 1, H - 6, OAK[3]);
  // Sill: a ledge with a top face.
  box(p, x0 - 3, H, W + 6, 2, 2, OAK, 1);
  if (curtains) {
    p.f(x0 - 5, 0, W + 10, 2, WALNUT[2]);
    for (const [u, dir] of [
      [x0 - 6, 1],
      [x0 + W - 4, -1],
    ] as const) {
      round(p, u, 1, 10, H + 2, OUT, 1);
      round(p, u + 1, 1, 8, H, RED[2], 1);
      for (let i = 0; i < 4; i++)
        p.f(u + 2 + i * 2, 2, 1, H - 2, RED[i % 2 ? 3 : 1]);
      p.f(u + (dir > 0 ? 6 : 1), 16, 3, 2, CREAM[1]);
    }
  }
}

function painting(p: Pix, seed: number) {
  rounded(p, 1, 1, 18, 14, WALNUT[1], 0);
  p.f(3, 3, 14, 10, '#a8d0e0');
  p.f(3, 9, 14, 4, GREEN[1]);
  rounded(p, 5 + (seed % 5), 5, 5, 4, '#fff4cc', 2);
  p.f(10, 7, 5, 3, GREEN[3]);
  p.f(1, 1, 18, 1, WALNUT[0]);
}

function clock(p: Pix) {
  rounded(p, 1, 1, 12, 12, WALNUT[2], 4);
  rounded(p, 3, 3, 8, 8, CREAM[0], 3);
  p.f(6, 4, 2, 4, OUT);
  p.f(7, 7, 3, 1, OUT);
  rounded(p, 5, 13, 4, 10, WALNUT[2], 1);
  rounded(p, 6, 19, 2, 3, '#e8c04a', 1);
}

/** The writing desk with drawers, a lamp, books and paper. */
function desk(p: Pix) {
  const W = 40;
  box(p, 1, 10, W - 2, 8, 16, WALNUT, 1);
  for (const u of [3, W - 15]) {
    for (let k = 0; k < 2; k++) {
      p.f(u, 21 + k * 6, 12, 5, WALNUT[3]);
      p.f(u + 1, 21 + k * 6, 10, 4, WALNUT[2]);
      p.f(u + 5, 23 + k * 6, 2, 1, PINE[0]);
    }
  }
  p.f(17, 21, 6, 13, '#2a1810');
  // Paper, an ink pot and a quill, books, a green-shaded lamp.
  p.f(12, 11, 12, 6, CREAM[0]);
  p.f(13, 13, 9, 1, CREAM[3]);
  p.f(13, 15, 7, 1, CREAM[3]);
  rounded(p, 26, 12, 3, 3, IRON[3], 1);
  p.f(28, 6, 1, 7, CREAM[1]);
  for (let i = 0; i < 3; i++) {
    const m = [RED, BLUE, GREEN][i];
    p.f(3, 12 - i * 2, 7, 2, m[1]);
    p.f(3, 12 - i * 2, 7, 1, m[0]);
  }
  p.f(33, 4, 1, 9, IRON[1]);
  rounded(p, 30, 1, 8, 4, GREEN[2], 2);
  p.f(31, 1, 3, 1, GREEN[0]);
  rounded(p, 31, 12, 6, 2, IRON[2], 1);
}

/** A sturdy workbench: thick top, a vice, tools, a shelf below. */
function workbench(p: Pix) {
  const W = 50;
  round(p, 0, 0, W, 16, OUT, 2);
  round(p, 1, 1, W - 2, 14, PINE[1], 1);
  for (let j = 4; j < 15; j += 4) p.f(1, j, W - 2, 1, PINE[2]);
  grain(p, 2, 1, W - 4, 13, PINE[0], 9, 2);
  p.f(1, 15, W - 2, 4, PINE[2]);
  p.f(1, 18, W - 2, 1, PINE[3]);
  p.f(1, 19, W - 2, 1, OUT);
  for (const u of [2, W - 7]) {
    p.f(u - 1, 19, 7, 12, OUT);
    p.f(u, 19, 5, 11, PINE[3]);
    p.f(u, 19, 1, 11, PINE[2]);
  }
  p.f(6, 25, W - 12, 3, PINE[3]);
  p.f(6, 25, W - 12, 1, PINE[2]);
  for (let i = 0; i < 4; i++)
    p.f(9 + i * 8, 23, 5, 2, i % 2 ? TERRA[2] : IRON[1]);
  // Vice, saw, hammer, shavings.
  rounded(p, W - 12, 3, 9, 7, IRON[2], 1);
  p.f(W - 11, 4, 7, 2, IRON[0]);
  p.f(6, 5, 16, 3, IRON[1]);
  p.f(6, 5, 16, 1, IRON[0]);
  p.f(22, 5, 4, 3, WALNUT[2]);
  p.f(28, 9, 9, 2, WALNUT[1]);
  p.f(35, 7, 4, 6, IRON[2]);
  for (let i = 0; i < 5; i++) p.f(10 + i * 3, 11 + (i % 2), 2, 1, PINE[0]);
}

/** A floor loom: two uprights, a beam, a half-woven cloth, a bench. */
function loom(p: Pix, cloth: boolean) {
  const W = 40;
  for (const u of [1, W - 6]) {
    rounded(p, u, 0, 5, 32, OAK[2], 1);
    p.f(u + 1, 1, 1, 30, OAK[0]);
  }
  p.f(2, 2, W - 4, 4, OAK[3]);
  p.f(2, 2, W - 4, 1, OAK[1]);
  for (let i = 0; i < 15; i++) p.f(7 + i * 2, 6, 1, 14, CREAM[i % 3 ? 1 : 2]);
  p.f(6, 20, W - 12, 8, cloth ? RED[1] : BLUE[1]);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 7; i++)
      if ((i + j) % 2)
        p.f(7 + i * 4, 21 + j * 2, 3, 1, cloth ? RED[0] : BLUE[0]);
  p.f(6, 27, W - 12, 1, cloth ? RED[3] : BLUE[3]);
  box(p, 4, 28, W - 8, 4, 3, OAK, 1);
  // Bench in front.
  box(p, 10, 38, W - 20, 5, 5, WALNUT, 1);
}

/** A low tea table, a teapot and cups; cushions on the floor. */
function teaSet(p: Pix, cushions: boolean) {
  const W = 52;
  if (cushions)
    for (const [u, v, m] of [
      [0, 6, GREEN],
      [W - 14, 6, TERRA],
    ] as const) {
      rounded(p, u, v, 14, 10, m[1], 3);
      p.f(u + 2, v, 9, 2, m[0]);
      p.f(u + 2, v + 7, 10, 2, m[3]);
      p.f(u + 6, v + 4, 2, 2, m[2]);
    }
  round(p, 12, 3, 28, 15, OUT, 3);
  round(p, 13, 4, 26, 12, WALNUT[1], 2);
  p.f(14, 4, 24, 1, WALNUT[0]);
  p.f(13, 15, 26, 2, WALNUT[3]);
  p.f(14, 17, 3, 3, WALNUT[3]);
  p.f(35, 17, 3, 3, WALNUT[3]);
  rounded(p, 21, 5, 9, 7, CREAM[0], 3);
  p.f(22, 6, 3, 2, '#ffffff');
  p.f(30, 7, 3, 1, CREAM[1]);
  p.f(24, 4, 3, 1, CREAM[2]);
  for (const u of [15, 33]) {
    rounded(p, u, 8, 4, 4, CREAM[0], 1);
    p.f(u + 1, 9, 2, 1, '#9a6a3a');
  }
}

/** A glass fish tank on a low cabinet. */
function tank(p: Pix) {
  const W = 30;
  box(p, 1, 20, W - 2, 5, 13, OAK, 1);
  p.f(5, 28, 9, 7, OAK[3]);
  p.f(16, 28, 9, 7, OAK[3]);
  round(p, 2, 3, W - 4, 19, OUT, 0);
  p.f(3, 4, W - 6, 17, '#5db0c4');
  p.f(3, 4, W - 6, 3, '#a6dce6');
  p.f(3, 18, W - 6, 3, '#d8c08a');
  for (const [u, h] of [
    [6, 9],
    [10, 6],
    [21, 8],
  ])
    p.f(u, 18 - h, 2, h, GREEN[2]);
  p.f(3, 4, 1, 17, '#d8f2f6');
}

/** The ladder to the loft. */
function ladder(p: Pix) {
  for (const u of [1, 13]) {
    rounded(p, u, 0, 3, 56, OAK[2], 0);
    p.f(u, 0, 1, 56, OAK[1]);
  }
  for (let j = 4; j < 56; j += 7) {
    p.f(4, j, 9, 2, OAK[1]);
    p.f(4, j + 2, 9, 1, OAK[3]);
  }
  // The loft hatch above.
  p.f(0, 0, 17, 3, '#1f140d');
}

function barrel(p: Pix) {
  rounded(p, 2, 1, 14, 4, OAK[1], 3);
  p.f(4, 2, 10, 2, OAK[3]);
  for (let j = 0; j < 14; j++) {
    const bulge = j > 3 && j < 11 ? 1 : 0;
    p.f(1 - bulge, 5 + j, 16 + 2 * bulge, 1, OAK[2]);
    p.f(1 - bulge, 5 + j, 3, 1, OAK[1]);
    p.f(13 + bulge, 5 + j, 3, 1, OAK[3]);
  }
  for (const v of [7, 15]) p.f(0, v, 18, 1, IRON[2]);
  for (let i = 4; i < 15; i += 4) p.f(i, 6, 1, 12, OAK[3]);
  round(p, 1, 18, 16, 1, OUT, 0);
}

function crate(p: Pix) {
  box(p, 1, 1, 18, 7, 11, PINE, 1);
  for (let j = 10; j < 19; j += 3) p.f(2, j, 16, 1, PINE[3]);
  for (let i = 0; i < 9; i++) p.f(3 + i * 1.6, 17 - i, 2, 1, PINE[3]);
  p.f(3, 2, 14, 1, PINE[0]);
  // Apples peeking out of the top.
  for (let i = 0; i < 4; i++)
    rounded(p, 4 + i * 3, 2 + (i % 2), 3, 3, RED[1], 1);
}

/** Coat rack with a hat and a scarf. */
function coatRack(p: Pix) {
  p.f(6, 4, 2, 36, WALNUT[2]);
  p.f(6, 4, 1, 36, WALNUT[1]);
  p.f(2, 38, 10, 2, WALNUT[3]);
  for (const u of [2, 9]) p.f(u, 6, 3, 1, WALNUT[2]);
  rounded(p, 0, 2, 9, 4, '#5a6a3a', 2);
  p.f(9, 8, 3, 14, RED[1]);
  p.f(10, 8, 1, 14, RED[0]);
}

// ---------------------------------------------------------------------------
// The room shell

const FLOOR_Y = 94; // where the back wall meets the floor
export const ROOM = { x0: 46, x1: 504, y0: 40, y1: 276, floor: FLOOR_Y };

function shell(c: CanvasRenderingContext2D, rug: string | null) {
  const f = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const { x0, x1, y0, y1 } = ROOM;
  const T = 6; // wall thickness seen from above
  // Floor: planks in courses of 7 px, staggered joints, tone per board;
  // the bedroom in paler pine.
  const planks = (xa: number, xb: number, m: Ramp, alt: string) => {
    for (let y = FLOOR_Y, row = 0; y < y1; y += 7, row++) {
      let x = xa - ((row * 23) % 41);
      while (x < xb) {
        const len = 30 + Math.floor(hash(x, row) * 40),
          k = hash(row, x);
        const tone = k < 0.33 ? m[1] : k < 0.75 ? m[2] : alt;
        const a = Math.max(x, xa),
          b = Math.min(x + len, xb);
        f(a, y, b - a, 7, tone);
        f(a, y, b - a, 1, k < 0.5 ? m[0] : m[1]);
        f(a, y + 6, b - a, 1, m[3]);
        for (let i = a + 3; i < b - 3; i += 2)
          if (hash(i, y) > 0.8) f(i, y + 2 + (i % 3), 3, 1, m[3]);
        if (x + len < xb) f(x + len, y, 1, 7, m[4]);
        x += len + 1;
      }
    }
  };
  planks(x0 + T, PARTITION.x0, OAK, '#d48e4a');
  planks(PARTITION.x1, x1 - T, PINE, '#e8b46e');
  // Kitchen tiles in front of the counters.
  const kx = x0 + T,
    kw = 136,
    ky = FLOOR_Y,
    kh = 128;
  for (let j = 0; j < kh; j += 8)
    for (let i = 0; i < kw; i += 8) {
      const light = (i / 8 + j / 8) % 2 === 0;
      f(kx + i, ky + j, 8, 8, light ? '#efe6d0' : '#8c9fb6');
      f(kx + i, ky + j, 8, 1, light ? '#fbf5e6' : '#a4b4c8');
      f(kx + i + 7, ky + j, 1, 8, light ? '#d8cdb4' : '#71839c');
    }
  f(kx - 1, ky, 1, kh + 1, OAK[4]);
  f(kx + kw, ky, 1, kh + 1, OAK[4]);
  f(kx - 1, ky + kh, kw + 2, 1, OAK[4]);
  // Light from the window falls on the floor.
  c.globalAlpha = 0.14;
  for (const wx of [196, 375])
    for (let j = 0; j < 40; j++)
      f(wx + j * 0.6, FLOOR_Y + 2 + j, 32, 1, '#fff2c8');
  c.globalAlpha = 1;
  // Back wall: vertical boards, a crown at the top, a skirting board.
  const top = y0 + T;
  for (let x = x0 + T, i = 0; x < x1 - T; x += 6, i++) {
    const k = hash(i, 3);
    f(x, top, 6, FLOOR_Y - top, k < 0.5 ? PINE[2] : '#d89c56');
    f(x, top, 1, FLOOR_Y - top, PINE[1]);
    f(x + 5, top, 1, FLOOR_Y - top, PINE[3]);
    if (k > 0.7) f(x + 2, top + 10 + k * 20, 1, 4, PINE[3]);
  }
  f(x0 + T, top, x1 - x0 - 2 * T, 4, WALNUT[2]);
  f(x0 + T, top + 4, x1 - x0 - 2 * T, 1, WALNUT[3]);
  f(x0 + T, top + 5, x1 - x0 - 2 * T, 2, 'rgba(0,0,0,0.12)');
  f(x0 + T, top + 22, x1 - x0 - 2 * T, 2, WALNUT[2]);
  f(x0 + T, top + 22, x1 - x0 - 2 * T, 1, WALNUT[1]);
  f(x0 + T, FLOOR_Y - 5, x1 - x0 - 2 * T, 5, WALNUT[2]);
  f(x0 + T, FLOOR_Y - 5, x1 - x0 - 2 * T, 1, WALNUT[1]);
  f(x0 + T, FLOOR_Y - 1, x1 - x0 - 2 * T, 1, WALNUT[4]);
  // Shade where the wall meets the floor and along the side walls.
  c.globalAlpha = 0.18;
  f(x0 + T, FLOOR_Y, x1 - x0 - 2 * T, 3, '#3a1e10');
  f(x0 + T, FLOOR_Y, 4, y1 - FLOOR_Y, '#3a1e10');
  f(x1 - T - 4, FLOOR_Y, 4, y1 - FLOOR_Y, '#3a1e10');
  c.globalAlpha = 1;
  // The walls' tops seen from above, all round, with rounded outer
  // corners; a gap for the door in the front wall.
  const band = (x: number, y: number, w: number, h: number) => {
    f(x, y, w, h, '#c0783c');
    f(x, y, w, 1, '#e4a462');
  };
  const door = [254, 294];
  f(x0 - 1, y0 - 1, x1 - x0 + 2, T + 1, OUT);
  band(x0, y0, x1 - x0, T);
  f(x0 - 1, y0, T + 1, y1 - y0 + T, OUT);
  band(x0, y0, T, y1 - y0 + T);
  f(x1 - T, y0, T + 1, y1 - y0 + T, OUT);
  band(x1 - T, y0, T, y1 - y0 + T);
  f(x0 - 1, y1 - 1, door[0] - x0 + 1, T + 2, OUT);
  band(x0, y1, door[0] - x0 - 1, T);
  f(door[1], y1 - 1, x1 - door[1] + 1, T + 2, OUT);
  band(door[1] + 1, y1, x1 - door[1] - 1, T);
  // Inner edge of the wall tops: a darker lip.
  f(x0 + T, y0 + T - 1, x1 - x0 - 2 * T, 1, '#8a4e24');
  f(x0 + T - 1, y0 + T, 1, y1 - y0 - T, '#8a4e24');
  f(x1 - T, y0 + T, 1, y1 - y0 - T, '#8a4e24');
  // Round the outer corners off.
  for (const [x, y] of [
    [x0 - 1, y0 - 1],
    [x1, y0 - 1],
    [x0 - 1, y1 + T],
    [x1, y1 + T],
  ])
    c.clearRect(x, y, 1, 1);
  // The wall between the main room and the bedroom, seen from above,
  // with a doorway and its threshold; a stub of back wall beside it.
  {
    const { x0: px0, x1: px1, gap0, gap1 } = PARTITION;
    for (const [ya, yb] of [
      [y0, gap0],
      [gap1, y1 + T],
    ]) {
      f(px0 - 1, ya, px1 - px0 + 2, yb - ya, OUT);
      band(px0, ya, px1 - px0, yb - ya);
      f(px0, ya, 1, yb - ya, '#e4a462');
    }
    // The wall's end faces at the doorway: a short front face of boards.
    f(px0 - 1, gap0, px1 - px0 + 2, 10, OUT);
    f(px0, gap0, px1 - px0, 9, PINE[2]);
    f(px0, gap0 + 8, px1 - px0, 1, WALNUT[3]);
    f(px0, gap1 - 1, px1 - px0, 1, OAK[4]);
    f(px0, gap0 + 10, px1 - px0, gap1 - gap0 - 10, PINE[1]);
    f(px0, gap0 + 10, px1 - px0, 1, PINE[0]);
    // Back wall stays dark under the partition top.
    f(px0 - 1, top, px1 - px0 + 2, FLOOR_Y - top, OUT);
    f(px0, top, px1 - px0, FLOOR_Y - top, '#c0783c');
  }
  // Threshold and door mat.
  f(door[0], y1, door[1] - door[0], T, OAK[2]);
  f(door[0], y1, door[1] - door[0], 1, OAK[1]);
  const m = rug ? rug : '#9a6a3a';
  void m;
  f(door[0] + 6, y1 - 20, 28, 12, OUT);
  f(door[0] + 7, y1 - 19, 26, 10, '#b08048');
  for (let i = 0; i < 12; i++) f(door[0] + 8 + i * 2, y1 - 17, 1, 6, '#8a5e30');
}

// ---------------------------------------------------------------------------
// The layout. Spots (src/lib/island.ts) stand in front of their piece.

export type RoomOpts = {
  own: (id: string) => boolean;
  rug: string;
  night?: boolean;
};

/** The wall between the main room and the bedroom, with its doorway. */
export const PARTITION = { x0: 330, x1: 340, gap0: 150, gap1: 196 };

/** A sofa seen from behind: the back is the near face, seats beyond it. */
function sofaBack(p: Pix, m: Ramp) {
  const W = 44;
  for (const u of [9, 22]) {
    rounded(p, u, 3, 13, 7, m[1], 2);
    p.f(u + 1, 3, 11, 1, m[0]);
  }
  for (const u of [1, W - 9]) {
    rounded(p, u, 1, 8, 12, m[1], 3);
    p.f(u + 1, 1, 6, 2, m[0]);
  }
  rounded(p, 2, 9, W - 4, 14, m[2], 2);
  p.f(3, 9, W - 6, 2, m[1]);
  p.f(3, 9, W - 6, 1, m[0]);
  for (let i = 0; i < 4; i++) p.f(8 + i * 9, 15, 2, 2, m[3]);
  p.f(3, 20, W - 6, 3, m[3]);
  p.f(4, 23, 2, 2, WALNUT[3]);
  p.f(W - 6, 23, 2, 2, WALNUT[3]);
  rounded(p, 28, 0, 8, 5, CREAM[1], 2);
}

export function roomPieces(o: RoomOpts): Piece[] {
  const { own } = o;
  const F = FLOOR_Y;
  const out: Piece[] = [];
  const add = (pc: Piece) => out.push(pc);
  // Main room, back wall: the kitchen run, a window, the fireplace, the
  // loft ladder.
  add(
    piece(
      'kitchen',
      52,
      F - 42,
      132,
      50,
      (p) => kitchen(p, own('stove')),
      [52, F, 184, F + 8],
      true,
    ),
  );
  add(
    piece(
      'windowK',
      188,
      50,
      48,
      32,
      (p) => windowPiece(p, false, false, o.night),
      null,
      true,
    ),
  );
  add(
    piece(
      'fireplace',
      240,
      F - 34,
      40,
      64,
      (p) => fireplace(p, own('fire') || own('house')),
      [240, F, 280, F + 28],
      true,
    ),
  );
  add(piece('painting', 284, 58, 20, 16, (p) => painting(p, 2), null, true));
  add(piece('ladder', 306, F - 50, 17, 58, ladder, null, true));
  add(
    piece(
      'plantK',
      186,
      F - 14,
      20,
      24,
      (p) => plant(p, false, 6),
      [190, F, 202, F + 8],
      true,
    ),
  );
  // Dining table and chairs on the kitchen tiles.
  add(piece('table', 84, 172, 42, 31, table, [84, 186, 126, 202]));
  add(
    piece(
      'chairN',
      98,
      156,
      14,
      21,
      (p) => chair(p, 'down'),
      [98, 168, 112, 176],
    ),
  );
  add(
    piece(
      'chairS',
      98,
      196,
      14,
      21,
      (p) => chair(p, 'up'),
      [98, 208, 112, 216],
    ),
  );
  add(
    piece(
      'chairW',
      68,
      176,
      14,
      21,
      (p) => chair(p, 'right'),
      [69, 188, 81, 196],
    ),
  );
  add(
    piece(
      'chairE',
      128,
      176,
      14,
      21,
      (p) => chair(p, 'left'),
      [129, 188, 141, 196],
    ),
  );
  // Sitting by the fire: a rug and a sofa turned toward the hearth.
  if (own('rug'))
    add(
      piece(
        'rug',
        212,
        136,
        96,
        52,
        (p) => rug(p, 96, 52, o.rug, '#e8d2a0'),
        null,
      ),
    );
  add(
    piece(
      'sofa',
      238,
      182,
      44,
      25,
      (p) => sofaBack(p, GREEN),
      [238, 192, 282, 206],
    ),
  );
  // Front of the main room: tea corner, workbench, by the door.
  add(
    piece(
      'tea',
      58,
      226,
      52,
      21,
      (p) => teaSet(p, own('cushion')),
      [70, 231, 100, 246],
    ),
  );
  add(piece('bench', 140, 214, 50, 31, workbench, [140, 228, 190, 245]));
  add(piece('coat', 232, 230, 14, 40, coatRack, [234, 262, 244, 270]));
  add(piece('barrel', 300, 244, 18, 20, barrel, [300, 256, 318, 264]));
  add(piece('crate', 308, 222, 20, 20, crate, [308, 230, 328, 240]));
  add(
    piece(
      'plantL',
      52,
      236,
      20,
      34,
      (p) => plant(p, true, 4),
      [56, 262, 68, 270],
    ),
  );
  // Bedroom, back wall: wardrobe, the window over the bed, nightstand,
  // books, the writing desk.
  add(
    piece(
      'wardrobe',
      344,
      F - 40,
      22,
      50,
      wardrobe,
      [344, F, 366, F + 9],
      true,
    ),
  );
  add(
    piece(
      'window',
      367,
      50,
      48,
      32,
      (p) => windowPiece(p, own('window'), own('curtain'), o.night),
      null,
      true,
    ),
  );
  if (own('bed'))
    add(
      piece(
        'bed',
        368,
        F - 18,
        46,
        60,
        (p) => bed(p, own('quilt')),
        [368, F, 414, F + 40],
        true,
      ),
    );
  add(
    piece(
      'nightstand',
      416,
      F - 13,
      16,
      28,
      nightstand,
      [416, F, 432, F + 14],
      true,
    ),
  );
  add(
    piece(
      'books',
      434,
      F - 38,
      24,
      48,
      (p) => bookcase(p, 3),
      [434, F, 458, F + 9],
      true,
    ),
  );
  add(piece('desk', 460, F - 10, 40, 36, desk, [460, F, 500, F + 18], true));
  add(
    piece('deskChair', 473, F + 20, 14, 21, (p) => chair(p, 'up'), [
      474,
      F + 32,
      486,
      F + 40,
    ]),
  );
  add(piece('clock', 436, 50, 14, 24, clock, null, true));
  if (own('tank'))
    add(piece('tank', 468, 150, 30, 36, tank, [468, 170, 498, 186]));
  add(
    piece(
      'loom',
      430,
      196,
      40,
      48,
      (p) => loom(p, own('curtain')),
      [430, 222, 470, 244],
    ),
  );
  add(
    piece(
      'plantR',
      480,
      236,
      20,
      34,
      (p) => plant(p, true, 9),
      [484, 262, 496, 270],
    ),
  );
  add(
    piece(
      'books2',
      346,
      222,
      24,
      48,
      (p) => bookcase(p, 8),
      [346, 260, 370, 270],
    ),
  );
  return out;
}

/** Ground the player cannot walk on (pieces and the wall foot). */
export function roomSolids(pieces: Piece[]) {
  const { x0, x1, gap0, gap1 } = PARTITION;
  return [
    { x0, y0: 0, x1, y1: gap0 },
    { x0, y0: gap1, x1, y1: 300 },
  ].concat(
    pieces
      .filter((pc) => pc.solid)
      .map((pc) => ({
        x0: pc.solid![0],
        y0: pc.solid![1],
        x1: pc.solid![2],
        y1: pc.solid![3],
      })),
  );
}

/** Paint the whole room: shell, contact shadows, then every piece. */
export function paintRoom(
  c: CanvasRenderingContext2D,
  pieces: Piece[],
  rug: string,
) {
  shell(c, rug);
  c.globalAlpha = 0.22;
  c.fillStyle = '#3a1e10';
  for (const pc of pieces)
    if (pc.solid && pc.shadow) {
      const [a, b, d] = pc.shadow;
      c.fillRect(a + 1, pc.foot - 1, b - a - 2, d);
      c.fillRect(a + 3, pc.foot + d - 1, b - a - 6, 1);
    }
  c.globalAlpha = 1;
  for (const pc of pieces.filter((q) => q.id === 'rug'))
    c.drawImage(pc.img, pc.x, pc.y);
  const rest = pieces
    .filter((q) => q.id !== 'rug')
    .sort((a, b) => a.foot - b.foot);
  for (const pc of rest) c.drawImage(pc.img, pc.x, pc.y);
}

/** The pieces a walker could stand behind (drawn again over them). */
export function roomOccluders(pieces: Piece[]) {
  return pieces.filter((pc) => !pc.wall && pc.solid && pc.id !== 'rug');
}

/** Where the room's spots stand: in front of their piece. */
export const ROOM_SPOTS: Record<string, { x: number; y: number }> = {
  tea: { x: 86, y: 254 },
  desk: { x: 494, y: 140 },
  loom: { x: 450, y: 252 },
  hearth: { x: 260, y: 130 },
  cat: { x: 314, y: 104 },
  bed: { x: 391, y: 142 },
  bench: { x: 165, y: 254 },
  stove: { x: 117, y: 112 },
};
/** Where the fish swim and the holiday tree stands. */
export const ROOM_FISH = { x: 483, y: 162 };
export const ROOM_HOLIDAY = { x: 214, y: 250 };
/** Where a walker may go at all (inside the walls). */
export const ROOM_WALK = { x0: 56, x1: 496, y0: 98, y1: 266 };
