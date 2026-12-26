// Hand-drawn pixel sprites and texture tiles for scheme B (and the props).
// Each sprite is written out pixel by pixel. Digits 0-5 are steps of the
// part's own colour ramp (0 outline ... 5 highlight), so one drawing works
// in any colour; letters are fixed colours listed in FIXED; '.' is empty.
import { R, type BaseKey, type RGBn } from './palette';

export type Spr = { w: number; h: number; rows: string[] };
export const spr = (rows: string[]): Spr => ({
  w: Math.max(...rows.map((r) => r.length)),
  h: rows.length,
  rows,
});

// Fixed colours.
export const FIXED: Record<string, RGBn> = {
  g: 0xa8d4e0, // glass, light
  G: 0x6fa2bc, // glass
  H: 0x3f6478, // glass, deep
  w: 0xf2f6f0, // glint
  k: 0xe0b850, // brass
  K: 0x9a7430, // brass, dark
  c: 0xf0dcc8, // curtain
  C: 0xd4b49c, // curtain fold
  x: 0x2e2830, // soot / opening
  r: 0xd85a5a, // red flower
  y: 0xf2cc5a, // yellow flower
  p: 0xc58ad8, // violet flower
  e: 0x5f9a48, // leaf
  E: 0x3f6f3c, // leaf, dark
  t: 0xe8dcc0, // cream trim
  T: 0xbfae8c, // cream trim, shade
  u: 0x6b4a35, // dark wood
  U: 0x4a3226, // dark wood, deeper
};

/** Colour of a sprite pixel, or -1 where it is empty. */
export function sprPx(
  s: Spr,
  x: number,
  y: number,
  ramp: RGBn[],
  shift = 0,
): number {
  const ch = s.rows[y]?.[x];
  if (!ch || ch === '.' || ch === ' ') return -1;
  if (ch >= '0' && ch <= '5')
    return ramp[Math.max(0, Math.min(5, +ch + shift))];
  return FIXED[ch] ?? -1;
}

/** Draw a sprite into an image, optionally scaled (nearest) to w x h. */
export function stamp(
  put: (x: number, y: number, c: number) => void,
  s: Spr,
  X: number,
  Y: number,
  tone: BaseKey | RGBn[],
  opts: { w?: number; h?: number; flip?: boolean; shift?: number } = {},
) {
  const ramp = Array.isArray(tone) ? tone : R(tone);
  const W = Math.round(opts.w ?? s.w),
    Hh = Math.round(opts.h ?? s.h);
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      let sx = Math.floor((i * s.w) / W);
      const sy = Math.floor((j * s.h) / Hh);
      if (opts.flip) sx = s.w - 1 - sx;
      const c = sprPx(s, sx, sy, ramp, opts.shift ?? 0);
      if (c >= 0) put(Math.round(X) + i, Math.round(Y) + j, c);
    }
}

// --------------------------------------------------------------------------
// Texture tiles (sampled with wrap-around).

export const TILES = {
  // One shingle tab: dark shadow line on top, a light butt edge below,
  // a dark gap on its left.
  // Round-bottomed tabs: the shadow of the course above, a lit upper
  // face, then the butt edge curling dark at both corners (scalloped).
  shingle: spr([
    '1111111111111111',
    '3455544334555443',
    '3444443234444432',
    '2333332223333322',
    '1222221112222211',
  ]),
  slate: spr([
    '11111111111111',
    '34444431344443',
    '34333321343332',
    '23333221333322',
    '22222211222221',
  ]),
  shake: spr(['1111', '1343', '1333', '1332', '1332', '2443']),
  boards: spr([
    '143332',
    '143332',
    '143322',
    '143332',
    '143332',
    '142332',
    '143332',
    '143332',
    '143233',
    '143332',
    '143332',
    '143332',
  ]),
  lap: spr([
    '1111111111111111',
    '3333333333333333',
    '3333333233333332',
    '4444444444444444',
  ]),
  logs: spr([
    '000000000000',
    '445444444454',
    '444443444444',
    '333333333233',
    '332333333333',
    '222222222222',
  ]),
  plank: spr([
    '111111111111111111111111',
    '444444444445444444444444',
    '333333233333333332333333',
    '333333333333333333333333',
  ]),
  slats: spr(['04332']),
  ridge: spr(['2443', '2443', '1332', '0111']),
};

/** Field stones, drawn one by one; mortar shows between them. */
export const STONES = [
  spr(['.34443.', '3444443', '3443332', '2333322', '.22221.']),
  spr(['.344.', '34432', '23332', '.222.']),
  spr(['..34443..', '.3444433.', '344433332', '233333322', '.2222221.']),
  spr(['.3443.', '344433', '343332', '.2222.']),
  spr(['.34.', '3443', '2332', '.21.']),
];

