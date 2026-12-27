// Seeing someone behind a building. The building stays fully opaque; only a
// small window round each hidden walker is thinned, in three stepped rings
// (no blur), and it fades in as they step behind.

export type Hidden = { x: number; y: number };

/**
 * Thin the scratch layer `c` (already holding the building, drawn with the
 * world transform) round each hidden walker. strength 0..1 fades it in.
 */
export function cutaway(
  c: CanvasRenderingContext2D,
  hidden: Hidden[],
  strength: number,
  scale = 1,
) {
  if (strength <= 0) return;
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  for (const a of hidden) {
    const cx = Math.round(a.x),
      cy = Math.round(a.y - 13 * scale);
    for (const [rx, ry] of [
      [13, 19],
      [10, 16],
      [7, 13],
    ]) {
      c.globalAlpha = 0.27 * strength;
      const sx = Math.round(rx * scale),
        sy = Math.round(ry * scale);
      for (let j = -sy; j <= sy; j++) {
        const w = Math.round(sx * Math.sqrt(1 - (j * j) / (sy * sy)));
        c.fillRect(cx - w, cy + j, w * 2 + 1, 1);
      }
    }
  }
  c.restore();
}

/** Who stands behind a building: above its foot line, inside its outline. */
export function behind(
  walkers: Hidden[],
  box: { x0: number; x1: number; top: number; foot: number },
) {
  return walkers.filter(
    (a) =>
      a.y < box.foot && a.y > box.top && a.x > box.x0 - 8 && a.x < box.x1 + 8,
  );
}

/**
 * See-through settings (the design panel's "遮挡" group). Dither mode erases
 * the occluder in a stable 4x4 Bayer pattern aligned to the game's own
 * pixels: dense near the walker, thinning toward the edge, so the building
 * dissolves into fine dots round whoever is behind it and nowhere else.
 */
