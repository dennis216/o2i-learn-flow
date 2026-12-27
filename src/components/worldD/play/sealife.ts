// Round 17: what may be seen from a deck: gulls keeping pace, a shoal turning
// under the surface, flying fish, and once in a while a whale, a long way off
// and in no hurry. Nothing here can be missed for good and nothing is a task.
import type { Voyage } from './voyage.ts';
type G2 = CanvasRenderingContext2D;
const R = (g: G2, c: string, x: number, y: number, w: number, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
type Shoal = { x: number; y: number; vx: number; vy: number; t: number; n: number };
type Leap = { x: number; y: number; vx: number; vy: number; t: number; d: number };
type Whale = { x: number; y: number; dir: 1 | -1; t: number };
export class SeaLife {
  private gulls: { a: number; r: number; h: number; s: number }[] = []; private shoals: Shoal[] = []; private leaps: Leap[] = []; whale: Whale | null = null; private v: Voyage | null = null; private t = 0; private next = 0; private due = 1e9; private here = 0;
  /** is this deep water? */ deep: (x: number, y: number) => boolean = () => true;
  start(v: Voyage) { this.v = v; this.t = 0; this.next = 3.5; this.gulls = Array.from({ length: v.k === 'rowboat' ? 1 : 3 }, (_, i) => ({ a: i * 2.1, r: 50 + i * 24, h: 46 + i * 9, s: 0.5 + i * 0.13 })); this.due = v.length > 1000 && (this.seen++ % 3 === 1) ? 0.35 : 1e9; }
  private seen = 0;
  step(dt: number, v: Voyage | null) {
    this.t += dt; this.here = v ? Math.min(1, this.here + (v.stage === 'sail' ? dt * 0.6 : -dt * 0.5)) : Math.max(0, this.here - dt * 0.8); if (v) this.v = v; const far = v && v.stage === 'sail' && v.gone > 0.08 && v.gone < 0.85;
    if (far && (this.next -= dt) < 0) {
      this.next = 4 + Math.random() * 4; const [cx, cy] = v.ahead, side = Math.random() < 0.5 ? -1 : 1, d = 150 + Math.random() * 90, x = v.x + cx * d - cy * side * 95, y = v.y + cy * d + cx * side * 70;
      if (this.deep(x, y)) { if (Math.random() < 0.55) this.shoals.push({ x, y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 12, t: 0, n: 9 + Math.floor(Math.random() * 7) }); else for (let i = 0; i < 4; i++) this.leaps.push({ x: x + i * 11, y: y + (i % 2) * 7, vx: 46 * (cx >= 0 ? 1 : -1), vy: cy * 14, t: -i * 0.22, d: 0.8 + Math.random() * 0.3 }); }
    }
    if (far && !this.whale && v.gone > this.due) { const [cx, cy] = v.ahead, side = cy > 0.3 ? (cx >= 0 ? -1 : 1) : cx >= 0 ? -1 : 1, x = v.x + cx * 190 - cy * side * 110, y = v.y + cy * 120 + cx * side * 105; this.due = 1e9; if (this.deep(x, y) && this.deep(x + 60, y) && this.deep(x - 60, y)) this.whale = { x, y, dir: cx >= 0 ? 1 : -1, t: 0 }; }
    if (this.whale && (this.whale.t += dt) > 8) this.whale = null; if (this.whale) this.whale.x += this.whale.dir * dt * 13;
    for (const s of this.shoals) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; } this.shoals = this.shoals.filter((s) => s.t < 9);
    for (const l of this.leaps) { l.t += dt; if (l.t > 0) { l.x += l.vx * dt; l.y += l.vy * dt; } } this.leaps = this.leaps.filter((l) => l.t < l.d * 2 + 0.3);
  }
  /** below the surface, under the boats and their wakes */
  under(g: G2, t: number) {
    for (const s of this.shoals) { g.globalAlpha = Math.min(1, s.t, 9 - s.t) * 0.42; for (let i = 0; i < s.n; i++) { const a = i * 2.4 + t * 0.5, x = s.x + Math.cos(a) * (8 + (i % 4) * 7), y = s.y + Math.sin(a * 1.1) * (4 + (i % 3) * 4), d = s.vx >= 0 ? 1 : -1, w = Math.round(Math.sin(t * 7 + i)); R(g, '#0b2a4c', x, y, 6, 2); R(g, '#0b2a4c', x - d * 2 + (d > 0 ? 0 : 5), y - 1 + (w > 0 ? 1 : 0), 2, 3); if (i % 3 === 0) R(g, '#8fd0de', x + 2, y, 2); } }
    g.globalAlpha = 1; const w = this.whale; if (w) { const k = Math.min(1, w.t / 1.4, (8 - w.t) / 1.6); g.globalAlpha = 0.32 * k; g.fillStyle = '#08203c'; g.beginPath(); g.ellipse(Math.round(w.x), Math.round(w.y + 5), 46, 12, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  items(): { x: number; y: number; draw: (g: G2) => void }[] {
    const out: { x: number; y: number; draw: (g: G2) => void }[] = [], w = this.whale, v = this.v;
    for (const l of this.leaps) if (l.t > 0 && l.t < l.d * 2) out.push({ x: l.x, y: l.y, draw: (g) => { const u = (l.t % l.d) / l.d, h = Math.sin(u * 3.14) * 13, d = l.vx > 0 ? 1 : -1; if (u < 0.12 || u > 0.88) { R(g, '#ffffff', l.x - 4, l.y, 3); R(g, '#ffffff', l.x + 3, l.y - 1, 3); R(g, '#bfe6f2', l.x - 1, l.y - 3, 2, 2); } g.fillStyle = 'rgba(10,34,60,.3)'; g.fillRect(Math.round(l.x - 3), Math.round(l.y + 1), 7, 1); R(g, '#3d6f96', l.x - 4, l.y - h - 2, 8, 2); R(g, '#d4ecf4', l.x - 3, l.y - h, 6); R(g, '#9cc6da', l.x - (d > 0 ? 2 : 0), l.y - h - 4 + (Math.floor(l.t * 14) % 2) * 2, 3, 2); R(g, '#3d6f96', l.x - d * 6, l.y - h - 3, 2, 3); } });
    if (w) out.push({ x: w.x, y: w.y, draw: (g) => {
      const t = w.t, d = w.dir, tail = t > 5.6, k = tail ? Math.max(0, 1 - (t - 5.6) * 1.4) : Math.min(1, t / 1.3), up = Math.round(11 * k * (k * (2 - k)));
      if (up > 1) { for (let i = -34; i <= 34; i++) { const h = Math.round(up * Math.sqrt(Math.max(0, 1 - (i / 34) ** 2)) * (1 + (i * d > 0 ? 0.12 : -0.1))); if (h < 1) continue; R(g, '#16263c', w.x + i, w.y - h, 1, h); if (h > 1) R(g, '#38516e', w.x + i, w.y - h + 1, 1, Math.max(1, Math.round(h * 0.45))); if (h > 5 && i % 9 === 0) R(g, '#6d8aa4', w.x + i, w.y - h + 2, 2, 1); } R(g, '#16263c', w.x - d * 14 - 2, w.y - up - 2, 5, 3); }
      if (t > 1.3 && t < 3.6) { const s = Math.min(1, (t - 1.3) * 3) * (t > 2.7 ? Math.max(0, 1 - (t - 2.7) / 0.9) : 1); g.globalAlpha = 0.9 * s; for (let i = 0; i < 24; i++) { const u = ((i * 0.37 + t * 1.5) % 1), sx = Math.sin(i * 5.1) * (2 + u * 9); R(g, i % 3 ? '#ffffff' : '#cfeaf4', w.x + d * 20 + sx, w.y - up - u * 26 - 1, 2, 3); } g.globalAlpha = 1; }
      if (tail) { const q = Math.min(1, (t - 5.6) / 0.7) * (t > 7.2 ? Math.max(0, 1 - (t - 7.2) / 0.8) : 1), h = Math.round(24 * q), x = w.x - d * 34; for (let j = 0; j < h; j++) { const ww = j < h - 8 ? 4 - Math.floor(j / 9) : 0; if (ww > 0) { R(g, '#16263c', x - ww - 1, w.y - j, ww * 2 + 2); R(g, '#38516e', x - ww, w.y - j, ww); } } if (h > 10) for (let i = -13; i <= 13; i++) { const y = w.y - h + 4 - Math.abs(i) * 0.45 + (Math.abs(i) < 3 ? 3 : 0); R(g, '#16263c', x + i, y, 1, 5 - Math.floor(Math.abs(i) / 5)); R(g, '#4a6784', x + i, y + 1, 1, 2); } R(g, '#eefaff', x - 9, w.y + 1, 18); R(g, '#eefaff', x - 5, w.y + 3, 12); }
      for (let i = 0; i < 9; i++) if (Math.sin(t * 3 + i * 2) > -0.2) R(g, '#dff4fa', w.x - 36 + i * 9, w.y + (i % 2), 5);
    } });
    if (v && this.here > 0) for (const q of this.gulls) { const a = this.t * q.s + q.a, x = v.x + Math.cos(a) * q.r, y = v.y + Math.sin(a) * q.r * 0.5; out.push({ x, y: y + 400, draw: (g) => { const flap = Math.sin(this.t * 5 + q.a) * (Math.sin(this.t * 0.8 + q.a) > 0 ? 1 : 0.15), Y = y - q.h, d = -Math.sin(a) > 0 ? 1 : -1; g.globalAlpha = this.here; for (const s of [-1, 1]) for (let i = 1; i < 8; i++) { const wy = Y - Math.round(flap * i * 0.6) - (i < 4 ? 1 : 0) + (i > 5 ? 1 : 0); R(g, i > 5 ? '#4a5262' : '#f8fafa', x + s * i, wy, 1, 1); R(g, '#a4b0bc', x + s * i, wy + 1, 1, 1); } R(g, '#ffffff', x - 2, Y - 1, 5, 2); R(g, '#c8d2da', x - 2, Y + 1, 4); R(g, '#f0a83a', x + d * 3, Y, 1); g.globalAlpha = this.here * 0.18; R(g, '#0a223c', x - 4, y + 8, 8, 2); g.globalAlpha = 1; } }); }
    return out;
  }
}
