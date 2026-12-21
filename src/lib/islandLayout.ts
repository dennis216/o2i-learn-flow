import type { Spot } from './island';

// Spread-out layout for the starting region. Ids stay the same so saves keep
// working; only where each place stands on the island changes.
// [old x, old y, new x, new y]
export const moved: Record<string, [number, number, number, number]> = {
  grove: [93, 131, 175, -290],
  timber0: [93, 131, 175, -290],
  timber1: [520, 44, 620, -90],
  timber2: [134, -74, 230, -110],
  wild: [162, 143, 300, -330],
  dog: [197, 191, 360, -140],
  camp: [239, 178, 265, 165],
  post: [213, 98, 515, 40],
  well: [308, 106, 250, 60],
  dry: [306, 186, 370, 135],
  plot: [366, 162, 560, 132],
  farm: [456, 190, 470, 160],
  rocks: [420, 89, 560, -330],
  carpentry: [447, -102, 430, -250],
};

// How the scenery tied to a place has to slide to follow it.
export function shiftOf(id: string): [number, number] {
  const m = moved[id];
  return m ? [m[2] - m[0], m[3] - m[1]] : [0, 0];
}

export function relocate(spots: Record<string, Spot>) {
  for (const [id, [, , x, y]] of Object.entries(moved))
    if (spots[id]?.map === 0) spots[id] = { ...spots[id], x, y };
}

// The first region before the cable and sundial open the rest of the island.
export const startRegion = { east: 700, north: -410 };

// Two river crossings; a road that spans the river goes over the nearer one.
export const bridges = [123, -190];
export const riverX = (y: number) => 36 + Math.sin((y + 259) / 57) * 27;
export function viaBridge(
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  const sa = Math.sign(a.x - riverX(a.y)),
    sb = Math.sign(b.x - riverX(b.y));
  if (sa === sb || a.y > 259 || b.y > 259) return [a, b];
  const mid = (a.y + b.y) / 2;
  const y = bridges.reduce((u, v) =>
    Math.abs(v - mid) < Math.abs(u - mid) ? v : u,
  );
  const x = riverX(y);
  return [a, { x: x + sa * 30, y }, { x: x - sa * 30, y }, b];
}
