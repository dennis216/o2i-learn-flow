// Round 17: the signs over the doors. Every trade has a picture of its own,
// painted on a board that hangs from an iron arm on the wall, or on a post
// where there is no wall to hang it from. Drawn for this game, a pixel at a
// time. The same little pictures stand for the houses on the map.
import { iconCanvas, iconUrl } from './icons.ts';
import { Px, toCanvas, WOOD, STEEL, type Ramp, ramp } from './pixel.ts';
const C: Record<string, number> = { k: 0x2a1a10, w: 0xfff4d4, W: 0xe4d2a4, r: 0xc83c2c, R: 0xf0745c, o: 0xe0842c, y: 0xf0c040, Y: 0xfff0a0, g: 0x3c8040, G: 0x88c45c, b: 0x34689c, B: 0x8cc4e4, n: 0x7c4a24, N: 0xc88c54, M: 0xe8b880, s: 0x6c7484, S: 0xb4bccc, T: 0xeef2fa, p: 0xe878a0, P: 0xffc0d4, v: 0x7c50a8 };
const G: Record<string, [board: number, rows: string[]]> = {
  academy: [0x2c5a8c, ['............y...', '..wwww.wwww.y...', '.wwwwwkwwww.yyy.', '.wwrwwkwwwwwy...', '.wrrrwkwbbbw....', '.wwrwwkwwwww....', '.wwwwwkwbbbw....', '.wbbbwkwwwww....', '.wwwwwkwwwww....', '..wwwwkwwww.....', '......k.........']],
  library: [0x7a3428, ['................', '.ww.........ww..', '.wwwww...wwwww..', '.wwwwwwkwwwwww..', '.wkkkwwkwwkkkw..', '.wwwwwwkwwwwww..', '.wkkkkwkwkkkkw..', '.wwwwwwkwwwwww..', '.wkkkwwkwwkkkw..', '..wwwwwkwwwww...', '.....wwkww......']],
  grocery: [0x2f6a4c, ['.....G...oo.....', '....GGg.ooo.rr..', '.....GgGoo.rrrr.', '..WWWWgoowwrrrW.', '..wNwNwNwNwNwNw.', '..WwWwWwWwWwWwW.', '..wwwwwyywwwwww.', '..WwwwyYYywwwwW.', '..wwwwyYYywwwww.', '..WwwwwyywwwwwW.', '..NNNNNNNNNNNNN.']],
  smith: [0x4a4654, ['..sssss.........', '.sSTTTSs........', '.sSSSSSsnn......', '..sssss..nnn....', '...........nnn..', '..kkkkkkkkkkkk..', '.STTTTTTTTTTTk..', '..SSSSSSSSSkk...', '.....sSSs.......', '....sSSSSs......', '...ssssssss.....']],
  toolshop: [0x3c5c58, ['.TTS.......STTS.', 'TSS.NN....NNSSTS', 'S....NN..NN...SS', '......NNNN.....S', '.......NN.......', '......NNNN......', '.....NN..NN.....', '....NN....NN....', '...NN......NN...', '..NN........NN..', '..N..........N..']],
  florist: [0x3c6c54, ['.....pp.pp......', '....pPPpPPp.....', '....pPPyPPp.....', '...pppyyyppp....', '...pPPyyyPPp....', '....pPpyppPp....', '.....pp.pp......', '..GG...g........', '...GGG.g.GGG....', '....GGGgGGG.....', '.......g........']],
  pets: [0x3a7a88, ['....ww...ww.....', '...wwww.wwww....', '...wwww.wwww....', '.ww.ww...ww.ww..', '.www.......www..', '.www.wwwww.www..', '..w.wwwwwww.w...', '...wwwwwwwww....', '...wwwwwwwww....', '...wwww.wwww....', '....ww...ww.....']],
  clinic: [0xf0ead8, ['......ggg.......', '......gGg.......', '......gGg.......', '..gggggGggggg...', '..gGGGGGGGGGg...', '..gggggGggggg...', '......gGg.......', '......gGg.......', '......ggg.......']],
  cafe: [0x6a3c28, ['.....w...w......', '......w...w.....', '.....w...w......', '..wwwwwwwwww....', '..wnnnnnnnnwww..', '..wwwwwwwwww.w..', '..wwwwwwwwWw.w..', '..wwwwwwwwWwww..', '...wwwwwwWW.....', '....WWWWWW......', '..WWWWWWWWWW....']],
  cutlery: [0xa84430, ['..T.T.T....TT...', '..T.T.T...TTT...', '..T.T.T...TTT...', '..TTTTT...TTT...', '..TTTTT...TTT...', '...TTT....TT....', '....S.....SS....', '....S.....SS....', '....S.....SS....', '....S.....SS....', '....S.....SS....']],
  bakery: [0xb4742c, ['................', '....nnnnnnnn....', '..nnMMMMMMMMnn..', '.nMMnMMnMMnMMMn.', '.nMnMMnMMnMMMNn.', '.nMMMMMMMMMMNNn.', '.nNMMMMMMMNNNNn.', '..nNNNNNNNNNnn..', '...nnnnnnnnnn...', '................']],
  books: [0x54466c, ['..rrr.bbb.ggg...', '..rYr.bYb.gYg...', '..rrr.bbb.ggg...', '..rRr.bBb.gGg...', '..rRr.bBb.gGg...', '..rRr.bBb.gGg...', '..rrr.bbb.ggg...', '..rYr.bYb.gYg...', '..rrr.bbb.ggg...', '.NNNNNNNNNNNNN..']],
  fossil: [0x5a4a38, ['.....MMMMM......', '...MMNnnnNMM....', '..MNnMMMMMnNM...', '..MnMMNnNMMnM...', '.MNnMNnMMnMnNM..', '.MnMMnMMMnMMnM..', '.MNnMNnnnNMnNM..', '..MnMMMMMMnNM...', '..MNnnNnnnNM....', '...MMMMMMMM.....']],
  anchor: [0x244c78, ['......www.......', '.....w...w......', '......www.......', '...wwwwwwwww....', '.......w........', '.......w........', '..w....w....w...', '.www...w...www..', '..ww...w...ww...', '...wwwwwwwww....', '.....wwwww......']],
  inn: [0x34508c, ['.n...........yy.', '.n..........y..y', '.n.www.......yy.', '.nwwwwwrrrrr.y..', '.nwwwwwRRRRRryy.', '.nwwwwwrrrrrry..', '.nnnnnnnnnnnnyy.', '.nNNNNNNNNNNNn..', '.nn.........nn..', '.n...........n..']],
  mine: [0x3c3a44, ['....SSSSSS......', '..SSTTTTTTSS....', '.SS....nn...SS..', '.S.....nn....S..', '.......nn.......', '..B....nn.......', '.BTB...nn...yy..', 'BBTBB..nn..yYYy.', 'bBBBb..nn.yYYyyo', '.bbb......yyyoo.']],
  telescope: [0x24305c, ['...........yy...', '.Y........yYYy..', '........yyYYYy..', '......yyYYYyy...', '....yyYYYyy.....', '..SyYYYyy....Y..', '..SSyyy.........', '...S.nnn........', '....n.n.n.......', '...n..n..n......', '..n...n...n.....']],
  home: [0x8a5a34, ['.......rr..nn...', '.....rrRRrrnn...', '....rRRRRRRrn...', '..rrRRRRRRRRrr..', '.rRRRRRRRRRRRRr.', '..wwwwwwwwwwww..', '..wBBwwnnwwBBw..', '..wBBwwnnwwBBw..', '..wwwwwnnwwwww..', '..wwwwwnnwwwww..']],
  clock: [0x5a4a6c, ['.....wwwww......', '...wwwwkwwww....', '..wwwwwkwwwww...', '..wwwwwkwwwww...', '.wwwwwwkwwwwww..', '.wkwwwwkkkwwkw..', '.wwwwwwwwwwwww..', '..wwwwwwwwwww...', '..wwwwwkwwwww...', '...wwwwwwwww....', '.....wwwww......']],
};
G.light = [0x2c3c64, ['......kkk.......', 'Y....kyYyk....Y.', '.YY..kYYYk..YY..', '...Y.kyYyk.Y....', '.....wwwww......', '.....rrrrr......', '.....wwwww......', '....rrrrrrr.....', '....wwwwwww.....', '...rrrrrrrrr....', '..SSSSSSSSSSS...']];
const ICON: Record<string, number> = { postcard: 0x8c3c34, icecream: 0x3c7c8c, rod: 0x2c6480, sardine: 0x2c5878, trout: 0x1c4a70, hammer: 0x6c4a2c, chest: 0x50606c, seashellbox: 0x3c7c84, sofaicon: 0x4c6444, medal: 0x8c3434, leaffossil: 0x40603c, cloud: 0x4c74a0, honey: 0x7c4c1c, amethyst: 0x3c3454, wheat: 0x5c6c34, hay: 0x6c5030, egg: 0x5c7c44, wool: 0x4c6c5c, duckegg: 0x3c7078, oldkey: 0x4c4440, bigbone: 0x544c44, stonebell: 0x4c5c5c, starsand: 0x34608c, coconut: 0x3c7c6c, coal: 0x54505c, sapling_apple: 0x3c6440 };
const pic = (id: string): HTMLCanvasElement => {
  const q = G[id]; if (!q) return iconCanvas(id === 'treeicon' ? 'sapling_apple' : id);
  const p = new Px(16, 16), rows = q[1], y0 = Math.floor((16 - rows.length) / 2);
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') p.set(i, y0 + j, C[c]); }));
  return toCanvas(p.img());
};
export type Sign = { c: HTMLCanvasElement; ox: number; oy: number };
const made = new Map<string, Sign>(), mixed = (a: number, b: number, k: number) => [16, 8, 0].reduce((o, s) => o | (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);
/** The board on its arm (its place: the wall, at the arm's end) or on a post (its place: the foot). */
export function signArt(id: string, post = false, flip = false): Sign {
  const key = id + post + flip, had = made.get(key); if (had) return had;
  const W = 24, H = post ? 40 : 28, p = new Px(W, H), base = G[id]?.[0] ?? ICON[id] ?? 0x4c6444, X = 1, Y = post ? 4 : 5, dark = mixed(base, 0x1a1014, 0.45), light = mixed(base, 0xffffff, 0.22), rim: Ramp = WOOD;
  if (post) {
    // a squared post with a little cap, set into the ground
    p.rect(9, 1, 4, 38, rim[0]).rect(10, 1, 2, 37, rim[3]).rect(11, 2, 1, 36, rim[2]).rect(8, 0, 6, 2, rim[1]).rect(8, 0, 6, 1, rim[3]);
  } else {
    // the arm: wrought iron, with a curl under it
    p.rect(0, 1, 23, 2, STEEL[0]).rect(0, 1, 23, 1, STEEL[2]).rect(22, 0, 1, 4, STEEL[1]).rect(0, 0, 2, 9, STEEL[0]).rect(0, 0, 1, 9, STEEL[2]);
    for (const x of [4, 17]) p.rect(x, 3, 1, 2, STEEL[1]);
  }
  p.rect(X, Y, 22, 20, rim[0]).rect(X + 1, Y + 1, 20, 18, rim[2]).rect(X + 1, Y + 1, 20, 1, rim[4]).rect(X + 1, Y + 1, 1, 18, rim[3]);
  p.rect(X + 2, Y + 2, 18, 16, dark).rect(X + 2, Y + 3, 18, 15, base); for (let x = 0; x < 18; x += 5) p.set(X + 2 + x, Y + 16, dark); p.rect(X + 2, Y + 3, 1, 14, light);
  const c = toCanvas(p.img()), g = c.getContext('2d')!; g.drawImage(pic(id), X + 3, Y + 2);
  const s: Sign = { c, ox: post ? 11 : 0, oy: post ? 38 : 0 };
  if (flip && !post) { const m = document.createElement('canvas'); m.width = W; m.height = H; const q = m.getContext('2d')!; q.translate(W, 0); q.scale(-1, 1); q.drawImage(c, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#' + base.toString(16).padStart(6, '0'); q.fillRect(W - X - 20, Y + 3, 18, 15); q.drawImage(pic(id), W - X - 19, Y + 2); s.c = m; s.ox = W; }
  made.set(key, s); return s;
}
const urls = new Map<string, string>();
/** The picture alone, for the map and the cards. */
export function signUrl(id: string) {
  if (!G[id]) return iconUrl(id === 'treeicon' ? 'sapling_apple' : id);
  let u = urls.get(id); if (!u) urls.set(id, (u = signTile(id).toDataURL())); return u;
}
/** Picture and board, 20 across: reads on parchment as well as on a wall. */
export function signTile(id: string) {
  const c = document.createElement('canvas'); c.width = c.height = 20; const g = c.getContext('2d')!, b = G[id]?.[0] ?? ICON[id] ?? 0x4c6444, h = (n: number) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = h(WOOD[0]); g.fillRect(1, 0, 18, 20); g.fillRect(0, 1, 20, 18); g.fillStyle = h(b); g.fillRect(1, 1, 18, 18); g.drawImage(pic(id), 2, 2); return c;
}
void ramp;
