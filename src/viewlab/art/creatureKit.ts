// Round I creature kit: animals and pets built as small 3D bodies, not as
// flat icons. A creature is a list of rounded solids (ellipsoids and round
// cones: torso, chest, rump, neck, skull, muzzle, two-joint legs, ears,
// mane, tail) blended into one skin with a smooth union, so the neck grows
// out of the chest and a thigh out of the rump instead of balls touching.
//
// The body is seen the way the island's buildings are (the oblique view of
// islandProjection: ground and heights both 1:1), lit from the upper left,
// and shaded into each material's own five-tone ramp with a narrow dithered
// step between tones. Outlines take a deep shade of the colour they border
// (selective outline: softer on top, darker below); where one part passes
// in front of another (a near leg over the belly, the head over the chest)
// the part behind gets a darker contour, which is what keeps the structure
// readable at 2x. Eyes, nostrils and similar marks are points on the
// surface, drawn only when that side of the head faces the viewer. Coat
// patterns are functions of the body's own 3D point, so a cow's patches
// stay put as it turns. Every frame of every direction comes from one
// model, so proportions never drift between views.
//
// Pure functions, no DOM: the sprites are baked offline into atlases.

export type V3 = [number, number, number];
export type Prim = {
  /** 'e' ellipsoid (a = centre, r = radii), 'c' round cone a->b, radii r0 -> r1 */
  k: 'e' | 'c';
  a: V3;
  b?: V3;
  r: V3 | number;
  r1?: number;
  m: number; // material id
  s?: number; // smooth blend radius with what is already there
  bump?: number; // wool / fluff displacement amplitude
  rot?: number; // ellipsoid pitch (radians, nose down positive) about the y axis
  yaw?: number; // ellipsoid yaw about z
};
export type Decal = { p: V3; c: number; n?: V3; w?: number };
export type Mat = { ramp: number[]; pat?: (p: V3) => number; shine?: number; flat?: number };
export type Model = {
  prims: Prim[];
  decals?: Decal[];
  /** ground shadow ellipse in model space: cx, cy, rx, ry */
  shadow?: [number, number, number, number];
  /** lie on the side: roll about the body's long axis (radians) */
  roll?: number;
  /** keep only what is above this height (a duck sitting in water) */
  clipZ?: number;
};
export type Frame = { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray };

