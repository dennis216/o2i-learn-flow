// Round 17: where the signs hang. Beside the door on the wall of a town
// house, on a post by the path of a house in the country. What is not in
// the list finds its own place beside the door.
import { places, signed, type Place } from './places.ts';
import { signArt, type Sign } from './signs.ts';
export type Hung = { p: Place; /** the door, for the name */ dx: number; dy: number; x: number; y: number; art: Sign; post: boolean; /** what it is sorted by */ z: number };
/** [across from the door, up from it, on a post?] */
const AT: Record<string, [number, number, boolean?]> = { B12: [12, 54] };
const WALL = /^(B0|B1|A0|MUS|S0)/;
export function hang(door: (id: string) => { x: number; y: number } | null, face: (id: string) => number, near: (x: number, y: number, r: number) => { x: number; y: number } | null): Hung[] {
  const out: Hung[] = [];
  for (const p of places()) {
    const d = door(p.id); if (!d) continue; const base = { p, dx: d.x, dy: d.y };
    if (!signed(p)) { out.push({ ...base, x: 0, y: 0, art: null as never, post: false, z: 0 }); continue; }
    const a = AT[p.id], post = a ? !!a[2] : !WALL.test(p.id), ox = a?.[0] ?? (post ? 24 : 12), oy = a?.[1] ?? (post ? -2 : 46);
    if (post) { const q = near(d.x + ox, d.y - oy, 14) ?? near(d.x - ox, d.y - oy, 14); if (!q) continue; out.push({ ...base, x: q.x, y: q.y, art: signArt(p.sign, true), post, z: q.y }); }
    else out.push({ ...base, x: d.x + ox, y: d.y - oy, art: signArt(p.sign, false, ox < 0), post, z: face(p.id) + 0.6 });
  }
  return out;
}
