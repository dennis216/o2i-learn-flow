// The farm's two timber bridges over the river (round I8): a plank deck on
// beams and piles, with a rail on each side. The deck is ground, drawn under
// everything; the rails are cut into short upright slices sorted by their own
// foot line, so people and animals pass between them.
type Bridge = { x0: number; x1: number; y: (x: number) => number; w: number; box: [number, number, number, number] };
export const BRIDGES: Bridge[] = [
  // the east road
  { x0: 3279, x1: 3334, y: (x) => 2620 - (x - 3279) * 0.2, w: 27, box: [3280, 2592, 3332, 2636] },
  // the trail up to the river rest
  { x0: 3250, x1: 3295, y: (x) => 2464 - (x - 3250) * 0.86, w: 25, box: [3250, 2426, 3296, 2470] },
];
export const underBridge = (x: number, y: number) => BRIDGES.some(({ box: b }) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]);

const P = ['#4a2e1c', '#6e4628', '#8f6036', '#ab7a48', '#c8975e', '#e2b880'];
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const crown = (b: Bridge, x: number) => Math.sin(((x - b.x0) / (b.x1 - b.x0)) * Math.PI) * 2;

let decks: { c: HTMLCanvasElement; x: number; y: number }[] | null = null;
function build() {
  return BRIDGES.map((b) => {
    const top = Math.floor(Math.min(b.y(b.x0), b.y(b.x1)) - b.w / 2 - 6), h = Math.ceil(Math.abs(b.y(b.x1) - b.y(b.x0)) + b.w + 24);
    const c = document.createElement('canvas'); c.width = b.x1 - b.x0; c.height = h;
    const g = c.getContext('2d')!;
    const px = (x: number, y: number, n: number, col: string) => { g.fillStyle = col; g.fillRect(x, Math.round(y) - top, 1, n); };
    for (let i = 0; i < c.width; i++) {
      const x = b.x0 + i, y0 = Math.round(b.y(x) - b.w / 2 - crown(b, x)), y1 = y0 + b.w;
      const over = i > 7 && i < c.width - 8;
      if (over) {
        // shade on the water, the side beam, piles
        g.fillStyle = 'rgba(16,44,60,.42)'; g.fillRect(i, y1 + 3 - top, 1, 8);
        if (i % 17 > 11 && i % 17 < 15) { px(i, y1 + 3, 6, i % 17 === 12 ? P[3] : P[1]); px(i, y1 + 8, 1, '#8cc8c2'); }
      }
      px(i, y1, 1, P[1]); px(i, y1 + 1, 2, over ? P[1] : P[0]); if (over) px(i, y1 + 3, 1, P[0]);
      // planks lie across the way, each its own tone, nailed at both ends
      const pl = Math.floor(i / 5), u = i % 5, tone = hash(pl, b.x0);
      const base = tone < 0.25 ? 2 : tone > 0.8 ? 4 : 3;
      for (let y = y0; y < y1; y++) {
        let k = base;
        if (u === 4) k = 1; else if (u === 0) k = Math.min(5, base + 1);
        else if (hash(pl * 7 + u, Math.floor(y / 6)) < 0.13) k = base - 1;
        if ((y === y0 + 3 || y === y1 - 3) && u === 2) k = 0;
        if (y < y0 + 2 && u !== 4) k = Math.max(1, k - 1);         // under the far rail
        px(i, y, 1, P[k]);
      }
      if (i < 2 || i >= c.width - 2) for (let y = y0 + 1; y < y1; y++) if (hash(i, y) < 0.45) px(i, y, 1, '#c4a266');
    }
    return { c, x: b.x0, y: top };
  });
}
/** The decks (call before anything that stands on the ground). */
export function drawDecks(g: CanvasRenderingContext2D) {
  decks ??= build();
  for (const d of decks) g.drawImage(d.c, d.x, d.y);
}
/** The rails as sorted slices. */
export function railItems(ox: number, oy: number, vw: number, vh: number) {
  const out: { y: number; draw: (g: CanvasRenderingContext2D) => void }[] = [];
  for (const b of BRIDGES) {
    if (b.x1 < ox || b.x0 > ox + vw || b.box[3] < oy - 20 || b.box[1] > oy + vh + 20) continue;
    const n = Math.round((b.x1 - b.x0 - 3) / 18), step = (b.x1 - b.x0 - 3) / n;
    for (const side of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const X = Math.round(b.x0 + i * step);
        const foot = (x: number) => Math.round(b.y(x) - crown(b, x) + (side * b.w) / 2 + (side > 0 ? 0 : 2));
        const end = i === 0 || i === n;
        out.push({
          y: foot(X) + (side > 0 ? 1 : -1),
          draw: (g) => {
            if (i < n)
              for (let x = X + 3; x < Math.round(b.x0 + (i + 1) * step); x++) {
                const y = foot(x);
                g.fillStyle = P[4]; g.fillRect(x, y - 10, 1, 1); g.fillStyle = P[3]; g.fillRect(x, y - 9, 1, 1); g.fillStyle = P[0]; g.fillRect(x, y - 8, 1, 1);
                g.fillStyle = P[3]; g.fillRect(x, y - 5, 1, 1); g.fillStyle = P[0]; g.fillRect(x, y - 4, 1, 1);
              }
            const y = foot(X), h = end ? 14 : 12;
            g.fillStyle = P[0]; g.fillRect(X - 1, y - h - 1, 5, h + 2);
            g.fillStyle = P[2]; g.fillRect(X, y - h, 3, h); g.fillStyle = P[4]; g.fillRect(X, y - h, 1, h); g.fillStyle = P[5]; g.fillRect(X, y - h, 3, 1);
            if (end) { g.fillStyle = P[0]; g.fillRect(X, y - h + 3, 3, 1); }
          },
        });
      }
  }
  return out;
}
