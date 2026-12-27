import { forageSpots, forageItem } from '@/lib/islandForage';
import { landmarks } from '@/components/islandLandmarks';
import { Courses, Study } from '@/components/IslandStudy';
import {
  loadIsland,
  caches,
  cacheJobs,
  reef,
  reefQuest,
  recentKey as activeSlot,
  markAnswer,
  combined,
} from '@/lib/islandProgress';
import { GraduationCap, Hand, RotateCw } from 'lucide-react';
import { daylight } from '@/components/islandLife';
import {
  cue,
  enableIslandSound,
  restartMusic,
  setAmbience,
  setMusic,
  shoreSound,
  toolSound,
  type Tool,
} from '@/components/islandAudio';
import { pickTrack } from '@/components/islandSongs';
import { SoundToggle } from '@/components/IslandSound';
import Harbor from '@/components/IslandHarbor';
import { freshSnow, clearDrift } from '@/components/islandTracks';
import {
  islandBank,
  readCards,
  available,
  deal,
  courseUnits,
  type Selection,
  type IslandCard,
  skipKey,
} from '@/lib/islandBank';
import PixelOwl from '@/components/PixelOwl';
import {
  accumulate,
  fieldSites,
  seasonalJobs,
  fieldNames,
  coverAt,
  phaseAt,
  threshold,
  sites,
} from '@/lib/islandSeasons';
import IslandIntro from '@/components/IslandIntro';
import IslandBag, { Sprite } from '@/components/IslandBag';
import { FarmSprite, SeedShop, ShippingBin } from '@/components/IslandFarm';
import {
  catalogue,
  emptyFarm,
  give,
  harvest,
  hoe,
  water,
  sow,
  scythe,
  fertilize,
  placeScarecrow,
  ripe,
  farmName,
  type Outcome,
} from '@/lib/islandFarm';
import IslandLandmark from '@/components/IslandLandmark';
import { ROOM_SPOTS } from '@/components/islandRoom';
import { duration } from '@/components/islandPixels';
import IslandChallenge from '@/components/IslandChallenge';
import {
  Mountain,
  Settings,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Wind,
  CloudRain,
  Map as MapIcon,
  Backpack,
  BookOpen,
  Navigation,
} from 'lucide-react';
import { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Link } from 'react-router-dom';
import {
  fieldJobs,
  timed,
  remaining,
  world,
  start,
  has,
  allowed,
  afford,
  complete,
  portals,
  passage,
  weather,
  storm,
  type Job,
  type Bag,
  type IslandSave,
} from '@/lib/island';

import { IslandView } from '@/components/IslandView';
import { Wardrobe, Catalog } from '@/components/IslandDesign';
import { names, place } from '@/lib/islandDecor';
import { Paintbrush, Flag } from 'lucide-react';
import IslandTrials from '@/components/IslandTrials';
import { levels, subjects, assignment, pathTo } from '@/lib/islandMath';
import { calendar, dates, chapters, narration } from '@/lib/islandCalendar';
declare const __ISLE_FIELD_TEST__: boolean;
const fieldTest =
  typeof __ISLE_FIELD_TEST__ !== 'undefined' && __ISLE_FIELD_TEST__;
const recentKey = fieldTest ? 'isle-test-active' : activeSlot;
const prefix = fieldTest ? 'isle-test-v5-' : 'infinity-shore-v5-';
const validSlot = (id: string) =>
  fieldTest
    ? /^isle-test-v5-[0-9-]+$/.test(id)
    : /^infinity-shore-v[345]-[0-9-]+$/.test(id);
