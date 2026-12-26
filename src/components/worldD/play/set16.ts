// The one place of the story that is not on the island: the mainland quay at
// first light. It is a scene of its own (900 x 520 px), walked on and looked
// at just as the island is: people, the ferry and what stands about are drawn
// into it frame by frame and sorted by where they stand.
import { ramp, rnd, WOOD, STRAW, CREAM, RED, toCanvas, Px } from './pixel.ts';
import { drawAfloat, boatArt, type BoatKind } from './boats.ts';
import { furn } from './furn.ts';
import './art16.ts';
export type SetScene = { w: number; h: number; ground: (g: CanvasRenderingContext2D, t: number) => void; items: (t: number) => { y: number; draw: (g: CanvasRenderingContext2D) => void }[]; air?: (g: CanvasRenderingContext2D, t: number) => void; boat: { x: number; y: number; v: number; dir: number; people: null | ((g: CanvasRenderingContext2D) => void) } };
export const QUAY = { w: 900, h: 520, edge: 316, gang: [520, 322] as [number, number], in: [250, 404] as [number, number] };
const hash = (x: number, y: number) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const SKY = [0x34406e, 0x4c5488, 0x6e6898, 0x9a7ca4, 0xc8909c, 0xeaa88e, 0xf8c890, 0xfde2ac], SEA = [0xdcae98, 0xb49aa4, 0x8890aa, 0x647ca4, 0x4a6894, 0x3a567e], B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let base: HTMLCanvasElement | null = null;
function paint() {
  const W = QUAY.w, H = QUAY.h, E = QUAY.edge, p = new Px(W, H), HZ = 170;
  const band = (c: number[], v: number, x: number, y: number) => { const f = Math.max(0, Math.min(c.length - 1.001, v * (c.length - 1))), k = Math.floor(f); return c[k + ((f - k) * 16 > B4[(y & 3) * 4 + (x & 3)] + 0.5 ? 1 : 0)]; };
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) p.set(x, y, band(SKY, (y / HZ) ** 1.15, x, y));
  // long thin clouds lit from under
  const R = rnd(12); for (let i = 0; i < 26; i++) { const x = R() * W, y = 34 + R() * 104, w = 40 + R() * 150; for (let a = 0; a < w; a++) { const h = Math.round(2.4 * Math.sin((a / w) * 3.14) + (hash(a >> 3, i) - 0.5) * 2); for (let b = 0; b < h; b++) p.set(x + a, y + b, b === h - 1 ? 0xffd4a4 : y < 80 ? 0x8a76a0 : 0xd89a98); } }
  // the sun is just under the edge of the world
  for (let y = HZ - 46; y < HZ; y++) for (let x = 520; x < 820; x++) { const d = Math.hypot((x - 670) / 150, (y - HZ) / 46); if (d < 1 && (1 - d) * 16 > B4[(y & 3) * 4 + (x & 3)] * 1.1) p.set(x, y, d < 0.35 ? 0xfff6cc : 0xffe2a0); }
  // the city behind: two ranks of towers, the farther fainter
  for (const [col, lit, sd, hh, st] of [[0x8a7698, 0, 5, 74, 0], [0x584e78, 1, 9, 58, 3]] as const) { const q = rnd(sd); let x = -4; while (x < W) { const w = 14 + Math.floor(q() * 26), top = 14 + Math.floor(q() * hh * (x > 560 && x < 780 ? 0.4 : 1)); p.rect(x, HZ - top, w, top, col); if (q() > 0.7) p.rect(x + (w >> 1), HZ - top - 9, 1, 9, col); if (lit) for (let j = 4; j < top - 3; j += 5) for (let i = 3; i < w - 3; i += 4) if (q() > 0.72) p.rect(x + i, HZ - top + j, 2, 2, q() > 0.3 ? 0xffd48c : 0xb8c4e0); x += w + st + Math.floor(q() * 5); } }
  p.rect(0, HZ - 3, W, 4, 0x443e66);
  for (let y = HZ; y < E + 4; y++) for (let x = 0; x < W; x++) { const n = hash(x >> 3, y) * 0.12; p.set(x, y, band(SEA, (y - HZ) / (E - HZ) + n - 0.06, x, y)); }
  for (let y = HZ + 1; y < E - 40; y += 2) { const s = 10 + (y - HZ) * 0.5; for (let i = 0; i < 7; i++) { const x = 670 + (hash(i, y) - 0.5) * s * 3; p.rect(x, y, 4 + hash(y, i) * 9, 1, y < HZ + 50 ? 0xffe8b4 : 0xf0c4a0); } }
  // the quay: big granite setts, worn paler where people walk, a coping stone at the edge
  const G = [0x4a4a62, 0x5e5e76, 0x73728a, 0x878599, 0x9d99a8]; for (let y = E; y < H; y++) for (let x = 0; x < W; x++) { const r = Math.floor((y - E) / 11), o = (r % 2) * 13 + Math.floor(hash(r, 4) * 5), cx = Math.floor((x + o) / 26), a = (x + o) % 26, b = (y - E) % 11, n = hash(x >> 1, y >> 1), way = Math.exp(-(((y - 400) / 46) ** 2)), k = 1.7 + hash(cx, r) * 0.8 + way * 0.8 + (n - 0.5) * 0.5; p.set(x, y, a === 0 || b === 0 ? G[0] : a === 1 || b === 1 ? G[Math.min(4, Math.round(k + 0.8))] : G[Math.max(1, Math.min(4, Math.round(k)))]); }
  p.rect(0, E - 1, W, 13, 0x2e2c44); for (let x = 0; x < W; x += 44) { p.rect(x + 1, E, 43, 10, 0x9d99a8).rect(x + 1, E, 43, 1, 0xd8ccc8).rect(x + 1, E + 9, 43, 1, 0x73728a); for (let i = 0; i < 9; i++) p.set(x + 2 + hash(x, i) * 40, E + 2 + hash(i, x) * 7, 0x878599); }
  // rails let into the stone, a puddle or two with the sky in them
  for (const y of [452, 468]) p.rect(0, y, W, 2, 0x3a3850).rect(0, y, W, 1, 0xb8b4c0);
  for (const [cx, cy, rx, ry] of [[342, 428, 30, 6], [610, 392, 22, 5], [718, 440, 34, 7], [150, 372, 20, 4]]) for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2 + (hash((x + cx) >> 2, y) - 0.5) * 0.3; if (d < 1) p.set(cx + x, cy + y, d > 0.82 ? 0x54536e : y < -ry * 0.2 ? 0x9a86a4 : 0xc89aa0); }
  return toCanvas(p.img());
}
const LAMP = ramp(0x1c1c2c, 0x30304a, 0x46486a, 0x666a8e, 0x9aa0c0);
const small = new Map<string, HTMLCanvasElement>();
const art = (id: string, w: number, h: number, ox: number, oy: number, f: (p: Px) => void) => { let c = small.get(id); if (!c) { const p = new Px(w, h, ox, oy); f(p); small.set(id, (c = toCanvas(p.img()))); } return c; };
const lampPost = () => art('lamp', 22, 74, 11, 70, (p) => { p.rect(-4, -4, 9, 4, LAMP[1]).rect(-4, -4, 9, 1, LAMP[3]).rect(-1, -52, 3, 48, LAMP[1]).rect(-1, -52, 1, 48, LAMP[3]).rect(-5, -64, 11, 12, LAMP[0]).rect(-4, -63, 9, 10, 0xffd884).rect(-3, -62, 4, 8, 0xfff4c8).rect(0, -64, 1, 12, LAMP[1]); p.poly([[-7, -63], [0, -70], [8, -63]], LAMP, 2); });
const bollard = () => art('bol', 14, 16, 7, 14, (p) => { p.rect(-4, -10, 8, 10, LAMP[1]).rect(-4, -10, 2, 10, LAMP[3]).ball(0, -10, 5, 3, LAMP); });
const bench = () => art('bench', 46, 24, 23, 21, (p) => { for (const x of [-18, 15]) p.rect(x, -8, 3, 8, LAMP[1]); p.rect(-21, -19, 43, 3, WOOD[1]).rect(-21, -19, 43, 1, WOOD[4]).rect(-21, -14, 43, 3, WOOD[1]).rect(-21, -14, 43, 1, WOOD[3]).rect(-21, -10, 43, 5, WOOD[2]).rect(-21, -10, 43, 1, WOOD[4]).rect(-21, -6, 43, 1, WOOD[0]); });
/** Where tickets are sold; shut at this hour but for one window. */
const hut = () => art('hut', 118, 104, 59, 98, (p) => {
  const W = ramp(0x2c3050, 0x465078, 0x5e6c98, 0x7c8cb4, 0xa8b4d0); p.rect(-48, -54, 97, 54, W[0]).rect(-47, -53, 95, 52, W[2]); for (let y = -50; y < -2; y += 6) p.rect(-47, y, 95, 1, W[1]).rect(-47, y + 1, 95, 1, W[3]); p.rect(-48, -4, 97, 4, W[0]);
  p.poly([[-57, -52], [-46, -80], [47, -80], [58, -52]], ramp(0x3c1c30, 0x6a3048, 0x8e4458, 0xb0606c, 0xd88c8c), 2); for (let i = 0; i < 4; i++) p.line(-54 + i * 2.6, -58 - i * 6, 55 - i * 2.6, -58 - i * 6, 0x6a3048); p.rect(-57, -53, 116, 3, 0x3c1c30);
  p.rect(-34, -42, 30, 22, 0x2a1c18).rect(-32, -40, 26, 18, 0xffd488).rect(-32, -40, 26, 5, 0xffeebc).rect(-20, -40, 2, 18, 0x5a3a28).rect(-36, -20, 34, 4, WOOD[1]).rect(-36, -20, 34, 1, WOOD[4]); p.rect(14, -42, 22, 42, 0x2a1c18).rect(16, -40, 18, 39, 0x5a4a6a).rect(18, -38, 14, 12, 0x3c3854).set(31, -19, STRAW[3]).set(31, -18, STRAW[3]);
  p.rect(-30, -66, 60, 11, 0x2a1c18).rect(-29, -65, 58, 9, CREAM[3]); for (let i = 0; i < 9; i++) p.rect(-24 + i * 5.4, -62, 3, 3, i % 3 ? 0x5a3a44 : 0x8a4a54);
  p.rect(40, -36, 6, 14, RED[2]).rect(40, -36, 6, 1, RED[4]).rect(41, -31, 4, 1, 0x2a1c18);
});
export function quay(): SetScene {
  const boat: SetScene['boat'] = { x: 560, y: 286, v: 0, dir: 1, people: null }, kind: BoatKind = 'ferry';
  const at = (c: HTMLCanvasElement, ox: number, oy: number, x: number, y: number, sh = 9) => ({ y, draw: (g: CanvasRenderingContext2D) => { g.fillStyle = 'rgba(20,18,44,.32)'; g.fillRect(x - sh, y - 2, sh * 2 + 6, 4); g.drawImage(c, x - ox, y - oy); } });
  const f = (k: string, v: number, x: number, y: number) => { const q = furn(k, v); return at(q.c, q.ox, q.oy, x, y, 8); };
  const still = [at(hut(), 59, 98, 330, 366, 46), ...[120, 440, 640, 800].map((x) => at(lampPost(), 11, 70, x, 344, 4)), ...[400, 470, 610, 700, 760].map((x) => at(bollard(), 7, 14, x, 330, 4)), at(bench(), 23, 21, 200, 372, 20), f('crate', 0, 676, 372), f('crate', 1, 696, 380), f('barrel', 0, 660, 384), f('fishcrate', 0, 734, 366), f('rope', 0, 436, 372), f('crate', 1, 62, 380), f('luggage', 0, 388, 372)];
  boatArt(kind);
  return {
    w: QUAY.w, h: QUAY.h, boat,
    ground: (g, t) => {
      g.drawImage((base ??= paint()), 0, 0);
      // small light on the water
      for (let i = 0; i < 90; i++) { const x = (hash(i, 7) * 900 + Math.sin(t * 0.5 + i) * 6) | 0, y = 176 + ((hash(i, 8) * 134) | 0), a = Math.sin(t * 1.4 + i * 1.9); if (a < 0.1) continue; g.globalAlpha = a * 0.5; g.fillStyle = Math.abs(x - 670) < 90 ? '#ffe9bc' : '#c8b8cc'; g.fillRect(x, y, 3 + (i % 4) * 2, 1); }
      g.globalAlpha = 1;
      if (boat.v > 0.03) { g.fillStyle = '#e8dcdc'; for (let i = 0; i < 40; i++) { const u = i / 40, x = boat.x - 58 - u * 190 * Math.min(1, boat.v * 2), y = boat.y + 12 + Math.sin(i * 2.1 + t * 3) * (2 + u * 7); g.globalAlpha = (1 - u) * 0.75 * Math.min(1, boat.v * 3); g.fillRect(x, y, 5 - u * 3, 1 + (i % 2)); } g.globalAlpha = 1; }
      drawAfloat(g, kind, boat.x, boat.y, boat.dir, t, boat.v, boat.people ? () => boat.people!(g) : undefined);
      // the coping hides the foot of the hull; the gangway lies over it
      g.drawImage(base!, 0, QUAY.edge - 1, 900, 40, 0, QUAY.edge - 1, 900, 40);
      if (boat.v < 0.01 && boat.x < 570) { const [x, y] = QUAY.gang; g.fillStyle = '#3a2414'; g.fillRect(x - 11, y - 34, 24, 42); for (let j = 0; j < 13; j++) { g.fillStyle = j % 2 ? '#b08050' : '#c89864'; g.fillRect(x - 10, y - 33 + j * 3, 22, 3); g.fillStyle = '#7a5230'; g.fillRect(x - 10, y - 31 + j * 3, 22, 1); } g.fillStyle = '#2c2c44'; for (const s of [-12, 12]) for (const q of [-34, -14, 6]) g.fillRect(x + s, y + q - 8, 2, 10); }
    },
    items: () => still,
    air: (g, t) => {
      g.save(); g.globalCompositeOperation = 'lighter'; for (const x of [120, 440, 640, 800]) for (const [r, a] of [[26, 0.05], [16, 0.08], [8, 0.16]]) { g.fillStyle = `rgba(255,206,120,${a})`; g.beginPath(); g.arc(x, 344 - 58, r, 0, 7); g.fill(); }
      g.restore();
      // gulls going round
      for (let i = 0; i < 7; i++) { const a = t * (0.18 + (i % 3) * 0.05) + i * 1.7, x = 470 + Math.cos(a) * (120 + i * 34), y = 210 + Math.sin(a * 1.3) * 34 - i * 7, w = Math.sin(t * 6 + i) > 0 ? 1 : 0; g.fillStyle = '#f8f0f0'; g.fillRect(x - 5, y - w, 4, 1); g.fillRect(x + 2, y - w, 4, 1); g.fillRect(x - 2, y + 1 - w, 5, 2); g.fillStyle = '#6a6480'; g.fillRect(x - 6, y - w - (w ? 1 : -1), 2, 1); g.fillRect(x + 6, y - w - (w ? 1 : -1), 2, 1); }
      // thin mist lying on the water
      for (let i = 0; i < 6; i++) { const y = 214 + i * 19, x = ((t * (4 + i) + i * 170) % 1100) - 200; g.fillStyle = 'rgba(248,226,214,.10)'; g.fillRect(x, y, 260, 5); g.fillRect(x + 40, y - 3, 150, 11); }
    },
  };
}
