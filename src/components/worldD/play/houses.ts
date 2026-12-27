// Painting one house ahead of time: its picture and its shadows for the
// places the sun stands during a day. Used by the kiln's workers and by
// scripts/island/bake-houses.mjs.
import { paintHouse, type House } from '@/viewlab/art/house';
import { greenhouse, HOUSE_SCHEMES } from '@/viewlab/art/houseDesigns';
import { FARM_DESIGNS } from '@/viewlab/art/farmDesigns';
import type { TownId } from '@/viewlab/art/townDesigns';
import { townHouse } from './fronts.ts';
import { ISLE } from './isles.ts';

export const SUN: [number, number] = [0.6, -0.35], LEANS = [0.5, 0.7, 0.8, 0.9, 1];
const build = (n: string): House =>
  n === 'A2' ? HOUSE_SCHEMES.A(2) : n === 'greenhouse' ? greenhouse() : n.startsWith('farm-') ? FARM_DESIGNS[n.slice(5)]() : n.startsWith('town-') ? townHouse(n.slice(5) as TownId) : ISLE[n.slice(5)]();
export function paintOne(name: string, winter: boolean) {
  const { shadow, debug, ...art } = paintHouse(build(name), winter, 0);
  void debug;
  return { art, shadow };
}
