// Renderers A and C of the art round. Both ray-cast the same 3D solids as
// the first lab, but light and finish them differently.
//
// A, "projection + art corrections": one sample per pixel. Light is shaded
// with hue-shifted ramps (shadows cool, lights warm) instead of a plain
// multiply; ambient occlusion is computed and then banded into two steps,
// the way a pixel artist darkens under eaves and into corners; outlines
// are the pixel's own colour darkened (selective outline: lighter on the
// lit top and left, darker below and right); upper edges facing the light
// get a one-pixel rim. Faces stay flat: no gradients.
//
// C, "pre-render + pixelise": the object is rendered at 2-4x resolution
// with soft shadows and smooth occlusion, averaged down to game pixels,
// reduced to a small palette of its own with ordered dithering, outlined on
// its shadow side only, and cleaned of stray single pixels.
import {
  dot,
  hit,
  unit,
  type Built,
  type Floor,
  type Light,
  type Proj,
  type Rect,
  type Solid,
  type V3,
} from '@/lib/islandProjection';
import { shadeHue, mixC, type RGBn } from './palette';

export type ArtStyle = {
  hue: number; // how far shadows cool and lights warm, 0..1
  ao: number; // ambient occlusion strength, 0..1
  aoR: number; // its reach, world px
  outline: number; // 0..1
  selout: number; // 1 = coloured selective outline, 0 = one dark colour
  rim: number; // light on upper edges, 0..1
  ss: number; // C: supersampling, 2..4
  soft: number; // C: shadow softness, 0..1
  colors: number; // C: palette size per object
  dither: number; // C: 0..1
  clean: number; // C: remove stray pixels, 0/1
};

export const ART_BASE: ArtStyle = {
  hue: 0.8,
  ao: 0.6,
  aoR: 7,
  outline: 0.85,
  selout: 1,
  rim: 0.6,
  ss: 3,
  soft: 0.5,
  colors: 22,
  dither: 0.35,
  clean: 1,
};

type Extra = { foot: Rect[]; floors: Floor[]; sorts: number[] };

// A ray against the solids, skipping any whose box the ray misses within
// maxT. Returns the distance to the nearest hit, or Infinity.
function rayT(solids: Solid[], o: V3, d: V3, maxT: number, skip: number) {
  let best = Infinity;
  for (let s = 0; s < solids.length; s++) {
    if (s === skip) continue;
    const b = solids[s].box;
    let t0 = 1e-3,
      t1 = Math.min(maxT, best);
    for (let a = 0; a < 3; a++) {
      const inv = 1 / (d[a] || 1e-12);
      let ta = (b[a] - o[a]) * inv,
        tb = (b[a + 3] - o[a]) * inv;
      if (ta > tb) [ta, tb] = [tb, ta];
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) break;
    }
    if (t0 > t1) continue;
    const P = solids[s].planes;
    let e0 = -Infinity,
      e1 = Infinity,
      miss = false;
    for (let i = 0; i < P.length; i++) {
      const n = P[i].n;
      const dn = n[0] * d[0] + n[1] * d[1] + n[2] * d[2];
      const num = P[i].c - (n[0] * o[0] + n[1] * o[1] + n[2] * o[2]);
      if (Math.abs(dn) < 1e-9) {
        if (num < 0) {
          miss = true;
          break;
        }
        continue;
      }
      const t = num / dn;
      if (dn < 0) e0 = Math.max(e0, t);
      else e1 = Math.min(e1, t);
      if (e0 > e1) {
        miss = true;
        break;
      }
    }
    if (miss || e1 < 1e-3) continue;
    const t = Math.max(e0, 1e-3);
    if (t < best && t < maxT) best = t;
  }
  return best;
}

// Hemisphere directions round a normal, for occlusion.
const AO_DIRS = (() => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    out.push([Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.58]);
  }
  out.push([0, 0, 1]);
  return out;
})();

function basis(n: V3): [V3, V3] {
  const a: V3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const t1 = unit([
    a[1] * n[2] - a[2] * n[1],
    a[2] * n[0] - a[0] * n[2],
    a[0] * n[1] - a[1] * n[0],
  ]);
  const t2: V3 = [
    n[1] * t1[2] - n[2] * t1[1],
    n[2] * t1[0] - n[0] * t1[2],
    n[0] * t1[1] - n[1] * t1[0],
  ];
  return [t1, t2];
}