export type OcclusionPrefs = {
  on?: boolean;
  mode?: 'dither' | 'fade' | 'dither-outline';
  dot?: number; // size of one dither cell, in game pixels (1-3)
  radius?: number; // horizontal radius of the window, in game pixels
  max?: number; // most see-through at the centre, 0..1
  edge?: number; // width of the soft edge, 0..1 of the radius
  speedIn?: number; // fade in per second
  speedOut?: number; // fade out per second
  pets?: boolean; // companions and pets get a window too
  tint?: number; // shade laid over what shows through, 0..0.6: reads as behind
};
export const OCCLUSION_DEFAULTS: Required<OcclusionPrefs> = {
  on: true,
  mode: 'dither',
  dot: 1,
  radius: 12,
  max: 0.8,
  edge: 0.6,
  speedIn: 6,
  speedOut: 4,
  pets: true,
  tint: 0.22,
};
/** The same settings as stored flat in the save's style. */
export type OcclusionStyle = {
  occOn?: boolean;
  occMode?: OcclusionPrefs['mode'];
  occDot?: number;
  occRadius?: number;
  occMax?: number;
  occEdge?: number;
  occIn?: number;
  occOut?: number;
  occPets?: boolean;
  occTint?: number;
};
const FLAT: [keyof OcclusionStyle, keyof OcclusionPrefs][] = [
  ['occOn', 'on'],
  ['occMode', 'mode'],
  ['occDot', 'dot'],
  ['occRadius', 'radius'],
  ['occMax', 'max'],
  ['occEdge', 'edge'],
  ['occIn', 'speedIn'],
  ['occOut', 'speedOut'],
  ['occPets', 'pets'],
  ['occTint', 'tint'],
];
export function toStyle(o: OcclusionPrefs): OcclusionStyle {
  const s: Record<string, unknown> = {};
  for (const [k, v] of FLAT) s[k] = o[v];
  return s as OcclusionStyle;
}
export const OCCLUSION_KEYS = FLAT.map(([k]) => k);
export function occlusionPrefs(st?: OcclusionStyle): Required<OcclusionPrefs> {
  const p: Record<string, unknown> = {};
  for (const [k, v] of FLAT) if (st?.[k] != null) p[v] = st[k];
  const o = { ...OCCLUSION_DEFAULTS, ...p } as Required<OcclusionPrefs>;
  if (!['dither', 'fade', 'dither-outline'].includes(o.mode)) o.mode = 'dither';
  o.dot = Math.max(1, Math.min(3, Math.round(o.dot)));
  o.radius = Math.max(6, Math.min(48, o.radius));
  o.max = Math.max(0, Math.min(1, o.max));
  o.edge = Math.max(0.05, Math.min(1, o.edge));
  o.tint = Math.max(0, Math.min(0.6, o.tint));
  return o;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** How see-through the occluder is at (x, y) for walkers centred at `at`. */
function amount(
  x: number,
  y: number,
  at: { x: number; y: number }[],
  o: Required<OcclusionPrefs>,
  strength: number,
  scale: number,
) {
  let best = 0;
  const rx = o.radius * scale,
    ry = o.radius * 1.75 * scale;
  for (const a of at) {
    const d = Math.hypot((x - a.x) / rx, (y - a.y) / ry);
    if (d >= 1) continue;
    const inner = 1 - o.edge;
    const t = d <= inner ? 1 : 1 - (d - inner) / o.edge;
    const s = t * t * (3 - 2 * t);
    best = Math.max(best, s);
  }
  return best * o.max * strength;
}

/**
 * Open a window in the occluder layer `c` (drawn with the world transform)
 * round each hidden walker. `hidden` are ground points; `lift` raises them
 * to where the walker stands.
 */
export function occlude(
  c: CanvasRenderingContext2D,
  hidden: Hidden[],
  strength: number,
  prefs: Required<OcclusionPrefs>,
  scale = 1,
  lift: (x: number, y: number) => number = () => 0,
) {
  if (!prefs.on || strength <= 0 || !hidden.length) return;
  const at = hidden.map((a) => ({
    x: Math.round(a.x),
    y: Math.round(a.y - lift(a.x, a.y) - 12 * scale),
  }));
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  if (prefs.mode === 'fade') {
    // The plain kind: a soft round hole of even translucency.
    for (const a of at) {
      const R = prefs.radius * scale;
      const g = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, R * 1.2);
      g.addColorStop(0, `rgba(0,0,0,${prefs.max * strength})`);
      g.addColorStop(
        1 - prefs.edge * 0.8,
        `rgba(0,0,0,${prefs.max * strength})`,
      );
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.save();
      c.translate(a.x, a.y);
      c.scale(1, 1.4);
      c.translate(-a.x, -a.y);
      c.fillRect(a.x - R * 1.2, a.y - R * 1.2, R * 2.4, R * 2.4);
      c.restore();
    }
  } else {
    // Dither: whole cells of `dot` game pixels, on the world grid, so the
    // pattern stays put on the building as the walker moves past it.
    const d = prefs.dot;
    const R = Math.ceil(prefs.radius * scale * 1.75) + d;
    c.beginPath();
    const done = new Set<number>();
    for (const a of at) {
      const gx0 = Math.floor((a.x - R) / d),
        gx1 = Math.ceil((a.x + R) / d),
        gy0 = Math.floor((a.y - R) / d),
        gy1 = Math.ceil((a.y + R) / d);
      for (let gy = gy0; gy <= gy1; gy++)
        for (let gx = gx0; gx <= gx1; gx++) {
          const key = gx * 65536 + gy;
          if (done.has(key)) continue;
          const v = amount(
            gx * d + d / 2,
            gy * d + d / 2,
            at,
            prefs,
            strength,
            scale,
          );
          if (v <= 0) continue;
          const th = (BAYER[(gy & 3) * 4 + (gx & 3)] + 0.5) / 16;
          if (v > th) {
            done.add(key);
            c.rect(gx * d, gy * d, d, d);
          }
        }
    }
    // What shows through the cleared cells is behind the building: keep the
    // building's shade over it, so a walker behind a roof never reads as
    // standing on top of it. Only cells that covered the building keep the
    // shade; the window round a walker also spans empty air beside the
    // building, and shading there would dot the walker who is in plain view.
    const keep = prefs.tint * strength;
    if (keep > 0) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgb(28, 34, 58)';
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = `rgba(0, 0, 0, ${1 - keep})`;
    }
    c.fill();
  }
  c.restore();
}
