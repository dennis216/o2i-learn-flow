// Three farmhouse schemes, each in three tiers. They differ in structure,
// not only in colour:
//
//  A  Cross-gable cottage: a side-gabled main house, a front gable over
//     the door; grows a set-back side wing and a covered porch, then a
//     two-storey core with two wings and a wrap porch.
//  B  Gable-front cabin: the gable faces the yard (the first house the
//     player liked); grows a lean-to and a side-gabled kitchen wing with a
//     covered porch, then a second gabled block standing forward in an L
//     with the porch in its corner.
//  C  Stone and timber: hipped roofs on stone; grows a lean-to and a hipped
//     porch on posts, then a half-timbered upper storey, hipped wings both
//     sides and a gabled entrance porch.
//
// Units are the island's: the old protagonist is about 25 tall. A door is
// 14 wide and 26 high, a window 13 x 15 with its sill at 10, a porch floor
// 5 up with steps of 3, a rail at hip height (9 over the floor).
//
// The main house's front wall stands at y = 0, centred on x = 0.

import type { House, HPorch, HVol } from './house';

export type SchemeId = 'A' | 'B' | 'C' | 'D';
export type Tier = 1 | 2 | 3;

const DOOR = { kind: 'door' as const, z: 0, w: 14, h: 26 };
const WIN = { kind: 'window' as const, z: 10, w: 13, h: 15 };

function vol(v: Partial<HVol> & Pick<HVol, 'id' | 'r' | 'h' | 'roof'>): HVol {
  return {
    wall: 'boards',
    tone: 'woodWarm',
    plinth: 3,
    plinthTone: 'stone',
    corners: true,
    ...v,
  };
}

function porch(p: Partial<HPorch> & Pick<HPorch, 'r'>): HPorch {
  return { h: 5, tone: 'woodHoney', rails: ['S', 'E', 'W'], steps: 2, ...p };
}

// --------------------------------------------------------------------------
// A: cross-gable cottage

