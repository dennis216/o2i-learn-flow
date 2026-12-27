// Round 17: shop fronts whose own canvas hid the door. Here the awning keeps
// to the window and the door stands clear, with a step to it. (The first
// designs stay as they are for the older game that shares them.)
import type { House } from '@/viewlab/art/house';
import { TOWN, type TownId } from '@/viewlab/art/townDesigns';
import { step } from './isleKit.ts';

export function townHouse(id: TownId): House {
  const h = TOWN[id]();
  if (id === 'grocery') {
    h.decor = h.decor.filter((d) => d.kind !== 'hang').map((d) => (d.kind === 'awning' ? { ...d, vol: 'main', x: -18, z: 23, w: 25, h: 5, out: 6 } : d.kind === 'lamp' ? { ...d, vol: 'bay', x: -2, z: 17 } : d));
    h.porches = [step(4, 16, { r: [4, 2, 16, 7] })];
  }
  if (id === 'cafe') {
    h.decor = h.decor.flatMap((d) => (d.kind === 'awning' ? [{ ...d, x: -19, w: 24, z: 24, h: 5 }, { ...d, x: 19, w: 24, z: 24, h: 5 }] : d.kind === 'hang' ? [] : d.kind === 'lamp' ? [{ ...d, x: -9 }] : [d]));
    h.opens = h.opens.map((o) => (o.kind === 'door' ? { ...o, color: 'red' } : o));
    h.porches = [step(-7, 7)];
  }
  return h;
}
