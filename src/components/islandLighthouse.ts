// The lighthouse, drawn as solids of revolution (see islandSolid.ts).
// Bands, stone courses and joints follow the curve of the tower, and every
// surface is lit from the upper left.

import { DEPTH, arc, disc, hash, level, revolve } from './islandSolid.ts';

type Paint = (x: number, y: number, w: number, h: number, n: number) => void;

export { DEPTH };

export type LighthouseDesign = 'A' | 'B' | 'C';

/** Where the lighthouse stands: the centre of its footing on the ground. */
export const TOWER = { x: 154, y: 64 };

/**
 * Which lighthouse is drawn. B and C can be picked only in a development
 * build (localStorage 'isle-light'); players get A until one is chosen.
 */
export const lighthouseDesign: LighthouseDesign = (() => {
  try {
    const env = (import.meta as unknown as { env?: { DEV?: boolean } }).env;
    if (!env?.DEV || typeof localStorage === 'undefined') return 'A';
    const v = localStorage.getItem('isle-light');
    return v === 'B' || v === 'C' ? v : 'A';
  } catch {
    return 'A';
  }
})();

// Palette ramps (see ART in islandArt.ts): outline, dark, body, light, lit.
const BRICK = [342, 343, 344, 345, 346];
const WASH = [347, 348, 349, 350, 351];
const STONE = [352, 353, 354, 355, 356];
const ROCK = [328, 329, 330, 331, 332, 333];
const IRON = [357, 358, 359, 360];
const GLASS = [361, 362, 363];
const GLOW = 364,
  CORE = 365;
const COPPER = [366, 367, 368];
const TIMBER = [369, 370, 371, 237, 238];
const SHADOW = 227;

/** Soft ground shadow falling to the lower right, and a contact ring. */
function shade(r: Paint, cx: number, cy: number, R: number, length: number) {
  for (let k = 0; k < length; k += 2) {
    const f = k / length,
      w = Math.round(R * (1 - f * 0.55)),
      x = cx + Math.round(k * 0.9),
      y = Math.round(cy + R * DEPTH * 0.3 + k * 0.3);
    r(x - w + 4, y, w * 2, 2, SHADOW);
  }
}

export type LighthouseParts = {
  stairs: boolean;
  optic: boolean;
  lit: boolean;
  wall: boolean;
};

/** Heights of the parts of each design, for lights, smoke and collision. */
export const LIGHT_SPEC: Record<
  LighthouseDesign,
  { plinth: number; base: number; top: number; tower: number; lamp: number }
> = {
  A: { plinth: 22, base: 13.5, top: 9.5, tower: 74, lamp: 82 },
  B: { plinth: 21, base: 14.5, top: 10, tower: 68, lamp: 76 },
  C: { plinth: 20, base: 12, top: 10.5, tower: 46, lamp: 54 },
};