function A(t: Tier): House {
  const red = {
    mat: 'shingle' as const,
    tone: 'roofRed' as const,
    trim: 'woodHoney' as const,
  };
  if (t === 1)
    return {
      seed: 3,
      vols: [
        vol({
          id: 'main',
          r: [-30, -26, 30, 0],
          h: 36,
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 15,
            eave: 4,
            rake: 4,
            ...red,
          },
        }),
        // The front gable over the door stands out a little.
        vol({
          id: 'bay',
          r: [-12, -14, 12, 6],
          h: 36,
          roof: {
            kind: 'gable',
            axis: 'y',
            rise: 14,
            eave: 3,
            rake: 3,
            ...red,
          },
        }),
        // Firewood under a lean-to on the right.
        vol({
          id: 'shed',
          r: [30, -22, 44, -4],
          h: 20,
          plinth: 0,
          woodshed: true,
          roof: {
            kind: 'shed',
            axis: 'x',
            rise: 6,
            eave: 3,
            rake: 2,
            mat: 'shake',
            tone: 'roofBrown',
          },
        }),
      ],
      opens: [
        { vol: 'bay', x: 0, ...DOOR, color: 'woodWarm' },
        { vol: 'main', x: -21, ...WIN, shutters: 'green', box: true },
        { vol: 'main', x: 21, ...WIN, shutters: 'green', box: true },
        { vol: 'bay', x: 0, kind: 'round', z: 40, w: 9, h: 9 },
      ],
      porches: [
        porch({
          r: [-30, 0, 30, 14],
          rails: ['S', 'E', 'W'],
          gap: [-8, 8],
          steps: 2,
        }),
      ],
      chims: [{ x: -18, y: -16, w: 7, d: 6, top: 62, tone: 'stone' }],
    };
  if (t === 2)
    return {
      seed: 4,
      vols: [
        vol({
          id: 'main',
          r: [-34, -28, 34, 0],
          h: 38,
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 16,
            eave: 4,
            rake: 4,
            ...red,
          },
        }),
        vol({
          id: 'bay',
          r: [-14, -18, 14, 8],
          h: 38,
          roof: {
            kind: 'gable',
            axis: 'y',
            rise: 17,
            eave: 3,
            rake: 3,
            ...red,
          },
        }),
        // A set-back kitchen wing on the left, lower, its own roof.
        vol({
          id: 'wing',
          r: [-62, -28, -34, -6],
          h: 30,
          wall: 'lap',
          tone: 'sage',
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 13,
            eave: 3,
            rake: 3,
            ...red,
          },
        }),
      ],
      opens: [
        { vol: 'bay', x: 0, ...DOOR },
        { vol: 'main', x: -24, ...WIN, shutters: 'green', box: true },
        { vol: 'main', x: 24, ...WIN, shutters: 'green', box: true },
        { vol: 'bay', x: 0, kind: 'round', z: 42, w: 9, h: 9 },
        { vol: 'wing', x: -48, ...WIN, z: 9, shutters: 'woodDark' },
      ],
      porches: [
        porch({
          r: [-34, 0, 34, 16],
          rails: ['S', 'E', 'W'],
          gap: [-7, 7],
          steps: 2,
          roof: {
            z: 35,
            rise: 5,
            eave: 3,
            depth: 9,
            span: [14, 34],
            mat: 'shingle',
            tone: 'roofRed',
            trim: 'cream',
          },
          posts: [16, 32],
        }),
      ],
      chims: [
        { x: 20, y: -18, w: 7, d: 6, top: 66, tone: 'stone' },
        { x: -52, y: -18, w: 6, d: 5, top: 48, tone: 'brick' },
      ],
    };
  return {
    seed: 5,
    vols: [
      // Two-storey core.
      vol({
        id: 'main',
        r: [-30, -30, 30, 0],
        h: 54,
        plinth: 5,
        upper: { from: 31, wall: 'lap', tone: 'cream' },
        roof: { kind: 'gable', axis: 'x', rise: 17, eave: 4, rake: 4, ...red },
      }),
      vol({
        id: 'bay',
        r: [-13, -20, 13, 8],
        h: 54,
        plinth: 5,
        upper: { from: 31, wall: 'lap', tone: 'cream' },
        roof: { kind: 'gable', axis: 'y', rise: 17, eave: 3, rake: 3, ...red },
      }),
      // Single-storey wings, set back, one each side.
      vol({
        id: 'wingL',
        r: [-62, -30, -30, -4],
        h: 34,
        plinth: 5,
        wall: 'lap',
        tone: 'sage',
        roof: { kind: 'hip', axis: 'x', rise: 14, eave: 3, rake: 3, ...red },
      }),
      vol({
        id: 'wingR',
        r: [30, -32, 58, 4],
        h: 34,
        plinth: 5,
        roof: { kind: 'gable', axis: 'y', rise: 16, eave: 3, rake: 3, ...red },
      }),
    ],
    opens: [
      { vol: 'bay', x: 0, ...DOOR },
      { vol: 'bay', x: 0, ...WIN, z: 37 },
      { vol: 'main', x: -22, ...WIN, shutters: 'green', box: true },
      { vol: 'main', x: -22, ...WIN, z: 37, shutters: 'green' },
      { vol: 'main', x: 22, ...WIN, z: 37, shutters: 'green' },
      { vol: 'wingL', x: -46, ...WIN, shutters: 'green', box: true },
      { vol: 'wingR', x: 44, ...WIN, shutters: 'green', box: true },
      { vol: 'wingR', x: 44, kind: 'round', z: 38, w: 8, h: 8 },
    ],
    porches: [
      porch({
        r: [-62, -4, 30, 16],
        rails: ['S', 'W', 'E'],
        gap: [-7, 7],
        steps: 2,
        roof: {
          z: 35,
          rise: 5,
          eave: 3,
          depth: 13,
          span: [-62, -13],
          mat: 'shingle',
          tone: 'roofRed',
          trim: 'cream',
        },
        posts: [-60, -37, -15],
      }),
    ],
    chims: [
      { x: -20, y: -20, w: 8, d: 7, top: 82, tone: 'stone' },
      { x: 50, y: -20, w: 6, d: 5, top: 54, tone: 'brick' },
    ],
  };
}