function occlusion(solids: Solid[], p: V3, n: V3, R: number, skip: number) {
  const [t1, t2] = basis(n);
  let hits = 0;
  for (const [a, b, c] of AO_DIRS) {
    const d: V3 = [
      t1[0] * a + t2[0] * b + n[0] * c,
      t1[1] * a + t2[1] * b + n[1] * c,
      t1[2] * a + t2[2] * b + n[2] * c,
    ];
    // The ground counts.
    if (d[2] < -1e-6 && -p[2] / d[2] < R) {
      hits++;
      continue;
    }
    if (rayT(solids, p, d, R, skip) < R) hits++;
  }
  void skip;
  return hits / AO_DIRS.length;
}

/**
 * Render solids with scheme A or C. Same inputs and output as the first
 * lab's render(), so the scene can use either.
 */
export function renderArt(
  solids: Solid[],
  q0: Proj,
  light: Light,
  extra: Extra,
  st: ArtStyle,
  mode: 'A' | 'C' | 'H',
): Built {
  const S = mode === 'C' ? Math.max(1, Math.min(4, Math.round(st.ss))) : 1;
  const q: Proj = {
    kx: Math.max(0.2, q0.kx) * S,
    ky: Math.max(0.05, q0.ky) * S,
    kz: Math.max(0.05, q0.kz) * S,
    sh: q0.sh * S,
  };
  const ang = (light.dir * Math.PI) / 180;
  const sx = Math.cos(ang) * light.len,
    sy = Math.sin(ang) * light.len;
  const toSun: V3 = [-sx, -sy, 1];
  const SU = unit(toSun);
  // Soft shadows: a few suns spread round the real one.
  const suns: V3[] =
    mode === 'C' && st.soft > 0
      ? [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].map(([a, b]) => [
          toSun[0] + a * st.soft * 0.18,
          toSun[1] + b * st.soft * 0.18,
          1,
        ])
      : [toSun];
  const proj = (p: V3): [number, number] => [
    p[0] * q.kx + p[1] * q.sh,
    p[1] * q.ky - p[2] * q.kz,
  ];
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    top = 0;
  const grow = (p: V3) => {
    const [X, Y] = proj(p);
    x0 = Math.min(x0, X);
    y0 = Math.min(y0, Y);
    x1 = Math.max(x1, X);
    y1 = Math.max(y1, Y);
  };
  for (const s of solids) {
    const [a0, b0, c0, a1, b1, c1] = s.box;
    top = Math.max(top, c1);
    for (const X of [a0, a1])
      for (const Y of [b0, b1])
        for (const Z of [c0, c1]) {
          grow([X, Y, Z]);
          grow([X + Z * sx, Y + Z * sy, 0]);
        }
  }
  // Margin in game pixels, so the low-res image size is a whole number.
  const m = (Math.ceil(light.contactW) + 3) * S;
  const ox = (Math.ceil(-x0 / S) + Math.ceil(light.contactW) + 3) * S,
    oy = (Math.ceil(-y0 / S) + Math.ceil(light.contactW) + 3) * S;
  const w = (Math.ceil((x1 - x0) / S) + 2 * (m / S) + 1) * S,
    h = (Math.ceil((y1 - y0) / S) + 2 * (m / S) + 1) * S;
  const N = w * h;
  const col = new Int32Array(N).fill(-1);
  const id = new Int32Array(N).fill(-1);
  const depth = new Float32Array(N);
  const lay = new Int8Array(N);
  const litA = new Uint8Array(N); // lit and facing up: rim candidates
  const sha = new Float32Array(N);
  const dc: V3 = [-q.sh / q.kx, 1, q.ky / q.kz];
  const T = 600;
  const dir: V3 = [-dc[0], -dc[1], -dc[2]];
  const sbox = solids.map((s) => {
    let a0 = Infinity,
      b0 = Infinity,
      a1 = -Infinity,
      b1 = -Infinity;
    const [p0, r0, z0, p1, r1, z1] = s.box;
    for (const X of [p0, p1])
      for (const Y of [r0, r1])
        for (const Z of [z0, z1]) {
          const [A, B] = proj([X, Y, Z]);
          a0 = Math.min(a0, A);
          b0 = Math.min(b0, B);
          a1 = Math.max(a1, A);
          b1 = Math.max(b1, B);
        }
    return [a0 + ox - 1, b0 + oy - 1, a1 + ox + 1, b1 + oy + 1];
  });
  const grounded = solids.filter((s) => s.ground).map((s) => s.box);
  const faceF = new Map<string, number>();
  const aoR = Math.max(1, st.aoR);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const X = px + 0.5 - ox,
        Y = py + 0.5 - oy;
      const gy = Y / q.ky,
        gx = (X - gy * q.sh) / q.kx;
      const i = py * w + px;
      const near: Solid[] = [];
      const map: number[] = [];
      for (let s = 0; s < solids.length; s++) {
        const b = sbox[s];
        if (
          px + 0.5 >= b[0] &&
          px + 0.5 <= b[2] &&
          py + 0.5 >= b[1] &&
          py + 0.5 <= b[3]
        ) {
          near.push(solids[s]);
          map.push(s);
        }
      }
      const o: V3 = [gx + T * dc[0], gy + T * dc[1], T * dc[2]];
      const r = near.length ? hit(near, o, dir, -1, -Infinity) : null;
      if (r) {
        const s = map[r.s],
          P = solids[s].planes[r.k];
        const p: V3 = [
          o[0] + dir[0] * r.t,
          o[1] + dir[1] * r.t,
          o[2] + dir[2] * r.t,
        ];
        const rel: V3 = [p[0] - P.o[0], p[1] - P.o[1], p[2] - P.o[2]];
        const base = P.mat(dot(rel, P.u), dot(rel, P.v), p);
        const diff = Math.max(0, dot(P.n, SU));
        const pe: V3 = [
          p[0] + P.n[0] * 0.03,
          p[1] + P.n[1] * 0.03,
          p[2] + P.n[2] * 0.03,
        ];
        let lit = 0;
        if (diff > 0)
          for (const sun of suns)
            if (rayT(solids, pe, sun, 1e6, -1) === Infinity) lit++;
        lit /= suns.length;
        const ao =
          st.ao > 0 && mode !== 'H' ? occlusion(solids, pe, P.n, aoR, -1) : 0;
        let f: number;
        if (mode === 'H') {
          // B on geometry: a fixed tone per kind of face, like a painter's
          // palette, one step darker in cast shadow, a little darker at the
          // foot of a wall. No gradients, no occlusion.
          const n = P.n;
          const sunlit = lit > 0.5 && diff > 0;
          let k: number;
          if (n[2] > 0.92) k = 1.06;
          else if (n[2] > 0.25)
            k = n[0] < -0.3 ? 1.12 : n[0] > 0.3 ? 0.8 : n[1] < -0.3 ? 0.8 : 1;
          else
            k =
              n[0] < -0.5
                ? 1.04
                : n[0] > 0.5
                  ? 0.84
                  : n[1] < -0.5
                    ? 0.76
                    : 0.97;
          if (!sunlit) k *= n[2] > 0.25 ? 0.84 : 0.8;
          if (p[2] < 1.6 && n[2] < 0.25) k *= 0.9;
          f = Math.round(k * 20) / 20;
        } else if (mode === 'A') {
          // Banded: lit or not, occlusion in two steps.
          const aq = ao > 0.42 ? 2 : ao > 0.24 ? 1 : 0;
          const key = s + ':' + r.k + ':' + (lit > 0.5 ? 1 : 0) + ':' + aq;
          let ff = faceF.get(key);
          if (ff === undefined) {
            ff =
              light.ambient * (1 - st.ao * aq * 0.16) +
              light.sun * (lit > 0.5 ? diff : 0);
            ff = Math.round(ff * 24) / 24;
            faceF.set(key, ff);
          }
          f = ff;
        } else
          f = light.ambient * (1 - st.ao * ao * 0.55) + light.sun * diff * lit;
        col[i] = shadeHue(base, f, st.hue);
        id[i] = s * 64 + r.k;
        depth[i] = r.t;
        lay[i] = solids[s].layer;
        litA[i] = lit > 0.5 && P.n[2] > 0.25 ? 1 : 0;
      } else {
        let al = 0;
        if (light.len > 0) {
          let k = 0;
          for (const sun of suns)
            if (rayT(solids, [gx, gy, 0.01], sun, 1e6, -1) < Infinity) k++;
          al = k / suns.length;
        }
        if (al < 1 && light.contact > 0) {
          let dmin = Infinity;
          for (const b of grounded) {
            const dx = Math.max(b[0] - gx, 0, gx - b[3]),
              dy = Math.max(b[1] - gy, 0, gy - b[4]);
            dmin = Math.min(dmin, Math.hypot(dx, dy));
          }
          if (dmin < light.contactW)
            al = Math.max(
              al,
              light.contact * (1 - dmin / light.contactW) * 0.8,
            );
        }
        sha[i] = al;
      }
    }
  if (mode === 'H') softenShadow(sha, w, h);
  if (mode === 'A' || mode === 'H')
    return finishA(
      col,
      id,
      depth,
      lay,
      litA,
      sha,
      w,
      h,
      ox,
      oy,
      st,
      extra,
      top,
      mode === 'H',
    );
  return finishC(col, depth, lay, sha, w, h, ox, oy, S, st, extra, top);
}

