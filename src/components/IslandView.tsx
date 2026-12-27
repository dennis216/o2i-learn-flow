import {
  strand,
  breakers,
  bay,
  hopFrame,
  shower,
  type Hop,
} from './islandCoast';
import { caches, reef } from '@/lib/islandProgress';
import { visitors, fauna, understory } from './islandVisitors';
import { footSound, enableIslandSound, cue } from './islandAudio';
import {
  daylight,
  SHADOW_BACK,
  lantern,
  light,
  pond,
  shore,
  shadows,
  yard,
  facade,
  firelight,
  type Air,
} from './islandLife';
import {
  actorScale,
  still,
  orientation,
  exhale,
  type Pose,
} from './islandWalker';
import {
  Tracks,
  freshSnow,
  settleSnow,
  depth,
  powder,
  trailArt,
  type SnowState,
} from './islandTracks';
import {
  coastline,
  northShore,
  coastalStep,
  seaMist,
  landscape,
  falls,
  owlerFrames,
  owlFlight,
  flagstoneWalk,
} from './islandLandscape';
import { remaining } from '@/lib/island';
import { cavern } from './islandCave';
import {
  LIGHT_SPEC,
  TOWER,
  lighthouse,
  lighthouseDesign,
  lighthouseGround,
  lighthouseFootprint,
  lighthouseLight,
  terraceWall,
} from './islandLighthouse';
import { behind, occlude, occlusionPrefs } from './islandOcclusion';
import { boulder } from './islandSolid';
import { farmFootprintA } from './islandFarmhouse';
import { farmFootprintB, farmFootprintC } from './islandFarmhouseBC';
import { well as sceneWell } from './islandBuildings';
import { greenhouseSolid } from './islandGreenhouse';