// --------------------------------------------------------------------------
// D: broad-eaved farmhouse (round 5). Built to the rules the view lab's
// pitch sweep gave:
//  - Every large roof has its ridge across (axis x). A ridge running into
//    the picture turns its slopes into tall upright strips that read as
//    walls; only short things (the porch, a dormer) may face forward.
//  - Walls are as tall as the door needs (door 26 + lintel), one storey.
//  - A tier grows wider and deeper, never taller: a wing set back at the
//    side, then a wing brought forward under a hipped roof (a hip, unlike a
//    gable, never shows an upright strip) that closes a small courtyard.
//  - The porch is its own depth layer: a floor one step up, a shed roof on
//    posts, rails only at the ends so the front stays open.
//  - Tier 2 and 3 stand on a stone foundation.

function D(t: Tier): House {
  const clay = {
    mat: 'shingle' as const,
    tone: 'roofClay' as const,
    trim: 'woodDark' as const,
  };
  if (t === 1)
    return {
      seed: 11,
      vols: [
        vol({
          id: 'main',
          r: [-36, -30, 36, 0],
          h: 32,
          plinth: 3,
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 10,
            eave: 4,
            rake: 4,
            ...clay,
          },
        }),
        // A shallow gable over the door: the roof's one forward accent.
        vol({
          id: 'bay',
          r: [-8, -10, 16, 3],
          h: 32,
          plinth: 3,
          roof: {
            kind: 'gable',
            axis: 'y',
            rise: 8,
            eave: 2,
            rake: 2,
            ...clay,
          },
        }),
        vol({
          id: 'shed',
          r: [36, -26, 48, -8],
          h: 18,
          plinth: 0,
          woodshed: true,
          roof: {
            kind: 'shed',
            axis: 'x',
            rise: 5,
            eave: 2,
            rake: 2,
            mat: 'shake',
            tone: 'roofBrown',
          },
        }),
      ],
      opens: [
        { vol: 'bay', x: 4, ...DOOR, z: 3, color: 'woodWarm' },
        { vol: 'main', x: -20, ...WIN, z: 12, shutters: 'green', box: true },
        { vol: 'main', x: 25, ...WIN, z: 12, shutters: 'green', box: true },
      ],
      porches: [
        porch({ r: [-12, 3, 20, 13], h: 3, rails: ['E', 'W'], steps: 1 }),
      ],
      chims: [{ x: -24, y: -18, w: 7, d: 6, top: 52, tone: 'stone' }],
    };
  if (t === 2)
    return {
      seed: 12,
      vols: [
        vol({
          id: 'main',
          r: [-40, -30, 40, 0],
          h: 32,
          plinth: 6,
          plinthTone: 'stone',
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 11,
            eave: 4,
            rake: 4,
            ...clay,
          },
        }),
        vol({
          id: 'bay',
          r: [-12, -10, 16, 3],
          h: 32,
          plinth: 6,
          plinthTone: 'stone',
          upper: { from: 32, wall: 'boards', tone: 'cream' },
          roof: {
            kind: 'gable',
            axis: 'y',
            rise: 9,
            eave: 2,
            rake: 2,
            ...clay,
          },
        }),
        // A kitchen wing set back at the left, lower, the same ridge
        // direction: the two roofs step down instead of crossing.
        vol({
          id: 'wing',
          r: [-70, -28, -40, -4],
          h: 26,
          plinth: 6,
          plinthTone: 'stone',
          wall: 'lap',
          tone: 'sage',
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 8,
            eave: 3,
            rake: 3,
            ...clay,
          },
        }),
      ],
      opens: [
        { vol: 'bay', x: 2, ...DOOR, z: 6 },
        { vol: 'main', x: -22, ...WIN, z: 14, shutters: 'green', box: true },
        { vol: 'main', x: 26, ...WIN, z: 14, shutters: 'green', box: true },
        { vol: 'wing', x: -55, ...WIN, z: 12, shutters: 'woodDark' },
      ],
      porches: [
        porch({
          r: [-36, 3, 36, 15],
          h: 6,
          rails: ['S', 'E', 'W'],
          gap: [-8, 12],
          steps: 2,
          posts: [-35, 35],
        }),
      ],
      chims: [
        { x: 24, y: -18, w: 7, d: 6, top: 56, tone: 'stone' },
        { x: -60, y: -16, w: 6, d: 5, top: 44, tone: 'brick' },
      ],
    };
  return {
    seed: 13,
    vols: [
      vol({
        id: 'main',
        r: [-44, -32, 44, 0],
        h: 32,
        plinth: 6,
        plinthTone: 'stone',
        roof: { kind: 'gable', axis: 'x', rise: 12, eave: 4, rake: 4, ...clay },
      }),
      vol({
        id: 'bay',
        r: [-16, -10, 14, 3],
        h: 32,
        plinth: 6,
        plinthTone: 'stone',
        roof: { kind: 'gable', axis: 'y', rise: 10, eave: 2, rake: 2, ...clay },
      }),
      // Set back on the left: the kitchen.
      vol({
        id: 'wingL',
        r: [-76, -30, -44, -6],
        h: 26,
        plinth: 6,
        plinthTone: 'stone',
        wall: 'lap',
        tone: 'sage',
        roof: { kind: 'gable', axis: 'x', rise: 8, eave: 3, rake: 3, ...clay },
      }),
      // Brought forward on the right under a hip: with the porch it closes
      // a small courtyard in front of the door.
      vol({
        id: 'wingR',
        r: [44, -24, 90, 12],
        h: 28,
        plinth: 6,
        plinthTone: 'stone',
        roof: { kind: 'hip', axis: 'x', rise: 11, eave: 3, rake: 3, ...clay },
      }),
    ],
    opens: [
      { vol: 'bay', x: -1, ...DOOR, z: 6 },
      { vol: 'main', x: -26, ...WIN, z: 14, shutters: 'green', box: true },
      { vol: 'main', x: 24, ...WIN, z: 14, shutters: 'green', box: true },
      { vol: 'wingL', x: -60, ...WIN, z: 12, shutters: 'woodDark' },
      { vol: 'wingR', x: 58, ...WIN, z: 13, shutters: 'green', box: true },
      { vol: 'wingR', x: 78, ...WIN, z: 13, shutters: 'green', box: true },
    ],
    porches: [
      porch({
        r: [-44, 3, 44, 16],
        h: 6,
        rails: ['S', 'W'],
        gap: [-12, 8],
        steps: 2,
        posts: [-43, 43],
      }),
    ],
    chims: [
      { x: -28, y: -20, w: 8, d: 7, top: 60, tone: 'stone' },
      { x: 80, y: -8, w: 6, d: 5, top: 50, tone: 'brick' },
    ],
  };
}

