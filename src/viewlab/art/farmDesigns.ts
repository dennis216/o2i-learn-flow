// The farm's working buildings (round G), each its own structure, by the
// same volume painter, light and scale as the 6.3 farmhouse (house.ts):
// the coop is not the barn or the house with another colour.
//
// Reference study (牧场 / 农场 photographs in the reference library): a hen
// house stands off the damp ground on stones; it is small and low, of
// plain boards with its frame showing; the hens have their own small door
// with a slide and a cleated ramp; nest boxes are a lean-to on the side
// with a lid that lifts from outside, so eggs are taken without going in;
// air comes in under the eaves through louvres and out through a little
// cupola on the ridge. Studied for parts and proportion, not copied.

import type { House, HVol } from './house';

function vol(v: Partial<HVol> & Pick<HVol, 'id' | 'r' | 'h' | 'roof'>): HVol {
  return { wall: 'boards', tone: 'woodHoney', plinth: 6, plinthTone: 'stone', corners: true, ...v };
}

/**
 * The coop: footprint 48 x 24 plus a 12-deep nest-box lean-to on its left.
 * A raised timber hen house of honey boards on a fieldstone base, the
 * frame in dark timber (corner posts, a girt under the eaves, knee
 * braces), a clay shingle roof with its ridge across and a louvred
 * cupola on it. A farmer's door up two steps on the left; the hens' door
 * with its slide on the right, a ramp down from it (a prop in front:
 * townProps 'ramp'); louvred vents under the eaves; the nest boxes' lid
 * on the lean-to.
 */
export function coop(): House {
  const shake = { mat: 'shake' as const, tone: 'roofRust' as const, trim: 'cream' as const };
  return {
    seed: 41,
    vols: [
      vol({
        id: 'main',
        r: [-24, -24, 24, 0],
        h: 36,
        roof: { kind: 'gable', axis: 'x', rise: 10, eave: 3, rake: 3, ...shake },
      }),
      vol({
        id: 'nest',
        r: [-36, -20, -24, -4],
        h: 24,
        tone: 'woodWarm',
        roof: { kind: 'shed', axis: 'x', rise: 5, eave: 2, rake: 2, mat: 'shake', tone: 'roofOak' },
      }),
    ],
    opens: [{ vol: 'main', kind: 'door', x: -12, z: 6, w: 12, h: 23, color: 'woodDark' }],
    porches: [{ r: [-19, 0, -5, 5], h: 6, tone: 'woodHoney', rails: [], steps: 2, stepTone: 'woodHoney' }],
    chims: [],
    decor: [
      // the frame: corner and door posts, the girt under the eaves, braces
      { vol: 'main', kind: 'beam', x: -23, z: 6, w: 2, h: 30, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 23, z: 6, w: 2, h: 30, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 1, z: 6, w: 2, h: 30, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 0, z: 31, w: 48, h: 2, tone: 'woodDark' },
      { vol: 'main', kind: 'brace', x: 19, z: 24, w: 6, h: 7, tone: 'woodDark', seed: 0 },
      { vol: 'main', kind: 'brace', x: 5, z: 24, w: 6, h: 7, tone: 'woodDark', seed: 1 },
      // vents under the eaves, the hens' door below them
      { vol: 'main', kind: 'vent', x: 13, z: 26, w: 14, h: 6 },
      { vol: 'main', kind: 'pophole', x: 14, z: 6, w: 8, h: 14, tone: 'woodDark' },
      // the nest boxes' lid
      { vol: 'nest', kind: 'hatch', x: -30, z: 10, w: 11, h: 8, tone: 'woodHoney' },
      { vol: 'nest', kind: 'beam', x: -30, z: 20, w: 12, h: 2, tone: 'woodDark' },
    ],
  };
}

// ---------------------------------------------------------------- round H
// The farm's other buildings, each drawn for what it is used for, by the
// same painter and in the same materials as the 6.3 farmhouse and the coop
// (reference library: 房子/畜棚-三种, 牧场/01, 08, 09, 12, 13; #330, #337,
// #338, #341, #342 — studied for proportion and structure, not copied):
//   - big roofs seen from above, short walls, a stone base under each;
//   - warm wood in three tones, red paint only on the barn and the byre;
//   - doors sized for who goes through them: a hay cart, a horse, a cow,
//     a duck, a farmer with a hoe.

/**
 * The barn (谷仓): the farm's store. A tall red-boarded hall with its gable
 * to the front, a pair of big X-braced doors for the hay cart, a hayloft
 * door with its hoist beam high in the gable, white corner trim, and a
 * lower lean-to on the left for the cart and the tools. Footprint 72 x 30.
 */
