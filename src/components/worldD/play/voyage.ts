// Round 17: a crossing from first to last. The plank goes down, people walk
// over it one after another, the plank comes in; the boat eases off its berth
// (or backs away), gathers way outside, holds a course worked out beforehand
// (docks.ts), slows, comes alongside, and only then does anybody step ashore.
import { BOAT, CRAFT } from './boats.ts';
import { BERTHS, type Berth, type Pose, type Side, type Way } from './docks.ts';
import { aboard, onDeck, turnOf, viewOf } from './hulls.ts';
import sea from '../assets/sea.json';
type G2 = CanvasRenderingContext2D;
type Courses = Record<string, { to: number; p: number[] }>;
const courses = sea as Courses;
export const allCourses = () => courses;
export const poses = (p: number[]): Pose[] => { const o: Pose[] = []; for (let i = 0; i < p.length; i += 3) o.push([p[i], p[i + 1], p[i + 2] / 1000]); return o; };
export type Lie = { side: Side; bow: number };
export const wayOf = (i: number, l: Lie): Way => BERTHS[i][l.side].ways.find((w) => w.bow === l.bow) ?? BERTHS[i][l.side].ways[0];
export type Body = { x: number; y: number; level: number; face: 'side' | 'down' | 'up'; dir: 1 | -1; moving: boolean; dist: number; idle?: number };
export type Stage = 'down' | 'on' | 'up' | 'off' | 'sail' | 'in' | 'land' | 'ashore' | 'done';
type Foam = { x: number; y: number; nx: number; ny: number; v: number; t: number };
const CRUISE = 132;
const lens = (P: Pose[]) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; };
const along = (P: Pose[], L: number[], d: number): Pose => { let i = 1; while (i < P.length - 1 && L[i] < d) i++; const a = P[i - 1], b = P[Math.min(i, P.length - 1)], u = Math.max(0, Math.min(1, (d - L[i - 1]) / Math.max(0.01, L[Math.min(i, P.length - 1)] - L[i - 1]))); let dh = (b[2] - a[2]) % (Math.PI * 2); if (dh > Math.PI) dh -= Math.PI * 2; if (dh < -Math.PI) dh += Math.PI * 2; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + dh * u]; };
const faceOf = (w: Body, dx: number, dy: number) => { if (Math.abs(dx) >= Math.abs(dy)) { w.face = 'side'; w.dir = dx > 0 ? 1 : -1; } else w.face = dy > 0 ? 'down' : 'up'; };

