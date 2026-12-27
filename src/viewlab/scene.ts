// View lab scene: the sample area's real ground and sprites, the old player
// drawn by the game's own painter, the game's companion and dog, and the
// parametric buildings and props from islandProjection. Everything is
// re-projected from the current parameters every frame.
import { actor, scenery, type Paint } from '@/components/islandPixels';
import { still } from '@/components/islandWalker';
import { ART } from '@/components/islandArt';
import {
  BRIDGE,
  MAP_H,
  MAP_W,
  paintGround,
  riverBottom,
  riverTop,
  THINGS,
  VIEWS,
  type Season,
  type Thing,
} from '@/components/islandSample/sampleWorld';
import {
  APPLES,
  CABIN_DOOR,
  cropSprites,
  FARM_DOOR,
  FARM_H,
  FARM_THINGS,
  FARM_TOP,
  FARM_W,
  GARDEN,
  inPond,
  paintFarm,
  STONE_DOOR,
  type CropSprite,
  type FarmThing,
} from './farm';
import {
  building,
  buildObject,
  fencePost,
  PROP_BUILDERS,
  stonewallV,
  type BuildingKey,
  type Built,
  type LabParams,
  type PropKind,
  type Rect,
} from '@/lib/islandProjection';
import paletteCss from '@/index.css?raw';
import {
  BRIDGES,
  FARMHOUSE_DOOR,
  inStream,
  LODGE_DOOR,
  onBridge,
  paintSample,
  SAMPLE_H,
  SAMPLE_THINGS,
  SAMPLE_TOP,
  SAMPLE_W,
  WORKSHOP_DOOR,
} from './art/world';
import {
  KIT_KEYS,
  kitSolids,
  makeSpec,
  turnSpec,
  type KitKey,
} from './art/kit';
import { renderArt } from './art/render';
import {
  bridgeStone,
  bridgeWood,
  FURNITURE,
  paintFurnB,
  paintPropB,
  type Face as FurnFace,
  type FurnKind,
  type PropB,
} from './art/props';
import { treeB, treeC, type TreeImg } from './art/trees';
import { groundStyle, treeStyle, withArt } from './art/params';

export type SceneOpts = {
  paused: boolean;
  hideUi: boolean;
  debugCollision: boolean;
  debugAnchor: boolean;
  debugSort: boolean;
  occlusion: number; // 0 off, 1 outline, 2 see-through
  loupe: { x: number; y: number } | null;
  loupeZoom: number;
  world: World;
  season: Season;
};
export type World = 'sample' | 'farm' | 'river';
export const WORLD_LABEL: Record<World, string> = {
  sample: '本轮样板区（三栋新建筑、两座桥）',
  farm: '参考农场（两张新截图）',
  river: '河边样例（之前的测试场景）',
};
export const SEASON_LABEL: Record<Season, string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};
type Face = 'down' | 'up' | 'left' | 'right';
type Actor = {
  x: number;
  y: number;
  face: Face;
  walk: number;
  moving: boolean;
};
type Cached = {
  b: Built;
  layers: HTMLCanvasElement[];
  shadow: HTMLCanvasElement;
};
type Inst = {
  id: string;
  key: BuildingKey | KitKey | PropKind | 'fencePost' | 'stonewallV';
  x: number;
  y: number;
  face?: FurnFace; // chairs: which way the seat faces
  art?: FurnKind; // scheme B decor drawn by its own rules (woodpile...)
};
const isKit = (k: Inst['key']): k is KitKey =>
  (KIT_KEYS as readonly string[]).includes(k);
// Which old building stands in for a new one when the old scheme draws.
const OLD_OF: Record<KitKey, BuildingKey> = {
  farmhouse: 'house',
  workshop: 'stone',
  lodge: 'cabin',
};
const B_PROPS = new Set([
  'barrel',
  'crate',
  'table',
  'chair',
  'mailbox',
  'pot',
  'fence',
  'fencePost',
  'stonewall',
  'stonewallV',
  'bridgeWood',
  'bridgeStone',
]);
type Item = {
  sort: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  draw: (c: CanvasRenderingContext2D) => void;
  actor?: 'player' | 'reeva' | 'pet';
  label: string;
  ax: number;
  ay: number;
};

const DOOR_X = 232;
const PATH_Y = 200;

// The game's palette: the CSS variable from index.css plus the art colours.
const PAL = (() => {
  const m = /--island-colors:\s*([^;]+);/.exec(paletteCss);
  const pal = m ? m[1].trim().split(/\s+/) : [];
  ART.forEach((c, i) => (pal[200 + i] = c));
  return pal;
})();

// Nature and street furniture kept from the sample area. Yard objects are
// replaced by parametric ones; a few trees and bushes made room for them.
const NATURE: FarmThing[] = THINGS.filter((t: Thing) => {
  if (
    !/^(oak|pine|bush|berrybush|stump|rock|pebble|mushrooms|reeds|lily|tuft|lamp|bench)/.test(
      t.sprite,
    )
  )
    return false;
  const gone = [
    [540, 230],
    [320, 214],
    [150, 196],
    [132, 240],
  ];
  return !gone.some(([x, y]) => t.x === x && t.y === y);
});

const isBuilding = (k: Inst['key']): k is BuildingKey =>
  k === 'house' || k === 'stone' || k === 'cabin';
const propKind = (k: Inst['key']): PropKind =>
  k === 'fencePost'
    ? 'fence'
    : k === 'stonewallV'
      ? 'stonewall'
      : (k as PropKind);

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}
function toCanvas(w: number, h: number, rgba: Uint8ClampedArray) {
  const c = canvas(w, h);
  c.getContext('2d')!.putImageData(
    new ImageData(new Uint8ClampedArray(rgba), w, h),
    0,
    0,
  );
  return c;
}
function alphaCanvas(w: number, h: number, a: Uint8ClampedArray) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) rgba[i * 4 + 3] = a[i];
  return toCanvas(w, h, rgba);
}

