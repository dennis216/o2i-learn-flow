// Colour tests for the farmhouse sample (development only; the game as it
// ships uses none of them). Each scheme is a set of material palettes
// chosen together, applied where each material takes its colour: the
// ground's palette slots, the trees' leaf tones, the buildings' named
// colours. There is no filter over the finished picture.
//
// What the study of the reference shots found (measured, not guessed):
//   - Grass is strongly saturated and its hue turns with its value: the
//     lit blades lean yellow-green (H about 100), the shade between them
//     blue-green (H 125-145). Shadow is a colour, not a darker grey.
//   - Earth is a warm golden ochre (H about 40), much lighter than the
//     grass, so path and lawn separate by value as well as by hue.
//   - Trees are bluer and darker than the lawn (H 145-155), so they stand
//     off it; the lawn never uses the trees' greens.
//   - Timber is orange-brown (H about 28), roofs a warmer red (H about 13);
//     both stay saturated in shade, which deepens toward red-brown.

import type { BaseKey, RGBn } from '@/viewlab/art/palette';

export type ColorScheme = 'A' | 'B' | 'C' | 'B2';

export type Scheme = {
  name: string;
  /** Summer lawn ramp: deep, dark, shade, base, light, tip. */
  grass: string[];
  /** Summer earth: base, light, dark (the ground slots 68-70). */
  dirt: [string, string, string];
  /** Summer leaves: outline, low, mid, high, glint (slots 4-8). */
  leaves: string[];
  /** Named colours for the buildings. */
  art: Partial<Record<BaseKey, RGBn>>;
  /** Roof courses: 1 as drawn, lower is quieter. */
  seam: number;
  /** Light across faces: 1 as drawn, higher is stronger. */
  slope: number;
  /** Shadow colours: what buildings and trees throw, by what it falls on. */
  shadow: {
    cast: string;
    castAlpha: number;
    tree: string;
    grass: string;
    dirt: string;
    stone: string;
    /** Round 6.2: cast shadows multiply the ground by this colour, so a
     * shadow on grass is a deeper, bluer green and on earth a warm brown:
     * it takes the colour of what it falls on. */
    multiply?: string;
  };
  /** Stone for paths and paving: dark, mid, light, top. */
  stone: string[];
  /** Warm sunlight on edges and tips. */
  sun: string;
  /** Round 6.2: the olive band where grass gives way to earth. */
  edge?: string;
  /** Round 6.2: lawn hue drift, yellow-green (sun) and blue-green (shade). */
  drift?: [string, string];
};