export function barnH(): House {
  const roof = { mat: 'shingle' as const, tone: 'roofBrown' as const, trim: 'cream' as const };
  return {
    seed: 23,
    vols: [
      vol({
        id: 'main',
        r: [-34, -32, 34, 0],
        h: 34,
        plinth: 5,
        tone: 'red',
        roof: { kind: 'gable', axis: 'y', rise: 24, eave: 3, rake: 3, ...roof },
      }),
      vol({
        id: 'lean',
        r: [-54, -26, -34, -2],
        h: 22,
        plinth: 4,
        tone: 'red',
        roof: { kind: 'shed', axis: 'x', rise: 7, eave: 3, rake: 2, mat: 'shingle', tone: 'roofBrown' },
      }),
    ],
    opens: [
      { vol: 'main', x: -22, kind: 'window', z: 14, w: 8, h: 8, color: 'cream' },
      { vol: 'main', x: 22, kind: 'window', z: 14, w: 8, h: 8, color: 'cream' },
      { vol: 'lean', x: -44, kind: 'door', z: 4, w: 10, h: 17, color: 'woodDark' },
    ],
    porches: [],
    chims: [],
    decor: [
      { vol: 'main', kind: 'xdoor', x: 0, z: 5, w: 26, h: 26, tone: 'cream', tone2: 'red' },
      { vol: 'main', kind: 'loft', x: 0, z: 36, w: 12, h: 13, tone: 'cream', tone2: 'woodDark' },
      { vol: 'main', kind: 'beam', x: -33, z: 5, w: 2, h: 29, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 33, z: 5, w: 2, h: 29, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 0, z: 32, w: 66, h: 2, tone: 'cream' },
    ],
  };
}

/**
 * The stable (马厩): long and low with its ridge along the front, deep
 * eaves over two horse stalls behind Dutch doors (taller and wider than a
 * person's door), a tack-room door at the end, a loft hatch above.
 * Footprint 60 x 26.
 */
export function stable(): House {
  const roof = { mat: 'shake' as const, tone: 'roofOak' as const, trim: 'cream' as const };
  return {
    seed: 51,
    vols: [
      vol({
        id: 'main',
        r: [-30, -26, 30, 0],
        h: 40,
        plinth: 4,
        tone: 'woodWarm',
        roof: { kind: 'gable', axis: 'x', rise: 13, eave: 4, rake: 3, ...roof },
      }),
    ],
    opens: [{ vol: 'main', x: 22, kind: 'door', z: 4, w: 9, h: 21, color: 'woodDark' }],
    porches: [],
    chims: [],
    decor: [
      { vol: 'main', kind: 'stall', x: -15, z: 4, w: 16, h: 26, tone: 'woodDark', tone2: 'woodHoney' },
      { vol: 'main', kind: 'stall', x: 5, z: 4, w: 16, h: 26, tone: 'woodDark', tone2: 'woodHoney' },
      { vol: 'main', kind: 'beam', x: -29, z: 4, w: 2, h: 36, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 29, z: 4, w: 2, h: 36, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 0, z: 31, w: 58, h: 2, tone: 'woodDark' },
      { vol: 'main', kind: 'hatch', x: 22, z: 30, w: 9, h: 6, tone: 'woodHoney' },
    ],
  };
}

/**
 * The tool shed (工具房): a small boarded shed with a lean-to roof sloping
 * to the back, a plank door with strap hinges, a little window, a rack of
 * tools on its side wall. Footprint 32 x 18.
 */
export function toolshed(): House {
  return {
    seed: 61,
    vols: [
      vol({
        id: 'main',
        r: [-16, -18, 16, 0],
        h: 32,
        plinth: 3,
        tone: 'woodGrey',
        roof: { kind: 'gable', axis: 'y', rise: 10, eave: 3, rake: 2, mat: 'shingle', tone: 'roofBlue', trim: 'woodDark' },
      }),
    ],
    opens: [
      { vol: 'main', x: -5, kind: 'door', z: 3, w: 11, h: 19, color: 'woodDark' },
      { vol: 'main', x: 9, kind: 'window', z: 12, w: 7, h: 7, color: 'woodDark' },
    ],
    porches: [],
    chims: [],
    decor: [
      { vol: 'main', kind: 'beam', x: -15, z: 3, w: 2, h: 29, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 15, z: 3, w: 2, h: 29, tone: 'woodDark' },
    ],
  };
}

