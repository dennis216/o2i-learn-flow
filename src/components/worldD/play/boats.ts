// Round 9: the boats of the island and the piers they lie at. A boat is two
// pictures, what is behind the people on deck and what is in front of them
// (the near rail and the hull side), bow to the right; x 0 is amidships and
// y 0 the middle of the deck. The water draws its own reflection and foam.
import { BLUE, CREAM, Px, RED, STEEL, STRAW, WOOD, ramp, type Ramp } from './pixel.ts';
import { sprOf } from './wild.ts';

const WHITE = ramp(0x545a72, 0x9aa4b4, 0xcdd6dc, 0xeff2ec, 0xffffff), TEAL = ramp(0x123a48, 0x1c5a68, 0x2c7f88, 0x4aa8a6, 0x8cd8c8), DECK = ramp(0x5a3a20, 0x94683a, 0xb98850, 0xcfa066, 0xe8c48c), DARK = ramp(0x1c1c2c, 0x2c2e44, 0x40445e, 0x5a607c, 0x8a90a8), GLASS = ramp(0x1c3450, 0x2f6488, 0x58a0bc, 0x9cdae0, 0xe8fbf8);
type Hull = { L: number; D: number; H: number; side: Ramp; trim: Ramp; bottom: Ramp; stern: number };
export type BoatKind = 'ferry' | 'ferryRed' | 'ferryBlue' | 'ferryGold' | 'launch' | 'fishing' | 'rowboat' | 'trawler' | 'sail' | 'skiff';
/** Which boat works which line (data.ferries order): each line has its own colours, the strait to the Mist Isle an open launch. */
export const CRAFT: BoatKind[] = ['ferryRed', 'ferryGold', 'ferryBlue', 'ferryGold', 'launch', 'ferry', 'rowboat'];
const GRN = ramp(0x163a2c, 0x24583e, 0x387a52, 0x5aa070, 0x98d0a0), WINE = ramp(0x40141c, 0x6c2430, 0x983a42, 0xc05c58, 0xe89a88);
export const BOAT: Record<BoatKind, Hull & { stand: [number, number]; pet: [number, number] }> = {
  ferry: { L: 62, D: 14, H: 15, side: WHITE, trim: TEAL, bottom: RED, stern: 10, stand: [18, 3], pet: [34, 5] },
  ferryRed: { L: 62, D: 14, H: 15, side: CREAM, trim: WINE, bottom: GRN, stern: 10, stand: [18, 3], pet: [34, 5] },
  ferryBlue: { L: 62, D: 14, H: 15, side: WHITE, trim: BLUE, bottom: RED, stern: 10, stand: [18, 3], pet: [34, 5] },
  ferryGold: { L: 62, D: 14, H: 15, side: GRN, trim: STRAW, bottom: WINE, stern: 10, stand: [18, 3], pet: [34, 5] },
  launch: { L: 32, D: 9, H: 9, side: WHITE, trim: WINE, bottom: GRN, stern: 7, stand: [6, 2], pet: [17, 3] },
  fishing: { L: 38, D: 10, H: 11, side: BLUE, trim: CREAM, bottom: RED, stern: 7, stand: [-14, 2], pet: [-24, 3] },
  trawler: { L: 40, D: 10, H: 12, side: GRN, trim: CREAM, bottom: WINE, stern: 7, stand: [-14, 2], pet: [-24, 3] },
  sail: { L: 27, D: 8, H: 8, side: WHITE, trim: BLUE, bottom: BLUE, stern: 7, stand: [-14, 1], pet: [-8, 2] },
  skiff: { L: 22, D: 7, H: 7, side: TEAL, trim: CREAM, bottom: WHITE, stern: 4, stand: [-8, 1], pet: [9, 2] },
  rowboat: { L: 21, D: 7, H: 7, side: WOOD, trim: STRAW, bottom: WOOD, stern: 5, stand: [-2, 1], pet: [9, 2] },
};
const half = (h: Hull, x: number) => { const a = x < -h.L + h.stern ? Math.sqrt(Math.max(0, 1 - ((-h.L + h.stern - x) / h.stern) ** 2)) * 0.45 + 0.55 : x > h.L * 0.2 ? Math.sqrt(Math.max(0, 1 - ((x - h.L * 0.2) / (h.L * 0.8)) ** 2.2)) : 1; return a * h.D; };
const sheer = (h: Hull, x: number) => (x > 0 ? (x / h.L) ** 2 * h.H * 0.55 : (x / h.L) ** 2 * h.H * 0.2);
const water = (h: Hull, x: number) => half(h, x * 1.09) * 0.62 + h.H; // the water line under the near side

