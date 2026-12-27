// The building kit of the art round.
//
// The first lab went straight from parameters to boxes with colours. Here a
// building is first described as a SPEC: wall blocks with their materials
// (and an upper storey of another material), a roof (gable or lean-to, its
// rise, eaves, rakes and thickness), openings on named walls, a foundation,
// corner boards, a porch deck with rails and steps, chimneys and an annex.
// The spec can face any of the four directions. Then three renderers draw
// it in their own way: A and C turn it into 3D solids (toSolids, below), B
// paints it as hand-drawn layered pixel art (paintB.ts). Collision, raised
// floors and depth sorting come from the spec, so all three agree on them.
import {
  h2,
  plane,
  slab,
  zAt,
  type Floor,
  type Mat,
  type Out,
  type Plane,
  type Rect,
  type Solid,
  type V3,
} from '@/lib/islandProjection';
import type { BaseKey } from './palette';
import {
  ashlarMat,
  boardsMat,
  brickMat,
  deckMat,
  fieldStoneMat,
  firewoodMat,
  flowersMat,
  halfTimberMat,
  lapMat,
  logsMat,
  plinthMat,
  ridgeMat,
  shingleMat,
  slatsMat,
  SOLID,
  trimMat,
  withOpen,
  type OpenPaint,
  type Weather,
} from './materials';
import { R } from './palette';
import {
  handDeck,
  handFirewood,
  handPost,
  handRidge,
  handRoof,
  handStone,
  handTrim,
  handWall,
} from './handmats';

export type Side = 'S' | 'E' | 'N' | 'W';
export const SIDES: Side[] = ['S', 'E', 'N', 'W'];

export const WALLS = [
  'boards',
  'lap',
  'logs',
  'fieldstone',
  'ashlar',
  'halftimber',
  'brick',
] as const;
export type WallKind = (typeof WALLS)[number];
export const ROOF_KINDS = ['shingle', 'slate', 'shake'] as const;

export const PLANS = [
  'long',
  'ell',
  'hip',
  'shop',
  'lodge',
  'classic',
] as const;
export type KitParams = {
  plan: string; // PLANS: which massing (see planSpec)
  ridgeAt: number; // 0..1: where the ridge stands across the span
  hip: number; // hip roofs: how far the hip ends run in (0..1)
  wingW: number; // wing, bay, shed or dormer width
  wingD: number; // how far it stands out in front of the main wall
  wingH: number; // its wall height
  wingRise: number; // its roof rise
  wingSide: number; // 1 left, 2 right
  frontOver: number; // the roof running on over the front porch (lodge)
  facing: number; // 0 south (toward you), 1 east, 2 north, 3 west
  scale: number;
  width: number;
  depth: number;
  wallH: number;
  plinth: number; // stone foundation height
  plinthTone: string;
  wall: string; // WALLS
  wallTone: string;
  upperFrom: number; // height where the upper storey's material starts (0 = none)
  upperWall: string;
  upperTone: string;
  corners: number; // 0/1 corner boards (log ends on log walls)
  roofAxis: number; // 0 ridge left-right, 1 ridge front-back (gable faces you)
  rise: number;
  eave: number; // overhang at the eaves
  rake: number; // overhang at the gable ends
  thick: number; // roof thickness (fascia)
  roofKind: string; // ROOF_KINDS
  roofTone: string;
  course: number; // shingle course height
  rakeCourses: number; // art correction: courses parallel to the rake on end-on slopes
  moss: number;
  doorW: number;
  doorH: number;
  doorAt: number; // 0..1 along the front
  doorColor: string;
  doorGlass: number;
  windows: number;
  winW: number;
  winH: number;
  winZ: number;
  winRound: number; // 0 square, 1 round
  shutters: number;
  shutterColor: string;
  flowerBox: number;
  curtains: number;
  gableWin: number;
  sideWin: number;
  deckDepth: number;
  deckH: number;
  deckSpan: number; // 0 around the door, 1 the whole front
  deckW: number;
  rail: number;
  porchRoof: number;
  steps: number;
  chimAt: number; // 0..1 along the ridge, < 0 none
  chimH: number;
  chimW: number;
  chimTone: string;
  annexSide: number; // 0 none, 1 left, 2 right
  annexW: number;
  annexH: number;
  annexDepth: number; // share of the depth
  annexOpen: number; // 1 open woodshed full of firewood
  grime: number;
  seed: number;
  contact: number;
};

// --------------------------------------------------------------------------
// The spec

export type RoofSpec = {
  kind: 'gable' | 'shed' | 'hip';
  axis: 'x' | 'y'; // gable ridge direction
  down: Side; // shed: the low side
  rise: number;
  eave: number;
  rake: number;
  thick: number;
  mat: string;
  tone: BaseKey;
  course: number;
  rakeCourses: boolean;
  ridgeAt?: number; // 0..1 across the span: where the ridge stands (0.5 = middle)
  hip?: number; // hip roofs: share of the half span the hip ends run in
  front?: number; // extra overhang on the south end (a deep front gable)
};
export type Block = {
  id: string;
  r: Rect;
  h: number; // wall top
  plinth: number;
  plinthTone: BaseKey;
  wall: WallKind;
  tone: BaseKey;
  upper: number;
  upperWall: WallKind;
  upperTone: BaseKey;
  corners: boolean;
  roof: RoofSpec;
  open: Side | null; // an open front (woodshed)
  noRidge?: boolean;
};
export type Open = {
  side: Side;
  px: number;
  py: number; // a point on the wall: its centre along the wall
  z: number;
  w: number;
  h: number;
  kind: 'door' | 'window' | 'round';
  color: BaseKey;
  shutters: BaseKey | null;
  box: boolean;
  curtain: boolean;
  glazed: boolean;
};
export type Spec = {
  blocks: Block[];
  opens: Open[];
  chimneys: { r: Rect; z0: number; z1: number; tone: BaseKey }[];
  deck: {
    r: Rect;
    h: number;
    rail: Side[];
    roof: boolean;
    tone: BaseKey;
  } | null;
  steps: { r: Rect; side: Side; n: number; h: number; tone: BaseKey } | null;
  door: [number, number]; // the foot of the way in, in front of the door
  posts?: {
    x: number;
    y: number;
    z0: number;
    z1: number;
    w: number;
    tone: BaseKey;
  }[];
  weather: Weather;
  contact: number;
};

const K = (s: string, d: BaseKey): BaseKey =>
  s in R_KEYS ? (s as BaseKey) : d;
const R_KEYS: Record<string, 1> = {};
for (const k of [
  'roofRed',
  'roofTeal',
  'roofBrown',
  'roofSlate',
  'roofMoss',
  'woodWarm',
  'woodHoney',
  'woodGrey',
  'woodDark',
  'stone',
  'stoneWarm',
  'cobble',
  'mortar',
  'plaster',
  'brick',
  'sage',
  'green',
  'red',
  'blue',
  'cream',
  'white',
])
  R_KEYS[k] = 1;
const wallKind = (s: string): WallKind =>
  (WALLS as readonly string[]).includes(s) ? (s as WallKind) : 'boards';

