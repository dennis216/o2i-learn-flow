// Colour ramps for the art round. A pixel artist does not darken a colour by
// multiplying it: shadows drift toward a cool violet and get a little more
// saturated, highlights drift toward a warm yellow and get a little paler.
// Every material picks from a ramp built that way, and the renderers shade
// with the same rule, so light and shadow agree across the whole scene.

export type RGBn = number; // 0xRRGGBB

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export function toHsl(c: RGBn): [number, number, number] {
  const r = ((c >> 16) & 255) / 255,
    g = ((c >> 8) & 255) / 255,
    b = (c & 255) / 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h =
    mx === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : mx === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

export function fromHsl(h: number, s: number, l: number): RGBn {
  h = ((h % 360) + 360) % 360;
  s = clamp(s);
  l = clamp(l);
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return (f(0) << 16) | (f(8) << 8) | f(4);
}

// Move a hue toward a target hue by t (0..1) the short way round.
function toward(h: number, target: number, t: number) {
  let d = target - h;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return h + d * t;
}

const COOL = 255; // shadows lean violet-blue
const WARM = 48; // light leans yellow

/**
 * Shade a colour by light factor f (1 = as painted, < 1 in shadow, > 1 lit).
 * hue (0..1) is how strongly shadows cool and lights warm.
 */
export function shadeHue(c: RGBn, f: number, hue = 1): RGBn {
  if (Math.abs(f - 1) < 1e-3) return c;
  const [h, s, l] = toHsl(c);
  if (f < 1) {
    const t = 1 - f;
    return fromHsl(
      toward(h, COOL, 0.35 * t * hue),
      s * (1 + 0.25 * t * hue) - 0.05 * t,
      l * (1 - t * 0.92),
    );
  }
  const t = Math.min(1, f - 1);
  return fromHsl(
    toward(h, WARM, 0.3 * t * hue),
    s * (1 - 0.2 * t * hue),
    l + (1 - l) * t * 0.55,
  );
}

/**
 * A 6-step ramp from one mid colour: 0 outline, 1 deep shadow, 2 shadow,
 * 3 the colour itself, 4 light, 5 highlight.
 */
export function ramp(c: RGBn, hue = 1): RGBn[] {
  return [
    shadeHue(c, 0.36, hue),
    shadeHue(c, 0.6, hue),
    shadeHue(c, 0.8, hue),
    c,
    shadeHue(c, 1.22, hue),
    shadeHue(c, 1.5, hue),
  ];
}

export const mixC = (a: RGBn, b: RGBn, t: number): RGBn => {
  const f = (s: number) =>
    Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};

// The colours of the art round, chosen together: soft, a little desaturated,
// warm in the light. Each is the mid step of its ramp.
export const BASE = {
  // roofs
  roofRed: 0xb0543d,
  roofClay: 0x9a5a48, // a quieter red: holds with orange paths and green grass
  roofTeal: 0x3f8a7c,
  roofBrown: 0x7a5440,
  roofSlate: 0x5d6478,
  roofMoss: 0x6f7e46,
  // round I8: the farm's working roofs, as clear as the farmhouse's red
  roofOak: 0xa8744a,
  roofRust: 0xb9673f,
  roofBlue: 0x647fa0,
  // timber
  woodWarm: 0xb07a4a,
  woodHoney: 0xc99a5c,
  woodGrey: 0x8f877c,
  woodDark: 0x6b4a35,
  // stone and plaster
  stone: 0x9b958a,
  stoneWarm: 0xa89a84,
  cobble: 0x8d877f,
  mortar: 0x6f6a62,
  plaster: 0xe3d6b8,
  brick: 0xa45f48,
  // paint
  sage: 0x8fae8a,
  green: 0x4f8a5a,
  red: 0xa8483c,
  blue: 0x5878a0,
  cream: 0xe8dcc0,
  white: 0xe9e4d8,
  // glass, metal
  glass: 0x7fb4c8,
  glassDeep: 0x3f6478,
  iron: 0x5a5a66,
  // nature
  leaf: 0x5f9a48,
  leafDeep: 0x3f6f3c,
  bark: 0x7a5a40,
  water: 0x4f8fb4,
} as const;

export type BaseKey = keyof typeof BASE;
const RAMPS = new Map<string, RGBn[]>();

/**
 * A colour test (development only): some named colours replaced, the roof
 * courses' contrast and the light across a slope adjusted. Empty, and
 * every value 1, for the game as it ships.
 */
export const LOOK = {
  tag: '',
  over: {} as Partial<Record<BaseKey, RGBn>>,
  /** 1: tile seams as drawn; lower: quieter courses on a roof. */
  seam: 1,
  /** 1: light across a face as drawn; higher: lit and shaded faces
   * further apart. */
  slope: 1,
};
/** Switch the colour test; ramps are worked out again. */
export function setLook(
  tag: string,
  over: Partial<Record<BaseKey, RGBn>> = {},
  seam = 1,
  slope = 1,
) {
  if (tag === LOOK.tag) return;
  Object.assign(LOOK, { tag, over, seam, slope });
  RAMPS.clear();
}

/** The ramp of a named colour (cached). */
export function R(k: BaseKey | RGBn, hue = 1): RGBn[] {
  const key = k + ':' + hue;
  let r = RAMPS.get(key);
  if (!r) {
    r = ramp(typeof k === 'number' ? k : (LOOK.over[k] ?? BASE[k]), hue);
    RAMPS.set(key, r);
  }
  return r;
}

export const hex = (c: RGBn) => '#' + c.toString(16).padStart(6, '0');
