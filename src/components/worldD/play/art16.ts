// Pictures made for the story (I16): what came in the parcel, the city at
// night and at first light, and the sky over the island. All drawn here, in
// the same five-step ramps as everything else.
import { BLUE, BLUEGREEN, CREAM, GREEN, Px, RED, STEEL, STRAW, WOOD, YELLOW, ramp, rnd, toCanvas, type Ramp } from './pixel.ts';
import { D, type Def } from './furn.ts';
import { INK_MAP } from './mapInk.ts';
import { personArt, PERSON_O } from './people.ts';
const PAPER = ramp(0x7a5834, 0xb88f5c, 0xd9b984, 0xeed9ac, 0xfdf2d2), KRAFT = ramp(0x54361c, 0x8a5e34, 0xb08250, 0xcaa06c, 0xe6c594), BRASS = ramp(0x4a300e, 0x8c6420, 0xc49436, 0xeac662, 0xfff2b4), LEATHER = ramp(0x2c140e, 0x54281a, 0x7c4028, 0xa05c3c, 0xc88860);
const hash = (x: number, y: number) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** The mark: an eight lying down, `r` its half width. */
export const eight = (p: Px, x: number, y: number, r: number, c: number, w = 1) => { for (let a = 0; a < 6.284; a += 0.04) { const d = 1 + Math.sin(a) ** 2; for (let k = 0; k < w; k++) p.set(x + (r * Math.cos(a)) / d + (k % 2), y + (r * 1.35 * Math.sin(a) * Math.cos(a)) / d + (k >> 1), c); } };
const shade = (p: Px, x: number, y: number, w: number, h: number, c = 0x2a1a14) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 2 === 0 || (i > 2 && j < h - 2)) if (p.get(x + i, y + j) < 0) p.set(x + i, y + j, c); };
/** The seventh setting of the badge, filled at last: a chip of the old lens. */
const seventh = (p: Px) => { const y = 42 - 24.6; for (let a = 0; a < 6.283; a += 0.5) p.set(42 + Math.cos(a) * 6, y + Math.sin(a) * 6, 0xffe49a); p.ball(42, y, 3.4, 3.4, YELLOW).ball(42, y, 2.4, 2.4, ramp(0xf0b848, 0xf8d470, 0xffeaa0, 0xfff8d8, 0xffffff), false).set(41, y - 1, 0xffffff); };
/** Seven hollows cut in a rock face, a mark under each; six hold coloured glass. */
const sevenWall = (p: Px, x: number, y: number, w: number, h: number) => {
  const K = [0x1c1c24, 0x34343e, 0x4a4a55, 0x62626e, 0x7e7e8a]; for (let j = 0; j < h; j++) { const e = Math.round(2 + 2 * Math.sin(j * 0.6) + hash(j, 3) * 2); for (let i = e; i < w - e; i++) { const n = hash((i / 5) | 0, (j / 4) | 0), m = hash(i, j); p.set(x + i, y + j, j < 2 ? K[4] : j > h - 3 ? K[0] : n > 0.86 ? K[3] : n < 0.12 ? K[1] : m > 0.95 ? K[3] : m < 0.05 ? K[1] : K[2]); } }
  for (let i = 0; i < 4; i++) { let a = x + 8 + hash(i, 7) * (w - 16); const b = y + 3; for (let k = 0; k < h * 0.5; k++) { p.set(a, b + k, K[0]); a += hash(i, k) > 0.6 ? 1 : hash(i, k) < 0.3 ? -1 : 0; } }
  const G: [number, number][] = [[0xffe27a, 0xb8861c], [0x9ce06a, 0x3a7a30], [0xc8a0f0, 0x6a3a98], [0x8cd4f4, 0x2c6a9c], [0xf8a078, 0xa8442c], [0xf4f0dc, 0x9a9078]], s = w / 8, r = Math.max(4, Math.round(w / 26));
  for (let i = 0; i < 7; i++) { const a = x + s * (i + 1), b = y + h * 0.42 + Math.sin(i * 0.9) * h * 0.08; p.ball(a, b, r + 2, r + 2, ramp(K[0], K[0], 0x101014, 0x101014, K[1]), false); if (i < 6) { p.ball(a, b, r, r, ramp(G[i][1], G[i][1], G[i][0], G[i][0], 0xffffff), false); p.set(a - 1, b - 2, 0xffffff); } else p.line(a - r, b + r, a + r, b + r, K[4]);
    // star, leaf, stone, wave, tally, spiral, and a ring round nothing
    const c = 0xc8c0a8, v = b + r + h * 0.16; if (i === 0) p.line(a - 3, v, a + 3, v, c).line(a, v - 3, a, v + 3, c); else if (i === 1) p.line(a - 2, v + 3, a + 2, v - 3, c).line(a - 2, v - 1, a, v + 1, c).line(a + 2, v + 1, a, v, c); else if (i === 2) p.line(a - 3, v + 2, a, v - 3, c).line(a, v - 3, a + 3, v + 2, c).line(a - 3, v + 2, a + 3, v + 2, c); else if (i === 3) for (let q = -4; q <= 4; q++) p.set(a + q, v + Math.round(Math.sin(q * 1.4) * 1.6), c); else if (i === 4) for (let q = -3; q <= 3; q += 2) p.line(a + q, v - 3, a + q, v + 2, c); else if (i === 5) for (let q = 0; q < 9; q += 0.3) p.set(a + Math.cos(q) * q * 0.42, v + Math.sin(q) * q * 0.42, c); else for (let q = 0; q < 6.3; q += 0.5) p.set(a + Math.cos(q) * 3, v + Math.sin(q) * 3, c); }
};
const ART: Record<string, [number, number, (p: Px) => void]> = {
  parcel: [112, 84, (p) => {
    shade(p, 16, 70, 88, 8);
    // top, front and side of a paper parcel tied with string
    p.poly([[12, 30], [30, 12], [102, 12], [92, 30]], KRAFT, 3); p.poly([[92, 30], [102, 12], [102, 54], [92, 72]], KRAFT, 1); p.rect(12, 30, 81, 43, KRAFT[0]).rect(13, 31, 79, 41, KRAFT[2]).rect(13, 31, 79, 2, KRAFT[4]).rect(13, 31, 1, 41, KRAFT[3]);
    for (let i = 0; i < 46; i++) { const x = 15 + Math.floor(hash(i, 1) * 72), y = 35 + Math.floor(hash(i, 2) * 34); p.rect(x, y, 2 + Math.floor(hash(i, 3) * 5), 1, hash(i, 4) > 0.5 ? KRAFT[3] : KRAFT[1]); }
    p.line(20, 72, 26, 60, KRAFT[1]).line(26, 60, 22, 52, KRAFT[1]).line(84, 34, 78, 44, KRAFT[3]);
    // string over and across, and a bow
    p.rect(50, 30, 3, 43, STRAW[1]).rect(50, 30, 1, 43, STRAW[4]); p.poly([[50, 30], [60, 12], [63, 12], [53, 30]], STRAW, 3); p.rect(12, 49, 81, 3, STRAW[1]).rect(12, 49, 81, 1, STRAW[4]); p.line(92, 50, 102, 32, STRAW[2], 2);
    p.ball(44, 45, 7, 4, STRAW).ball(44, 45, 4, 2, KRAFT, false).ball(59, 45, 7, 4, STRAW).ball(59, 45, 4, 2, KRAFT, false).ball(51.5, 47, 3, 3, STRAW).bar(50, 50, 43, 60, 1.4, STRAW).bar(53, 50, 61, 59, 1.4, STRAW);
    // no sender: a stamp of a lamp, a postmark, and the mark in wax
    p.rect(72, 34, 16, 13, CREAM[4]).rect(73, 35, 14, 11, BLUE[2]).rect(79, 38, 2, 8, CREAM[3]).rect(78, 37, 4, 1, RED[2]).set(79, 36, YELLOW[4]).set(80, 36, YELLOW[4]).rect(73, 44, 14, 2, BLUEGREEN[2]); for (let a = 0; a < 6.3; a += 0.12) p.set(72 + Math.cos(a) * 8, 43 + Math.sin(a) * 6, 0x5a3a30);
    p.rect(17, 55, 28, 1, 0x5a3a28).rect(17, 59, 23, 1, 0x5a3a28).rect(17, 63, 26, 1, 0x5a3a28); p.ball(75, 61, 8, 7, RED); eight(p, 75, 61, 5, RED[4]);
  }],
  letter: [104, 76, (p) => {
    shade(p, 10, 66, 88, 6);
    p.poly([[8, 22], [52, 4], [96, 22], [96, 68], [8, 68]], PAPER, 1); p.rect(16, 8, 72, 50, PAPER[0]).rect(17, 9, 70, 49, CREAM[3]).rect(17, 9, 70, 1, CREAM[4]);
    const R = rnd(7); for (let y = 15; y < 46; y += 5) { let x = 23; while (x < 80) { const w = 2 + Math.floor(R() * 7); if (x + w < 81) p.rect(x, y, w, 1, 0x4a3c5c).set(x + 1, y - 1, 0x6a5c7c); x += w + 2; } }
    p.poly([[8, 24], [52, 50], [96, 24], [96, 68], [8, 68]], PAPER, 3); p.line(8, 68, 44, 44, PAPER[1]).line(96, 68, 60, 44, PAPER[1]); p.line(9, 25, 52, 50, PAPER[1]).line(52, 50, 95, 25, PAPER[1]); p.ball(52, 50, 8, 7, RED); eight(p, 52, 50, 5, RED[4]);
  }],
  map: [112, 86, (p) => {
    shade(p, 8, 76, 98, 6);
    p.rect(6, 6, 100, 72, PAPER[0]); for (let y = 0; y < 70; y++) for (let x = 0; x < 98; x++) p.set(7 + x, 7 + y, (x === 32 || x === 65 || y === 35) ? PAPER[2] : (x === 33 || x === 66 || y === 36) ? PAPER[4] : hash(x >> 1, y >> 1) > 0.9 ? PAPER[2] : PAPER[3]);
    // the island as somebody walked it, not as a surveyor would draw it
    INK_MAP.forEach((row, j) => [...row].forEach((c, i) => { const x = 15 + i, y = 10 + j; if (c === '#') p.set(x, y, 0x5a3a24); else if (c === '~') p.set(x, y, 0xb9b48c); else if (c === '^') p.set(x, y, 0x8a6038); else if (c === '+') p.set(x, y, 0xd8c88c); }));
    // the farmhouse, the school, a light; and one island left blank in the west
    const cross = (x: number, y: number, c: number) => p.line(x - 2, y - 2, x + 2, y + 2, c).line(x - 2, y + 2, x + 2, y - 2, c); cross(51, 42, RED[2]); cross(51, 43, RED[1]);
    for (let a = 0; a < 6.28; a += 0.5) p.set(18 + Math.cos(a) * 5, 24 + Math.sin(a) * 4, 0x5a3a24); p.rect(17, 22, 2, 1, RED[1]).set(19, 23, RED[1]).set(18, 24, RED[1]).set(18, 26, RED[1]);
    for (let i = 0; i < 9; i++) p.set(23 + i * 3, 27 + i * 1.6 + Math.sin(i) * 1.2, 0x9a5a3a);
    for (const [x, y] of [[6, 6], [105, 6], [6, 77], [105, 77]]) p.set(x, y, -1); p.rect(96, 68, 10, 10, -1).poly([[96, 78], [96, 68], [106, 68]], PAPER, 4);
    p.line(95, 14, 95, 24, 0x5a3a24).line(92, 17, 95, 13, 0x5a3a24).line(98, 17, 95, 13, 0x5a3a24).line(91, 19, 99, 19, 0x5a3a24);
  }],
  badge: [84, 84, (p) => {
    p.ball(43, 45, 34, 34, ramp(0x2a1a14, 0x2a1a14, 0x2a1a14, 0x2a1a14, 0x2a1a14), false); p.ball(42, 42, 34, 34, BRASS); p.ball(42, 42, 30, 30, ramp(0x4a300e, 0x7a551a, 0xa87c2c, 0xc49436, 0xdcb050)); for (let a = 0; a < 6.283; a += 0.02) p.set(42 + Math.cos(a) * 29.4, 42 + Math.sin(a) * 29.4, a > 3.5 && a < 5.6 ? BRASS[1] : BRASS[4]);
    eight(p, 42, 43, 21, BRASS[0], 4); eight(p, 41, 42, 21, BRASS[4], 2); eight(p, 42, 42, 21, BRASS[3]);
    // seven small settings round the rim: six filled with pale enamel, the seventh empty
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 7, x = 42 + Math.cos(a) * 24.6, y = 42 + Math.sin(a) * 24.6; p.ball(x, y, 3.4, 3.4, BRASS); if (i) p.ball(x, y, 2.2, 2.2, BLUEGREEN, false).set(x - 1, y - 1, 0xffffff); else p.ball(x, y, 2.2, 2.2, ramp(0x1c1008, 0x1c1008, 0x2c1a0c, 0x3c2612, 0x3c2612), false); }
    p.line(20, 26, 30, 17, BRASS[4]).line(19, 29, 24, 23, 0xffffff);
  }],
  photo: [120, 90, (p) => {
    shade(p, 10, 80, 104, 6); p.rect(6, 5, 106, 77, 0x8a7252).rect(7, 6, 104, 75, 0xf4e8cc).rect(7, 6, 104, 1, 0xfffaea);
    const S = [0x4a3420, 0x6e5234, 0x97774e, 0xbf9f70, 0xdfc698, 0xf0e0b8]; // one brown, six depths of it
    for (let y = 0; y < 60; y++) for (let x = 0; x < 94; x++) { const n = hash(x >> 1, y) * 0.5; p.set(12 + x, 11 + y, y < 22 ? (y + n * 4 < 9 ? S[4] : S[5]) : y < 31 ? ((y * 3 + (x >> 3)) % 5 === 0 ? S[4] : S[3]) : (y - 31 + n * 3) % 9 < 1 ? S[2] : n > 0.44 ? S[2] : S[3]); }
    for (const [a, b, w] of [[14, 16, 18], [18, 14, 9], [70, 19, 24], [77, 17, 10]]) p.rect(a + 12, b, w, 2, 0xfaf0d2);
    // the headland, and the little light on it
    for (let x = 0; x < 52; x++) { const h = Math.round(11 * Math.sin((x / 52) * 1.5 + 0.15)); p.rect(54 + x, 44 - h, 1, h + 3, S[2]).set(54 + x, 44 - h, S[1]); }
    p.poly([[86, 35], [88, 22], [94, 22], [96, 35]], ramp(S[0], S[2], S[4], S[5], 0xfaf0d2), 2).rect(87, 27, 8, 2, S[2]).rect(86, 20, 10, 2, S[0]).rect(88, 16, 6, 4, S[0]).rect(89, 17, 4, 3, S[1]).poly([[86, 17], [91, 12], [96, 17]], ramp(S[0], S[1], S[1], S[2], S[3]), 2).rect(90, 31, 2, 4, S[0]);
    // the sun is behind whoever holds the camera: two people, and three shadows
    const who = (id: string, x: number, y: number) => { const c = personArt(id, 'down', -1), d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; for (const pass of [0, 1]) for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const o = (j * c.width + i) * 4; if (d[o + 3] < 90) continue; const up = PERSON_O[1] - j; if (!pass) { if (up > 0) p.set(x + i - PERSON_O[0] - up * 0.9, y - up * 0.42, S[1]); } else p.set(x + i - PERSON_O[0], y - up, S[Math.max(0, Math.min(5, Math.floor((d[o] * 0.35 + d[o + 1] * 0.5 + d[o + 2] * 0.15) / 256 * 6.6)))]); } };
    who('gramp', 66, 62); who('kidme', 80, 63);
    p.ball(33, 52, 5.4, 4.6, ramp(S[1], S[1], S[1], S[1], S[1]), false); for (let y = 0; y < 15; y++) p.rect(33 - 4 - Math.min(9, y * 1.5) + y * 0.4, 56 + y, 9 + Math.min(18, y * 3), 1, S[1]); p.line(22, 63, 18, 58, S[1], 3).line(18, 58, 29, 54, S[1], 3).line(45, 63, 48, 58, S[1], 3).line(48, 58, 38, 54, S[1], 3);
    p.rect(12, 74, 40, 1, 0xb8a078); for (const [a, w] of [[74, 6], [82, 9], [93, 5], [99, 4]]) p.rect(a, 75, w, 1, 0x6a5444); p.line(110, 6, 101, 15, 0xd8c8a0).line(8, 70, 16, 80, 0xd8c8a0);
  }],
  photoback: [120, 90, (p) => { shade(p, 10, 80, 104, 6); p.rect(6, 5, 106, 77, 0x8a7252).rect(7, 6, 104, 75, 0xe6d6b0); for (let i = 0; i < 90; i++) p.set(9 + hash(i, 1) * 100, 8 + hash(i, 2) * 70, 0xd2be92); const R = rnd(3); for (const [y, n] of [[34, 62], [44, 48]]) { let x = 24; while (x < 24 + n) { const w = 3 + Math.floor(R() * 7); p.rect(x, y, w, 2, 0x4a3c5c).rect(x + 1, y - 2, 1, 2, 0x4a3c5c); x += w + 3; } } p.line(110, 6, 101, 15, 0xc8b888); }],
  notebook: [96, 88, (p) => {
    shade(p, 14, 78, 72, 6);
    // seen shut, its fore edge towards us and three stubs sticking up near the back
    p.poly([[12, 18], [78, 8], [86, 62], [20, 76]], LEATHER, 2); p.poly([[20, 76], [86, 62], [87, 69], [21, 83]], CREAM, 2); p.line(21, 79, 86, 65, CREAM[1]).line(21, 81, 86, 67, CREAM[1]); p.line(12, 18, 20, 76, LEATHER[0], 3).line(16, 18, 24, 75, LEATHER[3], 1);
    for (const [x, y] of [[74, 10], [80, 58], [24, 70]]) p.poly([[x - 5, y - 1], [x + 4, y - 2], [x + 5, y + 5], [x - 3, y + 6]], BRASS, 2);
    p.poly([[32, 26], [66, 21], [69, 41], [35, 46]], PAPER, 3); p.line(38, 31, 62, 27, 0x6a4c5c).line(39, 35, 58, 32, 0x6a4c5c); eight(p, 52, 39, 5, 0x4a3c5c);
    for (const [x, h] of [[64, 6], [69, 8], [74, 5]]) p.poly([[x, 68], [x + 4, 67], [x + 4, 71 + h], [x + 2, 69 + h], [x, 72 + h]], CREAM, 3);
    p.line(30, 58, 44, 54, LEATHER[3]).line(52, 62, 60, 52, LEATHER[1]); p.poly([[52, 72], [56, 71], [57, 86], [54, 83], [52, 86]], RED, 2);
  }],
  halfkey: [84, 60, (p) => { shade(p, 12, 44, 62, 5); p.ball(20, 28, 14, 14, BRASS).ball(20, 28, 8, 8, ramp(0x1c100a, 0x2a1a14, 0x2a1a14, 0x2a1a14, 0x2a1a14), false); eight(p, 20, 28, 7, BRASS[4], 2); p.bar(33, 28, 66, 28, 5, BRASS).rect(38, 24, 3, 9, BRASS[1]).rect(43, 24, 2, 9, BRASS[3]); p.rect(67, 24, 2, 9, BRASS[4]).rect(68, 25, 1, 7, 0xffffff); }],
  drawernote: [96, 72, (p) => { shade(p, 10, 62, 78, 5); p.poly([[8, 10], [86, 6], [90, 58], [12, 64]], PAPER, 3); const R = rnd(19); for (const [y, n] of [[20, 52], [27, 60], [34, 36]]) { let x = 18; while (x < 18 + n) { const w = 2 + Math.floor(R() * 6); p.rect(x, y - x * 0.05, w, 1, 0x4a3c5c); x += w + 2; } } for (let i = 0; i < 7; i++) { const x = 24 + i * 8, y = [50, 46, 49, 44, 47, 51, 54][i]; if (i < 6) p.rect(x - 1, y, 3, 1, 0x3a4c8c).rect(x, y - 1, 1, 3, 0x3a4c8c); else for (let a = 0; a < 6.28; a += 0.7) p.set(x + 3 * Math.cos(a), y + 3 * Math.sin(a), RED[2]); } p.line(24, 50, 32, 46, 0x9a8c9c).line(32, 46, 40, 49, 0x9a8c9c).line(40, 49, 48, 44, 0x9a8c9c).line(48, 44, 56, 47, 0x9a8c9c).line(56, 47, 64, 51, 0x9a8c9c); }],
};
ART.badge7 = [ART.badge[0], ART.badge[1], (p) => { ART.badge[2](p); const [w, h] = ART.badge; void w; void h; seventh(p); }];
ART.cert = [150, 106, (p) => {
  shade(p, 14, 94, 122, 7); p.rect(6, 6, 136, 88, 0x8a6a40).rect(7, 7, 134, 86, 0xf2e4c0).rect(7, 7, 134, 1, 0xfffae4); for (let i = 0; i < 120; i++) p.set(9 + hash(i, 1) * 130, 9 + hash(i, 2) * 82, 0xe4d2a4);
  for (const q of [0, 2]) { p.rect(11 + q, 11 + q, 126 - q * 2, 1, q ? 0xc89c5c : 0x9a6a34).rect(11 + q, 88 - q, 126 - q * 2, 1, q ? 0xc89c5c : 0x9a6a34).rect(11 + q, 11 + q, 1, 78 - q * 2, q ? 0xc89c5c : 0x9a6a34).rect(136 - q, 11 + q, 1, 78 - q * 2, q ? 0xc89c5c : 0x9a6a34); }
  eight(p, 74, 27, 13, 0x9a6a34, 3); eight(p, 74, 27, 13, BRASS[3], 1);
  const R = rnd(31); for (const [y, n] of [[42, 70], [49, 54]]) { let x = 74 - n / 2; while (x < 74 + n / 2) { const w = 3 + Math.floor(R() * 7); p.rect(x, y, w, 1, 0x6a5444); x += w + 3; } }
  let px = 46, py = 64; for (let i = 0; i < 26; i++) { const x = 46 + i * 2.2, y = 63 + Math.sin(i * 1.3) * 3.4 + Math.sin(i * 0.4) * 1.6; p.line(px, py, x, y, 0x28305c, 2); px = x; py = y; } p.rect(42, 70, 64, 1, 0x9a8464);
  p.poly([[112, 76], [116, 96], [121, 91], [125, 97], [126, 76]], RED, 2); p.ball(119, 74, 9, 9, RED).ball(119, 74, 6, 6, ramp(0x7a1420, 0xa81e24, 0xc83028, 0xd83a2c, 0xf06a44), false); eight(p, 119, 74, 4, 0xffd0a0);
  for (let i = 0; i < 7; i++) { p.rect(20 + i * 6, 79 - Math.round(Math.sin(i * 0.52) * 4), 2, 2, i === 6 ? 0xf0a030 : 0x4460a0); }
}];
/** The wall behind the stone door, as it is looked at up close. */
ART.sevenwall = [170, 96, (p) => sevenWall(p, 0, 0, 170, 90)];
const made = new Map<string, HTMLCanvasElement>(), urls = new Map<string, string>();
export const itemArt = (id: string) => { let c = made.get(id); if (!c) { const [w, h, f] = ART[id], p = new Px(w, h); f(p); c = toCanvas(p.img()); made.set(id, c); } return c; };
export const itemUrl = (id: string) => { let u = urls.get(id); if (!u) urls.set(id, (u = itemArt(id).toDataURL())); return u; };
export const itemSize = (id: string): [number, number] => [ART[id][0], ART[id][1]];