/**
 * The byre (牛羊棚): cows and sheep. Fieldstone up to the knee, warm boards
 * above, a red clay roof like the farmhouse's with its ridge along the
 * front; a wide double door for the animals into the pasture, a person's
 * door beside it, louvred vents under the eaves. Footprint 84 x 30.
 */
export function byre(): House {
  return {
    seed: 71,
    vols: [
      vol({
        id: 'main',
        r: [-42, -30, 42, 0],
        h: 44,
        plinth: 9,
        plinthTone: 'stoneWarm',
        tone: 'woodWarm',
        roof: { kind: 'gable', axis: 'x', rise: 16, eave: 3, rake: 3, mat: 'shingle', tone: 'roofRed', trim: 'cream' },
      }),
    ],
    opens: [
      { vol: 'main', x: 24, kind: 'door', z: 2, w: 10, h: 22, color: 'woodDark' },
      { vol: 'main', x: -30, kind: 'window', z: 20, w: 9, h: 8, color: 'cream' },
      { vol: 'main', x: 36, kind: 'window', z: 20, w: 7, h: 8, color: 'cream' },
    ],
    porches: [],
    chims: [],
    decor: [
      { vol: 'main', kind: 'xdoor', x: -4, z: 2, w: 24, h: 28, tone: 'cream', tone2: 'red' },
      { vol: 'main', kind: 'vent', x: -18, z: 36, w: 10, h: 5 },
      { vol: 'main', kind: 'vent', x: 12, z: 36, w: 10, h: 5 },
      { vol: 'main', kind: 'beam', x: -41, z: 9, w: 2, h: 35, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 41, z: 9, w: 2, h: 35, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 13, z: 9, w: 2, h: 35, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 0, z: 33, w: 82, h: 2, tone: 'woodDark' },
    ],
  };
}

/**
 * The duck house (鸭舍): a small house on the pond's bank, sage-painted
 * boards on a low stone footing, a little shake roof, a wide low door for
 * the ducks (a ramp leads down from it to the water, a prop in front).
 * Footprint 26 x 14.
 */
export function duckhouse(): House {
  return {
    seed: 81,
    vols: [
      vol({
        id: 'main',
        r: [-13, -14, 13, 0],
        h: 26,
        plinth: 4,
        tone: 'sage',
        roof: { kind: 'gable', axis: 'x', rise: 6, eave: 3, rake: 2, mat: 'shake', tone: 'roofOak', trim: 'cream' },
      }),
    ],
    opens: [],
    porches: [],
    chims: [],
    decor: [
      { vol: 'main', kind: 'pophole', x: -3, z: 4, w: 10, h: 13, tone: 'woodDark' },
      { vol: 'main', kind: 'hatch', x: 7, z: 12, w: 7, h: 6, tone: 'woodHoney' },
      { vol: 'main', kind: 'beam', x: -12, z: 4, w: 2, h: 22, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 12, z: 4, w: 2, h: 22, tone: 'cream' },
    ],
  };
}


// ---------------------------------------------------------------- round I
// The user's round-I notes: the barn's roof was too tall and pointed, the
// stable and byre too plain. Reference sheets re-opened for this round
// (房子/畜棚-三种, #330, #341, #342, 牧场/08, 09, 12): a barn's roof is
// broad and low, about as tall as its walls, in two pitches a side
// (gambrel) so the loft is roomy; eaves deep and thick with a white fascia;
// the frame shows; a fieldstone base to the knee; doors for a hay cart.

/**
 * Barn option A (谷仓 方案A): the gable to the front, a gambrel roof only a
 * little taller than the walls (wall 26 + roof 22, was 34 + 24), deep
 * eaves, the hayloft door and hoist beam in the gable, a louvred vent at
 * the peak, white trim at the corners and under the eaves, big X-braced
 * doors with their own frame, and the cart shed as a lean-to tucked under
 * the main eave on the left. Footprint as before (88 x 34).
 */
