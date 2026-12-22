import type { IslandSave, Job, Spot } from './island';
import type { Translate } from './islandQuestions';
import { inLake } from './islandLayout.ts';

// The island's high ground: two continuous tiers of plateau across the
// north, built on the 16-pixel tile grid. Each tier is a run of segments
// [x0, x1, top]; ground north of `top` is high, and the rock face fills the
// CLIFF pixels below it. Steps changes in `top` make straight edges with
// inner and outer corners. Walking, route-finding and the painter all read
// these same numbers, so what you see is what you can walk on.
export const TILE = 16;
export const CLIFF = 32;
type Segment = [number, number, number];
export const tiers: Segment[][] = [
  [
    [-1504, -896, -432],
    [-896, -640, -400],
    [-640, -384, -384],
    [-384, -160, -416],
    [-160, -16, -400],
    [-16, 96, -304],
    [96, 336, -384],
    [336, 528, -368],
    [528, 768, -384],
    [768, 1056, -416],
    [1056, 1168, -448],
    [1168, 2032, -496],
  ],
  [
    [-96, 192, -704],
    [192, 640, -688],
    [640, 816, -720],
  ],
];
const stairColumns: [number, number][] = [
  [0, -576],
  [0, -272],
  [0, 224],
  [0, 640],
  [0, 992],
  [1, 400],
];
// Long runs jog in and out by a tile every few tiles, so no face runs dead
// straight; the runs either side of each flight of steps stay level.
const JOG = [0, 16, 0, -16, 16, 0, -16];
/** The top edge of tier k at column x, or -Infinity off the tier. */
export function edge(k: number, x: number) {
  for (const [x0, x1, top] of tiers[k])
    if (x >= x0 && x < x1) {
      if (x1 - x0 < 160 || x - x0 < 32 || x1 - x < 32) return top;
      if (stairColumns.some(([t, u]) => t === k && Math.abs(u - x) < 48))
        return top;
      const chunk = Math.floor((x - x0) / 48);
      return (
        top + JOG[(((chunk * 5 + k * 3 + Math.floor(x0 / 16)) % 7) + 7) % 7]
      );
    }
  return -Infinity;
}
// Two tiles wide, set into the face. `foot` and `top` are where a walker
// steps on and off.
export const stairWidth = 12;
export const stairs = stairColumns.map(([k, x]) => {
  const top = edge(k, x);
  return {
    tier: k,
    x,
    foot: { x, y: top + CLIFF + 6 },
    top: { x, y: top - 6 },
  };
});
type Pt = { x: number; y: number };
/** 0 on the lowland, 1 or 2 on the plateaus. */
export function levelAt(x: number, y: number) {
  let level = 0;
  for (let k = 0; k < tiers.length; k++)
    if (y < edge(k, x) + CLIFF) level = k + 1;
  return level;
}
/** The tier whose rock face covers (x, y), or -1. */
export function faceAt(x: number, y: number) {
  for (let k = tiers.length - 1; k >= 0; k--) {
    const top = edge(k, x);
    if (y >= top - 2 && y < top + CLIFF + 3) return k;
  }
  return -1;
}
export const onStairs = (p: Pt) =>
  stairs.some(
    (st) =>
      Math.abs(p.x - st.x) <= stairWidth &&
      p.y >= st.top.y - 2 &&
      p.y <= st.foot.y + 2,
  );
/** True where the high ground or its face meets (x, y) within `pad`. */
export const nearCliff = (x: number, y: number, pad = 0) => {
  for (let k = 0; k < tiers.length; k++)
    for (const u of [x - pad, x, x + pad]) {
      const top = edge(k, u);
      if (y >= top - 4 - pad && y < top + CLIFF + 6 + pad) return true;
    }
  return false;
};
/** The small lake on the lip above the waterfall. */
export const highPool = (x: number, y: number) =>
  ((x - 36) / 31) ** 2 + ((y + 326) / 10) ** 2 < 1;