// --------------------------------------------------------------------------
// B: gable-front cabin

function B(t: Tier): House {
  const red = {
    mat: 'shingle' as const,
    tone: 'roofRed' as const,
    trim: 'woodDark' as const,
  };
  const main = (w: number, d: number, h: number, rise: number) =>
    vol({
      id: 'main',
      r: [-w / 2, -d, w / 2, 0],
      h,
      roof: { kind: 'gable', axis: 'y', rise, eave: 4, rake: 4, ...red },
    });
  if (t === 1)
    return {
      seed: 6,
      vols: [
        main(52, 26, 34, 21),
        vol({
          id: 'shed',
          r: [-40, -24, -26, -4],
          h: 20,
          plinth: 0,
          woodshed: true,
          roof: {
            kind: 'shed',
            axis: 'x',
            rise: 6,
            eave: 3,
            rake: 2,
            mat: 'shake',
            tone: 'roofBrown',
          },
        }),
      ],
      opens: [
        { vol: 'main', x: 9, ...DOOR },
        { vol: 'main', x: -12, ...WIN, shutters: 'woodDark', box: true },
        { vol: 'main', x: 0, kind: 'round', z: 41, w: 9, h: 9 },
      ],
      porches: [
        porch({
          r: [-26, 0, 26, 12],
          rails: ['S', 'E', 'W'],
          gap: [1, 17],
          steps: 2,
        }),
      ],
      chims: [{ x: 14, y: -18, w: 7, d: 6, top: 60, tone: 'stone' }],
    };
  if (t === 2)
    return {
      seed: 7,
      vols: [
        main(54, 28, 36, 22),
        // A side-gabled kitchen wing, set back on the right.
        vol({
          id: 'wing',
          r: [27, -28, 60, -4],
          h: 30,
          wall: 'lap',
          tone: 'woodHoney',
          roof: {
            kind: 'gable',
            axis: 'x',
            rise: 12,
            eave: 3,
            rake: 3,
            ...red,
          },
        }),
        vol({
          id: 'shed',
          r: [-42, -24, -27, -4],
          h: 20,
          plinth: 0,
          woodshed: true,
          roof: {
            kind: 'shed',
            axis: 'x',
            rise: 6,
            eave: 3,
            rake: 2,
            mat: 'shake',
            tone: 'roofBrown',
          },
        }),
      ],
      opens: [
        { vol: 'main', x: 0, ...DOOR },
        { vol: 'main', x: -17, ...WIN, shutters: 'woodDark', box: true },
        { vol: 'main', x: 17, ...WIN, shutters: 'woodDark', box: true },
        { vol: 'main', x: 0, kind: 'round', z: 42, w: 9, h: 9 },
        { vol: 'wing', x: 44, ...WIN, z: 9, box: true },
      ],
      porches: [
        porch({
          r: [-27, 0, 27, 13],
          rails: ['S', 'E', 'W'],
          gap: [-8, 8],
          steps: 2,
          roof: {
            z: 33,
            rise: 4,
            eave: 3,
            depth: 9,
            mat: 'shingle',
            tone: 'roofRed',
          },
          posts: [-25, -9, 9, 25],
        }),
      ],
      chims: [{ x: 48, y: -16, w: 7, d: 6, top: 52, tone: 'stone' }],
    };
  return {
    seed: 8,
    vols: [
      main(54, 30, 38, 23),
      // A second gabled block standing forward on the left: an L.
      vol({
        id: 'fore',
        r: [-64, -26, -27, 14],
        h: 36,
        plinth: 5,
        wall: 'boards',
        tone: 'woodHoney',
        roof: { kind: 'gable', axis: 'y', rise: 20, eave: 4, rake: 4, ...red },
      }),
      vol({
        id: 'wing',
        r: [27, -30, 58, -6],
        h: 30,
        wall: 'lap',
        tone: 'cream',
        roof: { kind: 'gable', axis: 'x', rise: 12, eave: 3, rake: 3, ...red },
      }),
    ],
    opens: [
      { vol: 'main', x: 4, ...DOOR },
      { vol: 'main', x: 19, ...WIN, shutters: 'woodDark', box: true },
      { vol: 'main', x: 0, kind: 'round', z: 44, w: 10, h: 10 },
      { vol: 'fore', x: -54, ...WIN, shutters: 'woodDark', box: true },
      { vol: 'fore', x: -37, ...WIN, shutters: 'woodDark', box: true },
      { vol: 'fore', x: -45.5, ...WIN, z: 38, w: 11, h: 11 },
      { vol: 'wing', x: 43, ...WIN, z: 9, box: true },
    ],
    porches: [
      porch({
        r: [-27, 0, 27, 14],
        rails: ['S', 'E'],
        gap: [-4, 12],
        steps: 2,
        roof: {
          z: 34,
          rise: 4,
          eave: 3,
          depth: 9,
          mat: 'shingle',
          tone: 'roofRed',
        },
        posts: [-25, -6, 14, 25],
      }),
    ],
    chims: [
      { x: -46, y: -14, w: 8, d: 7, top: 66, tone: 'stone' },
      { x: 48, y: -18, w: 6, d: 5, top: 50, tone: 'brick' },
    ],
  };
}

