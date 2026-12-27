// The islanders (round 9): sixteen people of the town and the farmland, at
// the old hero's own scale (25 px tall) but each with a build, dress and
// hair of their own; plus the 48 px portraits used in conversation.
import { Px, ramp, toCanvas, type Ramp } from './pixel.ts';
import { CAST14 } from './cast14.ts';
import { WHO } from './who.ts';
const SK: Record<string, Ramp> = { fair: ramp(0x6e3c28, 0xc88a60, 0xecb888, 0xfad4a8, 0xffe8c8), tan: ramp(0x5a2e1c, 0xa86c44, 0xcc9260, 0xe4b080, 0xf8d0a4), deep: ramp(0x34180f, 0x6c4028, 0x90603c, 0xb08054, 0xd0a47a) };
const C = {
  black: ramp(0x14101c, 0x262032, 0x3c3450, 0x5c5478, 0x8a84a8), brown: ramp(0x2c160e, 0x54301c, 0x7c4a2a, 0xa86c40, 0xd09c68), blond: ramp(0x6a4414, 0xb07c28, 0xdcac44, 0xf4d070, 0xfff0b0), grey: ramp(0x44444e, 0x787884, 0xa4a4ae, 0xcccdd2, 0xf4f4f4), red: ramp(0x541408, 0x94301a, 0xc85428, 0xe88448, 0xffbc84),
  navy: ramp(0x141a38, 0x24305c, 0x384a84, 0x5a70b0, 0x90a4dc), teal: ramp(0x103834, 0x1c5c54, 0x2e8678, 0x50b0a0, 0x94dccc), green: ramp(0x18361c, 0x2c5c2c, 0x468442, 0x70ac5c, 0xa8d88c), wine: ramp(0x3c1020, 0x701e34, 0xa0344c, 0xcc5c70, 0xf09ca8), cream: ramp(0x7a6a50, 0xb8a888, 0xe0d4b8, 0xf6efdc, 0xffffff), gold: ramp(0x6a4210, 0xac741c, 0xdca434, 0xf6cc5c, 0xffeea4), violet: ramp(0x2c1c4c, 0x4c3480, 0x7454ac, 0x9c80d0, 0xccb8f0), orange: ramp(0x6a2a0c, 0xac4c18, 0xdc7c2c, 0xf4a854, 0xffd498), leather: ramp(0x2e1a10, 0x54321e, 0x7e5030, 0xa87448, 0xd0a070), sky: ramp(0x1c4060, 0x34688c, 0x5494b8, 0x88bcd8, 0xc4e4f4), khaki: ramp(0x322e20, 0x5a543c, 0x827a58, 0xa69e78, 0xcac4a0),
};
type Hair = 'short' | 'bun' | 'long' | 'bald' | 'braids' | 'bob' | 'curly' | 'tail' | 'plait' | /** not a hair left */ 'shaved';
export type Look = { skin: keyof typeof SK; hair: Hair; hairC: keyof typeof C; top: keyof typeof C; legs: keyof typeof C; skirt?: boolean; apron?: keyof typeof C; beard?: boolean; glasses?: boolean; hat?: 'cap' | 'straw' | 'chef' | 'captain' | 'hood' | 'bandana' | 'beret' | 'beanie' | 'wide'; hatC?: keyof typeof C; child?: boolean; coat?: boolean; extra?: 'book' | 'hammer'; freckles?: boolean; /** a moustache on its own */ stache?: boolean; /** the chain of office */ chain?: boolean; badge?: 'paw' | 'star'; /** laughter lines */ lined?: boolean; scarf?: keyof typeof C; brow?: boolean; lens?: boolean; smile?: boolean; /** a long, narrow face */ lean?: boolean; /** a short clipped moustache */ clipped?: boolean; /** a stand-collar jacket, buttoned, four pockets */ tunic?: boolean };
export type Person = { id: string; zh: string; en: string; role: [string, string]; look: Look };
/** How each of them looks. Names, ages and work are in who.ts. */
const LOOKS: { id: string; look: Look }[] = [
  { id: 'chen', look: { skin: 'fair', hair: 'short', hairC: 'grey', top: 'navy', legs: 'black', glasses: true, coat: true, beard: true } },
  { id: 'mira', look: { skin: 'tan', hair: 'bun', hairC: 'black', top: 'teal', legs: 'teal', skirt: true, glasses: true } },
  { id: 'lin', look: { skin: 'fair', hair: 'long', hairC: 'brown', top: 'violet', legs: 'violet', skirt: true, glasses: true, scarf: 'cream' } },
  { id: 'bao', look: { skin: 'tan', hair: 'bald', hairC: 'brown', top: 'green', legs: 'brown', apron: 'cream', beard: true } },
  { id: 'rosa', look: { skin: 'deep', hair: 'curly', hairC: 'black', top: 'cream', legs: 'wine', apron: 'cream', hat: 'chef', hatC: 'cream' } },
  { id: 'gard', look: { skin: 'tan', hair: 'short', hairC: 'black', top: 'wine', legs: 'black', apron: 'leather', beard: true, extra: 'hammer' } },
  { id: 'ada', look: { skin: 'fair', hair: 'bob', hairC: 'red', top: 'gold', legs: 'brown', skirt: true, apron: 'cream' } },
  { id: 'hale', look: { skin: 'tan', hair: 'short', hairC: 'grey', top: 'navy', legs: 'navy', beard: true, hat: 'captain', hatC: 'cream', coat: true } },
  { id: 'nan', look: { skin: 'deep', hair: 'tail', hairC: 'black', top: 'orange', legs: 'navy', hat: 'bandana', hatC: 'wine' } },
  { id: 'wen', look: { skin: 'fair', hair: 'bun', hairC: 'grey', top: 'wine', legs: 'wine', skirt: true, glasses: true, scarf: 'cream' } },
  { id: 'toby', look: { skin: 'tan', hair: 'short', hairC: 'brown', top: 'sky', legs: 'navy', child: true } },
  { id: 'ivy', look: { skin: 'deep', hair: 'braids', hairC: 'black', top: 'gold', legs: 'teal', skirt: true, child: true, extra: 'book' } },
  { id: 'dov', look: { skin: 'fair', hair: 'short', hairC: 'red', top: 'leather', legs: 'navy', beard: true, hat: 'cap', hatC: 'gold' } },
  { id: 'fern', look: { skin: 'tan', hair: 'tail', hairC: 'brown', top: 'green', legs: 'leather', hat: 'wide', hatC: 'leather', scarf: 'wine' } },
  { id: 'pip', look: { skin: 'fair', hair: 'curly', hairC: 'blond', top: 'sky', legs: 'cream', apron: 'cream' } },
  { id: 'iris', look: { skin: 'deep', hair: 'long', hairC: 'black', top: 'green', legs: 'orange', skirt: true, apron: 'wine', hat: 'bandana', hatC: 'green' } },
  { id: 'mei', look: { skin: 'fair', hair: 'short', hairC: 'brown', top: 'wine', legs: 'black', coat: true, stache: true, chain: true, lined: true } },
  { id: 'sol', look: { skin: 'tan', hair: 'short', hairC: 'black', top: 'gold', legs: 'navy', glasses: true, hat: 'beret', hatC: 'navy' } },
  { id: 'cora', look: { skin: 'deep', hair: 'bun', hairC: 'black', top: 'cream', legs: 'wine', apron: 'wine' } },
  { id: 'quill', look: { skin: 'tan', hair: 'curly', hairC: 'grey', top: 'leather', legs: 'green', glasses: true, beard: true, coat: true } },
  { id: 'xu', look: { skin: 'fair', hair: 'tail', hairC: 'black', top: 'cream', legs: 'teal', coat: true } },
  { id: 'kit', look: { skin: 'fair', hair: 'curly', hairC: 'black', top: 'orange', legs: 'green', child: true } },
  { id: 'lark', look: { skin: 'tan', hair: 'bob', hairC: 'blond', top: 'navy', legs: 'navy', hat: 'cap', hatC: 'wine' } },
  { id: 'bram', look: { skin: 'deep', hair: 'short', hairC: 'grey', top: 'orange', legs: 'brown', apron: 'leather', beard: true, hat: 'cap', hatC: 'brown' } },
  { id: 'tang', look: { skin: 'fair', hair: 'braids', hairC: 'red', top: 'gold', legs: 'violet', apron: 'violet', freckles: true, badge: 'paw' } },
  { id: 'mok', look: { skin: 'tan', hair: 'bald', hairC: 'black', top: 'sky', legs: 'navy', apron: 'teal', hat: 'beanie', hatC: 'navy', brow: true } },
  { id: 'fen', look: { skin: 'tan', hair: 'long', hairC: 'grey', top: 'teal', legs: 'leather', beard: true, hat: 'wide', hatC: 'teal' } },
  { id: 'suli', look: { skin: 'deep', hair: 'tail', hairC: 'brown', top: 'gold', legs: 'navy', skirt: true, scarf: 'teal', freckles: true } },
  { id: 'otto', look: { skin: 'fair', hair: 'short', hairC: 'blond', top: 'green', legs: 'leather', beard: true, hat: 'straw', hatC: 'leather' } },
  { id: 'june', look: { skin: 'tan', hair: 'braids', hairC: 'blond', top: 'sky', legs: 'cream', skirt: true, hat: 'straw', hatC: 'gold' } },
  { id: 'milo', look: { skin: 'fair', hair: 'curly', hairC: 'red', top: 'cream', legs: 'brown', apron: 'cream' } },
  { id: 'lys', look: { skin: 'deep', hair: 'bob', hairC: 'grey', top: 'wine', legs: 'navy', coat: true } },
];
export const PEOPLE: Person[] = [...LOOKS, ...CAST14].map((p) => ({ ...p, en: WHO[p.id].name[0], zh: WHO[p.id].name[1], role: WHO[p.id].job }));
/** Two who are only ever remembered: on the photograph, and in what comes back when it is looked at. */
export const PAST: Person[] = [
  { id: 'gramp', zh: '爷爷', en: 'Grandpa', role: ['', ''], look: { skin: 'tan', hair: 'short', hairC: 'grey', top: 'green', legs: 'brown', hat: 'straw', hatC: 'gold' } },
  /** the hand who works the plank on every ferry: a uniform and no name of their own */
  { id: 'crew', zh: '船员', en: 'Deckhand', role: ['', ''], look: { skin: 'tan', hair: 'short', hairC: 'brown', top: 'navy', legs: 'cream', hat: 'cap', hatC: 'cream' } },
  { id: 'kidme', zh: '小时候的你', en: 'You, long ago', role: ['', ''], look: { skin: 'fair', hair: 'short', hairC: 'brown', top: 'sky', legs: 'brown', child: true } },
];
export const personOf = (id: string) => (PEOPLE.find((p) => p.id === id) ?? PAST.find((p) => p.id === id))!;
export type Face = 'side' | 'down' | 'up';
const cache = new Map<string, HTMLCanvasElement>();
export const PERSON_O = [12, 30] as const;
/** step: -1 standing, 0..7 walking. act: 'sit' on a seat, 'w0'..'w3' busy with both hands, or 'v0', 'v1' waving. */
export function personArt(id: string, face: Face, step: number, blink = false, act = ''): HTMLCanvasElement {
  const key = id + face + step + (blink ? 'b' : '') + act;
  const hit = cache.get(key);
  if (hit) return hit;
  const L = personOf(id).look, s = SK[L.skin], h = C[L.hairC], t = C[L.top], g = C[L.legs], p = new Px(24, 32, 12, 30), side = face === 'side', up = face === 'up';
  const w = step >= 0, gait = w ? [0, 1, 2, 1, 0, -1, -2, -1][step] : 0, bob = w && step % 4 !== 0 ? -1 : 0, k = L.child ? 5 : 0, sit = act === 'sit', busy = act[0] === 'w' ? +act[1] : -1, y0 = bob + k + (sit ? (k ? 1 : 3) : 0);
  // seated: the lap comes forward, the shins hang from it
  if (sit && !up) {
    const lap = L.skirt || L.coat ? (L.skirt ? g : t) : g;
    if (side) p.rect(-2, -5, 7, 3, lap[2]).rect(-2, -5, 7, 1, lap[3]).rect(3, -2, 3, 2, g[1]).rect(3, 0, 4, 2, C.leather[0]);
    else for (const d of [-1, 1]) { const x = d < 0 ? -4 : 1; p.rect(x, -5, 4, 4, lap[d > 0 ? 2 : 3]).rect(x, -5, 4, 1, lap[4]).rect(x, -1, 3, 1, g[1]).rect(x, 0, 3, 2, C.leather[0]); }
  }
  // legs, then the skirt or coat over them
  if (!sit) for (const d of [-1, 1]) { const fx = side ? d + gait * d : d * 2 - (d > 0 ? 0 : 1), lift = w && gait * d > 0 ? 1 : 0; p.rect(fx - 1, -6 + (k ? 1 : 0), 3, 5 - (k ? 1 : 0) - lift, g[d > 0 ? 2 : 1]); p.rect(fx - 1, -2 - lift, side ? 4 : 3, 2, C.leather[0]).set(fx - 1, -2 - lift, C.leather[2]); }
  const B = (x: number, y: number, ww: number, hh: number, r: Ramp) => { p.rect(x, y, ww, hh, r[2]).rect(x, y, 1, hh, r[3]).rect(x + ww - 1, y, 1, hh, r[1]); };
  const top = -13 + y0, wide = side ? 6 : 8, bx = side ? -3 : -4;
  B(bx, top, wide, 7, t);
  p.rect(bx, top + 6, wide, 1, t[1]).rect(bx + 1, top, wide - 2, 1, t[4]);
  if (L.skirt && !sit) { B(bx - 1, top + 6, wide + 2, 4 - (k ? 1 : 0), g); p.rect(bx - 1, top + 9 - (k ? 1 : 0), wide + 2, 1, g[1]); for (let i = bx; i < bx + wide; i += 3) p.rect(i, top + 7, 1, 3 - (k ? 1 : 0), g[1]); }
  if (L.coat) { B(bx - 1, top + 5, wide + 2, sit ? 2 : 4, t); if (!up) p.rect(0, top + 1, 1, 8, t[0]).set(1, top + 2, C.gold[3]).set(1, top + 5, C.gold[3]); }
  if (L.tunic) { p.rect(bx + 1, top - 1, wide - 2, 2, t[3]).rect(bx + 1, top + 1, wide - 2, 1, t[1]); if (!up) { p.rect(side ? 1 : 0, top + 1, 1, 6, t[1]); for (const y of [2, 4]) p.set(side ? 1 : 0, top + y, C.gold[3]); if (!side) p.rect(-3, top + 3, 2, 1, t[1]).rect(2, top + 3, 1, 1, t[0]); } }
  if (L.apron && !up) { const a = C[L.apron]; p.rect(side ? 0 : -2, top + 1, side ? 3 : 4, 3, a[2]); p.rect(side ? 0 : -3, top + 4, side ? 4 : 6, L.skirt ? 5 : 4, a[2]).rect(side ? 0 : -3, top + 4, 1, 4, a[4]).rect(side ? 0 : -3, top + 4, side ? 4 : 6, 1, a[1]); }
  if (L.apron && up) p.rect(-3, top + 5, 6, 1, C[L.apron][2]).rect(-1, top + 5, 2, 3, C[L.apron][3]);
  // arms
  if (busy >= 0) {
    // both hands at the work in front, one up as the other goes down
    for (const d of side ? [1] : [-1, 1]) {
      const v = [0, 1, 0, -1][busy] * d, ay = top + 1;
      if (side) p.rect(-1, ay, 2, 3, t[1]).rect(1, ay + 2 + v, 3, 2, t[2]).rect(4, ay + 2 + v, 2, 2, s[3]);
      else if (up) p.rect(d * 5 - (d > 0 ? 1 : 0), ay, 2, 3 + (v > 0 ? 1 : 0), t[d > 0 ? 1 : 3]);
      else p.rect(d * 5 - (d > 0 ? 1 : 0), ay, 2, 4, t[d > 0 ? 1 : 3]).rect(d < 0 ? -4 : 2, ay + 3 + v, 3, 2, t[d > 0 ? 1 : 3]).rect(d < 0 ? -2 : 1, ay + 3 + v, 2, 2, s[3]);
    }
  } else if (act[0] === 'v') {
    // one hand up, waving
    const q = +act[1];
    if (!side) p.rect(-5, top + 1, 2, 4, t[3]).rect(-5, top + 5, 2, 2, s[3]).rect(up ? -6 : 5, top - 3, 2, 5, t[2]).rect((up ? -6 : 5) + (q ? (up ? -1 : 1) : 0), top - 5, 2, 2, s[3]);
    else p.rect(-1, top + 1, 2, 4, t[2]).rect(4, top - 3, 2, 5, t[2]).rect(4 + q, top - 5, 2, 2, s[3]);
  } else for (const d of side ? [1] : [-1, 1]) { const ax = side ? -1 + gait : d * 5 - (d > 0 ? 1 : 0), ay = top + 1 + (side ? 0 : Math.round(gait * d * 0.5)); p.rect(ax, ay, 2, 4, t[d > 0 ? 1 : 3]).rect(ax, ay + 4, 2, 2, s[3]); }
  // head
  const hy = -23 + y0, H = (x: number, y: number, ww: number, hh: number, c: number) => p.rect(x, hy + y, ww, hh, c);
  if (L.hair === 'long' && !up) H(-5, 3, side ? 5 : 10, 10, h[1]);
  H(-4, 1, 9, 9, s[2]); H(-3, 10, 7, 1, s[1]);
  if (!up) {
    H(side ? 0 : -3, 4, side ? 5 : 7, 5, s[3]);
    for (const e of side ? [3] : [-2, 2]) { if (!blink) H(e, 5, 1, 2, 0x201828).set(e, hy + 5, 0x201828); else H(e, 6, 1, 1, s[1]); }
    if (!side) p.set(0, hy + 8, s[1]).set(1, hy + 8, s[1]); else p.set(4, hy + 8, s[1]);
    if (L.glasses) for (const e of side ? [2] : [-3, 1]) { p.rect(e, hy + 4, 3, 1, 0x3a3a48).set(e, hy + 5, 0x3a3a48).set(e + 2, hy + 5, 0x3a3a48).rect(e, hy + 7, 3, 1, 0x3a3a48); if (!side && e < 0) p.set(0, hy + 5, 0x3a3a48); }
    if (L.stache) { H(side ? 2 : -2, 7, side ? 3 : 5, 1, h[2]); H(side ? 2 : -2, 8, 1, 1, h[1]); if (!side) H(2, 8, 1, 1, h[1]); }
    if (L.clipped) { H(side ? 2 : -1, 7, 3, 1, h[2]); if (!side) p.set(0, hy + 7, h[3]); }
    if (L.beard) { H(side ? 0 : -3, 8, side ? 5 : 7, 3, h[2]); H(side ? 1 : -2, 11, side ? 3 : 5, 1, h[1]); p.set(side ? 3 : 0, hy + 9, s[1]); }
  } else H(-4, 1, 9, 9, h[1]);
  if (L.hair === 'shaved') { H(-3, 0, 7, 1, s[3]); if (up) { H(-4, 1, 9, 9, s[2]); H(-3, 9, 7, 1, s[1]); H(-2, 1, 4, 2, s[3]); } else H(side ? 0 : -2, 1, 3, 1, s[4]); H(side ? -2 : -5, 5, 1, 2, s[side ? 1 : 2]); if (!side) H(5, 5, 1, 2, s[1]); } else if (L.hair !== 'bald') {
    H(-5, 0, 11, 4, h[2]); H(-4, -1, 9, 2, h[3]); H(-3, -2, 7, 1, h[2]); H(-2, -1, 3, 1, h[4]); H(-5, 3, 2, 4, h[1]);
    if (!side) H(4, 3, 2, 4, h[1]); else { H(-5, 2, 5, 6, h[2]); H(-5, 7, 4, 1, h[1]); }
    if (up) { H(-5, 2, 11, 6, h[2]); H(-4, 8, 9, 1, h[1]); H(-3, 3, 2, 3, h[3]); }
    if (L.hair === 'curly') for (const [x, y] of [[-6, 1], [-6, 4], [5, 1], [5, 4], [-3, -3], [1, -3], [4, -2], [-5, -1]]) p.ball(x + 0.5, hy + y + 0.5, 1.6, 1.6, h, false);
    if (L.hair === 'bun') { p.ball(side ? -5 : 0.5, hy + (side ? 1 : -3), 2.6, 2.4, h); }
    if (L.hair === 'braids') for (const x of side ? [-4] : [-6, 5]) { H(x, 6, 2, 7, h[2]); p.set(x, hy + 8, h[4]).set(x, hy + 11, h[4]).rect(x, hy + 13, 2, 1, C.wine[3]); }
    if (L.hair === 'plait') { // parted in the middle, one long plait over the shoulder
      if (!up) { H(side ? 1 : -2, 3, side ? 3 : 5, 2, s[3]); H(side ? 2 : 0, 2, 1, 2, s[3]); }
      const x = side ? -4 : up ? -1 : 4; for (let i = 0; i < 6; i++) H(x + (i % 2 ? 0 : up ? 1 : 0), 7 + i * 2, 2, 2, h[i % 2 ? 1 : 3]); H(x, 18, 2, 1, C.teal[3]);
    }
    if (L.hair === 'tail') { if (side) { H(-7, 2, 3, 3, h[2]); H(-7, 5, 2, 5, h[1]); } else if (up) { H(-1, 5, 3, 9, h[3]); H(-1, 5, 3, 1, C.wine[3]); } }
    if (L.hair === 'bob') { H(-6, 3, 2, 6, h[2]); if (!side) H(5, 3, 2, 6, h[1]); if (up || side) H(-5, 7, side ? 5 : 11, 2, h[1]); }
    if (L.hair === 'long' && up) { H(-5, 7, 11, 7, h[2]); H(-4, 13, 9, 1, h[1]); H(-3, 6, 2, 6, h[3]); }
  } else { H(-3, 0, 7, 1, s[4]); H(-5, 4, 1, 3, h[2]); H(5, 4, 1, 3, h[1]); }
  if (L.hat) {
    const c = C[L.hatC!];
    if (L.hat === 'chef') { p.rect(-4, hy - 1, 9, 3, c[3]); p.ball(-3, hy - 4, 3, 3, c).ball(4, hy - 4, 3, 3, c).ball(0.5, hy - 5, 3.4, 3.2, c); p.rect(-4, hy + 1, 9, 1, c[1]); }
    else if (L.hat === 'captain') { p.rect(-5, hy - 2, 11, 3, c[3]).rect(-5, hy - 3, 10, 1, c[4]).rect(-5, hy + 1, 11, 1, C.navy[1]).rect(side ? 2 : -4, hy + 2, side ? 6 : 9, 1, C.navy[0]).set(0, hy - 1, C.gold[3]).set(1, hy - 1, C.gold[3]); }
    else if (L.hat === 'straw') { p.rect(-8, hy + 1, 17, 2, c[2]).rect(-7, hy + 1, 15, 1, c[4]).rect(-4, hy - 3, 9, 4, c[3]).rect(-4, hy, 9, 1, C.wine[2]); }
    else if (L.hat === 'cap') { p.rect(-5, hy - 1, 11, 3, c[2]).rect(-4, hy - 2, 9, 1, c[3]).rect(side ? 3 : -3, hy + 2, side ? 5 : 7, 1, c[1]); if (!up) p.rect(side ? 4 : 0, hy - 1, 2, 2, 0xfffbd8); }
    else if (L.hat === 'beret') { p.ball(side ? -1 : 1, hy - 1, 7, 3, c); p.rect(-5, hy + 1, 11, 1, c[1]).rect(0, hy - 5, 1, 1, c[1]); }
    else if (L.hat === 'beanie') { p.ball(0.5, hy - 1, 5.6, 4, c); p.rect(-5, hy, 11, 3, c[3]).rect(-5, hy + 2, 11, 1, c[1]); for (let x = -4; x < 6; x += 2) p.rect(x, hy, 1, 2, c[2]); p.ball(0.5, hy - 5, 1.6, 1.6, C.cream); }
    else if (L.hat === 'wide') { p.rect(-7, hy + 1, 15, 2, c[1]).rect(-7, hy + 1, 15, 1, c[3]).rect(-4, hy - 3, 9, 4, c[2]).rect(-3, hy - 3, 6, 1, c[4]).rect(-4, hy, 9, 1, C.leather[1]); }
    else if (L.hat === 'hood') { p.rect(-6, hy - 1, 13, 4, c[2]).rect(-4, hy - 3, 9, 2, c[3]).rect(-6, hy + 3, 2, 8, c[2]).rect(side ? -6 : 5, hy + 3, side ? 4 : 2, 8, c[1]); if (up) p.rect(-6, hy + 1, 13, 10, c[2]); }
    else if (L.hat === 'bandana') { p.rect(-5, hy, 11, 3, c[2]).rect(-4, hy - 1, 9, 1, c[3]); if (up || side) p.rect(-6, hy + 3, 3, 2, c[1]); for (const x of [-3, 0, 3]) p.set(x, hy + 1, C.cream[3]); }
  }
  if (L.scarf) { p.rect(bx, top - 1, wide, 2, C[L.scarf][2]).rect(bx, top - 1, wide, 1, C[L.scarf][3]); if (!up) p.rect(side ? 1 : 2, top + 1, 2, 3, C[L.scarf][1]); }
  if (L.chain && !up) { p.set(side ? 0 : -3, top, C.gold[3]).set(side ? 1 : -2, top + 1, C.gold[3]).set(side ? 2 : -1, top + 2, C.gold[3]).rect(side ? 2 : 0, top + 3, 2, 2, C.gold[4]).set(side ? 3 : 1, top + 4, C.gold[2]); if (!side) p.set(3, top, C.gold[3]).set(2, top + 1, C.gold[3]).set(2, top + 2, C.gold[3]); }
  if (L.badge && !up) p.rect(side ? 1 : -2, top + (L.apron ? 4 : 2), 2, 2, L.badge === 'paw' ? C.cream[3] : C.gold[4]);
  if (L.lens && !up) p.rect(side ? 0 : -3, hy + 1, side ? 5 : 8, 2, C.gold[1]).rect(side ? 2 : -3, hy + 1, 3, 2, C.sky[4]).rect(side ? 2 : 2, hy + 1, 3, 2, C.sky[4]);
  if (L.extra === 'book' && !up) p.box(side ? 1 : -3, top + 2, 6, 5, C.wine);
  p.outline(0x2a1a18);
  const c = toCanvas(p.img());
  cache.set(key, c);
  return c;
}
/** A 48 px bust for conversation: mood 0 calm, 1 glad, 2 thinking. */
export function portrait(id: string, mood = 0): HTMLCanvasElement {
  const key = 'P' + id + mood, hit = cache.get(key);
  if (hit) return hit;
  const L = personOf(id).look, s = SK[L.skin], h = C[L.hairC], t = C[L.top], p = new Px(48, 48), dy = L.child ? 4 : 0;
  // a soft room behind the sitter
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) p.set(x, y, y > 34 ? 0xa88454 : (x >> 3) % 2 ? 0xd8c494 : 0xd0b988);
  p.rect(0, 33, 48, 2, 0x7c5a34);
  const cx = 24, cy = 21 + dy;
  if (L.hair === 'long') p.ball(cx, cy + 6, 14, 17, [h[0], h[1], h[1], h[2], h[2]] as unknown as Ramp);
  if (L.hair === 'braids') for (const x of [11, 37]) for (let i = 0; i < 5; i++) p.ball(x + (x < 24 ? -i * 0.2 : i * 0.2), cy + 4 + i * 4, 3, 2.6, h);
  if (L.hair === 'bun') p.ball(cx, cy - 15, 6, 5, h);
  // shoulders
  p.ball(cx, 48 + dy * 0.6, 19, 14, t);
  p.poly([[19, 34 + dy], [29, 34 + dy], [28, 40 + dy], [20, 40 + dy]], s, 1);
  if (L.coat) { p.poly([[16, 36 + dy], [23, 40 + dy], [21, 48], [12, 48]], t, 3).poly([[32, 36 + dy], [25, 40 + dy], [27, 48], [36, 48]], t, 2); p.rect(22, 40 + dy, 4, 8, C.cream[3]); p.poly([[23, 40 + dy], [26, 40 + dy], [25, 48], [23, 48]], C.wine, 2); }
  else if (L.tunic) {
    p.poly([[17, 36], [31, 36], [32, 41], [16, 41]], t, 3); p.rect(17, 35, 15, 1, t[4]).line(16, 41, 32, 41, t[0]).line(24, 36, 24, 47, t[0]).line(23, 42, 23, 47, t[3]);
    for (const y of [38, 43, 46]) p.rect(25, y, 1, 1, C.gold[3]);
    for (const x of [12, 30]) p.rect(x, 44, 7, 4, t[1]).rect(x, 44, 7, 1, t[4]).rect(x + 3, 45, 1, 1, C.gold[3]);
  } else p.poly([[18, 36 + dy], [30, 36 + dy], [24, 42 + dy]], s, 2);
  if (L.apron) { const a = C[L.apron]; p.rect(17, 42 + dy, 14, 8, a[2]).rect(17, 42 + dy, 14, 1, a[4]).rect(16, 37 + dy, 2, 6, a[3]).rect(30, 37 + dy, 2, 6, a[1]); }
  // face: a rounded head, ears, cheeks
  for (const x of L.lean ? [13.5, 34.5] : [12.5, 35.5]) p.ball(x, cy + 3, 2.4, 3.4, s);
  if (L.lean) { p.ball(cx, cy, 10.4, 12.6, s).ball(cx, cy + 6, 8.2, 8.8, s, false); for (const sg of [-1, 1]) p.line(24 + sg * 9, cy + 6, 24 + sg * 7, cy + 11, s[1]); } else p.ball(cx, cy + 1, 11.4, 13, s);
  for (const x of [17, 31]) p.rect(x - 1, cy + 6, 3, 2, L.skin === 'deep' ? 0xa86850 : 0xf0a890);
  const eye = mood === 1;
  for (const x of [19, 29]) {
    if (eye) p.line(x - 2, cy + 3, x, cy + 1, 0x2a1a20).line(x, cy + 1, x + 2, cy + 3, 0x2a1a20);
    else { p.rect(x - 1, cy, 3, 4, 0x2a1a20).rect(x - 1, cy, 1, 1, 0xffffff).set(x + 1, cy + 3, 0x5a4a6a); p.line(x - 2, cy - 1, x + 2, cy - 1, s[0]); }
    if (L.hair !== 'shaved') p.line(x - 2, cy - (mood === 2 ? 5 : 4), x + 2, cy - 4, h[1]);
  }
  p.line(24, cy + 3, 25, cy + 6, s[1]).line(23, cy + 6, 25, cy + 6, s[1]);
  if (L.beard) { p.ball(cx, cy + 12, 9, 5.5, h); p.rect(18, cy + 8, 13, 2, h[2]).line(18, cy + 8, 30, cy + 8, h[3]); }
  if (L.lined) for (const sg of [-1, 1]) p.line(24 + sg * 6, cy + 7, 24 + sg * 7, cy + 10, s[2]).set(24 + sg * 10, cy + 4, s[1]);
  if (eye) p.rect(21, cy + 9, 7, 1, 0x7a2c2c).rect(22, cy + 10, 5, 2, 0xb84a4a).rect(22, cy + 10, 5, 1, 0xffffff); else p.line(22, cy + 9 + (mood === 2 || L.clipped ? 1 : 0), 27, cy + (L.clipped ? 10 : 9), 0x8a4438);
  if (L.clipped) p.rect(21, cy + 7, 7, 1, h[4]).rect(21, cy + 8, 7, 1, h[2]).set(24, cy + 7, h[2]);
  if (L.smile && !eye) p.set(21, cy + 9, 0x8a4438).set(28, cy + 9, 0x8a4438).rect(23, cy + 11, 4, 1, s[1]);
  if (L.stache) { p.poly([[24, cy + 6], [18, cy + 8], [17, cy + 10], [23, cy + 9], [25, cy + 9], [31, cy + 10], [30, cy + 8]], h, 2); p.line(20, cy + 7, 28, cy + 7, h[3]); }
  if (L.glasses) { for (const x of [19, 29]) { p.line(x - 4, cy - 2, x + 4, cy - 2, 0x33303c).line(x - 4, cy + 5, x + 4, cy + 5, 0x33303c).line(x - 4, cy - 2, x - 4, cy + 5, 0x33303c).line(x + 4, cy - 2, x + 4, cy + 5, 0x33303c); p.set(x + 2, cy - 1, 0xffffff).set(x + 3, cy, 0xffffff); } p.line(23, cy + 1, 25, cy + 1, 0x33303c); }
  // hair over the brow
  if (L.hair === 'shaved') { p.ball(20, cy - 8, 3.4, 1.8, [s[4], s[4], s[4], s[4], s[4]] as unknown as Ramp, false); for (const sg of [-1, 1]) p.line(24 + sg * 8, cy - 4, 24 + sg * 6, cy - 6, h[3]).line(24 + sg * 6, cy - 6, 24 + sg * 3, cy - 6, h[3]); }
  else if (L.hair !== 'bald') {
    const lock = (x: number, y: number, a: number, l: number, w: number) => p.leaf(x, y, a, l, w, h);
    p.ball(cx, cy - 8, 12.6, 7.6, h);
    if (L.hair === 'plait') { for (const sg of [-1, 1]) { lock(cx + sg * 1, cy - 12, 1.57 - sg * 1.02, 15, 7); lock(cx + sg * 4, cy - 13, 1.57 - sg * 0.86, 15, 6); } }
    else for (const [x, a] of [[14, 1.9], [19, 1.75], [24, 1.6], [29, 1.4], [34, 1.2]]) lock(x, cy - 11, a, L.hair === 'short' ? 7.5 : 9, 6);
    for (const sgn of [-1, 1]) lock(cx + sgn * 11, cy - 8, 1.57 + sgn * -0.06, L.hair === 'bob' ? 19 : L.hair === 'long' ? 22 : 10, 5);
    if (L.hair === 'curly') for (const [x, y] of [[11, -4], [11, 2], [37, -4], [37, 2], [14, -11], [20, -15], [27, -15], [34, -11]]) p.ball(x, cy + y, 4, 4, h);
    if (L.hair === 'plait') for (const x of [12.5, 35.5]) p.ball(x, cy + 7, 1.2, 1.2, C.cream);
    if (L.hair === 'tail') { lock(35, cy - 6, 1.2, 18, 7); }
  } else for (const x of [12, 36]) p.ball(x, cy - 1, 2.4, 4.4, h);
  if (L.hat) {
    const c = C[L.hatC!], y = cy - 14;
    if (L.hat === 'chef') { p.box(13, y + 3, 23, 6, c); p.ball(16, y, 6, 4.6, c).ball(32, y, 6, 4.6, c).ball(24, y - 1, 7, 5, c); }
    else if (L.hat === 'captain') { p.box(10, y - 5, 29, 9, c); p.box(11, y + 3, 27, 4, C.navy); p.ball(24, y + 1, 3, 3, C.gold); p.rect(14, y + 7, 21, 2, 0x1a1a28); }
    else if (L.hat === 'straw') { p.ball(24, y + 5, 21, 4.4, c); p.ball(24, y, 11, 8, c); p.rect(13, y + 3, 23, 2, C.wine[2]); }
    else if (L.hat === 'cap') { p.ball(24, y + 2, 13, 8, c); p.rect(12, y + 7, 25, 3, c[1]); p.ball(24, y + 1, 3.6, 3.6, C.cream).ball(24, y + 1, 2, 2, C.gold); }
    else if (L.hat === 'beret') { p.ball(27, y + 1, 16, 6.4, c); p.rect(12, y + 6, 25, 3, c[1]).rect(26, y - 7, 2, 3, c[1]); }
    else if (L.hat === 'beanie') { p.ball(24, y + 1, 12.6, 9, c); p.rect(11, y + 4, 27, 6, c[3]).rect(11, y + 9, 27, 1, c[1]); for (let x = 13; x < 38; x += 3) p.rect(x, y + 4, 1, 5, c[1]); p.ball(24, y - 6, 3.4, 3, C.cream); }
    else if (L.hat === 'wide') { p.ball(24, y + 6, 19, 3.6, c); p.ball(24, y + 1, 10.6, 8, c); p.rect(14, y + 3, 21, 3, C.leather[1]).rect(14, y + 3, 21, 1, C.leather[3]); }
    else if (L.hat === 'hood') { p.poly([[10, y + 5], [15, y + 5], [15, y + 34], [8, y + 36]], c, 2).poly([[34, y + 5], [39, y + 5], [41, y + 36], [34, y + 34]], c, 1); p.ball(24.5, y + 3, 14.6, 8.4, c); p.rect(13, y + 8, 23, 3, c[1]); }
    else if (L.hat === 'bandana') { p.ball(24, y + 4, 12.6, 7, c); p.rect(12, y + 7, 25, 2, c[1]); for (const x of [15, 20, 25, 30]) p.rect(x, y + 3, 2, 2, C.cream[3]); }
  }
  if (L.freckles) for (const [x, y] of [[16, 5], [18, 6], [15, 7], [31, 5], [33, 6], [30, 7]]) p.set(x, cy + y, s[1]);
  if (L.brow) for (const x of [19, 29]) p.rect(x - 3, cy - 4, 7, 2, h[3]).rect(x - 3, cy - 2, 7, 1, h[1]);
  if (L.lens) { p.rect(11, cy - 11, 27, 3, C.leather[1]); for (const x of [18, 30]) { p.ball(x, cy - 10, 5, 4.2, C.gold); p.ball(x, cy - 10, 3.4, 2.8, C.sky); } }
  if (L.scarf) { const f = C[L.scarf]; p.ball(24, 38 + dy, 12, 4, f); p.poly([[28, 39 + dy], [34, 39 + dy], [33, 48], [28, 48]], f, 1); p.rect(16, 37 + dy, 14, 1, f[4]); }
  if (L.hair === 'plait') { for (let i = 0; i < 6; i++) p.ball(36 - i * 0.5, cy + 9 + i * 3.4, 3.2, 2.6, h); p.rect(31, 46, 5, 2, C.teal[3]); }
  if (L.chain) { for (const sg of [-1, 1]) for (let i = 0; i < 5; i++) p.rect(24 + sg * (9 - i * 1.8) - 1, 37 + dy + i * 1.7, 2, 2, C.gold[i % 2 ? 2 : 4]); p.ball(24, 46 + dy, 3, 2.6, C.gold); }
  if (L.badge === 'paw') { p.rect(22, 44 + dy, 4, 3, C.cream[3]); for (const x of [21, 23.5, 26]) p.rect(x, 42 + dy, 1.5, 1.5, C.cream[3]); }
  if (L.badge === 'star') { p.rect(14, 41 + dy, 1, 5, C.gold[4]).rect(12, 43 + dy, 5, 1, C.gold[4]).rect(13, 42 + dy, 3, 3, C.gold[3]); }
  const c = toCanvas(p.img());
  cache.set(key, c);
  return c;
}
const urls = new Map<string, string>();
export const portraitUrl = (id: string, mood = 0) => { const k = id + mood; let u = urls.get(k); if (!u) urls.set(k, (u = portrait(id, mood).toDataURL())); return u; };
