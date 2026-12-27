// Item pictures, 16 x 16, drawn by rule with the same pixel kit and light
// as the crops. Original drawings; nothing is copied from another game.
import { BLUE, BLUEGREEN, CREAM, EARTH, GREEN, ORANGE, PINK, PURPLE, Px, RED, STEEL, STONE, STRAW, WOOD, YELLOW, OLIVE, ramp, toCanvas, type Img, type Ramp } from './pixel.ts';
const UP = -Math.PI / 2;
const COPPER = ramp(0x5c2814, 0x9a4a22, 0xcc7038, 0xec9c5c, 0xffd0a0), GOLD = ramp(0x6e4a0e, 0xb07c18, 0xe0ac28, 0xfad458, 0xfff4b0), IRON = ramp(0x3a3a48, 0x66687a, 0x949ab0, 0xc4ccdc, 0xf4f8ff), PAPER = ramp(0x6a4c28, 0xb08c58, 0xd8b880, 0xf0d8a4, 0xfff4d4), SKIN = ramp(0x7a4a2c, 0xb87c4c, 0xe0a870, 0xf4cc98, 0xffe8c4);
type D = (p: Px) => void;
const berry = (r: Ramp, at: [number, number, number][]): D => (p) => at.forEach(([x, y, k]) => p.ball(x, y, k, k, r));
const fruitBody = (r: Ramp, rx: number, ry: number, leafy = true): D => (p) => { p.ball(8, 9.5, rx, ry, r); p.line(8, 9.5 - ry, 9, 7 - ry, WOOD[1]); if (leafy) p.leaf(9, 8 - ry, -0.35, 4.5, 2.6, GREEN); };
const small: Record<string, D> = {
  handbook: (p) => { p.rect(3, 1, 11, 14, 0x3a1c12).rect(4, 2, 9, 12, 0x2f7a6a).rect(4, 2, 9, 1, 0x5cb09a).rect(3, 2, 2, 12, 0x1e4c44).rect(5, 13, 8, 1, 0xfff4d4).rect(6, 4, 6, 7, 0xf6e6bc); p.rect(8, 5, 3, 1, 0xb8402c).rect(10, 6, 1, 1, 0xb8402c).rect(9, 7, 1, 1, 0xb8402c).rect(9, 9, 1, 1, 0xb8402c).rect(7, 5, 1, 1, 0xb8402c); p.rect(11, 1, 2, 4, 0xe8b430).rect(11, 5, 1, 1, 0xe8b430); },
  carrot: (p) => { p.poly([[4, 7], [8, 4], [11, 7], [4, 15], [2, 15]], ORANGE, 2); p.line(5, 9, 7, 10, ORANGE[1]).line(4, 12, 5, 12, ORANGE[1]); p.leaf(9, 6, UP + 0.2, 5, 2.4, GREEN).leaf(10, 6, UP + 1, 5, 2.4, GREEN); },
  potato: (p) => { p.ball(8, 9, 6.4, 4.8, EARTH); for (const [x, y] of [[5, 8], [9, 7], [10, 11], [6, 11]]) p.set(x, y, EARTH[1]); },
  tomato: (p) => { p.ball(8, 9.5, 5.8, 5.2, RED); for (const a of [-1.2, -0.4, 0.4, 1.2]) p.leaf(8, 5, UP + a * 1.3, 3.4, 1.6, GREEN); },
  corn: (p) => { p.ball(8, 7.5, 3.6, 6.4, YELLOW); for (let y = 3; y < 13; y += 2) for (let x = 6; x < 11; x += 2) p.set(x + (y % 4 === 1 ? 1 : 0), y, YELLOW[1]); p.leaf(6, 15, UP - 0.35, 9, 3.4, GREEN).leaf(10, 15, UP + 0.35, 9, 3.4, GREEN); },
  strawberry: (p) => { p.poly([[3, 6], [6, 4], [10, 4], [13, 6], [12, 10], [8, 15], [4, 10]], RED, 2); for (const [x, y] of [[6, 7], [10, 7], [8, 9], [6, 10], [10, 10], [8, 12]]) p.set(x, y, YELLOW[4]); for (const a of [-1.2, -0.4, 0.4, 1.2]) p.leaf(8, 5, UP + a * 1.2, 3.8, 1.8, GREEN); },
  pumpkin: (p) => { const o = ORANGE; p.ball(4.5, 9.5, 3.6, 4.6, o).ball(11.5, 9.5, 3.6, 4.6, [o[0], o[1], o[1], o[2], o[3]] as unknown as Ramp).ball(8, 9.5, 3.8, 5.4, o); p.bar(8, 4, 9, 1.5, 1.4, GREEN); },
  cabbage: (p) => { p.leaf(8, 14, UP - 1, 10, 7, BLUEGREEN).leaf(8, 14, UP + 1, 10, 7, BLUEGREEN); p.ball(8, 8.5, 5.2, 5, ramp(0x2c5a40, 0x6aa868, 0x98cc80, 0xc8ec9c, 0xf0ffc8)); p.line(8, 5, 7, 11, 0x6aa868).line(8, 8, 11, 6, 0x6aa868); },
  wheat: (p) => { for (const [x, l] of [[4, 0], [8, -1], [12, 0]] as const) { p.line(8, 14, x, 6 + l, STRAW[2]); for (let k = 0; k < 5; k++) p.set(x, 6 + l - k, STRAW[k % 2 ? 3 : 4]).set(x + (k % 2 ? 1 : -1), 6 + l - k, STRAW[2]); } p.line(6, 11, 10, 11, RED[2]); p.outline(STRAW[0]); },
  sunflower: (p) => { for (let i = 0; i < 12; i++) p.leaf(8 + Math.cos(i * 0.5236) * 3, 8 + Math.sin(i * 0.5236) * 3, i * 0.5236, 4.4, 2.6, YELLOW); p.ball(8, 8, 3.8, 3.8, ramp(0x2e1a10, 0x4a2a18, 0x6e4224, 0x8e5c30, 0xb07e44)); },
  blueberry: berry(BLUE, [[5, 7, 3], [11, 7, 3], [8, 11, 3.4]]),
  grape: (p) => { for (const [x, y] of [[4, 6], [8, 6], [12, 6], [6, 9], [10, 9], [8, 12]]) p.ball(x, y, 2.4, 2.4, PURPLE); p.line(8, 4, 9, 1, WOOD[1]); p.leaf(9, 3, 0, 5, 3.4, GREEN); },
  tulip: (p) => { p.bar(8, 15, 8, 8, 1, GREEN); p.leaf(8, 15, UP - 0.6, 7, 2.6, GREEN); p.ball(8, 5.5, 3.8, 3.4, RED); p.leaf(6, 6, UP - 0.2, 5, 2.6, RED).leaf(10, 6, UP + 0.2, 5, 2.6, RED).leaf(8, 7, UP, 6, 3, RED); },
  apple: fruitBody(RED, 5.6, 5.2), orange: fruitBody(ORANGE, 5.4, 5.4), peach: (p) => { fruitBody(PINK, 5.6, 5.2)(p); p.line(8, 5, 7, 12, PINK[1]); },
  pear: (p) => { p.ball(8, 10.5, 5, 4.6, OLIVE).ball(8, 6.5, 3, 4, OLIVE).ball(7.6, 9.5, 3.6, 3.6, [OLIVE[2], OLIVE[2], OLIVE[2], OLIVE[3], OLIVE[4]] as unknown as Ramp); p.line(8, 3, 9, 1, WOOD[1]); p.leaf(9, 3, 0, 4, 2.4, GREEN); },
  cherry: (p) => { p.line(5, 9, 9, 2, GREEN[1]).line(11, 10, 9, 2, GREEN[1]); p.ball(5, 11, 3.2, 3.2, RED).ball(11.4, 11.6, 3.2, 3.2, RED); p.leaf(9, 3, -0.1, 5, 2.8, GREEN); },
};
const scaled = (d: D, k: number, x: number, y: number): D => (p) => {
  const q = new Px(16, 16);
  d(q);
  const n = Math.round(16 * k);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = q.buf[Math.floor((j + 0.5) / k) * 16 + Math.floor((i + 0.5) / k)]; if (c >= 0) p.set(x + i, y + j, c); }
};
const ore = (r: Ramp): D => (p) => { p.ball(8, 9.5, 6.4, 5.2, STONE); for (const [x, y, s] of [[5, 7, 1.7], [10, 8, 2], [7, 11.6, 1.6]]) p.ball(x, y, s, s, r); };
const bar = (r: Ramp): D => (p) => { p.poly([[2, 13], [4, 7], [12, 5], [15, 11], [13, 13]], r, 2); p.poly([[4, 8], [6, 5], [13, 4], [12, 7]], r, 3); };
const gem = (r: Ramp): D => (p) => { p.poly([[8, 1], [13, 6], [11, 14], [5, 14], [3, 6]], r, 2); p.line(8, 2, 6, 6, r[4]).line(6, 6, 7, 13, r[3]).line(11, 6, 10, 13, r[1]).line(4, 6, 12, 6, r[3]); };
const crystal = (r: Ramp): D => (p) => { p.poly([[3, 15], [3, 8], [5, 5], [7, 8], [7, 15]], r, 2).poly([[6, 15], [6, 4], [9, 1], [11, 4], [11, 15]], r, 2).poly([[10, 15], [10, 9], [12, 7], [14, 9], [14, 15]], r, 1); };
const fish = (r: Ramp, k = 1): D => (p) => { p.poly([[1, 4], [5, 8], [1, 12]], r, 1); p.ball(9, 8, 5.6, 3.4 * k, r); p.set(12, 7, 0x1a1420).set(11, 6, 0xffffff); p.leaf(8, 5, UP - 0.8, 3, 2, r); p.line(9, 6, 9, 10, r[1]); };
const DRAW: Record<string, D> = {
  ...small,
  hoe: (p) => { p.bar(3, 14, 11, 4, 1.6, WOOD); p.poly([[8, 1], [15, 4], [14, 7], [8, 4]], STEEL, 2); p.line(9, 2, 14, 4, STEEL[4]); },
  pick: (p) => { p.bar(3, 14, 10, 5, 1.6, WOOD); p.poly([[4, 2], [9, 1], [14, 6], [14, 11], [12, 7], [8, 4]], STEEL, 2); },
  axe: (p) => { p.bar(3, 14, 11, 3, 1.6, WOOD); p.poly([[7, 3], [11, 0], [15, 5], [14, 9], [10, 7]], STEEL, 2); p.line(14, 5, 14, 8, STEEL[4]); },
  scythe: (p) => { p.bar(4, 15, 10, 4, 1.5, WOOD); p.poly([[10, 5], [9, 2], [5, 1], [1, 4], [0, 8], [4, 5], [8, 4]], STEEL, 2); p.bar(7, 11, 10, 11, 1, WOOD); },
  can: (p) => { p.poly([[4, 6], [12, 6], [12, 14], [4, 14]], BLUE, 2); p.line(5, 7, 11, 7, BLUE[4]); p.bar(3, 11, 1, 5, 1.2, BLUE); p.set(0, 4, BLUE[4]).set(1, 4, BLUE[3]).set(2, 4, BLUE[3]); p.bar(12, 7, 14, 9, 0.8, BLUE).bar(14, 9, 12, 12, 0.8, BLUE); p.bar(5, 5, 11, 5, 0.8, STEEL); p.line(5, 4, 8, 2, STEEL[1]).line(8, 2, 11, 4, STEEL[1]); },
  basket: (p) => { for (let a = 0; a <= Math.PI; a += 0.08) p.set(8 - Math.cos(a) * 6, 8 - Math.sin(a) * 6.5, WOOD[1]).set(8 - Math.cos(a) * 5, 8 - Math.sin(a) * 5.5, WOOD[3]); p.poly([[1, 8], [15, 8], [13, 15], [3, 15]], WOOD, 2); for (let y = 9; y < 14; y += 2) for (let x = 3; x < 13; x += 3) p.set(x + (y % 4 === 1 ? 1 : 0), y, WOOD[4]).set(x + 1 + (y % 4 === 1 ? 1 : 0), y, WOOD[1]); p.line(2, 8, 14, 8, WOOD[4]); },
  rod: (p) => { p.bar(2, 14, 13, 2, 1, WOOD); p.line(13, 2, 13, 11, CREAM[2]); p.set(13, 12, RED[2]).set(13, 13, CREAM[4]); p.ball(5, 12, 1.8, 1.8, STEEL); },
  egg: (p) => { p.ball(8, 9, 4.6, 5.6, ramp(0x7a5a40, 0xc8a080, 0xe8ccae, 0xfae8d4, 0xffffff)); }, duckegg: (p) => { p.ball(8, 8.6, 5, 6.2, ramp(0x4a6a6a, 0x8ab0ac, 0xb0d4cc, 0xd4eee4, 0xffffff)); },
  milk: (p) => { p.poly([[4, 6], [6, 3], [10, 3], [12, 6], [12, 15], [4, 15]], CREAM, 3); p.box(5, 1, 6, 3, BLUE); p.rect(5, 9, 6, 3, BLUE[3]).line(5, 9, 10, 9, BLUE[4]); },
  wool: (p) => { for (const [x, y, r] of [[5, 9, 3.8], [11, 9, 3.8], [8, 6, 4], [8, 11, 4]]) p.ball(x, y, r, r, CREAM); p.ball(8, 9, 3, 3, [CREAM[2], CREAM[2], CREAM[3], CREAM[3], CREAM[4]] as unknown as Ramp); },
  hay: (p) => { p.box(1, 5, 14, 10, STRAW); for (let i = 0; i < 26; i++) p.set(2 + (i * 7) % 12, 6 + (i * 5) % 8, STRAW[i % 2 ? 1 : 4]); p.line(5, 5, 5, 14, WOOD[1]).line(10, 5, 10, 14, WOOD[1]); },
  wood: (p) => { p.bar(2, 6, 12, 4, 3.2, WOOD).bar(3, 12, 13, 10, 3.2, WOOD); p.ball(12.5, 4, 2, 2.2, PAPER).ball(13.4, 10, 2, 2.2, PAPER); }, stone: (p) => { p.ball(6, 10, 5, 4.4, STONE).ball(11, 11, 3.8, 3.2, STONE).ball(9, 6, 3.6, 3, STONE); },
  fiber: (p) => { for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) p.leaf(8, 14, UP + a, 11, 2.4, OLIVE); p.line(6, 11, 10, 11, STRAW[3]); }, fert: (p) => { p.poly([[3, 5], [13, 5], [14, 14], [2, 14]], EARTH, 2); p.line(5, 4, 11, 4, PAPER[2]).line(4, 5, 12, 5, PAPER[3]); p.leaf(8, 12, UP - 0.5, 5, 2.6, GREEN).leaf(8, 12, UP + 0.5, 5, 2.6, GREEN); },
  coal: ore(ramp(0x0a0a10, 0x1c1c26, 0x30303e, 0x505064, 0x8888a0)), copper: ore(COPPER), iron: ore(IRON), gold: ore(GOLD), copperbar: bar(COPPER), ironbar: bar(IRON),
  quartz: crystal(CREAM), amethyst: gem(PURPLE), topaz: gem(ORANGE),
  sprinkler: (p) => { p.box(6, 9, 4, 6, STEEL); p.ball(8, 7, 3.4, 2.4, GOLD); for (const [x, y] of [[1, 4], [3, 2], [13, 2], [15, 4], [0, 8], [15, 8]]) p.set(x, y, 0x8ad0f0).set(x, y + 1, 0x4a90c8); },
  scarecrow: (p) => { p.bar(8, 15, 8, 6, 1, WOOD).bar(2, 8, 14, 8, 1, WOOD); p.box(5, 7, 6, 5, BLUE); p.ball(8, 4.6, 2.8, 2.6, PAPER); p.line(4, 3, 12, 3, STRAW[2]).rect(6, 1, 4, 2, STRAW[3]); }, trellis: (p) => { p.bar(3, 15, 3, 2, 1.2, WOOD).bar(12, 15, 12, 2, 1.2, WOOD).bar(1, 3, 14, 3, 1.2, WOOD).bar(3, 8, 12, 8, 0.9, WOOD); p.leaf(6, 9, UP - 0.4, 5, 3, GREEN).leaf(9, 9, UP + 0.5, 5, 3, GREEN); },
  chest: (p) => { p.box(1, 7, 14, 8, WOOD); p.poly([[1, 7], [2, 3], [13, 3], [15, 7]], WOOD, 3); p.line(1, 7, 14, 7, WOOD[0]); p.box(6, 6, 4, 4, GOLD); }, fence: (p) => { p.bar(3, 15, 3, 3, 1.8, WOOD).bar(12, 15, 12, 3, 1.8, WOOD).bar(0, 6, 15, 6, 1.4, WOOD).bar(0, 11, 15, 11, 1.4, WOOD); },
  stonepath: (p) => { p.ball(5, 5, 3.6, 3, STONE).ball(11.6, 6, 3, 3.4, STONE).ball(6, 11.6, 4, 2.8, STONE).ball(12.6, 12.4, 2.4, 2, STONE); },
  bread: (p) => { p.ball(8, 9, 6.6, 4.4, ramp(0x6a3a14, 0xb06c28, 0xd89844, 0xf0c070, 0xffe4ac)); for (const x of [5, 8, 11]) p.line(x, 6, x - 1, 9, 0xb06c28); }, soup: (p) => { p.poly([[1, 7], [15, 7], [12, 14], [4, 14]], CREAM, 3); p.ball(8, 7, 6.6, 2.4, ORANGE); p.set(6, 7, CREAM[4]).set(7, 6, CREAM[4]).set(9, 7, GREEN[3]); p.line(6, 2, 5, 4, CREAM[3]).line(10, 1, 9, 3, CREAM[3]); }, salad: (p) => { for (const a of [-1, -0.3, 0.4, 1]) p.leaf(8, 9, UP + a, 7, 4, GREEN); p.ball(5, 7, 1.8, 1.8, RED).ball(11, 6, 1.8, 1.8, ORANGE); p.poly([[1, 8], [15, 8], [12, 14], [4, 14]], WOOD, 2); },
  sardine: fish(ramp(0x1c3450, 0x3c6888, 0x74a4bc, 0xb4d8e0, 0xffffff)), trout: fish(ramp(0x3a4024, 0x6a7440, 0xa0a45c, 0xd8d08c, 0xfff4c4), 1.1), snapper: fish(RED, 1.35),
};
for (const k of ['carrot', 'potato', 'tomato', 'corn', 'strawberry', 'pumpkin', 'cabbage', 'wheat', 'sunflower', 'blueberry', 'grape', 'tulip'])
  DRAW['seed_' + k] = (p) => { p.box(2, 2, 12, 13, PAPER); p.rect(3, 3, 10, 2, GREEN[2]).line(3, 3, 12, 3, GREEN[3]).line(2, 5, 13, 5, PAPER[1]); p.rect(4, 6, 8, 8, PAPER[4]); scaled(small[k], 0.56, 3.5, 5.5)(p); };