export function standable(x: number, y: number) {
  if (inLake(x, y) || highPool(x, y)) return false;
  return faceAt(x, y) < 0 || onStairs({ x, y });
}
export function passable(a: Pt, b: Pt) {
  // Never trap someone an old save left on a rock face.
  if (!standable(a.x, a.y)) return true;
  if (!standable(b.x, b.y)) return false;
  return levelAt(a.x, a.y) === levelAt(b.x, b.y) || onStairs(a) || onStairs(b);
}
// Waypoints that climb or descend the steps between two points.
export function climb(a: Pt, b: Pt) {
  const from = levelAt(a.x, a.y),
    to = levelAt(b.x, b.y);
  if (from === to) return [];
  const legs: Pt[] = [];
  let at = a;
  const step = from < to ? 1 : -1;
  for (let level = from; level !== to; level += step) {
    const tier = step > 0 ? level : level - 1;
    const near = stairs
      .filter((st) => st.tier === tier)
      .reduce((u, v) =>
        Math.abs(v.x - at.x) + Math.abs(v.x - b.x) <
        Math.abs(u.x - at.x) + Math.abs(u.x - b.x)
          ? v
          : u,
      );
    const pair = step > 0 ? [near.foot, near.top] : [near.top, near.foot];
    legs.push(...pair);
    at = pair[1];
  }
  return legs.map((p) => ({ ...p }));
}
// Move a point that lands on a rock face to the ground just below it.
export function settle(p: Pt) {
  const k = faceAt(p.x, p.y);
  if (k < 0 || standable(p.x, p.y)) return p;
  return { x: p.x, y: edge(k, p.x) + CLIFF + 6 };
}
// The ground is drawn flat: high ground is a separate tier, not a slope, so
// nothing is lifted and a tap lands where it points.
export const elevation = (...at: number[]) => (at.length ? 0 : 0);
export const ground = (x: number, y: number) => (x === x ? y : y);
export const grade = (...at: number[]) => (at.length ? 0 : 0);
export const sites = [
  [264, 202],
  [132, 126],
  [181, 210],
  [337, 52],
  [401, 237],
];
export const keyOf = (season: number, zone: number) => season * 5 + zone;
export const zoneOf = (x: number, y: number) => {
  let nearest = 0,
    best = Infinity;
  sites.forEach(([u, v], i) => {
    const d = Math.hypot(x - u, y - v);
    if (d < best) {
      best = d;
      nearest = i;
    }
  });
  return nearest;
};
export function coverAt(s: IslandSave, season: number, zone: number) {
  return s.drift?.[keyOf(season, zone)] ?? 0;
}
export const threshold = (zone: number) => 3 + zone;
export const phaseAt = (s: IslandSave, season: number, i: number) =>
  s.care?.[keyOf(season, i)] ?? 0;