export class Voyage {
  stage: Stage; line: number; from: Side; to: Side; x: number; y: number; h: number; speed = 0; t = 0; total = 0; plank = 0; wake: Foam[] = []; roll = 0; hands = true; private foam = 0; private d = 0; private run = CRUISE;
  readonly A: Berth; readonly B: Berth; readonly way: Way; readonly end: Way; private P: Pose[]; private L: number[]; private O: Pose[]; private OL: number[]; private cue: (id: string) => void; private boarding: [number, number][]; private petAt: number; private petFrom: [number, number] | null = null; k; length: number;
  constructor(line: number, lie: Lie, cue: (id: string) => void, course?: { P: Pose[]; to: number; time: number }) {
    this.line = line; this.from = lie.side; this.to = lie.side === 'a' ? 'b' : 'a'; this.k = CRAFT[line]; this.cue = cue;
    this.A = BERTHS[line][this.from]; this.B = BERTHS[line][this.to]; this.way = wayOf(line, lie);
    const c = courses[line + this.from + this.way.bow]; this.P = course?.P ?? (c ? poses(c.p) : [this.way.out[this.way.out.length - 1], this.B.ways[0].in]);
    this.end = this.B.ways.find((w) => w.bow === (course?.to ?? c?.to)) ?? this.B.ways[0]; this.L = lens(this.P); this.length = this.L[this.L.length - 1]; this.O = this.way.out; this.OL = lens(this.O);
    this.run = course ? Math.max(60, (this.length / course.time) * 1.12) : Math.max(this.k === 'rowboat' ? 78 : 100, Math.min(this.k === 'rowboat' ? 92 : 205, this.length / 20));
    [this.x, this.y, this.h] = course ? this.P[0] : this.way.pose; this.stage = course ? 'sail' : 'down'; if (course) this.speed = 0.6; this.boarding = []; this.petAt = 0;
  }
  /** Where the course goes, for the edge of the picture and for loading ahead. */
  get ahead(): [number, number] { return [Math.cos(this.h), Math.sin(this.h)]; }
  get under() { return this.stage === 'off' || this.stage === 'sail' || this.stage === 'in'; }
  /** how much of the crossing is behind us, 0 to 1 */ get gone() { return this.stage === 'sail' ? this.d / this.length : this.under ? (this.stage === 'in' ? 1 : 0) : this.stage === 'land' || this.stage === 'ashore' ? 1 : 0; }
  get sailing() { return this.stage === 'sail' && this.d > 40 && this.d < this.length - 260; }
  skip() { this.d = Math.max(this.d, this.length - 190); [this.x, this.y, this.h] = along(this.P, this.L, this.d); this.wake = []; }
  deck(q: readonly [number, number]) { return onDeck(this.k, this.x, this.y, this.h, q); }
  private next(s: Stage) { this.stage = s; this.t = 0; }
  private walk(w: Body, path: [number, number][], d: number, dt: number) { let left = d; for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], l = Math.hypot(bx - ax, by - ay); if (left <= l || i === path.length - 1) { const u = Math.min(1, left / Math.max(0.01, l)); w.x = ax + (bx - ax) * u; w.y = ay + (by - ay) * u; w.moving = left < l; if (l > 1) faceOf(w, bx - ax, by - ay); if (w.moving) { w.dist += dt * 62; w.idle = 0; } return left >= l; } left -= l; } return true; }
  private lay(E: Berth, me: Body, seat: [number, number]) { const p = E.plank; return [[me.x, me.y], [E.step[0], E.step[1]], [p[2], p[3]], seat] as [number, number][]; }
  step(dt: number, me: Body, pet: Body | null) {
    this.t += dt; this.total += dt; const st = aboard(this.k), PACE = 62;
    this.wake = this.wake.filter((f) => (f.t += dt) < 5.2);
    if (this.stage === 'down' || this.stage === 'land') {
      this.plank = Math.min(1, this.t / 0.55); if (this.stage === 'land') this.ride(me, pet, 0);
      if (this.t > 0.7) { const back = this.stage === 'land', E = back ? this.B : this.A, way = this.lay(E, me, this.deck(st.stand)); if (back) { const seat = [me.x, me.y] as [number, number]; this.boarding = [seat, [E.plank[2], E.plank[3]], [E.step[0], E.step[1]]]; const p = E.pier; this.boarding.push(p.dir === 's' ? (p.slim ? [p.x, E.step[1]] : [p.x, p.y + p.len - 26]) : [p.x + (p.dir === 'w' ? -1 : 1) * (p.len - 26), p.y]); } else this.boarding = way; this.petFrom = pet ? [pet.x, pet.y] : null; this.next(back ? 'ashore' : 'on'); }
    } else if (this.stage === 'on') {
      const a = this.walk(me, this.boarding, this.t * PACE, dt); let b = true;
      if (pet && this.petFrom) { const E = this.A; b = this.t > 0.55 && this.walk(pet, [this.petFrom, [E.step[0], E.step[1]], [E.plank[2], E.plank[3]], this.deck(st.pet)], (this.t - 0.55) * PACE * 1.25, dt); }
      if (a && b) { me.moving = false; if (pet) pet.moving = false; this.next('up'); }
    } else if (this.stage === 'up') { this.ride(me, pet, dt); this.plank = Math.max(0, 1 - this.t / 0.5); if (this.t > 0.9) { this.cue('horn'); this.d = 0; this.roll = 1; this.next('off'); } }
    else if (this.stage === 'off') {
      const L = this.OL[this.OL.length - 1]; this.speed = Math.min(this.way.astern ? 0.42 : 0.2, this.speed + dt * 0.16); this.d += (this.way.astern && this.d > 16 ? this.run * this.speed : 13 + this.t * 5) * dt * (this.d > L - 40 && this.way.astern ? Math.max(0.35, (L - this.d) / 40) : 1);
      [this.x, this.y, this.h] = along(this.O, this.OL, this.d); this.ride(me, pet, dt); if (this.d >= L) { this.d = 0; this.speed = 0.14; this.next('sail'); }
    } else if (this.stage === 'sail') {
      // slow in the harbour, full ahead outside it, slowing long before the other side
      const left = this.length - this.d, bend = (() => { const q = along(this.P, this.L, Math.min(this.length, this.d + 60)); let a = Math.abs(q[2] - this.h) % (Math.PI * 2); if (a > Math.PI) a = Math.PI * 2 - a; return a; })();
      const want = Math.min(1, 0.26 + Math.max(0, this.d - 30) / 420, 0.24 + left / 480) * (1 - Math.min(0.32, bend * 0.55)); this.speed += Math.max(-dt * 0.5, Math.min(dt * 0.3, want - this.speed)); this.d += this.speed * this.run * dt; [this.x, this.y, this.h] = along(this.P, this.L, this.d); this.ride(me, pet, dt);
      if (this.d >= this.length) { this.d = 0; [this.x, this.y, this.h] = this.end.in; this.next('in'); }
    } else if (this.stage === 'in') {
      const a = this.end.in, b = this.end.pose, L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.speed = Math.max(0.05, 0.24 * (1 - this.d / L)); this.d += Math.max(4.5, Math.min(this.run * 0.24, 7 + (L - this.d) * 0.55)) * dt; const u = Math.min(1, this.d / L); this.x = a[0] + (b[0] - a[0]) * u; this.y = a[1] + (b[1] - a[1]) * u; this.h = b[2]; this.ride(me, pet, dt);
      if (u >= 1) { this.speed = 0; this.roll = 0.8; this.cue('bell'); this.next('land'); }
    } else if (this.stage === 'ashore') {
      const a = this.walk(me, this.boarding, this.t * PACE, dt); let b = true;
      if (pet) { const e = this.boarding[3], q: [number, number] = [e[0] + (this.B.pier.dir === 's' ? 12 : 0), e[1] - 8], f = this.deck(st.pet); b = this.t > 0.6 && this.walk(pet, [f, this.boarding[1], this.boarding[2], q], (this.t - 0.6) * PACE * 1.25, dt); if (this.t <= 0.6) { pet.x = f[0]; pet.y = f[1]; } }
      if (a && b) { me.moving = false; if (pet) pet.moving = false; this.plank = Math.max(0, this.plank - dt * 2.2); if (this.plank <= 0) this.next('done'); }
    }
    this.roll = Math.max(0, this.roll - dt * 0.35);
    const side = this.stage === 'off' && (!this.way.astern || this.d < 34) || this.stage === 'in' && !this.B.pier.slim; // slipping sideways leaves no wake
    if (this.under && !side && this.speed > 0.05 && (this.foam += dt) > 0.05) { this.foam = 0; const B = BOAT[this.k], s = this.stage === 'off' && this.way.astern ? 0.9 : -0.94; this.wake.push({ x: this.x + Math.cos(this.h) * B.L * s, y: this.y + Math.sin(this.h) * B.L * s + B.H * 0.8, nx: -Math.sin(this.h), ny: Math.cos(this.h), v: this.speed, t: 0 }); }
  }
  /** Those aboard keep their places on deck and look where they are going. */
  private ride(me: Body, pet: Body | null, dt: number) { const st = aboard(this.k), a = this.deck(st.stand); me.x = a[0]; me.y = a[1]; me.moving = false; const c = Math.cos(this.h), s = Math.sin(this.h); faceOf(me, c * 1.3, s); if (me.idle !== undefined) me.idle = 0; if (pet) { const b = this.deck(st.pet); pet.x = b[0]; pet.y = b[1]; pet.moving = false; faceOf(pet, c * 1.3, s); } void dt; }
}