/** Ground the lighthouse stands on: gravel, bedrock, plants, a path. */
export function lighthouseGround(
  r: Paint,
  x: number,
  cy: number,
  design: LighthouseDesign,
  parts: LighthouseParts,
) {
  const S = LIGHT_SPEC[design];
  // Bedrock breaking through the turf behind and beside the tower, so the
  // tower sits on a low rocky knoll rather than on a lawn.
  const outcrop = (
    ox: number,
    oy: number,
    w: number,
    hgt: number,
    s: number,
  ) => {
    // A rounded boulder half sunk in the turf: lit top left, dark below.
    r(ox - w + 2, oy, w * 2, 2, SHADOW);
    for (let j = 0; j < hgt; j++)
      for (let i = -w; i <= w; i++) {
        const e =
          (i / w) ** 2 +
          ((hgt - j) / hgt) ** 2 +
          (hash(i + s * 7, j) - 0.5) * 0.12;
        if (e > 1) continue;
        const edge = e > 0.8,
          lit = i < w * 0.1 && j < hgt * 0.55,
          top = i < -w * 0.2 && j < hgt * 0.35;
        r(
          ox + i,
          oy - hgt + j,
          1,
          1,
          edge
            ? ROCK[0]
            : top
              ? ROCK[5]
              : lit
                ? ROCK[4]
                : j > hgt * 0.75
                  ? ROCK[2]
                  : ROCK[3],
        );
      }
    // Crack and turf lapping the foot.
    r(ox + Math.round(w * 0.2), oy - hgt + 2, 1, Math.max(1, hgt - 4), ROCK[1]);
    for (let i = -w + 1; i < w; i += 3)
      r(ox + i, oy - 1, 1, 2, i % 2 ? 214 : 215);
  };
  outcrop(x - S.plinth - 3, cy - 4, 7, 8, 1);
  outcrop(x + S.plinth + 3, cy - 6, 6, 7, 2);
  outcrop(x - S.plinth + 6, cy - 10, 5, 5, 3);
  outcrop(x + S.plinth + 10, cy + 5, 4, 4, 4);
  // A gravel apron round the footing, with a frayed edge into the grass.
  const ga = S.plinth + 7,
    gb = ga * DEPTH;
  for (let j = -Math.ceil(gb); j <= Math.ceil(gb); j++) {
    const w = Math.sqrt(Math.max(0, 1 - (j * j) / (gb * gb))) * ga;
    for (let u = -Math.round(w); u < Math.round(w); u++) {
      const edge = Math.round(w) - Math.abs(u);
      if (edge < 3 && hash(u, j) < 0.5) continue;
      const n = hash(u * 3.1, j * 1.7);
      r(x + u, cy + j, 1, 1, n < 0.1 ? 70 : n < 0.55 ? 68 : 69);
    }
  }
  // Flagstones from the door to the lane below.
  if (parts.stairs) {
    let fx = x,
      fy = cy + Math.round(S.plinth * DEPTH) + 9;
    for (let k = 0; k < 7; k++) {
      const w = 6 + Math.floor(hash(k, 3) * 4),
        hgt = 3 + Math.floor(hash(k, 7) * 2),
        ox = Math.round(fx - w / 2 + (hash(k, 9) - 0.5) * 3);
      r(ox, fy + hgt, w, 1, SHADOW);
      r(ox, fy, w, hgt, 229);
      r(ox, fy, w, 1, 230);
      r(ox, fy, 1, hgt, 230);
      r(ox + w - 1, fy + 1, 1, hgt - 1, 228);
      r(ox + 1, fy + hgt - 1, w - 2, 1, 228);
      fx += 3 + k * 0.8;
      fy += hgt + 3;
    }
  }
  // Low shore plants: sea thrift and grass clumps at the rock edges.
  for (let k = 0; k < 14; k++) {
    const a = hash(k, 21) * Math.PI * 2,
      d = S.plinth + 9 + hash(k, 5) * 10;
    const u = Math.round(x + Math.cos(a) * d),
      v = Math.round(cy + Math.sin(a) * d * DEPTH);
    if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.4) continue;
    r(u, v - 2, 1, 3, 214);
    r(u - 1, v - 1, 1, 2, 215);
    r(u + 1, v - 1, 1, 2, 214);
    if (k % 3 === 0) r(u, v - 3, 1, 1, 291);
  }
  shade(r, x, cy, S.plinth, 26);
}

/**
 * The lighthouse at (x, cy): cy is the centre of its footing on the ground,
 * which is also where it sorts against walkers.
 */