// --------------------------------------------------------------------------
// C: stone and timber, hipped roofs

function C(t: Tier): House {
  const slate = {
    mat: 'slate' as const,
    tone: 'roofSlate' as const,
    trim: 'woodDark' as const,
  };
  if (t === 1)
    return {
      seed: 9,
      vols: [
        vol({
          id: 'main',
          r: [-30, -26, 30, 0],
          h: 34,
          plinth: 0,
          wall: 'fieldstone',
          tone: 'stoneWarm',
          upper: { from: 22, wall: 'boards', tone: 'woodWarm' },
          roof: {
            kind: 'hip',
            axis: 'x',
            rise: 13,
            eave: 4,
            rake: 4,
            ...slate,
          },
        }),
      ],
      opens: [
        { vol: 'main', x: 4, ...DOOR, color: 'green' },
        { vol: 'main', x: -17, ...WIN, box: true },
        { vol: 'main', x: 21, ...WIN, box: true },
      ],
      porches: [
        porch({
          r: [-8, 0, 16, 11],
          rails: ['S', 'E', 'W'],
          gap: [-6, 14],
          steps: 2,
          tone: 'stone',
          stepTone: 'stone',
          roof: {
            z: 33,
            rise: 4,
            eave: 2,
            depth: 7,
            mat: 'slate',
            tone: 'roofSlate',
          },
          posts: [-6, 14],
          postTone: 'woodDark',
        }),
      ],
      chims: [{ x: -24, y: -15, w: 8, d: 7, top: 54, tone: 'stone' }],
    };
  if (t === 2)
    return {
      seed: 10,
      vols: [
        vol({
          id: 'main',
          r: [-34, -28, 34, 0],
          h: 36,
          plinth: 0,
          wall: 'fieldstone',
          tone: 'stoneWarm',
          upper: { from: 23, wall: 'boards', tone: 'woodWarm' },
          roof: {
            kind: 'hip',
            axis: 'x',
            rise: 14,
            eave: 4,
            rake: 4,
            ...slate,
          },
        }),
        // A lean-to workroom on the right, set back.
        vol({
          id: 'lean',
          r: [34, -26, 56, -6],
          h: 22,
          wall: 'boards',
          tone: 'woodGrey',
          roof: {
            kind: 'shed',
            axis: 'x',
            rise: 7,
            eave: 3,
            rake: 2,
            ...slate,
          },
        }),
      ],
      opens: [
        { vol: 'main', x: 0, ...DOOR, color: 'green' },
        { vol: 'main', x: -20, ...WIN, box: true },
        { vol: 'main', x: 20, ...WIN, box: true },
        { vol: 'lean', x: 45, ...WIN, z: 8, w: 11, h: 11 },
      ],
      porches: [
        porch({
          r: [-34, 0, 34, 13],
          rails: ['S', 'E', 'W'],
          gap: [-8, 8],
          steps: 2,
          roof: {
            z: 33,
            rise: 4,
            eave: 3,
            depth: 9,
            mat: 'slate',
            tone: 'roofSlate',
          },
          posts: [-32, -10, 10, 32],
          postTone: 'woodDark',
        }),
      ],
      chims: [{ x: -26, y: -16, w: 8, d: 7, top: 62, tone: 'stone' }],
    };
  return {
    seed: 11,
    vols: [
      vol({
        id: 'main',
        r: [-32, -30, 32, 0],
        h: 52,
        plinth: 0,
        wall: 'fieldstone',
        tone: 'stoneWarm',
        upper: { from: 30, wall: 'halftimber', tone: 'plaster' },
        roof: { kind: 'hip', axis: 'x', rise: 16, eave: 4, rake: 4, ...slate },
      }),
      vol({
        id: 'wingL',
        r: [-60, -30, -32, -6],
        h: 32,
        plinth: 0,
        wall: 'fieldstone',
        tone: 'stoneWarm',
        roof: { kind: 'hip', axis: 'x', rise: 10, eave: 3, rake: 3, ...slate },
      }),
      vol({
        id: 'wingR',
        r: [32, -30, 60, -6],
        h: 32,
        plinth: 0,
        wall: 'fieldstone',
        tone: 'stoneWarm',
        roof: { kind: 'hip', axis: 'x', rise: 10, eave: 3, rake: 3, ...slate },
      }),
      // A gabled entrance porch, walled, standing out.
      vol({
        id: 'entry',
        r: [-11, -6, 11, 10],
        h: 34,
        plinth: 0,
        wall: 'halftimber',
        tone: 'plaster',
        roof: {
          kind: 'gable',
          axis: 'y',
          rise: 13,
          eave: 3,
          rake: 3,
          ...slate,
        },
      }),
    ],
    opens: [
      { vol: 'entry', x: 0, ...DOOR, color: 'green' },
      { vol: 'main', x: -21, ...WIN, box: true },
      { vol: 'main', x: 21, ...WIN, box: true },
      { vol: 'main', x: -18, ...WIN, z: 36 },
      { vol: 'main', x: 0, ...WIN, z: 36 },
      { vol: 'main', x: 18, ...WIN, z: 36 },
      { vol: 'wingL', x: -46, ...WIN, box: true },
      { vol: 'wingR', x: 46, ...WIN, box: true },
    ],
    porches: [
      porch({
        r: [-32, 0, 32, 20],
        rails: ['S', 'E', 'W'],
        gap: [-8, 8],
        steps: 2,
        tone: 'stone',
        stepTone: 'stone',
        postTone: 'woodDark',
      }),
    ],
    chims: [
      { x: -22, y: -18, w: 8, d: 7, top: 76, tone: 'stone' },
      { x: 22, y: -18, w: 8, d: 7, top: 76, tone: 'stone' },
    ],
  };
}