export function barnA(): House {
  return {
    seed: 23,
    vols: [
      vol({
        id: 'main',
        r: [-34, -34, 34, 0],
        h: 26,
        plinth: 7,
        tone: 'red',
        roof: { kind: 'gable', axis: 'y', rise: 17, eave: 4, rake: 3, gambrel: [0.42, 0.64], mat: 'shingle', tone: 'roofBlue', trim: 'cream' },
      }),
      vol({
        id: 'lean',
        r: [-54, -28, -34, -2],
        h: 18,
        plinth: 5,
        tone: 'red',
        roof: { kind: 'shed', axis: 'x', rise: 5, eave: 3, rake: 2, mat: 'shingle', tone: 'roofBlue', trim: 'cream' },
      }),
    ],
    opens: [
      { vol: 'main', x: -24, kind: 'window', z: 13, w: 7, h: 7, color: 'cream' },
      { vol: 'main', x: 24, kind: 'window', z: 13, w: 7, h: 7, color: 'cream' },
      { vol: 'lean', x: -44, kind: 'door', z: 5, w: 10, h: 12, color: 'woodDark' },
    ],
    porches: [],
    chims: [],
    decor: [
      // the cart doors: a white frame round them, X-braced leaves
      { vol: 'main', kind: 'beam', x: 0, z: 25, w: 30, h: 2, tone: 'cream' },
      { vol: 'main', kind: 'xdoor', hardware: true, x: 0, z: 3, w: 26, h: 21, tone: 'cream', tone2: 'red' },
      // the hayloft door with its hoist beam, the vent at the peak
      { vol: 'main', kind: 'loft', x: 0, z: 29, w: 11, h: 10, tone: 'cream', tone2: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 0, z: 38, w: 4, h: 2, tone: 'woodDark' },
      { vol: 'main', kind: 'vent', x: 0, z: 39, w: 6, h: 2 },
      // corner boards and the girt under the eaves, stone sill
      { vol: 'main', kind: 'beam', x: -33, z: 7, w: 2, h: 19, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 33, z: 7, w: 2, h: 19, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: -22, z: 25, w: 24, h: 1, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 22, z: 25, w: 24, h: 1, tone: 'cream' },
      { vol: 'lean', kind: 'beam', x: -53, z: 5, w: 2, h: 12, tone: 'cream' },
    ],
  };
}

/**
 * Barn option B (谷仓 方案B): long and low with its ridge along the front,
 * so from above the roof is a broad gambrel slope of slate (wall 24, roof
 * 20); the cart doors in the long wall under a little hood, a person's
 * door and windows either side, louvred vents under the eaves, the corner
 * posts and girt in white, and a lower lean-to at the left end.
 */
export function barnB(): House {
  return {
    seed: 29,
    vols: [
      vol({
        id: 'main',
        r: [-42, -34, 34, 0],
        h: 28,
        plinth: 7,
        tone: 'red',
        roof: { kind: 'gable', axis: 'x', rise: 18, eave: 2, rake: 4, gambrel: [0.4, 0.55], mat: 'shingle', tone: 'roofSlate', trim: 'cream' },
      }),
      vol({
        id: 'lean',
        r: [-56, -28, -42, -2],
        h: 16,
        plinth: 5,
        tone: 'red',
        roof: { kind: 'shed', axis: 'x', rise: 6, eave: 3, rake: 2, mat: 'shingle', tone: 'roofSlate', trim: 'cream' },
      }),
    ],
    opens: [
      { vol: 'main', x: -30, kind: 'window', z: 12, w: 7, h: 7, color: 'cream' },
      { vol: 'main', x: 24, kind: 'door', z: 4, w: 9, h: 16, color: 'woodDark' },
      { vol: 'lean', x: -49, kind: 'window', z: 8, w: 6, h: 6, color: 'cream' },
    ],
    porches: [],
    chims: [],
    decor: [
      { vol: 'main', kind: 'beam', x: -6, z: 23, w: 32, h: 2, tone: 'cream' },
      { vol: 'main', kind: 'xdoor', hardware: true, x: -6, z: 3, w: 28, h: 20, tone: 'cream', tone2: 'red' },
      { vol: 'main', kind: 'vent', x: -30, z: 23, w: 8, h: 3 },
      { vol: 'main', kind: 'vent', x: 14, z: 23, w: 8, h: 3 },
      { vol: 'main', kind: 'beam', x: -41, z: 7, w: 2, h: 21, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 33, z: 7, w: 2, h: 21, tone: 'cream' },
      { vol: 'main', kind: 'beam', x: 13, z: 7, w: 2, h: 21, tone: 'cream' },
      { vol: 'lean', kind: 'beam', x: -55, z: 5, w: 2, h: 11, tone: 'cream' },
    ],
  };
}

/**
 * The stable, round I (马厩): a mono-pitch roof falling to the front over
 * the stalls, and below it a second, lower roof on posts over a boarded
 * walk, so the roof is in two layers and the stall fronts sit back in
 * shade. Three Dutch-door stalls (the horse's head height), a tack-room
 * door at the end, the frame showing. The hay rack, trough and hitch rail
 * stand outside (farmPlan props). Footprint 60 x 26 (+8 walk).
 */
