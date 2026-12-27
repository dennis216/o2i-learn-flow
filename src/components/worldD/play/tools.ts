// Tools in the player's hands (round 9): each swing is a few drawn frames,
// for the three views (side, front, back). The body leans with the stroke
// (islandWalker's own tool pose), the arm and the tool are drawn here.
import { BLUE, CREAM, GREEN, Px, STEEL, STRAW, WOOD, toCanvas, ramp, type Ramp } from './pixel.ts';
export type ToolKind = 'hoe' | 'pick' | 'axe' | 'scythe' | 'can' | 'seed' | 'hand' | 'rod' | 'eat';
/** seconds of the whole move, and when it strikes */
export const TIMING: Record<ToolKind, [number, number]> = { hoe: [0.42, 0.22], pick: [0.45, 0.25], axe: [0.45, 0.25], scythe: [0.38, 0.16], can: [0.45, 0.13], seed: [0.34, 0.15], hand: [0.36, 0.16], rod: [0.6, 0.35], eat: [0.9, 0.5] };
type Face = 'side' | 'down' | 'up';
const S = 72, OX = 30, OY = 50, FR = 16;
const SLEEVE = ramp(0x5a1c1c, 0x8a2a24, 0xb83c30, 0xd8584a, 0xf08a74), SKIN = 0xf2c8a0, SKIN2 = 0xc88a60;
const ease = (t: number) => t * t * (3 - 2 * t);
/** Where the stroke is: 0 at rest, -1 raised, 1 struck. */
function stroke(k: number) {
  if (k < 0.34) return -ease(k / 0.34);
  if (k < 0.55) return -1 + 2 * ease((k - 0.34) / 0.21);
  if (k < 0.78) return 1;
  return 1 - ease((k - 0.78) / 0.22);
}
/** The body's lean and dip for the old actor. */
export function bodyPose(kind: ToolKind, k: number) {
  const s = stroke(k);
  if (kind === 'hoe' || kind === 'pick' || kind === 'axe') return { lean: s > 0 ? Math.round(s * 2) : Math.round(s), drop: s > 0 ? Math.round(s * 3) : Math.round(s) };
  if (kind === 'hand' || kind === 'seed') { const a = Math.sin(Math.PI * k); return { lean: Math.round(a * 2), drop: Math.round(a * (kind === 'hand' ? 4 : 1)) }; }
  if (kind === 'can') return { lean: k > 0.15 && k < 0.9 ? 1 : 0, drop: k > 0.15 && k < 0.9 ? 1 : 0 };
  return { lean: 0, drop: 0 };
}
function head(p: Px, kind: ToolKind, x: number, y: number, a: number, r: Ramp = STEEL) {
  const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): [number, number] => [x + c * u - s * v, y + s * u + c * v];
  if (kind === 'hoe') p.poly([at(-2, -1), at(2, -1), at(2.4, 7), at(-1.4, 8)], r, 2);
  else if (kind === 'pick') p.poly([at(-1.6, -8), at(1, -4), at(2.4, 0), at(1, 4), at(-1.6, 8), at(-1.2, 0)], r, 2);
  else if (kind === 'axe') p.poly([at(-2.4, -1), at(2, -1), at(4, 6), at(-4.4, 7)], r, 3);
}
const cache = new Map<string, HTMLCanvasElement>();
export function toolFrame(kind: ToolKind, face: Face, k: number, id = ''): HTMLCanvasElement {
  const f = Math.min(FR - 1, Math.floor(k * FR)), key = kind + face + f + id;
  const hit = cache.get(key);
  if (hit) return hit;
  k = (f + 0.5) / FR;
  const p = new Px(S, S, OX, OY), s = stroke(k), { lean, drop } = bodyPose(kind, k);
  const arm = (x0: number, y0: number, x1: number, y1: number) => { p.bar(x0, y0, x1, y1, 2, SLEEVE); p.rect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3, SKIN).set(x1 + 1, y1 + 1, SKIN2); };
  if (kind === 'hoe' || kind === 'pick' || kind === 'axe') {
    if (face === 'side') {
      const a = s < 0 ? -0.75 + s * 1.35 : -0.75 + s * 1.4;
      const hx = 5 + lean + Math.cos(a) * 2, hy = -11 + drop + Math.sin(a) * 3, tx = hx + Math.cos(a) * 13, ty = hy + Math.sin(a) * 13;
      if (s > -0.9 && k > 0.34 && k < 0.6) for (let q = 0; q < 12; q++) { const b = -2 + (a + 2) * (q / 12); p.set(hx + Math.cos(b) * 15, hy + Math.sin(b) * 15, CREAM[q > 7 ? 4 : 3]); }
      p.bar(hx - Math.cos(a) * 3, hy - Math.sin(a) * 3, tx, ty, 1.6, WOOD);
      head(p, kind, tx, ty, a);
      arm(lean, -12 + drop, hx, hy);
    } else {
      const up = face === 'up', base = up ? -13 : -10, tipR = up ? -31 : -29, tipS = up ? -19 : 6, rest = up ? -24 : -20;
      const ty = s < 0 ? rest + (rest - tipR) * s : rest + (tipS - rest) * s, hy = base + drop + (s > 0 && !up ? 2 : 0);
      p.bar(4, hy, 3, ty, 1.7, WOOD);
      const a = !up && s > 0.3 ? Math.PI / 2 : -Math.PI / 2;
      if (kind === 'hoe') p.poly(s > 0.3 && !up ? [[-1, ty - 1], [7, ty - 1], [6, ty + 5], [0, ty + 5]] : [[-1, ty - 4], [7, ty - 4], [7, ty + 1], [-1, ty + 1]], STEEL, 2);
      else if (kind === 'pick') p.poly([[-4, ty + 2], [0, ty - 2], [6, ty - 2], [10, ty + 2], [6, ty + 1], [0, ty + 1]], STEEL, 3);
      else head(p, kind, 3, ty, a);
      if (!up) { arm(-4, -12 + drop, 3, hy); arm(5, -12 + drop, 5, hy - 1); } else arm(6, -13, 4, hy);
    }
  } else if (kind === 'scythe') {
    // a flat sweep from right to left over the ground
    const t = Math.min(1, Math.max(0, (k - 0.12) / 0.55)), a = face === 'side' ? -1.2 + ease(t) * 2.1 : face === 'down' ? -0.1 + ease(t) * 3.2 : Math.PI + 0.1 + ease(t) * 3;
    const c = Math.cos(a), q = Math.sin(a) * 0.62, hx = (face === 'side' ? 4 : 1) + c * 3, hy = -9 + q * 3, tx = hx + c * 14, ty = hy + q * 14;
    for (let i = 0; i < 26 && t > 0.05 && t < 1; i++) { const b = a - (i / 26) * 1.5; for (const rr of [16, 14.5]) if (i < 14 || rr > 15) p.set(hx + Math.cos(b) * rr, hy + Math.sin(b) * 0.62 * rr, i < 10 ? CREAM[4] : CREAM[3]); }
    p.bar(hx - c * 3, hy - q * 3, tx, ty, 1.4, WOOD);
    const n = [q * 1.2, -c * 0.8], bl: [number, number][] = [[tx, ty], [tx + n[0] * 5 + c * 2, ty + n[1] * 5 + q * 2], [tx + n[0] * 10 - c * 2, ty + n[1] * 10 - q * 2], [tx + n[0] * 5 - c * 1.5, ty + n[1] * 5 - q * 1.5]];
    p.poly(bl, STEEL, 3);
    if (face !== 'up') arm(0, -12, hx, hy);
  } else if (kind === 'can') {
    const t = k < 0.2 ? ease(k / 0.2) : k > 0.88 ? 1 - ease((k - 0.88) / 0.12) : 1, up = face === 'up';
    if (face === 'side') {
      const y = -14 + t * 1, x = 7;
      p.poly([[x, y], [x + 7, y + t * 2], [x + 6, y + 8 + t * 2], [x - 1, y + 7]], BLUE, 2);
      p.bar(x + 6, y + 6 + t, x + 12, y + 1 + t * 4, 1.2, BLUE); p.rect(x + 11, y + t * 4, 3, 2, BLUE[4]);
      p.line(x + 1, y - 2, x + 5, y - 2 + t, STEEL[3]).set(x, y - 1, STEEL[2]).set(x + 6, y + t, STEEL[2]);
      if (t > 0.8) for (let i = 0; i < 16; i++) { const u = ((i * 5 + f * 3) % 16) / 16; p.set(x + 13 + u * 4 + (i % 3), y + 6 + u * 12 - (i % 2), i % 3 ? 0x8ad0f0 : 0xe4f6ff); }
      arm(lean, -12 + drop, x + 1, y - 1);
    } else {
      // seen from the front it is held out to the right: round body, brass band,
      // open top, the handle over it, and the spout with its rose reaching down
      if (up) { const y = -15, x = 4; // most of it is behind the body; the spout shows over the far side
        p.bar(x + 2, y, x + 5, y - 5 - t * 2, 1.2, BLUE); p.rect(x + 3, y - 7 - t * 2, 5, 2, STRAW[3]).rect(x + 3, y - 7 - t * 2, 5, 1, STRAW[4]);
        if (t > 0.8) for (let i = 0; i < 12; i++) { const u = ((i * 5 + f * 3) % 12) / 12; p.set(x + 2 + (i % 6), y - 8 - Math.sin(u * 3) * 5, i % 3 ? 0x8ad0f0 : 0xe4f6ff); }
      } else {
        // tipped forward and to the left: the round body low at the side, the spout across the knees
        const d = Math.round(t * 2), x = 4, y = -9 + d, rx = -4, ry = y + 7;
        p.bar(x, y + 4, rx + 1, ry - 1, 1.2, BLUE);
        p.poly([[x - 1, y], [x + 7, y - 1], [x + 7, y + 5], [x + 5, y + 7], [x, y + 7], [x - 2, y + 4]], BLUE, 2);
        p.line(x, y, x + 6, y - 1, BLUE[0]).line(x, y - 1, x + 6, y - 2, BLUE[4]);
        p.line(x - 1, y + 4, x + 7, y + 3, STRAW[3]).set(x + 7, y + 3, STRAW[1]);
        p.line(x + 1, y - 3, x + 5, y - 4, STEEL[4]).set(x, y - 2, STEEL[2]).set(x + 6, y - 3, STEEL[2]);
        p.line(rx - 2, ry - 2, rx + 1, ry + 1, STRAW[4]).line(rx - 3, ry - 1, rx, ry + 2, STRAW[2]);
        if (t > 0.8) for (let i = 0; i < 15; i++) { const u = ((i * 5 + f * 3) % 15) / 15; p.set(rx - 3 + (i % 5) + (u - 0.5) * 4, ry + 2 + u * 8, i % 3 ? 0x8ad0f0 : 0xe4f6ff); }
        arm(6, -12, x + 4, y - 3); arm(-4, -12, x - 2, y + 1);
      }
    }
  } else if (kind === 'seed') {
    const t = Math.sin(Math.PI * k), side = face === 'side';
    if (face !== 'up') { p.box(side ? 1 : -7, -10, 6, 6, STRAW); p.set(side ? 3 : -5, -8, GREEN[3]); arm(side ? 0 : 4, -12, (side ? 5 : 5) + t * 6, -10 + t * 3); } else arm(5, -13, 7, -14 - t * 3);
  } else if (kind === 'hand') {
    const t = Math.sin(Math.PI * Math.min(1, k * 1.2)), side = face === 'side';
    if (face !== 'up') { arm(lean + (side ? 1 : -3), -11 + drop, (side ? 5 : -1) + t * (side ? 6 : 1), -7 + t * 5); if (!side) arm(4, -11 + drop, 4 + t, -7 + t * 5); }
  } else if (kind === 'rod') {
    const a = face === 'side' ? -2.3 + ease(Math.min(1, k * 1.6)) * 1.7 : -Math.PI / 2 + (k - 0.5) * 0.4;
    const hx = 5, hy = -11; p.bar(hx, hy, hx + Math.cos(a) * 22, hy + Math.sin(a) * 22, 1, WOOD); if (face !== 'up') arm(0, -12, hx, hy);
  } else if (kind === 'eat') { const t = Math.sin(Math.PI * Math.min(1, k * 1.4)); if (face !== 'up') arm(0, -11, face === 'side' ? 6 : 2, -10 - t * 6); }
  const c = toCanvas(p.img());
  cache.set(key, c);
  return c;
}
export const TOOL_ORIGIN = [OX, OY] as const;