/**
 * The steepest a main roof may be: rise over half its span. Beyond about
 * 0.8 (39 degrees) the oblique view stretches a gable into a tall spike
 * and the roof swamps the walls; the numbers in each scheme stay as upper
 * limits.
 */
export const MAX_PITCH = 0.8;
function gentle(h: House): House {
  for (const v of h.vols) {
    const f = v.roof;
    if (f.kind === 'shed') continue;
    const [x0, y0, x1, y1] = v.r;
    const half =
      f.kind === 'hip'
        ? Math.min(x1 - x0, y1 - y0) / 2
        : f.axis === 'x'
          ? (y1 - y0) / 2
          : (x1 - x0) / 2;
    f.rise = Math.min(f.rise, Math.max(6, Math.round(half * MAX_PITCH)));
  }
  return h;
}
export const HOUSE_SCHEMES: Record<SchemeId, (t: Tier) => House> = {
  A: (t) => gentle(A(t)),
  B: (t) => gentle(B(t)),
  C: (t) => gentle(C(t)),
  D: (t) => gentle(D(t)),
};
export const SCHEME_LABEL: Record<SchemeId, string> = {
  A: '方案A 交叉山墙小屋',
  B: '方案B 山墙朝前木屋',
  C: '方案C 石木四坡屋',
  D: '方案D 宽檐农舍（第5轮）',
};