export function lighthouse(
  r: Paint,
  x: number,
  cy: number,
  design: LighthouseDesign,
  parts: LighthouseParts,
  night = 0,
) {
  const S = LIGHT_SPEC[design];
  // ---- footing
  let z = 0;
  if (design === 'C') {
    // A rough outcrop of island rock, wider at the bottom, irregular round.
    const H = 7;
    revolve(
      r,
      x,
      cy,
      0,
      H,
      (q) => S.plinth - q * 0.55,
      (u, q, l, phi) => {
        const cell = hash(
          Math.floor(phi * 3.2 + Math.floor(q / 3.5) * 0.5),
          Math.floor(q / 3.5),
        );
        if (q % 3.5 < 0.9) return ROCK[1];
        return ROCK[
          Math.max(
            1,
            Math.min(5, l + 1 + (cell < 0.2 ? -1 : cell > 0.85 ? 1 : 0)),
          )
        ];
      },
      ROCK[0],
    );
    disc(r, x, cy, H, S.plinth - H * 0.55, (u, v) =>
      hash(u * 0.5 + 9, v) < 0.12
        ? ROCK[3]
        : u < -4 && v < 0
          ? ROCK[5]
          : ROCK[4],
    );
    z = H;
  } else {
    // Two dressed courses, the upper one set back, each with a lit top.
    const tiers: [number, number][] =
      design === 'A'
        ? [
            [S.plinth, 4],
            [S.plinth - 4, 3],
          ]
        : [[S.plinth, 5]];
    for (const [R, H] of tiers) {
      revolve(
        r,
        x,
        cy,
        z,
        z + H,
        () => R,
        (u, q, l, phi) => {
          const block = Math.floor(phi / 0.32 + (Math.floor(q) % 2) * 0.5);
          if (q - z < 0.9) return STONE[1];
          const joint =
            Math.abs((phi / 0.32 + (Math.floor(q) % 2) * 0.5) % 1) < 0.12;
          return joint
            ? STONE[1]
            : STONE[Math.max(1, l + 1 - (hash(block, z) < 0.2 ? 1 : 0))];
        },
        STONE[0],
      );
      z += H;
      disc(r, x, cy, z, R, (u, v) => {
        const ring = Math.hypot(u, v / DEPTH);
        if (ring > R - 1.5) return STONE[3];
        return (Math.floor((Math.atan2(v / DEPTH, u) + 3.2) * 2.4) +
          Math.floor(ring / 5)) %
          2
          ? STONE[3]
          : STONE[4];
      });
    }
  }
  // Contact shadow where the tower meets its footing.
  arc(r, x + 2, cy, z, S.base + 1.5, true, SHADOW);
  arc(r, x + 2, cy + 1, z, S.base + 1, true, SHADOW);

  // ---- tower
  const z0 = z,
    z1 = design === 'C' ? z0 + S.tower - 7 : S.tower;
  const rad = (q: number) => S.base + ((S.top - S.base) * (q - z0)) / (z1 - z0);
  revolve(
    r,
    x,
    cy,
    z0,
    z1,
    rad,
    (u, q, l, phi) => {
      if (design === 'A') {
        // Dressed stone in courses; joints follow the curve, blocks
        // narrow towards the edges.
        const row = Math.floor((q - z0) / 5),
          f = phi / 0.36 + (row % 2) * 0.5,
          tone = hash(Math.floor(f), row);
        if ((q - z0) % 5 < 0.9) return STONE[1];
        if (Math.abs(f - Math.round(f)) < 0.07) return STONE[1];
        return STONE[Math.max(1, Math.min(4, l + 1 + (tone < 0.18 ? -1 : 0)))];
      }
      if (design === 'B') {
        // Whitewash with brick-red bands; a few weathering streaks.
        const band = Math.floor((q - z0) / 13) % 2 === 1;
        const ramp = band ? BRICK : WASH;
        const streak =
          !band && hash(Math.round(u * 1.3), 7) < 0.12 && (q - z0) % 13 > 5;
        return ramp[Math.max(1, l + 1 - (streak ? 1 : 0))];
      }
      // C: fieldstone, irregular stones of several sizes, mossy at the foot.
      const row = Math.floor(
          (q - z0) / 4.5 + hash(Math.floor(phi * 4), 1) * 0.6,
        ),
        f = phi * (2.6 + hash(row, 2) * 1.6) + row * 0.37,
        cell = hash(Math.floor(f), row);
      if (Math.abs(f - Math.round(f)) < 0.08) return ROCK[1];
      if (((q - z0) / 4.5 + hash(Math.floor(phi * 4), 1) * 0.6) % 1 < 0.17)
        return ROCK[1];
      if (q - z0 < 5 && cell < 0.35) return l > 1 ? 216 : 215;
      return ROCK[
        Math.max(
          2,
          Math.min(5, l + 2 + (cell < 0.25 ? -1 : cell > 0.8 ? 1 : 0)),
        )
      ];
    },
    design === 'A' ? STONE[0] : design === 'B' ? WASH[0] : ROCK[0],
  );

  // ---- door, recessed, under an arch, with a stone surround
  {
    const dw = design === 'C' ? 8 : 10,
      dh = design === 'C' ? 20 : 23,
      front = cy - z0 + Math.round(rad(z0) * DEPTH),
      top = front - dh;
    const frame =
      design === 'B' ? STONE : design === 'A' ? STONE : ROCK.slice(1);
    // Surround: lit on the left, shaded on the right, round-headed.
    for (let v = top - 3; v < front; v++) {
      const arch =
        v < top + 2
          ? Math.round(Math.sqrt(Math.max(0, 9 - (top + 2 - v) ** 2)) * 1.6)
          : dw / 2 + 2;
      r(x - arch, v, arch * 2, 1, frame[3]);
      r(x - arch, v, 1, 1, frame[4]);
      r(x + arch - 1, v, 1, 1, frame[1]);
    }
    // The opening: dark recess, inner jamb shaded on the left (light from
    // the upper left falls on the right reveal), a door leaf set back.
    for (let v = top; v < front; v++) {
      const half =
        v < top + 2
          ? Math.round(
              Math.sqrt(Math.max(0, 4 - (top + 2 - v) ** 2)) * (dw / 4),
            )
          : dw / 2;
      r(x - half, v, half * 2, 1, 261);
      if (v > top + 1) {
        const leaf = design === 'B' ? [343, 344, 345] : TIMBER;
        r(x - half + 2, v, half * 2 - 3, 1, leaf[1]);
        r(x - half + 2, v, 1, 1, leaf[0]);
        if ((v - top) % 6 === 0) r(x - half + 2, v, half * 2 - 3, 1, leaf[0]);
        r(x + half - 2, v, 1, 1, leaf[2]);
      }
    }
    r(x + dw / 2 - 4, front - dh / 2, 1, 2, 297);
    // Threshold stone.
    r(x - dw / 2 - 2, front, dw + 4, 2, frame[3]);
    r(x - dw / 2 - 2, front + 2, dw + 4, 1, frame[0]);
    // Steps down to the ground, each with its top showing.
    if (parts.stairs && z0 > 2) {
      for (let k = 0; k < Math.ceil(z0 / 3); k++) {
        const v = front + 3 + k * 3,
          w = dw + 6 + k * 3;
        r(x - w / 2, v, w, 3, frame[2]);
        r(x - w / 2, v, w, 1, frame[4]);
        r(x - w / 2, v + 3, w, 1, frame[0]);
      }
    }
  }
  // ---- windows: narrow, deep slits up the tower, sills catching light
  for (const q of design === 'C' ? [z0 + 26] : [z0 + 34, z0 + 52]) {
    const yy = Math.round(cy - q + rad(q) * DEPTH) - 1,
      u = -2;
    r(x + u - 1, yy - 7, 5, 9, design === 'B' ? WASH[0] : STONE[0]);
    r(x + u, yy - 6, 3, 7, GLASS[0]);
    r(x + u, yy - 6, 1, 7, 261);
    r(x + u + 1, yy - 5, 1, 2, night > 0.3 && parts.lit ? GLOW : GLASS[1]);
    r(x + u - 1, yy + 1, 5, 1, design === 'B' ? WASH[4] : STONE[4]);
  }

  // ---- gallery, lantern and roof
  if (!parts.optic) {
    // Unfinished: rough top course and a timber scaffold.
    arc(r, x, cy, z1, S.top, true, STONE[0]);
    disc(r, x, cy, z1, S.top, () => STONE[1]);
    for (const u of [-S.top - 2, S.top + 1])
      r(x + u, cy - z1 - 12, 1, 14, TIMBER[1]);
    r(x - S.top - 2, cy - z1 - 12, S.top * 2 + 4, 1, TIMBER[2]);
    return;
  }
  const deckR = S.top + 4.5,
    deck = z1 + 3;
  if (design === 'C') {
    // A plank deck on brackets.
    revolve(
      r,
      x,
      cy,
      z1,
      deck,
      () => deckR,
      (u, q, l) => TIMBER[Math.min(4, l + 1)],
      TIMBER[0],
    );
    disc(r, x, cy, deck, deckR, (u) =>
      (u + 40) % 4 === 0 ? TIMBER[0] : u < 0 ? TIMBER[3] : TIMBER[2],
    );
  } else {
    // Corbels under a stone or iron deck.
    for (let k = -3; k <= 3; k++) {
      const u = Math.round(Math.sin(k * 0.42) * (S.top + 1)),
        yy = Math.round(cy - z1 + Math.cos(k * 0.42) * (S.top + 1) * DEPTH);
      r(x + u - 1, yy - 2, 3, 4, STONE[k < 0 ? 3 : 1]);
      r(x + u - 1, yy + 1, 3, 1, STONE[0]);
    }
    const ramp = design === 'A' ? IRON : STONE;
    revolve(
      r,
      x,
      cy,
      z1,
      deck,
      () => deckR,
      (u, q, l) => ramp[Math.min(ramp.length - 1, l + 1)],
      ramp[0],
    );
    disc(r, x, cy, deck, deckR, (u, v) =>
      Math.hypot(u, v / DEPTH) > deckR - 1.5 ? ramp[2] : ramp[1],
    );
  }
  // Back half of the railing, then the lantern, then the front half.
  const railR = deckR - 0.5,
    railH = 6;
  const railColour = design === 'C' ? TIMBER[1] : IRON[1];
  arc(r, x, cy, deck + railH, railR, false, railColour);
  for (let k = -6; k <= 6; k++) {
    const u = Math.round(Math.sin(k * 0.48) * railR),
      yy = Math.round(cy - deck - Math.cos(k * 0.48) * railR * DEPTH);
    r(x + u, yy - railH, 1, railH, railColour);
  }
  const lampR = S.top - 1,
    lamp0 = deck,
    lamp1 = deck + (design === 'C' ? 12 : 14);
  if (design === 'C') {
    // An eight-sided timber lamp house with a window in each face.
    revolve(
      r,
      x,
      cy,
      lamp0,
      lamp1,
      () => lampR,
      (u, q, l, phi) => {
        const facet = Math.round(phi / (Math.PI / 4)),
          fl = level(Math.sin(facet * (Math.PI / 4)));
        const edge = Math.abs(phi - facet * (Math.PI / 4)) > 0.34;
        if (edge || q - lamp0 < 2 || lamp1 - q < 2)
          return TIMBER[Math.min(4, fl + 1)];
        return night > 0.3 && parts.lit
          ? fl > 1
            ? CORE
            : GLOW
          : GLASS[Math.min(2, fl)];
      },
      TIMBER[0],
    );
  } else {
    // Glass lantern: iron mullions round a lit or reflecting glass drum.
    revolve(
      r,
      x,
      cy,
      lamp0,
      lamp1,
      () => lampR,
      (u, q, l, phi) => {
        if (q - lamp0 < 2.5)
          return design === 'A' ? IRON[l > 1 ? 2 : 1] : WASH[Math.max(1, l)];
        if (lamp1 - q < 1.2) return IRON[0];
        const mull = Math.abs(((((phi / 0.52) % 1) + 1) % 1) - 0.5) > 0.42;
        if (mull) return IRON[l > 2 ? 2 : 1];
        if (night > 0.3 && parts.lit)
          return Math.abs(u) < 2.5 && q - lamp0 > 5 && lamp1 - q > 3
            ? CORE
            : GLOW;
        return GLASS[Math.min(2, l)];
      },
      IRON[0],
    );
    // The lamp's brass base seen through the glass.
    if (!(night > 0.3 && parts.lit)) {
      r(x - 2, Math.round(cy - lamp0 - 6 + lampR * DEPTH), 4, 3, 296);
      r(x - 1, Math.round(cy - lamp0 - 9 + lampR * DEPTH), 2, 3, 298);
    }
  }
  // Roof: a copper dome (A), a red dome (B) or a shingled cone (C).
  const roofR = lampR + 1.5,
    roofH = design === 'C' ? 12 : 9;
  revolve(
    r,
    x,
    cy,
    lamp1,
    lamp1 + roofH,
    design === 'C'
      ? (q) => Math.max(0.6, (roofR + 2.5) * (1 - (q - lamp1) / roofH))
      : (q) =>
          roofR * Math.sqrt(Math.max(0.02, 1 - ((q - lamp1) / roofH) ** 2)),
    (u, q, l, phi) => {
      if (design === 'C') {
        const row = Math.floor((q - lamp1) / 2.5);
        if ((q - lamp1) % 2.5 < 0.7) return TIMBER[0];
        const f = phi / 0.5 + (row % 2) * 0.5;
        if (Math.abs(f - Math.round(f)) < 0.08) return TIMBER[0];
        return TIMBER[Math.min(4, l + 1)];
      }
      if (design === 'A') {
        const seam = Math.abs(((((phi / 0.4) % 1) + 1) % 1) - 0.5) > 0.44;
        return seam ? COPPER[0] : COPPER[Math.min(2, l)];
      }
      return [342, 343, 344, 345][Math.min(3, l)];
    },
    design === 'A' ? COPPER[0] : design === 'B' ? 342 : TIMBER[0],
  );
  // Drip rim at the foot of the roof.
  arc(r, x, cy, lamp1, roofR + 0.5, true, design === 'C' ? TIMBER[0] : IRON[0]);
  // Vent ball and lightning rod.
  const peak = Math.round(cy - lamp1 - roofH);
  r(x - 1, peak - 3, 3, 3, IRON[1]);
  r(x - 1, peak - 3, 1, 1, IRON[3]);
  r(x, peak - 8, 1, 5, IRON[0]);
  // Front half of the railing over the lantern's foot.
  for (let k = -6; k <= 6; k++) {
    const u = Math.round(Math.sin(k * 0.48) * railR),
      yy = Math.round(cy - deck + Math.cos(k * 0.48) * railR * DEPTH);
    r(x + u, yy - railH, 1, railH, railColour);
  }
  arc(r, x, cy, deck + railH, railR, true, railColour);
  arc(r, x, cy, deck + railH - 3, railR, true, railColour, 2);
  arc(
    r,
    x,
    cy,
    deck + railH + 1,
    railR,
    true,
    design === 'C' ? TIMBER[3] : IRON[3],
    3,
  );
}