export const SCHEMES: Record<ColorScheme, Scheme> = {
  // A: the current colours, kept in hue, given more light and a clearer
  // spread between shade and sun.
  A: {
    name: 'A · 当前色彩优化',
    grass: ['#1f4a2a', '#33682c', '#467f33', '#5a953c', '#74ad4c', '#9fca6c'],
    dirt: ['#d9a35a', '#ecc488', '#a8703c'],
    leaves: ['#1a4030', '#2c5e34', '#3f7a3a', '#5a9a44', '#86b85a'],
    art: {
      roofClay: 0xa86048,
      woodWarm: 0xb8804e,
      glass: 0x8ab8bc,
      glassDeep: 0x46686c,
    },
    seam: 0.7,
    slope: 1.15,
    shadow: {
      cast: '#1a2e2a',
      castAlpha: 1.1,
      tree: '#173a1c',
      grass: '#1f4a2a',
      dirt: '#8f5c32',
      stone: '#5a5c62',
    },
    stone: ['#6c6a66', '#a29c90', '#c2baa8', '#ddd5c2'],
    sun: '#f6e7b8',
  },
  // B: the reference's relations in original colours: saturated grass
  // that turns blue-green in shade, golden earth, bluer trees, warm wood.
  B: {
    name: 'B · 星露谷视觉原型',
    grass: ['#174f2c', '#24702e', '#3a8a2a', '#52a02e', '#6db83c', '#98d058'],
    dirt: ['#dca048', '#eec270', '#a8702e'],
    leaves: ['#0f3a2a', '#1b5e3c', '#2a7a44', '#48984a', '#7cbc58'],
    art: {
      roofClay: 0xb4583a,
      woodWarm: 0xc27a3c,
      woodHoney: 0xdca25a,
      woodDark: 0x7c4a26,
      woodGrey: 0x9a8a74,
      stone: 0xa69a86,
      stoneWarm: 0xb4a082,
      cobble: 0x9a9184,
      mortar: 0x6e6558,
      plaster: 0xead9b4,
      glass: 0x8cbcb0,
      glassDeep: 0x3f6a66,
      white: 0xece4d0,
      leaf: 0x4f9c3e,
      leafDeep: 0x2e6e3a,
      bark: 0x7c5232,
    },
    seam: 0.45,
    slope: 1.35,
    shadow: {
      cast: '#12301f',
      castAlpha: 1.25,
      tree: '#12341c',
      grass: '#174f2c',
      dirt: '#8a5428',
      stone: '#545a66',
    },
    stone: ['#6e6a66', '#a8a294', '#c6beac', '#e2dac6'],
    sun: '#fff0c0',
  },
  // C: B's relations, less saturated: rich, warm, never loud.
  C: {
    name: 'C · 自然暖色',
    grass: ['#204c2e', '#31693a', '#47883a', '#62a042', '#7fb752', '#a6cc74'],
    dirt: ['#d4a35e', '#e8c48e', '#a2763f'],
    leaves: ['#18402f', '#285f3e', '#3a7a46', '#5b9650', '#8ab468'],
    art: {
      roofClay: 0xad6248,
      woodWarm: 0xb97e4a,
      woodHoney: 0xd2a468,
      woodDark: 0x765034,
      woodGrey: 0x958a7a,
      stone: 0xa39a8a,
      stoneWarm: 0xaea088,
      plaster: 0xe6d8ba,
      glass: 0x9cbcb0,
      glassDeep: 0x4c6c66,
      white: 0xe8e2d2,
      leaf: 0x5a9a48,
      leafDeep: 0x356c40,
      bark: 0x7a5638,
    },
    seam: 0.5,
    slope: 1.3,
    shadow: {
      cast: '#1c3226',
      castAlpha: 1.2,
      tree: '#183a22',
      grass: '#234a30',
      dirt: '#8c6038',
      stone: '#5a5e66',
    },
    stone: ['#6e6c68', '#a49e92', '#c4bcac', '#ddd6c4'],
    sun: '#f8ebc4',
  },
  // B2 (round 6.2): B kept lively and warm, but its greens step evenly
  // from a sunlit yellow-green to a blue-green shade (no jump to dark),
  // the earth is golden, an olive band lies where they meet. The house
  // keeps the game's own materials and roof (as the user picked from the
  // round 6.1 comparison): only its glass is quieted.
  B2: {
    name: 'B2 · 星露谷原型精修',
    grass: ['#1b5a38', '#2b7339', '#418b35', '#5b9f35', '#79b442', '#a5cc5e'],
    dirt: ['#e0ac4c', '#f1cb7c', '#b27e36'],
    leaves: ['#0c3328', '#16523c', '#236d4a', '#3d8c52', '#74b660'],
    art: { glass: 0x8ab8bc, glassDeep: 0x44686c },
    seam: 1,
    slope: 1,
    shadow: {
      cast: '#163a26',
      castAlpha: 2,
      tree: '#123620',
      grass: '#1b5a38',
      dirt: '#8e5a2a',
      stone: '#565a64',
      multiply: '#56688a',
    },
    stone: ['#72685c', '#aa9e8a', '#c4b8a2', '#dcd0b8'],
    sun: '#fff0c0',
    edge: '#8c9434',
    drift: ['#86b23c', '#3f8f4a'],
  },
};

/** The scheme in force: only in summer, and only when one is chosen. */
export function schemeFor(
  pick: string | undefined,
  season: number,
): Scheme | null {
  return season === 1 &&
    (pick === 'A' || pick === 'B' || pick === 'C' || pick === 'B2')
    ? SCHEMES[pick]
    : null;
}

/** Put a scheme's ground and leaf colours into the palette. */
export function applyScheme(pal: string[], s: Scheme) {
  s.grass.forEach((c, i) => (pal[304 + 6 + i] = c));
  s.leaves.forEach((c, i) => (pal[4 + i] = c));
  // The island ground's own slots: tuft, tip, earth (3), patch.
  pal[66] = s.grass[1];
  pal[67] = s.grass[5];
  [pal[68], pal[69], pal[70]] = s.dirt;
  pal[71] = s.grass[4];
}