/**
 * The barn (the coop's building): a tall gable-front barn of red boards on
 * a low stone base, a wide braced double door, a hay-loft opening under
 * the ridge, and a lower lean-to stall on its left.
 */
export function barn(): House {
  const slate = {
    mat: 'shingle' as const,
    tone: 'roofSlate' as const,
    trim: 'cream' as const,
  };
  return {
    seed: 21,
    vols: [
      vol({
        id: 'main',
        r: [-40, -30, 40, 0],
        h: 28,
        plinth: 3,
        wall: 'boards',
        tone: 'red',
        roof: {
          kind: 'gable',
          axis: 'y',
          rise: 16,
          eave: 4,
          rake: 4,
          ...slate,
        },
      }),
      vol({
        id: 'stall',
        r: [-62, -26, -40, -4],
        h: 22,
        plinth: 2,
        wall: 'boards',
        tone: 'red',
        roof: {
          kind: 'shed',
          axis: 'x',
          rise: 6,
          eave: 3,
          rake: 2,
          mat: 'shingle',
          tone: 'roofSlate',
        },
      }),
    ],
    opens: [
      { vol: 'main', x: 0, kind: 'barn', z: 0, w: 24, h: 26, color: 'red' },
      { vol: 'main', x: 0, kind: 'window', z: 31, w: 12, h: 9 },
      { vol: 'main', x: -25, kind: 'window', z: 12, w: 9, h: 9 },
      { vol: 'main', x: 25, kind: 'window', z: 12, w: 9, h: 9 },
      { vol: 'stall', x: -51, kind: 'window', z: 9, w: 9, h: 8 },
    ],
    porches: [],
    chims: [],
  };
}