/** Describe the building (facing south) from its parameters. */
export function makeSpec(b: KitParams, global = 1): Spec {
  if (b.plan && b.plan !== 'classic') return planSpec(b, b.scale * global);
  const s = b.scale * global;
  const W = b.width * s,
    D = b.depth * s,
    H = b.wallH * s;
  const roof: RoofSpec = {
    kind: 'gable',
    axis: b.roofAxis >= 1 ? 'y' : 'x',
    down: 'S',
    rise: b.rise * s,
    eave: b.eave * s,
    rake: b.rake * s,
    thick: Math.max(1, b.thick * s),
    mat: b.roofKind,
    tone: K(b.roofTone, 'roofRed'),
    course: Math.max(3, b.course * s),
    rakeCourses: b.rakeCourses >= 1,
  };
  const main: Block = {
    id: 'main',
    r: [-W / 2, -D, W / 2, 0],
    h: H,
    plinth: b.plinth * s,
    plinthTone: K(b.plinthTone, 'stone'),
    wall: wallKind(b.wall),
    tone: K(b.wallTone, 'woodWarm'),
    upper: b.upperFrom > 0 ? b.upperFrom * s : 0,
    upperWall: wallKind(b.upperWall),
    upperTone: K(b.upperTone, 'plaster'),
    corners: b.corners >= 1,
    roof,
    open: null,
  };
  const blocks = [main];
  let left = -W / 2,
    right = W / 2;
  if (b.annexSide >= 1) {
    const aw = b.annexW * s,
      ad = D * b.annexDepth;
    const onLeft = b.annexSide < 2;
    const r: Rect = onLeft
      ? [-W / 2 - aw, -ad, -W / 2, 0]
      : [W / 2, -ad, W / 2 + aw, 0];
    if (onLeft) left -= aw;
    else right += aw;
    blocks.push({
      ...main,
      id: 'annex',
      r,
      h: b.annexH * s,
      upper: 0,
      corners: true,
      roof: {
        ...roof,
        kind: 'shed',
        down: 'S',
        rise: Math.min(H - b.annexH * s + roof.thick, ad * 0.55),
        eave: roof.eave * 0.8,
        rake: Math.min(roof.rake, 3 * s),
      },
      open: b.annexOpen >= 1 ? 'S' : null,
    });
  }
  // Openings on the front.
  const dw = b.doorW * s,
    dh = b.doorH * s;
  const deckH = b.deckDepth > 0 ? b.deckH * s : 0;
  const dx = -W / 2 + W * b.doorAt;
  const color = K(b.doorColor, 'woodWarm');
  const sh = b.shutters >= 1 ? K(b.shutterColor, 'sage') : null;
  const opens: Open[] = [
    {
      side: 'S',
      px: dx,
      py: 0,
      z: Math.max(deckH, main.plinth),
      w: dw,
      h: dh,
      kind: 'door',
      color,
      shutters: null,
      box: false,
      curtain: false,
      glazed: b.doorGlass >= 1,
    },
  ];
  const ww = b.winW * s,
    wh = b.winRound >= 1 ? b.winW * s : b.winH * s,
    wz = b.winZ * s + Math.max(deckH, main.plinth);
  const win = (side: Side, px: number, py: number): Open => ({
    side,
    px,
    py,
    z: wz,
    w: ww,
    h: wh,
    kind: b.winRound >= 1 ? 'round' : 'window',
    color,
    shutters: b.winRound >= 1 ? null : sh,
    box: b.flowerBox >= 1 && b.winRound < 1,
    curtain: b.curtains >= 1,
    glazed: false,
  });
  // Windows go in the widest free stretches beside the door.
  const free: [number, number][] = [
    [-W / 2, dx - dw / 2],
    [dx + dw / 2, W / 2],
  ];
  const n = Math.round(b.windows);
  const slots: number[] = [];
  if (n === 1) {
    const [a, c] =
      free[0][1] - free[0][0] >= free[1][1] - free[1][0] ? free[0] : free[1];
    slots.push((a + c) / 2);
  } else if (n >= 2) {
    for (const [a, c] of free) {
      const k = n >= 4 ? 2 : 1;
      for (let i = 0; i < k; i++) slots.push(a + ((c - a) * (i + 1)) / (k + 1));
    }
  }
  for (const x of slots)
    if (Math.abs(x - dx) > dw / 2 + ww / 2 + 3 * s) opens.push(win('S', x, 0));
  if (b.sideWin >= 1) {
    opens.push(
      win('E', W / 2, -D / 2),
      win('W', -W / 2, -D / 2),
      win('N', 0, -D),
    );
  }
  if (b.gableWin >= 1) {
    const gz = H + roof.rise * 0.32;
    const g = (side: Side, px: number, py: number): Open => ({
      ...win(side, px, py),
      kind: 'round',
      z: gz,
      w: 9 * s,
      h: 9 * s,
      shutters: null,
      box: false,
      curtain: false,
    });
    if (roof.axis === 'y') opens.push(g('S', 0, 0), g('N', 0, -D));
    else opens.push(g('E', W / 2, -D / 2), g('W', -W / 2, -D / 2));
  }
  // Annex window (walled sheds only).
  if (blocks[1] && !blocks[1].open) {
    const a = blocks[1].r;
    opens.push({
      ...win('S', (a[0] + a[2]) / 2, 0),
      shutters: null,
      box: false,
      z: wz * 0.8,
    });
  }
  // Chimney.
  const chimneys: Spec['chimneys'] = [];
  if (b.chimAt >= 0) {
    const cw = b.chimW * s;
    const along = roof.axis === 'x';
    const cx = along ? -W / 2 + W * b.chimAt : -W / 4;
    const cy = along ? -D * 0.42 : -D + D * b.chimAt;
    chimneys.push({
      r: [cx - cw / 2, cy - cw * 0.8, cx + cw / 2, cy + cw * 0.2],
      z0: main.plinth,
      z1: H + roof.rise + b.chimH * s,
      tone: K(b.chimTone, 'stone'),
    });
  }
  // Porch deck and steps.
  let deck: Spec['deck'] = null,
    steps: Spec['steps'] = null;
  const pd = b.deckDepth * s;
  const sw = dw + 8 * s;
  const run = 5 * s;
  const ns = deckH > 0 ? Math.round(b.steps) : 0;
  if (pd > 0) {
    const r: Rect =
      b.deckSpan >= 1
        ? [left, 0, right, pd]
        : [dx - (b.deckW * s) / 2, 0, dx + (b.deckW * s) / 2, pd];
    deck = {
      r,
      h: deckH,
      rail: b.rail >= 1 ? ['S', 'E', 'W'] : [],
      roof: b.porchRoof >= 1,
      tone:
        K(b.wallTone, 'woodWarm') === 'woodHoney' ? 'woodWarm' : 'woodHoney',
    };
    if (ns > 0)
      steps = {
        r: [dx - sw / 2, pd, dx + sw / 2, pd + ns * run],
        side: 'S',
        n: ns,
        h: deckH,
        tone: deck.tone,
      };
  }
  const front = pd + ns * run;
  return {
    blocks,
    opens,
    chimneys,
    deck,
    steps,
    door: [dx, front + 2],
    weather: { grime: b.grime, moss: b.moss, seed: b.seed },
    contact: b.contact,
  };
}

// --------------------------------------------------------------------------
// Massings of the second art round. Each plan puts blocks together in its
// own way (a long side-gabled house, an L with a cross gable, a hipped
// cottage with an entrance bay, a hipped workshop with a wall dormer and a
// forge shed, a log lodge whose roof runs on over its porch), so the
// buildings differ in shape, not only in texture.

// A chimney stands between the ridge and the eave, so its stack shows
// rising out of the front slope.
const frontChim = (D: number, at: number) => -D * (1 - (at || 0.5)) * 0.62;