const px = (g: G2, c: string, x: number, y: number, w: number, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** What the boat leaves on the water: two long arms opening from the bow and the churn behind the screw. */
export function drawWake(g: G2, v: Voyage, t: number) {
  const B = BOAT[v.k], W = v.wake; if (!W.length) return; const back = v.stage === 'off' && v.way.astern;
  const chip = (n: number) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); };
  for (let i = 1; i < W.length; i++) {
    const f = W[i], e = W[i - 1], l = Math.hypot(f.x - e.x, f.y - e.y); if (l > 40) continue; const n = Math.max(1, Math.round(l / 2)), key = Math.round(f.x * 3 + f.y * 7), str = Math.min(1, f.v * 1.7 + 0.25);
    for (let q = 0; q < n; q++) {
      const u = q / n, t2 = f.t + (e.t - f.t) * u, a = 1 - t2 / 5.2, x = f.x + (e.x - f.x) * u, y = f.y + (e.y - f.y) * u, nx = f.nx + (e.nx - f.nx) * u, ny = f.ny + (e.ny - f.ny) * u, w = B.D * 0.8 + t2 * 10 * (0.5 + f.v), c = chip(key + q);
      if (a <= 0) continue; g.globalAlpha = Math.min(1, a * 1.15) * str * 0.9;
      // the arms: whole near the boat, then broken into pieces
      if (c < a * 1.1) for (const s of [-1, 1]) { const o = w + Math.sin((x + y) * 0.09) * 1.2; px(g, c < 0.5 ? '#ffffff' : '#d4eef7', x + nx * s * o - 1, y + ny * s * o, 3, a > 0.7 ? 2 : 1); if (c < 0.42 * a) px(g, '#8fcfe4', x + nx * s * (o - 4) - 1, y + ny * s * (o - 4), 2); }
      // the churn: thick, then lace
      if (t2 < 3.2) { const k = 1 - t2 / 3.2, half = B.D * 0.62 + t2 * 1.5; g.globalAlpha = Math.min(1, k * 1.3) * str; for (let z = 0; z < 4; z++) { const h = chip(key + q * 13 + z * 57); if (h > k * 1.05) continue; const o = (h / Math.max(0.05, k) * 2 - 1) * half; px(g, z === 0 ? '#7cc6df' : z === 1 ? '#c4e8f3' : '#ffffff', x + nx * o - 1, y + ny * o, 2 + (z & 1), 1 + (z === 2 && k > 0.6 ? 1 : 0)); } }
    }
  }
  g.globalAlpha = 1;
  if (v.speed > 0.12 && !back) { // water thrown off the bow
    const c = Math.cos(v.h), s = Math.sin(v.h), bx = v.x + c * B.L * 0.9, by = v.y + s * B.L * 0.9 + B.H, n = Math.round(4 + v.speed * 14);
    for (let i = 0; i < n; i++) { const u = (i / n + t * 1.6) % 1, side = i % 2 ? 1 : -1, o = B.D * (0.25 + u * 0.95), hop = Math.sin(u * 3.1) * 6 * v.speed; g.globalAlpha = (1 - u) * 0.95; px(g, i % 3 ? '#ffffff' : '#c8ecf6', bx - c * u * B.L * 0.62 - s * side * o, by - s * u * B.L * 0.62 + c * side * o - hop, 2, 2 - (i % 2)); }
    g.globalAlpha = 1;
  }
}
/** A ferry on the water: what it gives back, its hull, whoever is aboard, the near side over them. */
export function drawFerry(g: G2, k: typeof CRAFT[number], x: number, y: number, h: number, t: number, o: { speed?: number; roll?: number; people?: (bob: number) => void; plank?: () => void }) {
  const B = BOAT[k], tn = turnOf(h), v = viewOf(k, tn), X = Math.round(x), Y = Math.round(y), sp = o.speed ?? 0, bob = Math.round(Math.sin(t * (1.6 + sp * 1.5) + x * 0.004) * (0.8 + sp * 0.7 + (o.roll ?? 0) * 1.4)), wl = B.H;
  g.globalAlpha = 0.27; const hy = (v.glass.height - 46) / 2; for (let j = Math.max(0, hy - 8); j < v.glass.height; j += 2) { const d = j - hy; g.drawImage(v.glass, 0, j, v.glass.width, 2, X - v.ox + Math.round(Math.sin(t * 2.1 + j * 0.45) * Math.min(3, 0.6 + Math.max(0, d) / 16)), Y + wl + d, v.glass.width, 2); }
  g.globalAlpha = 1; g.drawImage(v.back, X - v.ox, Y - v.oy + bob); o.plank?.(); o.people?.(bob); g.drawImage(v.front, X - v.ox, Y - v.oy + bob);
  // the wet edge along the side we see
  const a = (tn / 32) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let i = -10; i <= 10; i++) { const u = (i / 10) * B.L * 0.96, w = B.D * (u > B.L * 0.2 ? Math.sqrt(Math.max(0, 1 - ((u - B.L * 0.2) / (B.L * 0.8)) ** 2)) : 1); for (const e of [-1, 1]) { const oy = u * s + e * w * c; if (e * c < 0.2 && !(Math.abs(c) < 0.2)) continue; const q = Math.sin(t * 2.3 + i * 1.7 + e); if (q < -0.3) continue; px(g, q > 0.45 ? '#eefaff' : '#a6dcea', X + u * c - e * w * s - 1, Y + oy + wl + 1, q > 0.45 ? 4 : 3); } }
}
/** The gangplank, run out from the pier: out 0 .. 1. */
export function drawPlank(g: G2, E: Berth, out: number) {
  if (out <= 0) return; const [ax, ay, bx, by] = E.plank, down = Math.abs(by - ay) > Math.abs(bx - ax), l = down ? by - ay : bx - ax, n = Math.round(Math.abs(l) * out), s = Math.sign(l), W = ['#3b2517', '#7f5635', '#a97c4e', '#cfa26c'];
  for (let i = 0; i < n; i++) { const c = i % 5 === 0 ? W[1] : W[2 + (i % 5 === 2 ? 1 : 0)]; if (down) { px(g, W[0], ax - 6, ay + i * s, 13); px(g, c, ax - 5, ay + i * s, 11); } else { px(g, W[0], ax + i * s, ay - 6, 1, 13); px(g, c, ax + i * s, ay - 5, 1, 11); } }
  if (down) for (const x of [ax - 7, ax + 7]) { px(g, W[0], x, ay - 9, 1, 10); if (out >= 1) { px(g, W[0], x, by - 9, 1, 10); px(g, '#d8c088', x, ay - 9, 1, by - ay); } } else { px(g, W[0], ax, ay + 6, l * out, 1); }
}