export function stableI(): House {
  return {
    seed: 53,
    vols: [
      vol({
        id: 'main',
        r: [-30, -26, 30, 0],
        h: 28,
        plinth: 4,
        tone: 'woodWarm',
        roof: { kind: 'shed', axis: 'x', rise: 7, eave: 2, rake: 3, mat: 'shake', tone: 'roofOak', trim: 'woodDark' },
      }),
    ],
    opens: [{ vol: 'main', x: 24, kind: 'door', z: 1, w: 8, h: 18, color: 'woodDark' }],
    porches: [
      {
        r: [-30, 0, 30, 9],
        h: 1,
        tone: 'woodHoney',
        rails: [],
        posts: [-29, -9, 11, 29],
        postTone: 'woodDark',
        roof: { z: 26, rise: 5, eave: 2, mat: 'shake', tone: 'roofOak', trim: 'woodDark' },
      },
    ],
    chims: [],
    decor: [
      { vol: 'main', kind: 'stall', x: -20, z: 1, w: 15, h: 21, tone: 'woodDark', tone2: 'woodHoney' },
      { vol: 'main', kind: 'stall', openBay: true, x: 0, z: 1, w: 17, h: 21, tone: 'woodDark', tone2: 'woodHoney' },
      { vol: 'main', kind: 'stall', x: 14, z: 1, w: 9, h: 20, tone: 'woodDark', tone2: 'woodHoney' },
      { vol: 'main', kind: 'beam', x: -29, z: 4, w: 2, h: 26, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 29, z: 4, w: 2, h: 26, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 0, z: 27, w: 58, h: 2, tone: 'woodDark' },
      { vol: 'main', kind: 'vent', x: -13, z: 23, w: 8, h: 3 },
      { vol: 'main', kind: 'vent', x: 3, z: 23, w: 8, h: 3 },
    ],
  };
}

/**
 * The byre, round I (牛羊棚): fieldstone to the knee, warm boards above,
 * a clay roof with its ridge along the front and deep eaves; a wide pair
 * of doors for the cows (30 wide) opening to the pasture, a person's door,
 * vents high under the eaves, the frame in dark timber; and an open-fronted
 * shelter on posts at the right end where the sheep and cows stand out of
 * the rain, its roof lower than the main one.
 */
export function byreI(): House {
  return {
    seed: 73,
    vols: [
      vol({
        id: 'main',
        r: [-42, -30, 22, 0],
        h: 38,
        plinth: 9,
        plinthTone: 'stoneWarm',
        tone: 'woodWarm',
        roof: { kind: 'gable', axis: 'x', rise: 11, eave: 3, rake: 3, mat: 'shingle', tone: 'roofRust', trim: 'cream' },
      }),
    ],
    opens: [
      { vol: 'main', x: 14, kind: 'door', z: 2, w: 9, h: 18, color: 'woodDark' },
      { vol: 'main', x: -36, kind: 'window', z: 13, w: 9, h: 10, color: 'cream' },
    ],
    porches: [
      {
        r: [22, -26, 42, 0],
        h: 0,
        tone: 'woodHoney',
        rails: [],
        posts: [23, 41],
        postTone: 'woodDark',
        roof: { z: 24, rise: 7, eave: 3, depth: 26, mat: 'shingle', tone: 'roofRust', trim: 'cream' },
      },
    ],
    chims: [],
    decor: [
      { vol: 'main', kind: 'beam', x: -12, z: 25, w: 34, h: 2, tone: 'woodDark' },
      { vol: 'main', kind: 'xdoor', hardware: true, x: -12, z: 2, w: 30, h: 24, tone: 'cream', tone2: 'red' },
      { vol: 'main', kind: 'vent', x: -34, z: 25, w: 8, h: 3 },
      { vol: 'main', kind: 'vent', x: 12, z: 25, w: 8, h: 3 },
      { vol: 'main', kind: 'beam', x: -41, z: 9, w: 2, h: 21, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 21, z: 9, w: 2, h: 21, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: 5, z: 9, w: 2, h: 21, tone: 'woodDark' },
      { vol: 'main', kind: 'beam', x: -10, z: 28, w: 62, h: 2, tone: 'woodDark' },
    ],
  };
}

/** Round-I designs offered side by side (only the chosen one goes in). */
export const BARN_OPTIONS = { A: barnA, B: barnB };

/** Every farm building drawn here, by the id the world gives it. */
export const FARM_DESIGNS: Record<string, () => House> = {
  F03: barnA,
  F04: coop,
  F21: stableI,
  F22: toolshed,
  F23: byreI,
  F24: duckhouse,
};