function planSpec(b: KitParams, s: number): Spec {
  const W = b.width * s,
    D = b.depth * s,
    H = b.wallH * s;
  const rf: RoofSpec = {
    kind: b.hip > 0 ? 'hip' : 'gable',
    axis: b.roofAxis >= 1 ? 'y' : 'x',
    down: 'S',
    rise: b.rise * s,
    eave: b.eave * s,
    rake: b.rake * s,
    thick: Math.max(1, b.thick * s),
    mat: b.roofKind,
    tone: K(b.roofTone, 'roofRed'),
    course: Math.max(3, b.course * s),
    rakeCourses: b.rakeCourses >= 1,
    ridgeAt: b.ridgeAt,
    hip: b.hip,
  };
  const block = (
    id: string,
    r: Rect,
    h: number,
    roof: RoofSpec,
    more: Partial<Block> = {},
  ): Block => ({
    id,
    r,
    h,
    plinth: b.plinth * s,
    plinthTone: K(b.plinthTone, 'stone'),
    wall: wallKind(b.wall),
    tone: K(b.wallTone, 'woodWarm'),
    upper: b.upperFrom > 0 ? b.upperFrom * s : 0,
    upperWall: wallKind(b.upperWall),
    upperTone: K(b.upperTone, 'plaster'),
    corners: b.corners >= 1,
    roof,
    open: null,
    ...more,
  });
  const color = K(b.doorColor, 'woodWarm');
  const shut = b.shutters >= 1 ? K(b.shutterColor, 'sage') : null;
  const dw = b.doorW * s,
    dh = b.doorH * s;
  const ww = b.winW * s,
    wh = b.winH * s;
  const door = (
    side: Side,
    px: number,
    py: number,
    z: number,
    more: Partial<Open> = {},
  ): Open => ({
    side,
    px,
    py,
    z,
    w: dw,
    h: dh,
    kind: 'door',
    color,
    shutters: null,
    box: false,
    curtain: false,
    glazed: b.doorGlass >= 1,
    ...more,
  });
  const win = (
    side: Side,
    px: number,
    py: number,
    z: number,
    more: Partial<Open> = {},
  ): Open => ({
    side,
    px,
    py,
    z,
    w: ww,
    h: wh,
    kind: 'window',
    color,
    shutters: shut,
    box: b.flowerBox >= 1,
    curtain: b.curtains >= 1,
    glazed: false,
    ...more,
  });
  const round = (
    side: Side,
    px: number,
    py: number,
    z: number,
    d = 9 * s,
  ): Open =>
    win(side, px, py, z, {
      kind: 'round',
      w: d,
      h: d,
      shutters: null,
      box: false,
      curtain: false,
    });
  const chim = (
    x: number,
    y: number,
    z1: number,
    cw = b.chimW * s,
  ): Spec['chimneys'][number] => ({
    r: [x - cw / 2, y - cw * 0.45, x + cw / 2, y + cw * 0.45],
    z0: 0,
    z1,
    tone: K(b.chimTone, 'stone'),
  });
  const deckTone: BaseKey =
    K(b.wallTone, 'woodWarm') === 'woodHoney' ? 'woodWarm' : 'woodHoney';
  const plinth = b.plinth * s;
  const blocks: Block[] = [];
  const opens: Open[] = [];
  const chimneys: Spec['chimneys'] = [];
  const posts: NonNullable<Spec['posts']> = [];
  let deck: Spec['deck'] = null,
    steps: Spec['steps'] = null;
  let doorAt: [number, number] = [0, 2];
  const right = b.wingSide >= 2;
  const wz = (z0: number) => z0 + b.winZ * s;
  // Porch deck with steps in front of a door at (dx, y).
  const porch = (r: Rect, h: number, dx: number, rail: Side[]) => {
    deck = { r, h, rail, roof: false, tone: deckTone };
    const run = 5 * s,
      n = h > 0 && b.steps >= 1 ? Math.max(1, Math.round(h / (3 * s))) : 0;
    if (n)
      steps = {
        r: [dx - dw / 2 - 4 * s, r[3], dx + dw / 2 + 4 * s, r[3] + n * run],
        side: 'S',
        n,
        h,
        tone: deckTone,
      };
    doorAt = [dx, r[3] + n * run + 2];
  };
  switch (b.plan) {
    case 'long': {
      // A long, low house under one side-gabled roof; an open woodshed
      // leans on one end, a stone chimney stands outside the other.
      blocks.push(block('main', [-W / 2, -D, W / 2, 0], H, rf));
      const aw = b.wingW * s,
        ad = D * 0.72,
        ah = b.wingH * s;
      const ar: Rect = right
        ? [W / 2, -ad, W / 2 + aw, 0]
        : [-W / 2 - aw, -ad, -W / 2, 0];
      blocks.push(
        block(
          'shed',
          ar,
          ah,
          {
            ...rf,
            kind: 'shed',
            down: 'S',
            rise: Math.min(H - ah, ad * 0.5),
            eave: rf.eave * 0.8,
            rake: 2 * s,
            hip: 0,
          },
          { open: 'S', upper: 0, corners: true },
        ),
      );
      const dx = -W / 2 + W * b.doorAt;
      const dz = Math.max(plinth, b.deckH * s);
      opens.push(door('S', dx, 0, dz));
      const n = Math.max(0, Math.round(b.windows));
      const spots =
        n >= 2
          ? [(-W / 2 + dx - dw / 2) / 2, (dx + dw / 2 + W / 2) / 2]
          : n
            ? [(dx + dw / 2 + W / 2) / 2]
            : [];
      if (n >= 3) spots.push(-W / 2 + 12 * s);
      for (const x of spots) opens.push(win('S', x, 0, wz(dz)));
      opens.push(
        win('E', W / 2, -D / 2, wz(dz), { box: false }),
        win('W', -W / 2, -D / 2, wz(dz), { box: false }),
      );
      const cx = right ? -W / 2 + 12 * s : W / 2 - 12 * s;
      if (b.chimAt >= 0)
        chimneys.push(
          chim(cx, frontChim(D, b.ridgeAt), H + b.rise * s + b.chimH * s),
        );
      if (b.deckDepth > 0)
        porch(
          [-W / 2, 0, W / 2, b.deckDepth * s],
          b.deckH * s,
          dx,
          b.rail >= 1 ? ['S'] : [],
        );
      else doorAt = [dx, 4];
      break;
    }
    case 'ell': {
      // An L: a side-gabled range and a front-gabled wing standing out in
      // front of it; the door sits in the corner between them.
      const ww2 = b.wingW * s,
        wd = b.wingD * s;
      blocks.push(
        block('main', [-W / 2, -D, W / 2, 0], H, {
          ...rf,
          kind: 'gable',
          hip: 0,
        }),
      );
      const wr: Rect = right
        ? [W / 2 - ww2, -D * 0.7, W / 2 + 3 * s, wd]
        : [-W / 2 - 3 * s, -D * 0.7, -W / 2 + ww2, wd];
      blocks.push(
        block('wing', wr, b.wingH * s, {
          ...rf,
          kind: 'gable',
          axis: 'y',
          rise: b.wingRise * s,
          ridgeAt: 0.5,
          hip: 0,
        }),
      );
      const free: [number, number] = right
        ? [-W / 2, W / 2 - ww2]
        : [-W / 2 + ww2, W / 2];
      const dx = free[0] + (free[1] - free[0]) * b.doorAt;
      const dz = Math.max(plinth, b.deckH * s);
      opens.push(door('S', dx, 0, dz));
      const wx = right
        ? (free[0] + dx - dw / 2) / 2
        : (dx + dw / 2 + free[1]) / 2;
      opens.push(win('S', wx, 0, wz(dz)));
      const wc = (wr[0] + wr[2]) / 2;
      opens.push(win('S', wc, wd, wz(plinth), { w: ww * 1.5, shutters: null }));
      opens.push(round('S', wc, wd, b.wingH * s + b.wingRise * s * 0.28));
      opens.push(
        win(
          right ? 'E' : 'W',
          right ? wr[2] : wr[0],
          (wr[1] + wr[3]) / 2,
          wz(plinth),
          { box: false },
        ),
      );
      opens.push(
        win(right ? 'W' : 'E', right ? -W / 2 : W / 2, -D / 2, wz(plinth), {
          box: false,
        }),
      );
      if (b.chimAt >= 0)
        chimneys.push(
          chim(
            right ? -W / 2 + W * b.chimAt : W / 2 - W * b.chimAt,
            frontChim(D, 0.5),
            H + b.rise * s + b.chimH * s,
          ),
        );
      if (b.deckDepth > 0)
        porch(
          [free[0], 0, free[1], Math.min(wd, b.deckDepth * s)],
          b.deckH * s,
          dx,
          b.rail >= 1 ? ['S', right ? 'W' : 'E'] : [],
        );
      else doorAt = [dx, 4];
      break;
    }
    case 'hip': {
      // A hipped cottage. The way in is a small gabled bay standing out
      // in front, so the door is never hidden under a deep eave.
      blocks.push(block('main', [-W / 2, -D, W / 2, 0], H, rf));
      const bw = b.wingW * s,
        bd = b.wingD * s;
      const dx = -W / 2 + W * b.doorAt;
      const br: Rect = [dx - bw / 2, -8 * s, dx + bw / 2, bd];
      blocks.push(
        block(
          'bay',
          br,
          b.wingH * s,
          {
            ...rf,
            kind: 'gable',
            axis: 'y',
            rise: b.wingRise * s,
            ridgeAt: 0.5,
            hip: 0,
            eave: 3 * s,
            rake: 3 * s,
          },
          { corners: false },
        ),
      );
      opens.push(door('S', dx, bd, plinth));
      opens.push(round('S', dx, bd, b.wingH * s + b.wingRise * s * 0.3, 7 * s));
      for (const x of [(-W / 2 + br[0]) / 2, (br[2] + W / 2) / 2])
        opens.push(win('S', x, 0, wz(plinth)));
      opens.push(
        win('E', W / 2, -D / 2, wz(plinth), { box: false }),
        win('W', -W / 2, -D / 2, wz(plinth), { box: false }),
      );
      if (b.chimAt >= 0)
        chimneys.push(
          chim(
            -W / 2 + W * b.chimAt,
            frontChim(D, 0.5),
            H + b.rise * s + b.chimH * s,
          ),
        );
      porch(
        [dx - bw / 2 - 2 * s, bd, dx + bw / 2 + 2 * s, bd + 5 * s],
        plinth,
        dx,
        [],
      );
      break;
    }
    case 'shop': {
      // Hipped stone workshop: a wall dormer with a loft door breaks the
      // eave over the entrance, an open forge shed leans on one side.
      blocks.push(block('main', [-W / 2, -D, W / 2, 0], H, rf));
      const dw2 = b.wingW * s;
      const cx = -W / 2 + W * b.doorAt;
      blocks.push(
        block(
          'dormer',
          [cx - dw2 / 2, -D * 0.42, cx + dw2 / 2, 0],
          b.wingH * s,
          {
            ...rf,
            kind: 'gable',
            axis: 'y',
            rise: b.wingRise * s,
            ridgeAt: 0.5,
            hip: 0,
            eave: 3 * s,
            rake: 3 * s,
          },
        ),
      );
      const fr: Rect = right
        ? [W / 2, -D * 0.66, W / 2 + 26 * s, 0]
        : [-W / 2 - 26 * s, -D * 0.66, -W / 2, 0];
      blocks.push(
        block(
          'forge',
          fr,
          22 * s,
          {
            ...rf,
            kind: 'shed',
            down: 'S',
            rise: 7 * s,
            eave: 3 * s,
            rake: 2 * s,
            hip: 0,
          },
          { open: 'S', upper: 0, wall: 'fieldstone', corners: false },
        ),
      );
      opens.push(door('S', cx, 0, plinth, { w: dw * 1.25, glazed: false }));
      opens.push(
        door('S', cx, 0, H + 1 * s, {
          w: dw * 0.85,
          h: Math.min(13 * s, b.wingH * s - H + 6 * s),
          glazed: false,
          color: 'woodDark',
        }),
      );
      const wx = right
        ? -W / 2 + (cx - dw * 0.62 + W / 2) / 2
        : (cx + dw * 0.62 + W / 2) / 2;
      opens.push(win('S', wx, 0, wz(plinth), { shutters: null, box: false }));
      opens.push(
        win(
          'S',
          right
            ? (cx + dw * 0.62 + W / 2) / 2
            : -W / 2 + (cx - dw * 0.62 + W / 2) / 2,
          0,
          wz(plinth),
          { shutters: null, box: false },
        ),
      );
      if (b.chimAt >= 0)
        chimneys.push(
          chim(
            -W / 2 + W * b.chimAt,
            frontChim(D, 0.5),
            H + b.rise * s + b.chimH * s,
            b.chimW * s * 1.2,
          ),
        );
      doorAt = [cx, 6];
      break;
    }
    case 'lodge': {
      // Log lodge, low front gable; the roof runs on over the porch and
      // rests on two log posts, so the porch lies in the roof's shade.
      const fo = b.frontOver * s;
      blocks.push(
        block('main', [-W / 2, -D, W / 2, 0], H, {
          ...rf,
          axis: 'y',
          kind: 'gable',
          hip: 0,
          front: fo,
        }),
      );
      const dx = -W / 2 + W * b.doorAt;
      const dz = Math.max(plinth, b.deckH * s);
      opens.push(door('S', dx, 0, dz));
      opens.push(
        win(
          'S',
          dx > 0 ? (-W / 2 + dx - dw / 2) / 2 : (dx + dw / 2 + W / 2) / 2,
          0,
          wz(dz),
        ),
      );
      opens.push(round('S', 0, 0, H + b.rise * s * 0.3));
      opens.push(win('E', W / 2, -D / 2, wz(dz), { box: false }));
      const pz = b.deckH * s;
      if (fo >= 8 * s)
        for (const x of [-W / 2 + 3 * s, W / 2 - 3 * s])
          posts.push({
            x,
            y: fo - 2.5 * s,
            z0: pz,
            z1: H + 1 * s,
            w: 4 * s,
            tone: K(b.wallTone, 'woodHoney'),
          });
      if (b.chimAt >= 0)
        chimneys.push(
          chim(
            right ? W / 2 + 4 * s : -W / 2 - 4 * s,
            -D * 0.55,
            H + b.rise * s * 0.6 + b.chimH * s,
          ),
        );
      porch([-W / 2, 0, W / 2, Math.max(fo, b.deckDepth * s)], pz, dx, []);
      break;
    }
  }
  return {
    blocks,
    opens,
    chimneys,
    deck,
    steps,
    posts,
    door: doorAt,
    weather: { grime: b.grime, moss: b.moss, seed: b.seed },
    contact: b.contact,
  };
}