export function accumulate(
  s: IslandSave,
  season: number,
  count = 1,
): IslandSave {
  if (s.map !== 0) return s;
  const drift = { ...s.drift };
  let changed = false;
  for (let i = 0; i < sites.length; i++) {
    const key = keyOf(season, i),
      v = drift[key] || 0;
    if (v >= 12) continue;
    drift[key] = Math.min(12, v + count);
    changed = true;
  }
  return changed ? { ...s, drift } : s;
}
export function fieldSites(t: Translate): Record<string, Spot> {
  const titles = [
    t('Camp trail', '营地小径'),
    t('Pine path', '松间小路'),
    t('Pond bank', '池边'),
    t('Summit', '坡顶'),
    t('Landing', '登陆点'),
  ];
  return Object.fromEntries(
    sites.map(([x, y], i) => ['field' + i, { map: 0, x, y, name: titles[i] }]),
  );
}
export const fieldNames = (t: Translate) => [
  t('Petals', '落花'),
  t('Overgrowth', '野草'),
  t('Leaves', '落叶'),
  t('Snow', '积雪'),
];
export const entries = (t: Translate): [string, string, string, number][] => [
  [t('Brush petals off the path', '扫净花瓣小径'), 'flower', 'sweep', 20],
  [t('Rescue a buried sprout', '扶起嫩芽'), 'seed', 'pick', 6],
  [t('Space the seedlings', '测算苗间距'), 'herb', 'water', 22],
  [t('Gather cherry buds', '采樱花芽'), 'tea', 'pick', 23],
  [t('Hang a blossom garland', '挂上迎春花环'), 'gold', 'build', 26],
  [t('Free a nest from vines', '解开鸟巢藤蔓'), 'stick', 'sweep', 5],
  [t('Line the nest with moss', '铺苔护巢'), 'feather', 'pick', 7],
  [t('Weigh the eggs', '估算蛋重'), 'egg', 'lift', 43],
  [t('Feed the nestlings', '投喂幼鸟'), 'seed', 'throw', 80],
  [t('Open a flight corridor', '开辟试飞通道'), 'gold', 'build', 36],
  [t('Unblock the spring', '疏通泉眼'), 'water', 'sweep', 31],
  [t('Lift frogspawn to safety', '转移蛙卵'), 'worm', 'pick', 81],
  [t('Measure the shallows', '测浅滩水深'), 'reed', 'lift', 68],
  [t('Plant water lilies', '栽种睡莲'), 'lotus', 'water', 24],
  [t('Set a frog refuge', '搭青蛙庇护所'), 'gold', 'build', 1],
  [t('Clear the hive entrance', '清理蜂巢口'), 'wax', 'sweep', 48],
  [t('Catch a stray swarm', '引回蜂群'), 'flower', 'cast', 89],
  [t('Map pollination distances', '计算授粉距离'), 'honey', 'lift', 72],
  [t('Press honeycomb', '压制蜂蜡'), 'lamp', 'stir', 49],
  [t('Plant a bee border', '播种蜜源花带'), 'gold', 'throw', 21],
  [t('Clear storm litter', '扫去风吹碎枝'), 'stick', 'sweep', 3],
  [t('Reopen the tide pool', '打通潮池'), 'shell', 'dig', 11],
  [t('Time the spring tides', '推算大潮时间'), 'salt', 'lift', 76],
  [t('Rescue a young crab', '救助小螃蟹'), 'crab', 'pet', 12],
  [t('Place a nesting marker', '立海鸟保护牌'), 'gold', 'build', 69],
  [t('Cut back tall grass', '割去高草'), 'herb', 'sweep', 42],
  [t('Collect dewdrops', '收集露水'), 'water', 'pick', 31],
  [t('Plan a shade sail', '算遮阳布面积'), 'sail', 'lift', 39],
  [t('Tie a sun shelter', '绑遮阳架'), 'cord', 'build', 36],
  [t('Open a rest stop', '建纳凉长椅'), 'gold', 'build', 33],
  [t('Clear dry pine needles', '扫去干松针'), 'stick', 'sweep', 2],
  [t('Cool the pine roots', '给松根降温'), 'water', 'water', 1],
  [t('Survey a firebreak', '测防火带宽度'), 'rock', 'lift', 58],
  [t('Cut a firebreak', '开防火沟'), 'mud', 'dig', 51],
  [t('Mount a warning bell', '安装警钟'), 'gold', 'build', 49],
  [t('Skim pond algae', '打捞浮藻'), 'herb', 'sweep', 14],
  [t('Gather dragonfly shells', '采蜻蜓蜕壳'), 'worm', 'pick', 85],
  [t('Measure oxygen levels', '测池水含氧量'), 'water', 'lift', 19],
  [t('Release silver fry', '放生银鱼苗'), 'fish', 'throw', 88],
  [t('Build a reed filter', '搭芦苇滤池'), 'gold', 'build', 67],
  [t('Weed the berry beds', '清除果圃杂草'), 'seed', 'sweep', 27],
  [t('Fill the trough', '灌满水槽'), 'water', 'water', 40],
  [t('Plan irrigation cycles', '计算灌溉周期'), 'reed', 'lift', 75],
  [t('Pick ripe berries', '采熟莓'), 'apple', 'pick', 28],
  [t('Brew berry syrup', '熬莓果糖浆'), 'juice', 'stir', 91],
  [t('Clear stranded kelp', '清理搁浅海带'), 'salt', 'sweep', 14],
  [t('Untangle a gull', '为海鸥解网'), 'feather', 'pet', 69],
  [t('Calculate buoy spacing', '算浮标间距'), 'shell', 'lift', 62],
  [t('Recover a lost oar', '捞回木桨'), 'wood', 'cast', 66],
  [t('Raise a rescue ring', '挂起救生圈'), 'gold', 'build', 61],
  [t('Sweep the camp trail', '清扫营地落叶'), 'soil', 'sweep', 6],
  [t('Sort maple leaves', '分拣枫叶'), 'dye', 'pick', 23],
  [t('Calculate mulch depth', '测算覆盖厚度'), 'seed', 'lift', 77],
  [t('Turn the leaf compost', '翻动落叶堆肥'), 'soil', 'stir', 31],
  [t('Mark the clean trail', '立净道指示旗'), 'gold', 'build', 36],
  [t('Rake the pine hollow', '耙开松林落叶'), 'stick', 'sweep', 2],
  [t('Stockpile acorns', '储存橡子'), 'seed', 'pick', 9],
  [t('Count winter stores', '估算过冬储粮'), 'meal', 'lift', 30],
  [t('Feed the squirrels', '给松鼠备食'), 'apple', 'throw', 87],
  [t('Build a twig shelter', '搭树枝窝'), 'gold', 'build', 5],
  [t('Net floating leaves', '捞起池中落叶'), 'reed', 'sweep', 67],
  [t('Clear the reed channel', '清淤苇渠'), 'mud', 'dig', 14],
  [t('Check the flow rate', '测量水流量'), 'water', 'lift', 75],
  [t('Dig out lotus roots', '挖秋藕'), 'lotus', 'pick', 24],
  [t('Float a leaf boat', '放一艘叶舟'), 'gold', 'throw', 63],
  [t('Clear the orchard path', '清扫果园小径'), 'soil', 'sweep', 3],
  [t('Gather windfalls', '捡落果'), 'apple', 'pick', 27],
  [t('Estimate the harvest', '估算秋收产量'), 'flour', 'lift', 77],
  [t('Press cider fruit', '榨鲜苹果汁'), 'juice', 'stir', 91],
  [t('Stack the hay bales', '码放干草垛'), 'gold', 'build', 41],
  [t('Clear the drift line', '扫净岸边积叶'), 'shell', 'sweep', 11],
  [t('Dry a sea chart', '晒干海图'), 'paper', 'lift', 72],
  [t('Plot the migration path', '算迁徙路线'), 'feather', 'lift', 68],
  [t('Set out birdseed', '撒候鸟粮'), 'seed', 'throw', 80],
  [t('Light the migration lamp', '点亮候鸟灯'), 'gold', 'build', 32],
  [t('Shovel the camp path', '铲开营地积雪'), 'water', 'sweep', 31],
  [t('Collect clean snow', '收集干净新雪'), 'water', 'pick', 40],
  [t('Measure snow depth', '算雪层厚度'), 'rock', 'lift', 75],
  [t('Warm the campsite', '点燃暖炉'), 'coal', 'stir', 38],
  [t('Raise a snow shelter', '搭避雪篷'), 'gold', 'build', 39],
  [t('Shake snow off pines', '抖落松枝积雪'), 'stick', 'sweep', 2],
  [t('Free a frozen branch', '拆下冻枝'), 'wood', 'pick', 3],
  [t('Check the branch load', '计算树枝承重'), 'plank', 'lift', 77],
  [t('Brace the trunk', '支撑树干'), 'cord', 'build', 4],
  [t('Install a bird feeder', '挂冬季鸟食台'), 'gold', 'build', 80],
  [t('Sweep the frozen bank', '清扫池边雪'), 'reed', 'sweep', 1],
  [t('Chip an ice hole', '凿开冰孔'), 'water', 'dig', 51],
  [t('Measure ice thickness', '计算冰厚'), 'gem', 'lift', 54],
  [t('Fish beneath the ice', '冰下垂钓'), 'fish', 'cast', 64],
  [t('Mark thin ice', '立薄冰警示牌'), 'gold', 'build', 36],
  [t('Clear the snowy crest', '清理坡顶积雪'), 'rock', 'sweep', 58],
  [t('Gather frozen herbs', '收集霜草'), 'herb', 'pick', 1],
  [t('Calculate the slope', '测算雪坡坡度'), 'ore', 'lift', 68],
  [t('Anchor a handrail', '固定坡道扶手'), 'iron', 'build', 34],
  [t('Hang a ridge lantern', '挂山脊雪灯'), 'gold', 'build', 57],
  [t('Clear the icy landing', '清扫登陆点'), 'shell', 'sweep', 60],
  [t('Cut frozen rope', '割开冻缆'), 'cord', 'pick', 65],
  [t('Predict the thaw', '推算解冻时间'), 'salt', 'lift', 76],
  [t('Recover a supply crate', '捞回补给箱'), 'meal', 'cast', 30],
  [t('Light a harbor beacon', '点燃港口引灯'), 'gold', 'build', 32],
];
export function seasonalJobs(t: Translate, s: IslandSave, season: number) {
  const book = entries(t);
  const jobs: Job[] = [];
  for (let i = 0; i < 5; i++) {
    const zone = keyOf(season, i),
      phase = phaseAt(s, season, i);
    const depth = coverAt(s, season, i);
    if (phase % 5 === 0 && depth < threshold(i)) continue;
    const stage = phase % 5,
      index = zone * 5 + stage;
    const [name, item, motion] = book[index];
    const clear = stage === 0;
    jobs.push({
      id: 'season-' + index,
      spot: 'field' + i,
      name,
      needs: ['bottle'],
      cost: {},
      gain: { [item]: stage === 4 ? 5 : 1 + Math.floor(depth / 4) },
      motion,
      topic: stage === 2 ? (zone + Math.floor(phase / 5)) % 7 : -1,
      field: stage === 2 ? zone : undefined,
      seasonal: { zone, phase, clear },
    });
  }
  return jobs;
}
export function restoreField(s: IslandSave, j: Job) {
  const { zone, phase } = j.seasonal;
  return {
    ...s,
    drift: j.seasonal.clear ? { ...s.drift, [zone]: 0 } : s.drift,
    care: { ...s.care, [zone]: phase + 1 },
  };
}
export const icons = entries((en) => en).map(([, , , id]) => id);