const OUTLINE = 0x2a1b1e;

// Ground shadows of scheme B: the hard cast shape is shortened and given a
// soft, stepped edge (a core, then a lighter rim), the way hand-drawn
// shadows are painted; contact shadow stays under the walls.
function softenShadow(sha: Float32Array, w: number, h: number) {
  const src = Float32Array.from(sha);
  const R = 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0,
        n = 0;
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++) {
          const X = x + i,
            Y = y + j;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          s += src[Y * w + X];
          n++;
        }
      const a = s / n;
      const i = y * w + x;
      sha[i] = a > 0.62 ? 0.78 : a > 0.3 ? 0.5 : a > 0.08 ? 0.24 : 0;
    }
}

function finishA(
  col: Int32Array,
  id: Int32Array,
  depth: Float32Array,
  lay: Int8Array,
  litA: Uint8Array,
  sha: Float32Array,
  w: number,
  h: number,
  ox: number,
  oy: number,
  st: ArtStyle,
  extra: Extra,
  top: number,
  hand = false,
): Built {
  const N = w * h;
  const out = new Int32Array(col);
  if (hand) st = { ...st, rim: 0, selout: 1 };
  for (let py = 1; py < h - 1; py++)
    for (let px = 1; px < w - 1; px++) {
      const i = py * w + px;
      const c = col[i];
      if (c < 0) continue;
      const up = i - w,
        dn = i + w,
        lf = i - 1,
        rt = i + 1;
      const emptyLow = col[dn] < 0 || col[rt] < 0;
      const emptyHigh = col[up] < 0 || col[lf] < 0;
      if (emptyLow || emptyHigh) {
        // Silhouette.
        const k = st.outline;
        if (st.selout >= 1)
          out[i] = emptyLow
            ? shadeHue(c, 1 - 0.62 * k, st.hue)
            : shadeHue(c, 1 - 0.32 * k, st.hue);
        else out[i] = mixC(c, OUTLINE, 0.25 + 0.6 * k);
        continue;
      }
      // Behind a nearer surface: a soft dark line.
      let behind = false;
      for (const j of [up, dn, lf, rt])
        if (id[j] !== id[i] && depth[j] < depth[i] - 0.75) behind = true;
      if (behind) {
        out[i] = shadeHue(c, 1 - 0.38 * st.outline, st.hue);
        continue;
      }
      // Hand style: where two surfaces meet (a valley, a hip, the foot of
      // a gable), the artist's thin dark seam.
      if (hand && (id[rt] !== id[i] || id[dn] !== id[i])) {
        out[i] = shadeHue(c, 0.8, st.hue);
        continue;
      }
      // Rim: an upper edge in the light.
      if (
        st.rim > 0 &&
        litA[i] &&
        id[up] !== id[i] &&
        depth[up] > depth[i] + 0.75
      )
        out[i] = shadeHue(c, 1 + 0.35 * st.rim, st.hue);
    }
  const layers = extra.sorts.map((sort, L) => {
    const rgba = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) {
      if (out[i] < 0 || lay[i] !== L) continue;
      rgba[i * 4] = (out[i] >> 16) & 255;
      rgba[i * 4 + 1] = (out[i] >> 8) & 255;
      rgba[i * 4 + 2] = out[i] & 255;
      rgba[i * 4 + 3] = 255;
    }
    return { sort, rgba };
  });
  const shadow = new Uint8ClampedArray(N);
  for (let i = 0; i < N; i++) shadow[i] = Math.round(sha[i] * 255);
  return {
    w,
    h,
    ox,
    oy,
    layers,
    shadow,
    foot: extra.foot,
    floors: extra.floors,
    height: top,
  };
}