const portraitQuery = '(max-width: 700px) and (orientation:portrait)';
const btn = 'isle-action';
const main = 'isle-action important';
export function IslandCover() {
  const { t } = useLanguage();
  return (
    <IslandView
      s={start()}
      spots={world(t).spots}
      pins={[]}
      goal=""
      open={() => {}}
      paused
      zoom={false}
      cover
    />
  );
}
export default function Island({
  course,
  slot,
  setup,
  initial,
  bank,
  rank,
  back,
}: {
  course: number;
  slot?: string;
  setup?: number[];
  initial?: IslandSave;
  bank?: IslandCard[];
  rank?: number;
  back: () => void;
}) {
  const { t } = useLanguage(),
    key = slot ?? 'infinity-shore-v3-' + course;
  const [fold, foldGuide] = useState(!!initial?.intro);
  const stick = useRef({ x: 0, y: 0 });
  const [useKey, interactNow] = useState(0);
  const [training, train] = useState<IslandCard | null>(null);
  const [landscape, rotate] = useState(false);
  const [arrival, notice] = useState('');
  const base = useMemo(() => world(t), [t]);
  const { items } = base;

  const [s, set] = useState<IslandSave>(() => {
    if (initial) return initial;
    return { ...start(), subjects: setup ?? [course], difficulty: rank ?? 1 };
  });
  const spots = useMemo(
    () => ({
      ...base.spots,
      ...fieldSites(t),
      ...Object.fromEntries(
        reef.map((q, i) => [
          q.id,
          { map: 0, x: q.x, y: q.y, name: reefQuest(t)[i].name },
        ]),
      ),
      ...Object.fromEntries(
        caches.map((c) => [
          c.key,
          { map: 0, x: c.x, y: c.y, name: t('Keeper’s chest', '守塔人的宝箱') },
        ]),
      ),
      home: s.cabinSite ? base.spots.building : base.spots.home,
      // The new interior puts each indoor spot in front of its furniture.
      ...(s.style?.kitHouses !== false
        ? Object.fromEntries(
            Object.entries(ROOM_SPOTS)
              .filter(([k]) => base.spots[k]?.map === 1)
              .map(([k, q]) => [k, { ...base.spots[k], ...q }]),
          )
        : {}),
    }),
    [base, t, s.cabinSite, s.style?.kitHouses],
  );
  const [saveName, nameSave] = useState(s.fileName ?? '');
  const [stored, confirmSave] = useState('');
  const clock = useRef<HTMLSpanElement>(null);
  const live = useRef<{
    minutes: number;
    pos?: { x: number; y: number };
    snow: ReturnType<typeof freshSnow>;
  }>(null);
  if (!live.current)
    live.current = {
      minutes: s.minutes ?? 360,
      pos: s.playerPos,
      snow: structuredClone(s.snow ?? freshSnow()),
    };
  const [brush, paint] = useState<number | null>(null);
  const [history, remember] = useState<IslandSave['designs'][]>([]);
  function decorate(id: number) {
    close();
    scale(false);
    say('');
    report('');
    paint(id);
  }
  const [comic, read] = useState(!s.intro && !s.done.length);
  const [date, today] = useState(() => new Date()),
    [preview, previewDate] = useState(0);
  const season = calendar(date, preview);
  // What the player holds for the field: a tool, seeds, fertilizer or a scarecrow.
  const [hand, hold] = useState('');
  const farm = s.farm;
  // Like any farmer, the player starts with a hoe, a watering can and a scythe.
  const farmTools = ['hoe', 'can', 'scythe'] as const;
  const farmBelt = farm
    ? [
        ...farmTools,
        ...Object.keys(farm.items)
          .filter(
            (k) =>
              farm.items[k] > 0 &&
              (k.startsWith('seed:') ||
                k.startsWith('fert:') ||
                k === 'scarecrow'),
          )
          .sort(),
      ]
    : [];
  function farmUse(key: string) {
    const v = latest.current;
    if (!v.farm) return;
    const f = v.farm,
      p = f.plots[key];
    let out: Outcome;
    // Ripe or withered crops come up with whatever is in hand but the can.
    if (p?.crop && hand !== 'can' && (ripe(p) || p.dead))
      out =
        hand === 'scythe'
          ? scythe(f, key, Math.random(), t)
          : harvest(f, key, Math.random(), t);
    else if (hand === 'hoe') out = hoe(f, key, t);
    else if (hand === 'can') out = water(f, key, v.day, t);
    else if (hand === 'scythe') out = scythe(f, key, Math.random(), t);
    else if (hand.startsWith('seed:'))
      out = sow(f, key, hand.slice(5), v.day, season.season, t);
    else if (hand.startsWith('fert:'))
      out = fertilize(f, key, hand.slice(5), t);
    else if (hand === 'scarecrow') out = placeScarecrow(f, key, t);
    else out = harvest(f, key, Math.random(), t);
    if (out.farm !== f) save({ ...v, farm: out.farm });
    if (out.sound) cue(out.got ? 'loot' : out.sound);
    if (out.got) notice(t('Harvested ', '收获了 ') + farmName(out.got, t));
    else if (out.note) notice(out.note);
    // Put the packet away when the last seed goes in.
    if (
      hand &&
      hand !== 'hoe' &&
      hand !== 'can' &&
      hand !== 'scythe' &&
      !out.farm.items[hand]
    )
      hold('');
  }
  useEffect(() => {
    const v = latest.current;
    // Once the game is under way, hand over the field with 15 seeds that
    // grow this season (parsnips in winter, ready for spring).
    if (!v.farm && (v.intro || v.done.length)) {
      const first = catalogue(season.season)
        .filter((k) => !k.regrow)
        .sort((a, b) => a.seed - b.seed)[0];
      save({
        ...v,
        season: season.season,
        farm: {
          ...give(emptyFarm(), 'seed:' + (first?.id ?? 'parsnip'), 15),
          season: season.season,
        },
      });
      notice(
        t(
          'Your field is below the garden fence, right of the cabin. Pick a tool from the bar.',
          '农田在家园右下方、菜园围栏下面。从底部工具栏拿锄头、喷壶和镰刀。',
        ),
      );
    } else if (v.season !== season.season)
      save({ ...v, season: season.season });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season.season, s.done.length, s.intro]);
  useEffect(() => {
    if (!farm?.paid && !farm?.crows) return;
    const parts = [];
    if (farm.paid)
      parts.push(
        t('Shipping paid ', '出货收入 ') + farm.paid + t(' coins', ' 金币'),
      );
    if (farm.crows)
      parts.push(
        t(
          'Crows ate ' + farm.crows + ' crop(s)',
          '乌鸦吃掉了 ' + farm.crows + ' 株作物',
        ),
      );
    notice(parts.join(' · '));
    save({ ...latest.current, farm: { ...farm, paid: 0, crows: 0 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.day]);
  const jobs = [
    ...fieldJobs(s, base.jobs),
    ...seasonalJobs(t, s, season.season),
    ...cacheJobs(s, t),
    ...reefQuest(t).filter((j) => !has(s, j.id)),
  ].map((j) => (fieldTest ? { ...j, topic: -1, trial: undefined } : j));
  const [ride, zip] = useState(0);
  const [hike, climb] = useState(0);
  useEffect(() => {
    const h = setInterval(() => {
      const d = new Date();
      if (d.toDateString() !== date.toDateString()) today(d);
    }, 30000);
    return () => clearInterval(h);
  }, [date]);
  const subtitles = narration(t);
  const [caption, say] = useState('');
  const [panel, show] = useState(''),
    [zoom, scale] = useState(false),
    [focus, track] = useState(''),
    [large, expand] = useState(!!document.fullscreenElement),
    [error, warn] = useState(false);
  const [result, report] = useState(''),
    [task, pick] = useState<Job>(null);
  const root = useRef<HTMLDivElement>(null);
  const [action, animate] = useState<Job>(null);
  const [destination, depart] = useState<number>(null);
  const [reward, loot] = useState('');
  const [ending, end] = useState(false);
  const [filter, changeFilter] = useState(1);
  const [reviewing, revise] = useState(false);
  const [recall, retain] = useState<IslandCard[]>([]);
  const queue = (s.review || []).filter(
      (a) =>
        !a.questionId.startsWith('issue-') ||
        recall.some((x) => x.id === a.questionId),
    ),
    activeReview = reviewing ? queue[0] : null;
  const cards = useMemo(() => bank ?? islandBank(t), [bank, t]);
  const subject =
    training?.course ?? activeReview?.course ?? assignment(s, course);
  const difficulty =
    training?.level ?? activeReview?.level ?? s.difficulty ?? 1;
  const pool = s.subjects?.length ? s.subjects : [course];
  const solved = useRef<IslandCard | null>(null);
  const card =
    training ??
    (activeReview
      ? cards.concat(recall).find((x) => x.id === activeReview.questionId)
      : deal(
          cards,
          subject,
          s.units?.[subject] ?? [1, 2, 3, 4],
          difficulty,
          Math.floor(s.seed / pool.length),
          s.skip,
        ));
  const route = chapters(t);
  const mission = route.find(([id]) => !has(s, id));
  useEffect(() => {
    if (!caption) return;
    const h = setTimeout(() => say(''), 6500);
    return () => clearTimeout(h);
  }, [caption]);
  const stations = [
    ...new Set(
      jobs
        .filter((j) => j.motion && (allowed(s, j) || has(s, j.id)))
        .map((j) => j.spot),
    ),
  ];
  async function toggleScreen() {
    if (document.fullscreenElement) {
      try {
        screen.orientation?.unlock?.();
      } catch {
        /* Some browsers only support fullscreen. */
      }
      await document.exitFullscreen();
    } else if (large) expand(false);
    else {
      expand(true);
      try {
        await root.current.requestFullscreen();
        if (matchMedia('(pointer:coarse)').matches || innerWidth < 800) {
          await (
            screen.orientation as ScreenOrientation & {
              lock?: (mode: string) => Promise<void>;
            }
          )?.lock?.('landscape');
        }
      } catch {
        /* Browsers without orientation locking still use the viewport. */
      }
      if (innerHeight > innerWidth) rotate(true);
    }
  }
  useEffect(() => {
    if (!landscape) return;
    const h = setTimeout(() => rotate(false), 5000);
    return () => clearTimeout(h);
  }, [landscape]);
  useEffect(() => {
    const sync = () => expand(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const story: Record<string, string> = {
    'lens-north': t(
      'A lens wrapped in a chart. A penciled arrow points to the old well.',
      '海图里裹着透镜。铅笔画的箭头指向院井东边。',
    ),
    'lens-east': t(
      'A pearl and a note. “Look along the reeds after the sixth beacon.”',
      '珍珠下压着一张字条。「点亮第六盏信标，再顺着芦洲的水边找。」',
    ),
    'lens-west': t(
      'A feather from the first mail flight. Dr. Owler recognizes the handwriting.',
      '第一趟邮航留下的羽毛。欧鸮博士认出了信封上自己的笔迹。',
    ),
    sniff: t(
      'A wet nose brushes your palm. The pup keeps looking at your food bag.',
      '湿漉漉的鼻尖蹭了蹭你的掌心。小狗一直盯着你的口粮袋。',
    ),
    releaseBird: t(
      'The swift circles twice and drops seeds in your palm.',
      '雨燕绕了两圈，把几粒种子留在你手心。',
    ),
    parcel: t(
      'A note from home! “Plant these where the first morning light falls.”',
      '家里寄来了种子。「种在清早第一束光落下的地方吧。」',
    ),
    catNap: t(
      'The kitten finally sleeps. The scratching above your bed falls silent.',
      '小猫蜷成一团。床头那阵挠木头的声音终于停了。',
    ),
    hello: t(
      'Ren unfolds a torn sail. “My sister steered by a whistle. I lost it in the storm.”',
      '澄摊开一角破帆。「妹妹靠我的哨声辨方向。那天风太大，哨子丢了。」',
    ),
    share: t(
      'Ren breaks the loaf in two. “My sister always kept the crust for the gulls.”',
      '澄把面包掰成两半。「妹妹总会把面包边留给海鸥。」',
    ),
    mend: t(
      'Under the old paint you find two carved notes. Ren hums them. “That was our signal.”',
      '刮去旧漆，桨上露出两枚音符。澄轻声哼了出来。「这是我们约好的暗号。」',
    ),
    tune: t(
      'Beyond the breakers someone answers with two short notes.',
      '浪墙后面传回两声短哨。澄突然抬起头。',
    ),
    promise: t(
      'A small boat rounds the reef. Ren runs down the pier waving the flowers.',
      '一只小船绕过礁石。澄握着花束，沿着栈桥跑了过去。',
    ),
    concert: t(
      'The cave sings back. Even outside, the lighthouse bell vibrates.',
      '洞壁唱回最后一小节。远处，港钟也跟着响了起来。',
    ),
    bottle: t(
      '“I am Ren, keeper of the light. My boat is stranded on the east reef. Look for tracks in the woods. Never sail hungry.”',
      '瓶中纸条写着「我是守塔人澄。灯熄了，船困在东礁。先在林间找足迹，别空着肚子出海。」',
    ),
    house: t(
      'A chart is carved into the door. Go inside to weave canvas.',
      '门框背面刻着一幅海图。走到家门前，可以进屋织帆布。',
    ),
    boat: t(
      'The sail fills with wind. Set out from the dock with bait and provisions.',
      '帆鼓起来了。码头可以出海，记得带上鱼饵和口粮。',
    ),
    chart: t(
      'Fresh pencil marks! Someone is behind the wreck.',
      '航海图上有一道新的铅笔印。有人在沉船后面！',
    ),
    rescue: t(
      'Ren climbs aboard with a lighthouse plan. “Let’s bring them home.”',
      '澄爬上船，递来一张灯塔图纸。「让我们把大家带回家。」',
    ),
    light: t(
      'Fog lifts. Three ships blink back across the bay.',
      '雾散了。远处三盏船灯依次回应。',
    ),
    festival: t(
      'Lanterns line the shore. The bottle finally has an answer.',
      '灯火沿岸亮起。最初那只漂流瓶，终于有了回音。',
    ),
  };
  const maps = [
    s.style?.name?.trim() || t('Infinity Island', '无穷岛'),
    t('Seaside cabin', '海边小屋'),
    t('Open sea', '外海'),
    t('Crystal cave', '水晶矿洞'),
  ];
  const sky = [
    t('Clear', '晴'),
    t('Rain · watering', '雨 · 自动浇水'),
    t('Typhoon · reinforce roof and crops', '台风 · 加固屋顶和田地'),
  ];
  const [walk, go] = useState(0);
  const [photo, compose] = useState(false);
  function postcard() {
    const scene =
      root.current?.querySelector<HTMLCanvasElement>('.isle-stage canvas');
    if (!scene) return;
    const output = document.createElement('canvas');
    const scale = Math.max(1, Math.round(1920 / scene.width));
    output.width = scene.width * scale;
    output.height = scene.height * scale;
    const c = output.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(scene, 0, 0, output.width, output.height);
    output.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download =
        'Infinity-Island-' +
        s.day +
        '-' +
        timeLabel(live.current.minutes).replace(':', '') +
        '.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  }
  const avail = jobs.filter((j) => allowed(s, j));
  const next =
    avail.find((j) => !has(s, j.id) && afford(s, j)) ||
    avail.find((j) => !has(s, j.id)) ||
    avail[0];
  const selected = pathTo(focus || mission?.[0], jobs, avail, s) || next;
  const goal =
    spots[selected.spot].map === s.map
      ? selected.spot
      : s.map
        ? 'exit'
        : ['', 'home', 'dock', 'rocks'][spots[selected.spot].map];
  const pins = Object.keys(spots).filter(
    (k) =>
      (spots[k].map === s.map || (k === 'exit' && s.map)) &&
      ((['winch', 'returnCable'].includes(k) && has(s, 'cable')) ||
        passage(s, k) ||
        avail.some((j) => j.spot === k)),
  );
  const loc = spots[panel];
  const q = task && task.topic >= 0;
  const latest = useRef(s);
  const save = useCallback(
    (v: IslandSave) => {
      const dawn = v.day !== latest.current.day;
      if (dawn) live.current.minutes = 360;
      if (v.map !== latest.current.map || (!v.done.length && !v.intro))
        live.current.pos = undefined;
      v = {
        ...v,
        minutes: live.current.minutes,
        playerPos: live.current.pos,
        snow: live.current.snow,
        savedAt: Date.now(),
      };
      latest.current = v;
      set(v);
      try {
        localStorage.setItem(key, JSON.stringify(v));
        localStorage.setItem(recentKey, key);
        if (dawn) {
          localStorage.setItem(
            key + '-0',
            JSON.stringify({
              ...v,
              fileName: t('Dawn checkpoint', '清晨存档') + ' · ' + v.day,
            }),
          );
          notice(t('New day saved', '新一天已存档'));
        }
        warn(false);
      } catch {
        warn(true);
      }
    },
    [key, t],
  );
  useEffect(() => {
    save(latest.current);
  }, [save]);
  useEffect(() => {
    if (!arrival) return;
    const id = setTimeout(() => notice(''), 2600);
    return () => clearTimeout(id);
  }, [arrival]);
  function exportSave() {
    const entry = {
      ...latest.current,
      playerPos: live.current.pos,
      snow: live.current.snow,
      minutes: live.current.minutes,
      savedAt: Date.now(),
    };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(entry)], { type: 'application/json' }),
    );
    link.download = 'O2I-Island-' + s.day + '-' + Date.now() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 15000);
  }
  function snapshot() {
    const data = {
      ...s,
      minutes: live.current.minutes,
      playerPos: live.current.pos,
      snow: live.current.snow,
      savedAt: Date.now(),
      fileName: saveName.trim() || maps[0],
    };
    try {
      localStorage.setItem(newKey(), JSON.stringify(data));
      confirmSave(t('Snapshot saved', '已保存独立存档') + ' ✓');
    } catch {
      warn(true);
    }
  }
  function close() {
    confirmSave('');
    revise(false);
    train(null);
    show('');
    pick(null);
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (photo) compose(false);
        else if (brush !== null) paint(null);
        else if (panel) {
          close();
        } else if (!document.fullscreenElement) expand(false);
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [panel, brush, photo]);

  function list(b: Bag) {
    return Object.entries(b)
      .map(([k, v]) => items[k] + ' ×' + v)
      .join(' · ');
  }
  function finish(j: Job) {
    if (action || !afford(s, j) || !allowed(s, j)) return;
    close();
    report('');
    enableIslandSound();
    const gains = Object.keys(j.gain).join(' ');
    const tool: Tool | '' = /\b(rock|ore|iron|coal|gem|fossil)\b/.test(gains)
      ? 'clink'
      : /\b(water|salt|fish|tuna|crab|pearl)\b/.test(gains)
        ? 'splash'
        : /\b(reed|herb|flower)\b/.test(gains)
          ? 'swish'
          : /\b(mud|seed|worm|carrot|lotus|soil|shell)\b/.test(gains)
            ? 'dig'
            : /\b(wood|stick|plank)\b/.test(gains)
              ? 'chop'
              : Object.keys(j.cost).length && !gains
                ? 'craft'
                : '';
    if (
      [
        'chop',
        'bottle',
        'fish',
        'bait',
        'house',
        'bench',
        'cable',
        'rest',
        'camp-rest',
      ].includes(j.id) ||
      !tool
    )
      cue(j.id);
    else toolSound(tool);
    animate(j);
  }
  function commit(j: Job) {
    const completed = complete(s, j);
    if (completed === s) return;
    const v = j.seasonal
      ? completed
      : accumulate(completed, season.season, j.id === 'rest' ? 3 : 1);
    if (j.seasonal?.clear && season.season === 3)
      clearDrift(live.current.snow, j.seasonal.zone % 5);
    if (j.seasonal?.clear)
      say(t('The path is clear again.', '路面清出来了，走起来轻快多了。'));
    if (j.id === 'cable') zip((n) => n + 1);
    if (j.id === 'cable')
      say(
        t(
          'The cable is taut. The west ridge is open.',
          '滑索绷紧了，西岭的雾散开了。',
        ),
      );
    if (j.id === 'study2')
      say(
        t(
          'Light glints on the eastern trail.',
          '日晷反射的光，照亮了东岸的路。',
        ),
      );

    if (j.id.startsWith('study') && j.id !== 'study2' && !has(s, j.id))
      say(subtitles.beacon);
    if (subtitles[j.id]) say(subtitles[j.id]);
    if (reef.some((q) => q.id === j.id))
      say(
        [
          t(
            'A strand from its claw leads toward the eastern nets.',
            '蟹钳上缠的细线，一直伸向东边的旧网。',
          ),
          t(
            'The cord still holds. The bluff needs a warning bell.',
            '这段绳还能用。去坡脚做个风铃，给海鸟报信。',
          ),
          t(
            'Listen. The breeze is coming down from the ridge.',
            '听，风从山脊那边吹过来了。',
          ),
          t(
            'The flag points southwest, toward the nesting beach.',
            '旗尖朝向西南，那里就是幼龟的沙滩。',
          ),
          t(
            'Tiny flippers leave two trails to the sea. A pearl is left behind.',
            '两串小脚印一直伸向海里，巢边留下一颗珍珠。',
          ),
        ][reef.findIndex((q) => q.id === j.id)],
      );
    if (j.id === 'house')
      say(
        t(
          'A village ledger is under the floor. Make a decorating kit at the sawmill or repair the cable to reach the traders.',
          '地板下藏着商队账簿。去锯木场制作布置工具箱，或修好滑索去找商队。',
        ),
      );
    if (j.topic >= 0) {
      if (card) v.record = markAnswer(s, solved.current || card, true);
      solved.current = null;
      v.seed++;
      v.right++;
      v.attempts++;
    }
    save(v);
    if (j.id.startsWith('study') && !has(s, j.id)) cue('beacon');
    else if (story[j.id] && !has(s, j.id)) cue('beacon');
    else if (j.topic >= 0) cue('success');
    close();
    if (j.seasonal && j.seasonal.phase % 5 < 4)
      track('season-' + (j.seasonal.zone * 5 + (j.seasonal.phase % 5) + 1));
    else if (focus === j.id) track('');
    const rewards = Object.fromEntries(
      Object.keys(j.gain).map((k) => [k, v.bag[k] - (s.bag[k] || 0)]),
    );

    const event =
      v.day !== s.day && v.day % 4 === 2
        ? t('A crate washed ashore! +2 boards', '浪花送来一只木箱！木板 +2')
        : v.day !== s.day && weather(v.day, v.climate) === 2 && !has(v, 'roof')
          ? t('Gale damage · check wood stocks', '台风来袭，检查木材损耗')
          : '';
    loot(j.id === 'bottle' ? 'bottle' : Object.keys(j.gain)[0] || '');
    if (j.gain.gold) setTimeout(() => cue('coin'), 250);
    else if (Object.keys(j.gain).length) setTimeout(() => cue('loot'), 250);
    report((list(rewards) || j.name + ' ✓') + ' ' + event);
    if (story[j.id] && !has(s, j.id)) {
      report(story[j.id] + ' ' + event);
      // The last chapter gets a proper ending card, not just a caption.
      if (j.id === 'festival') {
        end(true);
        show('story');
      } else if (!subtitles[j.id]) show('story');
      else report(j.name + ' ✓');
    }
  }
  function choose(j: Job) {
    report('');
    if (
      j.topic >= 0 ||
      j.trial !== undefined ||
      ['hunt', 'fish', 'reef', 'chop'].includes(j.id)
    )
      pick(j);
    else finish(j);
  }
  function travel() {
    const map = portals[panel];
    depart(map);
    loot('');
    close();
    report(maps[map]);
  }
  const near = !!loc && !task;
  const content = panel && (
    <section
      aria-label={loc?.name || maps[s.map]}
      className={near ? 'isle-near' : 'isle-dialog space-y-4'}
      style={
        q
          ? {
              width: 'min(96%, ' + (s.style?.quizWidth ?? 760) + 'px)',
              height: 'min(94dvh, ' + (s.style?.quizHeight ?? 820) + 'px)',
              maxHeight: '94dvh',
            }
          : undefined
      }
      data-mode={task ? 'exercise' : panel}
    >
      <button
        className="float-right px-3 text-xl"
        aria-label={t('Close', '关闭')}
        onClick={close}
      >
        ×
      </button>
      {task ? (
        <>
          <h2 className="font-bold text-lg">
            {task.id === 'bottle'
              ? t('Read the bottle letter', '读瓶中信')
              : task.name}
          </h2>
          {task.trial !== undefined ? (
            <IslandTrials job={task} win={() => finish(task)} />
          ) : q ? (
            <IslandChallenge
              key={
                (card?.id ?? s.seed) +
                '-' +
                (card
                  ? (s.skip?.[skipKey(subject, card.unit, difficulty)] ?? 0)
                  : 0)
              }
              card={card}
              size={s.style || {}}
              resize={(change) =>
                save({ ...s, style: { ...s.style, ...change } })
              }
              draftKey={
                key +
                '-' +
                task.id +
                '-' +
                (activeReview?.seed ?? s.seed) +
                '-' +
                subject +
                '-' +
                difficulty
              }
              course={subject}
              level={difficulty}
              job={task}
              // A task needs a fresh question after a miss: the explanation
              // has shown the answer to the one just missed, which stays in
              // the review notebook.
              another={
                training || reviewing
                  ? undefined
                  : () => {
                      const k = skipKey(subject, card.unit, difficulty);
                      save({
                        ...s,
                        skip: { ...s.skip, [k]: (s.skip?.[k] ?? 0) + 1 },
                      });
                    }
              }
              finish={(resolved) => {
                if (!training && !reviewing) solved.current = resolved;
                if (training) {
                  save({
                    ...s,
                    record: markAnswer(s, resolved, true),
                    attempts: s.attempts + 1,
                    right: s.right + 1,
                    review: queue.filter((a) => a.questionId !== resolved.id),
                  });
                  close();
                  show('study');
                  return;
                }
                if (!reviewing) return finish(task);
                save({
                  ...s,
                  attempts: s.attempts + 1,
                  right: s.right + 1,
                  record: markAnswer(s, card, true),
                  review: queue.slice(1),
                });
                close();
                say(t('Review complete', '错题已订正'));
              }}
              miss={(resolved) => {
                if (card.live)
                  retain((a) =>
                    [...a.filter((x) => x.id !== resolved.id), resolved].slice(
                      -24,
                    ),
                  );
                save({
                  ...s,
                  attempts: s.attempts + 1,
                  record: markAnswer(s, resolved, false),
                  review:
                    reviewing || queue.some((a) => a.questionId === resolved.id)
                      ? queue
                      : [
                          ...queue,
                          {
                            seed: s.seed,
                            questionId: resolved.id,
                            course: subject,
                            level: difficulty,
                            topic: task.topic,
                            field: task.field,
                          },
                        ].slice(-24),
                });
              }}
            />
          ) : (
            <FieldSkill task={task} win={() => finish(task)} />
          )}
        </>
      ) : panel === 'study' ? (
        <Study
          s={{ ...s, review: queue }}
          cards={cards}
          recall={recall}
          update={(v) => {
            save(v);
            close();
            notice(t('Study plan updated', '学习设置已更新'));
          }}
          practice={(q) => {
            train(q);
            pick({
              ...jobs[0],
              trial: undefined,
              topic: q.unit,
              id: 'practice',
              name: t('Practice', '练习'),
            });
          }}
        />
      ) : panel === 'story' ? (
        <>
          {ending && (
            <h2 className="isle-ending">
              {t('Finale · The fleet comes home', '终章 · 船队归港')}
            </h2>
          )}
          <div className="isle-story">{reward && <Sprite id={reward} />}</div>
          <p className="text-lg leading-relaxed">{result}</p>
          {ending && (
            <p className="isle-ending-stats">
              {t('Day', '第')} {s.day}
              {t('', ' 天')} · {t('Seven lights lit', '七盏灯全部点亮')}
              {!fieldTest &&
                ' · ' + t('Answered right', '答对') + ' ' + s.right}
              <br />
              {t(
                'The island stays open. Keep building, fishing and practising.',
                '岛屿会一直在这里。可以继续建造、钓鱼和练习。',
              )}
            </p>
          )}
          <button
            className={main}
            onClick={() => {
              close();
              report('');
              end(false);
            }}
          >
            {t('Explore', '继续探索')}
          </button>
        </>
      ) : panel === 'reset' ? (
        <button
          className={main}
          onClick={() => {
            remember([]);
            live.current.snow = freshSnow();
            foldGuide(false);
            live.current.minutes = 360;
            live.current.pos = undefined;
            save({
              ...start(),
              subjects: pool,
              units: s.units,
              fileName: s.fileName,
              difficulty: s.difficulty ?? 1,
            });
            read(true);
            track('');
            report('');
            close();
          }}
        >
          {t('Erase this course save', '确认清除此课程存档')}
        </button>
      ) : panel.startsWith('mark:') ? (
        <IslandLandmark
          s={s}
          id={panel.slice(5)}
          season={season.season}
          minutes={live.current.minutes}
          rain={weather(s.day, s.climate) === 2}
          night={live.current.minutes >= daylight(720, season.season).dusk}
          items={items}
          save={save}
          notice={notice}
          rest={(m) => {
            live.current.minutes = Math.min(1380, live.current.minutes + m);
            save(latest.current);
          }}
        />
      ) : panel === 'bag' ? (
        <IslandBag s={s} jobs={jobs} story={story} items={items} />
      ) : panel === 'farm-shop' && farm ? (
        <SeedShop
          farm={farm}
          gold={s.bag.gold ?? 0}
          season={season.season}
          buy={(next, cost) => {
            const v = latest.current;
            cue('coin');
            save({
              ...v,
              farm: next,
              bag: { ...v.bag, gold: (v.bag.gold ?? 0) - cost },
            });
          }}
        />
      ) : panel === 'farm-bin' && farm ? (
        <ShippingBin
          farm={farm}
          put={(next) => {
            cue('pick');
            save({ ...latest.current, farm: next });
          }}
        />
      ) : panel === 'quest' ? (
        <>
          <h2>{t('Seven lights home', '七盏归航灯')}</h2>
          {has(s, 'study0') && (
            <p className="isle-telemetry">
              {t('Keeper’s chests', '守塔人宝箱')} ·{' '}
              {caches.filter((c) => has(s, c.key)).length}/3
            </p>
          )}
          {has(s, 'bottle') && (
            <>
              <p>
                {t('Turtle watch', '护龟小队')} ·{' '}
                {reef.filter((a) => has(s, a.id)).length}/{reef.length}
              </p>
              {reefQuest(t)
                .filter((j) => !has(s, j.id) && allowed(s, j))
                .map((j) => (
                  <button
                    className={btn}
                    key={j.id}
                    onClick={() => {
                      close();
                      guideTo(j.id);
                    }}
                  >
                    {j.name} →
                  </button>
                ))}
            </>
          )}
          {has(s, 'rescue') && (
            <p className="isle-telemetry">
              {t('Friendship with Ren', '与澄的好感度')} ·{' '}
              {['hello', 'share', 'mend', 'tune', 'promise']
                .map((k) => (has(s, k) ? '♥' : '♡'))
                .join(' ')}
            </p>
          )}
          {route.map(([id, name]) => (
            <button
              className={
                'isle-action block w-full text-left ' +
                (mission?.[0] === id ? 'important' : '')
              }
              key={id}
              disabled={has(s, id)}
              onClick={() => {
                track(id);
                close();
                scale(false);
                go((n) => n + 1);
              }}
            >
              {has(s, id) ? '✓ ' : '◇ '}
              {name}
            </button>
          ))}
          {Object.entries(subtitles)
            .filter(([id]) => id === 'intro' || id === 'beach' || has(s, id))
            .map(([id, line]) => (
              <p key={id}>{line}</p>
            ))}
        </>
      ) : panel === 'design' ? (
        <Catalog count={s.designs?.length || 0} choose={decorate} />
      ) : panel === 'style' ? (
        <>
          <h2>{t('My island', '我的岛屿')}</h2>
          <Wardrobe
            style={s.style || {}}
            save={(style) => save({ ...s, style })}
          />
          <button className={btn} onClick={() => show('help')}>
            ← {t('Back to settings', '返回设置')}
          </button>
        </>
      ) : panel === 'help' ? (
        <>
          <h2>{maps[s.map]}</h2>
          <div className="flex flex-wrap gap-2">
            <input
              className="isle-action min-w-0 flex-1"
              maxLength={28}
              aria-label={t('Save name', '存档名称')}
              placeholder={t('Save name', '存档名称')}
              value={saveName}
              onChange={(e) => {
                nameSave(e.target.value);
                confirmSave('');
              }}
            />
            <button className={main} onClick={snapshot}>
              {t('Save a copy', '另存一份')}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className={btn}
              onClick={() => {
                save({ ...s, fileName: saveName.trim() || s.fileName });
                confirmSave(t('Progress saved', '进度已保存') + ' ✓');
              }}
            >
              {t('Save now', '立即存档')}
            </button>
            <button className={btn} onClick={exportSave}>
              {t('Export save', '导出存档')}
            </button>
            {!fieldTest && (
              <button className={btn} onClick={() => show('study')}>
                {t('Study desk', '学习台')}
              </button>
            )}
            {fieldTest && !s.map && (
              <button
                className={btn}
                onClick={() => {
                  close();
                  climb((n) => n + 1);
                }}
              >
                {t('Walk to the ridge', '走到山顶试跳')}
              </button>
            )}
          </div>
          {!error && stored && <p role="status">{stored}</p>}
          <p>
            {t('Day', '第')} {s.day}
            {t('', ' 天')} · {sky[weather(s.day, s.climate)]}
            {!fieldTest &&
              ' · ' +
                t('Answered right', '答对') +
                ' ' +
                s.right +
                '/' +
                s.attempts}
          </p>
          <div className="flex flex-wrap gap-2">
            <button className={main} onClick={() => show('style')}>
              {t('My island', '我的岛屿')}
            </button>
            <button
              className={btn}
              onClick={() => {
                close();
                scale(false);
                compose(true);
              }}
            >
              {t('Photo mode', '拍照模式')}
            </button>
            {s.map < 2 && has(s, 'kit') && (
              <button className={btn} onClick={() => show('design')}>
                {t('Decorate', '布置')}
              </button>
            )}
          </div>
          {!fieldTest && (
            <p>
              {pool.map((i) => subjects(t)[i]).join(' · ')} ·{' '}
              {levels(t)[s.difficulty ?? 1]}
            </p>
          )}
          {s.day <= 2 && (
            <button
              className={btn}
              onClick={() => {
                save({ ...s, guideGone: !s.guideGone });
                foldGuide(false);
              }}
            >
              {s.guideGone
                ? t('Show guide', '展开小助手')
                : t('Dismiss Dr. Owler', '让欧鸮博士离开')}
            </button>
          )}
          <label className="block">
            {t('Season preview', '季节预览')}{' '}
            <select
              className={btn}
              value={preview}
              onChange={(e) => {
                previewDate(+e.target.value);
                if (focus.startsWith('season-')) track('');
              }}
            >
              {dates(t).map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <button
            className={btn}
            onClick={() => {
              close();
              read(true);
            }}
          >
            {t('Replay prologue', '重看序章')}
          </button>
          <button
            className={btn}
            onClick={() => {
              save(s);
              back();
            }}
          >
            ← {t('Course selection', '返回选课')}
          </button>
          <button
            className="block underline text-sm"
            onClick={() => show('reset')}
          >
            {t('Restart', '重新开始')}
          </button>
        </>
      ) : panel === 'journal' ? (
        <>
          <h2>
            {filter === 3 ? t('Math trails', '数学探索') : t('Journal', '日志')}{' '}
            ·{' '}
            {filter === 3
              ? s.right + '/' + s.attempts
              : s.done.length +
                '/' +
                (base.jobs.length + 100 + caches.length + reef.length)}
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              t('All', '全部'),
              t('New', '未完成'),
              t('Island life', '岛上生活'),
              t('Math trails', '数学探索'),
              t('Skill games', '技巧挑战'),
              t('Seasonal errands', '四季支线'),
            ].map((text, i) =>
              fieldTest && (i === 3 || i === 4) ? null : (
                <button
                  className={i === filter ? main : btn}
                  key={i}
                  onClick={() => changeFilter(i)}
                >
                  {text}
                </button>
              ),
            )}
          </div>
          {filter === 5 && (
            <div className="space-y-2">
              <p>
                {!has(s, 'bottle')
                  ? t('Solve to unlock the bottle', '解开漂流瓶密码')
                  : t(
                      'Stay outdoors to see the landscape change.',
                      '在岛上活动一会儿，留意周围的变化。',
                    )}
              </p>
              {sites.map((_, i) => {
                const depth = coverAt(s, season.season, i),
                  phase = phaseAt(s, season.season, i);
                return (
                  <div
                    key={i}
                    className="flex gap-2 items-center justify-between text-sm"
                  >
                    <span>
                      {spots['field' + i].name} ·{' '}
                      {phase > 0 && phase % 5 === 0 ? '✓ ' : ''}
                      {phase % 5}/5
                    </span>
                    <progress
                      className="w-1/4"
                      max={12}
                      value={depth}
                      aria-label={fieldNames(t)[season.season]}
                    />
                    <span>
                      {(phase % 5 > 0 || depth >= threshold(i)) &&
                      has(s, 'bottle')
                        ? t('Ready', '可接取')
                        : fieldNames(t)[season.season] +
                          ' ' +
                          Math.min(depth, threshold(i)) +
                          '/' +
                          threshold(i)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {filter === 3 && queue.length > 0 && (
            <button
              className={main}
              onClick={() => {
                revise(true);
                pick({
                  ...jobs[0],
                  id: 'review',
                  name: t('Review mistakes', '复习错题'),
                  topic: queue[0].topic,
                  field: queue[0].field,
                });
              }}
            >
              {t('Review mistakes', '复习错题')} · {queue.length}
            </button>
          )}
          {avail
            .slice()
            .sort((a, b) =>
              filter === 3
                ? Number(b.id.startsWith('study')) -
                  Number(a.id.startsWith('study'))
                : 0,
            )
            .filter((j) =>
              filter === 1
                ? !has(s, j.id)
                : filter === 2
                  ? j.motion && !j.id.startsWith('study')
                  : filter === 3
                    ? j.topic >= 0
                    : filter === 4
                      ? j.trial !== undefined
                      : filter === 5
                        ? !!j.seasonal
                        : true,
            )
            .map((j) => (
              <button
                key={j.id}
                className={btn + ' block w-full text-left'}
                onClick={() => {
                  track(j.id);
                  scale(false);
                  close();
                  go((n) => n + 1);
                }}
              >
                {has(s, j.id) ? '✓ ' : '◇ '}
                {j.name} · {spots[j.spot].name}
                <br />
                {list(j.cost)} {list(j.gain) && ' → ' + list(j.gain)}
              </button>
            ))}
          {filter === 0 &&
            Object.entries(story)
              .filter(([id]) => has(s, id))
              .map(([id, line]) => <p key={id}>{line}</p>)}
        </>
      ) : (
        loc && (
          <>
            <h2 className="font-bold">{loc.name}</h2>
            {panel === 'home' && !has(s, 'house') && (
              <button
                className={btn}
                onClick={() => {
                  save({ ...s, cabinSite: s.cabinSite ? 0 : 1 });
                  close();
                  guideTo('house');
                }}
              >
                ⇄ {t('Try the other homesite', '换另一处宅地')}
              </button>
            )}
            {['winch', 'returnCable'].includes(panel) && has(s, 'cable') && (
              <button
                className={main}
                onClick={() => {
                  close();
                  zip((n) => n + 1);
                }}
              >
                {t('Ride the cable', '搭乘滑索')} →
              </button>
            )}
            {passage(s, panel) && (
              <button
                className={main}
                disabled={panel === 'dock' && storm(s)}
                onClick={travel}
              >
                {panel === 'dock' && storm(s)
                  ? t('Port closed', '台风封港')
                  : '→ ' + maps[portals[panel]]}
              </button>
            )}
            {avail
              .filter((j) => j.spot === panel)
              .sort(
                (a, b) =>
                  Number(b.id === selected.id) - Number(a.id === selected.id),
              )
              .map((j) => (
                <button
                  key={j.id}
                  className={
                    btn +
                    ' w-full text-left' +
                    (selected.id === j.id ? ' isle-priority' : '')
                  }
                  disabled={!afford(s, j)}
                  onClick={() => choose(j)}
                >
                  <div className="isle-task-line">
                    <Sprite
                      id={
                        Object.keys(j.gain)[0] ||
                        Object.keys(j.cost)[0] ||
                        (j.id === 'bottle' ? 'bottle' : 'paper')
                      }
                    />
                    <b>
                      {j.id === selected.id ? '➤ ' : ''}
                      {j.name}
                      {j.topic >= 0 ? ' ∑' : ''}
                    </b>
                  </div>
                  {Number.isFinite(remaining(s, j.id)) && (
                    <small>
                      {t('Left today', '今日剩余')} ×{remaining(s, j.id)}
                    </small>
                  )}
                  <div className="text-xs">
                    {Object.entries(j.cost)
                      .map(
                        ([k, n]) => items[k] + ' ' + (s.bag[k] || 0) + '/' + n,
                      )
                      .join(' · ')}{' '}
                    {list(j.gain) && ' → ' + list(j.gain)}
                  </div>
                </button>
              ))}
            {jobs
              .filter((j) => j.spot === panel && !remaining(s, j.id))
              .map((j) => (
                <small className="block p-2" key={j.id}>
                  {j.name} · {t('Back at dawn', '明早再来')}
                </small>
              ))}
          </>
        )
      )}
    </section>
  );
  const side = panel && !near;
  const guide = selected.name;
  const busy = !!action || destination !== null;
  const [upright, turn] = useState(() => matchMedia(portraitQuery).matches);
  useEffect(() => {
    const q = matchMedia(portraitQuery);
    function sync() {
      turn(q.matches);
      if (q.matches) stick.current = { x: 0, y: 0 };
    }
    q.addEventListener('change', sync);
    return () => q.removeEventListener('change', sync);
  }, []);
  const running =
    !upright && !busy && !comic && !panel && brush === null && !zoom;
  function timeLabel(minute: number) {
    return (
      String(Math.floor(minute / 60)).padStart(2, '0') +
      ':' +
      String(minute % 60).padStart(2, '0')
    );
  }
  const fraction = useRef(0);
  useEffect(() => {
    const persist = () => {
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            ...latest.current,
            minutes: live.current.minutes,
            playerPos: live.current.pos,
            snow: live.current.snow,
            savedAt: Date.now(),
          }),
        );
      } catch {
        warn(true);
      }
    };
    if (!running) {
      persist();
      return;
    }
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now(),
        elapsed = now - last;
      last = now;
      if (document.hidden) return;
      fraction.current += Math.min(1000, elapsed);
      if (fraction.current < 2000) return;
      fraction.current -= 2000;
      const current = ++live.current.minutes;
      if (current % 60 === 0) save(timed(latest.current, current));
      else if (current % 5 === 0) persist();
      if (clock.current)
        clock.current.textContent = timeLabel(live.current.minutes);
    }, 100);
    const hide = () => {
      last = performance.now();
      if (document.hidden) persist();
    };
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', hide);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', persist);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [running, key, save]);
  useEffect(() => {
    if (!running) {
      stick.current = { x: 0, y: 0 };
      return;
    }
    let beat = 0;
    const id = setInterval(() => {
      if (!document.hidden)
        shoreSound(
          beat++,
          s.map === 2 || (!s.map && live.current.pos?.y > 175),
        );
    }, 1050);
    return () => clearInterval(id);
  }, [running, s.map]);
  // Background music follows the place, the hour, the weather and the season.
  const rough = storm(s);
  const wx = weather(s.day, s.climate);
  useEffect(() => {
    const tune = () => {
      const minutes = live.current.minutes,
        dusk = daylight(720, season.season).dusk;
      const dark = minutes < 330 || minutes >= dusk,
        outside = s.map === 0 || s.map === 2,
        winter = season.season === 3;
      setMusic(
        pickTrack({
          map: s.map,
          minutes,
          dusk,
          storm: rough,
          season: season.season,
        }),
      );
      // The island's own sounds: birds by day, crickets on warm nights,
      // wind in winter and storms, rain on wet days, drips in the cave.
      setAmbience({
        birds: s.map === 0 && !dark && !winter && wx !== 2,
        crickets:
          s.map === 0 &&
          dark &&
          (season.season === 1 || season.season === 2) &&
          wx === 0,
        wind: !outside
          ? 0
          : wx === 2
            ? 1
            : winter
              ? 0.5
              : s.map === 2
                ? 0.35
                : 0,
        rain: outside && wx >= 1 && !winter ? (wx === 2 ? 1 : 0.6) : 0,
        drips: s.map === 3,
        fire: s.map === 1,
      });
    };
    tune();
    const id = setInterval(tune, 3000);
    return () => clearInterval(id);
  }, [s.map, rough, season.season, wx]);
  useEffect(
    () => () => {
      setMusic(null);
      setAmbience({});
    },
    [],
  );
  // A new morning gets its own little jingle and a fresh start of the song.
  const dayHeard = useRef(s.day);
  useEffect(() => {
    if (dayHeard.current === s.day) return;
    dayHeard.current = s.day;
    cue('morning');
    restartMusic();
  }, [s.day]);
  // Panels pop open and shut; story lines arrive with a soft blip.
  const opened = useRef(panel);
  useEffect(() => {
    if (!!panel !== !!opened.current) cue(panel ? 'open' : 'close');
    opened.current = panel;
  }, [panel]);
  useEffect(() => {
    if (caption) cue('caption');
  }, [caption]);
  useEffect(() => {
    if (fold || comic || caption) return;
    const id = setTimeout(() => foldGuide(true), 5200);
    return () => clearTimeout(id);
  }, [fold, comic, caption]);
  useEffect(() => {
    if (!result || panel || brush !== null) return;
    const h = setTimeout(() => report(''), 4300);
    return () => clearTimeout(h);
  }, [result, panel, brush]);
  const outdoors =
    !upright && !s.map && !busy && !panel && !comic && brush === null && !zoom;
  useEffect(() => {
    if (!outdoors) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const before = latest.current;
      const after = accumulate(before, season.season);
      if (after !== before) save(after);
    }, 6000);
    return () => clearInterval(id);
  }, [outdoors, season.season, save]);
  const availableFields = avail.filter((j) => j.seasonal);
  const urgent =
    availableFields.find((j) => j.id === focus) ||
    availableFields.sort(
      (a, b) =>
        coverAt(s, season.season, b.seasonal.zone % 5) -
        coverAt(s, season.season, a.seasonal.zone % 5),
    )[0];
  const mainJob = pathTo(mission?.[0], jobs, avail, s) || next;
  const depth = Math.max(...sites.map((_, i) => coverAt(s, season.season, i)));
  function guideTo(id: string) {
    track(id);
    go((n) => n + 1);
  }
  const fullName = large
    ? t('Leave full screen', '退出全屏')
    : t('Full screen', '全屏');
  function steer(e: React.PointerEvent<HTMLButtonElement>) {
    const b = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2;
    const d = Math.hypot(x, y),
      r = Math.max(b.width * 0.35, d);
    stick.current = d < 6 ? { x: 0, y: 0 } : { x: x / r, y: y / r };
    e.currentTarget.style.setProperty('--dx', stick.current.x * 30 + 'px');
    e.currentTarget.style.setProperty('--dy', stick.current.y * 30 + 'px');
  }
  const goalName = t('Walk to goal', '走向目标');
  return (
    <div
      ref={root}
      className={'isle-game isle-cinema ' + (large ? 'immersive' : '')}
      data-busy={busy}
      data-subtitles={false}
    >
      {upright && (
        <section className="isle-rotate-gate" role="dialog" aria-modal="true">
          <Maximize size={42} />
          <h2>{t('Turn your phone sideways', '请将手机横过来')}</h2>
          <p>
            {t(
              'Play resumes in landscape. Unlock rotation if needed.',
              '横屏后自动继续。如果画面没有转动，请关闭竖屏锁定。',
            )}
          </p>
          <button className={main} onClick={toggleScreen}>
            {fullName}
          </button>
          <button
            className={btn}
            onClick={() => {
              save(s);
              back();
            }}
          >
            {t('Return to courses', '返回选课')}
          </button>
        </section>
      )}
      {comic && !upright && (
        <IslandIntro
          progress={s.intro ? 0 : s.page || 0}
          bookmark={(page) => {
            if (!s.intro) save({ ...s, page });
          }}
          hero={s.style?.hero?.trim() || t('Kai', '岚')}
          finish={() => {
            read(false);
            save({ ...s, page: 0, intro: true });
            say(subtitles.intro);
          }}
        />
      )}
      <div
        aria-hidden={upright || undefined}
        className={'isle-layout ' + (side ? 'reading' : '')}
      >
        <div className="isle-board">
          <IslandView
            s={s}
            live={live}
            season={season}
            walk={walk}
            stick={stick}
            useKey={useKey}
            hike={hike}
            ride={ride}
            edit={
              brush === null
                ? undefined
                : (x, y, valid) => {
                    const before = s.designs || [];
                    const after = place(before, brush, s.map, x, y);
                    if (brush < 0 && before.length === after.length)
                      return report(t('No decoration here', '这里没有摆件'));
                    if (brush >= 0 && before.length >= 150)
                      return report(
                        t('Decoration limit reached', '摆件已放满'),
                      );
                    if (brush >= 0 && (!valid || after === before))
                      return report(
                        t(
                          'Use open ground away from water, trees and markers.',
                          '请选空地，避开水面、树和路标。',
                        ),
                      );
                    remember([...history.slice(-19), before]);
                    save({ ...s, designs: after });
                    report('');
                  }
            }
            spots={spots}
            forage={(i) => {
              const v = latest.current,
                f = forageSpots[i];
              const got = v.forage?.day === v.day ? v.forage.got : [];
              if (!f || got.includes(i)) return;
              const k = forageItem(f[2], season.season);
              save({
                ...v,
                bag: { ...v.bag, [k]: (v.bag[k] ?? 0) + 1 },
                forage: { day: v.day, got: [...got, i] },
              });
              cue('loot');
              notice(t('Found ', '捡到 ') + items[k] + ' ×1');
            }}
            visit={(id) => {
              cue('open');
              show('mark:' + id);
            }}
            farmUse={farm ? farmUse : undefined}
            farmTool={!!hand}
            farmOpen={(what) => {
              cue('open');
              show(what === 'bin' ? 'farm-bin' : 'farm-shop');
            }}
            discover={(id) => {
              const v = latest.current,
                l = landmarks.find((m) => m.id === id);
              if (!l || v.found?.includes(id)) return;
              save({ ...v, found: [...(v.found ?? []), id] });
              cue('page');
              notice(
                t('Discovered: ', '发现：') +
                  t(...l.name) +
                  ' · ' +
                  t(...l.line),
              );
            }}
            photo={photo}
            pins={photo ? [] : pins}
            goal={photo ? '' : goal}
            open={(id) => {
              if (
                id === selected.spot &&
                ['fiber', 'flint', 'branch', 'shell'].includes(selected.id) &&
                afford(s, selected)
              ) {
                show(id);
                say('');
                foldGuide(true);
                choose(selected);
                return;
              }
              if (id === 'beach' && !has(s, 'bottle')) {
                const bottle = avail.find((j) => j.id === 'bottle');
                if (bottle) {
                  show(id);
                  say('');
                  foldGuide(true);
                  choose(bottle);
                  return;
                }
              }

              show(id);
            }}
            paused={upright || !!side || comic}
            current={near ? panel : ''}
            choices={near ? content : null}
            zoom={zoom}
            action={action}
            stations={stations}
            transition={destination !== null}
            settle={() => {
              if (action) {
                commit(action);
                animate(null);
              }
              if (destination !== null) {
                save({ ...s, map: destination });
                depart(null);
                report(maps[destination]);
              }
            }}
          />
          <div
            className="isle-hud"
            hidden={photo || !!panel || busy || comic || brush !== null}
          >
            <div className="isle-clock">
              {weather(s.day, s.climate) === 2 ? (
                <Wind />
              ) : weather(s.day, s.climate) === 1 ? (
                <CloudRain />
              ) : live.current.minutes >= daylight(720, season.season).dusk ? (
                <Moon />
              ) : (
                <Sun />
              )}
              <div title={sky[weather(s.day, s.climate)]}>
                {s.style?.name?.trim() && (
                  <small className="block truncate max-w-32">
                    {s.style.name}
                  </small>
                )}
                <b className="isle-date">
                  {
                    [
                      t('Spring', '春'),
                      t('Summer', '夏'),
                      t('Autumn', '秋'),
                      t('Winter', '冬'),
                    ][season.season]
                  }{' '}
                  · {t('Day', '第')} {s.day}
                  {t('', ' 天')}
                </b>
                <span className="isle-time" ref={clock}>
                  {timeLabel(live.current.minutes)}
                </span>
              </div>
              <span className="isle-purse" title={t('Gold', '金币')}>
                <Sprite id="gold" />
                {s.bag.gold || 0}
              </span>
            </div>
            <div className="isle-controls">
              {s.map < 2 && has(s, 'kit') && (
                <button
                  title={t('Decorate', '布置')}
                  onClick={() => show('design')}
                >
                  <Paintbrush />
                </button>
              )}
              <button
                title={t('Main quest', '主线任务')}
                onClick={() => show('quest')}
              >
                <Flag />
              </button>
              <button
                title={zoom ? t('Follow', '跟随') : t('Map', '全图')}
                onClick={() => scale(!zoom)}
              >
                {zoom ? <Navigation /> : <MapIcon />}
              </button>
              <button
                title={t('Settings', '设置')}
                onClick={() => {
                  close();
                  show('help');
                }}
              >
                <Settings />
              </button>
              <SoundToggle />
              <button
                title={
                  large ? fullName : t('Landscape full screen', '横屏全屏')
                }
                onClick={toggleScreen}
              >
                {large ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
          {!photo && !comic && !busy && brush === null && !zoom && !panel && (
            <div className="isle-agenda">
              <aside
                className="isle-tasks"
                aria-label={t('Task board', '任务板')}
                data-mini={!!s.compactBoard}
              >
                <div className="flex items-center justify-between">
                  <button
                    aria-expanded={!s.compactBoard}
                    title={
                      s.compactBoard
                        ? t('Task board', '任务板')
                        : t('Collapse tasks', '收起任务板')
                    }
                    onClick={() =>
                      save({ ...s, compactBoard: !s.compactBoard })
                    }
                  >
                    {(s.compactBoard ? '＋ ' : '− ') +
                      t('Task board', '任务板')}{' '}
                    <span>
                      {route.filter(([id]) => has(s, id)).length}/{route.length}
                    </span>
                  </button>
                  {!s.map && !s.compactBoard && (
                    <button
                      aria-label={t('Walk to the summit', '前往坡顶')}
                      title={t('Walk to the summit', '前往坡顶')}
                      onClick={() => climb((n) => n + 1)}
                    >
                      <Mountain size={17} />
                    </button>
                  )}
                </div>
                {!s.compactBoard && (
                  <>
                    <button
                      className="isle-next"
                      title={t('Track main story', '回到主线')}
                      onClick={() => guideTo('')}
                    >
                      <span>
                        {mission
                          ? t('Main story', '主线')
                          : t('Next step', '下一步')}
                      </span>{' '}
                      {mainJob.name} ›
                    </button>
                    <button
                      className="isle-errands"
                      onClick={() => {
                        changeFilter(5);
                        show('journal');
                      }}
                    >
                      {fieldNames(t)[season.season]}{' '}
                      <progress
                        value={depth}
                        max={12}
                        aria-label={t('Accumulation', '堆积进度')}
                      />
                      <span>
                        {t('Seasonal errands', '四季支线')}{' '}
                        {availableFields.length}
                      </span>
                    </button>
                    {urgent && (
                      <button
                        className="isle-next"
                        onClick={() => guideTo(urgent.id)}
                      >
                        <span>{spots[urgent.spot].name}</span> {urgent.name} ›
                      </button>
                    )}
                  </>
                )}
              </aside>
              {!fold && !caption && !s.guideGone && s.day <= 2 && (
                <aside className="isle-guide" data-mini={fold}>
                  <button
                    className="isle-bird"
                    aria-label={
                      fold
                        ? t('Show guide', '展开小助手')
                        : t('Take me there', '带我去')
                    }
                    onClick={() => (fold ? foldGuide(false) : go(walk + 1))}
                  >
                    <PixelOwl scale={2} />
                  </button>
                  {!fold && (
                    <>
                      <button
                        className="text-left"
                        onClick={() => go(walk + 1)}
                      >
                        <strong>{t('Dr. Owler', '欧鸮博士')}</strong>
                        <br />
                        {selected.seasonal
                          ? spots[goal].name + ' · ' + selected.name
                          : selected.id === 'bottle'
                            ? t(
                                'Tap a glowing object to walk to it.',
                                '点发光的物品，我带你过去。',
                              )
                            : (goal !== selected.spot
                                ? t('Go through here first', '先从这里出发')
                                : !has(s, 'house')
                                  ? t(
                                      'Gather the materials for your cabin. Next up',
                                      '先备齐小屋的材料。下一步',
                                    )
                                  : t(
                                      'Look for the seven beacons. Next up',
                                      '一起去找信标。下一步',
                                    )) +
                              ' → ' +
                              spots[goal].name +
                              ' · ' +
                              selected.name}
                      </button>
                      <button
                        className="self-start px-1"
                        title={t('Hide guide', '收起小助手')}
                        onClick={() => foldGuide(true)}
                      >
                        ×
                      </button>
                    </>
                  )}
                </aside>
              )}
            </div>
          )}
          {brush !== null && (
            <div className="isle-edit">
              <p role="status">
                {result ||
                  (brush < 0
                    ? t('Remove an ornament', '收回摆件')
                    : names(t)[brush] +
                      ' · ' +
                      t(
                        'Tap a clear spot to place it. Walk to reach other areas.',
                        '点击空地摆放。可用方向键移动。',
                      ))}
              </p>
              <div>
                <button
                  className={btn}
                  onClick={() => {
                    paint(null);
                    show('design');
                    report('');
                  }}
                >
                  {t('Choose another', '更换摆件')}
                </button>
                <button
                  className={btn}
                  disabled={!history.length}
                  onClick={() => {
                    save({ ...s, designs: history.at(-1) });
                    remember(history.slice(0, -1));
                    report('');
                  }}
                >
                  {t('Undo edit', '撤销操作')}
                </button>
                <button
                  className={main}
                  onClick={() => {
                    paint(null);
                    report('');
                  }}
                >
                  {t('Done decorating', '结束布置')}
                </button>
              </div>
            </div>
          )}
          {photo && (
            <div className="isle-dock isle-photo">
              <button onClick={postcard}>{t('Save photo', '保存照片')}</button>
              <button onClick={() => compose(false)}>
                {t('Return to game', '返回游戏')}
              </button>
            </div>
          )}
          {!photo && !panel && !busy && !comic && brush === null && (
            <div className="isle-dock">
              {!side && result && (
                <div key={result} className="isle-loot" role="status">
                  {reward && <Sprite id={reward} />}
                  {result}
                </div>
              )}
              <button
                className="objective"
                aria-label={goalName}
                title={goalName}
                onClick={() => {
                  close();
                  go((n) => n + 1);
                }}
              >
                <Navigation />
                <span>{guide}</span>
              </button>
              <div className="isle-hotbar">
                {farm &&
                  farmBelt.slice(0, 8).map((k) => (
                    <button
                      key={k}
                      className="isle-slot"
                      aria-pressed={hand === k}
                      title={farmName(k, t)}
                      aria-label={farmName(k, t)}
                      onClick={() => {
                        cue('tick');
                        hold(hand === k ? '' : k);
                      }}
                    >
                      <FarmSprite id={k} />
                      {farm.items[k] > 1 && <small>{farm.items[k]}</small>}
                    </button>
                  ))}
                {Array.from(
                  { length: farm ? Math.max(0, 8 - farmBelt.length) : 8 },
                  (_, i) => {
                    const [k, n] =
                      Object.entries(s.bag).filter(
                        ([k, n]) => n > 0 && k !== 'gold' && items[k],
                      )[i] ?? [];
                    return (
                      <button
                        key={i}
                        className="isle-slot"
                        disabled={!k}
                        title={k ? items[k] + ' ×' + n : t('Empty', '空')}
                        aria-label={k ? items[k] + ' ×' + n : t('Empty', '空')}
                        onClick={() => {
                          close();
                          show('bag');
                        }}
                      >
                        {k && <Sprite id={k} />}
                        {k && n > 1 && <small>{n}</small>}
                      </button>
                    );
                  },
                )}
                <i className="isle-sep" aria-hidden="true" />
                {!fieldTest && (
                  <button
                    title={t('Study desk', '学习台')}
                    onClick={() => show('study')}
                  >
                    <GraduationCap />
                  </button>
                )}
                <button
                  title={t('Bag', '背包')}
                  aria-pressed={panel === 'bag'}
                  onClick={() => {
                    close();
                    if (panel !== 'bag') show('bag');
                  }}
                >
                  <Backpack />
                </button>
                <button
                  title={t('Journal', '日志')}
                  aria-pressed={panel === 'journal'}
                  onClick={() => {
                    close();
                    changeFilter(1);
                    if (panel !== 'journal') show('journal');
                  }}
                >
                  <BookOpen />
                </button>
              </div>
            </div>
          )}
          {!photo && running && (
            <div className="isle-touch">
              <button
                className="isle-stick"
                aria-label={t('Move', '移动')}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  steer(e);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) steer(e);
                }}
                onLostPointerCapture={(e) => {
                  stick.current = { x: 0, y: 0 };
                  e.currentTarget.style.removeProperty('--dx');
                  e.currentTarget.style.removeProperty('--dy');
                }}
              >
                <i />
              </button>
              <button
                className="isle-use"
                aria-label={t('Interact', '互动')}
                onClick={() => interactNow((v) => v + 1)}
              >
                <Hand />
              </button>
            </div>
          )}
          {!photo && !panel && (arrival || landscape) && (
            <span className="isle-arrival" role="status">
              {landscape ? (
                <>
                  <RotateCw size={17} />
                  {t('Turn your device sideways', '请将设备横过来')}
                </>
              ) : (
                arrival
              )}
            </span>
          )}
          {busy && (
            <div className="isle-progress">
              <i
                key={action?.id}
                style={{ animationDuration: duration(action) + 'ms' }}
              />
            </div>
          )}
        </div>
        {side && content}
        {!photo && !panel && !comic && caption && (
          <button
            className="isle-caption"
            aria-live="polite"
            onClick={() => say('')}
          >
            {caption} ›
          </button>
        )}
      </div>
      {error && (
        <p className="isle-arrival" role="alert">
          {t('Save failed', '存档失败')}
        </p>
      )}
    </div>
  );
}

