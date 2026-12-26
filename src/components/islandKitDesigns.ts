// The island's buildings as parametric kits, drawn by the hand-pixel
// renderer of the view lab (scheme B). Each building has its own massing:
// the farmhouse grows through three upgrades (a long cottage, then a
// kitchen wing, then a hipped stone-plinth house), the coop is a tall
// front-gabled barn, the lookout a log lodge, the harbour hut a stone and
// half-timber shop. Sizes are set against the player (about 25 px tall).
//
// Pure data: no canvas here, so the same table can be rendered offline.

import { FARM_PLANS, KIT_DEFAULTS, type KitParams } from '@/viewlab/art/kit';

export type KitBuilding =
  | 'home1'
  | 'home2'
  | 'home3'
  | 'coop'
  | 'lookout'
  | 'harbor';

// The first house (after the initial-farmhouse reference); the upgrades
// grow from it.
const HOME1: Partial<KitParams> = {
  plan: 'classic',
  roofAxis: 1,
  width: 58,
  depth: 42,
  wallH: 32,
  rise: 30,
  eave: 5,
  rake: 5,
  roofKind: 'shingle',
  roofTone: 'roofRed',
  wall: 'boards',
  wallTone: 'woodWarm',
  plinth: 3,
  annexSide: 1,
  annexW: 20,
  annexH: 20,
  annexOpen: 1,
  deckDepth: 11,
  deckSpan: 1,
  deckH: 3,
  rail: 0,
  gableWin: 1,
  windows: 1,
  doorAt: 0.66,
  chimAt: 0.75,
  flowerBox: 1,
  seed: 3,
};

export const KIT_BUILDINGS: Record<KitBuilding, KitParams> = {
  // The first house: a small cottage with its gable to the yard, the attic
  // window up in the gable, a firewood lean-to on one side and a plank
  // deck along the front (after the initial-farmhouse reference).
  home1: { ...KIT_DEFAULTS.farmhouse, ...HOME1 },
  // The upgrades keep the first house's form, gable to the yard, and
  // grow: wider and taller, a stone plinth, a closed side wing, a railed
  // deck, and at the last a half-timbered gable under a slate roof.
  home2: {
    ...KIT_DEFAULTS.farmhouse,
    ...HOME1,
    width: 70,
    depth: 46,
    wallH: 36,
    rise: 34,
    plinth: 5,
    plinthTone: 'stone',
    annexSide: 2,
    annexW: 24,
    annexH: 24,
    annexOpen: 0,
    windows: 2,
    doorAt: 0.5,
    rail: 1,
    deckDepth: 13,
    chimAt: 0.3,
    seed: 5,
  },
  home3: {
    ...KIT_DEFAULTS.farmhouse,
    ...HOME1,
    width: 80,
    depth: 48,
    wallH: 40,
    rise: 38,
    plinth: 6,
    plinthTone: 'stoneWarm',
    upperFrom: 22,
    upperWall: 'halftimber',
    upperTone: 'plaster',
    annexSide: 1,
    annexW: 26,
    annexH: 26,
    annexOpen: 0,
    windows: 2,
    doorAt: 0.5,
    rail: 1,
    deckDepth: 14,
    chimAt: 0.75,
    roofTone: 'roofSlate',
    seed: 9,
  },
  // A tall barn whose gable faces the yard, with a wide hay door.
  coop: {
    ...KIT_DEFAULTS.farmhouse,
    plan: 'classic',
    width: 74,
    depth: 44,
    wallH: 30,
    plinth: 2,
    wall: 'boards',
    wallTone: 'red',
    corners: 1,
    roofAxis: 1,
    rise: 24,
    eave: 4,
    rake: 4,
    roofKind: 'shingle',
    roofTone: 'roofSlate',
    doorW: 20,
    doorH: 23,
    doorAt: 0.5,
    doorColor: 'cream',
    doorGlass: 0,
    windows: 0,
    shutters: 0,
    flowerBox: 0,
    curtains: 0,
    gableWin: 1,
    sideWin: 1,
    deckDepth: 0,
    deckH: 0,
    rail: 0,
    steps: 0,
    chimAt: -1,
    annexSide: 0,
    seed: 21,
    grime: 0.4,
  },
  lookout: { ...KIT_DEFAULTS.lodge, seed: 11 },
  harbor: { ...KIT_DEFAULTS.workshop, width: 80, seed: 7 },
};

/** Which farmhouse stands, from what the player has built. */
export function homeTier(own: (id: string) => boolean): KitBuilding {
  if (own('glass')) return 'home3';
  if (own('stove')) return 'home2';
  return 'home1';
}
