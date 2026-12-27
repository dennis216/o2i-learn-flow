// Dusk and night (round I8). The ambient light and every lamp are added up on
// a light map the size of the view, and the scene is multiplied by it once:
// under a lamp things show their own colours again, instead of a grey haze
// laid over a black picture. Windows and lamp glass then glow on top.
export type Lamp = [x: number, y: number, r: number, kind: 'lamp' | 'boat' | 'door' | 'window' | 'me' | 'sky' | 'glow'];
export type Pane = { id?: string; x: number; y: number; w: number; h: number };

const map = typeof document === 'undefined' ? null : document.createElement('canvas');
const pools = new Map<string, HTMLCanvasElement>();
function pool(r: number, c: [number, number, number]) {
  const k = r + ',' + c;
  let s = pools.get(k);
  if (!s) {
    s = document.createElement('canvas'); s.width = r * 2; s.height = Math.round(r * 1.5);
    const g = s.getContext('2d')!, im = g.createImageData(s.width, s.height);
    for (let y = 0; y < s.height; y++)
      for (let x = 0; x < s.width; x++) {
        const d = Math.hypot((x - r + 0.5) / r, (y - s.height / 2 + 0.5) / (s.height / 2));
        if (d >= 1) continue;
        // steps, softly broken, so the pool belongs to a pixel picture
        const v = (1 - d) ** 1.5, q = Math.min(1, Math.floor(v * 9 + (((x + y) & 1) ? 0.3 : 0.7)) / 9);
        const i = (y * s.width + x) * 4;
        im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = q * 255;
      }
    g.putImageData(im, 0, 0);
    pools.set(k, s);
  }
  return s;
}
const COL: Record<Lamp[3], [number, number, number]> = { lamp: [220, 132, 58], boat: [220, 132, 58], door: [204, 118, 50], window: [196, 120, 56], me: [120, 128, 150], sky: [96, 130, 150], glow: [70, 140, 126] };

export function shade(ctx: CanvasRenderingContext2D, tod: 'dusk' | 'night', ox: number, oy: number, W: number, H: number, lamps: Lamp[], panes: Pane[]) {
  if (!map) return;
  if (map.width !== W || map.height !== H) { map.width = W; map.height = H; }
  const g = map.getContext('2d')!;
  g.globalCompositeOperation = 'source-over';
  if (tod === 'dusk') {
    // the sun is low in the west: gold on that side, violet away from it
    const l = g.createLinearGradient(0, 0, W, H * 0.35);
    l.addColorStop(0, '#ffdcae'); l.addColorStop(0.55, '#f6c4a4'); l.addColorStop(1, '#d9acb2');
    g.fillStyle = l;
  } else g.fillStyle = '#5566a6';
  g.globalAlpha = 1;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  const seen = lamps.filter(([x, y, r]) => x > ox - r && x < ox + W + r && y > oy - r && y < oy + H + r);
  for (const [x, y, r, k] of seen) {
    if (tod === 'dusk' && k === 'me') continue;
    g.globalAlpha = tod === 'dusk' ? 0.35 : 0.95;
    const s = pool(r, COL[k]);
    g.drawImage(s, Math.round(x - ox - r), Math.round(y - oy - s.height / 2));
  }
  g.globalAlpha = 1;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(map, ox, oy);
  ctx.globalCompositeOperation = 'source-over';
  for (const p of panes) {
    if (p.x > ox + W || p.x + p.w < ox || p.y > oy + H || p.y + p.h < oy) continue;
    ctx.globalAlpha = tod === 'dusk' ? 0.42 : 0.8;
    ctx.fillStyle = '#ffcf78'; ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#fff0c0'; ctx.fillRect(p.x, p.y, p.w, 1);
    ctx.globalAlpha = tod === 'dusk' ? 0.4 : 0.75;
    ctx.fillStyle = '#8a5430';
    if (p.w > 5) ctx.fillRect(p.x + Math.floor(p.w / 2), p.y, 1, p.h);
    if (p.h > 5) ctx.fillRect(p.x, p.y + Math.floor(p.h / 2), p.w, 1);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, k] of seen) {
    if (k !== 'lamp') continue;
    const s = pool(9, [255, 200, 120]);
    ctx.globalAlpha = tod === 'dusk' ? 0.4 : 0.8;
    ctx.drawImage(s, Math.round(x - 9), Math.round(y - r * 0.55 - s.height / 2));
  }
  ctx.restore();
}