for (const k of ['apple', 'orange', 'peach', 'pear', 'cherry'])
  DRAW['sapling_' + k] = (p) => { p.poly([[4, 10], [12, 10], [11, 15], [5, 15]], EARTH, 2); p.line(8, 10, 8, 4, WOOD[1]); p.leaf(8, 8, UP - 0.9, 6, 3, GREEN).leaf(8, 7, UP + 0.9, 6, 3, GREEN).leaf(8, 5, UP, 5, 3, GREEN); scaled(small[k], 0.45, 9, 8)(p); };
// interface marks
Object.assign(DRAW, {
  coin: ((p) => { p.ball(8, 8, 6, 6.4, GOLD); p.line(8, 5, 8, 11, GOLD[1]).line(7, 5, 7, 11, GOLD[4]); }) as D,
  bolt: ((p) => p.poly([[9, 0], [3, 9], [7, 9], [5, 16], [13, 6], [9, 6], [11, 0]], YELLOW, 3)) as D,
  star: ((p) => { const P: [number, number][] = []; for (let i = 0; i < 10; i++) { const a = UP + (i * Math.PI) / 5, r = i % 2 ? 3.2 : 7.6; P.push([8 + Math.cos(a) * r, 8.6 + Math.sin(a) * r]); } p.poly(P, GOLD, 3); }) as D,
  drop: ((p) => { p.ball(8, 10, 4.6, 4.6, BLUE); p.poly([[8, 1], [12, 8], [4, 8]], BLUE, 2); p.rect(6, 7, 5, 3, BLUE[2]).set(6, 9, BLUE[4]).set(6, 10, BLUE[4]); }) as D,
  sun: ((p) => { for (let i = 0; i < 8; i++) p.leaf(8 + Math.cos(i * 0.785) * 4, 8 + Math.sin(i * 0.785) * 4, i * 0.785, 3.6, 2, ORANGE); p.ball(8, 8, 4.4, 4.4, YELLOW); }) as D,
  moon: ((p) => { p.ball(8, 8, 6, 6, ramp(0x4a4a78, 0x8c90b8, 0xc4c8e0, 0xe8ecf8, 0xffffff)); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - 11) ** 2 + (y - 6) ** 2 < 24) p.buf[y * 16 + x] = -1; }) as D,
  cloud: ((p) => { p.ball(5, 9, 3.6, 3.2, CREAM).ball(11, 9, 3.6, 3.2, CREAM).ball(8, 7, 4, 3.8, CREAM); p.rect(4, 9, 8, 3, CREAM[3]); }) as D,
  rain: ((p) => { p.ball(5, 6, 3.4, 3, STEEL).ball(11, 6, 3.4, 3, STEEL).ball(8, 4.6, 3.6, 3.4, STEEL); for (const [x, y] of [[4, 11], [8, 12], [12, 11], [6, 14], [10, 14]]) p.set(x, y, 0x7ac0f0).set(x - 1, y + 1, 0x4a90d8); }) as D,
  snow: ((p) => { p.ball(5, 6, 3.4, 3, CREAM).ball(11, 6, 3.4, 3, CREAM).ball(8, 4.6, 3.6, 3.4, CREAM); for (const [x, y] of [[4, 11], [8, 12], [12, 11], [6, 14], [10, 14]]) p.rect(x, y, 2, 2, 0xe8f4ff); }) as D,
  wind: ((p) => { for (const [y, l] of [[4, 9], [8, 13], [12, 7]]) p.bar(1, y, l, y, 0.8, BLUEGREEN); p.leaf(11, 4, 0.5, 4.5, 3, ORANGE).leaf(10, 12, -0.4, 4.5, 3, OLIVE); }) as D,
  bagicon: ((p) => { p.poly([[4, 4], [12, 4], [14, 8], [14, 15], [2, 15], [2, 8]], WOOD, 2); p.box(4, 8, 8, 5, WOOD); p.box(7, 7, 2, 3, GOLD); p.line(6, 3, 6, 1, WOOD[1]).line(10, 3, 10, 1, WOOD[1]).line(6, 1, 10, 1, WOOD[3]); }) as D,
  mapicon: ((p) => { p.poly([[1, 3], [6, 1], [10, 3], [15, 1], [15, 13], [10, 15], [6, 13], [1, 15]], PAPER, 3); p.line(6, 2, 6, 12, PAPER[1]).line(10, 4, 10, 14, PAPER[1]); p.line(3, 9, 5, 7, GREEN[2]).line(7, 8, 9, 10, BLUE[2]).line(12, 5, 13, 8, RED[2]).line(13, 5, 12, 8, RED[2]); }) as D,
  book: ((p) => { p.box(1, 3, 14, 11, BLUE); p.rect(2, 3, 6, 9, CREAM[3]).rect(8, 3, 6, 9, CREAM[2]).line(8, 3, 8, 12, CREAM[0]); for (const y of [5, 7, 9]) p.line(3, y, 6, y, CREAM[0]).line(10, y, 12, y, CREAM[0]); }) as D,
  scroll: ((p) => { p.box(3, 2, 10, 12, PAPER); p.bar(2, 2, 13, 2, 1.6, PAPER).bar(2, 14, 13, 14, 1.6, PAPER); for (const y of [5, 7, 9]) p.line(5, y, 10, y, WOOD[1]); p.ball(10, 11, 1.6, 1.6, RED); }) as D,
  gear: ((p) => { for (let i = 0; i < 8; i++) p.ball(8 + Math.cos(i * 0.785) * 5, 8 + Math.sin(i * 0.785) * 5, 1.8, 1.8, STEEL); p.ball(8, 8, 5, 5, STEEL); p.ball(8, 8, 2, 2, WOOD); }) as D,
  heart: ((p) => { p.ball(5, 6, 3.4, 3.4, RED).ball(11, 6, 3.4, 3.4, RED); p.poly([[2, 7], [14, 7], [8, 15]], RED, 2); p.rect(5, 5, 6, 4, RED[2]).set(4, 5, RED[4]).set(5, 4, RED[4]); }) as D,
  hammer: ((p) => { p.bar(4, 15, 10, 6, 1.6, WOOD); p.poly([[5, 3], [9, 0], [15, 6], [12, 9]], STEEL, 2); }) as D,
  hand: ((p) => { p.poly([[4, 7], [12, 7], [12, 14], [5, 14]], SKIN, 2); for (const x of [4, 6, 8, 10]) p.bar(x + 1, 9, x + 1, 3 + (x === 4 ? 2 : 0), 0.8, SKIN); }) as D,
  paw: ((p) => { p.ball(8, 11, 4, 3.4, EARTH); for (const [x, y] of [[3, 7], [6, 4], [10, 4], [13, 7]]) p.ball(x, y, 1.8, 2.2, EARTH); }) as D,
  bin: ((p) => { p.box(1, 6, 14, 9, WOOD); p.poly([[1, 6], [3, 2], [13, 2], [15, 6]], WOOD, 3); p.ball(8, 10.5, 2.8, 2.8, GOLD); }) as D,
});
// round 11: kitchens, fish, insects, fossils, relics, manuscripts, plants
const DARK = ramp(0x14101c, 0x2c2834, 0x4a4456, 0x6c667c, 0xa09ab0), BONE = ramp(0x6c5c44, 0xb0a080, 0xd8ccac, 0xf0e8d0, 0xffffff), TEAL2 = ramp(0x0c3440, 0x186078, 0x2c94a4, 0x64c8c8, 0xc0f4ec);
const wings = (r: Ramp, body: Ramp, spot?: number): D => (p) => { p.leaf(8, 8, UP - 0.9, 8, 5.4, r).leaf(8, 8, UP + 0.9, 8, 5.4, r).leaf(8, 9, 2.4, 6, 4, r).leaf(8, 9, 0.7, 6, 4, r); p.bar(8, 5, 8, 13, 1, body); p.line(8, 5, 6, 2, body[1]).line(8, 5, 10, 2, body[1]); if (spot !== undefined) p.set(4, 5, spot).set(12, 5, spot).set(5, 11, spot).set(11, 11, spot); };
const page = (draw: (p: Px) => void): D => (p) => { p.poly([[2, 2], [13, 1], [14, 14], [3, 15]], PAPER, 3); p.line(4, 13, 7, 13, PAPER[1]).line(9, 13, 12, 12, PAPER[1]); draw(p); };
Object.assign(DRAW, {
  flour: ((p) => { p.poly([[3, 5], [13, 5], [14, 15], [2, 15]], CREAM, 2); p.line(5, 3, 11, 3, STRAW[2]).line(4, 4, 12, 4, STRAW[1]); p.line(8, 13, 8, 8, STRAW[1]).leaf(8, 10, UP - 0.7, 4, 2, STRAW).leaf(8, 10, UP + 0.7, 4, 2, STRAW); }) as D,
  coffee: ((p) => { p.poly([[3, 6], [12, 6], [11, 14], [4, 14]], CREAM, 3); p.ball(7.5, 6.5, 4.4, 1.8, EARTH, false); p.bar(12, 8, 14, 9, 0.8, CREAM).bar(14, 9, 12, 12, 0.8, CREAM); p.line(6, 1, 5, 4, CREAM[2]).line(9, 0, 8, 3, CREAM[2]); }) as D,
  tea: ((p) => { p.poly([[2, 7], [13, 7], [10, 14], [5, 14]], TEAL2, 2); p.ball(7.5, 7.4, 5, 1.8, OLIVE, false); p.leaf(7, 7, 0.2, 3, 1.6, GREEN, false); p.line(6, 2, 5, 5, CREAM[2]).line(9, 1, 8, 4, CREAM[2]); }) as D,
  cake: ((p) => { p.poly([[1, 8], [14, 6], [14, 14], [1, 14]], STRAW, 3); p.rect(1, 10, 14, 2, PINK[3]); p.poly([[1, 8], [9, 3], [14, 6], [14, 7], [1, 9]], CREAM, 4); p.ball(8, 3.4, 2.4, 2.2, RED); }) as D,
  icecream: ((p) => { p.poly([[4, 8], [12, 8], [8, 16]], STRAW, 2); p.line(5, 10, 8, 14, STRAW[1]).line(11, 10, 8, 14, STRAW[1]); p.ball(5.6, 6.4, 3, 3, PINK).ball(10.4, 6.4, 3, 3, CREAM).ball(8, 3.6, 3, 3, TEAL2); }) as D,
  omelette: ((p) => { p.ball(8, 10, 7, 4, CREAM); p.ball(7, 9, 4.4, 2.6, YELLOW).ball(10, 9.4, 2.4, 1.8, RED).ball(5, 8, 1.8, 1.4, RED); p.set(8, 7, GREEN[3]).set(6, 10, GREEN[3]); }) as D,
  jam: ((p) => { p.box(3, 5, 10, 10, RED); p.box(3, 1, 10, 4, STRAW); p.rect(5, 8, 6, 4, CREAM[3]); p.ball(8, 10, 1.4, 1.4, PURPLE, false); }) as D,
  smokedfish: ((p) => { fish(ORANGE, 1.1)(p); for (const x of [6, 9, 11]) p.line(x, 6, x - 1, 10, EARTH[1]); }) as D,
  sashimi: ((p) => { p.ball(8, 10, 7.4, 4.4, DARK); for (const [x, y, r] of [[4, 9, RED], [7, 8, ORANGE], [10, 8, PINK], [12, 10, CREAM], [7, 11, RED]] as [number, number, Ramp][]) p.ball(x, y, 2, 1.4, r, false); p.leaf(3, 6, -0.4, 5, 2, GREEN); }) as D,
  carp: fish(ORANGE, 1.45), smelt: fish(CREAM, 0.7), tuna: fish(ramp(0x101c34, 0x203860, 0x385c90, 0x9cb8d0, 0xf0f8ff), 1.5),
  puffer: ((p) => { p.poly([[1, 6], [4, 8], [1, 10]], STRAW, 1); p.ball(9, 8, 6, 6, STRAW); for (let i = 0; i < 9; i++) { const a = i * 0.7; p.line(9 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, 9 + Math.cos(a) * 7.6, 8 + Math.sin(a) * 7.6, STRAW[0]); } p.ball(9, 10.4, 4, 2.6, CREAM, false).set(12, 6, 0x1a1420).set(11, 6, 0xffffff); }) as D,
  squid: ((p) => { p.poly([[8, 0], [12, 7], [4, 7]], PINK, 2); p.ball(8, 8, 3.4, 3, PINK); p.set(6, 8, 0x1a1420).set(10, 8, 0x1a1420); for (const x of [4, 6, 8, 10, 12]) p.line(x > 8 ? x - 1 : x < 8 ? x + 1 : x, 11, x, 15, PINK[x % 4 ? 2 : 1]); }) as D,
  lantern: ((p) => { fish(DARK, 1.2)(p); p.line(11, 5, 13, 1, DARK[3]); p.ball(14, 1.6, 1.8, 1.8, YELLOW, false); p.set(12, 7, YELLOW[3]); }) as D,
  whitefly: wings(CREAM, DARK, 0x3a3444), morpho: wings(ramp(0x10204c, 0x1c48a0, 0x2c80e0, 0x64b8ff, 0xd0f0ff), DARK, 0xf0f8ff), snowmoth: wings(ramp(0x6c84a4, 0xa8c4dc, 0xd4e8f4, 0xf0faff, 0xffffff), STEEL, 0x88b8dc),
  dragonfly: ((p) => { p.leaf(8, 5, 2.9, 7, 2.2, CREAM).leaf(8, 5, 0.24, 7, 2.2, CREAM).leaf(8, 7, 2.6, 6, 2, CREAM).leaf(8, 7, 0.54, 6, 2, CREAM); p.bar(8, 3, 8, 14, 0.9, TEAL2); p.ball(8, 3, 1.8, 1.6, RED); }) as D,
  ladybug: ((p) => { p.ball(8, 5, 3, 2.4, DARK); p.ball(8, 9.4, 5.4, 5, RED); p.line(8, 5, 8, 14, DARK[0]); for (const [x, y] of [[5, 8], [11, 8], [5, 11], [11, 11], [7, 13], [9, 13], [8, 6]]) p.set(x, y, DARK[0]).set(x + 1, y, DARK[0]); }) as D,
  firefly: ((p) => { p.ball(8, 12, 5, 4, ramp(0x6a7a18, 0xa8c028, 0xdcf050, 0xf8ff9c, 0xffffff), false); p.leaf(8, 6, 2.6, 6, 3, STEEL).leaf(8, 6, 0.54, 6, 3, STEEL); p.ball(8, 6.6, 2, 4, DARK); p.ball(8, 3, 1.6, 1.4, ORANGE); }) as D,
  beetle: ((p) => { p.ball(8, 10, 4.8, 5, EARTH); p.line(8, 6, 8, 15, EARTH[0]); p.ball(8, 5, 3, 2.2, EARTH); p.bar(8, 4, 8, 0, 0.9, EARTH).line(6, 0, 10, 0, EARTH[1]); for (const y of [8, 11, 13]) p.line(3, y, 1, y + 1, EARTH[0]).line(13, y, 15, y + 1, EARTH[0]); }) as D,
  cricket: ((p) => { p.ball(7, 9, 5, 2.4, OLIVE); p.ball(12, 8, 2, 2, OLIVE); p.line(13, 6, 15, 2, OLIVE[1]).line(12, 6, 13, 1, OLIVE[1]); p.line(5, 9, 3, 4, OLIVE[1]).line(3, 4, 1, 13, OLIVE[1]).line(8, 11, 7, 14, OLIVE[0]).line(10, 11, 11, 14, OLIVE[0]); }) as D,
  ammonite: ((p) => { p.ball(8, 8, 6.8, 6.6, BONE); for (let a = 0; a < 15; a += 0.08) { const r = 0.6 * Math.exp(a * 0.155); if (r < 6.4) p.set(8 + Math.cos(a) * r, 8 + Math.sin(a) * r, BONE[0]); } }) as D,
  trilobite: ((p) => { p.ball(8, 8.4, 5, 6.8, STONE); p.ball(8, 4, 4.4, 2.8, STONE); for (let y = 7; y < 15; y += 2) p.line(4, y, 12, y, STONE[0]); p.line(6, 5, 6, 14, STONE[1]).line(10, 5, 10, 14, STONE[1]).set(6, 4, DARK[0]).set(10, 4, DARK[0]); }) as D,
  leaffossil: ((p) => { p.ball(8, 8, 7, 6.6, STONE); p.line(4, 13, 11, 3, EARTH[1]); for (let i = 0; i < 5; i++) { const x = 5 + i * 1.4, y = 12 - i * 2; p.line(x, y, x - 3 + i * 0.4, y - 2, EARTH[1]).line(x, y, x + 3 - i * 0.4, y + 1, EARTH[1]); } }) as D,
  bigbone: ((p) => { p.bar(4, 12, 12, 4, 2, BONE); p.ball(3, 11, 2.4, 2.4, BONE).ball(5, 13.4, 2.4, 2.4, BONE).ball(11, 3, 2.4, 2.4, BONE).ball(13.4, 5, 2.4, 2.4, BONE); }) as D,
  shard: ((p) => { p.poly([[2, 4], [9, 1], [14, 6], [12, 14], [5, 13]], ORANGE, 2); for (const [x, y] of [[4, 6], [7, 5], [10, 6], [5, 9], [8, 9], [11, 10]]) p.rect(x, y, 2, 1, DARK[1]).set(x + 1, y + 1, DARK[1]); }) as D,
  rods: ((p) => { for (const x of [3, 6, 9]) p.bar(x, 15, x + 1, 5, 1, GOLD); p.bar(1, 3, 13, 2, 1, GOLD).bar(12, 14, 13, 5, 1, COPPER); }) as D,
  oldcoin: ((p) => { p.ball(8, 8, 6.8, 6.8, COPPER); p.rect(6, 6, 5, 5, DARK[0]).rect(7, 7, 3, 3, COPPER[0]); for (const [x, y] of [[8, 3], [8, 13], [3, 8], [13, 8]]) p.set(x, y, COPPER[4]); }) as D,
  stonebell: ((p) => { p.poly([[5, 4], [11, 4], [13, 13], [3, 13]], STONE, 2); p.rect(3, 13, 11, 1, STONE[4]); p.bar(6, 2, 10, 2, 0.9, STONE); p.ball(8, 14.4, 1.4, 1.2, DARK); p.line(6, 8, 10, 8, STONE[0]); }) as D,
  page1: page((p) => { p.line(5, 10, 10, 10, BLUE[1]).line(5, 10, 5, 5, BLUE[1]).line(5, 5, 10, 10, RED[2]); }), page2: page((p) => { for (let a = 0; a < 6.3; a += 0.2) p.set(8 + Math.cos(a) * 3.6, 7 + Math.sin(a) * 3.6, BLUE[1]); p.line(8, 7, 11, 5, RED[2]); }),
  page3: page((p) => { for (const [i, h] of [1, 1, 2, 3, 5, 8].entries()) p.rect(4 + i * 1.6, 11 - h, 1, h, i % 2 ? RED[2] : BLUE[1]); }), page4: page((p) => { p.line(4, 4, 4, 11, BLUE[1]).line(4, 11, 12, 11, BLUE[1]); for (let x = 0; x < 8; x += 0.4) p.set(4 + x, 7.5 - Math.sin(x * 0.9) * 2.4, RED[2]); }),
  clover: ((p) => { p.line(8, 8, 10, 15, GREEN[1]); for (const a of [0, 1.57, 3.14, 4.71]) p.leaf(8, 8, a - 0.4, 6, 4, GREEN).leaf(8, 8, a + 0.4, 6, 4, GREEN); p.set(8, 8, GREEN[4]); }) as D,
  orchid: ((p) => { p.bar(7, 15, 8, 8, 0.8, GREEN); p.leaf(7, 15, UP - 0.9, 7, 3, GREEN); for (const a of [UP, UP - 1.2, UP + 1.2, 2.4, 0.74]) p.leaf(8, 6, a, 5.4, 3.4, CREAM); p.ball(8, 7, 1.6, 1.6, PINK, false); }) as D,
  glowshroom: ((p) => { p.bar(8, 15, 8, 8, 1.8, CREAM); p.ball(8, 6.6, 6.4, 4.4, TEAL2); p.rect(3, 9, 10, 1, TEAL2[4]); for (const [x, y] of [[5, 6], [9, 4], [11, 7]]) p.ball(x, y, 1.2, 1, CREAM, false); }) as D,
  snowlotus: ((p) => { for (let i = 0; i < 8; i++) p.leaf(8, 9, i * 0.785, 6.6, 3.4, ramp(0x7c94b4, 0xb0c8dc, 0xdceaf4, 0xf6fcff, 0xffffff)); p.ball(8, 8.6, 2.2, 2, YELLOW); }) as D,
  honey: ((p) => { p.poly([[4, 5], [12, 5], [14, 9], [12, 15], [4, 15], [2, 9]], GOLD, 2); p.box(4, 2, 8, 3, EARTH); p.rect(5, 8, 6, 4, CREAM[3]); p.poly([[8, 8], [10, 9], [10, 11], [8, 12], [6, 11], [6, 9]], GOLD, 3); p.rect(3, 7, 1, 4, GOLD[4]); }) as D,
  coconut: ((p) => { p.ball(8, 8.5, 6.4, 6.2, EARTH); for (const [x, y] of [[6, 6], [9, 6], [7.5, 8]]) p.ball(x, y, 1, 1, [EARTH[0], EARTH[0], EARTH[0], EARTH[0], EARTH[1]] as unknown as Ramp, false); p.line(4, 11, 8, 13, EARTH[1]).line(10, 12, 13, 9, EARTH[1]); }) as D,
  postcard: ((p) => { p.box(1, 3, 14, 11, CREAM); p.rect(2, 4, 12, 5, ORANGE[3]).rect(2, 8, 12, 3, BLUE[2]).ball(9, 8, 2, 2, YELLOW, false); p.rect(2, 9, 12, 2, BLUE[2]).rect(2, 11, 12, 2, STRAW[3]).rect(7, 9, 4, 1, YELLOW[3]); }) as D,
  seashellbox: ((p) => { p.box(2, 7, 12, 8, TEAL2); p.box(1, 4, 14, 4, TEAL2); p.ball(8, 9.5, 2.6, 2.2, PINK); for (const x of [3, 6, 9, 12]) p.set(x, 5, CREAM[4]).set(x + 1, 5, CREAM[3]); p.line(8, 8, 8, 11, PINK[1]); }) as D,
  starsand: ((p) => { p.poly([[3, 6], [12, 6], [13, 15], [2, 15]], CREAM, 3); p.rect(3, 9, 10, 5, STRAW[3]); for (const [x, y] of [[5, 10], [9, 11], [7, 13], [11, 13]]) p.set(x, y, CREAM[4]).set(x - 1, y, CREAM[4]).set(x + 1, y, CREAM[4]).set(x, y - 1, CREAM[4]).set(x, y + 1, STRAW[2]); p.box(5, 2, 6, 4, EARTH); }) as D,
  seaglass: ((p) => { p.ball(6, 10, 4.6, 3.6, TEAL2).ball(11, 7, 3.4, 3, GREEN).ball(6, 4, 2.6, 2.2, CREAM); }) as D,
  pearl: ((p) => { p.ball(8, 11, 7, 4, STONE); p.ball(8, 8, 4.6, 4.6, ramp(0x907890, 0xc8b0c4, 0xe8d8e4, 0xfaf4fa, 0xffffff)); }) as D,
  oldkey: ((p) => { p.ball(5, 5, 3.8, 3.8, COPPER).ball(5, 5, 1.6, 1.6, DARK, false); p.bar(7, 7, 14, 14, 1, COPPER); p.bar(12, 12, 14, 10, 0.9, COPPER).bar(10, 10, 12, 8, 0.9, COPPER); }) as D,
  net: ((p) => { p.bar(3, 15, 9, 7, 1.2, WOOD); p.ball(11, 5, 4.6, 4.4, CREAM); for (let i = 7; i < 16; i += 2) p.line(i, 1, i, 9, CREAM[1]); p.line(7, 4, 15, 4, CREAM[1]).line(7, 7, 15, 7, CREAM[1]); }) as D,
  sofaicon: ((p) => { p.box(2, 5, 12, 6, BLUE); p.box(0, 7, 4, 6, BLUE).box(12, 7, 4, 6, BLUE).box(4, 9, 8, 4, BLUE); p.rect(2, 13, 2, 2, WOOD[1]).rect(12, 13, 2, 2, WOOD[1]); }) as D,
  medal: ((p) => { p.poly([[4, 0], [8, 7], [12, 0]], RED, 2); p.ball(8, 10, 5, 5, GOLD); p.ball(8, 10, 2.8, 2.8, GOLD); }) as D,
  brush: ((p) => { p.bar(3, 14, 9, 7, 1.4, WOOD); p.poly([[8, 5], [11, 8], [15, 1]], STRAW, 2); p.line(10, 6, 14, 2, STRAW[4]); }) as D,
});
const cache = new Map<string, Img>(), urls = new Map<string, string>(), canv = new Map<string, HTMLCanvasElement>();
export const ICON_IDS = () => Object.keys(DRAW);
export function icon(id: string): Img {
  let a = cache.get(id);
  if (!a) { const p = new Px(16, 16); (DRAW[id] ?? DRAW.star)(p); a = p.img(); cache.set(id, a); }
  return a;
}
export function iconCanvas(id: string) {
  let c = canv.get(id);
  if (!c) canv.set(id, (c = toCanvas(icon(id))));
  return c;
}
export function iconUrl(id: string) {
  let u = urls.get(id);
  if (!u) urls.set(id, (u = iconCanvas(id).toDataURL()));
  return u;
}
