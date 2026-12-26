// Plan-D walkable GRAYBOX at 6400x4800 (dev-only route /arcade/world).
// Chunked ground (640 px), the game's own player, camera (whole-number
// "2x" view) and walking speed, the 6.3 farmhouse, a pet follower with
// path finding, a free ferry, a mine scene switch, waterfalls and waves.
// The question bank, answers, rewards and tasks are not changed: the two
// study entry points open the existing challenge card as a trial that
// records nothing. The player's place is kept in the save's own `worldD`
// field (worldSave.ts), never in the old map's fields.
import { useEffect, useRef, useState } from 'react';
import { actor, scenery, type Paint } from '../islandPixels';
import { still, type Pose } from '../islandWalker';
import { ART } from '../islandArt';
import { drawKit, castShadow } from '../islandKitHouses';
import IslandChallenge from '../IslandChallenge';
import { islandBank, type IslandCard } from '@/lib/islandBank';
import { recentKey } from '@/lib/islandProgress';
import { useLanguage } from '@/contexts/LanguageContext';
import { data, loadGrid, M, F, isFace as isFaceM, Solids, Walk, type Grid, type Building, type Prop } from './world';
import { setOverlay, shownCell, CHUNK, chunkJob, paintChunk, type ChunkJob, stepMax } from './paint';
import { plantSprites, TRUNK, TOWN_DECOR, formal, graybox, type Built } from './sprites';
import { propArt, type PropKind } from '@/viewlab/art/townProps';
import { cropArt, CROP_LABEL, type CropKind } from '@/viewlab/art/crops';
import { Soil, SOW_ORDER, type SoilTile } from './farm';
import { paintFarmGround } from './farmGround';
import { FARM_AREA, FARM_BUILDINGS, FARM_DROP, FARM_LAYOUTS, FARM_PROPS, FARM_TREES, LAYOUT_NAME, TILE, type LayoutId } from './farmPlan';
import { animalArt, type Action as AnimalAction } from '@/viewlab/art/animals';
import { petArt, PETS, PET_FRAMES, type PetKind, type PetDir, type PetAct } from '@/viewlab/art/pets';
import { makeHerd, stepHerd, beastFrame, type Beast } from './herd';
import { drawFarm, drawPetSheet, petActs } from './beastAtlas';
import { readWorldPos, withWorldPos, type WorldPos, type WorldScene } from './worldSave';

const WW = data.size[0], WH = data.size[1];
const CX = Math.ceil(WW / CHUNK), CY = Math.ceil(WH / CHUNK);
const FALLBACK_KEY = 'worldD-graybox-pos';
const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const CAP = coarse ? 9 : 16;

type Face = 'down' | 'up' | 'side';
type Walker = { x: number; y: number; level: number; face: Face; dir: 1 | -1; moving: boolean; dist: number; idle: number };
type Slot = { id: string; x: number; y: number; label: string; kind: 'study' | 'reserve' | 'ferry' | 'mine' | 'exit' | 'plot'; ferry?: number; plot?: number };

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// --------------------------------------------------------------- the mine
// -1 floor sample: a small cave of its own (960x720), reached by switching
// scenes at the mine entrance. No combat, no survival: walk, look, leave.
const MT = 16, MW = 60, MH = 45;
function mineMap() {
  const solid = new Uint8Array(MW * MH);
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const edge = x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2;
      const n = hash(x >> 2, y >> 2) * 0.6 + hash(x, y) * 0.4;
      solid[y * MW + x] = edge || n > 0.74 ? 1 : 0;
    }
  // carve the main tunnels so the floor is connected
  const carve = (x0: number, y0: number, x1: number, y1: number, r: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const X = x + dx, Y = y + dy;
        if (X > 1 && Y > 1 && X < MW - 2 && Y < MH - 2) solid[Y * MW + X] = 0;
      }
    }
  };
  carve(30, 41, 30, 26, 2); carve(30, 26, 12, 20, 2); carve(30, 26, 48, 14, 2); carve(12, 20, 10, 8, 1); carve(48, 14, 52, 34, 1);
  carve(26, 22, 34, 30, 3);
  return solid;
}
const MINE = { solid: mineMap(), exit: { x: 30 * MT + 8, y: 42 * MT }, sign: { x: 30 * MT + 8, y: 24 * MT }, ores: [[14, 19], [11, 9], [47, 15], [51, 30], [33, 28], [25, 25]] as [number, number][] };
function paintMine() {
  const c = document.createElement('canvas');
  c.width = MW * MT;
  c.height = MH * MT;
  const g = c.getContext('2d')!;
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const s = MINE.solid[y * MW + x];
      for (let j = 0; j < MT; j += 2)
        for (let i = 0; i < MT; i += 2) {
          const r = hash(x * MT + i, y * MT + j);
          g.fillStyle = s
            ? ['#1e1a1c', '#2a2428', '#342c30'][(r * 3) | 0]
            : ['#5a4a3a', '#64523e', '#6e5c46', '#4e4034'][(r * 4) | 0];
          g.fillRect(x * MT + i, y * MT + j, 2, 2);
        }
      // the lit lip of a wall over the floor below it
      if (s && y + 1 < MH && !MINE.solid[(y + 1) * MW + x]) {
        g.fillStyle = '#4a3e3a';
        g.fillRect(x * MT, y * MT + 10, MT, 6);
        g.fillStyle = '#5e5048';
        g.fillRect(x * MT, y * MT + 10, MT, 1);
      }
    }
  // rails into the cave
  g.fillStyle = '#3a2a1e';
  for (let y = 26 * MT; y < 43 * MT; y += 6) g.fillRect(30 * MT - 6, y, 28, 3);
  g.fillStyle = '#8a8a8a';
  g.fillRect(30 * MT - 4, 26 * MT, 2, 17 * MT);
  g.fillRect(30 * MT + 18, 26 * MT, 2, 17 * MT);
  return c;
}

// ------------------------------------------------------------- props
const PROP_BOX: Record<string, [number, number]> = {
  boulder: [12, 6], standing: [6, 4], lamp: [4, 3], bench: [16, 4], fountain: [38, 20], well: [22, 14], statue: [8, 6],
  stall: [24, 10], crates: [10, 6], barrels: [8, 6], bandstand: [30, 20], beehive: [6, 4], ruinpillar: [7, 5], seastack: [18, 10],
  timber: [16, 6], anvil: [6, 4], playground: [24, 14], board: [14, 3], beacon: [8, 8], picnic: [14, 6], turtle: [8, 4], parasol: [2, 2],
};
// Props built as small solids (townProps.ts): the old flat kinds map onto
// them, and the formal buildings bring their own dressing (TOWN_DECOR).
const SOLID: Record<string, PropKind> = {
  bench: 'bench', lamp: 'lamppost', fountain: 'fountain', well: 'well', stall: 'producestand', crates: 'crates',
  barrels: 'barrel', board: 'noticeboard', picnic: 'cafetable', beehive: 'haybale',
  standing: 'menhir', boulder: 'boulder',
};
const solidCanvas = new Map<string, { c: HTMLCanvasElement; ox: number; oy: number; w: number }>();
function solidOf(kind: PropKind, v: number) {
  const key = kind + v;
  let s = solidCanvas.get(key);
  if (!s) {
    const a = propArt(kind, v);
    const c = document.createElement('canvas');
    c.width = a.w;
    c.height = a.h;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), a.w, a.h), 0, 0);
    s = { c, ox: a.ox, oy: a.oy, w: a.foot ? a.foot[2] - a.foot[0] : 8 };
    solidCanvas.set(key, s);
  }
  return s;
}
const beastCanvas = new Map<string, HTMLCanvasElement>();
/** Pet walk / run cycle lengths (world px), from petModels strides. */
const PET_CYC: Record<string, [number, number]> = { golden: [5.5, 17], shiba: [4.9, 15.2], corgi: [3.7, 11.4], collie: [5.8, 18], orangecat: [4, 12.4], tuxedo: [4, 12.4], rabbit: [4.6, 14.3] };
function drawBeast(c: CanvasRenderingContext2D, b: Beast) {
  if (b.sheet) {
    // round I: baked 3D-model atlas
    if (b.sheet.startsWith('pet:')) {
      const br = b.sheet.slice(4);
      const act = b.act === 'walk' ? 'walk' : b.act === 'sleep' ? 'sleep' : b.act === 'eat' ? (br === 'rabbit' ? 'eat' : 'sit') : 'idle';
      const n = petActs(br)[act] ?? 2;
      const f = act === 'walk' ? Math.floor((b.dist / PET_CYC[br][0]) * n) % n : act === 'idle' ? (Math.floor(b.f * 1.1 + b.seed * 0.01) % 9 < n ? Math.floor(b.f * 1.1 + b.seed * 0.01) % 9 : 0) : Math.floor(b.f * 1.2) % n;
      if (drawPetSheet(c, br, act, b.dir, f, b.x, b.y)) return;
    } else {
      const act = b.swim ? 'swim' : b.act;
      if (drawFarm(c, b.sheet, act, b.dir, beastFrame(b), b.x, b.y)) return;
      return; // atlas still loading: draw nothing for a frame rather than the old sprite
    }
  }
  const f = beastFrame(b);
  const key = `${b.kind}${b.dir}${b.act}${f}`;
  let cv = beastCanvas.get(key);
  if (!cv) {
    const a = animalArt(b.kind, b.dir, (["idle", "walk", "eat", "sleep", "fly"].includes(b.act) ? b.act : "idle") as AnimalAction, f);
    cv = document.createElement('canvas');
    cv.width = a.w;
    cv.height = a.h;
    cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), a.w, a.h), 0, 0);
    beastCanvas.set(key, cv);
  }
  c.drawImage(cv, Math.round(b.x - 20), Math.round(b.y - 32));
}
type CropProp = Prop & { crop: CropKind; st: number };
const cropCanvas = new Map<string, HTMLCanvasElement>();
function cropOf(kind: CropKind, stage: number, frame: number) {
  const key = `${kind}${stage}${frame}`;
  let c = cropCanvas.get(key);
  if (!c) {
    const a = cropArt(kind, stage, frame);
    c = document.createElement('canvas');
    c.width = a.w;
    c.height = a.h;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), a.w, a.h), 0, 0);
    cropCanvas.set(key, c);
  }
  return c;
}
/** A crop: a gentle sway, out of step with its neighbours. */
function drawCrop(c: CanvasRenderingContext2D, x: number, y: number, kind: CropKind, stage: number, t: number) {
  const ph = Math.sin(t * 1.6 + x * 0.37 + y * 0.11) + Math.sin(t * 0.7 + x * 0.05) * 0.5;
  const frame = stage < 2 ? 1 : ph > 0.9 ? 2 : ph < -0.9 ? 0 : 1;
  c.drawImage(cropOf(kind, stage, frame), Math.round(x - 14), Math.round(y - 41));
}
function drawProp(c: CanvasRenderingContext2D, p: Prop, t: number) {
  const sk = (p.k.startsWith('+') ? p.k.slice(1) : SOLID[p.k]) as PropKind | undefined;
  if (sk) {
    const s = solidOf(sk, p.h ?? (p.k === 'standing' ? 1 + (Math.round(p.x) % 3) : 1));
    // a soft contact shadow, then the prop on its foot
    c.fillStyle = 'rgba(28,40,24,0.28)';
    const sw = Math.round(s.w + 4);
    c.fillRect(Math.round(p.x - sw / 2 + 2), Math.round(p.y - 1), sw, 2);
    c.fillRect(Math.round(p.x - sw / 2 + 4), Math.round(p.y + 1), sw - 4, 1);
    c.drawImage(s.c, Math.round(p.x - s.ox), Math.round(p.y - s.oy));
    if (sk === 'fountain') {
      const k = Math.floor(t * 6) % 3;
      c.fillStyle = '#e8f6f8';
      c.fillRect(Math.round(p.x - 1 - k), Math.round(p.y - 33 + k), 1, 2);
      c.fillRect(Math.round(p.x + 1 + k), Math.round(p.y - 33 + k), 1, 2);
      c.fillRect(Math.round(p.x - 6 + ((t * 9) | 0) % 12), Math.round(p.y - 15), 2, 1);
    }
    return;
  }
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(p.x + x), Math.round(p.y + y), w, h);
  };
  const v = hash(p.x, p.y);
  switch (p.k) {
    case 'boulder': {
      const w = 10 + Math.round(v * 8);
      r(-w / 2, -7, w, 7, '#6a6258'); r(-w / 2 + 1, -9, w - 3, 3, '#8a8274'); r(-w / 2 + 2, -9, 3, 1, '#aaa292'); r(-w / 2, -1, w, 1, '#3e3a34');
      break;
    }
    case 'standing': r(-3, -14, 6, 14, '#7a7468'); r(-3, -14, 2, 14, '#9a9486'); r(-3, -1, 6, 1, '#3e3a34'); break;
    case 'lamp': r(0, -18, 1, 18, '#2a2a2e'); r(-2, -22, 5, 4, '#f2d890'); r(-2, -23, 5, 1, '#2a2a2e'); break;
    case 'bench': r(-7, -6, 14, 2, '#8a5a30'); r(-7, -9, 14, 2, '#7a5028'); r(-6, -4, 1, 4, '#3a2a1e'); r(5, -4, 1, 4, '#3a2a1e'); break;
    case 'fountain': {
      r(-12, -8, 24, 8, '#9a9488'); r(-10, -7, 20, 5, '#5aa6b0'); r(-1, -18, 3, 12, '#b8b2a4');
      const s = Math.sin(t * 6) > 0 ? 1 : 0;
      r(-3 - s, -22, 7 + 2 * s, 3, '#d8f0f0');
      break;
    }
    case 'well': r(-6, -8, 12, 8, '#8a8274'); r(-5, -7, 10, 3, '#2a3a44'); r(-7, -20, 1, 12, '#6a4a2e'); r(6, -20, 1, 12, '#6a4a2e'); r(-8, -22, 16, 3, '#8a3a2e'); break;
    case 'statue': r(-4, -6, 8, 6, '#9a9488'); r(-2, -20, 4, 14, '#b8b2a4'); r(-3, -23, 6, 4, '#c8c2b4'); break;
    case 'stall': r(-9, -8, 18, 8, '#8a5a30'); r(-9, -18, 18, 4, '#d86a4a'); for (let i = -9; i < 9; i += 4) r(i, -18, 2, 4, '#f4f0e0'); r(-7, -9, 4, 2, '#e8c040'); r(0, -9, 4, 2, '#c84a3a'); break;
    case 'crates': r(-5, -8, 10, 8, '#9a6a3a'); r(-5, -8, 10, 1, '#b8844a'); r(-1, -8, 1, 8, '#6a4a2a'); break;
    case 'barrels': r(-4, -9, 8, 9, '#7a5028'); r(-4, -7, 8, 1, '#3a3a3a'); r(-4, -3, 8, 1, '#3a3a3a'); break;
    case 'bandstand': r(-15, -6, 30, 6, '#c8bca0'); r(-14, -26, 2, 20, '#f4f0e0'); r(12, -26, 2, 20, '#f4f0e0'); r(-17, -30, 34, 5, '#3a6a8a'); break;
    case 'beehive': r(-3, -8, 6, 8, '#e0b050'); r(-3, -6, 6, 1, '#a87a30'); r(-3, -3, 6, 1, '#a87a30'); break;
    case 'ruinpillar': r(-3, -18 + Math.round(v * 6), 7, 18 - Math.round(v * 6), '#a8a090'); r(-3, -18 + Math.round(v * 6), 2, 18, '#c4bcaa'); r(-4, -1, 9, 1, '#4a463e'); break;
    case 'seastack': r(-9, -26, 18, 26, '#5e5850'); r(-9, -26, 5, 26, '#7a7266'); r(-10, -2, 20, 2, '#e8f4f0'); break;
    case 'timber': r(-8, -6, 16, 3, '#8a5a30'); r(-8, -3, 16, 3, '#7a5028'); break;
    case 'anvil': r(-3, -6, 6, 2, '#3a3a40'); r(-1, -4, 2, 4, '#3a3a40'); break;
    case 'playground': r(-12, -14, 2, 14, '#c84a3a'); r(10, -14, 2, 14, '#c84a3a'); r(-12, -15, 24, 2, '#3a6aa8'); r(-4, -8, 6, 1, '#4a3a2a'); break;
    case 'board': r(-7, -14, 14, 9, '#8a5a30'); r(-6, -13, 12, 7, '#e8dcc0'); r(-6, -5, 1, 5, '#5a3a1e'); r(5, -5, 1, 5, '#5a3a1e'); break;
    case 'beacon': r(-4, -10, 8, 10, '#9a9488'); r(-3, -14, 6, 4, '#f0a040'); break;
    case 'picnic': r(-7, -6, 14, 3, '#9a6a3a'); r(-6, -3, 1, 3, '#5a3a1e'); r(5, -3, 1, 3, '#5a3a1e'); r(-7, -9, 14, 1, '#c84a3a'); break;
    case 'campfire': r(-4, -2, 8, 2, '#5a3a1e'); r(-2, -5 - (Math.sin(t * 9) > 0 ? 1 : 0), 4, 3, '#f0a040'); r(-1, -7, 2, 2, '#f8e070'); break;
    case 'parasol': r(0, -16, 1, 16, '#6a4a2e'); r(-8, -19, 17, 3, v > 0.5 ? '#e86a5a' : '#4aa0c8'); break;
    case 'deckchair': r(-5, -4, 10, 3, '#f4f0e0'); r(-5, -7, 3, 3, '#4aa0c8'); break;
    case 'turtle': {
      const dx = Math.round(Math.sin(t * 0.3 + v * 9) * 6);
      r(-4 + dx, -4, 8, 4, '#4a6a3a'); r(-3 + dx, -5, 6, 1, '#6a8a4a'); r(4 + dx, -3, 2, 2, '#8a9a6a');
      break;
    }
    case 'dock': for (let i = 0; i < 6; i++) r(-10 + i * 4, -3, 3, 6, '#8a5a30'); break;
    case 'plot':
      for (let y = 0; y < (p.h ?? 40); y += 6) r(0, y, p.w ?? 60, 2, '#7a5228');
      break;
    default: r(-3, -6, 6, 6, '#8a8a8a');
  }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