// --------------------------------------------------------------------------
// Turning the spec to face another way: a quarter turn maps south to east.

const turnP = (x: number, y: number, k: number): [number, number] => {
  for (let i = 0; i < k; i++) [x, y] = [y, -x];
  return [x, y];
};
const turnR = (r: Rect, k: number): Rect => {
  const [a, b] = turnP(r[0], r[1], k),
    [c, d] = turnP(r[2], r[3], k);
  return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
};
const turnS = (s: Side, k: number): Side => SIDES[(SIDES.indexOf(s) + k) % 4];

export function turnSpec(sp: Spec, k0: number): Spec {
  const k = ((Math.round(k0) % 4) + 4) % 4;
  if (!k) return sp;
  const ax = (a: 'x' | 'y'): 'x' | 'y' => (k % 2 ? (a === 'x' ? 'y' : 'x') : a);
  return {
    ...sp,
    blocks: sp.blocks.map((b) => ({
      ...b,
      r: turnR(b.r, k),
      roof: { ...b.roof, axis: ax(b.roof.axis), down: turnS(b.roof.down, k) },
      open: b.open ? turnS(b.open, k) : null,
    })),
    opens: sp.opens.map((o) => {
      const [px, py] = turnP(o.px, o.py, k);
      return { ...o, side: turnS(o.side, k), px, py };
    }),
    chimneys: sp.chimneys.map((c) => ({ ...c, r: turnR(c.r, k) })),
    posts: sp.posts?.map((p) => {
      const [x, y] = turnP(p.x, p.y, k);
      return { ...p, x, y };
    }),
    deck: sp.deck && {
      ...sp.deck,
      r: turnR(sp.deck.r, k),
      rail: sp.deck.rail.map((s) => turnS(s, k)),
    },
    steps: sp.steps && {
      ...sp.steps,
      r: turnR(sp.steps.r, k),
      side: turnS(sp.steps.side, k),
    },
    door: turnP(sp.door[0], sp.door[1], k),
  };
}