// Median-cut palette of at most k colours.
export function medianCut(cols: number[], k: number): number[] {
  if (!cols.length) return [];
  let boxes: number[][] = [cols];
  while (boxes.length < k) {
    let bi = -1,
      br = -1,
      bc = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let ch = 0; ch < 3; ch++) {
        let lo = 255,
          hi = 0;
        for (const c of b) {
          const v = (c >> (16 - ch * 8)) & 255;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        if (hi - lo > br) {
          br = hi - lo;
          bi = i;
          bc = ch;
        }
      }
    });
    if (bi < 0 || br < 6) break;
    const b = boxes[bi].sort(
      (a, c) => ((a >> (16 - bc * 8)) & 255) - ((c >> (16 - bc * 8)) & 255),
    );
    const mid = b.length >> 1;
    boxes = [
      ...boxes.slice(0, bi),
      b.slice(0, mid),
      b.slice(mid),
      ...boxes.slice(bi + 1),
    ];
  }
  return boxes.map((b) => {
    let r = 0,
      g = 0,
      bl = 0;
    for (const c of b) {
      r += (c >> 16) & 255;
      g += (c >> 8) & 255;
      bl += c & 255;
    }
    const n = b.length;
    return (
      (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(bl / n)
    );
  });
}

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16 - 0.5,
);