function make(k: BoatKind) {
  const h = BOAT[k], big = h.L > 50, W = h.L * 2 + 16, top = big ? 78 : k === 'launch' ? 44 : k === 'fishing' || k === 'trawler' ? 62 : k === 'sail' ? 82 : k === 'skiff' ? 34 : 24;
  const back = new Px(W, top + h.D + h.H + 12, W / 2, top), front = new Px(back.w, back.h, back.ox, back.oy);
  const plank = h.L < 30 ? 3 : 4;
  for (let x = -h.L; x <= h.L; x++) {
    const d = half(h, x), s = sheer(h, x), y0 = Math.round(-d - s), y1 = Math.round(d - s);
    if (d < 0.8) continue;
    // far bulwark, seen from inside; the deck's planks
    for (let y = y0; y <= y1; y++) { const v = y - y0; back.set(x, y, v < 1 ? h.trim[4] : v < 4 ? h.side[1] : v === 4 ? DECK[0] : (y + 40) % plank === 0 ? DECK[1] : ((x * 7 + Math.floor((y + 40) / plank) * 23) % 31) === 0 ? DECK[0] : v < 7 ? DECK[2] : DECK[3]); }
    back.set(x, y0 - 1, h.trim[2]).set(x, y0 - 2, h.trim[0]);
    // near side: rail cap, hull, stripe, the red below, the wet edge
    const wl = Math.round(water(h, x));
    for (let y = y1 - 3; y <= wl; y++) { const v = y - y1 + 3, u = (y - y1) / Math.max(1, wl - y1), lit = x > h.L * 0.45 ? 1 : 0; front.set(x, y, v === 0 ? h.trim[0] : v === 1 ? h.trim[4] : v === 2 ? h.trim[2] : v === 3 ? h.side[0] : y > wl - 3 ? h.bottom[y === wl ? 0 : 1 + lit] : u > 0.18 && u < 0.36 && k !== 'rowboat' ? h.trim[2 - (lit ? 0 : 1) + 1] : (y - y1) % 4 === 0 && k === 'rowboat' ? h.side[0] : h.side[Math.min(4, u < 0.18 ? 3 + lit : 2 + lit)]); }
  }
  // stem and stern posts
  const sx = h.L - 1, sy = -sheer(h, sx); front.bar(sx - 1, sy - 3, sx - h.L * 0.13, water(h, sx), 2, h.trim); front.bar(-h.L + 1, -4, -h.L + 2, h.H + 3, 1.6, h.trim);
  if (k === 'launch') {
    // an awning aft over the engine box, a bench down the middle, a lamp at the bow
    back.box(-20, -9, 12, 8, DECK); for (const x of [-26, -4]) back.bar(x, -4, x, -27, 1.4, WOOD); for (let x = -30; x <= 0; x++) for (let y = -34; y <= -26; y++) back.set(x, y, y === -34 || x === -30 || x === 0 ? WINE[0] : y === -26 ? WINE[1] : Math.floor((x + 30) / 5) % 2 ? CREAM[y < -31 ? 4 : 3] : WINE[y < -31 ? 3 : 2]);
    back.box(12, -6, 9, 4, DECK); back.bar(27, -6, 27, -20, 1.4, WOOD); back.box(24, -25, 6, 6, STRAW); back.rect(26, -23, 2, 2, 0xfff6c8); ring(front, -12, half(h, -12) + 4);
  } else if (big) {
    // the saloon aft: long windows, a door forward, a flat roof with the funnel
    const x0 = -48, x1 = -4, base = 2, T = -26; // wall top
    for (let x = x0; x <= x1; x++) for (let y = T; y <= base; y++) { const w = (x - x0 - 5) % 12, win = y > T + 6 && y < T + 17 && w >= 0 && w < 8 && x < x1 - 4; back.set(x, y, x === x0 || x === x1 || y === base ? WHITE[0] : win ? (w === 0 || y === T + 7 || w === 7 || y === T + 16 ? h.trim[0] : w + (y - T) < 13 ? GLASS[4] : w + (y - T) < 17 ? GLASS[3] : GLASS[2]) : y > base - 6 ? h.trim[y === base - 5 ? 4 : 2] : WHITE[x < x0 + 3 ? 4 : 3 - (y % 7 === 0 ? 1 : 0)]); }
    for (let x = x0 - 4; x <= x1 + 7; x++) for (let y = T - 13; y <= T + 2; y++) back.set(x, y, y === T - 13 || y === T + 2 || x === x0 - 4 || x === x1 + 7 ? h.trim[0] : y > T - 1 ? h.trim[1] : y === T - 12 ? h.trim[4] : (x + 60) % 9 === 0 ? h.trim[1] : h.trim[y < T - 8 ? 3 : 2]);
    // wheelhouse on top, funnel behind it
    back.box(-44, T - 34, 13, 28, k === 'ferryRed' ? BLUE : RED); back.rect(-43, T - 28, 11, 5, 0xf4ecd4); back.box(-45, T - 37, 15, 5, DARK);
    back.box(-24, T - 27, 24, 21, WHITE); for (let i = 0; i < 3; i++) back.box(-22 + i * 7, T - 22, 6, 9, GLASS); back.box(-27, T - 32, 30, 7, h.trim);
    back.bar(-11, T - 33, -11, T - 47, 1.4, WOOD); back.poly([[-10, T - 47], [1, T - 44], [-10, T - 40]], RED, 2);
    // benches, a ring, coiled rope, the bow lamp
    for (const x of [6, 26]) { back.box(x, -11, 13, 4, WOOD); back.rect(x + 1, -7, 11, 3, WOOD[1]); }
    ring(back, -10, -4); back.bar(49, -13, 49, -28, 1.6, WOOD); back.box(46, -34, 7, 7, STRAW); back.rect(48, -32, 3, 3, 0xfff6c8);
    back.ball(43, -4, 5, 3, STRAW); back.ball(43, -5, 2.4, 1.3, DECK);
    // the near rail: posts and a rope, open at the gangway; fenders
    for (let x = -52; x <= 50; x += 8) { const y = half(h, x) - sheer(h, x); if (x >= 12 && x <= 26) continue; front.bar(x, y - 3, x, y - 10, 1, WHITE); }
    for (let x = -52; x <= 50; x++) { if (x > 9 && x < 29) continue; const y = half(h, x) - sheer(h, x); front.set(x, y - 10, WHITE[4]).set(x, y - 9, WHITE[1]); }
    for (const x of [-38, -10, 38]) { const y = half(h, x) - sheer(h, x); front.ball(x, y + 5, 3.4, 4.2, DARK); }
  } else if (k === 'sail') {
    // a day boat: mainsail stowed along the boom, a jib rolled on its stay
    back.box(-3, -12, 15, 8, WHITE); back.rect(0, -10, 4, 3, BLUE[2]).rect(6, -10, 4, 3, BLUE[2]);
    back.bar(-1, -4, -1, -74, 2, WOOD); back.line(-1, -73, 25, -8, 0x5a5468).line(-1, -73, -25, -6, 0x5a5468);
    back.bar(-1, -19, -22, -17, 1.6, WOOD); for (let x = -21; x < -1; x++) for (let y = 0; y < 4 + Math.sin(x) * 0.7; y++) back.set(x, -21 - y, y > 2 ? CREAM[4] : (x + 30) % 6 === 0 ? BLUE[2] : CREAM[3 - (y < 1 ? 1 : 0)]);
    for (let t = 0; t < 1; t += 0.02) back.set(2 + t * 21, -64 + t * 52, CREAM[4]).set(3 + t * 21, -64 + t * 52, CREAM[2]); back.poly([[0, -74], [10, -71], [0, -68]], RED, 2);
  } else if (k === 'skiff') {
    back.box(-22, -11, 6, 11, DARK); for (const x of [-7, 5]) back.box(x - 2, -Math.round(half(h, x)) + 2, 5, Math.round(half(h, x) * 2) - 3, DECK); back.box(9, -7, 7, 6, STRAW); back.bar(-4, 2, 15, -5, 1.2, WOOD); ring(front, -4, half(h, -4) + 3);
  } else if (k === 'trawler') {
    // the wheelhouse forward, a gallows aft with the trawl
    const T = -25; back.box(4, T, 19, 26, CREAM); for (const x of [6, 14]) back.box(x, T + 5, 7, 8, GLASS); back.box(1, T - 7, 25, 9, GRN); back.bar(13, T - 6, 13, T - 26, 1.6, WOOD); back.poly([[14, T - 26], [23, T - 23], [14, T - 20]], STRAW, 2);
    back.bar(-30, -4, -30, -38, 2, WOOD).bar(-18, -4, -18, -38, 2, WOOD).bar(-32, -38, -16, -38, 2, WOOD); for (let i = 0; i < 12; i++) for (let j = 0; j < 26 - Math.abs(i - 6) * 1.5; j++) if ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0) back.set(-30 + i, -36 + j, 0xb09a60);
    back.line(-24, -38, 13, T - 24, 0x4a4456); back.box(-11, -7, 9, 7, WOOD); back.ball(-6, -8, 3, 1.4, STEEL); for (const x of [-26, 2, 26]) { const y = half(h, x) - sheer(h, x); front.ball(x, y + 5, 3, 3.6, DARK); }
  } else if (k === 'fishing') {
    const T = -22;
    for (let x = -4; x <= 15; x++) for (let y = T; y <= 1; y++) { const win = y > T + 5 && y < T + 14 && ((x > -2 && x < 5) || (x > 6 && x < 13)); back.set(x, y, x === -4 || x === 15 || y === 1 ? WHITE[0] : win ? GLASS[(x + y + 40) % 11 < 4 ? 4 : 2] : WHITE[y > -4 ? 1 : 3]); }
    back.box(-7, T - 9, 26, 11, RED); back.rect(-5, T - 7, 22, 2, RED[3]);
    back.bar(-16, -4, -16, -50, 1.8, WOOD); back.bar(-16, -44, -33, -30, 1.4, WOOD); back.line(-16, -49, -36, -4, 0x4a4456).line(-16, -49, 30, -10, 0x4a4456);
    // a net hung to dry, crates of fish, a lobster pot
    for (let i = 0; i < 17; i++) for (let j = 0; j < 20 - Math.abs(i - 9); j++) if ((i + j) % 3 === 0 || (i - j + 30) % 3 === 0) back.set(-33 + i, -29 + j + i * -0.8 + 12, 0xc8b078);
    back.box(-31, -5, 10, 7, WOOD); for (let i = 0; i < 4; i++) back.ball(-28.5 + i * 1.8, -5, 1.7, 1.2, STEEL, false); back.box(21, -9, 8, 7, STRAW);
    ring(front, 6, half(h, 6) + 5);
  } else {
    for (const x of [-11, 0, 10]) back.box(x - 2, -Math.round(half(h, x)) + 2, 5, Math.round(half(h, x) * 2) - 3, DECK);
    back.bar(-13, 2, 14, -5, 1.4, WOOD); back.leaf(14, -5, -0.25, 9, 4, WOOD);
  }
  return { back: sprOf(back), front: sprOf(front) };
}
function ring(p: Px, cx: number, cy: number) { for (let a = 0; a < 6.283; a += 0.06) for (let r = 2.6; r < 5; r += 0.5) p.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.floor(a / 0.785) % 2 ? 0xd83a2c : 0xf4ecd4); for (let a = 0; a < 6.283; a += 0.06) p.set(cx + Math.cos(a) * 5.4, cy + Math.sin(a) * 5.4, 0x5c1018); }
const made = new Map<BoatKind, ReturnType<typeof make>>();
export const boatArt = (k: BoatKind) => { let a = made.get(k); if (!a) made.set(k, (a = make(k))); return a; };

