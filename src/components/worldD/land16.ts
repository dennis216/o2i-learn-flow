// Round 16, a small surprise: on the south lawn of Coconut Isle, past the
// palms, a cottage like those in town, an old man, his dog, and one little
// boat. Nothing on the map or in the tasks points to it.
import type { Building, Ferry } from './world';
type P2 = [number, number];
export const BUILD16: Building[] = [{ id: 'I06', name: '椰林岛小屋', x: 5330, y: 4484, w: 64, d: 40, kind: 'r14', roof: null, face: 'S', refs: '', graybox: false }];
/** From the shack through the palms to the cottage, and down to the boat. */
export const WAYS16: P2[][] = [[[5257, 4428], [5262, 4462], [5284, 4494], [5296, 4522], [5330, 4528]], [[5330, 4510], [5330, 4528], [5318, 4552], [5304, 4578]]];
/** The seventh line: a rowing boat between the rainforest shore and his lawn. */
export const FERRY16: Ferry[] = [{ a: [5600, 3780], b: [5304, 4584], name: '雨林海岸—椰林岛南岸' }];
const seg = (x: number, y: number, pts: P2[]) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
/** What grew on this ground and has to make room (the palms behind the roof stay). */
export const stays16 = (x: number, y: number) => !(x > 5000 && y > 4250) || !((Math.abs(x - 5330) < 60 && y > 4448 && y < 4620) || (x > 5286 && x < 5440 && y > 4498) || WAYS16.some((w) => seg(x, y, w) < 15));
export const YARD16: [string, number, number, number?][] = [
  ['bench', 5372, 4556], ['picket', 5384, 4512], ['picket', 5400, 4512], ['picket', 5416, 4512], ['flowerrow', 5400, 4525, 1], ['flowerrow', 5398, 4538, 3], ['barrel', 5286, 4508], ['ropecoil', 5334, 4576],
];