/**
 * The low terrace wall the 'wall' quest builds: a curved, coped retaining
 * wall in front of the footing, open where the path comes in.
 */
export function terraceWall(
  r: Paint,
  x: number,
  cy: number,
  design: LighthouseDesign,
) {
  const S = LIGHT_SPEC[design],
    R = S.plinth + 13,
    H = 5,
    ramp = design === 'C' ? ROCK.slice(1) : STONE;
  for (let u = -R; u <= R; u++) {
    if (Math.abs(u) < 8) continue;
    const front = Math.round(
      cy + DEPTH * Math.sqrt(Math.max(0, R * R - u * u)),
    );
    if (front < cy + 2) continue;
    const nx = u / R,
      l = level(nx * 0.8);
    for (let j = 0; j < H; j++) {
      const course = j === 2,
        joint = (u + (j < 2 ? 0 : 3) + 40) % 6 === 0;
      r(
        x + u,
        front - j,
        1,
        1,
        course || joint ? ramp[1] : ramp[Math.max(1, l + 1)],
      );
    }
    // Coping stones, lit on top.
    r(x + u, front - H - 1, 1, 2, ramp[Math.min(4, l + 2)]);
    r(x + u, front - H - 2, 1, 1, ramp[0]);
    r(x + u, front + 1, 1, 1, SHADOW);
    r(x + u, front + 2, 1, 1, SHADOW);
  }
  // Rounded end stones either side of the opening.
  for (const s of [-1, 1]) {
    const u = s * 8,
      front = Math.round(cy + DEPTH * Math.sqrt(R * R - u * u));
    r(x + u - (s < 0 ? 3 : 0), front - H - 2, 4, H + 2, ramp[0]);
    r(x + u - (s < 0 ? 2 : -1), front - H - 1, 2, H, ramp[s < 0 ? 4 : 2]);
  }
}