// --------------------------------------------------------------------------
// Spec to solids (renderers A and C)

type Mats = Partial<Record<Side | 'top' | 'bottom', Mat>>;
const NORMAL: Record<Side, V3> = {
  S: [0, 1, 0],
  E: [1, 0, 0],
  N: [0, -1, 0],
  W: [-1, 0, 0],
};

/** A box whose six faces each have their own material; u starts at the
 * left end of each wall as seen from outside, v and o start at the ground. */
export function box6(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  m: Mats,
  fallback: Mat,
  layer = 0,
  extra: Plane[] = [],
): Solid {
  const f = (k: keyof Mats) => m[k] ?? fallback;
  return {
    planes: [
      plane([0, 1, 0], y1, f('S'), [x0, y1, 0]),
      plane([1, 0, 0], x1, f('E'), [x1, y1, 0]),
      plane([0, -1, 0], -y0, f('N'), [x1, y0, 0]),
      plane([-1, 0, 0], -x0, f('W'), [x0, y0, 0]),
      plane([0, 0, 1], z1, f('top'), [x0, y1, z1]),
      plane([0, 0, -1], -z0, f('bottom'), [x0, y0, z0]),
      ...extra,
    ],
    box: [x0, y0, z0, x1, y1, z1],
    layer,
    ground: z0 <= 0.01,
  };
}

// Where along a wall (u from its left end, seen from outside) a point lies.
const uOf = (side: Side, r: Rect, px: number, py: number) =>
  side === 'S'
    ? px - r[0]
    : side === 'E'
      ? r[3] - py
      : side === 'N'
        ? r[2] - px
        : py - r[1];
const wallLen = (side: Side, r: Rect) =>
  side === 'S' || side === 'N' ? r[2] - r[0] : r[3] - r[1];
// The world point at u along a wall, pushed out by `out`.
function onWall(side: Side, r: Rect, u: number, out: number): [number, number] {
  switch (side) {
    case 'S':
      return [r[0] + u, r[3] + out];
    case 'E':
      return [r[2] + out, r[3] - u];
    case 'N':
      return [r[2] - u, r[1] - out];
    default:
      return [r[0] - out, r[1] + u];
  }
}

function wallMat(
  kind: WallKind,
  tone: BaseKey,
  w: Weather,
  z0: number,
  z1: number,
  len: number,
): Mat {
  switch (kind) {
    case 'lap':
      return lapMat(tone, 4, w);
    case 'logs':
      return logsMat(tone, 6, w);
    case 'fieldstone':
      return fieldStoneMat(tone, 9, w);
    case 'ashlar':
      return ashlarMat(tone, 6, w);
    case 'halftimber':
      return halfTimberMat(tone, z0, z1, len, w);
    case 'brick':
      return brickMat(tone, w);
    default:
      return boardsMat(tone, 6, w);
  }
}

type Built3 = Out & { spec: Spec };