export class LabScene {
  private ctx: CanvasRenderingContext2D;
  private buf = canvas(480, 270);
  private bctx = this.buf.getContext('2d')!;
  private shadowBuf = canvas(480, 270);
  private blobs = new Map<string, HTMLCanvasElement>();
  /** A pixel-crisp oval shadow: dark core, lighter stepped rim. */
  private blobShadow(w: number, h: number) {
    const k = w + 'x' + h;
    let c = this.blobs.get(k);
    if (c) return c;
    c = canvas(w, h);
    const g = c.getContext('2d')!;
    const im = g.createImageData(w, h);
    const rx = w / 2,
      ry = h / 2;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const d = ((x + 0.5 - rx) / rx) ** 2 + ((y + 0.5 - ry) / ry) ** 2;
        // Lighter toward the sun (upper left), as light wraps the trunk.
        const t = d + ((rx - x) / rx) * 0.12 + ((ry - y) / ry) * 0.1;
        const a = d > 1 ? 0 : t < 0.42 ? 1 : t < 0.78 ? 0.62 : 0.3;
        im.data[(y * w + x) * 4 + 3] = Math.round(a * 255);
      }
    g.putImageData(im, 0, 0);
    this.blobs.set(k, c);
    return c;
  }
  private maskBuf = canvas(480, 270);
  private tmpBuf = canvas(480, 270);
  private img = new Image();
  private atlas = VIEWS.mid.json as Record<string, number[]>;
  private sheet: ImageData | null = null;
  private grounds = new Map<string, HTMLCanvasElement[]>();
  private crops = new Map<string, Record<string, CropSprite>>();
  private cache = new Map<string, Cached>();
  private pix = canvas(160, 128);
  private pc = this.pix.getContext('2d')!;
  private keys = new Set<string>();
  // Touch joystick: x, y in -1..1 (set by the page on touch screens).
  stick = { x: 0, y: 0, run: false };
  private raf = 0;
  private tick = 0;
  private cam: { x: number; y: number } | null = null;
  private trail: { x: number; y: number }[] = [];
  player: Actor = {
    x: DOOR_X + 26,
    y: PATH_Y + 26,
    face: 'down',
    walk: 0,
    moving: false,
  };
  reeva: Actor = {
    x: DOOR_X + 4,
    y: PATH_Y + 30,
    face: 'down',
    walk: 0,
    moving: false,
  };
  pet: Actor = {
    x: DOOR_X + 14,
    y: PATH_Y + 36,
    face: 'left',
    walk: 0,
    moving: false,
  };
  info = { fps: 0, build: 0, vw: 0, vh: 0 };
  private frames = 0;
  private fpsT = performance.now();
  ready = false;

  constructor(
    private display: HTMLCanvasElement,
    private params: () => LabParams,
    private opts: () => SceneOpts,
  ) {
    this.ctx = display.getContext('2d')!;
    this.img.onload = () => {
      const c = canvas(this.img.width, this.img.height);
      const g = c.getContext('2d')!;
      g.drawImage(this.img, 0, 0);
      this.sheet = g.getImageData(0, 0, c.width, c.height);
      this.ready = true;
    };
    this.img.src = VIEWS.mid.url;
    this.trail = [];
    const st = this.homePos();
    this.player.x = st.x;
    this.player.y = st.y;
    this.pet.x = st.x - 12;
    this.pet.y = st.y + 10;
    this.reeva.x = st.x - 24;
    this.reeva.y = st.y + 4;
  }

  // ---- Worlds ---------------------------------------------------------------

  private get world(): World {
    return this.opts().world;
  }
  private get season(): Season {
    return this.opts().season;
  }
  private get mapW() {
    return this.world === 'sample'
      ? SAMPLE_W
      : this.world === 'farm'
        ? FARM_W
        : MAP_W;
  }
  private get mapH() {
    return this.world === 'sample'
      ? SAMPLE_H
      : this.world === 'farm'
        ? FARM_H
        : MAP_H;
  }
  private get mapTop() {
    return this.world === 'sample'
      ? SAMPLE_TOP
      : this.world === 'farm'
        ? FARM_TOP
        : 0;
  }
  private get nature(): FarmThing[] {
    return this.world === 'sample'
      ? SAMPLE_THINGS
      : this.world === 'farm'
        ? FARM_THINGS
        : NATURE;
  }
  // Where "back to the farmhouse" puts the player.
  homePos() {
    if (this.world === 'sample')
      return { x: FARMHOUSE_DOOR.x + 24, y: FARMHOUSE_DOOR.y + 20 };
    return this.world === 'farm'
      ? { x: FARM_DOOR.x + 26, y: FARM_DOOR.y + 22 }
      : { x: DOOR_X + 26, y: PATH_Y + 26 };
  }
  private groundFrames(): HTMLCanvasElement[] {
    const gs = groundStyle(withArt(this.params()).art);
    const key = this.world + this.season + gs;
    let g = this.grounds.get(key);
    if (!g && this.sheet) {
      const sheet = this.sheet;
      g = [0, 1, 2].map((f) => {
        const gc = canvas(this.mapW, this.mapH - this.mapTop);
        gc.getContext('2d')!.putImageData(
          this.world === 'sample'
            ? paintSample(sheet, this.atlas, this.season, f, gs)
            : this.world === 'farm'
              ? paintFarm(sheet, this.atlas, this.season, f)
              : paintGround(sheet, this.season, false, f),
          0,
          0,
        );
        return gc;
      });
      this.grounds.set(key, g);
    }
    return g ?? [];
  }
  private trees = new Map<string, TreeImg & { cv: HTMLCanvasElement }>();
  private genTree(name: string, seed: number, style: string) {
    const kind = name.startsWith('oak')
      ? 'oak'
      : name.startsWith('pine')
        ? 'pine'
        : 'bush';
    const season = this.season;
    const sd = Math.abs(Math.round(seed)) % 5;
    const key = kind + season + style + sd;
    let t = this.trees.get(key);
    if (!t) {
      const hue = withArt(this.params()).art.hue;
      const im =
        style === 'C'
          ? treeC(kind, season, sd, hue)
          : treeB(kind, season, sd, hue);
      t = { ...im, cv: toCanvas(im.w, im.h, im.rgba) };
      this.trees.set(key, t);
    }
    return t;
  }
  private cropSprite(kind: string) {
    let c = this.crops.get(this.season);
    if (!c) {
      c = cropSprites(this.season);
      this.crops.set(this.season, c);
    }
    return c[kind];
  }

  start() {
    const kd = (e: KeyboardEvent) => this.onKey(e, true);
    const ku = (e: KeyboardEvent) => this.onKey(e, false);
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    const blur = () => this.keys.clear();
    addEventListener('blur', blur);
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      if (!this.ready) return;
      if (!this.opts().paused) this.update();
      this.render(true);
      this.frames++;
      const now = performance.now();
      if (now - this.fpsT > 500) {
        this.info.fps = Math.round((this.frames * 1000) / (now - this.fpsT));
        this.frames = 0;
        this.fpsT = now;
      }
    };
    loop();
    return () => {
      cancelAnimationFrame(this.raf);
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      removeEventListener('blur', blur);
    };
  }

  private onKey(e: KeyboardEvent, down: boolean) {
    const t = e.target as HTMLElement | null;
    if (
      t &&
      /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) &&
      (t as HTMLInputElement).type !== 'range'
    )
      return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
      e.preventDefault();
    if (down) this.keys.add(k);
    else this.keys.delete(k);
  }

  // ---- World ---------------------------------------------------------------

  // Place a building so its door sits at (x, y): the foot of its steps.
  private place(p: LabParams, k: BuildingKey, x: number, y: number): Inst {
    const b = p[k];
    const hs = b.scale * p.view.buildScale;
    const W = b.width * hs;
    const doorLocal = -W / 2 + W * b.doorX;
    const front =
      b.porchDepth > 0
        ? (b.porchDepth + (b.deckH > 0 ? Math.round(b.steps) * b.stepRun : 0)) *
          hs
        : 0;
    return { id: k, key: k, x: x - doorLocal, y: y - 2 - front };
  }

  private layout(p: LabParams): Inst[] {
    if (this.world === 'sample') return this.sampleLayout(p);
    return this.world === 'farm' ? this.farmLayout(p) : this.riverLayout(p);
  }

  // A new building, placed so its way in starts at (x, y). The old scheme
  // puts the matching first-lab building at the same door.
  private placeKit(p: LabParams, k: KitKey, x: number, y: number): Inst {
    const a = withArt(p);
    if (a.art.scheme === 'old')
      return { ...this.place(p, OLD_OF[k], x, y), id: k, key: k };
    const b = a.kit[k];
    const sp = turnSpec(makeSpec(b, p.view.buildScale), b.facing);
    return { id: k, key: k, x: x - sp.door[0], y: y - sp.door[1] };
  }

  private sampleLayout(p: LabParams): Inst[] {
    const F = FARMHOUSE_DOOR,
      W = WORKSHOP_DOOR,
      L = LODGE_DOOR;
    const list: Inst[] = [
      this.placeKit(p, 'farmhouse', F.x, F.y),
      this.placeKit(p, 'workshop', W.x, W.y),
      this.placeKit(p, 'lodge', L.x, L.y),
      {
        id: 'bridgeWood',
        key: 'bridgeWood',
        x: BRIDGES.wood.x,
        y: BRIDGES.wood.y,
      },
      {
        id: 'bridgeStone',
        key: 'bridgeStone',
        x: BRIDGES.stone.x,
        y: BRIDGES.stone.y,
      },
      { id: 'mailbox', key: 'mailbox', x: F.x + 18, y: F.y + 30 },
      { id: 'barrel', key: 'barrel', x: 122, y: 192 },
      { id: 'barrel2', key: 'barrel', x: W.x - 40, y: W.y + 2 },
      { id: 'crate', key: 'crate', x: W.x - 25, y: W.y + 6 },
      { id: 'crate2', key: 'crate', x: W.x + 30, y: W.y + 4 },
      // An outdoor table with a chair on each side, each facing it.
      { id: 'table', key: 'table', x: 100, y: 252 },
      { id: 'chairN', key: 'chair', x: 100, y: 241, face: 'down' },
      { id: 'chairS', key: 'chair', x: 100, y: 263, face: 'up' },
      { id: 'chairW', key: 'chair', x: 82, y: 252, face: 'right' },
      { id: 'chairE', key: 'chair', x: 118, y: 252, face: 'left' },
      { id: 'pot1', key: 'pot', x: L.x - 18, y: L.y + 2 },
      { id: 'pot2', key: 'pot', x: L.x + 18, y: L.y + 2 },
    ];
    // Lived-in things round the houses (scheme B draws them).
    if (withArt(p).art.scheme === 'B')
      list.push(
        { id: 'woodpile', key: 'pot', art: 'woodpile', x: 252, y: 194 },
        { id: 'fl1', key: 'pot', art: 'flowers', x: 140, y: 196 },
        { id: 'fl2', key: 'pot', art: 'flowers', x: 224, y: 196 },
        { id: 'bucket', key: 'pot', art: 'bucket', x: 112, y: 196 },
        { id: 'sack', key: 'pot', art: 'sack', x: W.x + 40, y: W.y + 10 },
        { id: 'sack2', key: 'pot', art: 'sack', x: W.x + 48, y: W.y + 6 },
        { id: 'bucket2', key: 'pot', art: 'bucket', x: W.x - 32, y: W.y + 12 },
        {
          id: 'woodpile2',
          key: 'pot',
          art: 'woodpile',
          x: L.x - 44,
          y: L.y - 4,
        },
        { id: 'fl3', key: 'pot', art: 'flowers', x: L.x - 30, y: L.y + 8 },
        { id: 'fl4', key: 'pot', art: 'flowers', x: L.x + 30, y: L.y + 8 },
      );
    // A wooden fence along the yard's west side, then a dry-stone wall
    // round the workshop's garden.
    const gap = Math.max(8, p.props.fence.extra) * p.props.fence.scale;
    let i = 0,
      x = 40;
    for (; x + gap <= 160.01; x += gap)
      list.push({ id: `f${i++}`, key: 'fence', x, y: 290 });
    list.push({ id: 'fend', key: 'fencePost', x, y: 290 });
    const sw = p.props.stonewall;
    const seg = Math.max(6, sw.w * sw.scale);
    i = 0;
    for (let wx = 506 + seg / 2; wx <= 690 - seg / 2; wx += seg)
      list.push({ id: `w${i++}`, key: 'stonewall', x: wx, y: 300 });
    for (let wy = 300 + seg; wy <= 300 + seg * 3 + 0.01; wy += seg)
      list.push({ id: `wv${i++}`, key: 'stonewallV', x: 509, y: wy });
    return list;
  }

  private farmLayout(p: LabParams): Inst[] {
    const d = FARM_DOOR;
    const list: Inst[] = [
      this.place(p, 'house', d.x, d.y),
      this.place(p, 'cabin', CABIN_DOOR.x, CABIN_DOOR.y),
      this.place(p, 'stone', STONE_DOOR.x, STONE_DOOR.y),
      { id: 'mailbox', key: 'mailbox', x: d.x + 52, y: d.y - 4 },
      { id: 'pot1', key: 'pot', x: d.x - 128, y: d.y - 2 },
      { id: 'pot2', key: 'pot', x: d.x - 116, y: d.y + 4 },
      { id: 'barrel', key: 'barrel', x: STONE_DOOR.x - 34, y: STONE_DOOR.y },
      { id: 'crate', key: 'crate', x: STONE_DOOR.x - 20, y: STONE_DOOR.y + 4 },
      { id: 'table', key: 'table', x: 448, y: 168 },
      { id: 'chair1', key: 'chair', x: 439, y: 153 },
      { id: 'chair2', key: 'chair', x: 457, y: 153 },
      { id: 'crate2', key: 'crate', x: 176, y: 404 },
    ];
    const gap = Math.max(8, p.props.fence.extra) * p.props.fence.scale;
    const run = (a: number, b: number, y: number, tag: string) => {
      let x = a,
        i = 0;
      for (; x + gap <= b + 0.01; x += gap)
        list.push({ id: `${tag}${i++}`, key: 'fence', x, y });
      list.push({ id: `${tag}end`, key: 'fencePost', x, y });
    };
    // Back fence along the meadow; the field's fence with a gate gap.
    run(0, FARM_W, 78, 'fb');
    run(344, 408, 200, 'ft');
    run(440, 504, 200, 'ft2');
    run(344, 504, 286, 'fs');
    // Dry-stone garden walls (segments), with a gap in the south wall.
    const sw = p.props.stonewall;
    const seg = Math.max(6, sw.w * sw.scale);
    const G = GARDEN;
    const wall = (x0: number, x1: number, y: number, tag: string) => {
      let i = 0;
      for (let x = x0 + seg / 2; x <= x1 - seg / 2 + 0.01; x += seg)
        list.push({ id: `${tag}${i++}`, key: 'stonewall', x, y });
    };
    const wallV = (x: number, y0: number, y1: number, tag: string) => {
      let i = 0;
      for (let y = y0 + seg; y <= y1 + 0.01; y += seg)
        list.push({ id: `${tag}${i++}`, key: 'stonewallV', x, y });
    };
    wall(G.x0, G.x1, G.y0, 'wn');
    wall(G.x0, 136, G.y1, 'ws');
    wall(168, G.x1, G.y1, 'ws2');
    wallV(G.x0 + 3, G.y0, G.y1 - seg, 'ww');
    wallV(G.x1 - 3, G.y0, G.y1 - seg, 'we');
    return list;
  }

  private riverLayout(p: LabParams): Inst[] {
    const hi = this.place(p, 'house', DOOR_X, PATH_Y);
    const hx = hi.x,
      hy = hi.y;
    const list: Inst[] = [
      { id: 'house', key: 'house', x: hx, y: hy },
      { id: 'stone', key: 'stone', x: 524, y: 252 },
      { id: 'stairs', key: 'stairs', x: 432, y: 312 },
      { id: 'mailbox', key: 'mailbox', x: 258, y: 214 },
      { id: 'barrel', key: 'barrel', x: 306, y: 200 },
      { id: 'crate', key: 'crate', x: 322, y: 203 },
      { id: 'barrel2', key: 'barrel', x: 636, y: 474 },
      { id: 'crate2', key: 'crate', x: 652, y: 478 },
      { id: 'pot1', key: 'pot', x: DOOR_X - 20, y: PATH_Y - 3 },
      { id: 'pot2', key: 'pot', x: DOOR_X + 22, y: PATH_Y - 3 },
      { id: 'pot3', key: 'pot', x: 500, y: 266 },
      { id: 'table', key: 'table', x: 150, y: 234 },
      { id: 'chair1', key: 'chair', x: 141, y: 219 },
      { id: 'chair2', key: 'chair', x: 159, y: 219 },
    ];
    // Fence along the yard, with a gap for the road.
    const gap = Math.max(8, p.props.fence.extra) * p.props.fence.scale;
    const run = (a: number, b: number, tag: string) => {
      let x = a,
        i = 0;
      for (; x + gap <= b + 0.01; x += gap)
        list.push({ id: `${tag}${i++}`, key: 'fence', x, y: 252 });
      list.push({ id: `${tag}end`, key: 'fencePost', x, y: 252 });
    };
    run(112, 214, 'fl');
    run(250, 330, 'fr');
    return list;
  }

  private projection(p: LabParams) {
    const v = p.view;
    return { kx: v.kx, ky: v.ky, kz: v.kz, sh: v.sh };
  }
  // World (ground) point to screen, before the camera.
  private sp(x: number, y: number, p: LabParams): [number, number] {
    const v = p.view;
    return [x * v.kx + y * v.sh, y * v.ky];
  }

  private built(inst: Inst, p0: LabParams): Cached {
    const p = withArt(p0);
    const v = p.view,
      art = p.art,
      sc = art.scheme;
    const viewKey = [
      v.kx,
      v.ky,
      v.kz,
      v.sh,
      v.sunDir,
      v.sunLen,
      v.ambient,
      v.sun,
      v.outline,
      v.contactW,
      v.buildScale,
      v.propTop,
      v.propTall,
      sc,
      sc === 'old' ? '' : JSON.stringify(art),
    ].join(',');
    const light = (contact: number) => ({
      dir: v.sunDir,
      len: v.sunLen,
      ambient: v.ambient,
      sun: v.sun,
      outline: v.outline,
      contact,
      contactW: v.contactW,
    });
    const q = (top: number, tall: number) => ({
      kx: v.kx,
      ky: v.ky * top,
      kz: v.kz * tall,
      sh: v.sh,
    });
    const B = {
      outline: art.bOutline,
      hue: art.hue,
      detail: art.detail,
      eaveShadow: art.eaveShadow,
    };
    let key: string, make: () => Built;
    if (isKit(inst.key)) {
      const kk = inst.key;
      if (sc === 'old') {
        const b = p[OLD_OF[kk]];
        key = kk + JSON.stringify(b) + viewKey;
        make = () =>
          buildObject(building(b, v.buildScale), v, b.top, b.tall, b.contact);
      } else {
        const b = p.kit[kk];
        key = kk + JSON.stringify(b) + viewKey;
        make = () => {
          const out = kitSolids(b, v.buildScale, sc === 'B');
          return renderArt(
            out.solids,
            q(1, 1),
            light(b.contact),
            out,
            art,
            sc === 'B' ? 'H' : sc,
          );
        };
      }
    } else if (isBuilding(inst.key)) {
      const b = p[inst.key];
      key = inst.key + JSON.stringify(b) + viewKey;
      make = () => {
        const out = building(b, v.buildScale);
        if (sc === 'A' || sc === 'C')
          return renderArt(
            out.solids,
            q(b.top, b.tall),
            light(b.contact),
            out,
            art,
            sc,
          );
        return buildObject(out, v, b.top, b.tall, b.contact);
      };
    } else {
      const kind = propKind(inst.key);
      const pp = p.props[kind];
      key =
        inst.key +
        (inst.art ?? '') +
        (inst.face ?? '') +
        (inst.art ? inst.id : '') +
        JSON.stringify(pp) +
        viewKey;
      const fn =
        inst.key === 'fencePost'
          ? fencePost
          : inst.key === 'stonewallV'
            ? stonewallV
            : kind === 'bridgeWood'
              ? bridgeWood
              : kind === 'bridgeStone'
                ? bridgeStone
                : PROP_BUILDERS[kind]!;
      const qq = q(pp.top * v.propTop, pp.tall * v.propTall);
      const furn: FurnKind | null =
        inst.art ??
        ((FURNITURE as readonly string[]).includes(inst.key)
          ? (inst.key as FurnKind)
          : null);
      make = () => {
        if (sc === 'B' && furn)
          return paintFurnB(
            inst.art ?? furn,
            inst.face ?? 'down',
            inst.id.length * 7 + inst.id.charCodeAt(inst.id.length - 1),
            light(0.5 * pp.shadow),
            B.outline,
            B.hue,
          );
        if (sc === 'B' && B_PROPS.has(inst.key))
          return paintPropB(
            inst.key as PropB,
            pp,
            qq,
            light(0.5 * pp.shadow),
            B.outline,
            B.hue,
          );
        const out = fn(pp, pp.scale);
        if (sc === 'A' || sc === 'C')
          return renderArt(
            out.solids,
            qq,
            light(0.5 * pp.shadow),
            out,
            art,
            sc,
          );
        return buildObject(
          out,
          v,
          pp.top * v.propTop,
          pp.tall * v.propTall,
          0.5 * pp.shadow,
        );
      };
    }
    let c = this.cache.get(key);
    if (!c) {
      const t0 = performance.now();
      const b = make();
      this.info.build = Math.round(performance.now() - t0);
      c = {
        b,
        layers: b.layers.map((l) => toCanvas(b.w, b.h, l.rgba)),
        shadow: alphaCanvas(b.w, b.h, b.shadow),
      };
      if (this.cache.size > 400) this.cache.clear();
      this.cache.set(key, c);
    }
    return c;
  }

  // Raised surfaces (porch, steps, stair landing) lift whoever stands there.
  private elevation(x: number, y: number, insts: Inst[], p: LabParams) {
    let h = 0,
      kz = p.view.kz;
    for (const inst of insts) {
      const isBridge = inst.key === 'bridgeWood' || inst.key === 'bridgeStone';
      if (
        !isBuilding(inst.key) &&
        !isKit(inst.key) &&
        inst.key !== 'stairs' &&
        !isBridge
      )
        continue;
      const c = this.built(inst, p);
      for (const f of c.b.floors) {
        const [a, b, cc, d] = f.r;
        if (
          x >= inst.x + a &&
          x <= inst.x + cc &&
          y >= inst.y + b &&
          y <= inst.y + d &&
          f.h > h
        ) {
          h = f.h;
          kz = isKit(inst.key)
            ? p.view.kz *
              (withArt(p).art.scheme === 'old' ? p[OLD_OF[inst.key]].tall : 1)
            : isBuilding(inst.key)
              ? p.view.kz * p[inst.key].tall
              : p.view.kz * p.props[propKind(inst.key)].tall * p.view.propTall;
        }
      }
    }
    return h * kz;
  }

  private solids(insts: Inst[], p: LabParams): Rect[] {
    const out: Rect[] = [];
    for (const inst of insts) {
      const c = this.built(inst, p);
      for (const [a, b, cc, d] of c.b.foot)
        out.push([inst.x + a, inst.y + b, inst.x + cc, inst.y + d]);
    }
    for (const t of this.nature)
      if (t.solid) {
        const [dx, dy, w, h] = t.solid;
        out.push([t.x + dx, t.y + dy, t.x + dx + w, t.y + dy + h]);
      }
    return out;
  }

  private blocked(x: number, y: number, solids: Rect[]) {
    if (x < 4 || y < 8 || x > this.mapW - 4 || y > this.mapH - 2) return true;
    if (this.world === 'sample') {
      if (y < 24) return true; // the north woods
      if (inStream(x, y + 1) && !onBridge(x, y)) return true;
    } else if (this.world === 'farm') {
      if (y < 82) return true; // behind the back fence
      if (inPond(x, y + 2)) return true;
    } else if (this.riverBlocked(x, y)) return true;
    for (const [a, b, c, d] of solids)
      if (x >= a - 3 && x <= c + 3 && y >= b - 1 && y <= d + 1) return true;
    return false;
  }
  private riverBlocked(x: number, y: number) {
    const onBridge =
      x >= BRIDGE.x + 8 &&
      x <= BRIDGE.x + 40 &&
      y >= BRIDGE.y0 &&
      y <= BRIDGE.y1;
    if (!onBridge) {
      if (
        x >= BRIDGE.x &&
        x < BRIDGE.x + 48 &&
        y >= BRIDGE.y0 &&
        y <= BRIDGE.y1
      )
        return true;
      if (y >= riverTop(x) - 2 && y < riverBottom(x) + 1) return true;
    }
    return false;
  }

  // ---- Update -------------------------------------------------------------

  private update() {
    const p = this.params();
    this.tick++;
    const k = this.keys;
    let dx = 0,
      dy = 0;
    if (k.has('a') || k.has('arrowleft')) dx -= 1;
    if (k.has('d') || k.has('arrowright')) dx += 1;
    if (k.has('w') || k.has('arrowup')) dy -= 1;
    if (k.has('s') || k.has('arrowdown')) dy += 1;
    const st = this.stick;
    if (!dx && !dy && Math.hypot(st.x, st.y) > 0.3) {
      // Four-direction walking, like the keys: the stronger axis wins.
      if (Math.abs(st.x) > Math.abs(st.y)) dx = Math.sign(st.x);
      else dy = Math.sign(st.y);
    }
    const pl = this.player;
    pl.moving = !!(dx || dy);
    if (pl.moving) {
      const sp = (k.has('shift') || st.run ? 1.8 : 1.05) / Math.hypot(dx, dy);
      const solids = this.solids(this.layout(p), p);
      const nx = pl.x + dx * sp,
        ny = pl.y + dy * sp;
      if (!this.blocked(nx, pl.y, solids)) pl.x = nx;
      if (!this.blocked(pl.x, ny, solids)) pl.y = ny;
      pl.face =
        Math.abs(dx) > Math.abs(dy) * 0.9
          ? dx < 0
            ? 'left'
            : 'right'
          : dy < 0
            ? 'up'
            : 'down';
      pl.walk += k.has('shift') ? 0.24 : 0.15;
      const t = this.trail;
      if (
        !t.length ||
        Math.hypot(t[t.length - 1].x - pl.x, t[t.length - 1].y - pl.y) > 1.5
      ) {
        t.push({ x: pl.x, y: pl.y });
        if (t.length > 120) t.shift();
      }
    }
    this.follow(this.pet, 18);
    this.follow(this.reeva, 38);
  }

  // Followers walk the player's own footsteps, so they only ever stand
  // where the player could stand.
  private follow(a: Actor, dist: number) {
    const t = this.trail;
    let need = dist,
      at = { x: this.player.x, y: this.player.y },
      target: { x: number; y: number } | null = null;
    for (let i = t.length - 1; i >= 0; i--) {
      const d = Math.hypot(t[i].x - at.x, t[i].y - at.y);
      if (d >= need) {
        const k = need / d;
        target = {
          x: at.x + (t[i].x - at.x) * k,
          y: at.y + (t[i].y - at.y) * k,
        };
        break;
      }
      need -= d;
      at = t[i];
    }
    if (!target) {
      a.moving = false;
      return;
    }
    const dx = target.x - a.x,
      dy = target.y - a.y;
    const d = Math.hypot(dx, dy);
    a.moving = d > 0.3;
    if (a.moving) {
      a.x = target.x;
      a.y = target.y;
      a.face =
        Math.abs(dx) > Math.abs(dy) * 0.9
          ? dx < 0
            ? 'left'
            : 'right'
          : dy < 0
            ? 'up'
            : 'down';
      a.walk += Math.min(0.24, d * 0.15);
    }
  }

  // ---- Drawing --------------------------------------------------------------

  private paint: Paint = (x, y, w, h, n) => {
    this.pc.fillStyle = PAL[n];
    this.pc.fillRect(x + 64, y + 92, w, h);
  };

  // Paint an actor at 1x into the scratch canvas with the game's own code.
  private paintActor(who: 'player' | 'reeva' | 'pet', a: Actor) {
    const pc = this.pc;
    pc.clearRect(0, 0, 160, 128);
    const step = a.moving ? Math.floor(a.walk * (8 / 6)) % 8 : -1;
    const pose = {
      ...still,
      face: (a.face === 'up' ? 'up' : a.face === 'down' ? 'down' : 'side') as
        | 'up'
        | 'down'
        | 'side',
      step,
      seconds: this.tick / 60,
      idle: a.moving ? 0 : 1,
    };
    if (who === 'player')
      actor(
        this.paint,
        undefined,
        0,
        a.moving ? Math.round(Math.sin((step * Math.PI) / 4) * 2) : 0,
        false,
        false,
        {},
        pose,
      );
    else if (who === 'reeva') {
      // Exactly as the game draws the companion.
      actor(
        this.paint,
        undefined,
        0,
        0,
        true,
        true,
        { shirt: 23, hair: 2 },
        { ...pose, step: a.moving ? (step + 2) % 8 : -1 },
      );
      this.paint(-6, -23, 11, 5, 16);
      this.paint(-7, -19, 14, 2, 11);
      this.paint(4, -7, 5, 6, 12);
    } else {
      const bob = a.moving ? Math.floor(a.walk * 2) % 2 : 0;
      scenery(
        (x, y, w, h, n) => this.paint(x, y - bob, w, h, n),
        () => false,
        'dog',
        0,
        0,
        this.tick / 60,
        true,
      );
    }
    return this.pix;
  }

  private sprite(
    c: CanvasRenderingContext2D,
    name: string,
    x: number,
    y: number,
    sx = 1,
    sy = 1,
    flip = false,
  ) {
    const f = this.atlas[name];
    if (!f) return;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(flip ? -sx : sx, sy);
    c.drawImage(this.img, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
    c.restore();
  }

  render(live: boolean) {
    const p = this.params(),
      o = this.opts(),
      v = p.view;
    const d = this.display;
    const dpr = window.devicePixelRatio || 1;
    const cw = Math.max(1, Math.round(d.clientWidth * dpr)),
      ch = Math.max(1, Math.round(d.clientHeight * dpr));
    if (d.width !== cw || d.height !== ch) {
      d.width = cw;
      d.height = ch;
    }
    const zoom = v.intZoom
      ? Math.max(1, Math.round(v.zoom))
      : Math.max(1, v.zoom);
    const z = zoom * dpr;
    const VW = Math.ceil(cw / z),
      VH = Math.ceil(ch / z);
    this.info.vw = VW;
    this.info.vh = VH;
    for (const b of [this.buf, this.shadowBuf, this.maskBuf, this.tmpBuf])
      if (b.width !== VW || b.height !== VH) {
        b.width = VW;
        b.height = VH;
      }
    const g = this.bctx;
    g.imageSmoothingEnabled = false;
    // Camera on the player's screen position, clamped to the map.
    const [px, py] = this.sp(this.player.x, this.player.y, p);
    const MW = this.mapW,
      MH = this.mapH,
      MT = this.mapTop;
    const corners = [
      this.sp(0, MT, p),
      this.sp(MW, MT, p),
      this.sp(0, MH, p),
      this.sp(MW, MH, p),
    ];
    const mx0 = Math.min(...corners.map((c) => c[0])),
      mx1 = Math.max(...corners.map((c) => c[0]));
    const my0 = Math.min(...corners.map((c) => c[1])) - 40,
      my1 = Math.max(...corners.map((c) => c[1]));
    const clamp = (val: number, a: number, b: number) =>
      b < a ? (a + b) / 2 : Math.max(a, Math.min(b, val));
    const tx = clamp(px - VW / 2, mx0, mx1 - VW),
      ty = clamp(py - VH / 2 - 8, my0, my1 - VH);
    if (!this.cam || Math.hypot(tx - this.cam.x, ty - this.cam.y) > 200)
      this.cam = { x: tx, y: ty };
    if (live && !o.paused) {
      this.cam.x += (tx - this.cam.x) * v.follow;
      this.cam.y += (ty - this.cam.y) * v.follow;
    }
    const cx = Math.round(this.cam.x),
      cy = Math.round(this.cam.y);
    // Ground, re-projected.
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1d3b2a';
    g.fillRect(0, 0, VW, VH);
    g.setTransform(v.kx, 0, v.sh, v.ky, -cx, -cy);
    const frames = this.groundFrames();
    if (frames.length)
      g.drawImage(frames[(this.tick >> 4) % 3], 0, this.mapTop);
    g.setTransform(1, 0, 0, 1, -cx, -cy);
    const river = this.world === 'river';
    // Bridge deck (flat) from the sample sheet.
    for (let y = 344; river && y < 408; y += 16) {
      const [sx, sy] = this.sp(BRIDGE.x, y, p);
      this.sprite(g, 'bridge_deck', sx, sy, v.kx, v.ky);
    }
    if (river) {
      const [sx, sy] = this.sp(BRIDGE.x + 24, 418, p);
      this.sprite(g, 'abutment', sx, sy, v.kx, v.ky);
    }
    const season = this.season;
    for (const t of this.nature)
      if (t.ground) {
        const [sx, sy] = this.sp(t.x, t.y, p);
        this.sprite(
          g,
          t.sprite
            .replace('{s}', season)
            .replace('{f}', String((this.tick >> 5) % 2)),
          sx,
          sy,
          v.kx,
          v.ky,
        );
      }
    const insts = this.layout(p);
    const items: Item[] = [];
    // Shadows go into one layer so overlaps do not double up.
    const sg = this.shadowBuf.getContext('2d')!;
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(0, 0, VW, VH);
    sg.setTransform(1, 0, 0, 1, -cx, -cy);
    const sun = (v.sunDir * Math.PI) / 180;
    const ssx = Math.cos(sun) * v.sunLen,
      ssy = Math.sin(sun) * v.sunLen;
    for (const inst of insts) {
      const c = this.built(inst, p);
      const [sx, sy] = this.sp(inst.x, inst.y, p);
      const kind: PropKind | null =
        isBuilding(inst.key) || isKit(inst.key) ? null : propKind(inst.key);
      const anchor = kind ? p.props[kind].anchor : 0;
      const X = Math.round(sx - c.b.ox),
        Y = Math.round(sy - c.b.oy + anchor);
      sg.drawImage(c.shadow, X, Y);
      c.b.layers.forEach((l, i) => {
        const [, ly] = this.sp(inst.x, inst.y + l.sort, p);
        items.push({
          sort: inst.y + l.sort,
          x0: X,
          y0: Y,
          x1: X + c.b.w,
          y1: Y + c.b.h,
          draw: (cc) => cc.drawImage(c.layers[i], X, Y),
          label: inst.id + (c.b.layers.length > 1 ? `·${i}` : ''),
          ax: sx,
          ay: ly,
        });
      });
    }
    // Hand-drawn nature: sprite, its cast shadow as a sheared silhouette.
    for (const t of this.nature) {
      if (t.ground) continue;
      const [sx, sy] = this.sp(t.x, t.y, p);
      if (t.sprite.startsWith('crop:')) {
        if (season === 'winter') continue;
        this.cropItem(t, sx, sy, p, items, sg, ssx, ssy, cx, cy);
        continue;
      }
      const name = t.sprite
        .replace('{s}', season)
        .replace('{n}', 'day')
        .replace('{f}', String((this.tick >> 5) % 2));
      const isTree = /^(oak|pine)/.test(name);
      const isBush = /^(bush|berrybush)/.test(name);
      const pp = isTree ? p.props.tree : isBush ? p.props.bush : null;
      const s = pp ? pp.scale : 1,
        sy2 = pp ? pp.scale * pp.top : 1;
      const f = this.atlas[name];
      if (!f) continue;
      const Y = sy + (pp ? pp.anchor : 0);
      // Schemes B and C draw their own trees and bushes.
      const ts = treeStyle(withArt(p).art);
      const gen =
        ts !== 'atlas' && (isTree || isBush)
          ? this.genTree(name, t.x * 7 + t.y, ts)
          : null;
      const draw = (cc: CanvasRenderingContext2D) => {
        if (gen) {
          cc.drawImage(
            gen.cv,
            Math.round(sx - gen.ax * s),
            Math.round(Y - gen.ay * sy2),
            gen.w * s,
            gen.h * sy2,
          );
          if (t.fruit && season !== 'winter') this.apples(cc, sx, Y, s, sy2);
          return;
        }
        if (isTree && pp && pp.extra !== 1) {
          // Trunk rows stretch; the crown sits on top of them.
          const split = name.startsWith('oak') ? 52 : 47;
          const trunk = f[3] - split,
            nt = trunk * pp.extra;
          cc.save();
          cc.translate(Math.round(sx), Math.round(Y));
          cc.scale(s, sy2);
          cc.drawImage(
            this.img,
            f[0],
            f[1] + split,
            f[2],
            trunk,
            -f[4],
            -f[5] + split + (trunk - nt),
            f[2],
            nt,
          );
          cc.drawImage(
            this.img,
            f[0],
            f[1],
            f[2],
            split,
            -f[4],
            -f[5] + (trunk - nt),
            f[2],
            split,
          );
          cc.restore();
        } else this.sprite(cc, name, sx, Y, s, sy2);
        if (t.fruit && season !== 'winter') this.apples(cc, sx, Y, s, sy2);
      };
      // New schemes: a soft, hand-painted oval under the plant, nudged
      // away from the sun like the shadows of buildings and furniture.
      const blob =
        withArt(p).art.scheme !== 'old' &&
        (isTree || isBush || /^(stump|rock)/.test(name));
      if (blob && v.sunLen > 0) {
        const cw = (gen ? gen.w : f[2]) * s;
        const bw = Math.max(8, Math.round(cw * (isTree ? 0.78 : 0.92))),
          bh = Math.max(4, Math.round(bw * (isTree ? 0.36 : 0.42)));
        const sh = this.blobShadow(bw, bh);
        const dx = Math.round(cw * 0.1 * Math.sign(ssx || 1)),
          dy = isTree ? 1 : 0;
        sg.drawImage(
          sh,
          Math.round(sx - bw / 2 + dx),
          Math.round(Y - bh / 2 - 1 + dy),
        );
      }
      // Silhouette shadow: each sprite row lands further along the sun.
      else if (
        (isTree || isBush || /^(stump|rock|lamp|bench)/.test(name)) &&
        v.sunLen > 0
      ) {
        const k = pp ? pp.shadow : 1;
        sg.save();
        sg.setTransform(
          1,
          0,
          -(ssx * v.kx + ssy * v.sh) * k,
          -ssy * v.ky * k,
          Math.round(sx) - cx,
          Math.round(Y) - cy,
        );
        sg.translate(-Math.round(sx), -Math.round(Y));
        draw(sg);
        sg.restore();
      }
      items.push({
        sort: t.y,
        x0: sx - f[4] * s,
        y0: Y - f[5] * sy2,
        x1: sx - f[4] * s + f[2] * s,
        y1: Y,
        draw,
        label: name.replace(/_(spring|summer|autumn|winter)|_day/, ''),
        ax: sx,
        ay: sy,
      });
    }
    // Bridge posts.
    for (const [x, y] of river
      ? [
          [BRIDGE.x + 3, 352],
          [BRIDGE.x + 45, 352],
          [BRIDGE.x + 3, 410],
          [BRIDGE.x + 45, 410],
        ]
      : []) {
      const [sx, sy] = this.sp(x, y, p);
      items.push({
        sort: y,
        x0: sx - 4,
        y0: sy - 16,
        x1: sx + 4,
        y1: sy,
        draw: (cc) => this.sprite(cc, 'bridge_post', sx, sy),
        label: 'post',
        ax: sx,
        ay: sy,
      });
    }
    // Actors.
    const actors: ['player' | 'reeva' | 'pet', Actor][] = [
      ['pet', this.pet],
      ['reeva', this.reeva],
      ['player', this.player],
    ];
    for (const [who, a] of actors) {
      const pp = p.props[who];
      const [sx, sy0] = this.sp(a.x, a.y, p);
      const lift = this.elevation(a.x, a.y, insts, p);
      const sy = sy0 - lift + pp.anchor;
      const s = v.charScale * pp.scale,
        st = s * pp.top;
      // Contact shadow under the feet.
      sg.fillStyle = '#000';
      sg.beginPath();
      sg.ellipse(
        Math.round(sx),
        Math.round(sy) - 0.5,
        (who === 'pet' ? 6 : 5.5) * s * pp.shadow,
        2 * s * pp.shadow,
        0,
        0,
        Math.PI * 2,
      );
      sg.fill();
      const flip = who === 'pet' ? a.face === 'right' : a.face === 'left';
      const w = (who === 'pet' ? 16 : 18) * s,
        h = (who === 'pet' ? 16 : 34) * st;
      const draw = (cc: CanvasRenderingContext2D) => {
        const pix = this.paintActor(who, a);
        cc.save();
        cc.translate(Math.round(sx), Math.round(sy));
        cc.scale(flip ? -s : s, st);
        cc.drawImage(pix, -64, -92);
        cc.restore();
      };
      items.push({
        sort: a.y,
        x0: sx - w / 2,
        y0: sy - h,
        x1: sx + w / 2,
        y1: sy,
        draw,
        actor: who,
        label: who,
        ax: sx,
        ay: sy,
      });
    }
    // Shadows, then everything sorted by its foot line.
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = v.shadow;
    g.drawImage(this.shadowBuf, 0, 0);
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, -cx, -cy);
    items.sort((a, b) => a.sort - b.sort);
    for (const it of items) it.draw(g);
    // A figure hidden behind something nearer shows as a faint outline.
    if (o.occlusion)
      items.forEach((it, i) => {
        if (!it.actor) return;
        const over = items
          .slice(i + 1)
          .filter(
            (q) =>
              !q.actor &&
              q.x0 < it.x1 &&
              q.x1 > it.x0 &&
              q.y0 < it.y1 &&
              q.y1 > it.y0,
          );
        if (!over.length) return;
        const m = this.maskBuf.getContext('2d')!;
        m.setTransform(1, 0, 0, 1, 0, 0);
        m.clearRect(0, 0, VW, VH);
        m.setTransform(1, 0, 0, 1, -cx, -cy);
        for (const q of over) q.draw(m);
        const t = this.tmpBuf.getContext('2d')!;
        t.setTransform(1, 0, 0, 1, 0, 0);
        t.globalCompositeOperation = 'source-over';
        t.clearRect(0, 0, VW, VH);
        t.setTransform(1, 0, 0, 1, -cx, -cy);
        it.draw(t);
        t.setTransform(1, 0, 0, 1, 0, 0);
        if (o.occlusion === 1) {
          t.globalCompositeOperation = 'source-in';
          t.fillStyle = '#26304d';
          t.fillRect(0, 0, VW, VH);
        }
        t.globalCompositeOperation = 'destination-in';
        t.drawImage(this.maskBuf, 0, 0);
        t.globalCompositeOperation = 'source-over';
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = o.occlusion === 1 ? 0.5 : 0.42;
        g.drawImage(this.tmpBuf, 0, 0);
        g.globalAlpha = 1;
        g.setTransform(1, 0, 0, 1, -cx, -cy);
      });
    // Debug layers.
    if (o.debugCollision) {
      g.fillStyle = 'rgba(255,40,40,0.28)';
      g.strokeStyle = 'rgba(255,60,60,0.9)';
      g.lineWidth = 1;
      for (const [a, b, c2, d2] of this.solids(insts, p)) {
        const pts = [
          this.sp(a, b, p),
          this.sp(c2, b, p),
          this.sp(c2, d2, p),
          this.sp(a, d2, p),
        ];
        g.beginPath();
        pts.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y)));
        g.closePath();
        g.fill();
      }
      g.fillStyle = 'rgba(80,200,255,0.25)';
      for (const inst of insts)
        for (const f of this.built(inst, p).b.floors) {
          const [a, b, c2, d2] = f.r;
          const pts = [
            this.sp(inst.x + a, inst.y + b, p),
            this.sp(inst.x + c2, inst.y + b, p),
            this.sp(inst.x + c2, inst.y + d2, p),
            this.sp(inst.x + a, inst.y + d2, p),
          ];
          g.beginPath();
          pts.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y)));
          g.closePath();
          g.fill();
        }
      g.fillStyle = '#ff3030';
      for (const [, a] of actors) {
        const [X, Y] = this.sp(a.x, a.y, p);
        g.fillRect(Math.round(X) - 3, Math.round(Y) - 1, 7, 2);
      }
    }
    if (o.debugAnchor || o.debugSort) {
      g.font = '5px monospace';
      items.forEach((it, i) => {
        if (
          it.x1 < cx ||
          it.x0 > cx + VW ||
          it.y1 < cy - 20 ||
          it.y0 > cy + VH + 20
        )
          return;
        if (o.debugSort) {
          g.fillStyle = 'rgba(255,230,0,0.85)';
          g.fillRect(Math.round(it.ax) - 6, Math.round(it.ay), 13, 1);
        }
        if (o.debugAnchor) {
          g.fillStyle = '#00e5ff';
          g.fillRect(Math.round(it.ax) - 2, Math.round(it.ay), 5, 1);
          g.fillRect(Math.round(it.ax), Math.round(it.ay) - 2, 1, 5);
        }
        if (o.debugSort) {
          const s = String(i);
          g.fillStyle = 'rgba(0,0,0,0.7)';
          g.fillRect(
            Math.round(it.ax) + 2,
            Math.round(it.ay) - 7,
            s.length * 3 + 2,
            6,
          );
          g.fillStyle = '#ffe600';
          g.fillText(s, Math.round(it.ax) + 3, Math.round(it.ay) - 2);
        }
      });
    }
    // Present at the display's size, pixel for pixel.
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.buf, 0, 0, VW * z, VH * z);
    if (live && o.loupe) {
      const L = 220 * dpr,
        lz = o.loupeZoom;
      const lx = o.loupe.x * dpr,
        ly = o.loupe.y * dpr;
      const src = L / lz;
      const ox = Math.min(cw - L - 8, lx + 24),
        oy = Math.max(8, ly - L - 24);
      c.save();
      c.beginPath();
      c.rect(ox, oy, L, L);
      c.clip();
      c.drawImage(d, lx - src / 2, ly - src / 2, src, src, ox, oy, L, L);
      c.restore();
      c.strokeStyle = '#f4e8c8';
      c.lineWidth = 2 * dpr;
      c.strokeRect(ox, oy, L, L);
    }
    if (live && !o.hideUi) {
      c.font = `${12 * dpr}px system-ui, sans-serif`;
      const lines = [
        `WASD / 方向键 移动 · Shift 跑 · 空格 暂停 · H 隐藏界面`,
        `俯视角 ${((Math.atan2(v.ky, v.kz) * 180) / Math.PI).toFixed(1)}° · 倍率 ${zoom}× · 视野 ${VW}×${VH} 游戏像素 · ${this.info.fps} fps · 建筑生成 ${this.info.build} ms`,
      ];
      c.fillStyle = 'rgba(20,24,30,0.62)';
      c.fillRect(8 * dpr, 8 * dpr, 560 * dpr, 40 * dpr);
      c.fillStyle = '#f4e8c8';
      lines.forEach((t, i) => c.fillText(t, 16 * dpr, (23 + i * 16) * dpr));
      if (o.paused) {
        c.fillStyle = 'rgba(20,24,30,0.7)';
        c.fillRect(cw / 2 - 60 * dpr, 12 * dpr, 120 * dpr, 30 * dpr);
        c.fillStyle = '#ffd27a';
        c.font = `bold ${15 * dpr}px system-ui, sans-serif`;
        c.fillText('已暂停', cw / 2 - 22 * dpr, 32 * dpr);
      }
    }
  }

  private apples(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    sy: number,
  ) {
    for (const [dx, dy] of APPLES) {
      const X = Math.round(x + dx * s),
        Y = Math.round(y + dy * sy);
      c.fillStyle = '#5a1a1a';
      c.fillRect(X, Y + 1, 3, 2);
      c.fillStyle = '#d23a2c';
      c.fillRect(X, Y, 3, 2);
      c.fillStyle = '#ff9a7a';
      c.fillRect(X, Y, 1, 1);
    }
  }

  // A crop: a small hand-drawn sprite (art simulation), sorted by its foot.
  private cropItem(
    t: FarmThing,
    sx: number,
    sy: number,
    p: LabParams,
    items: Item[],
    sg: CanvasRenderingContext2D,
    ssx: number,
    ssy: number,
    cx: number,
    cy: number,
  ) {
    const kind = t.sprite.slice(5);
    const cs = this.cropSprite(kind);
    if (!cs) return;
    const pp = p.props.crop;
    const s = pp.scale,
      st = pp.scale * pp.top;
    const Y = sy + pp.anchor;
    const draw = (cc: CanvasRenderingContext2D) => {
      cc.save();
      cc.translate(Math.round(sx), Math.round(Y));
      cc.scale(s, st);
      cc.drawImage(cs.c, -cs.ax, -cs.ay);
      cc.restore();
    };
    const v = p.view;
    if (v.sunLen > 0 && pp.shadow > 0) {
      sg.save();
      sg.setTransform(
        1,
        0,
        -(ssx * v.kx + ssy * v.sh) * pp.shadow,
        -ssy * v.ky * pp.shadow,
        Math.round(sx) - cx,
        Math.round(Y) - cy,
      );
      sg.translate(-Math.round(sx), -Math.round(Y));
      draw(sg);
      sg.restore();
    }
    items.push({
      sort: t.y,
      x0: sx - cs.ax * s,
      y0: Y - cs.ay * st,
      x1: sx + (cs.c.width - cs.ax) * s,
      y1: Y,
      draw,
      label: kind,
      ax: sx,
      ay: sy,
    });
  }

  // Character height on screen in display pixels (for same-height reference scaling).
  charScreenHeight() {
    const p = this.params();
    const pix = this.paintActor('player', {
      ...this.player,
      moving: false,
      face: 'down',
    });
    const data = this.pc.getImageData(0, 0, 160, 128).data;
    let top = 128,
      bot = 0;
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 160; x++)
        if (data[(y * 160 + x) * 4 + 3]) {
          top = Math.min(top, y);
          bot = Math.max(bot, y);
        }
    void pix;
    const zoom = p.view.intZoom ? Math.round(p.view.zoom) : p.view.zoom;
    return {
      game: bot - top + 1,
      css:
        (bot - top + 1) *
        p.view.charScale *
        p.props.player.scale *
        p.props.player.top *
        zoom,
    };
  }

  // ---- Gallery: one object, any scheme and facing, drawn on its own ----

  /** The player as the game draws it, standing, 1x; feet at (64, 92). */
  actorCanvas(who: 'player' | 'pet' = 'player', face: Face = 'down') {
    this.paintActor(who, { x: 0, y: 0, face, walk: 0, moving: false });
    const c = canvas(160, 128);
    c.getContext('2d')!.drawImage(this.pix, 0, 0);
    return c;
  }

  /** An object drawn by one scheme, its shadow under it; origin (ox, oy). */
  galleryItem(
    key: string,
    scheme: string,
    facing = 0,
    opt: { kit?: object; face?: FurnFace; art?: FurnKind } = {},
  ) {
    const base = withArt(this.params());
    const p = JSON.parse(JSON.stringify(base)) as typeof base;
    p.art.scheme = scheme as typeof p.art.scheme;
    if (isKit(key as Inst['key'])) {
      if (opt.kit)
        Object.assign(
          p.kit[key as KitKey],
          JSON.parse(JSON.stringify(opt.kit)),
        );
      p.kit[key as KitKey].facing = facing;
    }
    const c = this.built(
      {
        id: key + (opt.art ?? '') + (opt.face ?? ''),
        key: key as Inst['key'],
        x: 0,
        y: 0,
        face: opt.face,
        art: opt.art,
      },
      p,
    );
    const out = canvas(c.b.w, c.b.h);
    const g = out.getContext('2d')!;
    g.globalAlpha = p.view.shadow;
    g.drawImage(c.shadow, 0, 0);
    g.globalAlpha = 1;
    for (const l of c.layers) g.drawImage(l, 0, 0);
    return { cv: out, ox: c.b.ox, oy: c.b.oy, ms: this.info.build };
  }

  /** A tree or bush: 'atlas' (the game's own sprite), 'B' or 'C'. */
  galleryTree(kind: 'oak' | 'pine' | 'bush', style: string, seed = 3) {
    const name = `${kind}_${this.season}`;
    if (style !== 'atlas') {
      const t = this.genTree(name, seed, style);
      return { cv: t.cv, ox: t.ax, oy: t.ay };
    }
    const f = this.atlas[name];
    const c = canvas(f ? f[2] : 1, f ? f[3] : 1);
    if (f) this.sprite(c.getContext('2d')!, name, f[4], f[5]);
    return { cv: c, ox: f ? f[4] : 0, oy: f ? f[5] : 0 };
  }

  snapshot() {
    this.render(false);
    const c = canvas(this.display.width, this.display.height);
    c.getContext('2d')!.drawImage(this.display, 0, 0);
    return c;
  }

  teleport(x: number, y: number, face: Face = 'down') {
    this.player.x = x;
    this.player.y = y;
    this.player.face = face;
    this.trail = [];
    this.cam = null;
    // Companions come along, just behind.
    Object.assign(this.pet, { x: x - 10, y: y + 6, moving: false });
    Object.assign(this.reeva, { x: x - 22, y: y + 2, moving: false });
  }
}