// --------------------------------------------------------------------------
// Openings.

/** Square window, 12 x 14 glass area, drawn with its frame (16 x 18). */
export const WINDOW = spr([
  'TTTTTTTTTTTTTTTT',
  'TttttttttttttttT',
  'Tt.cgggtgggggc.T',
  'TtcCgwgtgGGGCc.T',
  'TtcgwgGtgGGGGcTT',
  'TtcwgGGtGGGGHcTT',
  'TtCgGGGtGGGHHCTT',
  'TtcgGGGtGGHHHcTT',
  'TttttttttttttttT',
  'TtcgGGGtGHHHHcTT',
  'TtCGGGHtHHHHHCTT',
  'TtcGGHHtHHHHGcTT',
  'TtcGHHHtHHHGGcTT',
  'TtcHHHHtHHGGGcTT',
  'TtCHHHHtHGGggCTT',
  'TttttttttttttttT',
  'tttttttttttttttt',
  'TTTTTTTTTTTTTTTT',
]);

/** Shutter (one side), louvred: 5 x 16 in the shutter's ramp. */
export const SHUTTER = spr([
  '01110',
  '04443',
  '02221',
  '04443',
  '02221',
  '04443',
  '02221',
  '04443',
  '02221',
  '04443',
  '02221',
  '04443',
  '02221',
  '04443',
  '02221',
  '01110',
]);

/** Flower box under a window: 16 x 6. */
export const FLOWERBOX = spr([
  '.r.yeEr.p.eyr.E.',
  'reEyErepEyreEpe.',
  'EeeEeEEeeEeEEeeE',
  '1444444444444441',
  '1333333333333331',
  '0222222222222220',
]);

/** Round window, 11 x 11. */
export const ROUND = spr([
  '...TTTTT...',
  '..TtttttT..',
  '.TtgwgtGGT.',
  'TtgwgGtGGHT',
  'TtwgGGtGHHT',
  'TtttttttttT',
  'TtgGGHtHHGT',
  'TtGGHHtHGgT',
  '.TtHHHtGgT.',
  '..TtttttT..',
  '...TTTTT...',
]);

/** Panel door with a small window: 14 x 24 inside a cream frame (18 x 26). */
export const DOOR = spr([
  'TTTTTTTTTTTTTTTTTT',
  'Tttttttttttttttt1T',
  'Tt11111111111111tT',
  'Tt14444444444431tT',
  'Tt14gggGGGGGHH31tT',
  'Tt14gwgGGGGHHH31tT',
  'Tt14gGGGGGHHHH31tT',
  'Tt14333333333331tT',
  'Tt14322222224231tT',
  'Tt14344444434331tT',
  'Tt14344444434331tT',
  'Tt14344444434331tT',
  'Tt14322222224231tT',
  'Tt143333333333k1tT',
  'Tt14333333333K31tT',
  'Tt14322222224231tT',
  'Tt14344444434331tT',
  'Tt14344444434331tT',
  'Tt14344444434331tT',
  'Tt14344444434331tT',
  'Tt14322222224231tT',
  'Tt14333333333331tT',
  'Tt12222222222221tT',
  'Tt11111111111111tT',
  'TT0000000000000TTT',
  'TTTTTTTTTTTTTTTTTT',
]);

/** Plank door without a window (barn style), 16 x 24 + frame. */
export const DOOR_PLAIN = spr([
  'UUUUUUUUUUUUUUUUUU',
  'Uu1111111111111uuU',
  'Uu1443144314431uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1222222222221uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314kK1uuU',
  'Uu14331433143K1uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1222222222221uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1433143314331uuU',
  'Uu1222222222221uuU',
  'Uu1111111111111uuU',
  'UU0000000000000UUU',
  'UUUUUUUUUUUUUUUUUU',
]);

/** End of a split log, 5 x 5 (woodpile). */
export const LOGEND = spr(['.111.', '14441', '14541', '13431', '.111.']);

/** Chimney cap seen from above-front, 12 x 5. */
export const CHIMCAP = spr([
  '.0000000000.',
  '054444444450',
  '04xxxxxxxx30',
  '033333333320',
  '.0111111110.',
]);

/** Grass tuft growing against walls and posts, 7 x 5 (fixed greens). */
export const TUFT = spr([
  '..e....',
  '.eE.e..',
  'eEeeEe.',
  'EeEEeEe',
  '.EEEEE.',
]);