// ---- the room in the city ------------------------------------------------
const NAVY = [0x10142c, 0x182040, 0x222c56, 0x303c6c, 0x465488];
const CITY: Record<string, Def> = {
  // a wide window: towers with their lights on, and rain running down the glass
  citywindow: { w: 100, h: 52, ox: 50, oy: 54, foot: null, wall: true, n: 8, draw: (p, _v, f) => {
    p.rect(-46, -52, 92, 42, 0x2c1a10).rect(-45, -51, 90, 40, WOOD[3]).rect(-45, -51, 90, 1, WOOD[4]).rect(-43, -49, 86, 36, NAVY[1]); for (let y = 0; y < 12; y++) p.rect(-43, -25 + y, 86, 1, y > 7 ? 0x4c4468 : y > 3 ? 0x383a62 : NAVY[2]);
    const R = rnd(41); let x = -43; while (x < 43) { const w = 6 + Math.floor(R() * 8), h = 9 + Math.floor(R() * 20); for (let i = 0; i < w && x + i < 43; i++) p.rect(x + i, -13 - h, 1, h, i ? NAVY[0] : NAVY[2]); for (let j = 2; j < h - 1; j += 3) for (let i = 1; i < w - 1; i += 2) if (x + i < 42 && R() > 0.56) p.set(x + i, -13 - h + j, R() > 0.8 ? 0x9cc4e8 : hash(x + i, j + (f >> 2)) > 0.96 ? NAVY[1] : 0xf4c868); x += w + (R() > 0.6 ? 2 : 0); }
    p.set(-18, -44, (f >> 2) ? 0xff6a50 : 0x7a2a30); p.rect(-43, -15, 86, 2, 0xc88a50); for (let i = 0; i < 9; i++) p.rect(-41 + i * 10, -14, 3, 1, 0xffdc8c);
    for (let i = 0; i < 26; i++) { const a = -43 + Math.floor(hash(i, 5) * 86), b = Math.floor(hash(i, 6) * 36 + f * (3 + (i % 3) * 1.5)) % 36; p.set(a, -49 + b, 0x8ea6cc).set(a, -48 + Math.min(35, b), 0x6c82ac); if (i % 5 === 0) p.set(a - 1, -49 + b, 0xc8d8f0); }
    for (const a of [-15, 14]) p.rect(a, -49, 2, 36, WOOD[2]).rect(a, -49, 1, 36, WOOD[4]); p.rect(-49, -12, 98, 5, 0x2c1a10).rect(-48, -11, 96, 3, WOOD[4]).rect(-48, -9, 96, 1, WOOD[2]);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.rect(s < 0 ? -48 + i : 40 + i, -53, 1, 42 - Math.abs(i - (s < 0 ? 0 : 8)) * 0.8, [BLUEGREEN[1], BLUEGREEN[2], BLUEGREEN[3]][(i * 2) % 3]); p.rect(-50, -54, 100, 2, 0x4a300e).rect(-50, -54, 100, 1, BRASS[3]);
    // on the sill: a cactus and an alarm clock
    p.ball(-30, -14, 3, 4, GREEN).rect(-32, -12, 5, 3, 0xb0582c); p.ball(32, -13, 3.4, 3.4, RED).ball(32, -13, 2, 2, CREAM, false).set(32, -14, 0x2a1a14);
  } },
  // the desk, from behind the one who sits at it: a book of problems, papers, a lamp that is on
  studydesk: { w: 76, h: 46, ox: 38, oy: 42, foot: [-33, -15, 33, 0], draw: (p) => {
    const y0 = -26; p.rect(-34, y0, 68, 26, WOOD[0]).rect(-33, y0 + 1, 66, 14, WOOD[3]).rect(-33, y0 + 1, 66, 1, WOOD[4]).rect(-33, y0 + 14, 66, 1, WOOD[1]).rect(-33, y0 + 15, 66, 10, WOOD[2]); for (const x of [-31, 16]) p.rect(x, -10, 15, 4, WOOD[1]).rect(x, -10, 15, 1, WOOD[3]).set(x + 7, -9, BRASS[3]).rect(x, -5, 15, 4, WOOD[1]).rect(x, -5, 15, 1, WOOD[3]).set(x + 7, -4, BRASS[3]); p.rect(-14, -10, 28, 10, 0x1c100c);
    // open book, a curve on the right page
    p.rect(-13, y0 + 3, 26, 10, 0x4a3020).rect(-12, y0 + 2, 12, 10, CREAM[4]).rect(1, y0 + 2, 12, 10, CREAM[4]).rect(0, y0 + 2, 1, 10, CREAM[1]); for (let j = 0; j < 4; j++) p.rect(-10, y0 + 4 + j * 2, 8 - (j % 2) * 2, 1, 0x8a8094); p.line(3, y0 + 10, 11, y0 + 10, 0x8a8094).line(3, y0 + 3, 3, y0 + 10, 0x8a8094); for (let x = 0; x < 8; x++) p.set(4 + x, y0 + 9 - x * x * 0.1, RED[2]);
    // scratch paper, one of them crumpled, a pen
    p.poly([[-31, y0 + 6], [-20, y0 + 4], [-18, y0 + 12], [-29, y0 + 14]], CREAM, 3).line(-28, y0 + 8, -22, y0 + 7, 0x6a6488).line(-27, y0 + 10, -22, y0 + 9, 0x6a6488); p.ball(-26, y0 + 2, 3, 2.6, CREAM); p.bar(14, y0 + 11, 20, y0 + 8, 1, BLUE);
    // the lamp
    p.ball(27, y0 + 8, 5, 2.4, STEEL).bar(27, y0 + 7, 29, y0 - 4, 1.2, STEEL).bar(29, y0 - 4, 23, y0 - 10, 1.2, STEEL).poly([[17, y0 - 6], [21, y0 - 13], [27, y0 - 10], [25, y0 - 3]], YELLOW, 2).rect(18, y0 - 5, 6, 1, 0xfffad0);
    p.box(-33, y0 - 4, 9, 6, RED).box(-32, y0 - 7, 8, 4, BLUE).box(-33, y0 - 10, 9, 4, GREEN);
  } },
  parcelbox: { w: 24, h: 22, ox: 12, oy: 19, foot: [-7, -7, 7, 0], draw: (p) => { p.rect(-8, -15, 17, 16, KRAFT[0]).rect(-7, -14, 15, 5, KRAFT[4]).rect(-7, -9, 15, 9, KRAFT[2]).rect(-7, -9, 15, 1, KRAFT[1]).rect(-1, -14, 2, 14, STRAW[3]).rect(-7, -5, 15, 1, STRAW[3]).ball(0, -13, 2.4, 1.6, STRAW).rect(4, -7, 3, 3, RED[2]); } },
  bag: { w: 20, h: 26, ox: 10, oy: 23, foot: [-6, -5, 6, 0], draw: (p) => { p.ball(0, -7, 7, 7, BLUEGREEN).rect(-6, -6, 13, 6, BLUEGREEN[2]).rect(-7, -1, 14, 1, BLUEGREEN[0]).box(-4, -7, 9, 5, BLUEGREEN).line(-3, -14, 0, -17, BLUEGREEN[0]).line(0, -17, 3, -14, BLUEGREEN[0]); } },
  sevenwall: { w: 124, h: 50, ox: 62, oy: 50, foot: null, wall: true, draw: (p) => sevenWall(p, -58, -46, 116, 40) },
  // a pine down across the stream, and what the winter has packed behind it
  pinejam: { w: 104, h: 50, ox: 52, oy: 34, foot: null, draw: (p) => {
    const N = ramp(0x12352c, 0x1f5a3c, 0x2c7044, 0x4a9050, 0x7ab868);
    for (let i = 0; i < 46; i++) { const x = -26 + hash(i, 1) * 50, y = -20 + hash(i, 2) * 13, a = hash(i, 3) * 2.4 - 0.4, l = 6 + hash(i, 4) * 9; p.line(x, y, x + Math.cos(a) * l, y - Math.sin(a) * l * 0.6, [0x4a3020, 0x6a4a30, 0x8c6844, 0x3a2416][i % 4], 1 + (i % 3 === 0 ? 1 : 0)); }
    p.bar(-46, -6, 40, -13, 5, WOOD); p.ball(-46, -6, 4, 5.4, ramp(0x6a4824, 0x9c7440, 0xc8a064, 0xdcb87c, 0xecd09c)); p.ball(-46, -6, 2, 2.8, ramp(0x8c5528, 0x8c5528, 0xb47a3c, 0xb47a3c, 0xb47a3c), false);
    for (let i = 0; i < 9; i++) p.line(-38 + i * 9, -9 - i * 0.7, -34 + i * 9, -8 - i * 0.7, WOOD[1]);
    for (const [x, y, l, d] of [[-20, -12, 12, -1], [-4, -13, 15, -1], [12, -14, 13, -1], [24, -14, 14, -1], [2, -4, 10, 1], [18, -5, 11, 1], [31, -7, 9, 1], [36, -13, 12, -1]]) for (let k = 0; k < l; k++) for (let q = -Math.round((l - k) * 0.42); q <= (l - k) * 0.42; q++) p.set(x + k * 0.55 + q, y + d * k * 0.75, N[k < 2 ? 1 : (q + k) % 3 === 0 ? 3 : q < 0 ? 2 : 1]);
    for (let i = 0; i < 26; i++) p.set(-30 + hash(i, 5) * 60, -22 + hash(i, 6) * 10, [0xc89c5c, 0x8c9a3a, 0xa8642c][i % 3]);
    for (let i = 0; i < 12; i++) p.rect(-28 + i * 5 + hash(i, 9) * 3, 1 + hash(i, 8) * 5, 3 + hash(i, 7) * 4, 1, 0xd8f2ff);
  } },
  poster: { w: 30, h: 36, ox: 15, oy: 42, foot: null, wall: true, draw: (p) => { p.rect(-12, -40, 25, 30, 0x1c1c34).rect(-11, -39, 23, 28, 0x24305c); for (let i = 0; i < 22; i++) p.set(-10 + hash(i, 8) * 21, -38 + hash(i, 9) * 20, 0xdce8ff); for (const [r, c] of [[9, 0x5a70b0], [6, 0x465488]]) for (let a = 0; a < 6.3; a += 0.08) p.set(Math.cos(a) * r, -26 + Math.sin(a) * r * 0.5, c); p.ball(0, -26, 2.6, 2.6, YELLOW, false).ball(8, -25, 1.6, 1.6, BLUEGREEN, false); p.rect(-8, -15, 17, 1, CREAM[3]).rect(-5, -13, 11, 1, CREAM[1]); } },
};
Object.assign(D, CITY);