export function toSolids(sp: Spec, hand = false): Built3 {
  const solids: Solid[] = [];
  const foot: Rect[] = [];
  const floors: Floor[] = [];
  const w = sp.weather;
  const trim = trimMat('cream');
  const darkTrim = hand ? handTrim('woodDark') : trimMat('woodDark');
  for (const bl of sp.blocks) {
    const [x0, y0, x1, y1] = bl.r;
    foot.push(bl.r);
    const opensOn = (side: Side) =>
      sp.opens.filter((o) => {
        if (o.side !== side) return false;
        const u = uOf(side, bl.r, o.px, o.py);
        const onPlane =
          side === 'S'
            ? Math.abs(o.py - y1) < 0.5
            : side === 'N'
              ? Math.abs(o.py - y0) < 0.5
              : side === 'E'
                ? Math.abs(o.px - x1) < 0.5
                : Math.abs(o.px - x0) < 0.5;
        return onPlane && u > 0 && u < wallLen(side, bl.r);
      });
    const faceMat = (side: Side, zTop: number) => {
      const len = wallLen(side, bl.r);
      const lower = wallMat(
        bl.wall,
        bl.tone,
        w,
        bl.plinth,
        bl.upper || zTop,
        len,
      );
      const up = bl.upper
        ? wallMat(bl.upperWall, bl.upperTone, w, bl.upper, zTop, len)
        : null;
      const base: Mat = up
        ? (u, v, p) => (p[2] >= bl.upper ? up(u, v, p) : lower(u, v, p))
        : lower;
      const paints: OpenPaint[] = opensOn(side).map((o) => ({
        kind: o.kind,
        u0: uOf(side, bl.r, o.px, o.py) - o.w / 2,
        z0: o.z,
        w: o.w,
        h: o.h,
        color: o.color,
        curtain: o.curtain,
        glazed: o.glazed,
      }));
      if (bl.open === side) {
        const fw = hand ? handFirewood() : firewoodMat(bl.h - 4);
        return (u: number, v: number, p: V3) =>
          u < 2.5 || u > len - 2.5 ? darkTrim(u, v, p) : fw(u, v, p);
      }
      if (hand)
        return handWall(
          bl,
          len,
          w.seed,
          opensOn(side).map((o) => ({
            kind: o.kind,
            u0: uOf(side, bl.r, o.px, o.py) - o.w / 2,
            z0: o.z,
            w: o.w,
            h: o.h,
            color: o.color,
            shutters: o.shutters,
            box: o.box,
            glazed: o.glazed,
          })),
        );
      return withOpen(base, paints);
    };
    const mats: Mats = {};
    for (const s of SIDES) mats[s] = faceMat(s, bl.h + bl.roof.rise);
    // Walls stand on the foundation.
    solids.push(box6(x0, y0, bl.plinth, x1, y1, bl.h, mats, mats.S!, 0));
    if (bl.plinth > 0.5) {
      const pm = hand
        ? handStone(bl.plinthTone, w.seed, true)
        : plinthMat(bl.plinthTone, w);
      solids.push(
        box6(x0 - 1, y0 - 1, 0, x1 + 1, y1 + 1, bl.plinth, {}, pm, 0),
      );
    }
    if (bl.corners) {
      const cm =
        bl.wall === 'logs'
          ? logEnds(bl.tone)
          : bl.wall === 'fieldstone'
            ? plinthMat(bl.plinthTone, w)
            : trimMat(bl.wall === 'halftimber' ? 'woodDark' : bl.tone);
      for (const [cx, cy] of [
        [x0, y1],
        [x1, y1],
        [x0, y0],
        [x1, y0],
      ])
        solids.push(
          box6(
            cx - 1.5,
            cy - 1.5,
            bl.plinth,
            cx + 1.5,
            cy + 1.5,
            bl.h - 0.5,
            {},
            cm,
            0,
          ),
        );
    }
    roofSolids(bl, solids, w, faceMat, hand);
    // Frames, sills, shutters and window boxes stand proud of the wall.
    // (Scheme B draws them into the wall: they are part of its drawings.)
    for (const o of hand ? [] : sp.opens) {
      if (!opensOn(o.side).includes(o)) continue;
      const u = uOf(o.side, bl.r, o.px, o.py);
      const add = (
        ua: number,
        ub: number,
        za: number,
        zb: number,
        out: number,
        m: Mat,
        top?: Mat,
      ) => {
        const [ax, ay] = onWall(o.side, bl.r, ua, 0),
          [bx, by] = onWall(o.side, bl.r, ub, out);
        solids.push(
          box6(
            Math.min(ax, bx),
            Math.min(ay, by),
            za,
            Math.max(ax, bx),
            Math.max(ay, by),
            zb,
            top ? { top } : {},
            m,
            0,
          ),
        );
      };
      if (o.kind === 'round') continue;
      const hw = o.w / 2;
      add(u - hw - 1.5, u + hw + 1.5, o.z + o.h, o.z + o.h + 2, 1, trim); // head
      add(u - hw - 1.5, u - hw, o.z, o.z + o.h, 0.8, trim);
      add(u + hw, u + hw + 1.5, o.z, o.z + o.h, 0.8, trim);
      if (o.kind === 'window') {
        add(u - hw - 2, u + hw + 2, o.z - 1.5, o.z, 2, trim); // sill
        if (o.box)
          add(
            u - hw - 1,
            u + hw + 1,
            o.z - 5,
            o.z - 1.5,
            3.5,
            trimMat('woodWarm'),
            flowersMat(o.px | 0),
          );
        if (o.shutters) {
          const sm = slatsShutter(o.shutters);
          add(u - hw - 1.5 - o.w * 0.45, u - hw - 1.5, o.z, o.z + o.h, 0.8, sm);
          add(u + hw + 1.5, u + hw + 1.5 + o.w * 0.45, o.z, o.z + o.h, 0.8, sm);
        }
      }
    }
  }
  for (const p of sp.posts ?? [])
    solids.push(
      box6(
        p.x - p.w / 2,
        p.y - p.w / 2,
        p.z0,
        p.x + p.w / 2,
        p.y + p.w / 2,
        p.z1,
        {},
        hand ? handPost(p.tone) : trimMat(p.tone),
        0,
      ),
    );
  for (const c of sp.chimneys) {
    const m = hand
      ? handStone(c.tone, w.seed + 3)
      : fieldStoneMat(c.tone, 5, w);
    const cap = R('stone');
    solids.push(
      box6(c.r[0], c.r[1], c.z0, c.r[2], c.r[3], c.z1 - 1.5, {}, m, 0),
    );
    solids.push(
      box6(
        c.r[0] - 1,
        c.r[1] - 1,
        c.z1 - 1.5,
        c.r[2] + 1,
        c.r[3] + 1,
        c.z1,
        {
          // A thin capstone with a small flue opening.
          top: (u, v) => {
            const cw = c.r[2] - c.r[0] + 2,
              cd = c.r[3] - c.r[1] + 2;
            if (u > 1.6 && u < cw - 1.6 && v > 1.6 && v < cd - 1.6)
              return v > cd - 2.6 ? 0x4a3c3c : 0x2a2228;
            return u < 1 || v > cd - 1 ? cap[4] : cap[3];
          },
        },
        SOLID(cap[3]),
        0,
      ),
    );
  }
  let sorts = [Math.max(...sp.blocks.map((b) => b.r[3]))];
  if (sp.deck) {
    const d = sp.deck;
    const L = 1;
    sorts.push(Math.max(d.r[3], sp.steps ? sp.steps.r[3] : -1e9));
    const top = hand ? handDeck(d.tone, w.seed) : deckMat(d.tone, w);
    const skirt = slatsMat('woodDark', 3);
    solids.push(
      box6(d.r[0], d.r[1], 0, d.r[2], d.r[3], d.h, { top }, skirt, L),
    );
    floors.push({ r: d.r, h: d.h });
    // Rails: posts and a top rail along the open sides, a gap at the steps.
    const post = hand ? handTrim(d.tone) : trimMat(d.tone);
    if (d.rail.length) {
      const front = sp.steps ? sp.steps.side : 'S';
      const edge = (side: Side) => {
        const [a, b, c, e] = d.r;
        const seg: [number, number, number, number] =
          side === 'S'
            ? [a, e - 2, c, e]
            : side === 'N'
              ? [a, b, c, b + 2]
              : side === 'E'
                ? [c - 2, b, c, e]
                : [a, b, a + 2, e];
        return seg;
      };
      for (const side of d.rail) {
        const [a, b, c, e] = edge(side);
        const along = side === 'S' || side === 'N';
        const len = along ? c - a : e - b;
        const n = Math.max(1, Math.round(len / 14));
        const gap =
          side === front && sp.steps ? stepsSpan(sp.steps.r, side) : null;
        const inGap = (t0: number, t1: number) =>
          gap && t1 > gap[0] && t0 < gap[1];
        for (let i = 0; i <= n; i++) {
          const t = (along ? a : b) + (len * i) / n;
          if (inGap(t - 1, t + 1)) continue;
          const [px0, py0] = along ? [t - 1, b] : [a, t - 1];
          solids.push(
            box6(px0, py0, d.h, px0 + 2, py0 + 2, d.h + 9, {}, post, L),
          );
        }
        // Top rail, split round the gap.
        const parts: [number, number][] = gap
          ? [
              [along ? a : b, gap[0]],
              [gap[1], along ? c : e],
            ]
          : [[along ? a : b, along ? c : e]];
        for (const [t0, t1] of parts)
          if (t1 - t0 > 1)
            solids.push(
              along
                ? box6(t0, b, d.h + 7, t1, b + 2, d.h + 9, {}, post, L)
                : box6(a, t0, d.h + 7, a + 2, t1, d.h + 9, {}, post, L),
            );
      }
    }
  }
  if (sp.steps) {
    const st = sp.steps;
    const run =
      (st.side === 'S' || st.side === 'N'
        ? st.r[3] - st.r[1]
        : st.r[2] - st.r[0]) / st.n;
    const top = hand ? handDeck(st.tone, w.seed + 1) : deckMat(st.tone, w),
      side = hand ? handTrim('woodDark') : trimMat('woodDark');
    for (let i = 0; i < st.n; i++) {
      const h = (st.h * (st.n - i)) / (st.n + 1);
      let r: Rect;
      if (st.side === 'S')
        r = [st.r[0], st.r[1] + i * run, st.r[2], st.r[1] + (i + 1) * run];
      else if (st.side === 'N')
        r = [st.r[0], st.r[3] - (i + 1) * run, st.r[2], st.r[3] - i * run];
      else if (st.side === 'E')
        r = [st.r[0] + i * run, st.r[1], st.r[0] + (i + 1) * run, st.r[3]];
      else r = [st.r[2] - (i + 1) * run, st.r[1], st.r[2] - i * run, st.r[3]];
      solids.push(box6(r[0], r[1], 0, r[2], r[3], h, { top }, side, 1));
      floors.push({ r, h });
    }
  }
  if (sorts.length === 2 && sorts[1] < sorts[0]) sorts = [sorts[0], sorts[1]];
  return { solids, foot, floors, sorts, spec: sp };
}

function stepsSpan(r: Rect, side: Side): [number, number] {
  return side === 'S' || side === 'N' ? [r[0], r[2]] : [r[1], r[3]];
}