function FieldSkill({ task, win }: { task: Job; win: () => void }) {
  const { t } = useLanguage();
  const [tick, move] = useState(0),
    [miss, report] = useState(false);
  const hunt = task.id === 'hunt',
    axe = task.id === 'chop';
  useEffect(() => {
    let f = 0;
    const speed = hunt ? 590 : axe ? 480 : 660;
    function frame(now: number) {
      move(50 + 45 * Math.sin(now / speed));
      f = requestAnimationFrame(frame);
    }
    f = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(f);
  }, [axe, hunt]);
  const x = tick * 2.4;
  return (
    <>
      <p>
        {hunt
          ? t(
              'Track the prey. Catch in the gold zone.',
              '瞄准足迹，在金色区按下捕获。',
            )
          : axe
            ? t('Swing inside the gold zone.', '对准金色区挥斧。')
            : t(
                'Reel in when the float enters gold.',
                '鱼漂进入金色区时收线。',
              )}
      </p>
      <svg
        viewBox="0 0 240 82"
        className="w-full rounded-xl"
        shapeRendering="crispEdges"
      >
        <rect
          width="240"
          height="82"
          fill={hunt || axe ? 'var(--island-pine)' : 'var(--island-sea)'}
        />
        {hunt || axe ? (
          <>
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                fill="var(--island-leaf)"
                d={`M${i * 22} ${(i % 3) * 8}l-14 36h28z`}
              />
            ))}
            <path fill="var(--island-leaf)" d="M0 52H240V82H0Z" />
          </>
        ) : (
          Array.from({ length: 28 }, (_, i) => (
            <rect
              key={i}
              x={(i * 47) % 240}
              y={(i * 17) % 80}
              width={3 + (i % 9)}
              height={1}
              fill="var(--island-foam)"
            />
          ))
        )}
        <rect
          x="74"
          width="92"
          height="82"
          fill="var(--island-gold)"
          opacity=".35"
        />
        <path
          d="M74 0V82M166 0V82"
          stroke="var(--island-gold)"
          strokeWidth="2"
        />
        {hunt ? (
          <g
            transform={`translate(${x},${51 - Math.abs(Math.sin(x / 12)) * 8})`}
            fill="var(--island-foam)"
          >
            <path d="M-11 0V-7H-7V-11H3V-22H6V-14H10V-22H13V-6H8V0Z" />
            <rect
              x="9"
              y="-11"
              width="2"
              height="2"
              fill="var(--island-pine)"
            />
          </g>
        ) : axe ? (
          <>
            <path d="M20 42h200v25H20z" fill="var(--island-bark)" />
            <path d="M23 47H218M33 57H180" stroke="var(--island-gold)" />
            <g transform={`translate(${x} 40)`}>
              <path
                d="M0 0L-14 -30"
                stroke="var(--island-bark)"
                strokeWidth="5"
              />
              <path
                d="M-8 -19L6 -28L13 -15L-4 -12Z"
                fill="var(--island-foam)"
              />
            </g>
          </>
        ) : (
          <>
            <path
              d={`M2 2Q${x} 10 ${x} 41`}
              fill="none"
              stroke="var(--island-foam)"
            />
            <rect
              x={x - 3}
              y="32"
              width="7"
              height="14"
              fill="var(--island-foam)"
            />
            <rect
              x={x - 3}
              y="32"
              width="7"
              height="7"
              fill="var(--island-red)"
            />
            <path
              transform={`translate(${x} 58)`}
              d="M-10 0L-4 -5H5L9 -1L15 -6V6L9 1L5 5H-4Z"
              fill="var(--island-gold)"
            />
          </>
        )}
      </svg>
      <button
        className={main + ' w-full'}
        onClick={() => (Math.abs(tick - 50) <= 19 ? win() : report(true))}
      >
        {hunt
          ? t('Catch', '捕获')
          : axe
            ? t('Swing', '挥斧')
            : t('Reel in', '收线')}
      </button>
      {miss && <p>{t('Missed, try again', '错过了，再试一次')}</p>}
    </>
  );
}