// ---- skies: painted once at the picture's size, then only what moves
let sky: null | { w: number; h: number; seed: number; c: HTMLCanvasElement; st: [number, number, number, number][] } = null;
const box = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Bands of colour, dithered into one another. */
const bands = (g: CanvasRenderingContext2D, w: number, y0: number, y1: number, cols: number[]) => { const im = g.getImageData(0, y0, w, y1 - y0), n = cols.length - 1; for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < w; x++) { const v = (y / (y1 - y0)) * n, k = Math.min(n, Math.floor(v) + ((v % 1) * 16 > B4[(y & 3) * 4 + (x & 3)] + 0.5 ? 1 : 0)), c = cols[k], o = (y * w + x) * 4; im.data[o] = c >> 16; im.data[o + 1] = (c >> 8) & 255; im.data[o + 2] = c & 255; im.data[o + 3] = 255; } g.putImageData(im, 0, y0); };
/** The six that everyone can find, low in the west in a shallow bow, and the seventh, down where the sea and the land meet: a lamp, not a star. */
export const SEVEN: [number, number][] = [[0.2, 0.3], [0.29, 0.2], [0.4, 0.27], [0.5, 0.17], [0.61, 0.24], [0.71, 0.37], [0.8, 0.7]];
function nightSky(w: number, h: number) {
  if (sky && sky.w === w && sky.h === h) return sky;
  const c = box(w, h), g = c.getContext('2d', { willReadFrequently: true })!, hz = Math.round(h * 0.64), R = rnd(77), st: [number, number, number, number][] = [];
  bands(g, w, 0, hz, [0x0a0e26, 0x0e1430, 0x141c40, 0x1c2850, 0x283a66, 0x3a5078]);
  // the milky way: a soft slanting drift
  for (let i = 0; i < w * 5; i++) { const t = R(), x = t * w * 1.2 - w * 0.1, y = hz * (0.95 - t * 0.95) + (R() + R() + R() - 1.5) * h * 0.17; if (y > 0 && y < hz - 6) { g.fillStyle = R() > 0.93 ? '#8a9cd0' : R() > 0.5 ? '#26325e' : '#303e70'; g.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  for (let i = 0; i < (w * hz) / 330; i++) st.push([Math.floor(R() * w), Math.floor(R() * (hz - 8)), R(), R() * 6.28]);
  // the sea, and the west shore of the island before it
  bands(g, w, hz, h, [0x33486e, 0x22345a, 0x182644, 0x101a34]);
  g.fillStyle = '#16223c'; for (let x = 0; x < w; x++) { const a = x / w, y = 5 * Math.sin(a * 5 + 1) + 3 * Math.sin(a * 13) + (a < 0.55 ? 16 * Math.sin((a / 0.55) * 3.14) * (0.7 + 0.3 * Math.sin(a * 23)) : 0); g.fillRect(x, hz - Math.max(0, Math.round(y)) + (a > 0.62 && a < 0.93 ? 30 : 0), 1, Math.max(0, Math.round(y)) + 2); }
  // a headland on the right with a small dark tower on it
  g.fillStyle = '#0c1428'; for (let x = Math.round(w * 0.66); x < w; x++) { const a = (x - w * 0.66) / (w * 0.34), y = 17 * Math.sin(Math.min(1, a * 1.5) * 1.57) + 2 * Math.sin(a * 9), d = 3 + Math.round(h * 0.2 * Math.sin(Math.min(1, a * 1.1) * 1.57) + 2 * Math.sin(a * 26)); g.fillRect(x, hz + 3 - Math.round(y), 1, Math.round(y) + d); g.fillStyle = '#4a628c'; if (x % 5) g.fillRect(x, hz + 3 + d, 1, 1); g.fillStyle = '#0c1428'; }
  // the farm's own roofs and trees nearest to us
  const near = '#070c1c'; g.fillStyle = near; for (let x = 0; x < w; x++) { const a = x / w, y = h * 0.1 + 5 * Math.sin(a * 7) + 2 * Math.sin(a * 31); g.fillRect(x, h - Math.round(y), 1, Math.round(y)); }
  for (let i = 0; i < w / 15; i++) { const x = Math.floor(R() * w), k = 6 + Math.floor(R() * 13), y = h - Math.round(h * 0.1); if (x > w * 0.3 && x < w * 0.52) continue; if (R() > 0.5) for (let j = 0; j < k * 2; j++) g.fillRect(x - Math.floor(j / 4) - (j % 4 === 3 ? 2 : 0), y - k * 2 + j + 4, Math.floor(j / 4) * 2 + 1 + (j % 4 === 3 ? 4 : 0), 1); else { g.beginPath(); g.arc(x, y - k + 2, k * 0.8, 0, 7); g.arc(x + k * 0.7, y - k + 6, k * 0.6, 0, 7); g.fill(); g.fillRect(x, y - k, 2, k + 4); } }
  const hx = Math.round(w * 0.36), hy = h - Math.round(h * 0.1) + 4; g.fillRect(hx, hy - 18, 42, 22); for (let j = 0; j < 16; j++) g.fillRect(hx - 6 + j, hy - 18 - j, 54 - j * 2, 1); g.fillRect(hx + 30, hy - 42, 6, 14); g.fillStyle = '#f8c860'; g.fillRect(hx + 8, hy - 11, 6, 7); g.fillRect(hx + 24, hy - 11, 6, 7); g.fillStyle = near; g.fillRect(hx + 10, hy - 11, 1, 7); g.fillRect(hx + 26, hy - 11, 1, 7);
  return (sky = { w, h, seed: 1, c, st });
}
/** Night over the west of the island. blink 0..1: the light on the headland. seventh 0..1: the last of the seven. */
export function drawNight(g: CanvasRenderingContext2D, w: number, h: number, t: number, o: { blink?: number; seven?: number; seventh?: number; lit?: boolean; calm?: boolean } = {}) {
  const s = nightSky(w, h), hz = Math.round(h * 0.64); g.drawImage(s.c, 0, 0);
  for (const [x, y, k, p] of s.st) { const tw = o.calm ? 0.7 : 0.55 + 0.45 * Math.sin(t * (0.8 + k * 1.6) + p); g.globalAlpha = (k > 0.86 ? 1 : 0.35 + k * 0.5) * tw; g.fillStyle = k > 0.95 ? '#ffe4b8' : k > 0.6 ? '#eef4ff' : '#a4b8e4'; g.fillRect(x, y, 1, 1); if (k > 0.95) { g.globalAlpha *= 0.5; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
  g.globalAlpha = 1;
  // the seven
  const at = SEVEN.map(([a, b], i) => [Math.round(a * w), i === 6 ? hz - 31 : Math.round(b * hz * 1.05)] as const), sv = o.seven ?? 0;
  if (sv > 0) { g.fillStyle = '#7c94d0'; for (let i = 1; i < 7; i++) { const k = Math.max(0, Math.min(1, sv * 6 - i + 1)) * (i === 6 ? o.seventh ?? 0 : 1), [ax, ay] = at[i - 1], [bx, by] = at[i], n = Math.hypot(bx - ax, by - ay); for (let q = 6; q < n * k - 4; q += 4) g.fillRect(Math.round(ax + ((bx - ax) * q) / n), Math.round(ay + ((by - ay) * q) / n), 1, 1); } }
  at.forEach(([x, y], i) => { const k = i < 6 ? 1 : o.seventh ?? 0; if (k <= 0) return; if (i === 6) return; const r = 2 + (o.calm ? 0 : Math.round(0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3))); g.globalAlpha = 0.18 * k; g.fillStyle = i < 6 ? '#bcd0ff' : '#ffe0a0'; g.beginPath(); g.arc(x + 0.5, y + 0.5, 7, 0, 7); g.fill(); g.globalAlpha = k; g.fillStyle = i < 6 ? '#e8f0ff' : '#ffeab4'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 3, 3); g.globalAlpha = 1; });
  // moving water
  g.fillStyle = '#56709c'; for (let i = 0; i < 46; i++) { const y = hz + 3 + ((i * 7) % Math.round(h * 0.2)), x = (hash(i, 3) * w + Math.sin(t * 0.7 + i) * 4) | 0; g.globalAlpha = 0.16 + 0.24 * Math.max(0, Math.sin(t * 1.3 + i * 1.7)); if (x < w * 0.66 || y > hz + h * 0.25) g.fillRect(x, y, 3 + (i % 5) * 2, 1); }
  g.globalAlpha = 1;
  // the tower on the headland, dark or lit
  const lx = Math.round(w * 0.8), ly = hz - 12; g.fillStyle = '#0a1122'; g.fillRect(lx - 2, ly - 15, 5, 18); g.fillRect(lx - 3, ly - 17, 7, 2); g.fillRect(lx - 1, ly - 21, 3, 4); g.fillRect(lx - 2, ly - 22, 5, 1);
  const b = Math.max(o.blink ?? 0, o.lit ? 0.75 + 0.25 * Math.sin(t * 2) : 0);
  if (b > 0) { g.globalCompositeOperation = 'lighter'; for (const [r, a] of [[30, 0.045], [22, 0.06], [15, 0.09], [9, 0.16], [5, 0.3]]) { g.globalAlpha = a * b; g.fillStyle = '#ffd884'; g.beginPath(); g.arc(lx + 0.5, ly - 19, r, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = b; g.fillStyle = '#fff6d0'; g.fillRect(lx - 1, ly - 21, 3, 4); g.globalAlpha = 1; }
}