// ------------------------------------------------------------------ maths
const len3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sc = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
function smin(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
function sdEll(px: number, py: number, pz: number, r: V3) {
  const k0 = len3(px / r[0], py / r[1], pz / r[2]);
  const k1 = len3(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
}
/** Round cone (Inigo Quilez). */
function sdCone(px: number, py: number, pz: number, a: V3, b: V3, r1: number, r2: number) {
  const bax = b[0] - a[0],
    bay = b[1] - a[1],
    baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  if (l2 < 1e-6) return len3(px - a[0], py - a[1], pz - a[2]) - Math.max(r1, r2);
  const rr = r1 - r2,
    a2 = l2 - rr * rr,
    il2 = 1 / l2;
  const pax = px - a[0],
    pay = py - a[1],
    paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz,
    z = y - l2;
  const qx = pax * l2 - bax * y,
    qy = pay * l2 - bay * y,
    qz = paz * l2 - baz * y;
  const x2 = qx * qx + qy * qy + qz * qz,
    y2 = y * y * l2,
    z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
function hash3(x: number, y: number, z: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
/** Smooth 3D value noise, 0..1. */
export function noise3(x: number, y: number, z: number) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  const fx = x - X,
    fy = y - Y,
    fz = z - Z;
  const u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy),
    w = fz * fz * (3 - 2 * fz);
  const c = (i: number, j: number, k: number) => hash3(X + i, Y + j, Z + k);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u),
    x10 = lerp(c(0, 1, 0), c(1, 1, 0), u),
    x01 = lerp(c(0, 0, 1), c(1, 0, 1), u),
    x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}

// ------------------------------------------------------------- the solid
type Ready = Prim & { lo: V3; hi: V3; c0: number; s0: number; ca: number; sa: number; cy: number; sy: number };
function prep(p: Prim): Ready {
  let lo: V3, hi: V3;
  const pad = (p.bump ?? 0) + (p.s ?? 0) * 0.5 + 0.5;
  if (p.k === 'e') {
    const r = p.r as V3,
      m = Math.max(r[0], r[1], r[2]) + pad;
    lo = [p.a[0] - m, p.a[1] - m, p.a[2] - m];
    hi = [p.a[0] + m, p.a[1] + m, p.a[2] + m];
  } else {
    const b = p.b!,
      m = Math.max(p.r as number, p.r1 ?? (p.r as number)) + pad;
    lo = [Math.min(p.a[0], b[0]) - m, Math.min(p.a[1], b[1]) - m, Math.min(p.a[2], b[2]) - m];
    hi = [Math.max(p.a[0], b[0]) + m, Math.max(p.a[1], b[1]) + m, Math.max(p.a[2], b[2]) + m];
  }
  const ro = p.rot ?? 0,
    yw = p.yaw ?? 0;
  return { ...p, lo, hi, c0: 0, s0: 0, ca: Math.cos(ro), sa: Math.sin(ro), cy: Math.cos(yw), sy: Math.sin(yw) };
}
function primD(p: Ready, x: number, y: number, z: number) {
  let d: number;
  if (p.k === 'e') {
    let lx = x - p.a[0],
      ly = y - p.a[1],
      lz = z - p.a[2];
    if (p.sy !== 0) {
      const tx = lx * p.cy + ly * p.sy;
      ly = -lx * p.sy + ly * p.cy;
      lx = tx;
    }
    if (p.sa !== 0) {
      // pitch: nose (+x) tipped down by rot
      const tx = lx * p.ca - lz * p.sa;
      lz = lx * p.sa + lz * p.ca;
      lx = tx;
    }
    d = sdEll(lx, ly, lz, p.r as V3);
  } else d = sdCone(x, y, z, p.a, p.b!, p.r as number, p.r1 ?? (p.r as number));
  if (p.bump) d -= p.bump * (noise3(x * 0.62 + 11, y * 0.62 + 3, z * 0.62) * 1.4 - 0.45);
  return d;
}

class Body {
  ps: Ready[];
  lo: V3;
  hi: V3;
  // model -> world: yaw by the facing, then the roll
  cyaw: number;
  syaw: number;
  croll: number;
  sroll: number;
  clip: number;
  constructor(m: Model, yaw: number) {
    this.ps = m.prims.map(prep);
    this.lo = [Infinity, Infinity, Infinity];
    this.hi = [-Infinity, -Infinity, -Infinity];
    for (const p of this.ps)
      for (let i = 0; i < 3; i++) {
        this.lo[i] = Math.min(this.lo[i], p.lo[i]);
        this.hi[i] = Math.max(this.hi[i], p.hi[i]);
      }
    this.cyaw = Math.cos(yaw);
    this.syaw = Math.sin(yaw);
    const r = m.roll ?? 0;
    this.croll = Math.cos(r);
    this.sroll = Math.sin(r);
    this.clip = m.clipZ ?? -Infinity;
  }
  /** world point -> model point */
  toModel(x: number, y: number, z: number): V3 {
    // undo yaw
    let mx = x * this.cyaw + y * this.syaw,
      my = -x * this.syaw + y * this.cyaw,
      mz = z;
    if (this.sroll !== 0) {
      // undo roll about the x axis, pivot at the ground
      const ty = my * this.croll + mz * this.sroll;
      mz = -my * this.sroll + mz * this.croll;
      my = ty;
    }
    return [mx, my, mz];
  }
  sdf(x: number, y: number, z: number): [number, number] {
    const [mx, my, mz] = this.toModel(x, y, z);
    let d = 1e9,
      best = 1e9,
      m = -1;
    for (const p of this.ps) {
      // far from this part: it can neither win nor blend
      const ox = Math.max(p.lo[0] - mx, 0, mx - p.hi[0]),
        oy = Math.max(p.lo[1] - my, 0, my - p.hi[1]),
        oz = Math.max(p.lo[2] - mz, 0, mz - p.hi[2]);
      const out = Math.sqrt(ox * ox + oy * oy + oz * oz);
      if (out > d + 2 && out > best + 2) continue;
      const di = primD(p, mx, my, mz);
      d = d > 1e8 ? di : smin(d, di, p.s ?? 0);
      if (di < best) {
        best = di;
        m = p.m;
      }
    }
    if (z < this.clip) d = Math.max(d, this.clip - z);
    return [d, m];
  }
}

// --------------------------------------------------------------- render
export type Facing = 'down' | 'up' | 'left' | 'right';
// A small three-quarter turn keeps the far limbs visible and the face
// distinct from the chest. Rotate the shadow and surface marks with it.
const YAW: Record<Facing, number> = { right: 0.16, left: Math.PI - 0.16, down: Math.PI / 2 - 0.18, up: -Math.PI / 2 - 0.18 };
// the light: from the upper left, a little from behind, mostly overhead
const LX = -0.52,
  LY = -0.18,
  LZ = 0.83;
const LN = len3(LX, LY, LZ);
const L: V3 = [LX / LN, LY / LN, LZ / LN];
const BAYER = [0, 2, 3, 1];

export type RenderOpts = { w: number; h: number; ox: number; oy: number; ky?: number; shadowA?: number };

/** Render one model facing one way into a w x h frame, the model's origin
 * (the ground under its middle) at (ox, oy). */
export function renderModel(model: Model, mats: Record<number, Mat>, face: Facing, o: RenderOpts): Frame {
  const { w, h, ox, oy } = o;
  const ky = o.ky ?? 1,
    kz = 1;
  const body = new Body(model, YAW[face]);
  const col = new Int32Array(w * h).fill(-1);
  const tone = new Int8Array(w * h).fill(-1);
  const matOf = new Int16Array(w * h).fill(-1);
  const dep = new Float32Array(w * h).fill(-1e9);
  // world bounds of the turned body
  const R = Math.max(Math.abs(body.lo[0]), Math.abs(body.hi[0]), Math.abs(body.lo[1]), Math.abs(body.hi[1])) + 2;
  const zTop = body.hi[2] + 2,
    zBot = Math.max(body.lo[2] - 1, model.clipZ ?? -2, -2);
  const step = Math.sqrt(1 + (kz / ky) * (kz / ky));
  const depth = (y: number, z: number) => y * (kz / ky) + z;
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const sx = px - ox + 0.5,
        sy = py - oy + 0.5;
      if (Math.abs(sx) > R) continue;
      // the z range in which this pixel's ray is inside the bounds
      let z1 = Math.min(zTop, (R * ky - sy) / kz),
        z0 = Math.max(zBot, (-R * ky - sy) / kz);
      if (z1 < z0) continue;
      let z = z1,
        hitM = -1;
      for (let it = 0; it < 90 && z >= z0; it++) {
        const y = (sy + kz * z) / ky;
        const [d, m] = body.sdf(sx, y, z);
        if (d < 0.08) {
          hitM = m;
          break;
        }
        z -= Math.max(0.12, (d * 0.8) / step);
      }
      if (hitM < 0) continue;
      const y = (sy + kz * z) / ky;
      // normal by central differences
      const e = 0.35;
      let nx = body.sdf(sx + e, y, z)[0] - body.sdf(sx - e, y, z)[0],
        ny = body.sdf(sx, y + e, z)[0] - body.sdf(sx, y - e, z)[0],
        nz = body.sdf(sx, y, z + e)[0] - body.sdf(sx, y, z - e)[0];
      const nl = len3(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      if (z <= (model.clipZ ?? -Infinity) + 0.1) {
        nx = 0;
        ny = 0;
        nz = 1;
      }
      const mp = body.toModel(sx, y, z);
      let mi = hitM;
      const pat = mats[mi]?.pat;
      if (pat) {
        const alt = pat(mp);
        if (alt >= 0) mi = alt;
      }
      const mat = mats[mi] ?? mats[hitM];
      const lam = nx * L[0] + ny * L[1] + nz * L[2];
      // half-lambert, a bit of sky from above, and a cool floor bounce
      let v = 0.5 + 0.5 * lam;
      v = v * 0.78 + Math.max(0, nz) * 0.07 + 0.145;
      if (mat.shine && lam > 0.86) v += mat.shine;
      if (mat.flat) v = lerp(v, 0.6, mat.flat);
      // low on the body and under the belly: a touch of contact darkness
      if (z < 1.2 && nz < 0.3) v -= 0.08;
      const th = [0.33, 0.5, 0.66, 0.82];
      const dth = (BAYER[(py & 1) * 2 + (px & 1)] / 4 - 0.375) * 0.07;
      let t = 0;
      for (const q of th) if (v + dth > q) t++;
      const i = py * w + px;
      tone[i] = t;
      matOf[i] = mi;
      col[i] = mat.ramp[Math.min(t, mat.ramp.length - 1)];
      dep[i] = depth(y, z);
    }
  // inner contours: a part behind another, where the depth jumps
  const out = new Int32Array(col);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const i = py * w + px;
      if (col[i] < 0) continue;
      let behind = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const X = px + dx,
          Y = py + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (col[j] >= 0 && dep[j] - dep[i] > 3.7) behind = true;
      }
      if (behind) {
        const mat = mats[matOf[i]];
        out[i] = darker(mat.ramp[Math.max(0, tone[i] - 1)], 0.94);
      }
    }
  // the outline: a deep shade of what it borders; softer along the top
  const fin = new Int32Array(out);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const i = py * w + px;
      if (col[i] >= 0) continue;
      let below = -1,
        any = -1;
      for (const [dx, dy] of [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ]) {
        const X = px + dx,
          Y = py + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (col[j] < 0) continue;
        if (dy === 1) below = j;
        if (any < 0) any = j;
      }
      if (any < 0) continue;
      const j = below >= 0 ? below : any;
      const ramp = mats[matOf[j]].ramp;
      // above the body (lit top): the ramp's own darkest; elsewhere deeper
      fin[i] = below >= 0 && tone[j] >= 3 ? darker(ramp[1], 0.92) : darker(ramp[0], 0.95);
    }
  // marks on the surface: eyes, nostrils, hoof lines
  for (const dcl of model.decals ?? []) {
    const [mx, my, mz] = dcl.p;
    if (mz < (model.clipZ ?? -Infinity)) continue;
    // model -> world (roll then yaw)
    let ry = my,
      rz = mz;
    if (model.roll) {
      const c = Math.cos(model.roll),
        s = Math.sin(model.roll);
      ry = my * c - mz * s;
      rz = my * s + mz * c;
    }
    const c = body.cyaw,
      s = body.syaw;
    const wx = mx * c - ry * s,
      wy = mx * s + ry * c,
      wz = rz;
    if (dcl.n) {
      // facing test: the mark's outward direction must face the viewer
      const nx = dcl.n[0] * c - dcl.n[1] * s,
        ny = dcl.n[0] * s + dcl.n[1] * c,
        nz = dcl.n[2];
      if (ny * (kz / ky) + nz < 0.05) continue;
      void nx;
    }
    const X = Math.floor(wx + ox),
      Y = Math.floor(wy * ky - wz * kz + oy);
    for (let k = 0; k < (dcl.w ?? 1); k++) {
      const XX = X + k;
      if (XX < 0 || Y < 0 || XX >= w || Y >= h) continue;
      const i = Y * w + XX;
      if (col[i] < 0) continue;
      if (dep[i] - depth(wy, wz) > 1.6) continue; // hidden behind something
      fin[i] = dcl.c;
    }
  }
  // ground shadow under the body: a soft dark ellipse, dithered at its rim
  const rgba = new Uint8ClampedArray(w * h * 4);
  const sh = model.shadow;
  if (sh) {
    const c = body.cyaw,
      s = body.syaw;
    const cx = sh[0] * c - sh[1] * s,
      cy = sh[0] * s + sh[1] * c;
    // axes turned with the body
    for (let py = 0; py < h; py++)
      for (let px = 0; px < w; px++) {
        const wx = px - ox + 0.5 - cx,
          wy = (py - oy + 0.5) / ky - cy;
        const ux = wx * c + wy * s,
          uy = -wx * s + wy * c;
        const e = (ux * ux) / (sh[2] * sh[2]) + (uy * uy) / (sh[3] * sh[3]);
        if (e > 1) continue;
        const i = (py * w + px) * 4;
        const a = e < 0.55 ? 1 : BAYER[(py & 1) * 2 + (px & 1)] < 2 ? 1 : 0;
        if (!a) continue;
        rgba[i] = 0x24;
        rgba[i + 1] = 0x2a;
        rgba[i + 2] = 0x14;
        rgba[i + 3] = Math.round(255 * (o.shadowA ?? 0.3));
      }
  }
  for (let i = 0; i < w * h; i++) {
    const c = fin[i];
    if (c < 0) continue;
    rgba[i * 4] = (c >> 16) & 255;
    rgba[i * 4 + 1] = (c >> 8) & 255;
    rgba[i * 4 + 2] = c & 255;
    rgba[i * 4 + 3] = 255;
  }
  return { w, h, ox, oy, rgba };
}

