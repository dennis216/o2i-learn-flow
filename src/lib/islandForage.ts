import type { IslandSave } from './island';

// Small finds that turn up on the ground each morning, as on any island walk:
// shells on the shore, sticks under the trees, flowers in the meadows.
type Habitat = 'shore' | 'woods' | 'meadow' | 'reeds' | 'stone';
export const forageSpots: [number, number, Habitat][] = [
  [140, 0, 'shore'],
  [255, 0, 'shore'],
  [300, 0, 'shore'],
  [450, 0, 'shore'],
  [600, 0, 'shore'],
  [662, 0, 'shore'],
  [120, -330, 'woods'],
  [232, -420, 'woods'],
  [392, -326, 'woods'],
  [522, -392, 'woods'],
  [612, -298, 'woods'],
  [262, -168, 'woods'],
  [150, -62, 'woods'],
  [642, -160, 'woods'],
  [232, 2, 'meadow'],
  [420, 44, 'meadow'],
  [610, 84, 'meadow'],
  [128, 12, 'meadow'],
  [326, 110, 'meadow'],
  [664, -32, 'meadow'],
  [160, 196, 'reeds'],
  [150, 168, 'reeds'],
  [44, 60, 'reeds'],
  [78, -228, 'reeds'],
  [604, -420, 'stone'],
  [516, -296, 'stone'],
  [430, -172, 'stone'],
  [-200, 2, 'meadow'],
  [-300, -150, 'woods'],
  [-452, 100, 'meadow'],
  [-600, 0, 'woods'],
  [-150, -300, 'stone'],
  [200, -500, 'woods'],
  [402, -520, 'meadow'],
  [600, -480, 'stone'],
  [800, 0, 'meadow'],
  [950, 150, 'woods'],
  [1100, -100, 'stone'],
];
const done = (s: IslandSave, id: string) => s.done.includes(id);
export function reachable(s: IslandSave, x: number, y: number) {
  if ((x < 16 || y < -410) && !done(s, 'cable')) return false;
  if (x > 700 && !done(s, 'study2')) return false;
  return true;
}
export function forageItem(h: Habitat, season: number) {
  if (h === 'shore') return 'shell';
  if (h === 'stone') return 'rock';
  if (h === 'reeds') return season === 3 ? 'stick' : 'reed';
  if (h === 'meadow')
    return season === 3 ? 'stick' : season === 2 ? 'herb' : 'flower';
  return 'stick';
}
function shuffle(list: number[], seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
// Today's finds that have not been picked up yet.
export function forageToday(s: IslandSave, season: number) {
  const count = 5 + (done(s, 'cable') ? 2 : 0) + (done(s, 'study2') ? 2 : 0);
  const got = s.forage?.day === s.day ? s.forage.got : [];
  const open = forageSpots
    .map((_, i) => i)
    .filter((i) => reachable(s, forageSpots[i][0], forageSpots[i][1]));
  return shuffle(open, s.day * 977 + (s.seed ?? 0))
    .slice(0, count)
    .filter((i) => !got.includes(i))
    .map((i) => {
      const [x, y, h] = forageSpots[i];
      return { i, x, y, shore: h === 'shore', item: forageItem(h, season) };
    });
}