/**
 * The lamp's light after dark, drawn over the scene: a warm halo stepped in
 * three rings round the lantern and one narrow beam turning slowly. Nothing
 * by day; nothing lies across the grass.
 */
export function lighthouseLight(
  r: Paint,
  ctx: CanvasRenderingContext2D,
  x: number,
  cy: number,
  design: LighthouseDesign,
  t: number,
  night: number,
) {
  if (night < 0.05) return;
  const S = LIGHT_SPEC[design],
    lz = (design === 'C' ? S.tower + 3 : S.tower + 3) + 7,
    ly = Math.round(cy - lz);
  const turn = t * 0.8,
    toward = Math.sin(turn); // 1: beam swings towards the viewer
  const flare = Math.max(0, toward) ** 4;
  // The lantern glass glows from inside; the frame stays dark.
  const deck = S.tower + 3,
    lampR = S.top - 1,
    lamp1 = deck + (design === 'C' ? 12 : 14);
  ctx.globalAlpha = Math.min(1, night * 1.3);
  revolve(
    r,
    x,
    cy,
    deck + 2.5,
    lamp1 - 1.2,
    () => lampR,
    (u, q, l, phi) => {
      const frame =
        design === 'C'
          ? Math.abs(phi - Math.round(phi / (Math.PI / 4)) * (Math.PI / 4)) >
            0.34
          : Math.abs(((((phi / 0.52) % 1) + 1) % 1) - 0.5) > 0.42;
      if (frame) return -1;
      return Math.abs(u) < 2.5 && q - deck > 5 && lamp1 - q > 3 ? CORE : GLOW;
    },
  );
  const ring = (rad: number, alpha: number, n: number) => {
    ctx.globalAlpha = alpha;
    for (let j = -rad; j <= rad; j++) {
      const w = Math.round(Math.sqrt(rad * rad - j * j));
      r(x - w, ly + j, w * 2 + 1, 1, n);
    }
  };
  ring(22 + Math.round(flare * 8), 0.06 * night, GLOW);
  ring(14 + Math.round(flare * 5), 0.1 * night, GLOW);
  ring(8, (0.16 + flare * 0.2) * night, GLOW);
  // The beam: a thin ray out from the lantern glass, widening and fading in
  // four steps, foreshortened as it swings towards or away from the viewer.
  const dx = Math.cos(turn),
    dy = Math.sin(turn) * DEPTH,
    len = 92 * Math.hypot(dx, dy),
    ux = dx / Math.hypot(dx, dy),
    uy = dy / Math.hypot(dx, dy);
  if (toward > -0.6) {
    // Each pixel of the beam is lit once, at the strength of its step.
    const steps = [0.3, 0.2, 0.12, 0.06],
      lit = new Map<number, number>();
    for (let k = 0; k < len; k++) {
      const f = k / len,
        seg = Math.min(3, Math.floor(f * 4)),
        w = Math.floor(f * 6);
      const px = Math.round(x + ux * (S.top + k)),
        py = Math.round(ly + uy * (S.top + k));
      for (let d = -w; d <= w; d++) {
        const qx = Math.round(px - uy * d),
          qy = Math.round(py + ux * d),
          key = qx * 4096 + qy;
        if (!lit.has(key) || (lit.get(key) as number) > seg) lit.set(key, seg);
      }
    }
    for (const [key, seg] of lit) {
      ctx.globalAlpha = steps[seg] * night;
      const m = ((key % 4096) + 4096) % 4096,
        qy = m > 2048 ? m - 4096 : m,
        qx = (key - qy) / 4096;
      r(qx, qy, 1, 1, GLOW);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * Where the lighthouse is solid on the ground, as thin rectangles tracing
 * its drawn footing: the plinth ellipse, and the curved terrace wall (with
 * its gap at the front, where the path comes in) once it is built.
 */
export function lighthouseFootprint(
  x: number,
  y: number,
  design: LighthouseDesign,
  wall: boolean,
) {
  const S = LIGHT_SPEC[design],
    out: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const rx = S.plinth - 1,
    ry = rx * DEPTH;
  for (let v = -Math.floor(ry); v < Math.ceil(ry); v++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - ((v + 0.5) / ry) ** 2));
    out.push({ x0: x - w, x1: x + w, y0: y + v, y1: y + v + 1 });
  }
  if (wall) {
    const R = S.plinth + 13;
    for (let a = 0; a < Math.PI * 2; a += 0.09) {
      const u = Math.cos(a) * R,
        v = Math.sin(a) * R * DEPTH;
      if (v > 0 && Math.abs(u) < 9) continue;
      out.push({ x0: x + u - 2, x1: x + u + 2, y0: y + v - 1, y1: y + v + 2 });
    }
  }
  return out;
}