/** Darken toward a warm deep brown-violet rather than black. */
export function darker(c: number, k: number) {
  const r = (c >> 16) & 255,
    g = (c >> 8) & 255,
    b = c & 255;
  const R = Math.round(r * k * 0.82 + 0x26 * (1 - k) * 0.9),
    G = Math.round(g * k * 0.78 + 0x1a * (1 - k) * 0.9),
    B = Math.round(b * k * 0.84 + 0x22 * (1 - k) * 0.9);
  return (Math.min(255, R) << 16) | (Math.min(255, G) << 8) | Math.min(255, B);
}

// --------------------------------------------------------------- helpers
/** A two-joint leg from hip to foot (2-bone IK in the leg's own plane);
 * bend > 0 puts the knee forward (+x), < 0 back (a hock). */
export function leg(
  out: Prim[],
  hip: V3,
  foot: V3,
  l1: number,
  l2: number,
  r: [number, number, number],
  bend: number,
  m: number,
  hoof?: { m: number; h: number; r: number },
  s = 0.8,
) {
  const top: V3 = hip;
  const end: V3 = hoof ? [foot[0], foot[1], foot[2] + hoof.h] : foot;
  let dx = end[0] - top[0],
    dy = end[1] - top[1],
    dz = end[2] - top[2];
  let d = len3(dx, dy, dz);
  const maxD = (l1 + l2) * 0.999;
  if (d > maxD) {
    // reach short: the foot comes up to meet the leg
    const k = maxD / d;
    dx *= k;
    dy *= k;
    dz *= k;
    d = maxD;
  }
  const ux = dx / d,
    uy = dy / d,
    uz = dz / d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  // perpendicular in the leg's x-z plane
  let px = -uz,
    pz = ux;
  const pl = Math.hypot(px, pz) || 1;
  px = (px / pl) * Math.sign(bend || 1);
  pz = (pz / pl) * Math.sign(bend || 1);
  // px points along -uz: for a leg pointing down (uz -1) px = +1 (forward)
  const knee: V3 = [top[0] + ux * a + px * hh, top[1] + uy * a, top[2] + uz * a + pz * hh];
  const foot2: V3 = [top[0] + dx, top[1] + dy, top[2] + dz];
  out.push({ k: 'c', a: top, b: knee, r: r[0], r1: r[1], m, s });
  out.push({ k: 'c', a: knee, b: foot2, r: r[1], r1: r[2], m, s: 0.3 });
  if (hoof) out.push({ k: 'c', a: [foot2[0], foot2[1], foot2[2]], b: [foot2[0] + 0.15, foot2[1], foot2[2] - hoof.h], r: hoof.r, r1: hoof.r * 1.08, m: hoof.m, s: 0.2 });
  return knee;
}

/** Foot offset (x forward, lift z) for a leg at gait phase ph (0..1):
 * stance moves the foot back along the ground, swing lifts it forward. */
export function gait(ph: number, stride: number, lift: number, duty: number): [number, number] {
  const p = ((ph % 1) + 1) % 1;
  if (p < duty) {
    const t = p / duty;
    return [stride * (0.5 - t), 0];
  }
  const t = (p - duty) / (1 - duty);
  return [stride * (-0.5 + t), lift * Math.sin(t * Math.PI)];
}

/** Hex ramp helper. */
export const R = (...h: string[]) => h.map((s) => parseInt(s.replace('#', ''), 16));