/**
 * The same house seen from another camera pitch, for the view lab: every
 * height (walls, roofs, porch floors, openings, chimneys) times k, ground
 * plan untouched. k = cot(pitch): 1 at 45 degrees (the island's view),
 * below 1 looking down more steeply, above 1 looking more from the side.
 */
export function foreshorten(h: House, k: number): House {
  const z = (v: number) => Math.round(v * k * 2) / 2;
  return {
    ...h,
    vols: h.vols.map((v) => ({
      ...v,
      h: z(v.h),
      plinth: v.plinth === undefined ? undefined : z(v.plinth),
      upper: v.upper && { ...v.upper, from: z(v.upper.from) },
      roof: { ...v.roof, rise: Math.max(2, z(v.roof.rise)) },
    })),
    opens: h.opens.map((o) => ({ ...o, z: z(o.z), h: Math.max(3, z(o.h)) })),
    porches: h.porches.map((p) => ({
      ...p,
      h: z(p.h),
      roof: p.roof && {
        ...p.roof,
        z: z(p.roof.z),
        rise: Math.max(1, z(p.roof.rise)),
      },
    })),
    chims: h.chims.map((c) => ({ ...c, top: z(c.top) })),
  };
}

/**
 * The greenhouse (round 5): glazed walls on a brick knee wall, a glass
 * roof with its ridge across, so both slopes show as planes that catch the
 * light differently, a glazed door in the middle. Footprint 52 x 30.
 */
export function greenhouse(): House {
  return {
    seed: 31,
    vols: [
      vol({
        id: 'main',
        r: [-24, -32, 24, 0],
        h: 24,
        plinth: 6,
        plinthTone: 'brick',
        glass: true,
        corners: false,
        tone: 'white',
        roof: {
          kind: 'gable',
          axis: 'y',
          rise: 17,
          eave: 1,
          rake: 1,
          mat: 'glass',
          tone: 'glass',
          trim: 'white',
        },
      }),
    ],
    opens: [
      {
        vol: 'main',
        x: 0,
        kind: 'door',
        z: 0,
        w: 12,
        h: 22,
        color: 'white',
        plain: true,
      },
    ],
    porches: [],
    chims: [],
  };
}