const BTN = { font: '600 13px system-ui', color: '#2a1e10', background: '#f2dfa8', border: '2px solid #6a4a24', borderRadius: 6, padding: '5px 10px' } as const;

// --------------------------------------------------------- the component
export default function WorldD() {
  const { t } = useLanguage();
  const ref = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [hud, setHud] = useState({ place: '', level: 0, scene: 'world' as WorldScene, x: 0, y: 0, fps: 0, chunks: '', prompt: '' });
  const [debug, setDebug] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [study, setStudy] = useState<null | { card: IslandCard; where: string }>(null);
  const [note, setNote] = useState('');
  const [labels, setLabels] = useState<{ x: number; y: number; text: string; gray?: boolean }[]>([]);
  const debugRef = useRef(debug);
  debugRef.current = debug;
  const studyRef = useRef(study);
  studyRef.current = study;
  const mapRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ act: () => void; touch: (x: number, y: number, on: boolean) => void } | null>(null);

  useEffect(() => {
    let alive = true, raf = 0;
    const cv = ref.current!, ctx = cv.getContext('2d')!;
    const pal = getComputedStyle(document.documentElement).getPropertyValue('--island-colors').trim().split(/\s+/);
    ART.forEach((c, i) => (pal[200 + i] = c));
    pal[11] = '#3c7f93'; pal[13] = '#5a9ea6'; pal[14] = '#b4ddd5'; pal[49] = '#2c6274';
    const plant = plantSprites(pal);
    let grid: Grid;
    let walk: Walk;
    const solids = new Solids();
    const keys = new Set<string>();
    let pointer: { x: number; y: number } | null = null;

    // ---------- view: the game's own whole-number scale ("2x" camera)
    let VW = 400, VH = 254, S = 2;
    let forceS = 0; // dev only: a fixed scale for layout checks
    const fit = () => {
      const el = box.current!;
      const bw = el.clientWidth, bh = el.clientHeight, dpr = devicePixelRatio || 1;
      const ratio = bw / Math.max(1, bh);
      const frame = 1.25 * (ratio < 1 ? Math.min(216, 250 * ratio) : Math.min(400, (innerHeight < 520 ? 130 : innerWidth <= 1100 ? 176 : 190) * ratio));
      const device = bw * dpr;
      S = forceS || Math.max(1, Math.round(device / frame));
      VW = Math.round(device / S);
      VH = Math.round((bh * dpr) / S);
      cv.width = VW;
      cv.height = VH;
      cv.style.width = (VW * S) / dpr + 'px';
      cv.style.height = (VH * S) / dpr + 'px';
      ctx.imageSmoothingEnabled = false;
    };
    fit();
    addEventListener('resize', fit);

    // ---------- objects, bucketed by chunk
    type Obj = { x: number; y: number; kind: 'tree' | 'bld' | 'prop'; t?: [number, number, string, number]; b?: Building; built?: Built; p?: Prop; top: number; w: number };
    const buckets: Obj[][] = Array.from({ length: CX * CY }, () => []);
    const put = (o: Obj) => {
      const k = Math.min(CY - 1, Math.max(0, Math.floor(o.y / CHUNK))) * CX + Math.min(CX - 1, Math.max(0, Math.floor(o.x / CHUNK)));
      buckets[k].push(o);
    };
    data.trees.push(...(FARM_TREES as typeof data.trees));
    // round H: the farm's own buildings (stable, tool shed, byre, duck
    // house); the graybox silo is a prop now
    data.buildings = data.buildings.filter((b) => !FARM_DROP.includes(b.id));
    for (const fb of FARM_BUILDINGS)
      if (!data.buildings.some((b) => b.id === fb.id)) data.buildings.push({ ...fb, roof: null, face: 'S', refs: '', graybox: false });
    for (const tr of data.trees) {
      put({ x: tr[0], y: tr[1], kind: 'tree', t: tr, top: 120, w: 110 });
      const tb = TRUNK[tr[2]];
      if (tb) solids.add({ x0: tr[0] - tb[0] / 2, y0: tr[1] - tb[1], x1: tr[0] + tb[0] / 2, y1: tr[1] + 1 });
    }
    // where to stand in front of each formal building's door
    const dressed: { town: keyof typeof TOWN_DECOR; id: string }[] = [];
    const farmWalls: [number, number, number, number][] = [];
    const farmDoors: [number, number][] = [];
    const doors = new Map<string, { x: number; y: number }>();
    for (const b of data.buildings) {
      const built = formal(b) ?? graybox(b);
      if (built.dy) {
        // a formal town building: its record now gives the front wall's foot
        b.y += built.dy;
        b.graybox = false;
      }
      if (built.kit) doors.set(b.id, { x: b.x + built.kit.anchors.steps.x, y: b.y + built.kit.anchors.steps.y + 3 });
      if (built.town) dressed.push({ town: built.town, id: b.id });
      put({ x: b.x, y: b.y + (built.kit ? 0 : b.d / 2), kind: 'bld', b, built, top: built.oy + 20, w: built.img.width + 40 });
      for (const [x0, y0, x1, y1] of built.foot) solids.add({ x0: b.x + x0, y0: b.y + y0, x1: b.x + x1, y1: b.y + y1 });
      if (b.x > FARM_AREA.x0 - 60 && b.x < FARM_AREA.x1 + 60 && b.y > FARM_AREA.y0 - 60 && b.y < FARM_AREA.y1 + 60) {
        for (const [x0, y0, x1, y1] of built.foot) farmWalls.push([b.x + x0, b.y + y0, b.x + x1, b.y + y1]);
        const d = doors.get(b.id);
        farmDoors.push(d ? [d.x, d.y] : [b.x, b.y + b.d / 2 + 4]);
      }
    }
    // the home farm's own props (farmPlan.ts)
    for (const [k, x, y, v] of FARM_PROPS) {
      const a = propArt(k, v ?? 1);
      const p: Prop = { k: '+' + k, x, y, h: v ?? 1 };
      put({ x, y, kind: 'prop', p, top: a.oy + 4, w: a.w + 8 });
      const f = a.foot;
      if (f && k !== 'jetty' && k !== 'pergola') solids.add({ x0: x + f[0], y0: y + f[1], x1: x + f[2], y1: y + f[3] + 1 });
    }
    for (const p of data.props) {
      put({ x: p.x, y: p.y, kind: 'prop', p, top: 40, w: 60 });
      const pb = PROP_BOX[p.k];
      const pf = p.k.startsWith('+') ? propArt(p.k.slice(1) as PropKind, p.h ?? 1).foot : null;
      if (pf) solids.add({ x0: p.x + pf[0], y0: p.y + pf[1], x1: p.x + pf[2], y1: p.y + pf[3] + 1 });
      else if (pb) solids.add({ x0: p.x - pb[0] / 2, y0: p.y - pb[1], x1: p.x + pb[0] / 2, y1: p.y + 1 });
    }

    // ---------- chunks: near-camera load, neighbour preload, far release
    const chunks = new Map<number, HTMLCanvasElement>();
    const stats = { painted: 0, evicted: 0, sync: 0, lastMs: 0, totalMs: 0, maxMs: 0, stallMs: 0, workMs: 0 };
    // Chunks are painted a few rows per frame (time budget), nearest first;
    // a chunk in view that is not ready yet is finished at once (a stall).
    const jobs = new Map<number, ChunkJob>();
    let queue: number[] = [];
    const finish = (k: number, j: ChunkJob) => {
      jobs.delete(k);
      chunks.set(k, j.canvas);
      stats.painted++; stats.lastMs = j.ms; stats.totalMs += j.ms; stats.maxMs = Math.max(stats.maxMs, j.ms);
    };
    const getChunk = (k: number, sync: boolean) => {
      const c = chunks.get(k);
      if (c) {
        chunks.delete(k);
        chunks.set(k, c);
        return c;
      }
      if (!sync) return null;
      const j = jobs.get(k) ?? chunkJob(grid, k % CX, Math.floor(k / CX), data.roads, data.widths);
      const t0 = performance.now();
      while (!j.step(1e9));
      stats.sync++;
      stats.stallMs = Math.max(stats.stallMs, performance.now() - t0);
      finish(k, j);
      return j.canvas;
    };
    const release = (keep: Set<number>) => {
      for (const k of chunks.keys()) {
        if (chunks.size <= CAP) break;
        if (!keep.has(k)) {
          chunks.delete(k);
          stats.evicted++;
        }
      }
      for (const k of jobs.keys()) if (!keep.has(k)) jobs.delete(k);
    };
    /** Work on queued chunks for at most `budget` ms this frame. */
    const work = (budget: number) => {
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < budget) {
        const k = queue[0];
        if (chunks.has(k)) { queue.shift(); continue; }
        let j = jobs.get(k);
        if (!j) jobs.set(k, (j = chunkJob(grid, k % CX, Math.floor(k / CX), data.roads, data.widths)));
        if (j.step(budget - (performance.now() - t0))) { finish(k, j); queue.shift(); }
      }
    };
    /** Wanted chunks: round the player, two ahead in the direction of travel. */
    const preload = (x: number, y: number, vx: number, vy: number) => {
      const ccx = Math.floor(x / CHUNK), ccy = Math.floor(y / CHUNK);
      const l = Math.hypot(vx, vy), ax = l > 0.1 ? vx / l : 0, ay = l > 0.1 ? vy / l : 0;
      const ring: [number, number][] = [[0, 0]];
      if (l > 0.1) ring.push([Math.round(ax), Math.round(ay)], [Math.round(ax * 2), Math.round(ay * 2)]);
      ring.push([1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]);
      const want: number[] = [];
      for (const [dx, dy] of ring) {
        const X = ccx + dx, Y = ccy + dy, k = Y * CX + X;
        if (X >= 0 && Y >= 0 && X < CX && Y < CY && !want.includes(k)) want.push(k);
      }
      queue = want.filter((k) => !chunks.has(k));
      return new Set(want);
    };

    // ---------- the walkers
    const me: Walker = { x: data.start[0], y: data.start[1], level: 0, face: 'down', dir: 1, moving: false, dist: 0, idle: 0 };
    const pet: Walker & { path: [number, number][]; repath: number; stuck: number; sit: number } = { ...me, path: [], repath: 0, stuck: 0, sit: 0 };
    const petStats = { teleports: 0, maxGap: 0, searches: 0, failed: 0, searchMs: 0 };
    // footprints: where the player has walked since the pet last had a clear
    // line to them. Every crumb is a spot the player stood on, so the pet can
    // always follow them over stairs and around cliffs.
    const trail: [number, number, number][] = [];
    let scene: WorldScene = 'world';
    let cam = { x: me.x - 200, y: me.y - 127 };
    let fade = 0, fadeTo: (() => void) | null = null;
    let ride: null | { ax: number; ay: number; bx: number; by: number; t: number; dur: number; to: [number, number]; name: string } = null;
    let mineArt: HTMLCanvasElement | null = null;
    const slots: Slot[] = [];
    const nearWalk = (x: number, y: number, r = 240) => {
      for (let d = 0; d <= r; d += 4)
        for (let a = 0; a < 16; a++) {
          const X = Math.round(x + Math.cos((a / 16) * 6.283) * d), Y = Math.round(y + Math.sin((a / 16) * 6.283) * d);
          const lv = walk.level(X, Y);
          if (walk.feet(X, Y, lv) >= 0) return { x: X, y: Y, level: lv };
          if (d === 0) break;
        }
      return null;
    };

    // ---------- pet path finding (8 px grid, around the pet and its goal)
    const findPath = (sx: number, sy: number, slv: number, tx: number, ty: number, limit = 9000, pad = 96, body = 3, G = 8) => {
      const x0 = Math.floor((Math.min(sx, tx) - pad) / G), y0 = Math.floor((Math.min(sy, ty) - pad) / G);
      const w = Math.ceil((Math.abs(sx - tx) + pad * 2) / G) + 1, h = Math.ceil((Math.abs(sy - ty) + pad * 2) / G) + 1;
      if (w * h > limit) return null;
      const idx = (x: number, y: number) => (y - y0) * w + (x - x0);
      const gs = new Float32Array(w * h).fill(1e9), from = new Int32Array(w * h).fill(-1), lvl = new Int8Array(w * h);
      // binary heap of [f, node]
      const hf: number[] = [], hn: number[] = [];
      const push = (fv: number, node: number) => {
        let i = hf.length;
        hf.push(fv); hn.push(node);
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (hf[p] <= hf[i]) break;
          [hf[p], hf[i]] = [hf[i], hf[p]]; [hn[p], hn[i]] = [hn[i], hn[p]];
          i = p;
        }
      };
      const pop = () => {
        const top = hn[0], lf = hf.pop()!, ln = hn.pop()!;
        if (hf.length) {
          hf[0] = lf; hn[0] = ln;
          let i = 0;
          for (;;) {
            const a = 2 * i + 1, b = a + 1;
            let m = i;
            if (a < hf.length && hf[a] < hf[m]) m = a;
            if (b < hf.length && hf[b] < hf[m]) m = b;
            if (m === i) break;
            [hf[m], hf[i]] = [hf[i], hf[m]]; [hn[m], hn[i]] = [hn[i], hn[m]];
            i = m;
          }
        }
        return top;
      };
      const s = idx(Math.floor(sx / G), Math.floor(sy / G)), goal = idx(Math.floor(tx / G), Math.floor(ty / G));
      const gx2 = goal % w, gy2 = Math.floor(goal / w);
      const hEst = (i: number) => Math.hypot((i % w) - gx2, Math.floor(i / w) - gy2);
      const closed = new Uint8Array(w * h);
      gs[s] = 0; lvl[s] = slv; push(hEst(s), s);
      let n = 0;
      while (hf.length && n++ < limit) {
        const cur = pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        if (cur === goal) break;
        const cx = cur % w, cy = Math.floor(cur / w);
        for (const [dx, dy] of DIRS) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = ny * w + nx;
          if (closed[ni]) continue;
          const g2 = gs[cur] + (dx && dy ? 1.414 : 1);
          if (g2 >= gs[ni]) continue;
          const nl = walk.feet((x0 + nx) * G + G / 2, (y0 + ny) * G + G / 2, lvl[cur], body);
          if (nl < 0) continue;
          gs[ni] = g2; from[ni] = cur; lvl[ni] = nl;
          push(g2 + hEst(ni), ni);
        }
      }
      if (from[goal] < 0) return null;
      const path: [number, number][] = [];
      for (let i = goal; i !== s && i >= 0; i = from[i]) path.unshift([(x0 + (i % w)) * G + G / 2, (y0 + Math.floor(i / w)) * G + G / 2]);
      return path;
    };

    // ---------- save: only the `worldD` field
    const activeId = () => {
      try {
        const id = localStorage.getItem(recentKey);
        return id && /^infinity-shore-v[345]-[0-9-]+$/.test(id) && localStorage.getItem(id) ? id : null;
      } catch {
        return null;
      }
    };
    const loadPos = (): WorldPos | null => {
      try {
        const id = activeId();
        if (id) {
          const p = readWorldPos(JSON.parse(localStorage.getItem(id)!));
          if (p) return p;
        }
        return readWorldPos({ worldD: JSON.parse(localStorage.getItem(FALLBACK_KEY) ?? 'null') });
      } catch {
        return null;
      }
    };
    let lastSave = 0;
    const savePos = () => {
      if (ride) return;
      const pos: WorldPos = { v: 1, x: me.x, y: me.y, level: scene === 'mine' ? -1 : me.level, scene, savedAt: Date.now() };
      try {
        const id = activeId();
        if (id) {
          const next = withWorldPos(localStorage.getItem(id)!, pos);
          if (next) localStorage.setItem(id, next);
        } else localStorage.setItem(FALLBACK_KEY, JSON.stringify(pos));
      } catch {
        /* storage full or blocked: the graybox keeps going */
      }
    };

    // ---------- the home farm's soil (farm.ts): any open lawn in the field
    // zone can be broken and planted, and the beds already there worked.
    // In memory only: nothing is saved or goes into the bag, the farm
    // game's times, prices and rewards are untouched (growth runs at demo
    // speed so the round can be seen in a minute).
    let soil: Soil | null = null;
    let farmFg: ReturnType<typeof paintFarmGround> | null = null;
    // the sample farm laid in the fields (farmPlan.ts FARM_LAYOUTS; dev key
    // L): its props come and go with it, solid while they stand
    let layoutId: LayoutId = 'A';
    let layoutProps: Prop[] = [];
    let layoutSolids: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const setLayout = (id: LayoutId) => {
      layoutId = id;
      for (const b of layoutSolids) solids.remove(b);
      layoutSolids = [];
      layoutProps = [];
      for (const [k, x, y, v] of FARM_LAYOUTS[id].props) {
        const a = propArt(k, v ?? 1);
        layoutProps.push({ k: '+' + k, x, y, h: v ?? 1 });
        const f = a.foot;
        if (f) {
          const b = { x0: x + f[0], y0: y + f[1], x1: x + f[2], y1: y + f[3] + 1 };
          solids.add(b);
          layoutSolids.push(b);
        }
      }
      soil?.layout(FARM_LAYOUTS[id].patches);
    };
    // tufts of long grass (farmGround.ts), each swaying on its own now and
    // then: three frames per look, drawn once
    const tuftArt = new Map<string, HTMLCanvasElement>();
    const tuftImg = (n: number, shade: boolean, v: number, sway: number) => {
      const key = n + (shade ? 's' : 'o') + v + ':' + sway;
      let c = tuftArt.get(key);
      if (c) return c;
      c = document.createElement('canvas');
      c.width = 12;
      c.height = 10;
      const g = c.getContext('2d')!;
      const col = shade ? ['#1f5a3a', '#2e7040', '#4a8a44'] : ['#2b7339', '#418b35', '#79b442'];
      for (let i = 0; i < n; i++) {
        const bx = 6 + Math.round((i - (n - 1) / 2) * 1.4);
        const h = 5 + ((i * 7 + v * 3) % 4);
        const lean = i < n / 2 ? -1 : 1;
        for (let k = 0; k < h; k++) {
          const top = k >= h - 2;
          const dx = (k >= h - 3 ? lean : 0) + (top ? sway : 0);
          g.fillStyle = k >= h - 1 ? col[2] : k >= h - 3 ? col[1] : col[0];
          g.fillRect(bx + dx, 9 - k, 1, 1);
        }
      }
      tuftArt.set(key, c);
      return c;
    };
    let farmMs = 0;
    let sowNext = 0;
    type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; col: string; w: number; text?: string; crop?: CropKind; bag?: number };
    // the bag on the player's back puffs up as something goes in
    let bagPop = 0;
    // fruit trees shaken (memory only): t runs from 0.6 (shaking) down to
    // -24, when the fruit has grown back
    const shook = new Map<string, { t: number }>();
    const hung = new Map<string, HTMLCanvasElement>();
    /** A fruit tree in fruit: round fruit hung over the canopy's leaves,
     * each a lit top, a dark foot and a stalk (apples, oranges, cherries,
     * pears by variant). Picked, the tree shows its bare leaves. */
    const fruited = (img: HTMLCanvasElement, v: number) => {
      const key = v + ':' + img.width;
      let c = hung.get(key);
      if (c) return c;
      c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width;
      const leaf = (x: number, y: number) => { const i = (y * W + x) * 4; return d[i + 3] > 0 && d[i + 1] > d[i] + 8; };
      const col = [['#8a1e22', '#d8402c', '#ff9a80'], ['#9a4a14', '#e8862a', '#ffd08a'], ['#5a0e1e', '#b82038', '#f07090'], ['#8a7414', '#d8c040', '#fff0a0']][v % 4];
      const spots: [number, number][] = [];
      let h = 7 + v * 13;
      for (let k = 0; k < 400 && spots.length < 9; k++) {
        h = (h * 1103515245 + 12345) & 0x7fffffff;
        const x = 3 + (h % (W - 6)), y = Math.floor(c.height * 0.12) + ((h >> 8) % Math.floor(c.height * 0.5));
        if (!leaf(x, y) || !leaf(x + 1, y + 1) || !leaf(x - 1, y - 1)) continue;
        if (spots.some(([a2, b2]) => Math.abs(a2 - x) < 6 && Math.abs(b2 - y) < 5)) continue;
        spots.push([x, y]);
      }
      for (const [x, y] of spots) {
        g.fillStyle = '#2e5a24'; g.fillRect(x, y - 1, 1, 1);
        g.fillStyle = col[0]; g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x + 1, y, 1, 1);
        g.fillStyle = col[1]; g.fillRect(x - 1, y, 2, 1); g.fillRect(x, y + 1, 1, 1);
        g.fillStyle = col[2]; g.fillRect(x - 1, y, 1, 1);
      }
      hung.set(key, c);
      return c;
    };
    let bits: Bit[] = [];
    // a tool in use: t counts down over the swing; hit runs at the strike
    let tool: { kind: 'hoe' | 'seed' | 'can' | 'hand'; t: number; x: number; y: number; hit?: () => void } | null = null;
    const burst = (x: number, y: number, n: number, col: string[], up = 1, spread = 1) => {
      for (let i = 0; i < n; i++)
        bits.push({ x, y, z: 4, vx: (Math.random() - 0.5) * 40 * spread, vy: (Math.random() - 0.5) * 16 * spread, vz: (20 + Math.random() * 30) * up, life: 0.5 + Math.random() * 0.4, col: col[i % col.length], w: 1 + (Math.random() < 0.3 ? 1 : 0) });
    };
    /** The tile the player is facing. */
    const aimTile = () => {
      const fx = me.face === 'side' ? me.dir * 13 : 0;
      const fy = me.face === 'up' ? -14 : me.face === 'down' ? 9 : -3;
      return [Math.floor((me.x + fx) / TILE), Math.floor((me.y + fy) / TILE)] as const;
    };
    /** Shake the fruit tree in front: it shakes, its fruit drops and goes
     * into the bag, and grows back a while later (memory only). */
    const treeAction = (): null | { label: [string, string]; run: () => void } => {
      if (scene !== 'world') return null;
      const ax = me.x + (me.face === 'side' ? me.dir * 12 : 0), ay = me.y + (me.face === 'up' ? -10 : me.face === 'down' ? 8 : -2);
      for (const tr of FARM_TREES) {
        if (tr[2] !== 'fruit' || Math.hypot(tr[0] - ax, tr[1] - ay) > 18) continue;
        const key = tr[0] + ',' + tr[1];
        if (shook.has(key)) return { label: ['The fruit is growing back', '果子正在重新长出'], run: () => {} };
        return { label: ['Shake the fruit tree', '摇果树'], run: () => {
          shook.set(key, { t: 0.6 });
          tool = { kind: 'hand', t: 0.4, x: tr[0], y: tr[1] };
          const col = ['#d8402c', '#e8a030', '#c83848', '#e0c040'][tr[3] % 4];
          for (let i = 0; i < 3; i++)
            bits.push({ x: tr[0] - 12 + i * 11 + Math.random() * 4, y: tr[1] + 3 + Math.random() * 5, z: 30 + Math.random() * 10, vx: 0, vy: 0, vz: 0, life: 4, col, w: 3, bag: 0.75 + i * 0.16 });
          for (let i = 0; i < 8; i++)
            bits.push({ x: tr[0] - 16 + Math.random() * 32, y: tr[1] + Math.random() * 6, z: 26 + Math.random() * 14, vx: (Math.random() - 0.5) * 20, vy: 0, vz: 8, life: 0.9, col: i % 2 ? '#4a8a3a' : '#79b442', w: 1 });
          bits.push({ x: me.x, y: me.y, z: 34, vx: 0, vy: 0, vz: 14, life: 1.6, col: '#fff4c0', w: 0, text: t('+3 fruit (trial)', '+3 水果（试种）') });
        } };
      }
      return null;
    };
    const soilAction = (): null | { label: [string, string]; run: () => void } => {
      if (!soil || scene !== 'world' || !walk) return null;
      const sl = soil;
      const [tx, ty] = aimTile();
      const tl = sl.at(tx, ty);
      const cx = tx * TILE + 8, cy = ty * TILE + 8;
      const at = { x: cx, y: cy };
      const fresh = (st: SoilTile['st']): SoilTile => ({ st, stage: 0, g: 0, dry: 0, seed: Math.random() });
      if (!tl) {
        if (!sl.tillable(tx, ty) || walk.step(cx, cy, me.level) < 0) return null;
        return { label: ['Hoe the ground', '锄地'], run: () => {
          tool = { kind: 'hoe', t: 0.5, ...at, hit: () => {
            burst(cx, cy + 2, 16, ['#744f2c', '#523520', '#5b9f35', '#9c7344']);
            sl.set(tx, ty, fresh('tilled'));
          } };
        } };
      }
      if (tl.crop && tl.stage >= 5) return { label: ['Harvest', '收获'], run: () => {
        tool = { kind: 'hand', t: 0.4, ...at };
        bits.push({ x: cx, y: cy, z: 6, vx: 0, vy: 0, vz: 70, life: 3, col: '', w: 0, crop: tl.crop, bag: 0.42 });
        bits.push({ x: me.x, y: me.y, z: 34, vx: 0, vy: 0, vz: 14, life: 1.4, col: '#fff4c0', w: 0, text: '+1 ' + CROP_LABEL[tl.crop!] + t(' (trial)', '（试种）') });
        burst(cx, cy, 10, ['#fff4a0', '#ffffff', '#f2d24a'], 1.4, 0.6);
        burst(cx, cy + 2, 6, ['#744f2c', '#523520'], 0.6, 0.8);
        tl.crop = undefined; tl.stage = 0; tl.st = 'harvested'; tl.still = false;
        sl.touch(tx, ty);
      } };
      if (tl.sprinkler) return null;
      if (tl.st === 'harvested') return { label: ['Hoe the ground again', '重新翻地'], run: () => {
        tool = { kind: 'hoe', t: 0.5, ...at, hit: () => {
          burst(cx, cy + 2, 14, ['#744f2c', '#523520', '#c8a860']);
          tl.st = 'tilled'; tl.still = false;
          sl.touch(tx, ty);
        } };
      } };
      if (!tl.crop && (tl.st === 'tilled' || tl.st === 'dry' || tl.st === 'wet')) return { label: ['Sow seeds', '播种'], run: () => {
        tool = { kind: 'seed', t: 0.5, ...at };
        for (let k = 0; k < 5; k++) bits.push({ x: cx - 4 + k * 2, y: cy - 1, z: 14 + k * 2, vx: 0, vy: 0, vz: -10, life: 0.6, col: '#e8d8a0', w: 1 });
        tl.crop = SOW_ORDER[sowNext++ % SOW_ORDER.length]; tl.stage = 0; tl.g = 0; tl.still = false;
        if (tl.st !== 'wet') tl.st = 'sown';
        sl.touch(tx, ty);
      } };
      if (tl.st === 'sown' || tl.st === 'dry' || (tl.st === 'tilled' && tl.crop)) return { label: ['Water', '浇水'], run: () => {
        tool = { kind: 'can', t: 0.8, ...at };
        for (let k = 0; k < 18; k++) bits.push({ x: cx - 7 + Math.random() * 14, y: cy - 4 + Math.random() * 8, z: 12 + Math.random() * 10, vx: 0, vy: 0, vz: -40 - Math.random() * 20, life: 0.5 + Math.random() * 0.3, col: k % 3 ? '#8ac8e8' : '#d8f0ff', w: 1 });
        // the soil darkens as the water soaks in (farm.ts: wetT)
        const was = tl.st;
        tl.st = 'wet'; tl.dry = 14; tl.still = false; tl.wetT = was === 'wet' ? 1 : 0;
        sl.touch(tx, ty);
      } };
      if (tl.st === 'wet' && tl.crop) return { label: ['Growing (watered)', '生长中（已浇水）'], run: () => {} };
      return null;
    };
    const drawTool = () => {
      if (bagPop > 0) {
        // the bag on the player's back puffs as something goes in
        const k = Math.sin((bagPop / 0.35) * Math.PI);
        const bx = Math.round(me.x - (me.face === 'side' ? me.dir * 7 : 0) - 3), by = Math.round(me.y - 17 - k * 2);
        ctx.fillStyle = '#6a4424'; ctx.fillRect(bx, by, 6 + Math.round(k), 6);
        ctx.fillStyle = '#946634'; ctx.fillRect(bx, by, 6 + Math.round(k), 2);
        ctx.fillStyle = '#f4e0a0'; ctx.fillRect(bx + 2, by + 3, 2, 1);
      }
      if (!tool) return;
      const dur = tool.kind === 'can' ? 0.8 : tool.kind === 'hand' ? 0.4 : 0.5;
      const k = 1 - tool.t / dur;
      // the tool is held on the side the player faces; facing up it is
      // mostly hidden by the body, facing down it is in front
      const side = me.face === 'side' ? me.dir : 1;
      const hx = me.x + (me.face === 'side' ? me.dir * 6 : me.face === 'up' ? 5 : 4), hy = me.y - (me.face === 'up' ? 16 : 13);
      ctx.save();
      ctx.translate(Math.round(hx), Math.round(hy));
      ctx.scale(side, 1);
      if (tool.kind === 'hoe') {
        // raised over the shoulder, then brought down hard at the strike
        const a = k < 0.5 ? -0.6 - k * 3.2 : -2.2 + Math.min(1, (k - 0.5) / 0.12) * 3.1;
        ctx.rotate(a);
        ctx.fillStyle = '#5e3c1e'; ctx.fillRect(0, 0, 15, 2);
        ctx.fillStyle = '#946634'; ctx.fillRect(0, 0, 15, 1);
        ctx.fillStyle = '#6e6e78'; ctx.fillRect(13, 0, 3, 6);
        ctx.fillStyle = '#b8b8c4'; ctx.fillRect(13, 0, 1, 6);
      } else if (tool.kind === 'can') {
        // tipped forward over the tile, a stream from the spout
        const tilt = Math.min(0.75, k * 2.4) - (k > 0.85 ? (k - 0.85) * 4 : 0);
        ctx.rotate(tilt);
        ctx.fillStyle = '#3a6a98'; ctx.fillRect(0, -3, 8, 7);
        ctx.fillStyle = '#6a9ac8'; ctx.fillRect(0, -3, 8, 2);
        ctx.fillStyle = '#2a4a6e'; ctx.fillRect(1, -5, 6, 1); ctx.fillRect(1, -5, 1, 3); ctx.fillRect(6, -5, 1, 3);
        ctx.fillStyle = '#3a6a98'; ctx.fillRect(8, -2, 6, 2);
        ctx.fillStyle = '#c8d8e8'; ctx.fillRect(13, -3, 2, 3);
        if (k > 0.2 && k < 0.88) {
          for (let i = 0; i < 9; i++) {
            const fl = (i + Math.floor(clock * 20)) % 3;
            ctx.fillStyle = fl === 0 ? 'rgba(220,242,255,0.95)' : 'rgba(138,200,232,0.85)';
            ctx.fillRect(15 + i * 0.6, -1 + i * 1.4, 1, 1);
          }
        }
      } else if (tool.kind === 'seed') {
        // the seed bag held out, a hand scattering
        ctx.fillStyle = '#b89858'; ctx.fillRect(0, -3, 6, 7);
        ctx.fillStyle = '#d8c090'; ctx.fillRect(0, -3, 6, 2);
        ctx.fillStyle = '#6a4424'; ctx.fillRect(2, -4, 2, 1);
      } else {
        ctx.fillStyle = '#f2c8a0'; ctx.fillRect(Math.round(k * 3), -1 - Math.round(Math.sin(k * Math.PI) * 3), 3, 3);
      }
      ctx.restore();
    };

    // ---------- interaction
    const nearest = () => {
      let best: Slot | null = null, bd = 1e9;
      for (const s of slots) {
        if ((s.kind === 'exit') !== (scene === 'mine')) continue;
        const d = Math.hypot(s.x - me.x, s.y - me.y);
        if (d < 36 && d < bd) { best = s; bd = d; }
      }
      return best;
    };
    let cards: IslandCard[] = [];
    const act = () => {
      if (fade || ride || studyRef.current) return;
      const s = nearest();
      const pdx = pet.x - me.x, pdy = pet.y - me.y;
      const fdx = me.face === 'side' ? me.dir : 0, fdy = me.face === 'up' ? -1 : me.face === 'down' ? 1 : 0;
      const facingPet = pdx * fdx + pdy * fdy > Math.hypot(pdx, pdy) * 0.6;
      if (!s && petKind !== 'dog' && Math.hypot(pdx, pdy) < 22 && facingPet) {
        // pet the pet: it turns to the player, closes its eyes, wags
        petLook.happy = 1.6;
        pet.sit = Math.min(pet.sit, 2.5);
        return;
      }
      if (!s) {
        (treeAction() ?? soilAction())?.run();
        return;
      }
      if (s.kind === 'ferry') {
        const f = data.ferries[s.ferry!];
        const fromA = Math.hypot(me.x - f.a[0], me.y - f.a[1]) < Math.hypot(me.x - f.b[0], me.y - f.b[1]);
        const [a, b] = fromA ? [f.a, f.b] : [f.b, f.a];
        const land = slots.find((o) => o.kind === 'ferry' && o.ferry === s.ferry && o !== s)!;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        ride = { ax: a[0], ay: a[1], bx: b[0], by: b[1], t: 0, dur: Math.min(7, Math.max(2.5, len / 380)), to: [land.x, land.y], name: f.name };
        me.moving = false;
        savePos();
      } else if (s.kind === 'mine' || s.kind === 'exit') {
        fade = 0.001;
        fadeTo = () => {
          if (scene === 'world') {
            scene = 'mine';
            mineArt ??= paintMine();
            me.x = MINE.exit.x; me.y = MINE.exit.y - 20; me.level = -1;
          } else {
            scene = 'world';
            const e = slots.find((o) => o.kind === 'mine')!;
            me.x = e.x; me.y = e.y + 10; me.level = walk.level(me.x, me.y);
          }
          pet.x = me.x; pet.y = me.y + 6; pet.level = me.level; pet.path = [];
          cam = { x: me.x - VW / 2, y: me.y - VH / 2 };
          savePos();
        };
      } else if (s.kind === 'study') {
        if (!cards.length) cards = islandBank(t).filter((c) => c.level === 0 && !c.live && !c.image);
        const card = cards[Math.floor(Math.random() * cards.length)];
        if (card) setStudy({ card, where: s.label });
      } else setNote(s.label + t(' — reserved for a future learning task (no tasks or rewards changed this round).', '：预留的未来学习任务位（本轮不改任务和奖励）。'));
    };

    // ---------- input
    const kd = (e: KeyboardEvent) => {
      if (studyRef.current) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      keys.add(k);
      if (k === 'e' || k === ' ' || k === 'enter') act();
      if (k === 'm') setMapOpen((v) => !v);
      if (k === 't') tod = tod === 'day' ? 'dusk' : tod === 'dusk' ? 'night' : 'day';
      if (k === 'p') {
        // dev world only: try the next pet (the old dog last, as the fallback)
        const all: (PetKind | 'dog')[] = [...PETS, 'dog'];
        petKind = all[(all.indexOf(petKind) + 1) % all.length];
      }
      if (k === 'l') {
        // dev world only: lay the next sample farm (A family, B working, C mixed)
        const ids: LayoutId[] = ['A', 'B', 'C'];
        setLayout(ids[(ids.indexOf(layoutId) + 1) % 3]);
        bits.push({ x: me.x, y: me.y, z: 34, vx: 0, vy: 0, vz: 10, life: 1.6, col: '#fff4c0', w: 0, text: t('Sample farm ', '种植样板 ') + layoutId + ' ' + t(LAYOUT_NAME[layoutId][0], LAYOUT_NAME[layoutId][1]) });
      }
      if (k === 'f3' || k === '`') setDebug((v) => !v);
    };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    const touch = (x: number, y: number, on: boolean) => {
      pointer = on ? { x, y } : null;
    };
    const pd = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      touch(((e.clientX - r.left) / r.width) * VW, ((e.clientY - r.top) / r.height) * VH, true);
    };
    const pm = (e: PointerEvent) => {
      if (pointer) pd(e);
    };
    const pu = () => touch(0, 0, false);
    cv.addEventListener('pointerdown', pd);
    addEventListener('pointermove', pm);
    addEventListener('pointerup', pu);
    api.current = { act, touch };

    // ---------- drawing helpers
    const pix = document.createElement('canvas');
    pix.width = 160; pix.height = 128;
    const pc = pix.getContext('2d')!;
    const paint: Paint = (x, y, w, h, n) => {
      pc.fillStyle = pal[n];
      pc.fillRect(x + 64, y + 92, w, h);
    };
    let clock = 0;
    let herd: Beast[] = [];
    const drawPlayer = (w: Walker, g: CanvasRenderingContext2D = ctx) => {
      pc.clearRect(0, 0, 160, 128);
      const step = w.moving ? Math.floor((w.dist / 9) * 4) % 8 : -1;
      const pose: Pose = { ...still, face: w.face, step, seconds: clock, idle: w.idle, speed: keys.has('shift') ? 2 : 1 };
      actor(paint, undefined, 0, w.moving ? Math.round(Math.sin((step * Math.PI) / 4) * 2) : 0, false, false, {}, pose);
      g.save();
      g.translate(Math.round(w.x), Math.round(w.y));
      if (w.face === 'side' && w.dir < 0) g.scale(-1, 1);
      g.drawImage(pix, -64, -92);
      g.restore();
    };
    // the follower's breed (round G pets; 'dog' is the old dog, kept as the
    // fallback) and its pose, worked out each frame from how it moves
    let petKind: PetKind | 'dog' = 'golden';
    const petLook = { face: 'down' as PetDir, act: 'idle' as PetAct, t: 0, happy: 0, px: 0, py: 0, speed: 0, force: null as PetAct | null, nap: 0 };
    // time of day (dev sample): the world graded warm at dusk, blue at night,
    // with lamps and lit windows glowing; day is the untouched picture
    let tod: 'day' | 'dusk' | 'night' = 'day';
    let glows: [number, number, number][] | null = null; // x, y, radius
    const grade = (ox: number, oy: number) => {
      if (!glows) {
        glows = [];
        for (const p of data.props) if (p.k === 'lamp' || p.k === '+lamppost' || p.k === 'lamppost') glows.push([p.x, p.y - 22, 34]);
        for (const [k, x, y] of FARM_PROPS) if (k === 'lamppost') glows.push([x, y - 22, 34]);
        for (const b of data.buildings) if (!b.graybox && b.kind !== 'greenhouse') glows.push([b.x, b.y - 10, 30]);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = tod === 'dusk' ? '#f0b07a' : '#4a5c96';
      ctx.fillRect(ox, oy, VW, VH);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = tod === 'dusk' ? 0.12 : 0.22;
      ctx.fillStyle = tod === 'dusk' ? '#ff9a50' : '#0c1636';
      ctx.fillRect(ox, oy, VW, VH);
      ctx.globalAlpha = 1;
      if (tod === 'night') {
        ctx.globalCompositeOperation = 'lighter';
        for (const [x, y, r] of glows) {
          if (x < ox - r || x > ox + VW + r || y < oy - r || y > oy + VH + r) continue;
          const g = ctx.createRadialGradient(x, y, 1, x, y, r);
          g.addColorStop(0, 'rgba(255,196,110,0.55)');
          g.addColorStop(0.4, 'rgba(255,160,80,0.2)');
          g.addColorStop(1, 'rgba(255,140,60,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      ctx.restore();
    };
    const petCanvas = new Map<string, HTMLCanvasElement>();
    const petImg = (k: PetKind, d: PetDir, a: PetAct, f: number) => {
      const key = `${k}/${d}/${a}/${f}`;
      let c = petCanvas.get(key);
      if (!c) {
        const art = petArt(k, d, a, f);
        c = document.createElement('canvas');
        c.width = art.w; c.height = art.h;
        const g = c.getContext('2d')!;
        const im = g.createImageData(art.w, art.h);
        im.data.set(art.rgba);
        g.putImageData(im, 0, 0);
        petCanvas.set(key, c);
      }
      return c;
    };
    const drawPet = (w: Walker & { sit: number }) => {
      if (petKind !== 'dog') {
        const a = petLook.act;
        // round I: baked breed atlas; walk and run step with the distance covered
        const na = petActs(petKind)[a];
        if (na) {
          const cyc = PET_CYC[petKind];
          const fa = a === 'walk' || a === 'run' ? Math.floor((w.dist / (a === 'run' ? cyc[1] : cyc[0])) * na) % na
            : a === 'idle' || a === 'sit' || a === 'wait' ? (Math.floor(petLook.t * 1.3) % 7 < na ? Math.floor(petLook.t * 1.3) % 7 : 0)
            : Math.floor(petLook.t * (a === 'wag' || a === 'happy' ? 8 : a === 'sleep' ? 1.0 : a === 'stretch' ? 1.6 : 2)) % na;
          if (drawPetSheet(ctx, petKind, a, petLook.face, fa, Math.round(w.x), Math.round(w.y) + 2)) return;
        }
        const n = PET_FRAMES[a];
        const f = a === 'walk' || a === 'run' ? Math.floor(w.dist / (a === 'run' ? 5 : 4)) % n : Math.floor(petLook.t * (a === 'wag' || a === 'happy' ? 8 : a === 'sleep' ? 1.2 : 2)) % n;
        const art = petArt(petKind, petLook.face, a, f);
        ctx.drawImage(petImg(petKind, petLook.face, a, f), Math.round(w.x) - art.ox, Math.round(w.y) - art.oy + 2);
        return;
      }
      pc.clearRect(0, 0, 160, 128);
      const bob = w.moving ? Math.round(Math.abs(Math.sin(w.dist / 5)) * -1) : 0;
      scenery(paint, () => false, 'dog', 0, bob + (w.sit > 0.5 ? 1 : 0), clock, true);
      ctx.save();
      ctx.translate(Math.round(w.x), Math.round(w.y));
      if (w.dir > 0) ctx.scale(-1, 1);
      ctx.drawImage(pix, -64, -92);
      ctx.restore();
    };
    const oval = (x: number, y: number, rx: number, ry: number, a: number) => {
      ctx.globalAlpha = a;
      ctx.fillStyle = '#10241a';
      for (let j = -ry; j <= ry; j++) {
        const w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry)));
        ctx.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1);
      }
      ctx.globalAlpha = 1;
    };
    const shadowLayer = document.createElement('canvas'), sh = shadowLayer.getContext('2d')!;
    const scratch = document.createElement('canvas'), sc = scratch.getContext('2d')!;
    const waveLayer = document.createElement('canvas'), wv = waveLayer.getContext('2d')!;
    let waveAt = { x: 0, y: 0, t: -1 };

    // waves and river shimmer, redrawn ~15 times a second, world-aligned
    // (less often if a redraw is slow on this device)
    let waveImg: ImageData | null = null, wavePx: Uint32Array | null = null, waveRate = 15, wavePart = 0, waveSlow = false;
    const phCache = new Map<number, number>();
    const paintWaves = (x0: number, y0: number, w: number, h: number, part: number) => {
      if (waveLayer.width !== w || waveLayer.height !== h || !waveImg) {
        waveLayer.width = w; waveLayer.height = h;
        waveImg = wv.createImageData(w, h);
        wavePx = new Uint32Array(waveImg.data.buffer);
      }
      const img = waveImg!, px = wavePx!;
      if (part < 0) px.fill(0);
      const { mat, val, W: GW } = grid;
      const dAt = (x: number, y: number) => {
        const gx = x / 4 - 0.5, gy = y / 4 - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
        const v = (a: number, b: number) => val[Math.max(0, Math.min(grid.H - 1, b)) * GW + Math.max(0, Math.min(GW - 1, a))];
        return ((v(ix, iy) * (1 - fx) + v(ix + 1, iy) * fx) * (1 - fy) + (v(ix, iy + 1) * (1 - fx) + v(ix + 1, iy + 1) * fx) * fy);
      };
      const T = clock;
      const FOAM = 0xf0f6f2e8 >>> 0, FOAM2 = 0xc0f0e8d8 >>> 0, SWELL = 0x50e8d8a0 >>> 0, GLINT = 0xa0f0f0e0 >>> 0;
      for (let ly = part < 0 ? 0 : part; ly < h; ly += part < 0 ? 1 : 2) {
        const y = y0 + ly;
        if (part >= 0) px.fill(0, ly * w, ly * w + w);
        if (y < 0 || y >= WH) continue;
        for (let lx = 0; lx < w; lx++) {
          const x = x0 + lx;
          if (x < 0 || x >= WW) continue;
          const m = mat[(y >> 2) * GW + (x >> 2)];
          if (m <= M.reef) {
            const d = dAt(x, y) / 4; // cells from land
            if (d > 18) continue;
            // the phase is smooth: work it out once per 4x4 block
            const pk = ((y >> 2) & 1023) * 2048 + ((x >> 2) & 2047);
            let ph = phCache.get(pk);
            if (ph === undefined) {
              const bx = (x & ~3) + 2, by = (y & ~3) + 2;
              ph = Math.sin(bx * 0.011 + by * 0.007) * 1.3 + Math.sin(bx * 0.031 - by * 0.017) * 0.4;
              if (phCache.size > 60000) phCache.clear();
              phCache.set(pk, ph);
            }
            // swash: the foam edge runs up the shore and back
            const s = 0.9 + 1.1 * (0.5 + 0.5 * Math.sin(T * 1.15 + ph));
            if (d < s && d > s - 0.55) { px[ly * w + lx] = (hash(x, y >> 1) < 0.85 ? FOAM : FOAM2); continue; }
            if (d < s - 0.55 && d > 0.15 && hash(x >> 1, y >> 1) < 0.18 * (1 - d / s)) { px[ly * w + lx] = FOAM2; continue; }
            // swells rolling in to the shore
            const sw = (T * 0.13 + d / 8 + ph * 0.08) % 1;
            if (d > 2.4 && sw < 0.045 && Math.sin(x * 0.09 + y * 0.03 + ph) > -0.2) px[ly * w + lx] = SWELL;
          } else if (m === M.river) {
            if (hash(x >> 1, Math.floor((y - T * 24) / 5)) < 0.03) px[ly * w + lx] = GLINT;
          } else if (m === M.lake) {
            if (hash(Math.floor((x + T * 4) / 6), y >> 1) < 0.012) px[ly * w + lx] = GLINT;
          }
        }
      }
      wv.putImageData(img, 0, 0);
      waveAt = { x: x0, y: y0, t: part === 0 ? waveAt.t : T };
    };

    // waterfalls: animated water over the rock faces below each fall
    const falls = data.falls.map((f) => {
      let top = -1, bot = -1;
      return { ...f, top, bot, find() {
        if (top >= 0) return;
        let gap = 0;
        for (let y = f.y - 100; y < f.y + 160; y += 2) {
          const isFace = isFaceM(walk.material(f.x, y));
          if (isFace) { if (top < 0) top = y; bot = y; gap = 0; } else if (top >= 0 && ++gap > 6) break;
        }
        if (top < 0) { top = f.y - 10; bot = f.y + 18; }
        this.top = top; this.bot = bot;
      } };
    });
    const drawFall = (f: (typeof falls)[number]) => {
      f.find();
      const w = 10 + f.tiers * 4, x0 = Math.round(f.x - w / 2);
      const cols = ['#e8f6f8', '#b4ddd5', '#86c4cc', '#5aa6b0'];
      const tierH = Math.max(6, (f.bot - f.top + 4) / f.tiers);
      for (let k = 0; k < f.tiers; k++) {
        const ty = f.top + k * tierH, tx = x0 + k * 3 * (k % 2 ? 1 : -1);
        for (let x = 0; x < w; x++)
          for (let y = 0; y < tierH; y += 1) {
            const v = hash(x + k * 40, Math.floor((y - clock * 70) / 3));
            ctx.fillStyle = cols[v < 0.25 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3];
            ctx.fillRect(tx + x, Math.round(ty + y), 1, 1);
          }
        // foam where each tier lands
        for (let i = 0; i < w + 8; i++) {
          const yy = Math.round(ty + tierH + Math.sin(clock * 9 + i) * 1.5);
          ctx.fillStyle = (i + Math.floor(clock * 10)) % 3 ? '#f4fbfa' : '#d4eeee';
          ctx.fillRect(tx - 4 + i, yy, 1, 2);
        }
      }
      // mist
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        const mx = f.x + Math.sin(clock * 0.7 + i * 2) * 14, my = f.bot + 6 + Math.cos(clock * 0.5 + i) * 4;
        ctx.fillRect(Math.round(mx - 8), Math.round(my - 3), 16, 6);
      }
      ctx.globalAlpha = 1;
    };
    // small life: butterflies on meadows, birds in the jungle, gulls at sea
    const critters = (x0: number, y0: number, x1: number, y1: number) => {
      for (let gy = Math.floor(y0 / 96); gy <= Math.floor(y1 / 96); gy++)
        for (let gx = Math.floor(x0 / 96); gx <= Math.floor(x1 / 96); gx++) {
          const hx = gx * 96 + hash(gx, gy) * 96, hy = gy * 96 + hash(gy, gx) * 96;
          const m = walk.material(hx, hy), r = hash(gx * 7, gy * 3);
          const ph = clock + r * 20;
          if ((m === M.grass || m === M.meadow) && r < 0.35) {
            const x = hx + Math.sin(ph * 0.9) * 18 + Math.sin(ph * 2.3) * 4, y = hy - 10 + Math.cos(ph * 1.1) * 8;
            ctx.fillStyle = ['#f4f0e0', '#f2d24a', '#8fb6f0'][Math.floor(r * 9) % 3];
            const flap = Math.sin(ph * 18) > 0;
            ctx.fillRect(Math.round(x - (flap ? 2 : 1)), Math.round(y), flap ? 2 : 1, 1);
            ctx.fillRect(Math.round(x + 1), Math.round(y), flap ? 2 : 1, 1);
          } else if (m === M.jungle && r < 0.5) {
            const x = hx + Math.sin(ph * 0.6) * 30, y = hy - 40 + Math.cos(ph * 0.4) * 10;
            ctx.fillStyle = r < 0.2 ? '#e8402e' : r < 0.35 ? '#2e8ae8' : '#f0c020';
            const flap = Math.sin(ph * 12) > 0;
            ctx.fillRect(Math.round(x - 2), Math.round(y - (flap ? 1 : 0)), 2, 1);
            ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
            ctx.fillRect(Math.round(x + 2), Math.round(y - (flap ? 1 : 0)), 2, 1);
          } else if (m <= M.sea && r < 0.12) {
            const x = hx + Math.sin(ph * 0.25) * 60, y = hy + Math.cos(ph * 0.2) * 30 - 30;
            ctx.fillStyle = '#f8f8f4';
            const flap = Math.sin(ph * 6) > 0 ? 1 : 0;
            ctx.fillRect(Math.round(x - 3), Math.round(y - flap), 3, 1);
            ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
            ctx.fillRect(Math.round(x + 1), Math.round(y - flap), 3, 1);
          }
        }
    };
    // drifting mist in the high mountains
    const mists = data.places.filter((p) => ['天池', '三叠瀑', '云顶', '山顶', '高山'].some((k) => p.name.includes(k)) || walk_hi(p.x, p.y));
    function walk_hi(x: number, y: number) {
      return grid && walk.level(x, y) >= 4;
    }
    const drawMist = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.fillStyle = '#ffffff';
      for (const p of mists) {
        if (p.x < x0 - 200 || p.x > x1 + 200 || p.y < y0 - 120 || p.y > y1 + 120) continue;
        for (let i = 0; i < 5; i++) {
          const mx = p.x + Math.sin(clock * 0.05 + i * 1.7) * 120 + i * 20 - 60, my = p.y - 30 + Math.cos(clock * 0.04 + i) * 30 + i * 8;
          const g = ctx.createRadialGradient(mx, my, 4, mx, my, 54);
          g.addColorStop(0, 'rgba(255,255,255,0.16)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.save(); ctx.translate(mx, my); ctx.scale(1, 0.35); ctx.translate(-mx, -my);
          ctx.fillRect(mx - 56, my - 56, 112, 112);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };
    const drawBoat = (x: number, y: number, dir: number) => {
      const r = (a: number, b: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * dir - (dir < 0 ? w : 0)), Math.round(y + b), w, h); };
      r(-18, -2, 36, 6, '#6a4424'); r(-16, 4, 32, 2, '#4a2e18'); r(-18, -3, 36, 1, '#946634');
      r(-2, -30, 2, 28, '#5a3e22'); r(0, -28, 14, 18, '#f4f0e0'); r(0, -28, 14, 1, '#d8d0c0');
      ctx.globalAlpha = 0.5; r(-22, 6, 44, 1, '#e8f6f8'); ctx.globalAlpha = 1;
    };

    // ---------- the frame
    const prof = { wave: 0, work: 0, frame: 0, slow: 0 };
    let last = performance.now(), frames = 0, fpsT = 0, fps = 0, hudT = 0, labelT = 0;
    const frameTimes: number[] = [];
    const tick = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      frameTimes.push(now - last);
      if (frameTimes.length > 600) frameTimes.shift();
      last = now;
      clock += dt;
      if (walk) stepHerd(herd, dt, (x, y, lv) => walk.step(x, y, lv), (x, y) => {
        const [sx, sy] = shownCell(x, y);
        const m = grid.mat[Math.min(grid.H - 1, Math.max(0, sy >> 2)) * grid.W + Math.min(grid.W - 1, Math.max(0, sx >> 2))];
        return m === M.river || m === M.lake;
      });
      soil?.step(dt, () => {});
      for (const b of bits) {
        if (b.bag !== undefined && (b.bag -= dt) <= 0) {
          // into the bag: fly to the player's back, then gone
          const dx = me.x + 6 - b.x, dy = me.y - b.y, dz = 18 - b.z, d = Math.hypot(dx, dy, dz);
          if (d < 4) { b.life = 0; bagPop = 0.35; continue; }
          const sp = Math.min(d, 220 * dt);
          b.x += (dx / d) * sp; b.y += (dy / d) * sp; b.z += (dz / d) * sp;
          b.life -= dt;
          continue;
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (!b.text) b.vz -= 160 * dt;
        if (b.z < 0) { b.z = 0; b.vz = 0; b.vx *= 0.5; b.vy *= 0.5; }
        b.life -= dt;
      }
      bits = bits.filter((b) => b.life > 0);
      if (tool) {
        tool.t -= dt;
        if (tool.hit && tool.t < 0.24) { tool.hit(); tool.hit = undefined; }
        if (tool.t <= 0) tool = null;
      }
      if (bagPop > 0) bagPop -= dt;
      for (const [k, v] of shook) { if ((v.t -= dt) <= -24) shook.delete(k); }
      frames++; fpsT += dt;
      if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
      const t0 = performance.now();

      // move
      let vx = 0, vy = 0;
      if (!ride && !fade && !studyRef.current) {
        if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
        if (keys.has('arrowright') || keys.has('d')) vx += 1;
        if (keys.has('arrowup') || keys.has('w')) vy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) vy += 1;
        if (pointer) {
          const tx = cam.x + pointer.x, ty = cam.y + pointer.y, dx = tx - me.x, dy = ty - (me.y - 10), l = Math.hypot(dx, dy);
          if (l > 6) { vx = dx / l; vy = dy / l; }
        }
      }
      const run = keys.has('shift');
      const speed = 90 * (run ? 1.75 : 1.25);
      const l = Math.hypot(vx, vy);
      me.moving = false;
      if (l > 0) {
        vx /= l; vy /= l;
        const step = speed * dt;
        const tryMove = (nx: number, ny: number) => {
          const lv = scene === 'mine' ? (mineFree(nx, ny) ? -1 : -2) : walk.feet(nx, ny, me.level);
          if (lv === -2 || (scene === 'world' && lv < 0)) return false;
          me.dist += Math.hypot(nx - me.x, ny - me.y);
          me.x = nx; me.y = ny;
          if (scene === 'world') me.level = lv;
          return true;
        };
        // slide along walls: whole move, then each axis, then a small
        // sideways nudge so corners and edges never snag
        if (!tryMove(me.x + vx * step, me.y + vy * step)) {
          if (!(Math.abs(vx) > 0.01 && tryMove(me.x + vx * step, me.y))) {
            if (!(Math.abs(vy) > 0.01 && tryMove(me.x, me.y + vy * step))) {
              let done = false;
              for (const n of [1, 2, 3]) {
                if (done) break;
                for (const sgn of [1, -1]) {
                  if (Math.abs(vx) >= Math.abs(vy) ? tryMove(me.x + vx * step, me.y + sgn * n) : tryMove(me.x + sgn * n, me.y + vy * step)) { done = true; break; }
                }
              }
            }
          }
        }
        me.moving = true;
        me.face = Math.abs(vy) > Math.abs(vx) * (me.face === 'side' ? 1.12 : 0.88) ? (vy < 0 ? 'up' : 'down') : 'side';
        if (Math.abs(vx) > 0.2) me.dir = vx > 0 ? 1 : -1;
        me.idle = 0;
      } else me.idle += dt;

      // the ferry ride
      if (ride) {
        ride.t += dt;
        const k = Math.min(1, ride.t / ride.dur), e = k * k * (3 - 2 * k);
        me.x = ride.ax + (ride.bx - ride.ax) * e;
        me.y = ride.ay + (ride.by - ride.ay) * e;
        me.dir = ride.bx > ride.ax ? 1 : -1;
        me.face = 'side';
        if (k >= 1) {
          me.x = ride.to[0]; me.y = ride.to[1]; me.level = walk.level(me.x, me.y);
          pet.x = me.x - 10; pet.y = me.y + 4; pet.level = me.level; pet.path = [];
          ride = null;
          savePos();
        }
      }

      // pet: walk in the player's footprints, pause, sit. Every footprint is a
      // spot the player stood on (and the pet is narrower), so the pet gets
      // over stairs, bridges and round cliffs without a path search.
      if (scene === 'world' && !ride) {
        const last = trail[trail.length - 1];
        const jump = last && Math.hypot(me.x - last[0], me.y - last[1]) > 48; // ferry, teleport
        if (jump) trail.length = 0;
        if (!last || jump || Math.hypot(me.x - last[0], me.y - last[1]) > 4) trail.push([me.x, me.y, me.level]);
        if (trail.length > 600) trail.shift();
      }
      if (!ride) {
        const back = me.face === 'up' ? [0, 16] : me.face === 'down' ? [0, -14] : [-me.dir * 18, 2];
        const gx = me.x + back[0], gy = me.y + back[1];
        const dP = Math.hypot(me.x - pet.x, me.y - pet.y);
        const wasMoving = pet.moving;
        pet.moving = false;
        petStats.maxGap = Math.max(petStats.maxGap, dP);
        // how far along the footprints the pet is from the player
        let behind = 0;
        for (let k = trail.length - 1; k > 0; k--) behind += Math.hypot(trail[k][0] - trail[k - 1][0], trail[k][1] - trail[k - 1][1]);
        if (trail.length) behind += Math.hypot(trail[0][0] - pet.x, trail[0][1] - pet.y);
        const lineClear = (x1: number, y1: number) => {
          let lv = pet.level;
          const n = Math.ceil(Math.hypot(x1 - pet.x, y1 - pet.y) / 1.5);
          for (let i = 1; i <= n; i++) {
            lv = walk.feet(pet.x + ((x1 - pet.x) * i) / n, pet.y + ((y1 - pet.y) * i) / n, lv, 3);
            if (lv < 0) return false;
          }
          return true;
        };
        if (dP > 380 || pet.stuck > 2.5) {
          petStats.teleports++;
          const spot = scene === 'world' ? nearWalk(gx, gy, 40) : { x: me.x, y: me.y + 6, level: -1 };
          if (spot) { pet.x = spot.x; pet.y = spot.y; pet.level = spot.level; }
          pet.stuck = 0; pet.path = []; trail.length = 0;
          if (scene === 'world') trail.push([me.x, me.y, me.level]);
        } else if ((dP > 26 && (scene === 'mine' || !trail.length || behind > 30)) || (wasMoving && dP > 20 && behind > 22)) {
          // keep about 24-30 px behind: catch up faster the further it is
          const spd = speed * Math.min(1.35, 0.8 + (Math.max(dP, behind * 0.8) - 26) / 60) * dt;
          let tx = gx, ty = gy;
          if (scene === 'world' && trail.length) {
            // drop footprints already passed; then aim at the furthest of the
            // next few that is in a clear line, so corners are cut a little
            while (trail.length > 1 && Math.hypot(trail[0][0] - pet.x, trail[0][1] - pet.y) < 3) trail.shift();
            for (let k = Math.min(trail.length - 1, 6); k > 0; k--) {
              if (lineClear(trail[k][0], trail[k][1])) { trail.splice(0, k); break; }
            }
            [tx, ty] = trail[0];
          } else if (scene === 'world' && !lineClear(gx, gy)) {
            pet.repath -= dt;
            if (pet.repath <= 0 || !pet.path.length) {
              const ts = performance.now();
              pet.path = findPath(pet.x, pet.y, pet.level, gx, gy) ?? [];
              petStats.searches++; petStats.searchMs = Math.max(petStats.searchMs, performance.now() - ts);
              if (!pet.path.length) petStats.failed++;
              pet.repath = 0.45;
            }
            while (pet.path.length && Math.hypot(pet.path[0][0] - pet.x, pet.path[0][1] - pet.y) < 5) pet.path.shift();
            if (pet.path.length) [tx, ty] = pet.path[0];
          }
          const dx = tx - pet.x, dy = ty - pet.y, dl = Math.hypot(dx, dy);
          if (dl > 0.5) {
            let nx = pet.x + (dx / dl) * Math.min(spd, dl), ny = pet.y + (dy / dl) * Math.min(spd, dl);
            const at = (x: number, y: number) => (scene === 'mine' ? (mineFree(x, y) ? -1 : -9) : walk.feet(x, y, pet.level, 3));
            let lv = at(nx, ny);
            // slide along an edge, like the player does
            if (lv === -9 || (scene === 'world' && lv < 0)) {
              const ax = at(nx, pet.y), ay = at(pet.x, ny);
              if (Math.abs(dx) >= Math.abs(dy) && ax !== -9 && (scene === 'mine' || ax >= 0)) { ny = pet.y; lv = ax; }
              else if (ay !== -9 && (scene === 'mine' || ay >= 0)) { nx = pet.x; lv = ay; }
              else if (ax !== -9 && (scene === 'mine' || ax >= 0)) { ny = pet.y; lv = ax; }
            }
            if (lv !== -9 && (scene === 'mine' || lv >= 0)) {
              pet.dist += Math.hypot(nx - pet.x, ny - pet.y);
              pet.x = nx; pet.y = ny;
              if (scene === 'world') pet.level = lv;
              pet.stuck = 0;
              pet.moving = true;
              // turn only on a clear sideways move, so it does not flicker
              if (Math.abs(dx) > dl * 0.35) pet.dir = dx > 0 ? 1 : -1;
            } else if (scene === 'world' && trail.length && dl < 16) {
              // a bridge or ramp keeps the level it was entered with; the
              // footprint knows the player's level there, so step onto it
              [pet.x, pet.y, pet.level] = trail.shift()!;
              pet.moving = true;
              pet.stuck = 0;
            } else pet.stuck += dt;
          }
          pet.sit = 0;
        } else {
          pet.sit += dt;
          if (Math.abs(me.x - pet.x) > 4 && pet.sit < 0.3) pet.dir = me.x > pet.x ? 1 : -1;
        }
      }
      {
        // the pet's pose: its way of going from its speed, its facing from
        // its heading; at rest it sits, lies down, then sleeps; it stretches
        // on waking and wags when the player comes back to it
        const L = petLook;
        const vx = pet.x - L.px, vy = pet.y - L.py;
        L.px = pet.x; L.py = pet.y;
        const sp = dt > 0 ? Math.hypot(vx, vy) / dt : 0;
        L.speed += (sp - L.speed) * Math.min(1, dt * 8);
        const prev = L.act;
        let next: PetAct;
        if (pet.moving && sp > 1) {
          if (Math.abs(vx) > Math.abs(vy) * 1.2) L.face = vx > 0 ? 'right' : 'left';
          else if (Math.abs(vy) > Math.abs(vx) * 1.2) L.face = vy > 0 ? 'down' : 'up';
          next = L.speed > 128 ? 'run' : 'walk';
          L.nap = 0;
        } else {
          const r = pet.sit;
          if (r > 0.3 && r < 0.8) {
            const dx = me.x - pet.x, dy = me.y - pet.y;
            L.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          }
          next = r < 1.2 ? 'idle' : r < 2.2 ? 'wag' : r < 9 ? (r % 5 > 4 ? 'look' : 'sit') : r < 18 ? 'lie' : 'sleep';
          if (r >= 9) L.nap = r;
        }
        if (pet.moving && L.nap > 18 && L.t < 0.8 && prev === 'stretch') next = 'stretch';
        else if (pet.moving && L.nap > 18) { next = 'stretch'; L.nap = 0; }
        if (L.happy > 0) { L.happy -= dt; next = 'happy'; }
        if (L.force) next = L.force;
        if (next !== prev) { L.act = next; L.t = 0; } else L.t += dt;
      }

      // camera: smooth follow, whole pixels, inside the world
      const ww = scene === 'mine' ? MW * MT : WW, wh = scene === 'mine' ? MH * MT : WH;
      const f = 1 - Math.exp(-dt * 13);
      const tx = me.x - VW / 2, ty = me.y - 12 - VH / 2;
      cam.x += (tx - cam.x) * (ride ? 1 : f);
      cam.y += (ty - cam.y) * (ride ? 1 : f);
      cam.x = Math.max(0, Math.min(ww - VW, cam.x));
      cam.y = Math.max(0, Math.min(wh - VH, cam.y));
      const ox = Math.round(cam.x), oy = Math.round(cam.y);

      // fade between scenes
      if (fade) {
        fade += dt * 3;
        if (fade >= 1 && fadeTo) { fadeTo(); fadeTo = null; }
        if (fade >= 2) fade = 0;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#16406e';
      ctx.fillRect(0, 0, VW, VH);
      ctx.setTransform(1, 0, 0, 1, -ox, -oy);

      if (scene === 'mine') drawMineScene();
      else {
        // ground chunks
        const need = new Set<number>();
        for (let cy2 = Math.floor(oy / CHUNK); cy2 <= Math.floor((oy + VH - 1) / CHUNK); cy2++)
          for (let cx2 = Math.floor(ox / CHUNK); cx2 <= Math.floor((ox + VW - 1) / CHUNK); cx2++) {
            if (cx2 < 0 || cy2 < 0 || cx2 >= CX || cy2 >= CY) continue;
            const k = cy2 * CX + cx2;
            need.add(k);
            const c = getChunk(k, true)!;
            ctx.drawImage(c, cx2 * CHUNK, cy2 * CHUNK);
          }
        if (soil && soil.x0 < ox + VW && soil.x0 + soil.W > ox && soil.y0 < oy + VH && soil.y0 + soil.H > oy) ctx.drawImage(soil.canvas, soil.x0, soil.y0);
        const keep = preload(me.x, me.y, ride ? ride.bx - ride.ax : vx, ride ? ride.by - ride.ay : vy);
        for (const k of need) keep.add(k);
        release(keep);
        const tw = performance.now();
        work(dt > 0.022 ? 2.5 : coarse ? 5 : 6);
        stats.workMs = performance.now() - tw;
        prof.work = Math.max(prof.work, stats.workMs);

        // waves
        const WM = 28, far = Math.abs(waveAt.x - (ox - WM)) > WM - 6 || Math.abs(waveAt.y - (oy - WM)) > WM - 6;
        if (far || clock - waveAt.t > 1 / waveRate || wavePart === 1) {
          const tv = performance.now();
          // on a slow device, redraw half the rows one frame and the rest the next
          const split = !far && waveSlow;
          if (far || !split) paintWaves(ox - WM, oy - WM, VW + 2 * WM, VH + 2 * WM, -1);
          else { paintWaves(waveAt.x, waveAt.y, VW + 2 * WM, VH + 2 * WM, wavePart); wavePart = wavePart ? 0 : 1; }
          const wms = performance.now() - tv;
          prof.wave = Math.max(prof.wave, wms);
          waveRate = wms > 9 ? Math.max(6, waveRate - 1) : wms < 4 ? Math.min(15, waveRate + 1) : waveRate;
          if (!split) waveSlow = wms > 9;
        }
        ctx.drawImage(waveLayer, waveAt.x, waveAt.y);

        // objects in view (with margin for tall sprites), y-sorted
        const items: { y: number; draw: (g: CanvasRenderingContext2D) => void; box?: [number, number, number, number] }[] = [];
        if (shadowLayer.width !== VW || shadowLayer.height !== VH) { shadowLayer.width = VW; shadowLayer.height = VH; scratch.width = VW; scratch.height = VH; }
        sh.setTransform(1, 0, 0, 1, 0, 0);
        sh.clearRect(0, 0, VW, VH);
        sh.setTransform(1, 0, 0, 1, -ox, -oy);
        sh.fillStyle = '#0d2a1c';
        for (let cy2 = Math.max(0, Math.floor((oy - 40) / CHUNK)); cy2 <= Math.min(CY - 1, Math.floor((oy + VH + 140) / CHUNK)); cy2++)
          for (let cx2 = Math.max(0, Math.floor((ox - 80) / CHUNK)); cx2 <= Math.min(CX - 1, Math.floor((ox + VW + 80) / CHUNK)); cx2++)
            for (const o of buckets[cy2 * CX + cx2]) {
              if (o.x < ox - o.w / 2 || o.x > ox + VW + o.w / 2 || o.y < oy - 30 || o.y > oy + VH + o.top) continue;
              if (o.kind === 'tree') {
                const tr = o.t!, s = plant(tr[2], tr[3]);
                sh.save(); sh.translate(tr[0], tr[1]); sh.transform(1, 0, -0.55, 0.38, 0, 0); sh.drawImage(s.shade!, -s.ox, -s.oy); sh.restore();
                const sk = tr[2] === 'fruit' ? shook.get(tr[0] + ',' + tr[1]) : undefined;
                const img = tr[2] !== 'fruit' || sk ? s.img : fruited(s.img, tr[3]);
                const dx = sk && sk.t > 0 ? Math.round(Math.sin(clock * 48) * 1.6 * (sk.t / 0.6)) : 0;
                items.push({ y: tr[1], draw: (g) => g.drawImage(img, tr[0] - s.ox + dx, tr[1] - s.oy), box: [tr[0] - s.ox, tr[1] - s.oy, s.img.width, s.img.height] });
              } else if (o.kind === 'bld') {
                const b = o.b!, bt = o.built!;
                if (bt.kit) {
                  castShadow(sh, bt.kit, b.x, b.y, 0.55, -0.35);
                  items.push({ y: b.y, draw: (g) => drawKit(g, bt.kit!, b.x, b.y), box: [b.x - bt.ox, b.y - bt.oy, bt.img.width, bt.img.height] });
                } else {
                  const H = 24, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.d / 2, y1 = b.y + b.d / 2;
                  sh.beginPath();
                  sh.moveTo(x0, y1); sh.lineTo(x1, y1); sh.lineTo(x1 + H * 0.55, y1 - H * 0.35); sh.lineTo(x1 + H * 0.55, y0 - H * 0.35); sh.lineTo(x0 + H * 0.55, y0 - H * 0.35); sh.lineTo(x0, y0); sh.closePath(); sh.fill();
                  items.push({ y: y1, draw: (g) => g.drawImage(bt.img, b.x - bt.ox, b.y - bt.oy), box: [b.x - bt.ox, b.y - bt.oy, bt.img.width, bt.img.height] });
                }
              } else {
                const p = o.p!;
                if (p.k === '~crop') {
                  const cp = p as CropProp;
                  items.push({ y: p.y, draw: (g) => drawCrop(g, p.x, p.y, cp.crop, cp.st, clock) });
                } else if (p.k === 'plot') items.push({ y: p.y - 1000, draw: (g) => drawProp(g, p, clock) });
                else items.push({ y: p.y, draw: (g) => drawProp(g, p, clock), box: [p.x - 14, p.y - 30, 28, 30] });
              }
            }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 0.3;
        ctx.drawImage(shadowLayer, 0, 0);
        ctx.restore();
        for (const fl of falls) if (fl.x > ox - 40 && fl.x < ox + VW + 40 && fl.y > oy - 160 && fl.y < oy + VH + 160) drawFall(fl);
        // task slots: small graybox sign posts
        for (const s of slots) if (s.kind !== 'exit' && s.id !== 'desk' && s.id !== 'academy' && s.kind !== 'plot' && s.x > ox - 20 && s.x < ox + VW + 20 && s.y > oy - 20 && s.y < oy + VH + 30)
          items.push({ y: s.y - 6, draw: (g) => slotPost(s, g) });
        // animals in view: a soft shadow, then the animal (fliers cast
        // theirs on the ground beneath them)
        for (const b of herd)
          if (b.x > ox - 30 && b.x < ox + VW + 30 && b.y > oy - 10 && b.y < oy + VH + 40)
            items.push({ y: b.y, draw: () => {
              if (b.swim) {
                // afloat: the body sits low in the water, rings spread behind
                const r = (clock * 0.9 + b.seed * 0.001) % 1;
                ctx.strokeStyle = `rgba(214,236,246,${0.55 * (1 - r)})`;
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.ellipse(Math.round(b.x), Math.round(b.y) - 1, 5 + r * 7, 2 + r * 3, 0, 0, Math.PI * 2); ctx.stroke();
                if (b.sheet) drawBeast(ctx, b);
                else { ctx.save(); ctx.beginPath(); ctx.rect(b.x - 30, b.y - 40, 60, 38); ctx.clip();
                ctx.translate(0, 2); drawBeast(ctx, b); ctx.restore(); }
                ctx.fillStyle = 'rgba(214,236,246,0.7)'; ctx.fillRect(Math.round(b.x) - 4, Math.round(b.y) - 1, 8, 1);
                return;
              }
              if (!b.sheet) oval(b.x, b.y, b.kind === 'cow' ? 9 : b.kind === 'butterfly' ? 1 : 4, b.kind === 'cow' ? 2 : 1, b.kind === 'seagull' ? 0.12 : 0.24); drawBeast(ctx, b);
            } });
        for (const p of layoutProps)
          if (p.x > ox - 30 && p.x < ox + VW + 30 && p.y > oy - 10 && p.y < oy + VH + 50) items.push({ y: p.y, draw: (g) => drawProp(g, p, clock), box: [p.x - 10 - ox, p.y - 30 - oy, 20, 30] });
        if (farmFg)
          for (const tf of farmFg.tufts) {
            if (tf.x < ox - 8 || tf.x > ox + VW + 8 || tf.y < oy - 2 || tf.y > oy + VH + 12) continue;
            // a breath of wind passes over each tuft at its own time
            const w = Math.sin(clock * 1.3 + tf.s * 40 + tf.x * 0.013);
            const sway = w > 0.8 ? 1 : w < -0.9 ? -1 : 0;
            const img = tuftImg(tf.n, tf.shade, Math.floor(tf.s * 4), sway);
            items.push({ y: tf.y, draw: (g) => g.drawImage(img, tf.x - 6, tf.y - 9) });
          }
        if (soil)
          for (const [tx, ty, tl] of soil.each()) {
            if (tl.sprinkler) {
              const x = tx * TILE + 8, y = ty * TILE + 11;
              if (x < ox - 30 || x > ox + VW + 30 || y < oy - 20 || y > oy + VH + 20) continue;
              items.push({ y, draw: (g) => {
                // a brass head on a short post; four jets turning round it,
                // drops landing on the tiles about
                g.fillStyle = 'rgba(28,40,24,0.3)'; g.fillRect(x - 3, y, 6, 2);
                g.fillStyle = '#5a5a64'; g.fillRect(x - 1, y - 5, 2, 6);
                g.fillStyle = '#8a8a96'; g.fillRect(x - 1, y - 5, 1, 6);
                g.fillStyle = '#a87a28'; g.fillRect(x - 2, y - 7, 4, 2);
                g.fillStyle = '#e8c060'; g.fillRect(x - 2, y - 7, 2, 1);
                for (let i = 0; i < 4; i++) {
                  const a = clock * 2.4 + (i * Math.PI) / 2;
                  for (let r = 4; r <= 20; r += 2) {
                    if ((r + Math.floor(clock * 12)) % 4 === 0) continue;
                    const fall = (r / 20) ** 2 * 6;
                    const px = Math.round(x + Math.cos(a - r * 0.03) * r), py = Math.round(y - 7 + Math.sin(a - r * 0.03) * r * 0.55 + fall - (r < 12 ? r * 0.25 : (20 - r) * 0.25));
                    g.fillStyle = r > 16 ? 'rgba(200,232,248,0.55)' : 'rgba(220,242,255,0.85)';
                    g.fillRect(px, py, 1, 1);
                  }
                }
              } });
              continue;
            }
            if (!tl.crop) continue;
            const x = tx * TILE + 8 + Math.round((tl.seed - 0.5) * 3), y = ty * TILE + 12 + Math.round((tl.seed * 7 % 1 - 0.5) * 2);
            if (x < ox - 20 || x > ox + VW + 20 || y < oy - 10 || y > oy + VH + 44) continue;
            const kind = tl.crop, st = tl.stage;
            const tall = (kind === 'corn' || kind === 'sunflower') && st >= 3;
            items.push({ y, draw: (g) => drawCrop(g, x, y, kind, st, clock), box: tall ? [x - 7 - ox, y - 36 - oy, 14, 34] : undefined });
          }
        for (const b of bits)
          items.push({ y: b.y + 1, draw: (g) => {
            if (b.text) {
              g.globalAlpha = Math.min(1, b.life * 2);
              g.font = '8px system-ui';
              g.fillStyle = '#2a1e10'; g.fillText(b.text, Math.round(b.x - 20) + 1, Math.round(b.y - b.z) + 1);
              g.fillStyle = b.col; g.fillText(b.text, Math.round(b.x - 20), Math.round(b.y - b.z));
              g.globalAlpha = 1;
            } else if (b.crop) {
              g.drawImage(cropOf(b.crop, 5, 1), Math.round(b.x - 12), Math.round(b.y - b.z - 30));
            } else if (b.bag !== undefined) {
              // a fruit: a round body, a lit top, a dark foot
              const x = Math.round(b.x), y = Math.round(b.y - b.z);
              g.fillStyle = '#8a2a20'; g.fillRect(x, y + 1, 3, 2);
              g.fillStyle = b.col; g.fillRect(x, y, 3, 2);
              g.fillStyle = '#ffd0a0'; g.fillRect(x, y, 1, 1);
              g.fillStyle = '#3e6a2a'; g.fillRect(x + 1, y - 1, 1, 1);
            } else {
              g.fillStyle = b.col; g.fillRect(Math.round(b.x), Math.round(b.y - b.z), b.w, b.w);
            }
          } });
        // walkers
        items.push({ y: pet.y, draw: () => { if (petKind === 'dog') oval(pet.x, pet.y, 6, 2, 0.28); drawPet(pet); } });
        const meBox: [number, number, number, number] = [me.x - 9, me.y - 28, 18, 28];
        items.push({ y: me.y, draw: () => { if (ride) drawBoat(me.x, me.y + 6, me.dir); oval(me.x, me.y, 7, 2, ride ? 0 : 0.3); drawPlayer(me); drawTool(); } });
        items.sort((a, b) => a.y - b.y);
        for (const it of items) {
          // something drawn after the player and over them is opened round them
          if (it.box && it.y > me.y && overlaps(it.box, meBox) && !ride) {
            // round I: the building (or tree) stays whole in front of the
            // player; where it covers them, only a faint silhouette of the
            // player shows through, so they are not lost and never seem to
            // stand on the roof
            it.draw(ctx);
            sc.setTransform(1, 0, 0, 1, 0, 0);
            sc.globalCompositeOperation = 'source-over';
            sc.clearRect(0, 0, VW, VH);
            sc.setTransform(1, 0, 0, 1, -ox, -oy);
            it.draw(sc);
            sc.globalCompositeOperation = 'source-in';
            drawPlayer(me, sc);
            sc.setTransform(1, 0, 0, 1, 0, 0);
            sc.fillStyle = '#1e2a40';
            sc.fillRect(0, 0, VW, VH);
            sc.globalCompositeOperation = 'source-over';
            ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.38; ctx.drawImage(scratch, 0, 0); ctx.restore();
          } else it.draw(ctx);
        }
        critters(ox, oy, ox + VW, oy + VH);
        if (debugRef.current) {
          // collision view: red = blocked for someone on the player's level,
          // yellow = stairs, brown = bridge
          for (let y = oy & ~3; y < oy + VH; y += 4)
            for (let x = ox & ~3; x < ox + VW; x += 4) {
              const i = walk.idx(x, y);
              if (i < 0) continue;
              const f = grid.flag[i];
              ctx.fillStyle = f & F.stairs ? 'rgba(255,220,0,.35)' : f & F.bridge ? 'rgba(160,90,20,.35)' : 'rgba(255,0,0,.33)';
              if ((f & (F.stairs | F.bridge)) || walk.step(x + 2, y + 2, me.level) < 0) ctx.fillRect(x, y, 4, 4);
            }
        }
        drawMist(ox, oy, ox + VW, oy + VH);
        if (tod !== 'day') grade(ox, oy);
      }

      if (fade) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#000';
        ctx.globalAlpha = Math.min(1, fade < 1 ? fade : 2 - fade);
        ctx.fillRect(0, 0, VW, VH);
        ctx.globalAlpha = 1;
      }
      const frameMs = performance.now() - t0;
      prof.frame = Math.max(prof.frame, frameMs);
      if (frameMs > 16) prof.slow++;

      // HUD and labels a few times a second
      hudT += dt;
      if (hudT > 0.2) {
        hudT = 0;
        let place = '', pd2 = 1e9;
        if (scene === 'world')
          for (const p of data.places) {
            const d = Math.hypot(p.x - me.x, p.y - me.y);
            if (d < pd2 && d < 260) { pd2 = d; place = p.name; }
          }
        const s = ride ? null : nearest();
        setHud({
          place: scene === 'mine' ? t('Mine −1 (sample)', '矿洞 −1 层（样例）') : ride ? t('Ferry: ', '渡船：') + ride.name : place,
          level: scene === 'mine' ? -1 : me.level,
          scene,
          x: Math.round(me.x),
          y: Math.round(me.y),
          fps,
          chunks: `${chunks.size}/${CAP} · painted ${stats.painted} · evicted ${stats.evicted} · stalls ${stats.sync} (max ${stats.stallMs.toFixed(0)}ms) · paint ${stats.lastMs.toFixed(1)}ms (max ${stats.maxMs.toFixed(0)}) · frame ${frameMs.toFixed(1)}ms`,
          prompt: s ? s.label : (() => { const a = treeAction() ?? soilAction(); return a ? t(a.label[0], a.label[1]) + t(' (trial, not saved)', '（试种，不保存）') : ''; })(),
        });
      }
      labelT += dt;
      if (labelT > 0.25 && scene === 'world') {
        labelT = 0;
        const out: { x: number; y: number; text: string; gray?: boolean }[] = [];
        for (const b of data.buildings) {
          if (Math.abs(b.x - me.x) > 150 || Math.abs(b.y - me.y) > 110) continue;
          // the farm's finished buildings speak for themselves: no tag
          if (!b.graybox && b.id.startsWith('F')) continue;
          out.push({ x: (b.x - ox) / VW, y: (b.y - b.d / 2 - 40 - oy) / VH, text: (b.graybox ? '灰盒 · ' : '') + b.name, gray: b.graybox });
        }
        setLabels(out);
      } else if (scene === 'mine' && labelT > 0.25) { labelT = 0; setLabels([]); }
      if (now - lastSave > 3000) { lastSave = now; savePos(); }
    };
    const overlaps = (a: [number, number, number, number], b: [number, number, number, number]) =>
      a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    const slotPost = (s: Slot, g: CanvasRenderingContext2D = ctx) => {
      const r = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(s.x + x), Math.round(s.y + y), w, h); };
      const col = s.kind === 'study' ? '#3a7ac8' : s.kind === 'ferry' ? '#c8a040' : s.kind === 'mine' ? '#8a6a4a' : '#9a7ac8';
      r(0, -16, 1, 16, '#4a3424');
      r(-5, -22, 11, 7, col);
      r(-4, -21, 9, 1, '#f4f0e0');
      if (s.kind === 'study' || s.kind === 'reserve') r(-1, -20, 3, 3, '#f4f0e0');
    };
    function mineFree(x: number, y: number) {
      for (const [dx, dy] of [[0, 0], [-4, 0], [4, 0], [-4, -2], [4, -2]]) {
        const X = Math.floor((x + dx) / MT), Y = Math.floor((y + dy) / MT);
        if (X < 0 || Y < 0 || X >= MW || Y >= MH || MINE.solid[Y * MW + X]) return false;
        for (const [ox2, oy2] of MINE.ores) if (Math.abs(x + dx - (ox2 * MT + 8)) < 7 && y + dy > oy2 * MT + 2 && y + dy < oy2 * MT + 12) return false;
      }
      return true;
    }
    function drawMineScene() {
      ctx.drawImage(mineArt!, 0, 0);
      const items: { y: number; draw: () => void }[] = [];
      for (const [x, y] of MINE.ores) items.push({ y: y * MT + 10, draw: () => {
        ctx.fillStyle = '#5a5458'; ctx.fillRect(x * MT, y * MT, 16, 12);
        ctx.fillStyle = '#7a7478'; ctx.fillRect(x * MT + 1, y * MT, 12, 3);
        ctx.fillStyle = (x + y) % 2 ? '#d89a4a' : '#8ad0e8'; ctx.fillRect(x * MT + 4, y * MT + 4, 3, 2); ctx.fillRect(x * MT + 9, y * MT + 7, 2, 2);
      } });
      // the reserved math challenge slot and the ladder out
      items.push({ y: MINE.sign.y, draw: () => slotPost({ id: 'm', x: MINE.sign.x, y: MINE.sign.y, label: '', kind: 'reserve' }) });
      items.push({ y: MINE.exit.y, draw: () => {
        ctx.fillStyle = '#7a5028';
        ctx.fillRect(MINE.exit.x - 7, MINE.exit.y - 30, 2, 30); ctx.fillRect(MINE.exit.x + 5, MINE.exit.y - 30, 2, 30);
        for (let y = MINE.exit.y - 28; y < MINE.exit.y; y += 5) ctx.fillRect(MINE.exit.x - 7, y, 14, 1);
        ctx.fillStyle = '#e8dcc0'; ctx.globalAlpha = 0.25 + 0.1 * Math.sin(clock * 3); ctx.fillRect(MINE.exit.x - 12, MINE.exit.y - 40, 24, 10); ctx.globalAlpha = 1;
      } });
      items.push({ y: pet.y, draw: () => { if (petKind === 'dog') oval(pet.x, pet.y, 6, 2, 0.35); drawPet(pet); } });
      items.push({ y: me.y, draw: () => { oval(me.x, me.y, 7, 2, 0.35); drawPlayer(me); } });
      items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
      // lantern light: dark round the edges
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createRadialGradient(me.x - cam.x, me.y - 12 - cam.y, 30, me.x - cam.x, me.y - 12 - cam.y, 190);
      g.addColorStop(0, 'rgba(10,6,4,0)');
      g.addColorStop(1, 'rgba(10,6,4,0.78)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VW, VH);
      ctx.restore();
    }

    // ---------- start
    (async () => {
      grid = await loadGrid();
      // the home farm's ground and soil (farmGround.ts, farm.ts)
      {
        const g2 = grid;
        const cellAt = (x: number, y: number) => Math.min(g2.H - 1, Math.max(0, y >> 2)) * g2.W + Math.min(g2.W - 1, Math.max(0, x >> 2));
        const wet = (x: number, y: number) => {
          const [sx, sy] = shownCell(x, y);
          const m = g2.mat[cellAt(sx, sy)];
          return m === M.river || m === M.lake;
        };
        const fg = paintFarmGround({
          walls: farmWalls,
          doors: farmDoors,
          trees: data.trees.filter((tr) => tr[0] > FARM_AREA.x0 - 30 && tr[0] < FARM_AREA.x1 + 30 && tr[1] > FARM_AREA.y0 - 30 && tr[1] < FARM_AREA.y1 + 30 && tr[2] !== 'shrub').map((tr) => [tr[0], tr[1]] as [number, number]),
          posts: FARM_PROPS.filter(([k]) => k === 'fence' || k === 'fencev' || k === 'gate' || k === 'picket' || k === 'hitch' || k === 'well' || k === 'trough').map(([, x, y]) => [x, y] as [number, number]),
          water: wet,
          open: (x, y) => {
            const e = cellAt(x, y), f = g2.flag[e];
            if (f & (8 | 16 | 32 | 64)) return false;
            const [sx, sy] = shownCell(x, y);
            const m = g2.mat[cellAt(sx, sy)];
            return m > M.reef && m !== M.river && m !== M.lake && !isFaceM(m) && !isFaceM(g2.mat[e]);
          },
        });
        setOverlay(fg);
        farmFg = fg;
        farmMs = fg.ms;
        soil = new Soil((x, y) => {
          const i = x - fg.x0, j = y - fg.y0;
          return i >= 0 && j >= 0 && i < fg.W && j < fg.H && fg.wt[j * fg.W + i] === 255 && !fg.bare(x, y);
        });
        setLayout(layoutId);
      }
      walk = new Walk(grid, solids);
      herd = makeHerd((x, y) => (walk.step(x, y, walk.level(x, y)) < 0 ? -1 : walk.level(x, y)));
      // dress the formal buildings: a prop goes down only on open ground at
      // the door's own level, so nothing blocks a path or hangs off a cliff
      for (const { town, id } of dressed) {
        const d = doors.get(id);
        if (!d) continue;
        const lv = walk.level(d.x, d.y);
        for (const [dx, dy, k, v] of TOWN_DECOR[town]) {
          const x = Math.round(d.x + dx), y = Math.round(d.y + dy);
          const a = propArt(k, v);
          const f = a.foot ?? [-3, -3, 3, 0];
          const pts = [[x + f[0], y + f[1]], [x + f[2], y + f[1]], [x + f[0], y + f[3]], [x + f[2], y + f[3]], [x, y + 4]];
          if (pts.some(([px, py]) => walk.step(px, py, lv) !== lv)) continue;
          const p: Prop = { k: '+' + k, x, y, h: v };
          put({ x, y, kind: 'prop', p, top: a.oy + 4, w: a.w + 8 });
          solids.add({ x0: x + f[0], y0: y + f[1], x1: x + f[2], y1: y + f[3] + 1 });
        }
      }
      // slots: ferries both ends, mine, study entries, reserved task places
      data.ferries.forEach((f, i) => {
        for (const e of [f.a, f.b]) {
          const s = nearWalk(e[0], e[1], 260);
          if (s) slots.push({ id: 'ferry' + i, x: s.x, y: s.y, kind: 'ferry', ferry: i, label: t('Ferry (free): ', '渡船（免费）：') + f.name });
        }
      });
      const mine = nearWalk(data.mine.entrance[0], data.mine.entrance[1] + 20, 120);
      if (mine) slots.push({ id: 'mine', x: mine.x, y: mine.y, kind: 'mine', label: t('Enter the mine (−1)', '进入矿洞（−1 层）') });
      slots.push({ id: 'exit', x: MINE.exit.x, y: MINE.exit.y - 4, kind: 'exit', label: t('Climb out of the mine', '离开矿洞') });
      const home = data.buildings.find((b) => b.id === 'F01')!;
      // the study courtyard's desk under the pergola (farmPlan.ts)
      void home;
      const desk = nearWalk(2948, 2548, 20);
      if (desk) slots.push({ id: 'desk', x: desk.x, y: desk.y, kind: 'study', label: t('Farm study courtyard: practise', '农场学习庭院：练习') });
      const acad = data.buildings.find((b) => b.kind === 'academy');
      if (acad) {
        const d = doors.get(acad.id);
        const s = d ? nearWalk(d.x, d.y, 40) : nearWalk(acad.x, acad.y + acad.d / 2 + 12, 60);
        if (s) slots.push({ id: 'academy', x: s.x, y: s.y, kind: 'study', label: t('Math Academy: courses and practice', '数学学院：课程与练习') });
      }
      for (const [kind, label] of [['library', '图书馆：复习与错题（预留）'], ['lighthouse', '灯塔：阶段任务（预留）'], ['ruins', '遗迹：挑战（预留）'], ['tackle', '港口：探索任务（预留）'], ['pets', '宠物店：进度解锁（预留）']] as const) {
        const b = data.buildings.find((x) => x.kind === kind);
        if (!b) continue;
        const d = doors.get(b.id);
        const s = d ? nearWalk(d.x + 22, d.y + 4, 60) : nearWalk(b.x + b.w / 2 + 10, b.y + b.d / 2 + 10, 80);
        if (s) slots.push({ id: kind, x: s.x, y: s.y, kind: 'reserve', label });
      }
      // where the player was
      const saved = loadPos();
      if (saved?.scene === 'mine') {
        scene = 'mine';
        mineArt = paintMine();
        me.x = saved.x; me.y = saved.y; me.level = -1;
      } else {
        const s = saved ? nearWalk(saved.x, saved.y, 60) : null;
        const st = s ?? nearWalk(data.start[0], data.start[1], 200)!;
        me.x = st.x; me.y = st.y; me.level = st.level;
      }
      pet.x = me.x - 14; pet.y = me.y + 4; pet.level = me.level;
      cam = { x: me.x - VW / 2, y: me.y - VH / 2 };
      if (!alive) return;
      setReady(true);
      raf = requestAnimationFrame(tick);
      // the overview map, once
      const mc = mapRef.current;
      if (mc) {
        const W2 = grid.W / 4, H2 = grid.H / 4;
        mc.width = W2; mc.height = H2;
        const mg = mc.getContext('2d')!, im = mg.createImageData(W2, H2);
        const COL: Record<number, number[]> = {
          0: [22, 64, 110], 1: [34, 90, 144], 2: [63, 151, 184], 3: [58, 126, 132], 4: [232, 207, 148], 5: [184, 148, 88], 6: [98, 92, 84], 7: [91, 159, 53], 8: [121, 180, 66], 9: [45, 99, 52],
          10: [22, 74, 56], 11: [52, 90, 64], 12: [134, 162, 88], 13: [170, 158, 138], 14: [196, 184, 162], 15: [74, 146, 164], 16: [60, 127, 147], 17: [90, 122, 64], 18: [205, 191, 166], 19: [138, 94, 46], 20: [85, 80, 88], 21: [140, 148, 52],
        };
        for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
          const i = y * 4 * grid.W + x * 4, c = COL[grid.mat[i]] ?? [128, 128, 128], o = (y * W2 + x) * 4;
          const st = grid.flag[i] & F.stairs ? 1 : 0, br = grid.flag[i] & F.bridge ? 1 : 0;
          im.data[o] = br ? 200 : st ? 240 : c[0]; im.data[o + 1] = br ? 140 : st ? 200 : c[1]; im.data[o + 2] = br ? 60 : st ? 80 : c[2]; im.data[o + 3] = 255;
        }
        mg.putImageData(im, 0, 0);
      }
    })();

    // dev hooks for the automated walk-through (this whole module is dev-only)
    (window as unknown as { __worldD: unknown }).__worldD = {
      setTime: (t: 'day' | 'dusk' | 'night') => { tod = t; },
      setPet: (k: PetKind | 'dog', a?: PetAct | null, d?: PetDir) => { petKind = k; petLook.force = a ?? null; if (d) petLook.face = d; petLook.t = 0; },
      setLayout: (id: LayoutId) => setLayout(id),
      farmAt: (x: number, y: number) => { const f = farmFg; if (!f) return null; const k = (y - f.y0) * f.W + (x - f.x0); return { wt: f.wt[k], px: f.px[k].toString(16), bare: f.bare(x, y) }; },
      stats: () => ({ ...stats, farmMs, loaded: chunks.size, cap: CAP, fps, frames: frameTimes.slice(), me: { ...me }, riding: !!ride, fading: !!fade, prof: { ...prof, ...stepMax }, pet: { x: pet.x, y: pet.y, level: pet.level, stuck: pet.stuck, path: pet.path.length, sit: pet.sit, moving: pet.moving, trailN: trail.length, ...petStats }, scene, S, VW, VH }),
      scale: (n: number) => {
        forceS = n;
        fit();
      },
      teleport: (x: number, y: number) => {
        if (scene === 'mine') { me.x = x; me.y = y; pet.x = x - 12; pet.y = y + 4; return { x, y, level: -1 }; }
        const s = nearWalk(x, y, 200);
        if (s) { me.x = s.x; me.y = s.y; me.level = s.level; pet.x = s.x - 12; pet.y = s.y + 4; pet.level = s.level; pet.path = []; trail.length = 0; cam = { x: me.x - VW / 2, y: me.y - VH / 2 }; }
        return s;
      },
      debug: (on: boolean) => setDebug(on),
      resetProf: () => { prof.wave = prof.work = prof.frame = prof.slow = 0; for (const k of Object.keys(stepMax) as (keyof typeof stepMax)[]) stepMax[k] = 0; },
      keys: (k: string[], on: boolean) => k.forEach((x) => (on ? keys.add(x) : keys.delete(x))),
      act,
      slots: () => slots.map((s) => ({ ...s })),
      walkable: (x: number, y: number, lv: number, half = 4) => walk.feet(x, y, lv, half),
      solidAt: (x: number, y: number) => solids.hit(x, y),
      route: (x0: number, y0: number, x1: number, y1: number) => findPath(x0, y0, walk.level(x0, y0), x1, y1, 1500000, 320, 4, 4),
      level: (x: number, y: number) => walk.level(x, y),
      save: savePos,
      overview: (scale = 8) => {
        const out = document.createElement('canvas');
        out.width = WW / scale; out.height = WH / scale;
        const g = out.getContext('2d')!;
        g.imageSmoothingEnabled = true;
        for (let k = 0; k < CX * CY; k++) {
          const c = chunks.get(k) ?? paintChunk(grid, k % CX, Math.floor(k / CX), data.roads, data.widths);
          g.drawImage(c, ((k % CX) * CHUNK) / scale, (Math.floor(k / CX) * CHUNK) / scale, CHUNK / scale, CHUNK / scale);
        }
        return out.toDataURL('image/png');
      },
    };

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      try { savePos(); } catch { /* */ }
      removeEventListener('resize', fit);
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      removeEventListener('pointermove', pm);
      removeEventListener('pointerup', pu);
      cv.removeEventListener('pointerdown', pd);
      chunks.clear();
      delete (window as unknown as { __worldD?: unknown }).__worldD;
    };
  }, [t]);

  return (
    <div ref={box} style={{ position: 'fixed', inset: 0, zIndex: 2000, background: '#0c1a26', overflow: 'hidden', touchAction: 'none', userSelect: 'none' }}>
      <canvas ref={ref} style={{ imageRendering: 'pixelated', display: 'block' }} />
      {labels.map((l, i) => (
        <div key={i} style={{ position: 'absolute', left: `${l.x * 100}%`, top: `${l.y * 100}%`, transform: 'translate(-50%,-100%)', font: '12px/1.2 system-ui, sans-serif', color: '#fff', background: l.gray ? 'rgba(40,36,20,.78)' : 'rgba(20,40,30,.78)', border: l.gray ? '1px solid #f2c230' : '1px solid #79b442', padding: '1px 5px', borderRadius: 3, pointerEvents: 'none', whiteSpace: 'nowrap' }}>
          {l.text}
        </div>
      ))}
      <div style={{ position: 'absolute', left: 8, top: 8, font: '13px/1.35 system-ui, sans-serif', color: '#fff', background: 'rgba(10,20,30,.72)', padding: '6px 9px', borderRadius: 6, maxWidth: '70vw' }}>
        <div style={{ fontWeight: 700 }}>{t('Plan D graybox · 6400×4800 · not final art', '方案D 灰盒 · 6400×4800 · 非正式美术')}</div>
        <div>{hud.place || '—'} · {t('level', '高度层')} {hud.level}</div>
        {debug && (
          <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11, opacity: 0.9 }}>
            {hud.x},{hud.y} · {hud.fps} fps<br />{hud.chunks}
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', right: 8, top: 8, display: 'flex', gap: 6 }}>
        <button style={BTN} onClick={() => setMapOpen((v) => !v)}>{t('Map (M)', '地图 (M)')}</button>
        <button style={BTN} onClick={() => setDebug((v) => !v)}>{t('Stats', '数据')}</button>
      </div>
      {hud.prompt && !study && (
        <button style={{ position: 'absolute', left: '50%', bottom: 18, transform: 'translateX(-50%)', font: '600 14px system-ui', color: '#2a1e10', background: '#f2dfa8', border: '2px solid #6a4a24', borderRadius: 6, padding: '7px 14px', boxShadow: '0 2px 0 #6a4a24' }} onClick={() => api.current?.act()}>
          {hud.prompt} · E
        </button>
      )}
      {note && (
        <div onClick={() => setNote('')} style={{ position: 'absolute', left: '50%', bottom: 70, transform: 'translateX(-50%)', background: 'rgba(10,20,30,.85)', color: '#fff', padding: '8px 12px', borderRadius: 6, font: '13px system-ui', maxWidth: '86vw' }}>
          {note}
        </div>
      )}
      <div style={{ position: 'absolute', inset: 0, display: mapOpen ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.6)' }} onClick={() => setMapOpen(false)}>
        <div style={{ position: 'relative' }}>
          <canvas ref={mapRef} style={{ maxWidth: '92vw', maxHeight: '86vh', imageRendering: 'pixelated', border: '2px solid #e8dcc0' }} />
          <div style={{ position: 'absolute', left: `${(hud.x / 6400) * 100}%`, top: `${(hud.y / 4800) * 100}%`, width: 8, height: 8, marginLeft: -4, marginTop: -4, background: '#ff3a3a', border: '1px solid #fff', borderRadius: 4 }} />
        </div>
      </div>
      {!ready && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#fff', font: '16px system-ui' }}>{t('Loading the world…', '正在载入世界…')}</div>}
      {study && (
        <div className="isle-game" style={{ position: 'absolute', inset: 0, background: 'rgba(20,12,8,.6)', overflow: 'auto', padding: 12 }}>
          <section className="isle-dialog space-y-4" data-mode="exercise" style={{ maxWidth: 760, margin: '0 auto' }}>
            <div style={{ font: '13px system-ui', opacity: 0.8 }}>
              {study.where} · {t('Trial in the graybox: nothing is recorded, no rewards.', '灰盒试用：不记录成绩、不发奖励，题目来自网站原有题库。')}
            </div>
            <IslandChallenge
              course={0}
              level={0}
              size={{}}
              resize={() => {}}
              draftKey={'worldD-trial-' + study.card.id}
              job={{ id: 'study', spot: 'desk', needs: [], cost: {}, gain: {}, topic: 0, name: study.where }}
              card={study.card}
              finish={() => { setStudy(null); setNote(t('Correct. (Trial only: not recorded.)', '答对了。（仅试用，不记录）')); }}
              miss={() => {}}
            />
            <button style={{ ...BTN, marginTop: 8 }} onClick={() => setStudy(null)}>{t('Close', '关闭')}</button>
          </section>
        </div>
      )}
    </div>
  );
}