/** Development only: draw the projection test plaza (localStorage). */
const SCENE = (() => {
  try {
    return !!import.meta.env.DEV && localStorage.getItem('isle-scene') === '1';
  } catch {
    return false;
  }
})();
import {
  shiftOf,
  startRegion,
  riverX,
  roadPoints,
  canvas,
  extent,
  lakes,
  lakeDepth,
  roadMask,
} from '@/lib/islandLayout';
import {
  landmarks,
  landmark,
  landmarkAt,
  setGreenhouseArt,
} from './islandLandmarks';
import { kiln, camp, noticeBoard } from './islandBuildings';
import { cabin, FARM, houseDesign, type CabinKind } from './islandHouses';
import {
  castShadow,
  drawKit,
  drawKitBody,
  drawKitFront,
  setKitSun,
  kitFoot,
  kitSprite,
  setKitSnow,
  type KitSprite,
} from './islandKitHouses';
import { homeTier, type KitBuilding } from './islandKitDesigns';
import {
  barnSprite,
  greenhouseSprite,
  houseSprite,
  sunStep,
} from './islandHouseArt';
import { makeYard } from './islandYard';
import { makeMeadow } from './islandMeadow';
import { makeMeadow as makeMeadow61 } from './islandMeadow61';
import { applyScheme, schemeFor } from './islandColor';
import { setLook } from '@/viewlab/art/palette';
import {
  paintRoom,
  roomOccluders,
  roomPieces,
  roomSolids,
  ROOM_FISH,
  ROOM_HOLIDAY,
  ROOM,
  ROOM_WALK,
} from './islandRoom';
import {
  FIELD,
  inField,
  tileAt,
  tileKey,
  tileCentre,
  ripe,
  daysLeft,
  crop as cropOf,
  STAND,
  binSpot,
} from '@/lib/islandFarm';
import { soil, plant, scarecrow, shippingBin, seedStand } from './islandCrops';
import {
  dirt,
  roadside,
  lawn,
  grass,
  grassDensity,
  Zone,
  dirtEdges,
  DIRT,
  DIRT_LIGHT,
} from './islandGround';
import { paintLakes, water } from './islandWater';
import { setFootprints, waterAt } from '@/lib/islandLand';
import { TREE_BOX, treeKind, treeSprites } from './islandTrees';
import {
  ART,
  fence as artFence,
  fieldSoil,
  crop as artCrop,
} from './islandArt';
import { forageToday } from '@/lib/islandForage';
import {
  zoneOf,
  coverAt,
  grade,
  ground,
  elevation,
  sites,
  stairs,
  nearCliff,
  passable,
  standable,
  climb,
  settle as offFace,
} from '../lib/islandSeasons.ts';
import { findPath } from '@/lib/islandPath';
import { drawGround, snowCap, weatherMotion } from './islandWeather';
import { useEffect, useRef, useState } from 'react';
import {
  has,
  weather,
  type IslandSave,
  type Spot,
  type Job,
} from '@/lib/island';
import { actor, item, duration, scenery } from './islandPixels';
import { sceneryDetails, stamp } from '@/lib/islandDecor';
import { useLanguage } from '@/contexts/LanguageContext';
import { terrain, ornaments } from './islandTerrain';
import { outposts } from '@/lib/islandAtlas';
type Pt = { x: number; y: number };
type Props = {
  s: IslandSave;
  season?: { season: number; holiday: string };
  spots: Record<string, Spot>;
  pins: string[];
  goal: string;
  open: (key: string) => void;
  paused: boolean;
  zoom: boolean;
  current?: string;
  choices?: React.ReactNode;
  cover?: boolean;
  photo?: boolean;
  walk?: number;
  stick?: { current: Pt };
  useKey?: number;
  hike?: number;
  ride?: number;
  live?: { current: { pos?: Pt; snow: SnowState; minutes: number } };
  edit?: (x: number, y: number, valid: boolean) => void;
  action?: Job;
  settle?: () => void;
  stations?: string[];
  transition?: boolean;
  forage?: (i: number) => void;
  discover?: (id: string) => void;
  visit?: (id: string) => void;
  /** Use the selected farm tool on a field tile. */
  farmUse?: (key: string) => void;
  /** A farm tool or seed is in hand: show the target tile. */
  farmTool?: boolean;
  /** Open the seed stand or the shipping bin. */
  farmOpen?: (what: 'shop' | 'bin') => void;
};
const mapSize = (s: IslandSave) => (s.map ? 1024 : 3240);
// The classic farmhouse's anchors, put back when the classic art is chosen.
const FARM_CLASSIC = { ...FARM };
/** Hang lit windows, smoke, snow and trim on whichever farmhouse stands. */
function anchorFarm(sp: KitSprite | null) {
  Object.assign(
    FARM,
    sp
      ? { ...sp.anchors, roof: 'kit', mask: sp.mask, box: false }
      : FARM_CLASSIC,
  );
}
// Where the other kit buildings stand (before the farm's spread-out shift).
const KIT_AT: Record<'coop' | 'lookout' | 'harbor', [number, number]> = {
  coop: [466, 224],
  lookout: [603 + 824, 142],
  harbor: [309, 369],
};
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, l: number, h: number) => Math.min(h, Math.max(l, n));
const rand = (i: number) => Math.abs(Math.sin(i * 134.85 + 3) * 7643) % 1;
export function IslandView({
  s,
  season = { season: 1, holiday: '' },
  spots,
  pins,
  goal,
  open,
  paused,
  zoom,
  current,
  choices,
  photo = false,
  walk = 0,
  stick,
  useKey = 0,
  hike = 0,
  ride = 0,
  live,
  edit,
  action,
  settle,
  stations = [],
  transition,
  cover,
  forage,
  discover,
  visit,
  farmUse,
  farmTool = false,
  farmOpen,
}: Props) {
  const { t: translate } = useLanguage();
  const player = useRef<HTMLSpanElement>(null),
    prefs = s.style || {};
  const [ratio, aspect] = useState(16 / 9);
  const [lens, adjust] = useState(1);
  const [boxWidth, measure] = useState(0);
  // About a quarter wider than before, so more of the world is in view.
  const frameWidth =
    1.25 *
    (ratio < 1
      ? Math.min(216, 250 * ratio)
      : Math.min(
          400,
          (innerHeight < 520 ? 130 : innerWidth <= 1100 ? 176 : 190) * ratio,
        ));
  const wanted = frameWidth * [0.84, 1, 1.25][prefs.view ?? 1] * lens;
  // Pick a canvas width that the screen shows at a whole-number scale, so
  // every world pixel becomes the same square block of screen pixels.
  const device = boxWidth * (window.devicePixelRatio || 1);
  const view = cover
    ? 460
    : zoom
      ? mapSize(s)
      : device
        ? Math.round(device / Math.max(1, Math.round(device / wanted)))
        : Math.round(wanted);
  const useCount = useRef(useKey);
  const touches = useRef(new Map<number, Pt>());
  const pinch = useRef(0);
  const ignoreTap = useRef(false);
  useEffect(() => {
    if (cover) return;
    const canvas = ref.current,
      parent = canvas.parentElement;
    const observe = new ResizeObserver(() => {
      if (parent.clientHeight)
        aspect(clamp(parent.clientWidth / parent.clientHeight, 0.38, 2.55));
      measure(parent.clientWidth);
    });
    observe.observe(parent);
    function wheel(e: WheelEvent) {
      if (paused || zoom || busyGuard()) return;
      e.preventDefault();
      adjust((v) =>
        clamp(v * Math.exp(clamp(e.deltaY, -160, 160) * 0.0016), 0.66, 1.48),
      );
    }
    function busyGuard() {
      return !!action || transition;
    }
    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observe.disconnect();
      canvas.removeEventListener('wheel', wheel);
    };
  }, [cover, paused, zoom, action, transition]);
  const meter = useRef<HTMLSpanElement>(null);
  const wildlife = useRef<ReturnType<typeof visitors>>(null);
  const camera = useRef<Pt>(null);
  const pathRef = useRef<Tracks>(null);
  const poseRef = useRef<Pose>({ ...still });
  const snowMask = useRef(new Set<number>());
  const lastSeason = useRef(-1);
  const badge = useRef<HTMLSpanElement>(null);
  const journey = useRef<{ target: Pt; auto: string; queue: Pt[] }>(null);
  const face = useRef(1);
  const heading = useRef<Pt>({ x: 0, y: 1 });
  const tip = useRef<HTMLSpanElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const pending = useRef<Pt>(null);
  const coastRef = useRef<{ key: string; rim: ReturnType<typeof bay> } | null>(
    null,
  );
  const picked = useRef(new Set<number>());
  const found = useRef(new Set<string>());
  const shadeRef = useRef<HTMLCanvasElement | null>(null);
  const veilRef = useRef<HTMLCanvasElement | null>(null);
  /** People drawn this frame: a copy of each finished sprite and where it
   * went, so a building redrawn over them can keep those in front on top
   * and outline those behind. */
  const shownRef = useRef<
    { x: number; y: number; m: DOMMatrix; img: HTMLCanvasElement }[]
  >([]);
  const shownPool = useRef<HTMLCanvasElement[]>([]);
  /** Tree crowns as shadow silhouettes, by kind and season. */
  const crownShade = useRef(new Map<string, HTMLCanvasElement>());
  const ringRef = useRef<HTMLCanvasElement | null>(null);
  /** A one-pixel pale ring round a sprite's silhouette. */
  function outlineOf(img: HTMLCanvasElement) {
    const ring = ringRef.current ?? document.createElement('canvas');
    ringRef.current = ring;
    ring.width = img.width;
    ring.height = img.height;
    const g = ring.getContext('2d')!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      g.drawImage(img, dx, dy);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#f4ead2';
    g.fillRect(0, 0, ring.width, ring.height);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-over';
    return ring;
  }
  const cutFade = useRef<Record<string, number>>({});
  const terrainCache = useRef<{
    key: string;
    base: HTMLCanvasElement;
    forest: Array<Pt & { i: number }>;
  } | null>(null);
  const mistCache = useRef<{
    key: string;
    layer: HTMLCanvasElement | null;
  } | null>(null);
  const keysRef = useRef(new Set<string>());
  const jump = useRef<Hop>(null),
    landed = useRef({ x: 0, y: 0, at: -100 });
  const rideNo = useRef(0),
    rideState = useRef<{ from: Pt; to: Pt; at: number } | null>(null);
  const previousHike = useRef(0);
  const previousWalk = useRef(0);
  const trail = useRef<{ x: number; y: number }[]>([]);
  const ref = useRef<HTMLCanvasElement>(null),
    pos = useRef(
      s.playerPos
        ? s.map
          ? { ...s.playerPos }
          : offFace(s.playerPos)
        : s.map
          ? { x: 271, y: 213 }
          : { x: 258, y: innerHeight < 540 ? 223 : 196 },
    ),
    lastMap = useRef(s.map),
    lastTurn = useRef(s.right),
    fx = useRef(-5000);
  useEffect(() => {
    const el = ref.current,
      ctx = el.getContext('2d'),
      style = getComputedStyle(el);
    const pal = style.getPropertyValue('--island-colors').trim().split(/\s+/);
    ART.forEach((colour, i) => (pal[200 + i] = colour));
    // Water: less saturated than the interface's teal.
    pal[11] = '#3c7f93';
    pal[13] = '#5a9ea6';
    pal[14] = '#b4ddd5';
    pal[49] = '#2c6274';
    const own = (id: string) => cover || has(s, id);
    // A colour test on the farm-ground sample (development only): the
    // buildings take its named colours before they are drawn.
    const scheme =
      prefs.yardSample === 'S'
        ? schemeFor(prefs.colorScheme, season.season)
        : null;
    setLook(
      scheme ? 'cs-' + prefs.colorScheme : '',
      scheme?.art ?? {},
      scheme?.seam ?? 1,
      scheme?.slope ?? 1,
    );
    // New hand-pixel buildings unless the classic art is chosen in settings.
    const kitOn = prefs.kitHouses !== false;
    const kitOf = (kind: CabinKind): KitBuilding | null =>
      kitOn ? (kind === 'home' ? homeTier(own) : kind) : null;
    // The farmhouse: drawn as real volumes in one of three schemes (the
    // design panel picks it), at the tier the player has built to.
    const houseTier = ({ home1: 1, home2: 2, home3: 3 } as const)[
      homeTier(own) as 'home1' | 'home2' | 'home3'
    ];
    const homeKit =
      own('house') && kitOn
        ? prefs.houseScheme === 'kit'
          ? kitSprite(homeTier(own)) // the previous round's farmhouse
          : houseSprite(prefs.houseScheme ?? 'A', houseTier)
        : null;
    // Light the house for the other hours of the day while the page is idle,
    // so the sun moving on never stalls a frame.
    if (homeKit?.lit) {
      const warm = homeKit;
      const idle =
        (window as unknown as { requestIdleCallback?: (f: () => void) => void })
          .requestIdleCallback ?? ((f: () => void) => setTimeout(f, 400));
      for (const l of [0.7, 0, -0.7])
        idle(() => {
          const v = warm.lit!(l);
          if (season.season === 3) v.winter?.();
        });
    }
    anchorFarm(homeKit);
    // The farmhouse interior: furniture pieces, what blocks the way.
    const roomSet =
      s.map === 1 && kitOn
        ? roomPieces({ own, rug: pal[prefs.rug ?? 20] ?? '#b14834' })
        : null;
    const roomBlock = roomSet ? roomSolids(roomSet) : [];
    const inFurniture = (x: number, y: number) =>
      roomBlock.some((b) => x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1);
    // The barn is drawn as volumes too; the lookout and the harbour hut
    // keep their kit art for now.
    const kitArt = (k: 'coop' | 'lookout' | 'harbor') =>
      k === 'coop' && prefs.houseScheme !== 'kit' ? barnSprite() : kitSprite(k);
    const kitPlace = (kind: 'coop' | 'lookout' | 'harbor') => {
      const [x, y] = KIT_AT[kind],
        [dx, dy] = kind === 'coop' ? shiftOf('farm') : [0, 0];
      return { x: x + dx, y: y + dy };
    };
    const map = s.map,
      sky = weather(s.day, s.climate),
      sea = map === 2;
    // Standing on the porch floor or its steps raises a walker by its height.
    const porchFloors =
      homeKit && spots.home
        ? homeKit.floors.map((f) => ({
            x0: spots.home.x + f.r[0],
            y0: spots.home.y - 1 + f.r[1],
            x1: spots.home.x + f.r[2],
            y1: spots.home.y - 1 + f.r[3],
            h: f.h,
          }))
        : [];
    const porchLift = (x: number, y: number) => {
      let h = 0;
      for (const f of porchFloors)
        if (x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1)
          h = Math.max(h, f.h);
      return h;
    };
    const lift = (x: number, y: number) =>
      map ? 0 : elevation(x, y) + porchLift(x, y);
    // A point 22 px back along the player's recent footsteps.
    function follower(q: { x: number; y: number }) {
      const t = trail.current,
        last = t[t.length - 1];
      if (last && Math.hypot(last.x - q.x, last.y - q.y) > 40) t.length = 0;
      if (
        !t.length ||
        Math.hypot(t[t.length - 1].x - q.x, t[t.length - 1].y - q.y) > 2
      ) {
        t.push({ x: q.x, y: q.y });
        if (t.length > 60) t.shift();
      }
      let need = 22,
        at = { x: q.x, y: q.y };
      for (let i = t.length - 1; i >= 0; i--) {
        const d = Math.hypot(t[i].x - at.x, t[i].y - at.y);
        if (d >= need) {
          const k = need / d;
          return {
            x: at.x + (t[i].x - at.x) * k,
            y: at.y + (t[i].y - at.y) * k,
          };
        }
        need -= d;
        at = t[i];
      }
      // Too little trail yet (just arrived, just loaded): stand beside the
      // player on walkable ground at the same level, behind first.
      for (const [dx, dy] of [
        [-face.current * 22, 3],
        [face.current * 22, 3],
        [0, 16],
        [0, -14],
      ])
        if (passable(q, { x: q.x + dx, y: q.y + dy }))
          return { x: q.x + dx, y: q.y + dy };
      return at;
    }
    const winter = season.season === 3;
    if (
      !wildlife.current ||
      lastMap.current !== map ||
      lastSeason.current !== season.season
    ) {
      wildlife.current = visitors();
      camera.current = null;
    }
    if (!map && ride !== rideNo.current) cue('cable');
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const fxOn = prefs.particles !== false && !reduced;
    if (
      !pathRef.current ||
      lastSeason.current !== season.season ||
      lastMap.current !== map
    ) {
      pathRef.current = new Tracks();
      lastSeason.current = season.season;
      poseRef.current = { ...still };
    }
    const path = pathRef.current,
      pose = poseRef.current,
      snow = live?.current.snow ?? freshSnow();
    const strideLength = [7, 9, 12][prefs.speed ?? 1];
    if (!map) {
      const colors = style
        .getPropertyValue('--isle-season-' + season.season)
        .trim()
        .split(/\s+/);
      if (colors.length === 6)
        [pal[4], pal[5], pal[6], pal[7], pal[8], pal[28]] = colors;
      if (winter) pal[11] = pal[28];
      const ground = style
        .getPropertyValue('--isle-ground-' + season.season)
        .trim()
        .split(/\s+/);
      // Ground-only shades live past the shared palette.
      ground.forEach((g, i) => (pal[66 + i] = g));
      if (scheme) applyScheme(pal, scheme);
    }
    const entering = lastMap.current !== map;
    if (entering || action || ride !== rideNo.current) jump.current = null;
    if (entering) {
      pos.current = map ? { x: 271, y: 213 } : { x: 242, y: 199 };
      lastMap.current = map;
    }
    if (lastTurn.current !== s.right) {
      fx.current = performance.now();
      lastTurn.current = s.right;
    }
    const p = pos.current;
    const owl = !cover && !s.guideGone && s.day <= 2 ? owlerFrames() : null;
    const home = spots.home;
    // The farmhouse's walls stand on this ground; nobody walks through them.
    setFootprints([
      ...(!map && homeKit ? kitFoot(homeKit, home.x, home.y - 1) : []),
      ...(!map && kitOn
        ? (['coop', 'lookout', 'harbor'] as const).flatMap((k) => {
            if (!own(k)) return [];
            const at = kitPlace(k);
            return kitFoot(kitArt(k), at.x, at.y);
          })
        : []),
      ...(!map && own('house') && !homeKit
        ? (houseDesign === 'B'
            ? farmFootprintB
            : houseDesign === 'C'
              ? farmFootprintC
              : farmFootprintA)(home.x, home.y - 1)
        : []),
      ...(!map && own('tower')
        ? lighthouseFootprint(TOWER.x, TOWER.y, lighthouseDesign, own('wall'))
        : []),
    ]);
    if (!map && ride !== rideNo.current) {
      rideNo.current = ride;
      const to = p.x > 0 ? spots.returnCable : spots.winch;
      rideState.current = { from: { ...p }, to, at: performance.now() };
    }
    const busy = !!action || transition;

    if (action) {
      const a = spots[action.spot];
      p.x = a.x - Math.round(15 * actorScale);
      p.y = a.y + 1;
      face.current = 1;
    }
    const w = el.width,
      h = el.height;
    const left = extent.left[own('west') ? 1 : 0],
      right = extent.right[own('east') ? 1 : 0],
      top = extent.top[own('north') ? 1 : 0],
      bottom = extent.bottom[own('south') ? 1 : 0];
    const edges = (y: number) => coastline(y, top, bottom, left, right);
    const rimKey = [left, top, right, bottom].join();
    if (!coastRef.current || coastRef.current.key !== rimKey)
      coastRef.current = { key: rimKey, rim: bay(bottom, edges) };
    const rim = coastRef.current.rim;
    for (const l of landmarks) if (l.shore) l.y = (rim(l.x) ?? bottom) - 34;
    const west = own('cable'),
      east = own('study2');
    const limits = (y: number) => {
      const row = Math.floor(y),
        offset = y - row;
      const [a, b] = edges(row),
        [u, v] = edges(row + 1);
      const l = a + (u - a) * offset,
        r = b + (v - b) * offset;
      return [
        Math.max(west ? l : 16, l) + 3,
        Math.min(east ? r : startRegion.east, r) - 3,
      ];
    };
    // Winter roofs carry a settled cover of snow along their courses.
    setKitSnow(winter && map === 0 ? 0.6 : 0);
    // Keep terrain and fog when only a dialog or the player position changed.
    const terrainKey = JSON.stringify([
      map,
      cover,
      pal,
      s.done,
      s.day,
      s.planted,
      s.watered,
      home.x,
      prefs.roof,
      prefs.rug,
      kitOn,
      prefs.houseScheme,
      prefs.yardSample,
      prefs.yardLayout,
      prefs.yardPaving,
      prefs.colorScheme,
      prefs.yardRev,
      winter ? s.drift : null,
    ]);
    const cached =
      terrainCache.current?.key === terrainKey ? terrainCache.current : null;
    const base = cached?.base ?? document.createElement('canvas');
    if (!cached) {
      base.width = map ? 1600 : canvas.w;
      base.height = map ? 1000 : canvas.h;
    }
    const mistKey = [
      map,
      top,
      bottom,
      left,
      right,
      west,
      east,
      pal[16],
      pal[17],
      pal[18],
    ].join();
    if (mistCache.current?.key !== mistKey)
      mistCache.current = {
        key: mistKey,
        layer: map
          ? null
          : seaMist(base, edges, top, bottom, west, east, pal, startRegion),
      };
    const mist = mistCache.current.layer;
    const canopy = document.createElement('canvas');
    canopy.width = TREE_BOX.w;
    canopy.height = TREE_BOX.h;
    const leaves = canopy.getContext('2d');
    const sprite = document.createElement('canvas');
    sprite.width = 160;
    sprite.height = 128;
    const pixels = sprite.getContext('2d');
    pixels.translate(64, 92);
    const bg = base.getContext('2d');
    let c = bg;
    // The greenhouse landmark is a volume; it paints wherever r paints.
    setGreenhouseArt((x, y, winter) =>
      drawKit(c, greenhouseSprite(winter), x, y),
    );
    function r(x: number, y: number, w: number, h: number, n: number) {
      c.fillStyle = pal[n];
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    function oval(x: number, y: number, a: number, b: number, n: number) {
      for (let j = -b; j <= b; j++) {
        const l = Math.round(a * Math.sqrt(1 - (j * j) / b / b));
        r(x - l, y + j, l * 2 + 1, 1, n);
      }
    }
    const forest: { x: number; y: number; i: number }[] = cached?.forest ?? [];
    let yardArt: {
      inside: (x: number, y: number) => boolean;
      ground: (c: CanvasRenderingContext2D, ox: number, oy: number) => void;
      details: (
        r: (x: number, y: number, w: number, h: number, n: number) => void,
      ) => void;
      trees?: (
        list: Pt[],
        c: CanvasRenderingContext2D,
        ox: number,
        oy: number,
        r: (x: number, y: number, w: number, h: number, n: number) => void,
      ) => void;
    } | null = null;
    const treeSprite = treeSprites(pal);
    const road = roadPoints(spots),
      onRoad = roadMask(road);
    function tree(x: number, y: number, i: number, clearance = 33) {
      if (c !== bg || map) return crown(x, y, i);
      const m = bg.getTransform();
      const u = x + m.e - canvas.ox,
        v = y + m.f - canvas.oy;
      if (
        nearCliff(u, v + 4, 6) ||
        waterAt(u, v)[1] > -10 ||
        sites.some(([a, b]) => Math.abs(a - u) < 21 && Math.abs(v - b) < 24) ||
        stairs.some(
          (q) =>
            Math.abs(q.x - u) < 52 && v > q.top.y - 30 && v < q.foot.y + 76,
        ) ||
        (v > 230 && Math.abs(u - 36 - 27 * Math.sin((v + 259) / 57)) < 30) ||
        landmarks.some(
          (l) => Math.abs(u - l.x) < l.clear && v > l.y - 26 && v < l.y + 62,
        ) ||
        onRoad(u, v) ||
        onRoad(u - 8, v) ||
        onRoad(u + 8, v) ||
        inField(u, v + 6, 18)
      )
        return;
      if (
        (Math.abs(u - home.x) < 92 && v > home.y - 128 && v < home.y + 118) ||
        // Other houses keep their walls and roofs clear of trunks too.
        (
          [
            ['coop', 466 + shiftOf('farm')[0], 224 + shiftOf('farm')[1]],
            ['lookout', kitOn ? 603 + 824 : 603, 142],
            ['harbor', 309, 369],
          ] as const
        ).some(
          ([id, hx, hy]) =>
            own(id) && Math.abs(u - hx) < 60 && v > hy - 70 && v < hy + 26,
        ) ||
        Object.values(spots).some(
          (a) =>
            a.map === 0 &&
            Math.abs(u - a.x) < clearance &&
            v > a.y - 24 &&
            v < a.y + 58,
        )
      )
        return;
      forest.push({ x: u, y: v, i });
    }
    function crown(x: number, y: number, i: number, flat = false) {
      const load = winter ? coverAt(s, 3, zoneOf(x, y)) : 0;
      c.drawImage(
        treeSprite(
          treeKind(i),
          i,
          season.season,
          winter ? Math.max(0.34, Math.min(1, load / 10)) : 0,
          flat,
        ),
        Math.round(x) - TREE_BOX.x,
        Math.round(y) - TREE_BOX.y,
      );
    }
    // Loose rocks share the cliff's stone: sunk in the turf, lit top left.
    function rock(x: number, y: number, d: number) {
      boulder(r, x, y, d + 1, Math.round(d * 1.2) + 3, x * 0.37 + y);
    }
    // Scenery that belongs to a place slides with it in the spread-out layout.
    function at(id: string, draw: () => void) {
      const [dx, dy] = shiftOf(id);
      bg.save();
      bg.translate(dx, dy);
      draw();
      bg.restore();
    }
    function hut(x: number, y: number, kind: CabinKind) {
      const kit = kitOf(kind);
      if (kit) {
        drawKit(
          c,
          kind === 'home' && homeKit
            ? homeKit
            : kind === 'coop'
              ? kitArt('coop')
              : kitSprite(kit),
          x,
          y,
        );
        if (kind === 'home' && own('flag')) {
          // The pole stands on the ridge, so it never floats in the air.
          const f = x + FARM.flag,
            foot = y + FARM.peak + 2,
            top = foot - 30;
          r(f, top, 2, 30, 1);
          r(f + 2, top, 16, 10, 1);
          r(f + 2, top + 1, 15, 8, 11);
          r(f + 2, top + 1, 15, 2, 14);
        }
        return;
      }
      cabin(
        r,
        x,
        y,
        kind,
        kind === 'home' ? (prefs.roof ?? 20) : kind === 'coop' ? 19 : 20,
        kind === 'home' && own('flag'),
      );
    }
    function boat(x: number, y: number) {
      oval(x, y + 3, 19, 4, 13);
      r(x - 16, y - 4, 32, 5, 1);
      r(x - 20, y - 7, 40, 4, 2);
      r(x - 20, y - 7, 38, 1, 9);
      r(x, y - 35, 2, 28, 1);
      for (let i = 0; i < 22; i++) {
        r(x + 2, y - 33 + i, i * 0.65, 1, i % 8 === 0 ? 12 : 15);
        r(x - i * 0.65, y - 33 + i, i * 0.65, 1, 20);
      }
    }
    function rabbit(x: number, y: number, time: number) {
      // The shadow stays on the ground throughout the hop.
      const leap = Math.max(0, Math.sin(time * 4));
      const dir = Math.cos(time) > 0 ? 1 : -1;
      x = Math.round(x);
      oval(x, y, 4, 1, 6);
      ctx.save();
      ctx.translate(x, y - Math.round(leap * 2));
      ctx.scale(dir, 1);
      r(-4, -3, 2, 2, 15);
      r(-3, -4, 6, 4, 18);
      r(-3, -4, 6, 3, 15);
      r(-2, -5, 4, 2, 15);
      r(1, -6, 4, 4, 15);
      r(2, -8, 1, 3, 15);
      r(4, -9, 1, 4, 15);
      r(4, -8, 1, 2, 26);
      r(3, -5, 1, 1, 0);
      r(5, -4, 1, 1, 25);
      r(-2, -1, 2, 1, 15);
      r(2, -1, 2, 1, 15);
      ctx.restore();
    }
    if (!cached) bg.translate(map ? 512 : canvas.ox, map ? 540 : canvas.oy);
    if (!cached && !map) {
      for (let y = top - 8; y <= bottom + 8; y++) {
        const [u, v] = edges(y);
        for (const [i, n] of [
          [-8, 13],
          [-5, 14],
          [-2, 15],
          [0, 9],
          [6, 10],
          [12, 7],
          [15, 8],
        ]) {
          if (y >= top + i && y <= bottom) r(u + i, y, v - u - 2 * i, 1, n);
        }
      }
      // Old growth, open paths and a winding creek connect the seven field stations.
      const trail = (x: number, y: number, u: number, v: number) => {
        const length = Math.ceil(Math.hypot(u - x, v - y));
        for (let i = 0; i <= length; i++) {
          const d = i / length,
            bend = 9 * Math.sin(d * Math.PI * 4);
          const a = x + (u - x) * d + (bend * (y - v)) / length,
            b = y + (v - y) * d + (bend * (u - x)) / length;
          if (Math.abs(a - home.x) < 54 && b < home.y + 4 && b > home.y - 118)
            continue;
          oval(a, b, 6, 4, DIRT);
          oval(a, b, 5, 3, DIRT_LIGHT);
          if (i % 7 === 0) r(a - 4, b - 3, 2, 1, 3);
        }
      };
      const stops = Object.values(spots).filter((k) => k.map === 0);
      const nearLake = (x: number, y: number) =>
        lakes.some(
          ([cx, cy, w, h], k) =>
            Math.abs(x - cx) < w * 1.5 &&
            Math.abs(y - cy) < h * 1.6 &&
            lakeDepth(k, x, y + 6) < 1.12,
        );
      // The tide line recedes between rocky headlands.
      for (let x = left + 72; x < right - 72; x++) {
        const offset = northShore(x, left, right);
        bg.clearRect(x, top - 8, 1, offset + 8);
        for (const [dy, n] of [
          [-8, 13],
          [-5, 14],
          [-2, 15],
          [0, 9],
          [6, 10],
          [12, 7],
          [15, 8],
        ])
          r(x, top + offset + dy, 1, 20 - dy, n);
      }
      // Woods grow in stands with open meadow between them, not evenly.
      const stands: [number, number, number, number][] = [
        [215, -300, 125, 0.85], // pine woods behind the grove and hunting ground
        [-60, -120, 150, 0.7], // west bank
        [620, -95, 62, 0.75], // birch knoll
        [505, -280, 80, 0.55], // north rocks
        [100, -60, 60, 0.5], // river bend
        [690, -300, 90, 0.6],
        [-300, 0, 260, 0.55],
        [1000, -100, 260, 0.55],
      ];
      const density = (x: number, y: number) =>
        Math.max(
          0.07,
          ...stands.map(
            ([u, v, k, w]) =>
              w * Math.exp(-((x - u) ** 2 + (y - v) ** 2) / k / k),
          ),
        ) *
          glade(x, y) +
        ((y < -430 ? 0.18 : 0) + coastWood(x, y)) * glade(x, y);
      // Open glades of wildflowers break up the big woods.
      const glades = [
        [-960, -430, 120],
        [700, -820, 140],
        [-320, -900, 120],
        [1460, 40, 110],
        [1000, -1010, 100],
        [-1050, -150, 90],
        [220, -1000, 90],
      ];
      const glade = (x: number, y: number) =>
        Math.min(
          1,
          ...glades.map(([u, v, k]) =>
            Math.min(
              1,
              Math.max(0, (Math.hypot(x - u, (y - v) * 1.3) - k) / 60),
            ),
          ),
        );
      // A belt of wood follows the coast, broken by a few clearings.
      const coastWood = (x: number, y: number) => {
        const [lo, hi] = edges(y),
          d = Math.min(x - lo, hi - x, y - top - northShore(x, left, right));
        const gap = Math.sin(x / 83 + y / 61) > 0.72 ? 0.3 : 1;
        return d < 200 ? 0.8 * Math.min(1, (200 - d) / 90) * gap : 0;
      };
      // Textured grass first, so everything else sits on top of it.
      const onLand = (x: number, y: number) => {
        const [u, v] = edges(y);
        if (x < u + 15 || x > v - 15 || y > bottom - 15) return false;
        return y > top + northShore(x, left, right) + 15;
      };
      if (grassDensity === 'old')
        lawn(
          bg,
          r,
          pal,
          onLand,
          [left, top, right, bottom],
          season.season,
          bg.getTransform().e,
          bg.getTransform().f,
        );
      else
        grass(
          bg,
          r,
          pal,
          onLand,
          (x, y) => {
            const wet = waterAt(x, y)[1];
            if (wet > -28 || nearLake(x, y)) return Zone.Bank;
            if (
              onRoad(x, y) ||
              onRoad(x - 8, y) ||
              onRoad(x + 8, y) ||
              onRoad(x, y - 8) ||
              onRoad(x, y + 8)
            )
              return Zone.Verge;
            if (
              inField(x, y + 6, 28) ||
              (Math.abs(x - home.x) < 96 && y > home.y - 130 && y < home.y + 70)
            )
              return Zone.Farm;
            return density(x, y) > 0.42 ? Zone.Forest : Zone.Meadow;
          },
          [left, top, right, bottom],
          season.season,
          bg.getTransform().e,
          bg.getTransform().f,
          grassDensity,
        );
      paintLakes(r, oval, season.season, winter);
      // The yard art sample: one designed area round the farmhouse.
      const sample = prefs.yardSample;
      const yardIn = {
        season: season.season,
        pal,
        home,
        house: homeKit
          ? {
              foot: homeKit.foot.map(
                (f) =>
                  [
                    f[0] + home.x,
                    f[1] + home.y - 1,
                    f[2] + home.x,
                    f[3] + home.y - 1,
                  ] as [number, number, number, number],
              ),
              floors: (homeKit.floors ?? []).map(
                (f) =>
                  [
                    f.r[0] + home.x,
                    f.r[1] + home.y - 1,
                    f.r[2] + home.x,
                    f.r[3] + home.y - 1,
                  ] as [number, number, number, number],
              ),
              steps: homeKit.anchors.steps
                ? {
                    x: home.x + homeKit.anchors.steps.x,
                    y: home.y - 1 + homeKit.anchors.steps.y,
                  }
                : { x: home.x + FARM.steps.x, y: home.y + FARM.steps.y },
            }
          : null,
        road,
        land: onLand,
        wet: (x, y) => waterAt(x, y)[1] > -28 || nearLake(x, y),
        field: (x, y) => inField(x, y, 3),
      };
      if (!sample || sample === 'off' || !own('house')) yardArt = null;
      else if (sample === 'S') {
        // Round 6: the farm-ground sample round the farmhouse and the
        // greenhouse (islandMeadow.ts).
        const glass = landmarks.find((l) => l.id === 'greenhouse');
        const bin = binSpot(home, homeKit?.anchors.right);
        const post = spots.post;
        const rev61 = prefs.yardRev === '6.1';
        yardArt = (rev61 ? makeMeadow61 : makeMeadow)({
          variant: 'A',
          ...yardIn,
          layout: prefs.yardLayout ?? 'B',
          paving: prefs.yardPaving ?? 'stone',
          look: scheme,
          extra: glass
            ? [
                {
                  foot: [glass.x - 24, glass.y - 32, glass.x + 24, glass.y],
                  door: { x: glass.x, y: glass.y },
                },
              ]
            : [],
          props: [
            [bin.x, bin.y, 14],
            ...(post
              ? ([[post.x, post.y, 10]] as [number, number, number][])
              : []),
            ...(post
              ? ([[post.x + 26, post.y - 6, 18]] as [number, number, number][])
              : []),
          ],
        });
      } else yardArt = makeYard({ ...yardIn, variant: sample });
      for (const [u, v, k] of glades)
        for (let i = 0; i < k * 3; i++) {
          const a = rand(u + i) * Math.PI * 2,
            d = Math.sqrt(rand(v + i * 3)) * k * 0.9;
          const x = Math.round(u + Math.cos(a) * d),
            y = Math.round(v + (Math.sin(a) * d) / 1.3);
          if (
            x < edges(y)[0] + 30 ||
            x > edges(y)[1] - 30 ||
            nearLake(x, y) ||
            yardArt?.inside(x, y)
          )
            continue;
          r(x, y - 3, 1, 4, 6);
          if (winter) continue;
          const bloom = [
            [25, 15, 12, 24],
            [12, 15, 23, 25],
            [21, 12, 20, 15],
          ][season.season % 3][Math.floor(rand(i * 7 + u) * 4)];
          r(x - 1, y - 5, 3, 2, bloom);
          r(x, y - 5, 1, 1, 15);
        }
      const tries = Math.round(
        (2800 * (right - left) * (bottom - top)) / 2143 / 1065,
      );
      const belt = Math.round(tries * 0.45);
      for (let i = 0; i < tries + belt; i++) {
        let x = left + 38 + rand(i + 806) * (right - left - 76),
          y = top + 50 + rand(i + 431) * (bottom - top - 96);
        if (i >= tries) {
          // Extra trunks packed into the coastal belt.
          const depth = 36 + rand(i + 17) ** 1.6 * 130,
            side = Math.floor(rand(i + 3) * 3);
          if (side === 2) {
            y = top + northShore(x, left, right) + depth + 14;
          } else {
            y = Math.min(y, bottom - 90);
            const [lo, hi] = edges(y);
            x = side ? hi - depth : lo + depth;
          }
          if (rand(i + 29) > glade(x, y)) continue;
        }
        if (x > 46 && x < 486 && y > 20 && y < 284) continue;
        if (x < edges(y)[0] + 36 || x > edges(y)[1] - 36) continue;
        if (nearLake(x, y)) continue;
        if (
          y > -300 &&
          y < 262 &&
          Math.abs(x - 36 - Math.sin((y + 259) / 57) * 27) < 32
        )
          continue;
        if (stops.some((a) => Math.hypot(x - a.x, y - a.y) < 42)) continue;
        if (
          landmarks.some(
            (l) => Math.hypot(x - l.x, (y - l.y) * 1.4) < l.clear + 34,
          )
        )
          continue;
        if (onRoad(x, y) || onRoad(x - 10, y) || onRoad(x + 10, y)) continue;
        // The farm field stays open ground.
        if (inField(x, y + 6, 18)) continue;
        // Nothing lies on a rock face, a side wall or in the water.
        if (nearCliff(x, y, 24) || waterAt(x, y)[1] > -8) continue;
        const roll = rand(i + 71),
          wood = density(x, y);
        // Inside the yard sample only trees stay; its ground is designed.
        if (roll >= wood && yardArt?.inside(x, y)) continue;
        if (roll < wood)
          tree(
            x,
            y,
            x < 60 ? (i % 5) + 1 : y < -240 ? (i % 3 === 1 ? 2 : 4) : i % 7,
          );
        else if (roll < wood + 0.05) rock(x, y, 5 + (i % 7));
        else if (roll < wood + 0.08) {
          // A fallen log with its rings showing.
          oval(x, y + 3, 15, 3, 7);
          r(x - 13, y - 4, 24, 7, 1);
          r(x - 12, y - 3, 22, 5, 2);
          r(x - 12, y - 3, 22, 1, 3);
          r(x + 9, y - 4, 5, 7, 1);
          r(x + 10, y - 3, 3, 5, 27);
          r(x + 11, y - 2, 1, 3, 2);
          r(x - 5, y - 6, 3, 2, 5);
          r(x - 3, y - 7, 2, 2, 6);
        } else if (roll < wood + 0.11) {
          // An old stump.
          oval(x, y + 2, 9, 3, 7);
          r(x - 6, y - 6, 12, 8, 1);
          r(x - 5, y - 5, 10, 7, 2);
          r(x - 5, y - 7, 10, 3, 27);
          r(x - 3, y - 6, 6, 1, 3);
          r(x - 8, y + 1, 3, 2, 1);
          r(x + 6, y + 1, 3, 2, 1);
        } else if (roll < wood + 0.17) {
          // A round shrub, berries in summer and autumn, snow in winter.
          const k = 7 + (i % 4);
          oval(x, y + 2, k + 3, 4, 7);
          for (const [u, v, w] of [
            [-k * 0.6, -3, k * 0.7],
            [k * 0.55, -2, k * 0.65],
            [0, -6, k * 0.8],
          ]) {
            oval(x + u, y + v, w, w * 0.8, 4);
            oval(x + u - 1, y + v - 1, w - 2, w * 0.8 - 2, 5);
            oval(x + u - 2, y + v - 2, w * 0.4, w * 0.3, 6);
          }
          if (winter) {
            oval(x, y - 10, k * 0.7, 2, 15);
            oval(x - k * 0.6, y - 7, k * 0.4, 2, 15);
          } else if (i % 3 === 0)
            for (let j = 0; j < 5; j++)
              r(
                x - k + rand(i + j) * k * 2,
                y - 8 + rand(i + j + 9) * 7,
                2,
                2,
                j % 2 ? 19 : 24,
              );
        } else if (roll < wood + 0.24) {
          oval(x, y, 16, 7, 7);
          for (let j = 0; j < 14; j++) {
            const a = x + rand(i * 37 + j) * 27 - 13,
              b = y + rand(i + j) * 12 - 6;
            r(a, b - 4, 1, 5, 5);
            r(a - 1, b - 5, 3, 2, [12, 15, 25, 23][i % 4]);
          }
        }
      }
      // One water system, read from the terrain data: a stream across the
      // high ground feeds a lake on the lip, the waterfall drops into a
      // plunge pool, and the pool narrows into the river.
      water(
        r,
        [-90, -480, 160, 258],
        (x, y) => {
          const [kind, d] = waterAt(x, y);
          return kind === 'falls' ? 9 : d;
        },
        304 + season.season * 6,
      );
      // Light grass patches sit under the roads, not over them.
      for (let i = 0; i < 24; i++) {
        const x = 86 + rand(i) * 370,
          y = 78 + rand(i + 13) * 147;
        oval(
          x,
          y,
          12 + Math.floor(rand(i) * 21),
          5 + Math.floor(rand(i) * 7),
          7,
        );
      }
      // One ring road and its lanes: soft edges first, then the worn middle,
      // so crossings merge instead of stacking.
      const skipHome = (x: number, y: number) =>
        (Math.abs(x - home.x) < 54 && y < home.y + 4 && y > home.y - 118) ||
        inField(x, y, 4);
      dirt(r, oval, road, skipHome);
      dirtEdges(
        bg,
        pal,
        [left, top, right, bottom],
        season.season,
        bg.getTransform().e,
        bg.getTransform().f,
      );
      roadside(r, road, (x, y) => skipHome(x, y) || !!yardArt?.inside(x, y));
      if (yardArt) {
        yardArt.ground(bg, bg.getTransform().e, bg.getTransform().f);
        yardArt.details(r);
      }
      for (const j of [123, -190]) {
        const x = 36 + Math.sin((j + 259) / 57) * 27;
        for (let i = -5; i <= 5; i++) {
          r(x + i * 5, j - 8, 4, 18, 2);
          r(x + i * 5, j - 7, 4, 14, 3);
        }
        for (const v of [-10, 7]) {
          r(x - 25, j + v, 55, 2, 1);
          for (let i = -2; i <= 2; i++) r(x + i * 12, j + v - 3, 3, 6, 2);
        }
      }
      for (let i = 0; i < 12; i++) {
        rock(633 + i * 11, -271 + Math.sin(i) * 6, 13 + (i % 4));
        const x = 268 + Math.sin((i * Math.PI) / 6) * 47,
          y = -206 + Math.cos((i * Math.PI) / 6) * 26;
        rock(x, y, 6);
        r(x - 3, y - 13, 7, 10, 18);
      }
      r(264, -232, 8, 26, 16);
      r(266, -232, 3, 24, 18);
      // A post-and-rail fence along the back of the farm field.
      artFence(r, FIELD.x - 6, FIELD.y - 4, FIELD.cols * FIELD.tile + 12);
      for (let i = 0; i < 16; i++) {
        r(643 + i * 4, -274, 2, 7 + (i % 4) * 3, 23);
        r(644 + i * 4, -275, 1, 5, 14);
      }
      for (const k of [
        'glade',
        'falls',
        'ruins',
        'cliffs',
        'mill',
        'delta',
        'cove',
      ]) {
        const a = spots[k];
        r(a.x - 2, a.y - 21, 4, 22, 1);
        r(a.x - 10, a.y - 23, 21, 14, 2);
        r(a.x - 9, a.y - 22, 19, 12, 9);
        bg.fillStyle = pal[1];
        bg.font = 'bold 11px ' + style.fontFamily;
        bg.fillText('∑', a.x - 4, a.y - 12);
      }
      for (let i = 0; i < 6; i++)
        tree(-245 + i * 13, -234 - Math.sin(i) * 11, 28);
      for (let i = 0; i < 12; i++) {
        r(620 + i * 14, -92, 2, 19, 5);
        r(619 + i * 14, -92, 4, 6, 9);
      }
      for (let i = 0; i < 11500; i++) {
        const y = top + 18 + rand(i) * (bottom - top - 36),
          x = left + 20 + rand(i + 200) * (right - left - 40);
        if (x < edges(y)[0] + 18 || x > edges(y)[1] - 18) continue;
        if (nearLake(x, y) || yardArt?.inside(x, y)) continue;
        r(x, y, 1 + (i % 4), 1, i % 2 ? 7 : 6);
        if (i % 12 === 0) {
          r(x, y - 3, 1, 4, 5);
          r(x - 1, y - 4, 3, 2, [15, 12, 24, 20][(i % 7) % 4]);
          r(x, y - 5, 1, 2, 15);
        }
      }

      for (const [x, y] of [
        [164, 208],
        [190, 90],
        [298, 130],
        [393, 206],
        [305, 227],
        [193, 228],
        [156, 180],
        [331, 102],
        [404, 178],
        [358, 228],
        [125, 218],
        [72, 158],
      ]) {
        for (let j = 0; j < 6; j++) {
          const u = x + rand(j + x) * 22,
            v = y + rand(j + y) * 10;
          oval(u, v, 6, 5, 5);
          oval(u, v - 2, 5, 4, 6);
          r(u - 3, v - 6, 4, 2, 7);
          r(u + 2, v - 3, 2, 2, j % 2 ? 12 : 24);
        }
      }
      for (const [x, y] of [
        [173, 113],
        [200, 101],
        [295, 97],
        [320, 117],

        [80, 231],
        [104, 238],
        [341, 215],
        [377, 213],
      ])
        tree(x, y, x % 13);
      // Frame the approach to the cabin without hiding the rack or garden.
      tree(336, 176, 2, 28);
      tree(184, 157, 4, 28);
      at('grove', () => {
        for (let i = 0; i < 13; i++) {
          const x = 112 + i * 4,
            y = 127 + Math.sin(i / 4) * 6 + i;
          r(x, y, 2, 2, 2);
          r(x + 2, y + 3, 2, 1, 2);
        }
        if (own('track'))
          for (let i = 0; i < 150; i++) {
            const x = 99 + i,
              y = 124 + i * 0.38 + Math.sin(i / 23) * 6;
            r(x, y, 1, 6 + rand(i) * 4, 9);
            r(x, y + 2, 1, 3, 10);
          }
        for (let j = 0; j < 9; j++)
          if (j === 7) {
            oval(92, 131, 6, 4, 2);
            oval(92, 129, 5, 3, 9);
          } else tree(66 + (j % 3) * 26, 83 + Math.floor(j / 3) * 24, j + 13);
      });
      for (let i = 0; i < 14; i++) {
        const x = 224 + Math.sin(i * 0.5) * 4 - i * 0.8,
          y = 221 + i * 3;
        r(x + (i % 2) * 3, y, 2, 2, 9);
      }

      if (own('house'))
        for (let i = 0; i < 177; i++) {
          const x = 110 + i * 1.55,
            y = 200 + Math.sin(i / 20) * 9;
          r(x, y, 2, 10 + rand(i) * 4, 9);
          r(x, y + 2, 2, 6 + rand(i) * 3, 10);
          if (i % 7 === 0) r(x, y + 5, 2, 1, 3);
        }
      // The paved path leads on from the cabin's front steps.
      // (laid flush as flagstones, not stacked slabs that read as stairs).
      if (own('path') && !yardArt)
        flagstoneWalk(
          r,
          Array.from({ length: 13 }, (_, j) => [
            home.x + FARM.steps.x + Math.sin(j / 2.2) * 6,
            // From the foot of whichever house's steps.
            home.y + Math.max(24, FARM.steps.y + 4) + j * 10,
          ]),
          14,
          7,
        );
      for (let j = 0; j < 18; j++) {
        const x = 70 + j * 24;
        if (Math.abs(x - 153) > 34 && Math.abs(x - 264) > 39)
          tree(x, 58 + rand(j) * 17, j);
      }
      at('rocks', () => {
        for (let i = 0; i < 8; i++)
          rock(388 + i * 10, 76 + rand(i) * 12, 8 + (i % 6));
        if (own('pick')) {
          oval(420, 78, 12, 12, 1);
          r(409, 78, 23, 11, 0);
        }
      });
      for (const [u, n] of [
        [0, 6],
        [2, 10],
        [4, 13],
        [7, 11],
      ])
        oval(114, 185, 40 - u, 22 - u, n);
      for (let j = 0; j < 13; j++) {
        const x = 84 + rand(j) * 56,
          y = 173 + rand(j + 31) * 23;
        r(x, y, 7, 1, 14);
        if (j % 3 === 0) {
          oval(x, y, 5, 2, 7);
          r(x, y - 2, 3, 2, 25);
        }
      }

      if (own('kiln')) at('carpentry', () => kiln(r, 512, -100, 0, true));
      if (own('pier'))
        for (let j = 0; j < 14 + (bottom - extent.bottom[0]) / 4; j++) {
          r(359, 239 + 4 * j, 26, 3, 2);
          r(360, 239 + 4 * j, 24, 2, 3);
          if (j % 4 === 0) {
            r(357, 233 + 4 * j, 4, 9, 1);
            r(383, 233 + 4 * j, 4, 9, 1);
          }
        }
      at('plot', () => {
        // A kitchen garden: one patch of loose, turned earth on the 16 px
        // grid, crops in rows, and a post-and-rail fence behind it.
        if (own('fence')) artFence(r, 325, 114, 90);
        if (own('field'))
          for (let j = 0; j < 10; j++) {
            const u = j % 5,
              v = Math.floor(j / 5),
              x = 329 + u * 16,
              y = 121 + v * 16;
            fieldSoil(r, x, y, 16, !!s.watered, {
              n: v === 0,
              s: v === 1,
              w: u === 0,
              e: u === 4,
            });
          }
        if (own('field') && (s.planted || cover))
          for (let j = 0; j < 10; j++) {
            const grown = (s.day > s.planted && s.watered) || cover;
            artCrop(
              r,
              337 + (j % 5) * 16,
              133 + Math.floor(j / 5) * 16,
              grown ? 2.5 : 0.5,
              j * 7 + 3,
            );
          }
      });
      at('farm', () => {
        if (own('orchard'))
          for (let j = 0; j < 4; j++)
            tree(428 + (j % 2) * 27, 135 + Math.floor(j / 2) * 28, 4);
        if (own('hive'))
          for (let j = 0; j < 4; j++) r(432, 183 - j * 4, 14, 3, 12);
        if (own('coop')) hut(466, 224, 'coop');
      });
      if (own('tower')) {
        // The lighthouse on its rocky knoll; the terrace wall when built.
        const parts = {
          stairs: own('stairs'),
          optic: own('optic'),
          lit: own('light'),
          wall: own('wall'),
        };
        lighthouseGround(r, TOWER.x, TOWER.y, lighthouseDesign, parts);
        lighthouse(r, TOWER.x, TOWER.y, lighthouseDesign, parts);
        if (parts.wall) terraceWall(r, TOWER.x, TOWER.y, lighthouseDesign);
      }
      if (own('north')) {
        bg.save();
        bg.translate(0, -785);
        for (let i = 0; i < 26; i++) {
          const x = left + 91 + (right - left - 182) * rand(i + 190);
          if (Math.abs(x - 266) > 22)
            tree(x, -49 + rand(i + 90) * 25, (i % 3) + 28);
        }
        for (let j = 0; j < 20; j++) {
          r(262 + Math.sin(j / 5) * 9, -64 + j * 5, 11, 5, 9);
          r(263 + Math.sin(j / 5) * 9, -64 + j * 5, 3, 1, 3);
        }
        bg.restore();
      }

      if (own('west')) {
        bg.save();
        bg.translate(-848, 0);
        for (let i = 0; i < 23; i++)
          tree(-80 + rand(i + 6) * 87, (i % 2 ? 78 : 261) + rand(i) * 25, i);
        oval(-40, 155, 52, 61, 5);
        oval(-40, 155, 49, 59, 13);
        for (let j = 0; j < 22; j++) {
          r(-51 + j * 5, 170, 4, 13, 2);
          r(-51 + j * 5, 170, 4, 10, 3);
          if (j % 4 === 0) r(-51 + j * 5, 166, 3, 8, 1);
        }

        for (let i = 0; i < 20; i++) {
          const u = -68 + rand(i) * 47,
            v = 127 + rand(i + 6) * 62;
          oval(u, v, 5, 3, 6);
          r(u, v - 2, 3, 3, 25);
        }
        bg.restore();
      }
      bg.save();
      bg.translate(824, 0);
      if (own('east'))
        for (let j = 0; j < 11; j++) rock(563 + j * 5, 132 + rand(j) * 22, 13);
      if (own('east')) {
        for (let i = 0; i < 35; i++) {
          const x = 522 + rand(i) * 114,
            y = 182 + rand(i + 23) * 70;
          if (i % 3) rock(x, y, 6 + (i % 4));
          else tree(x, y, i);
        }
        for (let j = 0; j < 9; j++) tree(520 + j * 13, 70 + rand(j) * 20, j);
        for (let j = 0; j < 15; j++)
          r(502 + j * 7, 150 + Math.sin(j * 0.5) * 5, 6, 10, 17);
      }
      if (own('lookout')) {
        hut(603, 142, 'lookout');
        if (!kitOn) {
          r(603, 73, 3, 43, 1);
          r(585, 75, 39, 5, 2);
          r(586, 70, 3, 17, 1);
          r(620, 70, 3, 17, 1);
        }
      }
      bg.restore();
      if (own('south')) {
        for (let i = 0; i < 16; i++)
          tree(52 + rand(i) * 433, 327 + rand(i + 1) * 23, 3 * i);
        for (let i = 0; i < 13; i++) r(272, 297 + i * 9, 14, 8, 3);
        for (let i = 0; i < 18; i++) r(285, 386 + i * 2, 17, 1, 2);
        boat(322, 411);
        if (own('market'))
          for (let j = 0; j < 3; j++) {
            const x = 348 + j * 36;
            r(x, 370, 30, 18, 1);
            for (let i = 0; i < 6; i++)
              r(x + i * 5, 359, 5, 16, i % 2 ? 20 : 15);
            r(x, 381, 30, 3, 9);
          }
      }

      if (own('south'))
        for (let j = 0; j < 10; j++)
          // Leave the harbour hut in the clear.
          if (!own('harbor') || Math.abs(138 + j * 32 - 309) > 52)
            tree(138 + j * 32, 362 + rand(j) * 13, j);
      if (own('harbor')) hut(309, 369, 'harbor');
      if (own('north')) trail(266, -847, 113, -478);
      if (own('west')) trail(-902, 173, -555, 62);
      if (own('east')) trail(1427, 147, 1052, 80);
      terrain(r, spots, own, season.season);
      sceneryDetails(r, 0, own);
      landscape(
        r,
        home,
        own('house'),
        own('bench'),
        own('cable'),
        shiftOf('carpentry'),
        !yardArt,
      );
      // A volume house is lit by the hour's sun, so it is drawn every frame.
      if (own('house') && !homeKit?.strips) hut(home.x, home.y - 1, 'home');
      // Development only: a projection test plaza below the west stairs,
      // every kind of structure side by side in one camera.
      if (SCENE)
        for (let k = forest.length - 1; k >= 0; k--)
          if (
            forest[k].x > -750 &&
            forest[k].x < -410 &&
            forest[k].y > -335 &&
            forest[k].y < -150
          )
            forest.splice(k, 1);
      // The lighthouse knoll stays open, so the tower stands clear.
      if (own('tower'))
        for (let k = forest.length - 1; k >= 0; k--)
          if (
            Math.hypot(forest[k].x - TOWER.x, (forest[k].y - TOWER.y) * 1.5) <
            76
          )
            forest.splice(k, 1);
      // The farm-ground sample grows lush grass round the trees that stand
      // in it, now that they are planted.
      yardArt?.trees?.(forest, bg, bg.getTransform().e, bg.getTransform().f, r);
      forest.sort((a, b) => a.y - b.y);
      for (const a of forest) crown(a.x, a.y, a.i);
      if (SCENE) {
        const parts = { stairs: true, optic: true, lit: true, wall: false };
        const items: [number, () => void][] = [
          [
            -282,
            () => {
              lighthouseGround(r, -660, -282, 'A', parts);
              lighthouse(r, -660, -282, 'A', parts);
            },
          ],
          [-268, () => cabin(r, -500, -268, 'home')],
          [-236, () => sceneWell(r, -612, -236, true, 0)],
          [-196, () => greenhouseSolid(r, -684, -196, false)],
          [-232, () => cabin(r, -780, -232, 'coop')],
          [-226, () => shippingBin(r, -455, -226)],
          [-214, () => crown(-430, -214, 1)],
          [-300, () => crown(-725, -300, 3)],
          [-186, () => rock(-560, -186, 7)],
          [-206, () => rock(-602, -206, 5)],
        ];
        items.sort((a, b) => a[0] - b[0]);
        for (const [, draw] of items) draw();
      }
      for (const [x, y] of [
        [-78, 185],
        [-212, 183],
        [735, 228],
      ])
        for (let i = 0; i < 14; i++) {
          const u = x + i * 3 - 20,
            v = y - 4 + Math.sin(i * 0.7) * 4;
          r(u, v - 6, 1, 7, 5);
          r(u - 1, v - 9, 3, 4, i % 3 ? 9 : 3);
        }
      // Clip all scenery to the same contour used for collision and picking.
      for (let row = top - 9; row <= bottom + 25; row++) {
        if (row > bottom || row < top - 3) {
          bg.clearRect(-canvas.ox, row, canvas.w, 1);
          continue;
        }
        const [lo, hi] = edges(row);
        bg.clearRect(-canvas.ox, row, canvas.ox + lo - 7, 1);
        bg.clearRect(hi + 7, row, canvas.w - canvas.ox - hi, 1);
        for (const [shore, side] of [
          [lo, 1],
          [hi, -1],
        ]) {
          for (let i = -7; i < 10; i++)
            r(
              shore + i * side,
              row,
              1,
              1,
              i < -4 ? 13 : i < -2 ? 14 : i < 0 ? 15 : i < 4 ? 9 : 10,
            );
        }
      }
      strand(r, bg, bottom, rim);
      // The river runs on across the beach and fans out into the surf.
      for (let y = 240; y < bottom + 16; y++) {
        const x = 36 + Math.sin((y + 259) / 57) * 27,
          line = rim(Math.round(x)) ?? bottom;
        if (y > line + 9) break;
        const fan = Math.max(0, y - line + 24) * 0.42,
          shore = y > line - 20;
        if (y > line) bg.globalAlpha = Math.max(0, 1 - (y - line) / 10);
        for (const [width, n] of [
          [16, shore ? 10 : 5],
          [14, 9],
          [12, 14],
          [10, 13],
          [8, 11],
        ])
          r(x - width - fan, y, (width + fan) * 2, 1, n);
        if (y % 7 === 0) r(x + Math.sin(y) * (8 + fan), y, 5, 1, 14);
        bg.globalAlpha = 1;
      }
    } else if (!cached && map === 1 && roomSet) {
      paintRoom(bg, roomSet, pal[prefs.rug ?? 20] ?? '#b14834');
    } else if (!cached && map === 1) {
      r(44, 26, 462, 253, 1);
      r(48, 30, 454, 64, 2);
      for (let j = 0; j < 22; j++)
        for (let i = 0; i < 11; i++) {
          const x = 49 + i * 42,
            y = 94 + j * 8;
          r(x, y, 41, 7, 3);
          r(x + 1, y, 38, 1, 9);
          r(x + 3, y + 2, 1, 1, 2);
        }
      for (let i = 0; i < 12; i++) r(52 + i * 39, 31, 3, 61, 1);
      r(251, 60, 34, 38, 16);
      r(257, 69, 21, 27, 0);
      if (own('stove')) {
        r(260, 78, 15, 14, 20);
        r(263, 83, 8, 9, 12);
      }
      if (own('bed')) {
        r(125, 93, 54, 46, 1);
        r(128, 96, 48, 38, 15);
        r(128, 107, 48, 24, 11);
        r(128, 107, 48, 4, 14);
      }
      if (own('rug')) {
        r(193, 155, 141, 65, 19);
        r(196, 158, 135, 59, 12);
        r(198, 160, 131, 55, prefs.rug ?? 20);
      }
      if (own('window')) {
        r(132, 42, 43, 35, 14);
        r(152, 42, 3, 35, 1);
        r(132, 58, 43, 3, 1);
      }
      r(363, 112, 54, 28, 1);
      r(364, 112, 52, 19, 3);
      r(368, 115, 21, 12, 15);
      if (own('tank')) {
        r(397, 74, 43, 38, 14);
        r(399, 77, 39, 33, 11);
      }

      for (const x of [61, 325, 446]) {
        r(x, 36, 46, 56, 1);
        for (let j = 0; j < 3; j++) {
          r(x + 2, 39 + j * 17, 42, 14, 2);
          for (let i = 0; i < 7; i++)
            r(
              x + 4 + i * 6,
              41 + j * 17 + rand(i) * 3,
              4,
              10,
              [20, 9, 6, 11, 24][(i + j) % 5],
            );
        }
      }
      if (own('rug'))
        for (let j = 0; j < 15; j++) {
          r(202 + j * 9, 164, 5, 3, 9);
          r(202 + j * 9, 208, 5, 3, 9);
        }
      for (const x of [90, 410]) {
        r(x - 10, 213, 21, 19, 19);
        r(x - 13, 211, 27, 5, 3);
        for (let j = 0; j < 12; j++)
          oval(
            x + rand(j) * 24 - 12,
            211 - rand(j + 2) * 26,
            5,
            7,
            j % 2 ? 6 : 5,
          );
      }
      r(215, 121, 93, 16, 1);
      r(215, 114, 93, 18, 3);
      r(220, 117, 27, 12, 15);
      r(222, 120, 17, 2, 3);
      r(222, 123, 11, 1, 3);
      for (let j = 0; j < 4; j++) {
        oval(275 + j * 6, 122, 5, 4, 20);
        r(275 + j * 6, 117, 2, 3, 6);
      }
      if (own('bed')) {
        r(134, 101, 36, 6, 14);
        for (let j = 0; j < 5; j++) r(132 + j * 9, 114, 4, 4, 14);
      }
      r(254, 250, 40, 22, 9);
    } else if (!cached && map === 2) {
      for (const [x, y] of [
        [231, 302],
        [405, 38],
        [114, 75],
      ]) {
        oval(x, y, 48, 35, 13);
        oval(x, y, 43, 31, 9);
        oval(x, y, 34, 26, 6);
        tree(x, y, 8);
      }
      for (let i = 0; i < 15; i++)
        r(364 + rand(i) * 43, 197 + rand(i + 32) * 31, 5, 8, i % 2 ? 24 : 21);
      boat(427, 77);
    } else if (!cached) {
      cavern(r, bg, oval, rock, rand, own);
    }

    if (!cached && !map && winter) {
      const layer = bg.getImageData(0, 0, base.width, base.height).data;
      const ground = new Set<number>();
      const allowed = new Set(
        [7, 8, 66, 67, 71].map((k) => parseInt(pal[k].slice(1), 16)),
      );
      for (let i = Math.floor(left / 9); i <= right / 9; i++)
        for (let j = Math.floor(top / 9); j <= bottom / 9; j++) {
          const x = i * 9 + 4,
            y = j * 9 + 4,
            at =
              ((Math.round(y - lift(x, y)) + canvas.oy) * base.width +
                x +
                canvas.ox) *
              4;
          const match = (n: number) =>
            allowed.has(layer[n] * 65536 + layer[n + 1] * 256 + layer[n + 2]);
          if (
            match(at) &&
            match(at - 16) &&
            match(at + 16) &&
            match(at - base.width * 12)
          )
            ground.add(i + j * 512);
        }
      snowMask.current = ground;
    }
    if (!cached) terrainCache.current = { key: terrainKey, base, forest };
    if (import.meta.env.DEV)
      (window as unknown as Record<string, unknown>).__isle = {
        p,
        base,
        forest,
        home,
        xf: () => {
          const m = ctx.getTransform();
          return [
            m.a,
            m.b,
            m.c,
            m.d,
            m.e,
            m.f,
            ctx.canvas.width,
            ctx.canvas.height,
          ];
        },
        coop: kitPlace('coop'),
        kit: homeKit && {
          anchors: homeKit.anchors,
          foot: homeKit.foot,
          floors: homeKit.floors,
          ox: homeKit.ox,
          oy: homeKit.oy,
          w: homeKit.img.width,
          h: homeKit.img.height,
        },
        lift,
      }; // DEBUG-ISLE (dev server only; never commit)
    const finds = map || cover ? [] : forageToday(s, season.season);
    const mark = document.createElement('canvas');
    mark.width = 200;
    mark.height = 150;
    const marker = mark.getContext('2d');
    // Per-frame details of a place follow it to its spread-out spot.
    const near = (id: string, draw: () => void) => {
      const [dx, dy] = shiftOf(id);
      ctx.save();
      ctx.translate(dx, dy);
      draw();
      ctx.restore();
    };
    const startAt = performance.now();
    let last = startAt,
      frame = 0,
      cx = 0,
      cy = 0,
      target: Pt = null,
      auto = '',
      locked = false;
    if (journey.current && !busy && !paused && !current && !entering) {
      target = journey.current.target;
      auto = journey.current.auto;
    }
    const bridgeRoute: Pt[] = target ? journey.current.queue : [];
    function route() {
      bridgeRoute.length = 0;
      if (roomSet && target) {
        // Indoors: walk round the furniture to the spot in front of it.
        const W = ROOM_WALK;
        const open = (x: number, y: number) =>
          x >= W.x0 &&
          x <= W.x1 &&
          y >= W.y0 &&
          y <= W.y1 &&
          !inFurniture(x, y);
        // A tap on a piece of furniture means the floor just in front of it.
        if (!open(target.x, target.y)) {
          let best: Pt | null = null;
          for (let rad = 4; rad <= 48 && !best; rad += 4)
            for (let k = 0; k < 16 && !best; k++) {
              const a = (k / 16) * Math.PI * 2 + Math.PI / 2;
              const q = {
                x: target.x + Math.cos(a) * rad,
                y: target.y + Math.sin(a) * rad,
              };
              if (open(q.x, q.y)) best = q;
            }
          if (best) target = { ...target, ...best };
        }
        const path = findPath(
          p,
          target,
          open,
          () => true,
          { x0: W.x0, x1: W.x1, y0: W.y0, y1: W.y1 },
          undefined,
          4,
        );
        if (path?.length) {
          target = path[0];
          bridgeRoute.push(...path.slice(1));
        }
        return;
      }
      if (map || !target) return;
      target.y = clamp(
        target.y,
        west ? top + 26 : startRegion.north,
        bottom - 4,
      );
      if (!auto) target.y = Math.min(target.y, (rim(target.x) ?? bottom) + 2);
      const test = limits(target.y);
      target.x = clamp(target.x, test[0], test[1]);
      target = offFace(target);
      // Find a way round trees, landmarks and cliffs, up stairs and over bridges.
      const floor = west ? top + 26 : startRegion.north;
      const bucket = (x: number, y: number) =>
        Math.floor((x + 2048) / 16) + Math.floor((y + 2048) / 16) * 512;
      const trunks = new Map<number, Pt[]>();
      for (const a of forest) {
        const k = bucket(a.x, a.y);
        trunks.set(k, [...(trunks.get(k) ?? []), a]);
      }
      const open = (x: number, y: number) => {
        if (
          y < floor ||
          y > Math.min(bottom - 4, (rim(x) ?? bottom) + 2) ||
          (west && y < top + northShore(x, left, right) + 26)
        )
          return false;
        const [lo, hi] = limits(y);
        if (x < lo || x > hi || !standable(x, y) || landmarkAt(x, y))
          return false;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++)
            for (const a of trunks.get(bucket(x + i * 16, y + j * 16)) ?? [])
              if (Math.abs(a.x - x) < 8 && Math.abs(a.y - y) < 5) return false;
        return true;
      };
      const wade = (x: number, y: number) =>
        y > -262 &&
        Math.abs(x - riverX(y)) < 18 &&
        Math.abs(y - 123) > 8 &&
        Math.abs(y + 190) > 8
          ? 7
          : 1;
      const path = findPath(
        p,
        target,
        open,
        passable,
        { x0: left, x1: right, y0: top, y1: bottom },
        wade,
      );
      if (path?.length) {
        target = path[0];
        bridgeRoute.push(...path.slice(1));
        return;
      }
      const legs = climb(p, target);
      if (legs.length) {
        bridgeRoute.push(...legs.slice(1), target);
        target = legs[0];
        return;
      }
      const bank = (q: Pt) => q.x - (36 + Math.sin((q.y + 259) / 57) * 27);
      if (
        bank(p) * bank(target) >= 0 ||
        Math.min(Math.abs(bank(p)), Math.abs(bank(target))) < 14
      )
        return;
      const y = (p.y + target.y) / 2 < -36 ? -190 : 123;
      const x = 36 + Math.sin((y + 259) / 57) * 27;
      const side = Math.sign(bank(p));
      bridgeRoute.push({ x: x - side * 26, y }, target);
      target = { x: x + side * 26, y };
    }
    journey.current = null;
    if (walk !== previousWalk.current && goal && !paused) {
      auto = goal;
      target = { x: spots[goal].x - 14, y: spots[goal].y + 1 };
      route();
      previousWalk.current = walk;
    }
    if (!map && !paused && hike !== previousHike.current) {
      previousHike.current = hike;
      auto = '';
      target = { x: sites[3][0], y: sites[3][1] };
      route();
    }
    const keys = keysRef.current;
    if (paused || busy) keys.clear();

    const nearLandmark = () =>
      map || cover || !visit
        ? undefined
        : landmarks
            .filter((l) => Math.hypot(p.x - l.x, p.y - l.y) < l.clear + 14)
            .sort(
              (a, b) =>
                Math.hypot(p.x - a.x, p.y - a.y) -
                Math.hypot(p.x - b.x, p.y - b.y),
            )[0];
    // A bare hand can pick ripe crops and pull withered ones.
    const pickable = (key: string) => {
      const plot = s.farm?.plots[key];
      return !!plot?.crop && (plot.dead || ripe(plot));
    };
    // The field tile the player faces, or the one underfoot.
    const farmTarget = () => {
      if (map || !farmUse) return null;
      const d = heading.current;
      const t =
        tileAt(p.x + d.x * 10, p.y - 2 + d.y * 10) ?? tileAt(p.x, p.y - 2);
      return t ? tileKey(t.c, t.r) : null;
    };
    const farmProp = () => {
      if (map || !farmOpen || !s.farm) return null;
      const bin = binSpot(home, homeKit?.anchors.right);
      if (Math.hypot(p.x - bin.x, p.y - bin.y) < 20) return 'bin' as const;
      if (Math.hypot(p.x - STAND.x, p.y - STAND.y) < 22) return 'shop' as const;
      return null;
    };
    const interact = (id: string) => {
      if (jump.current || locked) return;
      const prop = farmProp();
      if (prop) {
        farmOpen(prop);
        return;
      }
      if (farmUse) {
        const k = farmTarget();
        if (k && (farmTool || pickable(k))) {
          farmUse(k);
          return;
        }
      }
      if (id) {
        locked = true;
        open(id);
        return;
      }
      const l = nearLandmark();
      if (l) {
        locked = true;
        visit(l.id);
      }
    };
    if (useCount.current !== useKey) {
      useCount.current = useKey;
      if (!paused && !busy && !current)
        interact(
          pins
            .filter((id) => dist(p, spots[id]) < 32)
            .sort((a, b) => dist(p, spots[a]) - dist(p, spots[b]))[0],
        );
    }
    function key(e: KeyboardEvent) {
      if (!paused) enableIslandSound();
      if (
        rideState.current ||
        cover ||
        paused ||
        busy ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      const k = e.key.toLowerCase();
      if (
        [
          'shift',
          'w',
          'a',
          's',
          'd',
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
          'e',
        ].includes(k)
      ) {
        e.preventDefault();
        if (k === 'e') {
          if (edit || jump.current) return;
          if (!e.repeat)
            interact(
              pins
                .filter((id) => dist(p, spots[id]) < 29)
                .sort((a, b) => dist(p, spots[a]) - dist(p, spots[b]))[0],
            );
          return;
        }
        keys.add(k);
        if (current) open('');
        target = null;
        auto = '';
      }
    }
    function up(e: KeyboardEvent) {
      keys.delete(e.key.toLowerCase());
    }
    function clear() {
      keys.clear();
    }
    function tap(e: Pt) {
      if (jump.current || rideState.current || paused || cover || busy) return;
      if (current) {
        pending.current = { x: e.x, y: e.y };
        open('');
        return;
      }
      enableIslandSound();
      const box = el.getBoundingClientRect();
      target = {
        x: cx + ((e.x - box.left) * w) / box.width,
        y: cy + ((e.y - box.top) * h) / box.height,
      };
      const screenPoint = { ...target };
      if (!map) target.y = ground(target.x, target.y);
      if (farmUse && !map && !edit) {
        const t = tileAt(target.x, target.y);
        if (t && (farmTool || pickable(tileKey(t.c, t.r)))) {
          const c = tileCentre(t.c, t.r);
          if (Math.hypot(c.x - p.x, c.y - p.y + 2) < 26) {
            const dx = c.x - p.x,
              dy = c.y - p.y + 2;
            heading.current =
              Math.abs(dx) >= Math.abs(dy)
                ? { x: Math.sign(dx), y: 0 }
                : { x: 0, y: Math.sign(dy) };
            if (Math.abs(dx) > 1) face.current = Math.sign(dx);
            target = null;
            auto = '';
            farmUse(tileKey(t.c, t.r));
            return;
          }
        }
      }
      if (edit) {
        const { x, y } = target;
        target = null;
        auto = '';
        bridgeRoute.length = 0;
        const inside =
          map === 1
            ? x > 63 && x < 485 && y > 111 && y < 259
            : x > limits(y)[0] + 14 &&
              x < limits(y)[1] - 14 &&
              y > (west ? top + 43 : -320) &&
              y < bottom - 10 &&
              !(
                Math.abs(x - 36 - 27 * Math.sin((y + 259) / 57)) < 20 &&
                y >= -259 &&
                y <= 259
              ) &&
              Math.hypot((x - 114) / 44, (y - 185) / 25) > 1 &&
              !forest.some(
                (a) => Math.abs(a.x - x) < 23 && y > a.y - 50 && y < a.y + 8,
              );
        edit(
          x,
          y,
          inside &&
            !Object.values(spots).some(
              (a) =>
                (a.map === map || a.map === 4) &&
                Math.hypot(a.x - x, a.y - y) < 17,
            ),
        );
        return;
      }
      const score = (key: string) =>
        Math.min(
          dist(target, spots[key]),
          dist(screenPoint, {
            x: spots[key].x,
            y: spots[key].y - lift(spots[key].x, spots[key].y) - 10,
          }),
          dist(screenPoint, {
            x: spots[key].x,
            y: spots[key].y - lift(spots[key].x, spots[key].y) - 39,
          }),
        );
      auto =
        pins
          .filter((k) => score(k) < 19)
          .sort((a, b) => score(a) - score(b))[0] || '';
      if (!auto && goal) {
        const a = spots[goal];
        if (
          Math.abs(clamp(a.x, cx + 12, cx + w - 13) - target.x) < 20 &&
          Math.abs(
            clamp(a.y - lift(a.x, a.y) - 39, cy + 12, cy + h - 12) -
              screenPoint.y,
          ) < 24
        )
          auto = goal;
      }
      if (auto) target = { x: spots[auto].x - 14, y: spots[auto].y + 1 };
      route();
    }
    let anchoredWidth = 0;
    function draw(now: number) {
      // A frame stamped before the effect started would give a negative step
      // and throw the walker backwards through walls: never step backwards.
      const dt = Math.max(0, Math.min(0.06, (now - last) / 1000)),
        time = reduced ? 0 : now / 1000,
        bob = Math.round(Math.sin(time * 4) * 2);
      last = now;
      const t = Math.max(0, Math.min(1, (now - startAt) / duration(action)));
      if (busy && t >= 1 && !paused) {
        settle?.();
        return;
      }
      const fade = Math.min(1, t * 5, (1 - t) * 5);
      const held = (k: string) => +keys.has(k);
      let dx = held('d') + held('arrowright') - held('a') - held('arrowleft'),
        dy = held('s') + held('arrowdown') - held('w') - held('arrowup');
      if (
        stick &&
        (stick.current.x || stick.current.y) &&
        !current &&
        !paused
      ) {
        dx = stick.current.x;
        dy = stick.current.y;
        target = null;
        auto = '';
        bridgeRoute.length = 0;
      }
      const runningFast =
        held('shift') ||
        (stick && Math.hypot(stick.current.x, stick.current.y) > 0.88);
      if (target) {
        dx = target.x - p.x;
        dy = target.y - p.y;
      }
      const len = Math.hypot(dx, dy);
      const slope = map || !len ? 0 : grade(p.x, p.y, dx, dy);
      const playing =
        !paused && !busy && !document.hidden && !cover && !zoom && !current;
      if (playing) {
        path.time += dt;
        if (winter && !map)
          settleSnow(snow, dt * (sky === 2 ? 1.9 : sky === 1 ? 1.4 : 1));
      }
      // Feet that end up off walkable ground (an old save, a teleport, a
      // change to the terrain) are moved to the nearest walkable point.
      if (
        !map &&
        !busy &&
        !jump.current &&
        !rideState.current &&
        !standable(p.x, p.y)
      ) {
        const q = offFace(p);
        p.x = q.x;
        p.y = q.y;
      }
      let moving = false;
      if (jump.current) {
        const j = jump.current;
        if (!paused && !document.hidden) j.elapsed += dt;
        const step = hopFrame(j);
        p.x = step.x;
        p.y = step.y;
        if (step.t >= 1) {
          jump.current = null;
          landed.current = { ...p, at: path.time };
          footSound(sky ? 'mud' : 'turf', winter, 1);
        }
      } else if (rideState.current && !paused && !map) {
        const { from, to, at } = rideState.current,
          f = Math.min(1, (now - at) / 2100),
          blend = f * f * (3 - 2 * f);
        p.x = from.x + (to.x - from.x) * blend;
        p.y = from.y + (to.y - from.y) * blend + 11 * Math.sin(Math.PI * blend);
        target = null;
        auto = '';
        if (f >= 1) rideState.current = null;
      } else if (!paused && !busy && len) {
        if (Math.abs(dx) > Math.abs(dy) * 0.01) face.current = Math.sign(dx);
        heading.current =
          Math.abs(dx) >= Math.abs(dy)
            ? { x: Math.sign(dx), y: 0 }
            : { x: 0, y: Math.sign(dy) };
        const speed = Math.min(
          target ? len : 100,
          dt *
            [0.85, 1.25, 1.75][runningFast ? 2 : (prefs.speed ?? 1)] *
            (sea ? 114 : 90),
        );
        const nextY = clamp(
          p.y + (dy * speed) / len,
          roomSet
            ? ROOM_WALK.y0
            : map
              ? 83
              : west
                ? top + 26
                : startRegion.north,
          roomSet ? ROOM_WALK.y1 : map ? 260 : bottom - 4,
        );
        const stepX = (dx * speed) / len;
        let { x: nx, y: ny } = roomSet
          ? { x: clamp(p.x + stepX, ROOM_WALK.x0, ROOM_WALK.x1), y: nextY }
          : map
            ? { x: clamp(p.x + stepX, 76, 470), y: nextY }
            : coastalStep(p, stepX, nextY - p.y, limits);
        // Indoors, furniture is solid: slide along it, never through it.
        if (roomSet && inFurniture(nx, ny) && !inFurniture(p.x, p.y)) {
          if (!inFurniture(nx, p.y)) ny = p.y;
          else if (!inFurniture(p.x, ny)) nx = p.x;
          else {
            nx = p.x;
            ny = p.y;
          }
        }
        if (!map && !auto && ny > p.y)
          ny = Math.min(ny, Math.max(p.y, (rim(nx) ?? bottom) + 2));
        // The north shore curves in and out; keep to the land side of it.
        if (!map && west && ny < p.y)
          ny = Math.max(
            ny,
            Math.min(p.y, top + northShore(nx, left, right) + 26),
          );
        if (!map) {
          // Plateaus are walled except at their steps; tree trunks are solid.
          const trunk = (x: number, y: number) =>
            forest.find(
              (a) => Math.abs(a.x - x) < 7 && Math.abs(a.y - y) < 4,
            ) ?? (map ? undefined : landmarkAt(x, y));
          const free = (x: number, y: number) => {
            const t = trunk(x, y);
            return passable(p, { x, y }) && (!t || t === trunk(p.x, p.y));
          };
          if (!free(nx, ny)) {
            const step = Math.hypot(nx - p.x, ny - p.y),
              hit = trunk(nx, ny),
              // Feet slip round a trunk or a post; a wall (a landmark wider
              // than a body) stops them, or they would ride along its edge.
              t =
                hit && 'solid' in hit && hit.solid.some((b) => b[2] > 12)
                  ? undefined
                  : hit,
              side = t ? (p.x >= t.x ? 1 : -1) : Math.sign(stepX) || 1;
            const options = [
              [nx, p.y],
              [p.x, ny],
              // Slip around a trunk, as feet do, instead of stopping dead.
              ...(target || t ? [[p.x + side * step, p.y]] : []),
              ...(target
                ? [
                    [p.x, p.y + step],
                    [p.x - side * step, p.y],
                    [p.x, p.y - step],
                  ]
                : []),
            ].filter(
              ([x, y]) => Math.hypot(x - p.x, y - p.y) > 0.01 && free(x, y),
            );
            [nx, ny] = options[0] ?? [p.x, p.y];
          }
        }
        if (dt > 0 && target && p.x === nx && p.y === ny) {
          target = null;
          auto = '';
        }
        moving = Math.hypot(nx - p.x, ny - p.y) > 0.001;
        if (moving) {
          const prevStep = Math.floor(path.distance / strideLength),
            lastSide = path.side;
          pose.face = orientation(nx - p.x, ny - p.y, pose.face);
          if (!map)
            path.update(
              p.x,
              p.y,
              nx - p.x,
              ny - p.y,
              season.season,
              own('pier'),
              !winter && sky !== 0,
              strideLength,
              snow,
            );
          else path.distance += Math.hypot(nx - p.x, ny - p.y);
          if (playing && !sea) {
            if (!map && lastSide !== path.side)
              footSound(path.prints.at(-1).surface, winter, path.side);
            if (map && Math.floor(path.distance / strideLength) !== prevStep)
              footSound(
                map === 1 ? 'room' : 'mine',
                false,
                prevStep % 2 ? 1 : -1,
              );
          }
        }
        p.x = nx;
        p.y = ny;
      }
      const minutes = live?.current.minutes ?? 360;
      pose.seconds = path.time;
      pose.airborne = !!jump.current;
      const impact = path.time - landed.current.at;
      pose.landing = impact < 0.13 && !reduced && !map;
      pose.speed = runningFast ? 2 : (prefs.speed ?? 1);
      pose.idle =
        moving || busy || jump.current || rideState.current
          ? 0
          : pose.idle + (playing ? dt : 0);
      pose.step = moving
        ? Math.floor((path.distance / strideLength) * 4) % 8
        : -1;
      pose.wind = map ? 0 : sky;
      pose.hot = season.season === 1 && !sky && minutes > 660 && minutes < 960;
      pose.night = minutes >= daylight(minutes, season.season).dusk;
      pose.wet = !!sky && !winter;
      pose.cold = winter;
      pose.riding = !!rideState.current;
      pose.reduced = reduced || prefs.idle === false;
      pose.sheltered = !!map || (own('fire') && dist(p, spots.camp) < 28);
      if (live) live.current.pos = { ...p };
      if (!jump.current && target && dist(p, target) < 4) {
        target = bridgeRoute.shift() || null;
        if (!target) interact(auto);
      }
      // Indoors in the new room the camera keeps to the room: it shows the
      // whole of it where it fits and follows the player where it does not.
      const roomCam = (v: number, lo: number, hi: number, span: number) =>
        hi - lo <= span
          ? Math.round((lo + hi) / 2 - span / 2)
          : Math.round(clamp(v - span / 2, lo, hi - span));
      cx =
        roomSet && !(zoom && !cover) && !cover
          ? roomCam(p.x, ROOM.x0 - 10, ROOM.x1 + 10, w)
          : zoom && !cover
            ? map
              ? -237
              : Math.round((left + right) / 2 - w / 2)
            : cover
              ? 43
              : Math.round(
                  clamp(
                    p.x,
                    map
                      ? Math.min(240, w * 0.44)
                      : left + Math.min(203, w * 0.35),
                    map
                      ? Math.max(310, 536 - w * 0.44)
                      : right - Math.min(203, w * 0.35),
                  ) -
                    w / 2,
                );
      cy =
        roomSet && !(zoom && !cover) && !cover
          ? roomCam(p.y, ROOM.y0 - 10, ROOM.y1 + 14, h)
          : zoom && !cover
            ? map
              ? -132
              : Math.round((top + bottom) / 2 - h / 2)
            : cover
              ? 24
              : Math.round(
                  clamp(
                    p.y,
                    map
                      ? Math.min(142, h * 0.42)
                      : top + Math.min(107, h * 0.34),
                    map
                      ? Math.max(191, 340 - h * 0.42)
                      : bottom - Math.min(43, h * 0.17),
                  ) -
                    h * 0.51,
                );
      const altitude = rideState.current
        ? 0
        : jump.current && !reduced
          ? hopFrame(jump.current).altitude
          : lift(p.x, p.y);
      if (!map && !cover && !zoom) cy -= Math.round(lift(p.x, p.y) * 0.24);
      if (!zoom && !cover && !reduced && !busy && prefs.smooth !== false) {
        const cam = camera.current;
        if (cam && Math.hypot(cam.x - cx, cam.y - cy) < 100) {
          const f = 1 - Math.exp(-dt * 13);
          cam.x += (cx - cam.x) * f;
          cam.y += (cy - cam.y) * f;
          cx = Math.round(cam.x);
          cy = Math.round(cam.y);
        } else camera.current = { x: cx, y: cy };
      } else camera.current = null;
      if (meter.current) {
        const state =
          altitude > 1
            ? (slope > 0.06
                ? translate('Climbing', '上坡')
                : slope < -0.06
                  ? translate('Descending', '下坡')
                  : translate('Height', '高度')) +
              ' ' +
              Math.round(altitude) +
              ' m'
            : '';
        if (meter.current.textContent !== state)
          meter.current.textContent = state;
      }
      if (current && anchor.current && anchoredWidth !== el.clientWidth) {
        const marker = spots[current];
        const rx = clamp((marker.x - cx) / w, 0, 1),
          ry = clamp((marker.y - lift(marker.x, marker.y) - cy - 12) / h, 0, 1);
        const node = anchor.current;
        node.style.setProperty('--spot-x', rx * 100 + '%');
        const top = clamp(
          ry * el.clientHeight - node.offsetHeight / 2,
          5,
          el.clientHeight - node.offsetHeight - 5,
        );
        node.style.top = top + 'px';
        node.style.setProperty(
          '--pin',
          clamp(ry * el.clientHeight - top, 12, node.offsetHeight - 12) + 'px',
        );
        anchoredWidth = el.clientWidth;
        node.dataset.align = rx > 0.5 ? 'left' : 'right';
      }
      const air: Air = {
        minute: minutes,
        weather: sky,
        season: season.season,
        t: reduced ? 0 : path.time,
        animals: prefs.wildlife !== false,
        motion: fxOn,
      };
      const area = { x: cx, y: cy, w, h };
      const dusk = daylight(minutes, season.season).dusk;
      c = ctx;
      const ease = fade * fade * (3 - 2 * fade);
      const scale =
        action && !reduced && prefs.zoomFx !== false
          ? 1 + ease * (zoom ? 2.8 : 1.35)
          : 1;
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(
        scale,
        0,
        0,
        scale,
        Math.round(
          -cx + -p.x * (scale - 1) + ease * (cx + w / 2 - p.x) * +!!action,
        ),
        Math.round(
          -cy + -p.y * (scale - 1) + ease * (cy + h / 2 - p.y) * +!!action,
        ),
      );
      r(cx, cy, w, h, map === 1 || map === 3 ? 0 : sky === 2 ? 16 : 11);
      if ((map === 0 || sea) && prefs.waves !== false)
        for (let i = 0; i < 440; i++) {
          const x =
              cx + ((rand(i) * w - (cx % w) + w) % w) + Math.sin(i + time) * 4,
            y = cy + ((rand(i + 78) * h - (cy % h) + h) % h);
          r(x, y, 3 + (i % 10), 1, i % 3 ? 13 : 14);
          if (i % 5 === 0) r(x + 2, y - 1, 3, 1, 14);
        }
      ctx.drawImage(base, map ? -512 : -canvas.ox, map ? -540 : -canvas.oy);
      setKitSun(sunStep(daylight(air.minute, air.season).shadow));
      if (!map && own('house') && homeKit?.strips)
        hut(home.x, home.y - 1, 'home');
      if (!map) {
        if (!zoom) {
          if (prefs.shadows !== false) {
            // Buildings throw their shadow with the same sun as the trees.
            const { shadow: lean, dark } = daylight(air.minute, air.season);
            if (kitOn && dark < 1) {
              // Drawn on a layer of its own, then the buildings are cut
              // out of it: the shadow lies on the ground, not their walls.
              const sh = shadeRef.current ?? document.createElement('canvas');
              shadeRef.current = sh;
              if (
                sh.width !== ctx.canvas.width ||
                sh.height !== ctx.canvas.height
              ) {
                sh.width = ctx.canvas.width;
                sh.height = ctx.canvas.height;
              }
              const sc = sh.getContext('2d')!;
              sc.setTransform(1, 0, 0, 1, 0, 0);
              sc.clearRect(0, 0, sh.width, sh.height);
              sc.setTransform(ctx.getTransform());
              sc.imageSmoothingEnabled = false;
              sc.fillStyle =
                scheme?.shadow.multiply ?? scheme?.shadow.cast ?? pal[38];
              const kits: [KitSprite, number, number][] = [];
              if (homeKit) kits.push([homeKit, home.x, home.y - 1]);
              const glass = landmarks.find((l) => l.id === 'greenhouse');
              if (glass) kits.push([greenhouseSprite(), glass.x, glass.y]);
              for (const k of ['coop', 'lookout', 'harbor'] as const)
                if (own(k)) {
                  const at = kitPlace(k);
                  kits.push([kitArt(k), at.x, at.y]);
                }
              for (const [sp, x, y] of kits)
                if (
                  x > area.x - 260 &&
                  x < area.x + area.w + 260 &&
                  y > area.y - 60 &&
                  y < area.y + area.h + 220
                )
                  castShadow(sc, sp, x, y, -lean, SHADOW_BACK);
              sc.globalCompositeOperation = 'destination-out';
              for (const [sp, x, y] of kits) drawKit(sc, sp, x, y);
              sc.globalCompositeOperation = 'source-over';
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              // Volume shadows are 0.7 in their body, 1 at the walls' foot.
              ctx.globalAlpha =
                (1 - dark) *
                (air.weather ? 0.15 : 0.3) *
                (scheme?.shadow.castAlpha ?? 1);
              if (scheme?.shadow.multiply)
                ctx.globalCompositeOperation = 'multiply';
              ctx.drawImage(sh, 0, 0);
              ctx.restore();
            }
            // Trees throw the shape of their own crown, slanted by the
            // same sun as the buildings (no flat oval under them).
            shadows(r, ctx, p, area, forest, air, (t, lean, alpha) => {
              const key = `${treeKind(t.i)}|${t.i % 6}|${season.season}|${scheme ? prefs.colorScheme : ''}`;
              let cv = crownShade.current.get(key);
              if (!cv) {
                const src = treeSprite(
                  treeKind(t.i),
                  t.i,
                  season.season,
                  0,
                  true,
                );
                cv = document.createElement('canvas');
                cv.width = src.width;
                cv.height = src.height;
                const g = cv.getContext('2d')!;
                g.drawImage(src, 0, 0);
                g.globalCompositeOperation = 'source-in';
                g.fillStyle = winter
                  ? pal[38]
                  : (scheme?.shadow.multiply ??
                    scheme?.shadow.tree ??
                    '#163a14');
                g.fillRect(0, 0, cv.width, cv.height);
                crownShade.current.set(key, cv);
              }
              const was = ctx.globalAlpha;
              ctx.save();
              ctx.globalAlpha = scheme?.shadow.multiply
                ? Math.min(1, alpha * 1.6)
                : alpha;
              if (scheme?.shadow.multiply)
                ctx.globalCompositeOperation = 'multiply';
              ctx.transform(
                1,
                0,
                lean,
                -SHADOW_BACK,
                Math.round(t.x),
                Math.round(t.y),
              );
              ctx.drawImage(cv, -TREE_BOX.x, -TREE_BOX.y);
              ctx.restore();
              ctx.globalAlpha = was;
            });
          }
          if (fxOn && prefs.shadows !== false) {
            ctx.globalAlpha = sky === 2 ? 0.11 : 0.045;
            for (let n = 0; n < 4; n++) {
              const u =
                cx + ((time * 5 + n * 217 - (cx % 860) + 860) % 860) - 110;
              const v = cy + ((n * 187 - (cy % 570) + 570) % 570) - 64;
              for (let j = 0; j < 4; j++)
                oval(
                  u + 24 * j,
                  v + Math.sin(j * 5) * 9,
                  25 + 6 * j,
                  14 + j * 3,
                  0,
                );
            }
            ctx.globalAlpha = 1;
          }
          shore(r, ctx, area, bottom, edges, air, prefs.waves !== false);
          breakers(
            r,
            ctx,
            area,
            bottom,
            edges,
            prefs.waves === false ? 0 : air.t,
            sky === 2,
            air.animals,
            rim,
          );
          pond(r, ctx, p, air);
        }
        if (winter && !zoom)
          powder(r, { x: cx, y: cy, w, h }, snow, snowMask.current, fxOn);
        drawGround(r, s, season.season, action, t);
        if (!zoom && fxOn) weatherMotion(r, s, season.season, time, sky);
        if (prefs.tracks !== false && !zoom)
          trailArt(r, ctx, path, season.season, snow, fxOn);
      }
      if (map === 1 && !roomSet) sceneryDetails(r, 1, own);
      const decor = (s.designs || []).filter((d) => d.map === map);
      for (const d of decor)
        if (d.y <= p.y) stamp(r, d.id, d.x, d.y - lift(d.x, d.y), 2);
      const plots = !map && s.farm ? Object.entries(s.farm.plots) : [];
      // Soil, then crops behind the player; the rest go on after the actors.
      const fieldPass = (front: boolean) => {
        for (const [key, plot] of plots) {
          const [u, v] = key.split(',').map(Number);
          const x0 = FIELD.x + u * FIELD.tile,
            y0 = FIELD.y + v * FIELD.tile,
            foot = y0 + FIELD.tile;
          if (
            x0 < cx - 30 ||
            x0 > cx + w + 30 ||
            y0 < cy - 30 ||
            y0 > cy + h + 40
          )
            continue;
          const seed = u * 7 + v * 13;
          if (!front && !plot.scarecrow) {
            const tilled = (a: number, b: number) => {
              const q = s.farm?.plots[a + ',' + b];
              return !!q && !q.scarecrow;
            };
            soil(r, x0, y0, FIELD.tile, plot.water === s.day, plot.fert, seed, {
              n: !tilled(u, v - 1),
              s: !tilled(u, v + 1),
              e: !tilled(u + 1, v),
              w: !tilled(u - 1, v),
            });
          }
          if (foot - 4 > p.y !== front) continue;
          const mid = x0 + FIELD.tile / 2;
          if (plot.scarecrow) scarecrow(r, mid, foot - 2, time);
          else if (plot.crop) plant(r, mid, foot - 2, plot, seed, time);
        }
      };
      fieldPass(false);
      let crop = '';
      if (!map && s.farm) {
        const bin = binSpot(home, homeKit?.anchors.right);
        shippingBin(r, bin.x, bin.y, Math.hypot(p.x - bin.x, p.y - bin.y) < 20);
        seedStand(r, STAND.x, STAND.y);
        const prop = !busy && !cover && !zoom ? farmProp() : null;
        if (prop && tip.current) {
          const at = prop === 'bin' ? bin : STAND;
          crop =
            prop === 'bin'
              ? translate('Shipping bin', '出货箱')
              : translate('Seed stand', '种子摊');
          tip.current.style.left =
            (clamp(at.x - cx, w * 0.12, w * 0.88) / w) * 100 + '%';
          tip.current.style.top =
            (clamp(at.y - cy - 52, 5, h - 28) / h) * 100 + '%';
        }
      }
      if (!map && farmUse && !busy && !cover && !zoom) {
        const key = farmTarget();
        if (key && (farmTool || s.farm?.plots[key]?.crop)) {
          const [u, v] = key.split(',').map(Number);
          const x0 = FIELD.x + u * FIELD.tile,
            y0 = FIELD.y + v * FIELD.tile;
          const tone = Math.sin(time * 6) > 0 ? 15 : 12;
          r(x0, y0, FIELD.tile, 1, tone);
          r(x0, y0 + FIELD.tile - 1, FIELD.tile, 1, tone);
          r(x0, y0, 1, FIELD.tile, tone);
          r(x0 + FIELD.tile - 1, y0, 1, FIELD.tile, tone);
          const plot = s.farm?.plots[key];
          const k = plot?.crop ? cropOf(plot.crop) : undefined;
          if (k && plot) {
            const name = translate(k.name[0], k.name[1]);
            crop = plot.dead
              ? translate(name + ': withered', name + '：枯萎了')
              : ripe(plot)
                ? translate(name + ': ready', name + '：可以收获')
                : translate(
                    name + ': ' + daysLeft(plot) + ' days',
                    name + '：' + daysLeft(plot) + '天',
                  );
            if (tip.current) {
              tip.current.style.left =
                (clamp(x0 + 6 - cx, w * 0.12, w * 0.88) / w) * 100 + '%';
              tip.current.style.top =
                (clamp(y0 - cy - 26, 5, h - 28) / h) * 100 + '%';
            }
          }
        }
      }
      if (tip.current && tip.current.textContent !== crop)
        tip.current.textContent = crop;
      if (!map) {
        falls(r, time, own('study1'));
        for (let j = 0; j < 10; j++) {
          const u = 546 + Math.sin(time + j * 7) * 21,
            v = 248 + Math.cos(j * 6.7) * 6;
          r(u, v, 2, 2, 25);
          r(u + 1, v + Math.sin(time * 5 + j), 2, 1, 24);
        }
        for (let i = 0; i < 10; i++) {
          const y = -254 + ((i * 53 + time * 27) % 500);
          r(33 + Math.sin((y + 259) / 57) * 27, y, 5, 1, 340);
        }

        if (!winter && air.animals)
          for (let j = 0; j < 4; j++) {
            const x = 540 + Math.sin(0.5 * time + j * 23) * 41,
              y = -158 + Math.cos(time + j) * 17;
            r(x, y, 2, 4, 0);
            r(x - 2, y + bob, 3, 2, 25);
            r(x + 2, y + bob, 3, 2, 12);
          }
        for (let i = 0; i < 18; i++)
          r(
            268 + Math.sin(((minutes - 360) * Math.PI) / 720) * i,
            -206 - Math.cos(((minutes - 360) * Math.PI) / 720) * i,
            3,
            2,
            16,
          );
        r(730, -126, 2, 44, 1);
        for (let i = 0; i < 14; i++)
          r(
            732 + i,
            -126 + Math.sin(i * 0.4 + time * 5) * 2,
            1,
            10 - i * 0.5,
            20,
          );
        for (let i = 0; i < 14; i++) {
          const u =
            left +
            100 +
            rand(i + 616) * (right - left - 200) +
            Math.sin(time * 0.5 + i) * 3;
          const v = bottom + 11 + rand(i + 921) * 16 + Math.sin(i + time) * 2;
          r(u, v, 7, 1, 13);
          r(u + 2, v - 1, 3, 1, 14);
        }
        if (own('path') || own('house'))
          for (let j = 0; j < 4; j++) {
            const u = 242 + 41 * (j % 2),
              v = 129 + Math.floor(j / 2) * 34;
            r(u - 1, v - 12, 3, 13, 1);
            r(u - 3, v - 14, 7, 7, 2);
            r(u - 2, v - 13, 5, 4, minutes > dusk - 25 ? 12 : 9);
            r(u - 4, v - 15, 9, 2, 1);
            if (minutes > dusk - 25) {
              ctx.globalAlpha = 0.18;
              oval(u, v - 10, 10 + bob, 10 + bob, 12);
              ctx.globalAlpha = 1;
            }
          }
        if (own('dogFeed') && !action) {
          for (let i = 0; i < 3; i++) r(188 + i * 2, 191, 2, 1, 9);
        }
      }
      if (
        !map &&
        minutes > dusk - 25 &&
        own('house') &&
        prefs.lightCycle !== false
      ) {
        const glow = ctx.createRadialGradient(
          home.x,
          home.y,
          2,
          home.x,
          home.y,
          56,
        );
        glow.addColorStop(0, pal[12]);
        glow.addColorStop(1, pal[12] + '00');
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = glow;
        ctx.fillRect(home.x - 56, home.y - 56, 112, 112);
        ctx.globalAlpha = 1;
      }
      if (map === 3 && action?.spot === 'music')
        for (let j = 0; j < 4; j++) {
          const x = p.x + 8 + j * 7,
            y = p.y - ((t * 38 + j * 9) % 38);
          oval(x, y, 2, 1, 14);
          r(x + 1, y - 6, 1, 6, 15);
          r(x + 1, y - 6, 3, 2, 15);
        }
      if (!map) {
        for (const [j, k] of [
          'glade',
          'falls',
          'ruins',
          'cliffs',
          'mill',
          'delta',
          'cove',
        ].entries()) {
          const a = spots[k];
          if (own('study' + j)) {
            oval(a.x, a.y - 28, 4, 4, 12);
            oval(a.x, a.y - 29, 2, 2, 15);
            for (let k = 0; k < 5; k++) {
              const angle = k * 1.256 + time * 0.65;
              r(
                a.x + Math.cos(angle) * 12,
                a.y - 28 + Math.sin(angle) * 11,
                2,
                2,
                47,
              );
            }
            ctx.globalAlpha = 0.24;
            oval(a.x, a.y - 28, 9 + bob, 9 + bob, 12);
            ctx.globalAlpha = 1;
          }
        }
        if (own('house')) houseOrnaments();
        ornaments(
          r,
          season.holiday,
          219 + shiftOf('camp')[0],
          172 + shiftOf('camp')[1],
          time,
        );
      } else if (map === 1)
        ornaments(
          r,
          season.holiday,
          roomSet ? ROOM_HOLIDAY.x : 338,
          roomSet ? ROOM_HOLIDAY.y : 118,
          time,
        );
      for (const k of stations) {
        if (
          outposts.includes(k) ||
          k.startsWith('field') ||
          reef.some((q) => q.id === k) ||
          caches.some((q) => q.key === k)
        )
          continue;
        const a = spots[k];
        if (
          a.map === map &&
          ![
            'glade',
            'falls',
            'ruins',
            'cliffs',
            'mill',
            'delta',
            'cove',
          ].includes(k)
        )
          scenery(r, own, k, a.x, a.y, time, dist(p, a) < 29);
      }
      if (!map) {
        const night = minutes >= daylight(minutes, season.season).dusk - 25;
        for (const l of landmarks)
          if (Math.abs(l.x - p.x) < 460 && Math.abs(l.y - p.y) < 340)
            landmark(r, l, time, season.season, night);
        for (const f of finds) {
          if (picked.current.has(s.day * 100 + f.i)) continue;
          const y = f.shore ? (rim(f.x) ?? bottom) - 14 : f.y;
          if (Math.abs(f.x - p.x) > 460 || Math.abs(y - p.y) > 340) continue;
          const hover = Math.round(Math.sin(time * 2.4 + f.i) * 1.5);
          ctx.globalAlpha = 0.3;
          oval(f.x, y + 2, 5, 1, 0);
          ctx.globalAlpha = 1;
          ctx.save();
          ctx.translate(f.x, y - 5 + hover);
          ctx.scale(0.6, 0.6);
          item(r, f.item, 0, 0);
          ctx.restore();
          if (Math.floor(time * 1.5 + f.i) % 3 === 0)
            r(f.x + 4, y - 11 + hover, 1, 1, 15);
          if (forage && !busy && Math.hypot(p.x - f.x, p.y - y) < 11) {
            picked.current.add(s.day * 100 + f.i);
            forage(f.i);
          }
        }
        if (discover && !busy)
          for (const l of landmarks)
            if (
              !found.current.has(l.id) &&
              !s.found?.includes(l.id) &&
              Math.hypot(p.x - l.x, p.y - l.y) < l.clear + 6
            ) {
              found.current.add(l.id);
              discover(l.id);
            }
        // A speech bubble over a landmark you can use from here.
        {
          const l = nearLandmark();
          if (l && !busy && !pins.some((id) => dist(p, spots[id]) < 32)) {
            const bx = l.x,
              by = l.y - l.tall - 12 + Math.round(Math.sin(time * 3));
            r(bx - 9, by - 6, 19, 11, 1);
            r(bx - 8, by - 5, 17, 9, 15);
            r(bx - 2, by + 4, 5, 2, 1);
            r(bx - 1, by + 4, 3, 1, 15);
            for (let k = -1; k <= 1; k++) r(bx + k * 5 - 1, by - 1, 2, 2, 1);
          }
        }
      }
      if (!map) {
        const chop = action?.id === 'chop';
        {
          const a = spots[['grove', 'timber1', 'timber2'][(s.timber ?? 0) % 3]];
          ctx.save();
          ctx.translate(a.x, a.y);
          if (chop) {
            const fall = Math.max(0, (t - 0.59) / 0.41);
            ctx.rotate(fall * fall * 1.5 + Math.sin(t * 79) * 0.04);
            ctx.globalAlpha = 1 - fall ** 4;
          }
          tree(0, 0, 20);
          ctx.restore();
        }
        if (!action && own('bottle') && remaining(s, 'branch'))
          near('grove', () => item(r, 'stick', 106, 136));
        if (!action && own('bottle') && remaining(s, 'shell'))
          item(r, 'shell', 209, 267);
        if (own('bottle') && !cover && !zoom)
          for (const [i, q] of reef.entries()) {
            if (i && !own(reef[i - 1].id)) continue;
            const { x, id } = q,
              y = q.y - lift(x, q.y),
              done = own(id),
              b = Math.round(Math.sin(time * 3));
            if (i === 0) {
              oval(x, y, 11, 3, 9);
              oval(x, y, 8, 2, 14);
              if (!done) {
                r(x - 5, y - 4, 10, 4, 19);
                r(x - 4, y - 6, 8, 4, 20);
                r(x - 1, y - 7, 4, 2, 9);
                for (const d of [-1, 1]) {
                  r(x + d * 6, y - 6 + b, 3, 3, 21);
                  r(x + d * 2, y - 6, 1, 2, 1);
                }
              }
            } else if (i === 1) {
              rock(x, y, 9);
              if (!done)
                for (let k = 0; k < 12; k++)
                  for (let j = 0; j < 3; j++) {
                    r(x - 7 + k, y - 8 + j * 3 + (k % 3), 1, 1, 9);
                    r(x - 7 + k, y - 6 + j * 3 - (k % 3), 1, 1, 10);
                  }
            } else if (i === 2 || i === 3) {
              r(x - 1, y - 24, 3, 24, 1);
              r(x - 1, y - 24, 1, 23, 3);
              if (i === 2) {
                r(x - 7, y - 21, 16, 2, 2);
                if (done)
                  for (let k = 0; k < 3; k++) {
                    r(x - 5 + k * 6, y - 19, 1, 6 + k * 2, 9);
                    r(
                      x - 6 + k * 6 + b,
                      y - 13 + k * 2,
                      3,
                      4,
                      k === 1 ? 12 : 15,
                    );
                  }
              } else if (done)
                for (let k = 0; k < 15; k++)
                  r(
                    x + 1 + k,
                    y - 24 + Math.sin(time * 4 - k / 3) + k * 0.27,
                    1,
                    9 - k * 0.52,
                    k < 3 ? 12 : 20,
                  );
            } else {
              oval(x, y, 12, 3, 27);
              oval(x, y - 1, 11, 3, 9);
              for (let k = 0; k < 3; k++) {
                const a = x - 7 + k * 6;
                r(a, y - 4, 4, 4, 47);
                if (done) {
                  const v = y + 6 + ((k * 8 + time * 4) % 23);
                  r(a - 1, v, 6, 4, 4);
                  r(a, v - 1, 4, 4, 6);
                  r(a + 1, v + 4, 2, 2, 5);
                  r(a - 2, v + b, 1, 3, 5);
                  r(a + 5, v - b, 1, 3, 5);
                }
              }
            }
            if (!done && fxOn) {
              r(x + 7, y - 14 + b, 1, 5, 12);
              r(x + 5, y - 12 + b, 5, 1, 15);
            }
          }
        if (own('wreath')) wreath();
        // Moored boats follow the shoreline when the south shore is reclaimed.
        if (own('promise')) boat(330, bottom + 3 + bob);
        if (own('north')) {
          ctx.save();
          ctx.translate(266, -847);
          if (action?.id === 'cedar')
            ctx.rotate(Math.max(0, (t - 0.59) / 0.41) ** 2 * 1.5);
          tree(0, 0, 8);
          ctx.restore();
        }
        if (action?.id === 'releaseBird') {
          const x = p.x + 15 + 65 * t,
            y = p.y - 16 - 55 * t;
          r(x, y, 7, 4, 0);
          for (let i = 0; i < 7; i++)
            r(x + i, y - i * Math.sin(t * 40), 2, 2, 15);
        }
      }
      if (map === 1 && !roomSet) {
        if (own('curtain'))
          for (const i of [212, 290])
            for (let j = 0; j < 5; j++)
              r(i + 3 * j, 47, 3, 31 + bob, j % 2 ? 22 : 24);
        if (own('quilt'))
          for (let j = 0; j < 18; j++)
            r(
              133 + (j % 6) * 6,
              111 + Math.floor(j / 6) * 6,
              6,
              6,
              j % 2 ? 23 : 25,
            );
        if (own('cushion')) oval(149, 103, 13, 4, 25);
      }
      if (!map) {
        if (!zoom) {
          understory(r, ctx, area, p, air, forest, moving);
          if (action?.id !== 'hunt')
            fauna(
              r,
              ctx,
              p,
              air,
              wildlife.current,
              area,
              own('hunt'),
              passable,
            );
        }
        if (!cover)
          for (const cache of caches) {
            if (!own(cache.requires) || zoom) continue;
            const { x, y, key } = cache,
              opened = own(key);
            const h = y - lift(x, y);
            oval(x, h, 10, 2, 4);
            r(x - 8, h - 10, 16, 10, 0);
            r(x - 7, h - 8, 14, 7, 2);
            r(x - 6, h - 9, 12, 2, 12);
            r(x - 6, h - 7, 2, 6, 12);
            r(x + 4, h - 7, 2, 6, 12);
            r(x - 8, h - 6, 16, 2, opened ? 0 : 12);
            r(x - 1, h - 6, 2, 3, opened ? 2 : 47);
            if (opened) {
              r(x - 7, h - 13, 14, 5, 0);
              r(x - 6, h - 12, 12, 3, 2);
            } else if (dist(p, cache) < 75) {
              r(x + 4, h - 15 + bob, 1, 5, 47);
              r(x + 2, h - 13 + bob, 5, 1, 47);
            }
          }
        if (own('boat')) boat(397, bottom - 6 + bob);

        if (action?.id === 'hunt')
          near('wild', () => rabbit(160 + Math.sin(time) * 11, 145, time));
        if (!own('bottle') && !action) {
          const drift = 266 + (fxOn ? bob : 0);
          ctx.save();
          ctx.translate(210, drift);
          ctx.globalAlpha = 0.2;
          oval(0, 0, 12 + bob, 10 + bob, 12);
          ctx.globalAlpha = 0.45;
          oval(0, 0, 8, 9, 47);
          ctx.globalAlpha = 1;
          ctx.scale(1.32, 1.32);
          item(r, 'bottle', 0, 0);
          ctx.restore();
          for (let i = 0; i < 6; i++) {
            const age = (i / 6 + (fxOn ? time * 0.55 : 0)) % 1,
              x = 210 + Math.sin(i * 7 + age) * 11;
            ctx.globalAlpha = 1 - age;
            r(x, drift + 3 - age * 17, 2, 2, i % 2 ? 47 : 12);
          }
          ctx.globalAlpha = 1;
        }
        if (own('bell')) {
          r(393, 222, 3, 25, 1);
          r(383, 222, 13, 2, 1);
          r(383, 225, 7, 7, 12);
        }
        if (own('rescue') && prefs.follow === false) {
          ctx.save();
          const circuit = ((minutes - 360) * Math.PI) / 260;
          ctx.translate(
            Math.round(25 * Math.sin(circuit)),
            Math.round(7 * Math.cos(circuit) + bob * 0.4),
          );
          oval(356, 235, 5, 3, 5);
          r(353, 224, 7, 11, 19);
          r(353, 218, 7, 7, 10);
          r(352, 216, 9, 3, 0);
          r(354, 220, 1, 2, 1);
          r(358, 220, 1, 2, 1);
          ctx.restore();
        }
        if (own('bloom'))
          near('farm', () => {
            for (let i = 0; i < 15; i++)
              r(
                420 + rand(i) * 35,
                172 + rand(i + 4) * 14,
                4,
                4,
                i % 2 ? 25 : 12,
              );
          });
        if (own('pump')) {
          r(141, 195, 5, 15, 16);
          r(137, 193, 15, 4, 17);
          r(138, 197, 2, 8 + bob, 14);
        }
        if (own('roof')) {
          // A tin gutter along the eave and a downpipe at the corner.
          const eave = home.y - 1 + FARM.eave + 3;
          r(home.x - FARM.half, eave, FARM.half * 2 - 4, 2, 16);
          r(home.x - FARM.half, eave, FARM.half * 2 - 4, 1, 18);
          r(home.x + FARM.half - 6, eave + 1, 2, home.y - eave - 6, 16);
          r(home.x + FARM.half - 6, eave + 1, 1, home.y - eave - 6, 17);
          r(home.x + FARM.half - 8, home.y - 6, 5, 2, 16);
        }
        if (own('trap')) {
          r(340, 254, 10, 8, 2);
          for (let i = 0; i < 4; i++) r(341 + i * 2, 254, 1, 8, 9);
        }
        if (own('mast') && !own('boat')) r(390, 228, 2, 27, 2);
        if (own('hull') && !own('boat')) r(384, 253, 21, 6, 2);

        if (air.animals)
          rabbit(275 + Math.sin(time * 0.72) * 14, 244, time * 0.72);
        if (own('hen'))
          near('farm', () => {
            for (let i = 0; i < 3; i++) {
              const x = 421 + i * 11 + Math.sin(time * 0.8 + i) * 8;
              oval(x, 216 + bob, 4, 4, 15);
              r(x + 2, 210 + bob, 4, 5, 15);
              r(x + 2, 209 + bob, 4, 2, 20);
              r(x + 6, 212 + bob, 2, 2, 12);
            }
          });
        near('camp', () => camp(r, 240, 170, time));
        {
          const a = spots.post;
          noticeBoard(r, a.x + 26, a.y - 6);
        }
        if (own('fire'))
          near('camp', () => {
            lantern(ctx, pal, 240, 170, 23 + Math.sin(air.t * 4) * 2, 0.38);
            firelight(r, ctx, air);
          });
        if (own('house')) yard(r, ctx, home, air, snow.age, dist(p, home) < 24);
        if (own('windmill'))
          near('farm', () => {
            r(415, 155, 5, 40, 2);
            for (let i = 0; i < 4; i++) {
              ctx.save();
              ctx.translate(417, 155);
              ctx.rotate(time + (i * Math.PI) / 2);
              r(1, 0, 5, 21, 15);
              ctx.restore();
            }
          });
        if (!winter && air.animals && minutes < dusk && sky !== 2)
          for (let j = 0; j < 11; j++) {
            const u = 74 + j * 34 + Math.cos(time + j) * 9,
              v = 121 + Math.sin(time * 0.6 + j) * 65;
            r(u, v, 1, 3, 1);
            r(u - 2, v + bob, 2, 2, 15);
            r(u + 1, v + bob, 2, 2, 12);
          }
        if (own('festival'))
          for (let j = 0; j < 24; j++)
            r(128 + j * 11, 87 + Math.sin(j) * 5, 5, 7, j % 2 ? 20 : 12);
      }
      if (roomSet) {
        // Evening indoors: the windows go dark blue, and the fire and the
        // bedside lamp throw warm pools of light on the floor.
        const { dark } = daylight(minutes, season.season);
        if (dark > 0.05) {
          const k = Math.min(1, dark);
          ctx.globalAlpha = 0.85 * k;
          ctx.fillStyle = '#1e2a4c';
          ctx.fillRect(201, 54, 22, 20);
          ctx.fillRect(
            own('window') ? 372 : 380,
            54,
            own('window') ? 38 : 22,
            20,
          );
          ctx.globalAlpha = 0.3 * k;
          ctx.fillStyle = '#10142a';
          ctx.fillRect(
            ROOM.x0,
            ROOM.y0,
            ROOM.x1 - ROOM.x0,
            ROOM.y1 - ROOM.y0 + 6,
          );
          const flick =
            1 + Math.sin(time * 9) * 0.04 + Math.sin(time * 23) * 0.02;
          for (const [gx, gy, rad, a] of [
            [260, 132, 80 * flick, 0.32],
            [424, 92, 40, 0.26],
            [480, 98, 30, 0.2],
            [117, 100, 30, 0.14],
          ] as const) {
            const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, rad);
            g.addColorStop(0, 'rgba(255,196,110,1)');
            g.addColorStop(1, 'rgba(255,196,110,0)');
            ctx.globalAlpha = a * k;
            ctx.fillStyle = g;
            ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
          }
          ctx.globalAlpha = 1;
        }
      }
      if (map === 1 && own('tank')) {
        if (roomSet)
          for (let k = 0; k < 2; k++) {
            const fx = ROOM_FISH.x - 6 + Math.sin(time * 0.8 + k * 2) * 7,
              fy = ROOM_FISH.y - 14 + k * 4 + Math.sin(time * 1.3 + k) * 1.2;
            r(fx, fy, 4, 2, k ? 21 : 20);
            r(
              fx + (Math.cos(time * 0.8 + k * 2) > 0 ? -1 : 4),
              fy,
              1,
              2,
              k ? 21 : 20,
            );
          }
        else r(417 + Math.sin(time) * 12, 93 + bob, 6, 3, 21);
      }
      if (sea)
        for (let i = 0; i < 13; i++) {
          const x = 102 + rand(i) * 307 + Math.sin(time + i) * 22,
            y = 113 + rand(i + 2) * 161;
          oval(x, y, 5, 2, 13);
          r(x - 7, y - 2, 3, 5, 13);
          r(x + 3, y - 1, 1, 1, 0);
        }
      if (!map && !zoom) {
        const wet = p.y > (rim(p.x) ?? bottom) - 3;
        if (wet) {
          ctx.globalAlpha = 0.48;
          oval(p.x, p.y + 1, 10 + Math.sin(time * 4), 2, 53);
          ctx.globalAlpha = 1;
          if (moving && fxOn)
            for (const d of [-1, 1])
              r(p.x + d * 7, p.y - 2 + Math.sin(time * 14 + d) * 2, 2, 1, 35);
        }
        if (jump.current) {
          ctx.globalAlpha = 0.34;
          oval(p.x, p.y, 5, 2, 0);
          ctx.globalAlpha = 1;
        }
        if (impact < 0.4 && fxOn)
          for (let i = 0; i < 10; i++) {
            const u = landed.current.x + Math.cos(i * 2.3) * (6 + 34 * impact);
            const v =
              landed.current.y +
              Math.sin(i * 2.3) * 2 -
              Math.sin(impact * 7) * (3 + (i % 4));
            ctx.globalAlpha = 1 - impact * 2.5;
            r(u, v, 2, 2, winter ? 33 : sky ? 13 : 9);
            ctx.globalAlpha = 1;
          }
      }
      const shown = shownRef.current;
      shown.length = 0;
      /** Keep the sprite just drawn (from the pixels canvas) for later. */
      const keepShown = (x: number, y: number) => {
        const pool = shownPool.current,
          img = pool[shown.length] ?? document.createElement('canvas');
        pool[shown.length] = img;
        img.width = sprite.width;
        img.height = sprite.height;
        const g = img.getContext('2d')!;
        g.clearRect(0, 0, img.width, img.height);
        g.drawImage(sprite, 0, 0);
        shown.push({ x, y, m: ctx.getTransform(), img });
      };
      if (sea) boat(p.x, p.y + bob);
      if (!sea || action) {
        ctx.save();
        ctx.translate(
          Math.round(p.x),
          Math.round(p.y - altitude) + (sea ? bob - 4 : 0),
        );
        ctx.scale(pose.face === 'side' || action ? face.current : 1, 1);
        if (winter && !map && !busy && !pose.riding && !jump.current)
          ctx.translate(0, Math.round(depth(snow, p.x, p.y) * 2));
        if (rideState.current) {
          r(-1, -37, 3, 30, 1);
          r(-7, -30, 15, 3, 3);
          r(-4, -39, 9, 5, 0);
          r(-2, -38, 5, 3, 12);
        } else if (!sea && !jump.current) {
          ctx.globalAlpha = 0.35;
          oval(0, 0, 8, 2, 0);
          ctx.globalAlpha = 1;
          oval(0, 0, 5, 1, 4);
        }
        if (slope && len && !busy) ctx.transform(1, 0, -slope * 0.16, 1, 0, 0);
        const stride = moving
          ? Math.round(Math.sin((pose.step * Math.PI) / 4) * 2)
          : 0;
        // Rasterize the complete sprite before scaling to keep the pixel edges crisp.
        pixels.clearRect(-64, -92, 160, 128);
        c = pixels;
        actor(
          r,
          action,
          t,
          stride,
          own('coat'),
          own('tie'),
          prefs,
          action ? { ...still, face: 'side' } : pose,
        );
        c = ctx;
        ctx.scale(actorScale, actorScale);
        ctx.drawImage(sprite, -64, -92);
        keepShown(p.x, p.y);
        ctx.restore();
      }
      if (!map && !cover && own('rescue') && prefs.follow !== false && !busy) {
        // The companion walks in the player's footsteps, so it only ever
        // stands where the player could stand.
        const mate = follower(p);
        ctx.save();
        ctx.translate(Math.round(mate.x), Math.round(mate.y));
        ctx.scale(p.x >= mate.x ? 1 : -1, 1);
        // Rasterize at 1x first, exactly like the player, then scale the
        // finished sprite: drawing scaled rectangles straight onto the
        // screen anti-aliased every edge and made the companion blurry.
        pixels.clearRect(-64, -92, 160, 128);
        c = pixels;
        actor(
          r,
          undefined,
          0,
          len ? -bob : 0,
          true,
          true,
          { shirt: 23, hair: 2 },
          { ...pose, step: moving ? (pose.step + 2) % 8 : -1 },
        );
        r(-6, -23, 11, 5, 16);
        r(-7, -19, 14, 2, 11);
        r(4, -7, 5, 6, 12);
        c = ctx;
        ctx.scale(actorScale, actorScale);
        ctx.drawImage(sprite, -64, -92);
        keepShown(mate.x, mate.y);
        ctx.restore();
      }
      // Holiday trim on the farmhouse, drawn again over the faded house.
      function houseOrnaments() {
        ctx.save();
        ctx.translate(home.x - 265, home.y - 109);
        // The holiday tree or pumpkin stands in the yard, front left, clear
        // of the porch and the steps.
        ornaments(
          r,
          season.holiday,
          265 + FARM.yard.x,
          109 + FARM.yard.y,
          time,
        );
        // String lights hang just under the eave of whichever house stands.
        if (season.holiday === 'snow') {
          const n = Math.floor((FARM.right - FARM.left - 24) / 5);
          for (let j = 0; j < n; j++)
            r(
              265 + FARM.left + 12 + j * 5,
              FARM.eave + 111 + Math.sin(j * 0.6) * 3,
              3,
              3,
              [12, 20, 14][j % 3],
            );
        }
        ctx.restore();
      }
      function wreath() {
        const wx = home.x + FARM.door,
          wy = home.y + FARM.doorTop + 9;
        oval(wx, wy, 6, 6, 5);
        oval(wx, wy, 4, 4, 2);
        r(wx - 2, wy + 2, 5, 3, 24);
      }
      // Buildings stay fully opaque over whoever walks behind them; only a
      // small window round each hidden walker thins out, fading in.
      const see = occlusionPrefs(prefs);
      const walkers = [p];
      if (
        !map &&
        !cover &&
        own('rescue') &&
        prefs.follow !== false &&
        !busy &&
        see.pets
      )
        walkers.push(follower(p));
      // Fade a see-through window in (or out) for one occluder.
      const fadeTo = (id: string, on: boolean) => {
        const was = cutFade.current[id] ?? 0;
        cutFade.current[id] = on
          ? Math.min(1, was + dt * see.speedIn)
          : Math.max(0, was - dt * see.speedOut);
        return cutFade.current[id];
      };
      const towerParts = {
        stairs: own('stairs'),
        optic: own('optic'),
        lit: own('light'),
        wall: own('wall'),
      };
      const occluders: {
        id: string;
        box: { x0: number; x1: number; top: number; foot: number };
        draw: () => void;
        after?: () => void;
      }[] = [];
      if (!map && kitOn)
        for (const k of ['coop', 'lookout', 'harbor'] as const) {
          if (!own(k)) continue;
          const at = kitPlace(k),
            sp = kitArt(k);
          occluders.push({
            id: k,
            box: {
              x0: at.x - sp.ox,
              x1: at.x - sp.ox + sp.img.width,
              top: at.y - sp.oy,
              foot: at.y,
            },
            draw: () => drawKit(c, sp, at.x, at.y),
          });
        }
      if (!map && homeKit?.strips)
        // The house in columns, each behind its own nearest wall.
        homeKit.strips.forEach((st, j) =>
          occluders.push({
            id: 'home-' + j,
            box: {
              x0: home.x + st.x0,
              x1: home.x + st.x1,
              top: home.y - 1 - homeKit.oy,
              foot: home.y - 1 + st.foot,
            },
            draw: () => {
              drawKitBody(
                c,
                homeKit,
                home.x,
                home.y - 1,
                home.x + st.x0,
                home.x + st.x1,
              );
              c.save();
              c.beginPath();
              c.rect(home.x + st.x0, home.y - 400, st.x1 - st.x0, 800);
              c.clip();
              facade(r, home, air, snow.age, false);
              if (own('wreath')) wreath();
              c.restore();
            },
          }),
        );
      if (!map && own('house') && !homeKit?.strips)
        occluders.push({
          id: 'home',
          box: homeKit
            ? {
                x0: home.x - homeKit.ox,
                x1: home.x - homeKit.ox + homeKit.img.width,
                top: home.y - 1 - homeKit.oy,
                foot: home.y - 1 + (homeKit.bodyFoot ?? 0),
              }
            : {
                x0: home.x - 70,
                x1: home.x + 70,
                top: home.y + FARM.peak - 30,
                foot: home.y - 1,
              },
          draw: () => {
            hut(home.x, home.y - 1, 'home');
            facade(r, home, air, snow.age, false);
          },
          after: () => {
            houseOrnaments();
            if (own('wreath')) wreath();
          },
        });
      if (!map && homeKit?.front)
        // Someone on the porch stands in front of the house but behind its
        // front rail, front posts and porch roof.
        occluders.push({
          id: 'home-porch',
          box: {
            x0: home.x - homeKit.ox,
            x1: home.x - homeKit.ox + homeKit.img.width,
            top: home.y - 1 - homeKit.oy,
            foot: home.y - 1 + (homeKit.frontFoot ?? 0),
          },
          draw: () => drawKitFront(c, homeKit, home.x, home.y - 1),
        });
      if (!map && s.farm) {
        // Yard props are drawn before people; redrawn over anyone behind.
        const bin = binSpot(home, homeKit?.anchors.right),
          open = Math.hypot(p.x - bin.x, p.y - bin.y) < 20;
        occluders.push({
          id: 'bin',
          box: {
            x0: bin.x - 13,
            x1: bin.x + 13,
            top: bin.y - 34,
            foot: bin.y + 2,
          },
          draw: () => shippingBin(r, bin.x, bin.y, open),
        });
        occluders.push({
          id: 'stand',
          box: {
            x0: STAND.x - 15,
            x1: STAND.x + 15,
            top: STAND.y - 32,
            foot: STAND.y + 1,
          },
          draw: () => seedStand(r, STAND.x, STAND.y),
        });
      }
      if (!map && own('tower'))
        occluders.push({
          id: 'lighthouse',
          box: {
            x0: TOWER.x - 26,
            x1: TOWER.x + 26,
            top: TOWER.y - 124,
            foot: TOWER.y,
          },
          draw: () =>
            lighthouse(r, TOWER.x, TOWER.y, lighthouseDesign, towerParts),
        });
      if (roomSet)
        for (const pc of roomOccluders(roomSet))
          occluders.push({
            id: 'room-' + pc.id,
            box: {
              x0: pc.x,
              x1: pc.x + pc.img.width,
              top: pc.y,
              foot: pc.foot,
            },
            draw: () => c.drawImage(pc.img, pc.x, pc.y),
          });
      for (const o of occluders) {
        const hidden = behind(walkers, o.box);
        const strength = fadeTo(o.id, hidden.length > 0);
        // Animals behind a building are simply hidden by it; only people
        // get a window cut for them.
        const animals =
          air.animals && behind(wildlife.current, o.box).length > 0;
        if (!hidden.length && !animals) continue;
        const veil = veilRef.current ?? document.createElement('canvas');
        veilRef.current = veil;
        if (
          veil.width !== ctx.canvas.width ||
          veil.height !== ctx.canvas.height
        ) {
          veil.width = ctx.canvas.width;
          veil.height = ctx.canvas.height;
        }
        const vc = veil.getContext('2d')!;
        vc.setTransform(1, 0, 0, 1, 0, 0);
        vc.clearRect(0, 0, veil.width, veil.height);
        vc.setTransform(ctx.getTransform());
        c = vc;
        o.draw();
        c = ctx;
        // The see-through window: Bayer dots (or a soft fade) round each
        // walker behind, on this occluder only.
        if (see.on) occlude(vc, hidden, strength, see, actorScale, lift);
        // The building is redrawn over everyone, so put back those who
        // stand in front of its foot line (they cut their sprite out of
        // the redraw), and outline those truly behind it, on the building
        // only: no hole through the roof.
        for (const a of shownRef.current) {
          if (a.x < o.box.x0 - 12 || a.x > o.box.x1 + 12) continue;
          vc.save();
          vc.setTransform(a.m);
          if (a.y >= o.box.foot) {
            vc.globalCompositeOperation = 'destination-out';
            vc.drawImage(a.img, -64, -92);
          } else if (
            a.y > o.box.top &&
            (!see.on || see.mode === 'dither-outline')
          ) {
            // The outline: alone when the see-through is off (the old
            // behaviour), faint over the dots in the third mode.
            vc.globalCompositeOperation = 'source-atop';
            vc.globalAlpha = (see.on ? 0.35 : 0.7) * strength;
            vc.drawImage(outlineOf(a.img), -64, -92);
          }
          vc.restore();
        }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(veil, 0, 0);
        ctx.restore();
        o.after?.();
      }
      for (const d of decor)
        if (d.y > p.y) stamp(r, d.id, d.x, d.y - lift(d.x, d.y), 2);
      fieldPass(true);
      if (!map && !busy) {
        // Only redraw foreground pixels that intersect the moving actors.
        const subjects = [
          p,
          ...(air.animals ? wildlife.current : []),
          { x: 275 + Math.sin(time * 0.72) * 14, y: 244 },
        ];
        if (own('rescue') && prefs.follow !== false) subjects.push(follower(p));
        for (const a of forest) {
          if (
            !subjects.some(
              (q) => q.y < a.y && a.y - q.y < 72 && Math.abs(a.x - q.x) < 34,
            ) ||
            // Someone standing in front of this tree must stay in front of it.
            (p.y >= a.y && p.y - a.y < 44 && Math.abs(a.x - p.x) < 30)
          )
            continue;
          if (Math.abs(a.x - p.x) < 32 && p.y < a.y && a.y - p.y < 72) {
            // Composite the whole crown once. Repeated translucent bands hide the sprite.
            leaves.setTransform(1, 0, 0, 1, 0, 0);
            leaves.clearRect(0, 0, TREE_BOX.w, TREE_BOX.h);
            leaves.translate(
              TREE_BOX.x - Math.round(a.x),
              TREE_BOX.y - Math.round(a.y),
            );
            c = leaves;
            crown(a.x, a.y, a.i, true);
            c = ctx;
            // The crown stays solid; only a window round the walker opens.
            const id = `tree${Math.round(a.x)},${Math.round(a.y)}`;
            if (see.on)
              occlude(leaves, walkers, fadeTo(id, true), see, actorScale, lift);
            ctx.drawImage(
              canopy,
              Math.round(a.x) - TREE_BOX.x,
              Math.round(a.y) - TREE_BOX.y,
            );
          } else crown(a.x, a.y, a.i, true);
        }
        // Landmarks stay solid in front, and turn see-through over someone behind.
        for (const l of landmarks) {
          // Who stands behind this landmark: the player, the companion.
          const back = walkers.filter(
            (q) =>
              q.y < l.y - 2 &&
              l.y - q.y <= l.tall &&
              Math.abs(l.x - q.x) <= l.half,
          );
          if (!l.tall || !back.length) continue;
          marker.setTransform(1, 0, 0, 1, 0, 0);
          marker.clearRect(0, 0, 200, 150);
          marker.translate(100 - l.x, 132 - l.y);
          c = marker;
          landmark(
            r,
            l,
            time,
            season.season,
            minutes >= daylight(minutes, season.season).dusk - 25,
          );
          c = ctx;
          const id = `mark${l.x},${l.y}`;
          // The see-through window only round those behind it; anyone
          // standing in front keeps their whole sprite over the redraw.
          if (see.on)
            occlude(marker, back, fadeTo(id, true), see, actorScale, lift);
          for (const a of shownRef.current) {
            if (a.y < l.y - 2 || Math.abs(a.x - l.x) > l.half + 12) continue;
            marker.save();
            // The sprite's own transform is on the screen; bring it back
            // into the world, then onto this landmark's little canvas.
            marker.setTransform(
              new DOMMatrix()
                .translate(100 - l.x, 132 - l.y)
                .multiply(ctx.getTransform().inverse().multiply(a.m)),
            );
            marker.globalCompositeOperation = 'destination-out';
            marker.drawImage(a.img, -64, -92);
            marker.restore();
          }
          ctx.drawImage(mark, l.x - 100, l.y - 132);
        }
      }
      if (!map && !busy && !zoom && fxOn)
        exhale(r, ctx, pose, p.x, p.y - altitude, face.current, own('coat'));
      if (mist) ctx.drawImage(mist, -canvas.ox, -canvas.oy);
      if (owl && !zoom && !busy)
        owlFlight(
          ctx,
          r,
          owl,
          p.x,
          p.y - altitude,
          air.t,
          moving ? face.current : 0,
          pose.idle,
        );
      if (player.current) {
        player.current.style.left = ((p.x - cx) / w) * 100 + '%';
        player.current.style.top =
          ((p.y - altitude - cy - Math.round(25 * actorScale) - 3) / h) * 100 +
          '%';
      }
      if (target && !photo) {
        if (!zoom && !busy && prefs.route !== false) {
          const distance = dist(p, target);
          for (let k = 12; k < distance - 8; k += 11) {
            const f = k / distance,
              u = p.x + (target.x - p.x) * f,
              v = p.y + (target.y - p.y) * f;
            if (u < cx || u > cx + w || v < cy || v > cy + h) continue;
            ctx.globalAlpha = 0.68 + 0.22 * Math.sin(k * 0.17 - air.t * 4);
            r(u - 1, v - lift(u, v) - 1, 3, 3, 38);
            r(u, v - lift(u, v) - 1, 2, 2, 47);
          }
          ctx.globalAlpha = 1;
        }
        const x = target.x,
          y = target.y - lift(x, target.y) + bob - 14;
        oval(x, target.y - lift(x, target.y), 5, 2, 4);
        oval(x, target.y - lift(x, target.y), 3, 1, 12);
        for (let i = 0; i < 9; i++) {
          r(x - i, y - i, i * 2 + 1, 5, 0);
          r(
            x - i + 1,
            y - i - 1,
            Math.max(1, i * 2 - 1),
            3,
            prefs.pointer ?? 12,
          );
        }
        r(x - 3, y - 15, 7, 9, 0);
        r(x - 2, y - 14, 5, 9, prefs.pointer ?? 12);
        r(x - 1, y - 13, 2, 6, 15);
      }
      if (
        !map &&
        len &&
        !busy &&
        p.y > -259 &&
        p.y < bottom - 8 &&
        Math.abs(p.y - 123) > 9 &&
        Math.abs(p.y + 190) > 9 &&
        Math.abs(p.x - 36 - 27 * Math.sin((p.y + 259) / 57)) < 12
      ) {
        for (let i = 0; i < 6; i++)
          r(p.x - 8 + 3 * i, p.y - ((time * 19 + i * 3) % 5), 2, 1, 14);
      }
      if (!map || sea) {
        if (prefs.lightCycle !== false) {
          const lamps: Pt[] = [];
          if (!map) {
            if (own('fire'))
              lamps.push({
                x: 240 + shiftOf('camp')[0],
                y: 169 + shiftOf('camp')[1],
              });
            if (own('light'))
              lamps.push({
                x: TOWER.x,
                y: TOWER.y - LIGHT_SPEC[lighthouseDesign].lamp,
              });
            if (own('house'))
              lamps.push(
                { x: home.x + FARM.window.x, y: home.y + FARM.window.y },
                {
                  x: home.x + FARM.gableWindow.x,
                  y: home.y + FARM.gableWindow.y,
                },
              );
            if (own('path') || own('house'))
              for (let j = 0; j < 4; j++)
                lamps.push({
                  x: 242 + 41 * (j % 2),
                  y: 118 + Math.floor(j / 2) * 34,
                });
          }
          light(
            r,
            ctx,
            pal,
            area,
            { x: p.x, y: p.y - altitude },
            air,
            lamps,
            own('lantern') && !sea && !zoom,
          );
        }
        // The lighthouse lamp after dark, over the night shade.
        if (!map && own('light') && own('optic'))
          lighthouseLight(
            r,
            ctx,
            TOWER.x,
            TOWER.y,
            lighthouseDesign,
            time,
            daylight(minutes, season.season).dark,
          );
        if (!map && season.season !== 1 && fxOn && !zoom) {
          for (let j = 0; j < (winter ? 85 + sky * 36 : 42); j++) {
            const x =
              cx +
              ((rand(j) * w +
                time * ((winter ? 7 : 14) + sky * 15) * (1 + (j % 3) * 0.32) +
                Math.sin(time + j) * 7) %
                w);
            const y =
              cy +
              ((rand(j + 78) * h +
                time * (winter ? 14 + (j % 5) * 5 : 9 + (j % 3) * 4)) %
                h);
            r(
              x,
              y,
              1 + (j % 2),
              winter ? 1 + (j % 2) : 1,
              winter ? (j % 3 ? 35 : 31) : season.season === 2 ? 21 : 26,
            );
          }
        }
        if (sky && !winter && fxOn && !zoom)
          for (let i = 0; i < 110; i++) {
            const x = cx + ((rand(i) * w + time * sky * 74) % w),
              y = cy + ((rand(i + 9) * h + time * 180) % h);
            r(x, y, 1, 4, 14);
            if (sky === 2) r(x + 1, y + 4, 2, 4, 14);
            if (i % 3 === 0) {
              const f = (air.t * 2 + rand(i)) % 1;
              ctx.globalAlpha = (1 - f) * 0.65;
              r(cx + rand(i) * w - 4 * f, cy + rand(i + 3) * h, 9 * f, 1, 34);
              ctx.globalAlpha = 1;
            }
          }
      }
      const age = (now - fx.current) / 700;
      if (age < 1 && fxOn)
        shower(r, { x: p.x, y: p.y - altitude }, age, s.right);
      if (entering && now - startAt < 300) {
        ctx.globalAlpha = 1 - (now - startAt) / 300;
        r(cx, cy, w, h, 0);
        ctx.globalAlpha = 1;
      }
      if (transition) {
        ctx.globalAlpha = t * t;
        r(cx, cy, w, h, 0);
        ctx.globalAlpha = 1;
      }
      let title = '';
      if (!cover && !busy && !paused && !edit)
        for (const id of pins) {
          const a = spots[id],
            focus = id === goal,
            offset = id === 'beach' && !own('bottle') ? 25 : 35;
          const x = clamp(a.x, cx + 12, cx + w - 13),
            y = clamp(
              a.y - lift(a.x, a.y) - offset + bob,
              cy + 13,
              cy + h - 15,
            );
          if (
            !focus &&
            (prefs.hints === false ||
              (id.startsWith('lens-') && dist(a, p) > 34))
          )
            continue;
          if (
            !focus &&
            (x !== a.x || Math.abs(y - a.y + lift(a.x, a.y) + offset - bob) > 3)
          )
            continue;
          if (!focus && dist(a, p) > 31) {
            if (!zoom) {
              r(x - 1, a.y - lift(a.x, a.y) - 20 + bob, 3, 7, 15);
              r(x - 3, a.y - lift(a.x, a.y) - 18 + bob, 7, 2, 15);
              continue;
            }
          }
          oval(x, y, focus ? 8 : 5, focus ? 8 : 5, 0);
          oval(x, y, focus ? 6 : 4, focus ? 6 : 4, focus ? 12 : 15);
          r(x - 1, y - 3, 2, 4, 0);
          r(x - 1, y + 2, 2, 1, 0);
          if (
            !current &&
            (zoom || dist(a, p) < 25) &&
            (id !== 'beach' || own('bottle'))
          ) {
            if (badge.current && (!title || focus)) {
              title = a.name;
              badge.current.style.left =
                (clamp(x - cx, w * 0.12, w * 0.88) / w) * 100 + '%';
              badge.current.style.top =
                (clamp(y - cy + 10, 5, h - 28) / h) * 100 + '%';
            }
          }
        }
      if (badge.current && badge.current.textContent !== title)
        badge.current.textContent = title;
      if (!paused || busy) frame = requestAnimationFrame(draw);
    }
    draw(last);
    if (pending.current && !current) {
      const pt = pending.current;
      pending.current = null;
      tap(pt);
    }
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    const points = touches.current;
    function down(e: PointerEvent) {
      if (cover || paused || busy) return;
      if (e.pointerType === 'mouse') {
        tap(e);
        return;
      }
      el.setPointerCapture(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size === 1) ignoreTap.current = false;
      else {
        ignoreTap.current = true;
        const [a, b] = points.values();
        pinch.current = dist(a, b);
      }
    }
    function move(e: PointerEvent) {
      if (!points.has(e.pointerId)) return;
      if (points.size === 1 && dist(points.get(e.pointerId), e) > 12)
        ignoreTap.current = true;
      if (points.size !== 2 || zoom) return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = points.values(),
        gap = dist(a, b);
      if (gap > 12 && pinch.current > 12) {
        const scale = pinch.current / gap;
        adjust((v) => clamp(v * scale, 0.66, 1.48));
      }
      pinch.current = gap;
    }
    function release(e: PointerEvent) {
      if (
        points.delete(e.pointerId) &&
        !ignoreTap.current &&
        e.type === 'pointerup'
      )
        tap(e);
    }
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    return () => {
      if (target && !locked && !busy && !paused && !current)
        journey.current = { target, auto, queue: bridgeRoute };
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', release);
      el.removeEventListener('pointercancel', release);
    };
  });
  return (
    <div className="isle-stage" data-overview={zoom}>
      <canvas
        ref={ref}
        width={view}
        height={Math.round(view / (cover || zoom ? 16 / 9 : ratio))}
        className="block w-full cursor-crosshair"
        style={{ imageRendering: 'pixelated', touchAction: 'none' }}
      />
      {!cover &&
        !photo &&
        !zoom &&
        !action &&
        !current &&
        !transition &&
        prefs.showName !== false && (
          <span className="isle-player" ref={player}>
            {prefs.hero?.trim() || translate('Kai', '岚')}
          </span>
        )}
      {!cover && !photo && !current && !paused && !edit && !zoom && !action && (
        <span className="isle-height" ref={meter} />
      )}
      <span className="isle-label" ref={badge} />
      <span className="isle-label isle-crop" ref={tip} />
      {choices && (
        <div ref={anchor} className="isle-anchor">
          {choices}
        </div>
      )}
    </div>
  );
}