function logEnds(tone: BaseKey): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const fz = ((p[2] % 6) + 6) % 6;
    if (fz < 1) return r[0];
    return fz > 4.5 ? r[4] : fz < 2 ? r[2] : r[3];
  };
}
function slatsShutter(tone: BaseKey): Mat {
  const r = R(tone);
  return (u, v, p) => {
    const fz = ((p[2] % 2.5) + 2.5) % 2.5;
    if (u < 0.8) return r[4];
    return fz < 0.9 ? r[1] : r[3];
  };
}

// --------------------------------------------------------------------------
// Roofs: sloped slabs with a real thickness (the fascia), clipped by each
// other at the ridge, gable walls under them, a ridge cap on top.

function roofSolids(
  bl: Block,
  solids: Solid[],
  w: Weather,
  faceMat: (side: Side, zTop: number) => Mat,
  hand = false,
) {
  const rf = bl.roof;
  const [x0, y0, x1, y1] = bl.r;
  const H = bl.h;
  const sh = shingleMat(
    rf.tone,
    rf.course,
    rf.course * 1.4,
    w,
    rf.mat as 'shingle',
  );
  // Art correction: on slopes seen end-on (a gable facing the viewer) the
  // courses are drawn parallel to the rake, as a painter would, instead of
  // the vertical stripes a true projection gives.
  const endOn = (d: Side) =>
    rf.kind !== 'shed' && (d === 'E' || d === 'W') && rf.rakeCourses;
  const top = hand ? handRoof(rf.mat, rf.tone, w.seed, false) : sh;
  const topEnd: Mat = hand
    ? handRoof(rf.mat, rf.tone, w.seed, true)
    : (u, v, p) => sh(v * 1.4, u, p);
  const fascia = (hand ? handTrim : trimMat)(
    rf.tone === 'roofTeal' ? 'woodHoney' : 'woodDark',
  );
  type P = { n: V3; c: number };
  const slope = (down: Side, k: number, zHigh: number, high: number): P => {
    // z = zHigh - k * (distance from the high line toward `down`)
    switch (down) {
      case 'S':
        return { n: [0, k, 1], c: zHigh + k * high };
      case 'N':
        return { n: [0, -k, 1], c: zHigh - k * high };
      case 'E':
        return { n: [k, 0, 1], c: zHigh + k * high };
      default:
        return { n: [-k, 0, 1], c: zHigh - k * high };
    }
  };
  const t = rf.thick;
  const planes: { P: P; down: Side }[] = [];
  let rect: Rect;
  if (rf.kind === 'shed') {
    const d = rf.down;
    const depth = d === 'S' || d === 'N' ? y1 - y0 : x1 - x0;
    const k = rf.rise / depth;
    const high = d === 'S' ? y0 : d === 'N' ? y1 : d === 'E' ? x0 : x1;
    planes.push({ P: slope(d, k, H + rf.rise + t, high), down: d });
    const ex = d === 'E' || d === 'W' ? rf.eave : rf.rake,
      ey = d === 'S' || d === 'N' ? rf.eave : rf.rake;
    // No overhang on the high side, where the shed meets the house.
    rect = [
      x0 - (d === 'E' ? 0 : ex),
      y0 - (d === 'S' ? 0 : ey),
      x1 + (d === 'W' ? 0 : ex),
      y1 + (d === 'N' ? 0 : ey),
    ];
  } else if (rf.axis === 'x') {
    const at = rf.ridgeAt ?? 0.5;
    const ym = y0 + (y1 - y0) * at;
    const zt = H + rf.rise + t;
    planes.push({ P: slope('S', rf.rise / (y1 - ym), zt, ym), down: 'S' });
    planes.push({ P: slope('N', rf.rise / (ym - y0), zt, ym), down: 'N' });
    const hipRun = rf.kind === 'hip' ? (rf.hip ?? 1) * ((y1 - y0) / 2) : 0;
    if (hipRun > 0) {
      planes.push({
        P: slope('E', rf.rise / hipRun, zt, x1 - hipRun),
        down: 'E',
      });
      planes.push({
        P: slope('W', rf.rise / hipRun, zt, x0 + hipRun),
        down: 'W',
      });
    }
    const end = hipRun > 0 ? rf.eave : rf.rake;
    rect = [x0 - end, y0 - rf.eave, x1 + end, y1 + rf.eave];
  } else {
    const at = rf.ridgeAt ?? 0.5;
    const xm = x0 + (x1 - x0) * at;
    const zt = H + rf.rise + t;
    planes.push({ P: slope('E', rf.rise / (x1 - xm), zt, xm), down: 'E' });
    planes.push({ P: slope('W', rf.rise / (xm - x0), zt, xm), down: 'W' });
    const hipRun = rf.kind === 'hip' ? (rf.hip ?? 1) * ((x1 - x0) / 2) : 0;
    if (hipRun > 0) {
      planes.push({
        P: slope('S', rf.rise / hipRun, zt, y1 - hipRun),
        down: 'S',
      });
      planes.push({
        P: slope('N', rf.rise / hipRun, zt, y0 + hipRun),
        down: 'N',
      });
    }
    const end = hipRun > 0 ? rf.eave : rf.rake;
    rect = [x0 - rf.eave, y0 - end, x1 + rf.eave, y1 + end + (rf.front ?? 0)];
  }
  const zmax = H + rf.rise + t + 1;
  for (const { P, down } of planes) {
    const others = planes.filter((q) => q.P !== P).map((q) => q.P);
    const [xl, yb, xr, yf] = rect;
    const eaveAt: Record<Side, [V3, V3]> = {
      S: [
        [xl, yf, zAt(P, xl, yf)],
        [1, 0, 0],
      ],
      N: [
        [xr, yb, zAt(P, xr, yb)],
        [-1, 0, 0],
      ],
      E: [
        [xr, yf, zAt(P, xr, yf)],
        [0, -1, 0],
      ],
      W: [
        [xl, yb, zAt(P, xl, yb)],
        [0, 1, 0],
      ],
    };
    const [o, u] = eaveAt[down];
    solids.push(
      slab(
        P,
        others,
        t,
        rect,
        endOn(down) ? topEnd : top,
        fascia,
        0,
        o,
        u,
        zmax,
      ),
    );
  }
  // Walls up to the roof underside: gables, or the high wall of a shed.
  const gm: Mats = {};
  for (const s of SIDES) gm[s] = faceMat(s, H + rf.rise);
  const under = planes.map(({ P }) => plane(P.n, P.c - t * 1.02, gm.S!));
  solids.push(
    box6(x0, y0, H - 0.01, x1, y1, H + rf.rise + t, gm, gm.S!, 0, under),
  );
  // Ridge cap.
  if (rf.kind !== 'shed' && !bl.noRidge) {
    const rm = hand ? handRidge(rf.tone) : ridgeMat(rf.tone);
    const over = planes.map(({ P }) => plane(P.n, P.c + 1.4, rm));
    const [xl, yb, xr, yf] = rect;
    const zt = H + rf.rise + t + 1.4;
    const at = rf.ridgeAt ?? 0.5;
    if (rf.axis === 'x') {
      const ym = y0 + (y1 - y0) * at;
      const hr = rf.kind === 'hip' ? (rf.hip ?? 1) * ((y1 - y0) / 2) : 0;
      solids.push(
        box6(
          hr ? x0 + hr - 1 : xl,
          ym - 2,
          zt - 3,
          hr ? x1 - hr + 1 : xr,
          ym + 2,
          zt,
          { top: rm },
          rm,
          0,
          over,
        ),
      );
    } else {
      const xm = x0 + (x1 - x0) * at;
      const hr = rf.kind === 'hip' ? (rf.hip ?? 1) * ((x1 - x0) / 2) : 0;
      solids.push(
        box6(
          xm - 2,
          hr ? y0 + hr - 1 : yb,
          zt - 3,
          xm + 2,
          hr ? y1 - hr + 1 : yf,
          zt,
          { top: rm },
          rm,
          0,
          over,
        ),
      );
    }
  }
}