const emptyBank: IslandCard[] = [];
function newKey() {
  return prefix + Date.now() + '-' + Math.floor(Math.random() * 1e6);
}
export function IslandStart({
  original = emptyBank,
  loadReview,
  loadLive,
  connectionKey = 'isle-asked-for-review',
}: {
  connectionKey?: string;
  original?: IslandCard[];
  loadLive?: () => Promise<IslandCard[]>;
  loadReview?: () => Promise<IslandCard[]>;
}) {
  const { t, language, setLanguage } = useLanguage();
  const [sel, select] = useState<Selection>({ 0: [1] }),
    [level, choose] = useState(1);
  const [extras, install] = useState<IslandCard[]>([]),
    [message, info] = useState('');
  const cards = useMemo(
    () => [...islandBank(t), ...original, ...extras],
    [t, extras, original],
  );
  const [play, enter] = useState<{ id: string; data: IslandSave } | null>(
    () => {
      try {
        const id = localStorage.getItem(recentKey);
        if (!id?.startsWith(prefix) || !validSlot(id)) return null;
        const data = loadIsland(localStorage.getItem(id));
        if (available(cards, data.units, data.difficulty)) return { data, id };
      } catch {
        /* Keep the file picker usable if storage is unavailable. */
      }
      return null;
    },
  );
  const [loading, busy] = useState(false);
  const requested = useRef(false);
  useEffect(() => {
    if (!loadReview || requested.current || play) return;
    try {
      const id = localStorage.getItem(recentKey);
      if (!id?.startsWith('infinity-shore-v5-')) return;
      const data = loadIsland(localStorage.getItem(id));
      if (
        !data.subjects.includes(1) ||
        !['yes', 'live'].includes(sessionStorage.getItem(connectionKey))
      )
        return;
      requested.current = true;
      const restore = async () => {
        try {
          const previous = await (sessionStorage.getItem(connectionKey) ===
          'live'
            ? loadLive()
            : loadReview());
          install(previous);
          if (
            available(
              previous.concat(islandBank(t)),
              data.units,
              data.difficulty,
            ) &&
            localStorage.getItem(recentKey) === id
          )
            enter({ data, id });
        } catch {
          /* Keep the manual file picker if review access has expired. */
        }
      };
      void restore();
    } catch {
      /* Local storage may be unavailable. */
    }
  }, [connectionKey, loadLive, loadReview, play, t]);
  async function connect(live = false) {
    busy(true);
    try {
      const questions = await (live ? loadLive() : loadReview());
      install(questions);
      try {
        sessionStorage.setItem(connectionKey, live ? 'live' : 'yes');
      } catch {
        /* Optional for reload. */
      }
      const first = questions.find((q) => q.level === level) ?? questions[0];
      if (first) {
        choose(first.level);
        select((prev) =>
          prev[0] && prev[1]
            ? { ...prev, 1: [first.unit] }
            : { 1: [first.unit] },
        );
      }
      info(
        questions.length
          ? live
            ? t('Live units loaded', '已连接实时单元') +
              ' · ' +
              questions.length / 3
            : t('Site questions ready', '已载入站内原题') +
              ' · ' +
              questions.length
          : t('No completed questions yet.', '暂无可用的已答题。'),
      );
    } catch {
      info(
        t(
          'Sign in to O2I to load your recent practice.',
          '请先登录 O2I 再读取最近练习。',
        ),
      );
    } finally {
      busy(false);
    }
  }
  const labels = courseUnits(t),
    names = subjects(t);
  const slots = (() => {
    const list: { id: string; data: IslandSave; legacy: boolean }[] = [];
    if (play) return list;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const id = localStorage.key(i);
        if (!validSlot(id)) continue;
        try {
          const data: IslandSave = JSON.parse(localStorage.getItem(id));
          if (
            !Array.isArray(data.done) ||
            !data.bag ||
            ![0, 1, 2, 3].includes(data.map) ||
            !Number.isFinite(data.day)
          )
            continue;
          const legacy = !id.includes('-v5-');
          if (legacy) {
            const pool = (data.subjects ?? [Number(id.split('-')[3])]).filter(
              (n) => n >= 0 && n < 3,
            );
            data.subjects = pool.length ? pool : [0];
            data.units = Object.fromEntries(
              data.subjects.map((i) => [i, labels[i].map((_, j) => j + 1)]),
            );
            data.review = [];
            data.difficulty ??= 1;
          }
          if (
            !data.units ||
            !Array.isArray(data.subjects) ||
            !data.subjects.length ||
            !data.subjects.every(
              (n) =>
                labels[n] &&
                Array.isArray(data.units[n]) &&
                data.units[n].length,
            )
          )
            continue;
          if (legacy && data.done.includes('house'))
            data.done = [...new Set([...data.done, 'cable', 'kit'])];
          list.push({ id, data, legacy });
        } catch {
          continue;
        }
      }
    } catch {
      return [];
    }
    return list.sort((a, b) => (b.data.savedAt || 0) - (a.data.savedAt || 0));
  })();
  const launch = (data: IslandSave, id = newKey()) => {
    const merged = combined(data.units);
    data = {
      ...data,
      units: merged,
      subjects: Object.keys(merged).map(Number),
    };
    if (fieldTest)
      data = {
        ...data,
        units: { 0: [1] },
        subjects: [0],
        review: [],
        record: {},
        right: 0,
        attempts: 0,
      };
    if (!available(cards, data.units, data.difficulty)) {
      info(
        t(
          'Load the missing site units to continue.',
          '请先载入对应的站内单元原题。',
        ),
      );
      return;
    }
    enableIslandSound();
    enter({ data, id: id.endsWith('-0') ? newKey() : id });
  };
  const canPlay = available(cards, sel, level);
  const begin = () =>
    launch({
      ...start(),
      units: sel,
      subjects: Object.keys(sel).map(Number),
      difficulty: level,
    });
  function widescreen() {
    begin();
    void document.documentElement
      .requestFullscreen?.()
      .then(async () => {
        await (
          screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          }
        )?.lock?.('landscape');
      })
      .catch(() => {
        /* Native rotation is optional. The scene still fills the available viewport. */
      });
  }
  // The title plays the quiet night theme; the island picks its own tracks.
  useEffect(() => {
    if (!play) setMusic('title');
    return () => setMusic(null);
  }, [play]);
  return (
    <main className="mx-auto max-w-6xl p-3 sm:px-6">
      {play ? (
        <Island
          key={play.id}
          slot={play.id}
          course={play.data.subjects[0]}
          rank={play.data.difficulty}
          setup={play.data.subjects}
          bank={cards}
          initial={play.data}
          back={() => {
            try {
              localStorage.removeItem(recentKey);
            } catch {
              /* storage is optional */
            }
            if (document.fullscreenElement)
              void document.exitFullscreen().catch(() => {});
            enter(null);
          }}
        />
      ) : (
        <section className="isle-start">
          <Harbor />
          <nav className="isle-start-top">
            <Link to="/" className="isle-start-home">
              ← O2I
            </Link>
            <SoundToggle className="isle-start-sound" />
            <button
              className="isle-start-lang"
              title={t('Language', '语言')}
              onClick={() =>
                setLanguage(
                  language === 'zh' ? 'en' : language === 'en' ? 'es' : 'zh',
                )
              }
            >
              {language === 'zh' ? '中文' : language === 'en' ? 'EN' : 'ES'}
            </button>
          </nav>
          <div className="isle-pick">
            <p className="section-kicker">
              O2I ✦ {t('Seven lights home', '七盏归航灯')}
            </p>
            <h1 className="text-4xl font-bold">
              {t('Infinity Island', '无穷岛')}
            </h1>
            {slots.length > 0 && (
              <details className="isle-files">
                <summary>
                  {t('Load game', '读取存档')} · {slots.length}
                </summary>
                {slots.map(({ data, id, legacy }) => (
                  <button
                    key={id}
                    className="isle-action block text-left w-full"
                    onClick={() => launch(data, legacy ? newKey() : id)}
                  >
                    {data.fileName ||
                      data.style?.name ||
                      t('Autosave', '自动存档')}{' '}
                    · {t('Day', '天数')} {data.day} ·{' '}
                    {levels(t)[data.difficulty]} ·{' '}
                    {
                      data.done.filter((id) =>
                        chapters(t).some(([k]) => k === id),
                      ).length
                    }
                    /{chapters(t).length}
                    <small className="block">
                      {data.subjects
                        .map((n) => names[n] + ' ' + data.units[n].join('/'))
                        .join(' · ')}{' '}
                      {data.savedAt && new Date(data.savedAt).toLocaleString()}
                    </small>
                  </button>
                ))}
              </details>
            )}
            {fieldTest ? (
              <p className="isle-notes">
                {t(
                  'Field test · No quizzes. Separate saves.',
                  '探索测试版 · 免答题，独立存档。',
                )}
              </p>
            ) : (
              <>
                <h3>{t('Select courses and units', '选择科目和单元')}</h3>
                <Courses {...{ cards, sel, select, level, choose }}>
                  {loadLive && (
                    <>
                      <button
                        className={main}
                        disabled={loading}
                        onClick={() => connect(true)}
                      >
                        {t('Connect live O2I practice', '接入 O2I 实时题库')}
                      </button>
                      <small>
                        {t(
                          'Online answers appear in O2I Arena history. The site may offer the nearest level.',
                          '联网作答会进入 O2I 竞技场记录。缺题时网站会提供相邻难度。',
                        )}
                      </small>
                    </>
                  )}
                  {loadReview && (
                    <button
                      className={btn}
                      disabled={loading}
                      onClick={() => connect(false)}
                    >
                      {loading
                        ? t('Loading…', '加载中…')
                        : t(
                            'Use my O2I review questions',
                            '读取我的 O2I 已答原题',
                          )}
                    </button>
                  )}
                  <details className="text-sm">
                    <summary>
                      {t('Import O2I questions', '导入 O2I 原题')}
                    </summary>
                    <input
                      className="block w-full"
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const f = e.target.files[0];
                        if (!f) return;
                        try {
                          if (f.size > 12000000) throw Error();
                          const rows = readCards(
                            JSON.parse(await f.text()),
                          ).map((q) => ({ ...q, course: 1 }));
                          install(rows);
                          choose(rows[0].level);
                          select({ 1: [rows[0].unit] });
                          info(
                            t('Questions loaded', '已载入原题') +
                              ' · ' +
                              rows.length,
                          );
                        } catch {
                          info(
                            t(
                              'Check the course file format.',
                              '请检查课程文件格式。',
                            ),
                          );
                        }
                      }}
                    />
                  </details>
                </Courses>
              </>
            )}
            {message && <small role="status">{message}</small>}
            <button
              disabled={!canPlay}
              className="isle-confirm isle-begin"
              onClick={begin}
            >
              {t('New journey', '新旅程')} →
            </button>
            <button
              className="isle-action isle-phone-launch"
              disabled={!canPlay}
              onClick={widescreen}
            >
              <Maximize size={19} />
              {t('Start in landscape full screen', '横屏全屏开始')}
            </button>
            <label className="isle-import">
              {t('Import save', '导入存档')}
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files[0];
                  if (!f) return;
                  e.target.value = '';
                  try {
                    if (f.size > 2000000) throw Error();
                    launch(loadIsland(await f.text()));
                  } catch {
                    info(
                      t(
                        'Invalid save. Your existing saves are unchanged.',
                        '存档格式不正确，原有存档未改动。',
                      ),
                    );
                  }
                }}
              />
            </label>
            <small>O2I · OpenStax · Precalculus 2e · CC BY-NC-SA 4.0</small>
          </div>
        </section>
      )}
    </main>
  );
}