/** Water under and round a boat: its shade, its broken reflection, foam along
 * the hull; under way, a bow wave and a widening wake. */
export function drawAfloat(g: CanvasRenderingContext2D, k: BoatKind, x: number, y: number, dir: number, t: number, speed: number, people?: () => void) {
  const h = BOAT[k], a = boatArt(k), X = Math.round(x), Y = Math.round(y), bob = Math.round(Math.sin(t * 1.6 + x * 0.01) * 0.9), wl = h.H + 2;
  // coming about, the hull narrows to its bow-on width and opens out again
  const face = Math.sign(dir || 1) * Math.max(0.34, Math.abs(dir));
  g.save();
  g.translate(X, Y); g.scale(face, 1);
  // the reflection: rows of the hull and what stands on it, upside down
  g.globalAlpha = 0.3;
  for (let j = 0; j < 22; j += 2) { const sway = Math.round(Math.sin(t * 2.2 + j * 0.7) * (1 + j / 10)); const sy = a.front.oy + wl + 5 - j; g.drawImage(j < 12 ? a.front.img : a.back.img, 0, j < 12 ? sy : sy - 14, a.front.img.width, 1, -a.front.ox + sway, wl + 5 + j, a.front.img.width, 2); }
  g.globalAlpha = 0.24; g.fillStyle = '#0c2440'; g.beginPath(); g.ellipse(0, wl + 3, h.L * 0.96, h.D * 0.62, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  g.drawImage(a.back.img, -a.back.ox, -a.back.oy + bob);
  g.restore();
  if (people) { g.save(); g.translate(0, bob); people(); g.restore(); }
  g.save(); g.translate(X, Y); g.scale(face, 1);
  g.drawImage(a.front.img, -a.front.ox, -a.front.oy + bob);
  for (let i = -h.L + 4; i < h.L - 5; i += 3) { const q = Math.sin(t * 2.4 + i * 0.6); if (q < -0.35) continue; g.fillStyle = q > 0.4 ? '#eefaff' : '#a6dcea'; g.fillRect(i, Math.round(water(h, i)) + 1, q > 0.4 ? 3 : 2, 1); }
  if (speed > 0.05) {
    const n = Math.round(26 * speed);
    for (let i = 0; i < n; i++) { const u = (i / n + t * 0.9) % 1, wob = Math.sin(i * 12.9) * 2; g.globalAlpha = (1 - u) * 0.85; g.fillStyle = i % 3 ? '#eefaff' : '#a6dcea'; for (const s of [-1, 1]) g.fillRect(Math.round(-h.L - u * 74 * speed), Math.round(h.H * 0.8 + s * (5 + u * 15) + wob), i % 3 ? 3 : 5, 1); if (i % 2) g.fillRect(Math.round(-h.L + 4 - u * 60), Math.round(h.H * 0.8 + wob * 2), 4, 1); }
    for (let i = 0; i < 9; i++) { const u = (i / 9 + t * 1.8) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#ffffff'; g.fillRect(Math.round(h.L * 0.86 - u * 16), Math.round(h.H + 1 + u * 5 - Math.sin(u * 3.1) * 7 * speed), 2, 2); }
    g.globalAlpha = 1;
  }
  g.restore();
}

/** Under and beside a pier's planks: piles, a cross beam and their foam. */
export function pile(g: CanvasRenderingContext2D, x: number, y: number, t: number, tall = false) {
  const X = Math.round(x), Y = Math.round(y), up = tall ? 13 : 3;
  const c = ['#3a2012', '#64381c', '#8c5528', '#b47a3c', '#dcae68'];
  g.fillStyle = c[0]; g.fillRect(X - 3, Y - up - 1, 6, up + 13); g.fillStyle = c[2]; g.fillRect(X - 2, Y - up, 4, up + 11); g.fillStyle = c[3]; g.fillRect(X - 2, Y - up, 2, up + 11); g.fillStyle = c[4]; g.fillRect(X - 2, Y - up, 4, 2);
  g.fillStyle = '#2c5a4a'; g.fillRect(X - 2, Y + 7, 4, 4);
  if (tall) { g.fillStyle = '#e8d8a8'; g.fillRect(X - 3, Y - 7, 6, 2); g.fillStyle = '#a88c54'; g.fillRect(X - 3, Y - 5, 6, 1); }
  g.fillStyle = Math.sin(t * 2.4 + x) > 0 ? '#eefaff' : '#a6dcea'; g.fillRect(X - 4, Y + 11, 8, 1);
}

/** Lobster floats and channel buoys. */
export function drawBuoy(g: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const X = Math.round(x), Y = Math.round(y + Math.sin(t * 1.9 + x) * 1.2), l = Math.round(Math.sin(t * 1.3 + x));
  g.fillStyle = 'rgba(12,36,64,.3)'; g.fillRect(X - 7, Y + 3, 14, 3);
  for (const [a, b, w, h, c] of [[-6, -4, 12, 8, '#5c1018'], [-5, -3, 10, 6, '#d83a2c'], [-5, -3, 4, 3, '#f8906c'], [-3 + l, -14, 6, 10, '#5c1018'], [-2 + l, -13, 4, 9, '#f4ecd4'], [-2 + l, -10, 4, 3, '#d83a2c'], [-1 + l * 2, -18, 3, 4, '#ecca5e']] as const) { g.fillStyle = c; g.fillRect(X + a, Y + b, w, h); }
  g.fillStyle = '#d8f4fa'; g.fillRect(X - 7, Y + 4, 14, 1);
}