// --------------------------------------------------------------------------
// The three buildings of the sample area, and their defaults.

const KIT_BASE: KitParams = {
  plan: 'classic',
  ridgeAt: 0.5,
  hip: 0,
  wingW: 30,
  wingD: 16,
  wingH: 30,
  wingRise: 20,
  wingSide: 2,
  frontOver: 0,
  facing: 0,
  scale: 1,
  width: 80,
  depth: 44,
  wallH: 40,
  plinth: 3,
  plinthTone: 'stone',
  wall: 'boards',
  wallTone: 'woodWarm',
  upperFrom: 0,
  upperWall: 'halftimber',
  upperTone: 'plaster',
  corners: 1,
  roofAxis: 0,
  rise: 36,
  eave: 5,
  rake: 4,
  thick: 2.5,
  roofKind: 'shingle',
  roofTone: 'roofRed',
  course: 5,
  rakeCourses: 1,
  moss: 0.15,
  doorW: 14,
  doorH: 24,
  doorAt: 0.5,
  doorColor: 'woodWarm',
  doorGlass: 1,
  windows: 2,
  winW: 12,
  winH: 14,
  winZ: 7,
  winRound: 0,
  shutters: 1,
  shutterColor: 'sage',
  flowerBox: 0,
  curtains: 1,
  gableWin: 0,
  sideWin: 1,
  deckDepth: 0,
  deckH: 0,
  deckSpan: 0,
  deckW: 40,
  rail: 0,
  porchRoof: 0,
  steps: 0,
  chimAt: 0.8,
  chimH: 10,
  chimW: 8,
  chimTone: 'stone',
  annexSide: 0,
  annexW: 40,
  annexH: 30,
  annexDepth: 0.8,
  annexOpen: 0,
  grime: 0.5,
  seed: 1,
  contact: 1,
};

export const KIT_KEYS = ['farmhouse', 'workshop', 'lodge'] as const;
export type KitKey = (typeof KIT_KEYS)[number];
export const KIT_LABEL: Record<KitKey, string> = {
  farmhouse: '农舍',
  workshop: '石木工坊',
  lodge: '林间小木屋',
};

// Sizes are set against the old player (about 25 px tall): walls 28-30
// (a little over one person), doors 22, window sills at the waist.
const SIZE = { wallH: 30, doorW: 13, doorH: 22, winW: 11, winH: 12, winZ: 7 };

/** Three new farmhouses: different massing, not three renderings of one. */
export const FARM_PLANS: Record<'long' | 'ell' | 'hip', KitParams> = {
  long: {
    ...KIT_BASE,
    ...SIZE,
    plan: 'long',
    width: 104,
    depth: 40,
    wall: 'lap',
    wallTone: 'sage',
    roofAxis: 0,
    rise: 19,
    ridgeAt: 0.56,
    eave: 5,
    rake: 5,
    roofKind: 'shingle',
    roofTone: 'roofRed',
    doorAt: 0.42,
    windows: 2,
    shutterColor: 'woodDark',
    flowerBox: 1,
    deckDepth: 12,
    deckH: 4,
    rail: 1,
    steps: 1,
    wingW: 26,
    wingH: 22,
    wingSide: 2,
    chimAt: 0.5,
    chimH: 6,
    chimTone: 'stone',
    seed: 3,
  },
  ell: {
    ...KIT_BASE,
    ...SIZE,
    plan: 'ell',
    width: 80,
    depth: 38,
    wall: 'boards',
    wallTone: 'woodWarm',
    roofAxis: 0,
    rise: 19,
    eave: 5,
    rake: 4,
    roofKind: 'shake',
    roofTone: 'roofBrown',
    course: 4,
    doorAt: 0.6,
    shutterColor: 'sage',
    flowerBox: 1,
    deckDepth: 14,
    deckH: 4,
    rail: 1,
    steps: 1,
    wingW: 34,
    wingD: 16,
    wingH: 30,
    wingRise: 15,
    wingSide: 2,
    chimAt: 0.3,
    chimH: 6,
    seed: 5,
  },
  hip: {
    ...KIT_BASE,
    ...SIZE,
    plan: 'hip',
    width: 86,
    depth: 44,
    plinth: 5,
    plinthTone: 'stoneWarm',
    wall: 'lap',
    wallTone: 'cream',
    roofAxis: 0,
    rise: 22,
    hip: 0.85,
    eave: 5,
    roofKind: 'shingle',
    roofTone: 'roofMoss',
    doorAt: 0.5,
    doorColor: 'blue',
    shutterColor: 'blue',
    flowerBox: 1,
    wingW: 26,
    wingD: 10,
    wingH: 32,
    wingRise: 14,
    chimAt: 0.24,
    chimH: 5,
    seed: 9,
  },
};
export const FARM_PLAN_LABEL: Record<keyof typeof FARM_PLANS, string> = {
  long: '长屋农舍（左右向屋脊、柴棚、整面门廊）',
  ell: 'L 形农舍（主屋 + 朝前的山墙侧翼）',
  hip: '四坡小屋（四坡屋顶 + 入口山墙门斗）',
};

export const KIT_DEFAULTS: Record<KitKey, KitParams> = {
  farmhouse: FARM_PLANS.long,
  // Stone below, half-timber above, hipped slate roof; a wall dormer with
  // a loft door over the entrance; an open forge shed on one side.
  workshop: {
    ...KIT_BASE,
    ...SIZE,
    plan: 'shop',
    width: 88,
    depth: 44,
    plinth: 2,
    plinthTone: 'stoneWarm',
    wall: 'fieldstone',
    wallTone: 'stoneWarm',
    upperFrom: 18,
    upperWall: 'halftimber',
    upperTone: 'plaster',
    corners: 0,
    roofAxis: 0,
    rise: 22,
    hip: 0.7,
    eave: 4,
    roofKind: 'slate',
    roofTone: 'roofSlate',
    moss: 0.3,
    doorW: 14,
    doorAt: 0.42,
    doorColor: 'woodDark',
    doorGlass: 0,
    shutters: 0,
    curtains: 0,
    wingW: 26,
    wingH: 42,
    wingRise: 12,
    wingSide: 2,
    chimAt: 0.8,
    chimW: 9,
    chimH: 7,
    seed: 7,
    grime: 0.6,
  },
  // Log lodge: low front gable whose roof runs on over the porch.
  lodge: {
    ...KIT_BASE,
    ...SIZE,
    plan: 'lodge',
    width: 70,
    wallH: 28,
    depth: 38,
    plinth: 3,
    wall: 'logs',
    wallTone: 'woodHoney',
    roofAxis: 1,
    rise: 15,
    eave: 6,
    rake: 4,
    frontOver: 4,
    deckDepth: 10,
    roofKind: 'shake',
    roofTone: 'roofTeal',
    course: 4,
    moss: 0.05,
    doorAt: 0.64,
    doorColor: 'green',
    doorGlass: 0,
    windows: 1,
    shutters: 0,
    curtains: 0,
    deckH: 3,
    steps: 0,
    wingSide: 1,
    chimAt: 0.5,
    chimH: 6,
    chimW: 8,
    seed: 11,
    grime: 0.35,
  },
};
export function kitSolids(b: KitParams, global = 1, hand = false) {
  return toSolids(turnSpec(makeSpec(b, global), b.facing), hand);
}

export const kitHash = (b: KitParams) => h2(b.seed, 1);