function finishC(
  col: Int32Array,
  depth: Float32Array,
  lay: Int8Array,
  sha: Float32Array,
  W: number,
  H: number,
  OX: number,
  OY: number,
  S: number,
  st: ArtStyle,
  extra: Extra,
  top: number,
): Built {
  const w = W / S,
    h = H / S;
  const N = w * h;
  const avg = new Int32Array(N).fill(-1);
  const L = new Int8Array(N);
  const shadow = new Uint8ClampedArray(N);
  const nL = Math.max(1, extra.sorts.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0,
        g = 0,
        b = 0,
        n = 0,
        s = 0;
      const votes = new Array(nL).fill(0);
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) {
          const k = (y * S + j) * W + x * S + i;
          const c = col[k];
          if (c >= 0) {
            r += (c >> 16) & 255;
            g += (c >> 8) & 255;
            b += c & 255;
            n++;
            votes[lay[k]]++;
          } else s += sha[k];
        }
      const o = y * w + x;
      const empty = S * S - n;
      if (empty) shadow[o] = Math.round((s / empty) * 255);
      if (n * 2 >= S * S) {
        avg[o] =
          (Math.round(r / n) << 16) |
          (Math.round(g / n) << 8) |
          Math.round(b / n);
        L[o] = votes.indexOf(Math.max(...votes));
      }
    }
  void depth;
  // A palette of this object's own colours.
  const sample: number[] = [];
  for (let i = 0; i < N; i += 1) if (avg[i] >= 0) sample.push(avg[i]);
  const pal = medianCut(sample, Math.max(4, Math.round(st.colors)));
  const nearest = (r: number, g: number, b: number) => {
    let bd = Infinity,
      bc = 0;
    for (const c of pal) {
      const dr = ((c >> 16) & 255) - r,
        dg = ((c >> 8) & 255) - g,
        db = (c & 255) - b;
      const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
      if (d < bd) {
        bd = d;
        bc = c;
      }
    }
    return bc;
  };
  const out = new Int32Array(N).fill(-1);
  const spread = 34 * st.dither;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = avg[i];
      if (c < 0) continue;
      const t = BAYER[(y & 3) * 4 + (x & 3)] * spread;
      out[i] = nearest(
        ((c >> 16) & 255) + t,
        ((c >> 8) & 255) + t,
        (c & 255) + t,
      );
    }
  // Stray single pixels take their neighbours' colour.
  if (st.clean >= 1)
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (out[i] < 0) continue;
        const nb = [out[i - 1], out[i + 1], out[i - w], out[i + w]];
        if (nb.includes(out[i]) || nb.some((v) => v < 0)) continue;
        const cnt = new Map<number, number>();
        for (const v of nb) cnt.set(v, (cnt.get(v) ?? 0) + 1);
        let best = out[i],
          bn = 0;
        for (const [v, k] of cnt)
          if (k > bn) {
            bn = k;
            best = v;
          }
        if (bn >= 3) out[i] = best;
      }
  // Outline on the shadow side only.
  const fin = new Int32Array(out);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (out[i] < 0) continue;
      if (out[i + w] < 0 || out[i + 1] < 0)
        fin[i] = shadeHue(out[i], 1 - 0.5 * st.outline, st.hue);
      else if (out[i - w] < 0 && st.rim > 0)
        fin[i] = shadeHue(out[i], 1 + 0.2 * st.rim, st.hue);
    }
  const layers = extra.sorts.map((sort, li) => {
    const rgba = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) {
      if (fin[i] < 0 || L[i] !== li) continue;
      rgba[i * 4] = (fin[i] >> 16) & 255;
      rgba[i * 4 + 1] = (fin[i] >> 8) & 255;
      rgba[i * 4 + 2] = fin[i] & 255;
      rgba[i * 4 + 3] = 255;
    }
    return { sort, rgba };
  });
  return {
    w,
    h,
    ox: OX / S,
    oy: OY / S,
    layers,
    shadow,
    foot: extra.foot,
    floors: extra.floors,
    height: top,
  };
}

export type { RGBn };
