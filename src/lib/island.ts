import { overnight, type Farm } from './islandFarm.ts';
import { relocate } from './islandLayout.ts';
import { restoreField } from './islandSeasons.ts';
import { extend } from './islandAtlas.ts';
type T = (en: string, zh: string) => string;
export type Bag = Record<string, number>;
export type Decoration = { id: number; map: number; x: number; y: number };
export type IslandStyle = {
  name?: string;
  hat?: number;
  shirt?: number;
  roof?: number;
  rug?: number;
  hero?: string;
  necker?: number;
  hair?: number;
  pack?: boolean;
  tracks?: boolean;
  wildlife?: boolean;
  lightCycle?: boolean;
  idle?: boolean;
  shadows?: boolean;
  waves?: boolean;
  sounds?: boolean;
  smooth?: boolean;
  route?: boolean;
  showName?: boolean;
  wearHat?: boolean;
  padWidth?: number;
  padHeight?: number;
  quizWidth?: number;
  quizHeight?: number;
  speed?: number;
  view?: number;
  pointer?: number;
  particles?: boolean;
  follow?: boolean;
  hints?: boolean;
  zoomFx?: boolean;
  /** false: draw the buildings in the classic art. */
  /** See-through when walking behind things (islandOcclusion.ts). Kept
   * flat: saves allow only plain values in style. */
  /** The farmhouse yard art sample (islandYard.ts); off by default. */
  yardSample?: 'off' | 'A' | 'B' | 'C' | 'S';
  /** Sample S (development only): road layout, paving, colour test. */
  yardLayout?: 'A' | 'B';
  yardPaving?: 'stone' | 'brick' | 'gravel';
  colorScheme?: 'off' | 'A' | 'B' | 'C' | 'B2';
  /** The ground sample's round: 6.2 (the default) or 6.1 kept to compare. */
  yardRev?: '6.1' | '6.2';
  occOn?: boolean;
  occMode?: 'dither' | 'fade' | 'dither-outline';
  occDot?: number;
  occRadius?: number;
  occMax?: number;
  occEdge?: number;
  occIn?: number;
  occOut?: number;
  occPets?: boolean;
  /** Which farmhouse scheme stands (A cross-gable, B gable-front, C stone and timber). */
  houseScheme?: 'A' | 'B' | 'C' | 'D' | 'kit';
  kitHouses?: boolean;
};
export type IslandSave = {
  record?: Record<string, { seen: number; right: number }>;
  /** Per course.unit.level: questions moved past after a wrong answer, so
   * the retry is a different question of the same unit and level. */
  skip?: Record<string, number>;
  climate?: number;
  cabinSite?: number;
  forage?: { day: number; got: number[] };
  found?: string[];
  visits?: { day: number; ids: string[] };
  fish?: Record<string, number>;
  stars?: string[];
  timber?: number;
  units?: Record<number, number[]>;
  minutes?: number;
  snow?: import('../components/islandTracks').SnowState;
  harvest?: Record<string, number>;
  actions?: number;
  playerPos?: { x: number; y: number };
  savedAt?: number;
  fileName?: string;
  subjects?: number[];
  difficulty?: number;
  guideGone?: boolean;
  drift?: Record<number, number>;
  care?: Record<number, number>;
  compactBoard?: boolean;
  style?: IslandStyle;
  designs?: Decoration[];
  review?: {
    questionId?: string;
    field?: number;
    course: number;
    topic: number;
    seed: number;
    level: number;
  }[];
  intro?: boolean;
  page?: number;
  energy: number;
  turn: number;
  done: string[];
  bag: Bag;
  map: number;
  day: number;
  seed: number;
  right: number;
  attempts: number;
  planted: number;
  watered: boolean;
  /** The farm field: tiles, carried seeds and produce, the shipping bin. */
  farm?: Farm;
  /** The season the player last saw, so the night knows when it changed. */
  season?: number;
};
export function start(): IslandSave {
  return {
    climate: Math.floor(Math.random() * 512),
    compactBoard: true,
    energy: 12,
    turn: 0,
    done: [],
    bag: {},
    map: 0,
    day: 1,
    seed: Math.floor(Math.random() * 10000),
    right: 0,
    attempts: 0,
    planted: 0,
    watered: false,
  };
}
export type Job = {
  field?: number;
  seasonal?: { zone: number; phase: number; clear: boolean };
  motion?: string;
  trial?: number;
  stage?: number;
  id: string;
  spot: string;
  needs: string[];
  cost: Bag;
  gain: Bag;
  topic: number;
  name: string;
};
export type Spot = { map: number; x: number; y: number; name: string };
export function world(t: T) {
  const items: Record<string, string> = {
    feather: t('Feathers', '羽毛'),
    dye: t('Indigo dye', '蓝染料'),
    tea: t('Herbal tea', '花草茶'),
    sweet: t('Fruit candy', '水果糖'),
    paper: t('Reed paper', '苇纸'),
    thread: t('Yarn', '苇线'),
    flour: t('Flour', '谷粉'),
    dough: t('Dough', '面团'),
    bread: t('Bread', '面包'),
    milk: t('Goat milk', '羊奶'),
    cheese: t('Goat cheese', '羊奶酪'),
    flower: t('Flowers', '鲜花'),
    fossil: t('Fossils', '化石'),
    herb: t('Herbs', '草叶'),
    bottle: t('Message in a bottle', '漂流瓶'),
    stick: t('Twigs', '树枝'),
    rock: t('Stone', '石块'),
    reed: t('Reed', '芦苇'),
    cord: t('Rope', '绳'),
    wood: t('Wood', '木材'),
    plank: t('Boards', '木板'),
    ore: t('Ore', '铁矿'),
    mud: t('Clay', '陶土'),
    iron: t('Iron', '铁锭'),
    nail: t('Nails', '钉子'),
    worm: t('Bait', '鱼饵'),
    fish: t('Fish', '鱼'),
    meal: t('Meal', '干粮'),
    sail: t('Canvas', '帆布'),
    tuna: t('Tuna', '金枪鱼'),
    shell: t('Shells', '贝壳'),
    pearl: t('Pearls', '珍珠'),
    crab: t('Crab', '螃蟹'),
    salt: t('Salt', '盐'),
    ration: t('Rations', '腌鱼'),
    seed: t('Seeds', '种子'),
    water: t('Water', '水'),
    carrot: t('Carrots', '胡萝卜'),
    soil: t('Compost', '肥料'),
    apple: t('Apples', '苹果'),
    juice: t('Juice', '果汁'),
    honey: t('Honey', '蜂蜜'),
    wax: t('Wax', '蜂蜡'),
    lamp: t('Candles', '蜡烛'),
    gem: t('Crystal', '水晶'),
    coal: t('Coal', '煤'),
    steel: t('Steel', '钢'),
    glass: t('Glass', '玻璃'),
    gold: t('Coins', '金币'),
    egg: t('Eggs', '鸡蛋'),
    pie: t('Pie', '苹果派'),
    meat: t('Meat', '兽肉'),
    hide: t('Hide', '兽皮'),
    lotus: t('Lotus', '莲藕'),
  };
  const spots: Record<string, Spot> = {
    glade: { map: 0, x: -210, y: -222, name: t('Old pine hollow', '古松谷') },
    falls: { map: 0, x: 98, y: -246, name: t('Mist falls', '雾瀑') },
    ruins: { map: 0, x: 268, y: -206, name: t('Sundial', '日晷遗迹') },
    cliffs: { map: 0, x: 695, y: -257, name: t('Star quarry', '星石崖') },
    mill: { map: 0, x: 717, y: -79, name: t('Wild meadow', '风草甸') },
    delta: { map: 0, x: -212, y: 183, name: t('Reed flats', '芦洲') },
    cove: { map: 0, x: 735, y: 228, name: t('Amber cove', '琥珀湾') },
    tide: { map: 0, x: 104, y: 262, name: t('Tide pools', '潮池') },
    nest: { map: 0, x: -125, y: -113, name: t('Fallen nest', '坠落的鸟巢') },
    dog: { map: 0, x: 197, y: 191, name: t('Stray pup', '流浪小狗') },
    dye: { map: 0, x: -162, y: 90, name: t('Indigo bank', '蓝草滩') },
    dry: { map: 0, x: 306, y: 186, name: t('Drying rack', '晾晒架') },
    post: { map: 0, x: 213, y: 98, name: t('Post box', '屋前信箱') },
    well: { map: 0, x: 308, y: 106, name: t('Courtyard well', '院井') },
    tea: { map: 1, x: 112, y: 187, name: t('Tea corner', '茶席') },
    desk: { map: 1, x: 342, y: 193, name: t('Writing desk', '书桌') },
    loom: { map: 1, x: 448, y: 169, name: t('Tailor’s nook', '裁缝角') },
    hearth: { map: 1, x: 189, y: 223, name: t('Brick oven', '砖烤炉') },
    cat: { map: 1, x: 315, y: 88, name: t('Attic kitten', '阁楼小猫') },
    goat: { map: 0, x: 665, y: 137, name: t('Goat pen', '羊圈') },
    duck: { map: 0, x: -78, y: 185, name: t('Duck landing', '鸭滩') },
    flowers: { map: 0, x: 533, y: -173, name: t('Flower border', '花圃') },
    ren: { map: 0, x: 353, y: 228, name: t('Ren', '守塔人澄') },
    buoy: { map: 2, x: 266, y: 143, name: t('Lost buoy', '漂移浮标') },
    turtle: { map: 2, x: 104, y: 206, name: t('Turtle shallows', '海龟浅湾') },
    fossil: { map: 3, x: 220, y: 102, name: t('Fossil bed', '化石层') },
    music: { map: 3, x: 391, y: 194, name: t('Echo gallery', '回声廊') },
    beach: { map: 0, x: 210, y: 271, name: t('South beach', '南岸') },
    grove: { map: 0, x: 93, y: 131, name: t('Grove', '松林') },
    rocks: { map: 0, x: 420, y: 89, name: t('Cliff', '北岩壁') },
    pond: { map: 0, x: 118, y: 203, name: t('Pond', '芦苇塘') },
    camp: { map: 0, x: 239, y: 178, name: t('Camp', '营地') },
    home: { map: 0, x: 265, y: 109, name: t('Cabin', '家园') },
    dock: { map: 0, x: 372, y: 248, name: t('Dock', '船坞') },
    plot: { map: 0, x: 366, y: 162, name: t('Garden', '菜园') },
    farm: { map: 0, x: 456, y: 190, name: t('Farm', '牧场') },
    cape: { map: 0, x: 153, y: 68, name: t('Cape', '西岬') },
    bed: { map: 1, x: 158, y: 144, name: t('Bedroom', '卧室') },
    bench: { map: 1, x: 388, y: 148, name: t('Craft table', '手工台') },
    stove: { map: 1, x: 264, y: 100, name: t('Kitchen', '厨房') },
    shoal: { map: 2, x: 164, y: 107, name: t('Shoal', '银鱼滩') },
    coral: { map: 2, x: 388, y: 214, name: t('Coral bay', '珊瑚湾') },
    wreck: { map: 2, x: 426, y: 81, name: t('Wreck', '沉船') },
    vein: { map: 3, x: 146, y: 109, name: t('Crystal seam', '晶簇') },
    mine: { map: 3, x: 375, y: 115, name: t('Mine', '矿脉') },
    pool: { map: 3, x: 285, y: 210, name: t('Spring', '泉眼') },
    exit: { map: 4, x: 274, y: 257, name: t('Return to island', '返回主岛') },
    wild: { map: 0, x: 162, y: 143, name: t('Hunting ground', '猎场') },
    north: { map: 0, x: 266, y: -847, name: t('Cedar ridge', '雪松岭') },
    west: { map: 0, x: -902, y: 173, name: t('Lotus marsh', '莲塘') },
    east: { map: 0, x: 1427, y: 147, name: t('Highlands', '东高地') },
    south: { map: 0, x: 304, y: 377, name: t('South port', '南港') },
  };
  const jobs: Job[] = [
    {
      id: 'bottle',
      spot: 'beach',
      needs: [],
      cost: {},
      gain: {},
      topic: 0,
      name: t('Recover the bottle', '捡起漂流瓶'),
    },
    {
      id: 'track',
      spot: 'grove',
      needs: ['bottle'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Track hoofprints', '追踪足迹'),
    },
    {
      id: 'hunt',
      spot: 'wild',
      needs: ['track'],
      cost: {},
      gain: { meat: 3, hide: 2 },
      topic: -1,
      name: t('Hunt in the woods', '林间狩猎'),
    },
    {
      id: 'roast',
      spot: 'camp',
      needs: ['fire', 'hunt'],
      cost: { meat: 1 },
      gain: { meal: 3 },
      topic: -1,
      name: t('Roast game', '烤制野味'),
    },
    {
      id: 'eat',
      spot: 'camp',
      needs: ['roast'],
      cost: { meal: 1 },
      gain: {},
      topic: -1,
      name: t('Eat a meal', '补充体力'),
    },
    {
      id: 'branch',
      spot: 'grove',
      needs: ['bottle'],
      cost: {},
      gain: { stick: 4 },
      topic: -1,
      name: t('Gather branches', '拾取枯枝'),
    },
    {
      id: 'flint',
      spot: 'rocks',
      needs: ['bottle'],
      cost: {},
      gain: { rock: 5 },
      topic: -1,
      name: t('Chip flint', '敲取燧石'),
    },
    {
      id: 'fiber',
      spot: 'pond',
      needs: ['bottle'],
      cost: {},
      gain: { reed: 6 },
      topic: -1,
      name: t('Cut reeds', '割芦苇'),
    },
    {
      id: 'rope',
      spot: 'camp',
      needs: ['fiber'],
      cost: { reed: 2 },
      gain: { cord: 3 },
      topic: 1,
      name: t('Twist rope', '搓草绳'),
    },
    {
      id: 'axe',
      spot: 'camp',
      needs: ['rope', 'flint', 'branch'],
      cost: { stick: 1, rock: 1, cord: 1 },
      gain: {},
      topic: 2,
      name: t('Make a stone axe', '制作石斧'),
    },
    {
      id: 'chop',
      spot: 'grove',
      needs: ['axe'],
      cost: {},
      gain: { wood: 5 },
      topic: -1,
      name: t('Fell timber', '砍树'),
    },
    {
      id: 'bench',
      spot: 'camp',
      needs: ['chop'],
      cost: { wood: 2 },
      gain: {},
      topic: 0,
      name: t('Build workbench', '搭工作台'),
    },
    {
      id: 'saw',
      spot: 'camp',
      needs: ['bench'],
      cost: { rock: 1, stick: 1 },
      gain: {},
      topic: -1,
      name: t('Shape a saw', '磨石锯'),
    },
    {
      id: 'board',
      spot: 'camp',
      needs: ['saw'],
      cost: { wood: 2 },
      gain: { plank: 4 },
      topic: -1,
      name: t('Saw boards', '锯木板'),
    },
    {
      id: 'house',
      spot: 'home',
      needs: ['board', 'roast'],
      cost: { plank: 4, cord: 1, hide: 1 },
      gain: {},
      topic: 3,
      name: t('Build cabin', '建海边小屋'),
    },
    {
      id: 'bed',
      spot: 'bed',
      needs: ['house'],
      cost: { reed: 3 },
      gain: {},
      topic: -1,
      name: t('Weave bed', '编睡垫'),
    },
    {
      id: 'rest',
      spot: 'bed',
      needs: ['bed'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Sleep until dawn', '睡到明早'),
    },
    {
      id: 'fire',
      spot: 'camp',
      needs: ['bench'],
      cost: { stick: 1, rock: 2 },
      gain: {},
      topic: 4,
      name: t('Light campfire', '生篝火'),
    },
    {
      id: 'pick',
      spot: 'camp',
      needs: ['bench'],
      cost: { rock: 2, stick: 1 },
      gain: {},
      topic: 4,
      name: t('Make pickaxe', '打制矿镐'),
    },
    {
      id: 'quarry',
      spot: 'rocks',
      needs: ['pick'],
      cost: {},
      gain: { ore: 5, rock: 3 },
      topic: -1,
      name: t('Mine iron', '采掘铁矿'),
    },
    {
      id: 'clay',
      spot: 'pond',
      needs: ['pick'],
      cost: {},
      gain: { mud: 6 },
      topic: -1,
      name: t('Dig clay', '挖陶土'),
    },
    {
      id: 'kiln',
      spot: 'camp',
      needs: ['clay', 'fire'],
      cost: { mud: 3, rock: 2 },
      gain: {},
      topic: 0,
      name: t('Build kiln', '砌陶窑'),
    },
    {
      id: 'smelt',
      spot: 'camp',
      needs: ['kiln', 'quarry'],
      cost: { ore: 2, wood: 1 },
      gain: { iron: 3 },
      topic: -1,
      name: t('Smelt iron', '冶炼铁锭'),
    },
    {
      id: 'nails',
      spot: 'camp',
      needs: ['smelt'],
      cost: { iron: 1 },
      gain: { nail: 6 },
      topic: -1,
      name: t('Forge nails', '锻造船钉'),
    },
    {
      id: 'pier',
      spot: 'dock',
      needs: ['house', 'nails'],
      cost: { plank: 3, nail: 2 },
      gain: {},
      topic: 3,
      name: t('Lay pier', '铺设码头'),
    },
    {
      id: 'hook',
      spot: 'camp',
      needs: ['smelt'],
      cost: { iron: 1 },
      gain: {},
      topic: -1,
      name: t('Bend hook', '弯制鱼钩'),
    },
    {
      id: 'rod',
      spot: 'dock',
      needs: ['hook', 'pier'],
      cost: { stick: 1, cord: 1 },
      gain: {},
      topic: 5,
      name: t('Craft rod', '制作钓竿'),
    },
    {
      id: 'bait',
      spot: 'beach',
      needs: ['rod'],
      cost: {},
      gain: { worm: 5 },
      topic: -1,
      name: t('Dig for bait', '挖沙蚕'),
    },
    {
      id: 'fish',
      spot: 'dock',
      needs: ['bait'],
      cost: { worm: 1 },
      gain: { fish: 2 },
      topic: -1,
      name: t('Cast from pier', '码头抛竿'),
    },
    {
      id: 'grill',
      spot: 'camp',
      needs: ['fish', 'fire'],
      cost: { fish: 1 },
      gain: { meal: 2 },
      topic: -1,
      name: t('Grill fish', '烤鱼'),
    },
    {
      id: 'cloth',
      spot: 'bench',
      needs: ['house'],
      cost: { reed: 3 },
      gain: { sail: 2 },
      topic: -1,
      name: t('Weave canvas', '织帆布'),
    },
    {
      id: 'hull',
      spot: 'dock',
      needs: ['pier'],
      cost: { plank: 4, nail: 3 },
      gain: {},
      topic: 3,
      name: t('Fit hull', '拼装船体'),
    },
    {
      id: 'mast',
      spot: 'dock',
      needs: ['hull'],
      cost: { wood: 2, cord: 1 },
      gain: {},
      topic: 1,
      name: t('Raise mast', '竖起桅杆'),
    },
    {
      id: 'boat',
      spot: 'dock',
      needs: ['mast', 'cloth', 'grill'],
      cost: { sail: 1, meal: 1 },
      gain: {},
      topic: 5,
      name: t('Launch sailboat', '装帆下水'),
    },
    {
      id: 'reef',
      spot: 'shoal',
      needs: ['boat'],
      cost: { worm: 1 },
      gain: { tuna: 2 },
      topic: -1,
      name: t('Troll the reef', '海礁拖钓'),
    },
    {
      id: 'shell',
      spot: 'beach',
      needs: ['bottle'],
      cost: {},
      gain: { shell: 5 },
      topic: -1,
      name: t('Gather shells', '退潮拾贝'),
    },
    {
      id: 'dive',
      spot: 'coral',
      needs: ['boat'],
      cost: {},
      gain: { pearl: 2, shell: 3 },
      topic: 1,
      name: t('Dive for pearls', '潜水采珠'),
    },
    {
      id: 'net',
      spot: 'bench',
      needs: ['cloth'],
      cost: { cord: 2, sail: 1 },
      gain: {},
      topic: -1,
      name: t('Knot net', '编拖网'),
    },
    {
      id: 'trawl',
      spot: 'shoal',
      needs: ['net', 'boat'],
      cost: {},
      gain: { fish: 4 },
      topic: -1,
      name: t('Trawl for fish', '拖网捕鱼'),
    },
    {
      id: 'trap',
      spot: 'dock',
      needs: ['net'],
      cost: { plank: 1, cord: 1 },
      gain: { crab: 2 },
      topic: -1,
      name: t('Set crab pot', '布放蟹笼'),
    },
    {
      id: 'salt',
      spot: 'beach',
      needs: ['kiln'],
      cost: { shell: 2 },
      gain: { salt: 4 },
      topic: -1,
      name: t('Harvest salt', '海水晒盐'),
    },
    {
      id: 'cure',
      spot: 'camp',
      needs: ['salt', 'reef'],
      cost: { salt: 1, tuna: 1 },
      gain: { ration: 3 },
      topic: -1,
      name: t('Cure tuna', '腌制金枪鱼'),
    },
    {
      id: 'pot',
      spot: 'camp',
      needs: ['kiln'],
      cost: { mud: 2 },
      gain: {},
      topic: -1,
      name: t('Fire a pot', '烧制汤锅'),
    },
    {
      id: 'soup',
      spot: 'stove',
      needs: ['pot', 'trap', 'stove'],
      cost: { crab: 1, salt: 1 },
      gain: { meal: 4 },
      topic: -1,
      name: t('Cook crab soup', '煮蟹汤'),
    },
    {
      id: 'stove',
      spot: 'stove',
      needs: ['house', 'kiln'],
      cost: { rock: 3 },
      gain: {},
      topic: -1,
      name: t('Build stove', '垒灶台'),
    },
    {
      id: 'hoe',
      spot: 'camp',
      needs: ['smelt'],
      cost: { iron: 1, stick: 1 },
      gain: {},
      topic: -1,
      name: t('Forge hoe', '打造锄头'),
    },
    {
      id: 'field',
      spot: 'plot',
      needs: ['hoe'],
      cost: {},
      gain: {},
      topic: 3,
      name: t('Till a field', '开垦菜地'),
    },
    {
      id: 'seed',
      spot: 'grove',
      needs: ['field'],
      cost: {},
      gain: { seed: 6 },
      topic: -1,
      name: t('Forage seeds', '搜集野种'),
    },
    {
      id: 'sow',
      spot: 'plot',
      needs: ['seed'],
      cost: { seed: 1 },
      gain: {},
      topic: -1,
      name: t('Sow carrots', '播种胡萝卜'),
    },
    {
      id: 'can',
      spot: 'camp',
      needs: ['smelt'],
      cost: { iron: 1 },
      gain: {},
      topic: -1,
      name: t('Make watering can', '制作水壶'),
    },
    {
      id: 'water',
      spot: 'pond',
      needs: ['can'],
      cost: {},
      gain: { water: 5 },
      topic: -1,
      name: t('Fill watering can', '池塘汲水'),
    },
    {
      id: 'irrigate',
      spot: 'plot',
      needs: ['sow', 'water'],
      cost: { water: 1 },
      gain: {},
      topic: -1,
      name: t('Water field', '浇灌菜地'),
    },
    {
      id: 'carrot',
      spot: 'plot',
      needs: ['irrigate', 'rest'],
      cost: {},
      gain: { carrot: 4 },
      topic: -1,
      name: t('Harvest carrots', '收获胡萝卜'),
    },
    {
      id: 'compost',
      spot: 'plot',
      needs: ['carrot'],
      cost: { carrot: 1, reed: 1 },
      gain: { soil: 4 },
      topic: -1,
      name: t('Make compost', '堆肥'),
    },
    {
      id: 'orchard',
      spot: 'farm',
      needs: ['compost'],
      cost: { soil: 2, water: 1 },
      gain: {},
      topic: 0,
      name: t('Plant orchard', '移栽果树'),
    },
    {
      id: 'apple',
      spot: 'farm',
      needs: ['orchard'],
      cost: {},
      gain: { apple: 5 },
      topic: -1,
      name: t('Pick apples', '采摘苹果'),
    },
    {
      id: 'press',
      spot: 'bench',
      needs: ['apple'],
      cost: { plank: 2, iron: 1 },
      gain: {},
      topic: -1,
      name: t('Build press', '装压榨机'),
    },
    {
      id: 'juice',
      spot: 'stove',
      needs: ['press', 'stove'],
      cost: { apple: 2 },
      gain: { juice: 3 },
      topic: -1,
      name: t('Press juice', '榨苹果汁'),
    },
    {
      id: 'bloom',
      spot: 'farm',
      needs: ['compost'],
      cost: { seed: 2, soil: 1 },
      gain: {},
      topic: -1,
      name: t('Plant wildflowers', '种植蜜源花'),
    },
    {
      id: 'hive',
      spot: 'farm',
      needs: ['bloom'],
      cost: { plank: 2 },
      gain: {},
      topic: 2,
      name: t('Keep bees', '安置蜂箱'),
    },
    {
      id: 'honey',
      spot: 'farm',
      needs: ['hive'],
      cost: {},
      gain: { honey: 3, wax: 2 },
      topic: -1,
      name: t('Extract honey and wax', '摇蜜取蜡'),
    },
    {
      id: 'candle',
      spot: 'bench',
      needs: ['honey'],
      cost: { wax: 1, reed: 1 },
      gain: { lamp: 3 },
      topic: -1,
      name: t('Dip candles', '浇蜡烛'),
    },
    {
      id: 'lantern',
      spot: 'camp',
      needs: ['candle'],
      cost: { iron: 1, lamp: 1 },
      gain: {},
      topic: 4,
      name: t('Assemble lantern', '组装矿灯'),
    },
    {
      id: 'crystal',
      spot: 'vein',
      needs: ['lantern'],
      cost: {},
      gain: { gem: 3 },
      topic: 4,
      name: t('Cut crystal', '切割水晶'),
    },
    {
      id: 'coal',
      spot: 'mine',
      needs: ['lantern'],
      cost: {},
      gain: { coal: 6 },
      topic: -1,
      name: t('Mine coal', '采煤'),
    },
    {
      id: 'steel',
      spot: 'camp',
      needs: ['coal'],
      cost: { coal: 1, iron: 1 },
      gain: { steel: 3 },
      topic: -1,
      name: t('Temper steel', '炼钢'),
    },
    {
      id: 'upgrade',
      spot: 'camp',
      needs: ['steel'],
      cost: { steel: 2 },
      gain: {},
      topic: 6,
      name: t('Upgrade axe', '强化斧头'),
    },
    {
      id: 'drill',
      spot: 'mine',
      needs: ['steel'],
      cost: { steel: 1 },
      gain: {},
      topic: -1,
      name: t('Install drill', '安装钻机'),
    },
    {
      id: 'dig',
      spot: 'mine',
      needs: ['drill'],
      cost: {},
      gain: { ore: 9, gem: 1 },
      topic: -1,
      name: t('Drill deep', '深层钻探'),
    },
    {
      id: 'spring',
      spot: 'pool',
      needs: ['lantern'],
      cost: {},
      gain: { water: 8 },
      topic: -1,
      name: t('Tap spring', '引地下泉'),
    },
    {
      id: 'glass',
      spot: 'camp',
      needs: ['kiln', 'shell'],
      cost: { shell: 3, wood: 1 },
      gain: { glass: 3 },
      topic: -1,
      name: t('Melt glass', '熔制玻璃'),
    },
    {
      id: 'lens',
      spot: 'bench',
      needs: ['glass', 'crystal'],
      cost: { gem: 1, glass: 2 },
      gain: {},
      topic: 1,
      name: t('Grind lens', '磨制透镜'),
    },
    {
      id: 'mirror',
      spot: 'bench',
      needs: ['glass'],
      cost: { iron: 1, glass: 1 },
      gain: {},
      topic: -1,
      name: t('Silver mirror', '镀反光镜'),
    },
    {
      id: 'compass',
      spot: 'bench',
      needs: ['dive'],
      cost: { iron: 1, pearl: 1 },
      gain: {},
      topic: 1,
      name: t('Calibrate compass', '校准罗盘'),
    },
    {
      id: 'chart',
      spot: 'wreck',
      needs: ['compass'],
      cost: { ration: 1 },
      gain: {},
      topic: 5,
      name: t('Salvage chart', '打捞航海图'),
    },
    {
      id: 'rescue',
      spot: 'wreck',
      needs: ['chart'],
      cost: { meal: 2, cord: 1 },
      gain: {},
      topic: 2,
      name: t('Rescue keeper', '营救守塔人'),
    },
    {
      id: 'bell',
      spot: 'dock',
      needs: ['rescue'],
      cost: { iron: 1 },
      gain: {},
      topic: -1,
      name: t('Cast harbor bell', '铸港钟'),
    },
    {
      id: 'sell',
      spot: 'dock',
      needs: ['bell'],
      cost: { fish: 1 },
      gain: { gold: 5 },
      topic: 6,
      name: t('Sell fish', '鱼市交易'),
    },
    {
      id: 'trade',
      spot: 'dock',
      needs: ['bell'],
      cost: { honey: 1 },
      gain: { gold: 9 },
      topic: -1,
      name: t('Trade honey', '出售蜂蜜'),
    },
    {
      id: 'shop',
      spot: 'dock',
      needs: ['sell'],
      cost: { gold: 5 },
      gain: { reed: 8, wood: 6 },
      topic: -1,
      name: t('Buy supplies', '购买建材'),
    },
    {
      id: 'windmill',
      spot: 'farm',
      needs: ['steel'],
      cost: { sail: 1, steel: 1 },
      gain: {},
      topic: 1,
      name: t('Build windmill', '搭建风车'),
    },
    {
      id: 'pump',
      spot: 'pond',
      needs: ['windmill'],
      cost: { iron: 1 },
      gain: {},
      topic: -1,
      name: t('Install irrigation pump', '安装自动水泵'),
    },
    {
      id: 'coop',
      spot: 'farm',
      needs: ['orchard'],
      cost: { plank: 3, nail: 1 },
      gain: {},
      topic: 3,
      name: t('Raise chicken coop', '搭建鸡舍'),
    },
    {
      id: 'hen',
      spot: 'farm',
      needs: ['coop', 'sell'],
      cost: { gold: 5 },
      gain: {},
      topic: -1,
      name: t('Adopt hens', '领养小鸡'),
    },
    {
      id: 'egg',
      spot: 'farm',
      needs: ['hen'],
      cost: { seed: 1 },
      gain: { egg: 3 },
      topic: -1,
      name: t('Feed hens', '喂鸡收蛋'),
    },
    {
      id: 'pie',
      spot: 'stove',
      needs: ['egg', 'stove'],
      cost: { apple: 1, egg: 1, honey: 1 },
      gain: { pie: 2 },
      topic: -1,
      name: t('Bake apple pie', '烘焙苹果派'),
    },
    {
      id: 'gift',
      spot: 'dock',
      needs: ['rescue', 'pie'],
      cost: { pie: 1 },
      gain: {},
      topic: -1,
      name: t('Share pie with keeper', '给守塔人送餐'),
    },
    {
      id: 'rug',
      spot: 'bed',
      needs: ['cloth'],
      cost: { sail: 1 },
      gain: {},
      topic: -1,
      name: t('Lay rug', '铺地毯'),
    },
    {
      id: 'window',
      spot: 'bed',
      needs: ['glass'],
      cost: { glass: 1 },
      gain: {},
      topic: -1,
      name: t('Fit skylight', '安装天窗'),
    },
    {
      id: 'tank',
      spot: 'bench',
      needs: ['glass', 'reef'],
      cost: { glass: 2, tuna: 1 },
      gain: {},
      topic: -1,
      name: t('Stock aquarium', '养海鱼'),
    },
    {
      id: 'flag',
      spot: 'home',
      needs: ['cloth'],
      cost: { sail: 1 },
      gain: {},
      topic: -1,
      name: t('Raise island flag', '升起岛旗'),
    },
    {
      id: 'fence',
      spot: 'plot',
      needs: ['field'],
      cost: { plank: 2 },
      gain: {},
      topic: -1,
      name: t('Fence garden', '围菜园'),
    },
    {
      id: 'path',
      spot: 'home',
      needs: ['quarry'],
      cost: { rock: 3 },
      gain: {},
      topic: -1,
      name: t('Pave stone path', '铺石板路'),
    },
    {
      id: 'tower',
      spot: 'cape',
      needs: ['rescue'],
      cost: { rock: 6, plank: 3 },
      gain: {},
      topic: 3,
      name: t('Build tower base', '砌灯塔基座'),
    },
    {
      id: 'stairs',
      spot: 'cape',
      needs: ['tower'],
      cost: { steel: 1, nail: 2 },
      gain: {},
      topic: 5,
      name: t('Fit spiral stair', '安装旋梯'),
    },
    {
      id: 'optic',
      spot: 'cape',
      needs: ['stairs', 'lens', 'mirror'],
      cost: { lamp: 1 },
      gain: {},
      topic: 1,
      name: t('Install optics', '组装灯室'),
    },
    {
      id: 'light',
      spot: 'cape',
      needs: ['optic'],
      cost: { coal: 2 },
      gain: {},
      topic: 4,
      name: t('Light beacon', '点亮灯塔'),
    },
    {
      id: 'letter',
      spot: 'beach',
      needs: ['light'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Send bottle reply', '放出回信瓶'),
    },
    {
      id: 'festival',
      spot: 'dock',
      needs: ['letter', 'gift'],
      cost: { juice: 1, gold: 5 },
      gain: {},
      topic: 6,
      name: t('Host homecoming', '举办归航节'),
    },
    {
      id: 'wall',
      spot: 'cape',
      needs: ['quarry'],
      cost: { rock: 4, wood: 2 },
      gain: {},
      topic: 3,
      name: t('Build breakwater', '砌北岸防波堤'),
    },
    {
      id: 'north',
      spot: 'cape',
      needs: ['wall'],
      cost: { mud: 5, rock: 6 },
      gain: {},
      topic: 0,
      name: t('Reclaim northern woods', '填筑北部林场'),
    },
    {
      id: 'cedar',
      spot: 'north',
      needs: ['north'],
      cost: {},
      gain: { wood: 12 },
      topic: -1,
      name: t('Harvest cedar', '采伐雪松'),
    },
    {
      id: 'west',
      spot: 'pond',
      needs: ['north'],
      cost: { plank: 6, mud: 4 },
      gain: {},
      topic: 3,
      name: t('Reclaim western marsh', '填筑西岸湿地'),
    },
    {
      id: 'lotus',
      spot: 'west',
      needs: ['west'],
      cost: {},
      gain: { lotus: 4 },
      topic: -1,
      name: t('Pull lotus roots', '采莲藕'),
    },
    {
      id: 'east',
      spot: 'farm',
      needs: ['west', 'steel'],
      cost: { rock: 8, steel: 2 },
      gain: {},
      topic: 5,
      name: t('Reclaim eastern heights', '填筑东部高地'),
    },
    {
      id: 'lookout',
      spot: 'east',
      needs: ['east'],
      cost: { plank: 5, glass: 2 },
      gain: {},
      topic: 1,
      name: t('Build lookout', '架设观景台'),
    },
    {
      id: 'south',
      spot: 'dock',
      needs: ['east', 'boat'],
      cost: { mud: 8, rock: 8 },
      gain: {},
      topic: 2,
      name: t('Enclose southern bay', '圈建南湾'),
    },
    {
      id: 'harbor',
      spot: 'south',
      needs: ['south'],
      cost: { plank: 5, steel: 2 },
      gain: {},
      topic: 3,
      name: t('Build safe harbor', '搭避风港'),
    },
    {
      id: 'market',
      spot: 'south',
      needs: ['harbor'],
      cost: { lotus: 1, pearl: 1 },
      gain: { gold: 15 },
      topic: -1,
      name: t('Trade island goods', '交换海岛特产'),
    },
    {
      id: 'coat',
      spot: 'bench',
      needs: ['house'],
      cost: { hide: 1 },
      gain: {},
      topic: -1,
      name: t('Sew windbreaker', '缝防风衣'),
    },
    {
      id: 'roof',
      spot: 'home',
      needs: ['house'],
      cost: { plank: 2, cord: 2 },
      gain: {},
      topic: 2,
      name: t('Brace roof', '加固屋顶'),
    },
  ];
  jobs.push(
    {
      id: 'drift',
      spot: 'tide',
      motion: 'pick',
      needs: ['bottle'],
      cost: {},
      gain: { stick: 3 },
      topic: -1,
      name: t('Collect driftwood', '拾浮木'),
    },
    {
      id: 'smooth',
      spot: 'tide',
      motion: 'pick',
      needs: ['drift'],
      cost: {},
      gain: { rock: 2 },
      topic: -1,
      name: t('Sort skipping stones', '挑扁石'),
    },
    {
      id: 'skip',
      spot: 'tide',
      motion: 'cast',
      needs: ['smooth'],
      cost: { rock: 1 },
      gain: { shell: 2 },
      topic: -1,
      name: t('Skip stones to shake shells loose', '打水漂震出贝壳'),
    },
    {
      id: 'sieve',
      spot: 'tide',
      motion: 'build',
      needs: ['skip', 'rope'],
      cost: { stick: 2, cord: 1 },
      gain: {},
      topic: 0,
      name: t('Weave a sand sieve', '编沙筛'),
    },
    {
      id: 'sift',
      spot: 'tide',
      motion: 'dig',
      needs: ['sieve'],
      cost: {},
      gain: { glass: 1, shell: 2 },
      topic: -1,
      name: t('Sift out sea glass', '筛海玻璃'),
    },
    {
      id: 'chick',
      spot: 'nest',
      motion: 'pet',
      needs: ['track'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Warm a fledgling', '捂暖雏鸟'),
    },
    {
      id: 'nestFix',
      spot: 'nest',
      motion: 'build',
      needs: ['chick'],
      cost: { stick: 3, reed: 2 },
      gain: {},
      topic: -1,
      name: t('Repair the nest', '补鸟巢'),
    },
    {
      id: 'feedBird',
      spot: 'nest',
      motion: 'pet',
      needs: ['nestFix', 'bait'],
      cost: { worm: 1 },
      gain: { feather: 2 },
      topic: -1,
      name: t('Feed the chick', '喂雏鸟'),
    },
    {
      id: 'wing',
      spot: 'nest',
      motion: 'lift',
      needs: ['feedBird'],
      cost: { feather: 1, reed: 1 },
      gain: {},
      topic: 1,
      name: t('Make a wing splint', '固定伤翅'),
    },
    {
      id: 'releaseBird',
      spot: 'nest',
      motion: 'lift',
      needs: ['wing'],
      cost: {},
      gain: { seed: 3 },
      topic: -1,
      name: t('Release the swift', '放飞雨燕'),
    },
    {
      id: 'sniff',
      spot: 'dog',
      motion: 'pet',
      needs: ['hunt'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Let the pup sniff your hand', '伸手让小狗闻闻'),
    },
    {
      id: 'dogFeed',
      spot: 'dog',
      motion: 'pet',
      needs: ['sniff'],
      cost: { meat: 1 },
      gain: {},
      topic: -1,
      name: t('Share the hunt', '分肉给小狗'),
    },
    {
      id: 'collar',
      spot: 'dog',
      motion: 'lift',
      needs: ['dogFeed', 'rope'],
      cost: { cord: 1, shell: 1 },
      gain: {},
      topic: -1,
      name: t('Fit a shell collar', '系贝壳项圈'),
    },
    {
      id: 'kennel',
      spot: 'dog',
      motion: 'build',
      needs: ['collar'],
      cost: { wood: 3, reed: 2 },
      gain: {},
      topic: 3,
      name: t('Build a doghouse', '搭狗窝'),
    },
    {
      id: 'fetch',
      spot: 'dog',
      motion: 'cast',
      needs: ['kennel'],
      cost: { stick: 1 },
      gain: { stick: 2, rock: 1 },
      topic: -1,
      name: t('Play fetch', '训练叼回树枝'),
    },
    {
      id: 'pluck',
      spot: 'dye',
      motion: 'pick',
      needs: ['fiber'],
      cost: {},
      gain: { herb: 3 },
      topic: -1,
      name: t('Pick indigo leaves', '采蓝草'),
    },
    {
      id: 'vat',
      spot: 'dye',
      motion: 'build',
      needs: ['pluck', 'clay'],
      cost: { mud: 3 },
      gain: {},
      topic: -1,
      name: t('Shape a dye vat', '捏染缸'),
    },
    {
      id: 'steep',
      spot: 'dye',
      motion: 'stir',
      needs: ['vat', 'fiber', 'can'],
      cost: { herb: 2, water: 1 },
      gain: { dye: 3 },
      topic: -1,
      name: t('Soak indigo', '浸泡蓝草制染料'),
    },
    {
      id: 'tie',
      spot: 'dye',
      motion: 'lift',
      needs: ['steep', 'cloth'],
      cost: { dye: 1, sail: 1 },
      gain: {},
      topic: -1,
      name: t('Tie-dye a scarf', '扎染围巾'),
    },
    {
      id: 'print',
      spot: 'dye',
      motion: 'lift',
      needs: ['tie'],
      cost: { dye: 1, reed: 1 },
      gain: {},
      topic: 2,
      name: t('Print leaf patterns', '拓印叶纹'),
    },
    {
      id: 'rack',
      spot: 'dry',
      motion: 'build',
      needs: ['fire', 'rope'],
      cost: { stick: 4, cord: 1 },
      gain: {},
      topic: -1,
      name: t('String a drying rack', '拉晾晒绳'),
    },
    {
      id: 'jerky',
      spot: 'dry',
      motion: 'lift',
      needs: ['rack'],
      cost: { meat: 1 },
      gain: { meal: 2 },
      topic: -1,
      name: t('Air-dry meat', '风干肉条'),
    },
    {
      id: 'chips',
      spot: 'dry',
      motion: 'pick',
      needs: ['jerky', 'orchard'],
      cost: { apple: 2 },
      gain: { meal: 3 },
      topic: -1,
      name: t('Slice apple rings', '切苹果圈晒干'),
    },
    {
      id: 'smoker',
      spot: 'dry',
      motion: 'build',
      needs: ['chips', 'lantern'],
      cost: { rock: 3, coal: 1 },
      gain: {},
      topic: 4,
      name: t('Build a smoker', '砌烟熏炉'),
    },
    {
      id: 'smoke',
      spot: 'dry',
      motion: 'stir',
      needs: ['smoker', 'rod'],
      cost: { fish: 2, wood: 1 },
      gain: { ration: 3 },
      topic: -1,
      name: t('Smoke the catch', '烟熏渔获'),
    },
    {
      id: 'mailbox',
      spot: 'post',
      motion: 'build',
      needs: ['house', 'board', 'kiln'],
      cost: { plank: 1, nail: 1 },
      gain: {},
      topic: -1,
      name: t('Mount a mailbox', '安信箱'),
    },
    {
      id: 'postcard',
      spot: 'post',
      motion: 'lift',
      needs: ['mailbox'],
      cost: { reed: 2, shell: 1 },
      gain: {},
      topic: -1,
      name: t('Send a beach rubbing', '寄出沙滩拓片'),
    },
    {
      id: 'parcel',
      spot: 'post',
      motion: 'pick',
      needs: ['postcard'],
      cost: {},
      gain: { seed: 4 },
      topic: -1,
      name: t('Open a seed parcel', '拆种子邮包'),
    },
    {
      id: 'reply',
      spot: 'post',
      motion: 'lift',
      needs: ['parcel'],
      cost: { feather: 1, dye: 1 },
      gain: {},
      topic: -1,
      name: t('Write to the mainland', '用羽毛笔写家书'),
    },
    {
      id: 'stamp',
      spot: 'post',
      motion: 'lift',
      needs: ['reply', 'clay', 'hive'],
      cost: { mud: 1, wax: 1 },
      gain: {},
      topic: 5,
      name: t('Carve a tide seal', '刻潮汐印章'),
    },
    {
      id: 'dowse',
      spot: 'well',
      motion: 'lift',
      needs: ['bench'],
      cost: { stick: 1 },
      gain: {},
      topic: -1,
      name: t('Locate groundwater', '探地下水脉'),
    },
    {
      id: 'sink',
      spot: 'well',
      motion: 'dig',
      needs: ['dowse'],
      cost: { rock: 5 },
      gain: {},
      topic: 1,
      name: t('Dig a well', '挖井'),
    },
    {
      id: 'bucket',
      spot: 'well',
      motion: 'build',
      needs: ['sink', 'board', 'rope'],
      cost: { plank: 1, cord: 1 },
      gain: {},
      topic: -1,
      name: t('Hoop a bucket', '箍木桶'),
    },
    {
      id: 'draw',
      spot: 'well',
      motion: 'lift',
      needs: ['bucket'],
      cost: {},
      gain: { water: 3 },
      topic: -1,
      name: t('Draw well water', '摇辘轳打水'),
    },
    {
      id: 'filter',
      spot: 'well',
      motion: 'build',
      needs: ['draw', 'lantern'],
      cost: { coal: 1, rock: 2 },
      gain: { water: 6 },
      topic: -1,
      name: t('Filter through charcoal', '木炭滤水'),
    },
    {
      id: 'teapot',
      spot: 'tea',
      motion: 'build',
      needs: ['house', 'clay'],
      cost: { mud: 2 },
      gain: {},
      topic: -1,
      name: t('Throw a teapot', '拉坯做茶壶'),
    },
    {
      id: 'tea',
      spot: 'tea',
      motion: 'stir',
      needs: ['teapot', 'fiber', 'can'],
      cost: { herb: 1, water: 1 },
      gain: { tea: 2 },
      topic: -1,
      name: t('Brew herbal tea', '冲花草茶'),
    },
    {
      id: 'sip',
      spot: 'tea',
      motion: 'eat',
      needs: ['tea'],
      cost: { tea: 1 },
      gain: {},
      topic: -1,
      name: t('Drink tea to recover', '饮茶回体力'),
    },
    {
      id: 'candy',
      spot: 'tea',
      motion: 'stir',
      needs: ['sip', 'hive', 'orchard'],
      cost: { honey: 1, apple: 1 },
      gain: { sweet: 3 },
      topic: -1,
      name: t('Simmer fruit candy', '熬水果糖'),
    },
    {
      id: 'teaSet',
      spot: 'tea',
      motion: 'lift',
      needs: ['candy'],
      cost: { sweet: 1, tea: 1 },
      gain: {},
      topic: 6,
      name: t('Set out afternoon tea', '摆下午茶'),
    },
    {
      id: 'deskBuild',
      spot: 'desk',
      motion: 'build',
      needs: ['house', 'board'],
      cost: { plank: 2 },
      gain: {},
      topic: -1,
      name: t('Assemble a desk', '拼书桌'),
    },
    {
      id: 'paper',
      spot: 'desk',
      motion: 'stir',
      needs: ['deskBuild', 'can'],
      cost: { reed: 2, water: 1 },
      gain: { paper: 3 },
      topic: -1,
      name: t('Press reed paper', '抄芦苇纸'),
    },
    {
      id: 'sketch',
      spot: 'desk',
      motion: 'lift',
      needs: ['paper', 'lantern'],
      cost: { paper: 1, coal: 1 },
      gain: {},
      topic: -1,
      name: t('Sketch the shoreline', '素描海岸线'),
    },
    {
      id: 'atlas',
      spot: 'desk',
      motion: 'lift',
      needs: ['sketch', 'rope'],
      cost: { paper: 2, cord: 1 },
      gain: {},
      topic: 0,
      name: t('Bind a tide atlas', '装订潮汐图册'),
    },
    {
      id: 'logbook',
      spot: 'desk',
      motion: 'lift',
      needs: ['atlas'],
      cost: { paper: 1 },
      gain: {},
      topic: -1,
      name: t('Record storm history', '写风暴日志'),
    },
    {
      id: 'spindle',
      spot: 'loom',
      motion: 'build',
      needs: ['cloth'],
      cost: { stick: 2, rock: 1 },
      gain: {},
      topic: -1,
      name: t('Make a spindle', '削纺锤'),
    },
    {
      id: 'spin',
      spot: 'loom',
      motion: 'lift',
      needs: ['spindle'],
      cost: { reed: 2 },
      gain: { thread: 4 },
      topic: -1,
      name: t('Spin reed yarn', '纺苇线'),
    },
    {
      id: 'curtain',
      spot: 'loom',
      motion: 'lift',
      needs: ['spin', 'cloth'],
      cost: { thread: 2, sail: 1 },
      gain: {},
      topic: 2,
      name: t('Hang curtains', '挂窗帘'),
    },
    {
      id: 'cushion',
      spot: 'loom',
      motion: 'lift',
      needs: ['curtain'],
      cost: { feather: 2, thread: 1 },
      gain: {},
      topic: -1,
      name: t('Stuff a cushion', '填羽绒坐垫'),
    },
    {
      id: 'quilt',
      spot: 'loom',
      motion: 'lift',
      needs: ['cushion'],
      cost: { thread: 2, hide: 1 },
      gain: {},
      topic: -1,
      name: t('Stitch a patchwork quilt', '缝拼布被'),
    },
    {
      id: 'oven',
      spot: 'hearth',
      motion: 'build',
      needs: ['stove', 'clay'],
      cost: { rock: 3, mud: 2 },
      gain: {},
      topic: -1,
      name: t('Lay oven bricks', '砌面包窑'),
    },
    {
      id: 'flour',
      spot: 'hearth',
      motion: 'stir',
      needs: ['oven', 'field'],
      cost: { seed: 3 },
      gain: { flour: 2 },
      topic: -1,
      name: t('Mill seed flour', '磨谷粉'),
    },
    {
      id: 'dough',
      spot: 'hearth',
      motion: 'stir',
      needs: ['flour', 'can'],
      cost: { flour: 1, water: 1 },
      gain: { dough: 2 },
      topic: -1,
      name: t('Knead dough', '揉面团'),
    },
    {
      id: 'bread',
      spot: 'hearth',
      motion: 'stir',
      needs: ['dough'],
      cost: { dough: 1, wood: 1 },
      gain: { bread: 2 },
      topic: -1,
      name: t('Bake rolls', '烤面包卷'),
    },
    {
      id: 'pudding',
      spot: 'hearth',
      motion: 'stir',
      needs: ['bread', 'hen', 'hive'],
      cost: { bread: 1, egg: 1, honey: 1 },
      gain: { meal: 5 },
      topic: 3,
      name: t('Bake bread pudding', '烤面包布丁'),
    },
    {
      id: 'catCall',
      spot: 'cat',
      motion: 'pet',
      needs: ['house'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Call the kitten down', '唤小猫下楼'),
    },
    {
      id: 'catBowl',
      spot: 'cat',
      motion: 'build',
      needs: ['catCall', 'clay'],
      cost: { mud: 1 },
      gain: {},
      topic: -1,
      name: t('Glaze a cat bowl', '给猫碗上釉'),
    },
    {
      id: 'catFood',
      spot: 'cat',
      motion: 'pet',
      needs: ['catBowl', 'rod'],
      cost: { fish: 1 },
      gain: {},
      topic: -1,
      name: t('Offer a fish', '给猫喂鱼'),
    },
    {
      id: 'catPlay',
      spot: 'cat',
      motion: 'cast',
      needs: ['catFood'],
      cost: { feather: 1, stick: 1 },
      gain: {},
      topic: -1,
      name: t('Tease with a feather wand', '挥逗猫棒'),
    },
    {
      id: 'catNap',
      spot: 'cat',
      motion: 'pet',
      needs: ['catPlay'],
      cost: { reed: 2 },
      gain: {},
      topic: -1,
      name: t('Tuck in the kitten', '给小猫铺窝'),
    },
    {
      id: 'pen',
      spot: 'goat',
      motion: 'build',
      needs: ['coop', 'rope'],
      cost: { wood: 4, cord: 1 },
      gain: {},
      topic: -1,
      name: t('Enclose a pen', '围羊圈'),
    },
    {
      id: 'goat',
      spot: 'goat',
      motion: 'pet',
      needs: ['pen', 'bell'],
      cost: { gold: 4 },
      gain: {},
      topic: -1,
      name: t('Adopt a goat', '领养山羊'),
    },
    {
      id: 'brush',
      spot: 'goat',
      motion: 'pet',
      needs: ['goat'],
      cost: { reed: 1 },
      gain: {},
      topic: -1,
      name: t('Brush its coat', '梳羊毛'),
    },
    {
      id: 'milk',
      spot: 'goat',
      motion: 'pet',
      needs: ['brush', 'field'],
      cost: { seed: 1 },
      gain: { milk: 2 },
      topic: -1,
      name: t('Milk the goat', '挤羊奶'),
    },
    {
      id: 'cheese',
      spot: 'goat',
      motion: 'stir',
      needs: ['milk', 'kiln'],
      cost: { milk: 2, salt: 1 },
      gain: { cheese: 2 },
      topic: 4,
      name: t('Press goat cheese', '压羊奶酪'),
    },
    {
      id: 'duckCall',
      spot: 'duck',
      motion: 'lift',
      needs: ['field'],
      cost: { reed: 1 },
      gain: {},
      topic: -1,
      name: t('Whittle a duck whistle', '削鸭哨'),
    },
    {
      id: 'duckFeed',
      spot: 'duck',
      motion: 'pet',
      needs: ['duckCall', 'field'],
      cost: { seed: 1 },
      gain: {},
      topic: -1,
      name: t('Scatter grain for ducks', '撒谷引鸭'),
    },
    {
      id: 'raft',
      spot: 'duck',
      motion: 'build',
      needs: ['duckFeed', 'rope'],
      cost: { stick: 4, cord: 1 },
      gain: {},
      topic: -1,
      name: t('Anchor a nesting raft', '放浮巢筏'),
    },
    {
      id: 'duckEgg',
      spot: 'duck',
      motion: 'pick',
      needs: ['raft'],
      cost: {},
      gain: { egg: 1, feather: 1 },
      topic: -1,
      name: t('Collect a duck egg', '捡鸭蛋和羽毛'),
    },
    {
      id: 'saltEgg',
      spot: 'duck',
      motion: 'stir',
      needs: ['duckEgg', 'hen', 'kiln'],
      cost: { egg: 2, salt: 1 },
      gain: { ration: 3 },
      topic: -1,
      name: t('Cure duck eggs', '腌鸭蛋'),
    },
    {
      id: 'weed',
      spot: 'flowers',
      motion: 'dig',
      needs: ['field'],
      cost: {},
      gain: { soil: 1 },
      topic: -1,
      name: t('Clear weeds', '拔草沤肥'),
    },
    {
      id: 'bulb',
      spot: 'flowers',
      motion: 'dig',
      needs: ['weed', 'field'],
      cost: { seed: 2, soil: 1 },
      gain: {},
      topic: -1,
      name: t('Plant bulbs', '埋花球'),
    },
    {
      id: 'sprinkle',
      spot: 'flowers',
      motion: 'water',
      needs: ['bulb', 'can'],
      cost: { water: 2 },
      gain: {},
      topic: -1,
      name: t('Mist the buds', '给花蕾喷水'),
    },
    {
      id: 'bouquet',
      spot: 'flowers',
      motion: 'pick',
      needs: ['sprinkle'],
      cost: {},
      gain: { flower: 3 },
      topic: -1,
      name: t('Cut a bouquet', '剪花束'),
    },
    {
      id: 'wreath',
      spot: 'flowers',
      motion: 'lift',
      needs: ['bouquet', 'rope'],
      cost: { flower: 3, cord: 1 },
      gain: {},
      topic: 5,
      name: t('Hang a flower wreath', '编花环挂门'),
    },
    {
      id: 'hello',
      spot: 'ren',
      motion: 'lift',
      needs: ['rescue'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Ask about the missing boat', '打听失踪的小船'),
    },
    {
      id: 'share',
      spot: 'ren',
      motion: 'eat',
      needs: ['hello'],
      cost: { bread: 1 },
      gain: {},
      topic: -1,
      name: t('Share fresh bread', '和澄分面包'),
    },
    {
      id: 'mend',
      spot: 'ren',
      motion: 'build',
      needs: ['share', 'kiln'],
      cost: { nail: 2, wood: 2 },
      gain: {},
      topic: -1,
      name: t('Patch a broken oar', '修断桨'),
    },
    {
      id: 'tune',
      spot: 'ren',
      motion: 'lift',
      needs: ['mend', 'kiln'],
      cost: { glass: 1, iron: 1 },
      gain: {},
      topic: 6,
      name: t('Tune the signal whistle', '调试信号哨'),
    },
    {
      id: 'promise',
      spot: 'ren',
      motion: 'lift',
      needs: ['tune'],
      cost: { flower: 1 },
      gain: {},
      topic: -1,
      name: t('Leave flowers for the crew', '为船员献花'),
    },
    {
      id: 'hookBuoy',
      spot: 'buoy',
      motion: 'cast',
      needs: ['boat', 'rope'],
      cost: { cord: 1 },
      gain: {},
      topic: -1,
      name: t('Snag a loose buoy', '勾回浮标'),
    },
    {
      id: 'barnacle',
      spot: 'buoy',
      motion: 'dig',
      needs: ['hookBuoy'],
      cost: {},
      gain: { shell: 3 },
      topic: -1,
      name: t('Scrape barnacles', '刮藤壶'),
    },
    {
      id: 'anchorBuoy',
      spot: 'buoy',
      motion: 'build',
      needs: ['barnacle', 'kiln', 'rope'],
      cost: { iron: 1, cord: 1 },
      gain: {},
      topic: 1,
      name: t('Anchor the buoy', '抛锚定标'),
    },
    {
      id: 'buoyLamp',
      spot: 'buoy',
      motion: 'lift',
      needs: ['anchorBuoy', 'hive'],
      cost: { lamp: 1 },
      gain: {},
      topic: -1,
      name: t('Light the channel', '点航道灯'),
    },
    {
      id: 'sample',
      spot: 'buoy',
      motion: 'cast',
      needs: ['buoyLamp'],
      cost: {},
      gain: { salt: 2, pearl: 1 },
      topic: -1,
      name: t('Sample deep sediment', '采海底沉积物'),
    },
    {
      id: 'untangle',
      spot: 'turtle',
      motion: 'lift',
      needs: ['boat'],
      cost: {},
      gain: { cord: 1 },
      topic: -1,
      name: t('Cut a tangled line', '割断缠线'),
    },
    {
      id: 'washShell',
      spot: 'turtle',
      motion: 'water',
      needs: ['untangle', 'can'],
      cost: { water: 1 },
      gain: {},
      topic: -1,
      name: t('Rinse the turtle', '冲洗龟背'),
    },
    {
      id: 'turtleFeed',
      spot: 'turtle',
      motion: 'pet',
      needs: ['washShell', 'fiber'],
      cost: { herb: 1 },
      gain: {},
      topic: -1,
      name: t('Offer green leaves', '喂海龟嫩叶'),
    },
    {
      id: 'tag',
      spot: 'turtle',
      motion: 'lift',
      needs: ['turtleFeed'],
      cost: { glass: 1 },
      gain: {},
      topic: -1,
      name: t('Mark the migration route', '标记洄游路线'),
    },
    {
      id: 'escort',
      spot: 'turtle',
      motion: 'cast',
      needs: ['tag'],
      cost: {},
      gain: { pearl: 2 },
      topic: 0,
      name: t('Escort hatchlings', '护送幼龟'),
    },
    {
      id: 'scan',
      spot: 'fossil',
      motion: 'lift',
      needs: ['lantern', 'hive'],
      cost: { lamp: 1 },
      gain: {},
      topic: -1,
      name: t('Light a rock fissure', '照亮岩缝'),
    },
    {
      id: 'split',
      spot: 'fossil',
      motion: 'dig',
      needs: ['scan'],
      cost: {},
      gain: { fossil: 2 },
      topic: -1,
      name: t('Split shale', '劈页岩找化石'),
    },
    {
      id: 'dust',
      spot: 'fossil',
      motion: 'lift',
      needs: ['split'],
      cost: { feather: 1, fossil: 1 },
      gain: {},
      topic: -1,
      name: t('Brush off a fossil', '轻扫化石'),
    },
    {
      id: 'castPrint',
      spot: 'fossil',
      motion: 'stir',
      needs: ['dust', 'clay'],
      cost: { mud: 2 },
      gain: {},
      topic: -1,
      name: t('Cast an imprint', '翻制化石模型'),
    },
    {
      id: 'exhibit',
      spot: 'fossil',
      motion: 'build',
      needs: ['castPrint', 'board'],
      cost: { glass: 2, plank: 1, fossil: 1 },
      gain: {},
      topic: 2,
      name: t('Build a specimen case', '装化石展柜'),
    },
    {
      id: 'listen',
      spot: 'music',
      motion: 'lift',
      needs: ['lantern'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Locate the echo', '听声辨位'),
    },
    {
      id: 'chime',
      spot: 'music',
      motion: 'dig',
      needs: ['listen', 'lantern'],
      cost: { gem: 1 },
      gain: {},
      topic: -1,
      name: t('Cut a crystal chime', '切水晶风铃'),
    },
    {
      id: 'strings',
      spot: 'music',
      motion: 'build',
      needs: ['chime', 'rope'],
      cost: { cord: 2, wood: 1 },
      gain: {},
      topic: -1,
      name: t('String a cave harp', '给岩琴上弦'),
    },
    {
      id: 'pitch',
      spot: 'music',
      motion: 'lift',
      needs: ['strings', 'kiln'],
      cost: { iron: 1 },
      gain: {},
      topic: 3,
      name: t('Match the cave pitch', '校准音高'),
    },
    {
      id: 'concert',
      spot: 'music',
      motion: 'lift',
      needs: ['pitch', 'hive'],
      cost: { lamp: 2 },
      gain: {},
      topic: -1,
      name: t('Play the homecoming song', '演奏归航曲'),
    },
  );
  jobs.push(
    {
      id: 'study0',
      spot: 'glade',
      needs: ['bottle'],
      motion: 'pick',
      cost: {},
      gain: { stick: 9 },
      topic: 0,
      name: t('Count growth rings', '测树龄取松枝'),
    },
    {
      id: 'study1',
      spot: 'falls',
      needs: ['bottle'],
      motion: 'water',
      cost: {},
      gain: { water: 8 },
      topic: 1,
      name: t('Aim the waterwheel', '校准水轮取水'),
    },
    {
      id: 'study2',
      spot: 'ruins',
      needs: ['bottle'],
      motion: 'lift',
      cost: {},
      gain: { seed: 6 },
      topic: 2,
      name: t('Read the sundial', '读日影找种子'),
    },
    {
      id: 'study3',
      spot: 'cliffs',
      needs: ['bottle'],
      motion: 'dig',
      cost: {},
      gain: { rock: 10 },
      topic: 3,
      name: t('Measure the rock face', '测岩面取石'),
    },
    {
      id: 'study4',
      spot: 'mill',
      needs: ['bottle'],
      motion: 'pick',
      cost: {},
      gain: { reed: 10 },
      topic: 4,
      name: t('Read wind signals', '看风向割苇'),
    },
    {
      id: 'study5',
      spot: 'delta',
      needs: ['bottle'],
      motion: 'pick',
      cost: {},
      gain: { worm: 8 },
      topic: 5,
      name: t('Trace the river bend', '测河弯挖饵'),
    },
    {
      id: 'study6',
      spot: 'cove',
      needs: ['bottle'],
      motion: 'pick',
      cost: {},
      gain: { shell: 10 },
      topic: 6,
      name: t('Estimate the shell harvest', '估算拾贝量'),
    },
  );
  extend(t, jobs, spots);
  Object.assign(spots, {
    winch: { map: 0, x: 82, y: -101, name: t('Ridge cable', '山谷滑索') },
    returnCable: {
      map: 0,
      x: -166,
      y: -205,
      name: t('Return cable', '返程滑索'),
    },
    carpentry: { map: 0, x: 447, y: -102, name: t('Sawmill', '林间锯木场') },
    wormflat: { map: 0, x: 546, y: 248, name: t('Worm flats', '潮泥滩') },
    timber1: { map: 0, x: 520, y: 44, name: t('Birch rise', '白桦岗') },
    timber2: { map: 0, x: 134, y: -74, name: t('Cedar bend', '杉木弯') },
    timber0: { map: 0, x: 93, y: 131, name: t('Timber grove', '伐木林') },
    building: {
      map: 0,
      x: 186,
      y: -20,
      name: t('Ridge homestead', '山下宅地'),
    },
  });
  spots.home.x = 454;
  spots.home.y = -12;
  jobs.push(
    {
      id: 'cable',
      spot: 'winch',
      needs: ['house'],
      cost: { wood: 2, cord: 1 },
      gain: {},
      topic: 1,
      name: t('Repair and ride the cable', '修好滑索，前往西岭'),
    },
    {
      id: 'kit',
      spot: 'carpentry',
      needs: ['house', 'bench'],
      cost: { plank: 2, stick: 2 },
      gain: {},
      topic: 2,
      name: t('Make a decorating kit', '制作布置工具箱'),
    },
    {
      id: 'camp-rest',
      spot: 'camp',
      needs: ['bottle'],
      cost: {},
      gain: {},
      topic: -1,
      name: t('Camp until dawn', '露营到明早'),
    },
  );
  for (const j of jobs) {
    if (
      [
        'saw',
        'board',
        'bench',
        'pick',
        'kiln',
        'smelt',
        'nails',
        'glass',
      ].includes(j.id)
    )
      j.spot = 'carpentry';
    if (j.id === 'bait') {
      j.spot = 'wormflat';
      j.motion = 'dig';
    }
    if (j.id === 'study5') j.motion = 'dig';
    const a = spots[j.spot];
    if (a.map !== 0) continue;
    if (j.id === 'study0' || a.x < 0 || a.y < -330)
      j.needs = [...new Set([...j.needs, 'cable'])];
    if (a.x > 580) j.needs = [...new Set([...j.needs, 'study2'])];
    if (j.id === 'study1') j.needs.push('study0');
    if (j.id === 'study2') j.needs.push('study1');
  }
  // Gates above use the original places; the spread-out layout moves them after.
  relocate(spots);

  return { items, spots, jobs };
}
export const has = (s: IslandSave, id: string) => s.done.includes(id);
export const daily = [
  'shell',
  'bait',
  'apple',
  'honey',
  'egg',
  'bloom',
  'seed',
  'study6',
  'crystal',
  'branch',
];
export function limit(s: IslandSave, id: string) {
  const n = daily.indexOf(id);
  return n < 0 ? Infinity : 1 + ((s.day * 7 + n * 13 + (s.climate ?? 0)) % 2);
}
export function remaining(s: IslandSave, id: string) {
  return Math.max(0, limit(s, id) - (s.harvest?.[id] ?? 0));
}
export function timed(s: IslandSave, minute: number) {
  const rollover = minute >= 1440;
  const next = rollover ? dawn(s) : { ...s };
  next.minutes = rollover ? 360 : minute;
  next.turn = Math.max(0, Math.floor(next.minutes / 60) - 6);
  return next;
}
function dawn(s: IslandSave) {
  const next = {
    ...s,
    bag: { ...s.bag },
    day: s.day + 1,
    minutes: 360,
    turn: 0,
    energy: 12,
    harvest: {},
  };
  if (next.day % 4 === 2) next.bag.plank = (next.bag.plank ?? 0) + 2;
  if (weather(next.day, next.climate) === 2 && !has(next, 'roof'))
    next.bag.wood = Math.max(0, (next.bag.wood ?? 0) - 1);
  if (
    (has(next, 'pump') || weather(next.day, next.climate) === 1) &&
    next.planted
  )
    next.watered = true;
  if (weather(next.day, next.climate) === 2 && !has(next, 'fence'))
    next.watered = false;
  if (s.farm) {
    const farm = overnight(s.farm, s.day, {
      day: next.day,
      season: s.season ?? s.farm.season ?? 0,
      rain: weather(next.day, next.climate) > 0,
    });
    next.farm = farm;
    if (farm.paid) next.bag.gold = (next.bag.gold ?? 0) + farm.paid;
  }
  return next;
}
export function fieldJobs(s: IslandSave, jobs: Job[]) {
  return jobs.map((j) => {
    const count = s.harvest?.[j.id] ?? 0;
    const source = daily.indexOf(j.id);
    const spot =
      j.id === 'chop'
        ? ['grove', 'timber1', 'timber2'][(s.timber ?? 0) % 3]
        : j.spot;
    const gain =
      source < 0
        ? j.gain
        : Object.fromEntries(
            Object.entries(j.gain).map(([key, n]) => [
              key,
              Math.max(
                1,
                n -
                  2 +
                  (((s.climate ?? 0) + s.day * 3 + source * 7 + count * 2) % 5),
              ),
            ]),
          );
    const roll =
      ((s.climate ?? 0) * 71 +
        (s.actions ?? 0) * 37 +
        j.id.length * 13 +
        j.id.charCodeAt(0)) %
      100;
    const quest =
      [
        'rope',
        'axe',
        'bench',
        'saw',
        'board',
        'house',
        'roast',
        'fire',
        'track',
        'fiber',
        'branch',
        'flint',
        'cloth',
        'hull',
        'mast',
        'boat',
        'rescue',
        'light',
        'festival',
        'bell',
        'pier',
        'rod',
        'hook',
        'grill',
        'chart',
        'mirror',
        'compass',
        'lens',
        'glass',
        'pick',
        'nails',
        'cable',
        'kit',
      ].includes(j.id) || j.id.startsWith('study');
    return {
      ...j,
      spot,
      gain,
      topic: quest ? (roll < 78 ? Math.max(0, j.topic) : -1) : j.topic,
    };
  });
}
export function allowed(s: IslandSave, j: Job) {
  if (!remaining(s, j.id)) return false;
  if (j.seasonal && (s.care?.[j.seasonal.zone] ?? 0) !== j.seasonal.phase)
    return false;
  if (!j.needs.every((d) => has(s, d))) return false;
  if (
    ['camp-rest', 'rest', 'eat', 'sip', 'brush', 'catPlay', 'concert'].includes(
      j.id,
    )
  )
    return true;
  if (j.id === 'sow') return !s.planted;
  if (j.id === 'irrigate') return s.planted > 0 && !s.watered;
  if (j.id === 'carrot') return s.watered && s.day > s.planted;
  return !has(s, j.id) || Object.keys(j.gain).length > 0;
}
export const afford = (s: IslandSave, j: Job) =>
  Object.entries(j.cost).every(([key, n]) => s.bag[key] >= n);
export function complete(s: IslandSave, j: Job) {
  if (!allowed(s, j) || !afford(s, j)) return s;
  const bag = { ...s.bag };
  for (const [key, n] of Object.entries(j.cost)) bag[key] -= n;
  for (const [key, n] of Object.entries(j.gain))
    bag[key] =
      (bag[key] || 0) + n * (j.id === 'chop' && has(s, 'upgrade') ? 2 : 1);
  const v = { ...s, bag, done: has(s, j.id) ? s.done : [...s.done, j.id] };
  if (j.id === 'bottle') bag.bottle = 1;
  v.actions = (s.actions ?? 0) + 1;
  if (j.id === 'chop') v.timber = (s.timber ?? 0) + 1;
  if (daily.includes(j.id))
    v.harvest = { ...s.harvest, [j.id]: (s.harvest?.[j.id] ?? 0) + 1 };
  if (j.id === 'rest' || j.id === 'camp-rest') return dawn(v);
  if (j.id === 'sow') v.planted = v.day;
  if (j.id === 'irrigate') v.watered = true;
  if (j.id === 'carrot') {
    v.planted = 0;
    v.watered = false;
  }
  return j.seasonal ? restoreField(v, j) : v;
}
export const portals: Record<string, number> = {
  home: 1,
  dock: 2,
  rocks: 3,
  exit: 0,
};
export function passage(s: IslandSave, id: string) {
  return id === 'exit'
    ? s.map !== 0
    : has(s, { home: 'house', dock: 'boat', rocks: 'lantern' }[id] || '');
}
// First day is clear. One storm per five-day cycle, with a safe day between storms.
export function weather(day: number, climate = 0) {
  if (day === 1) return 0;
  const slot = day % 5;
  const cycle = Math.floor((day - 1) / 5);
  const wind = (climate * (cycle + 3) + cycle * 7) % 4;
  if (slot === [0, 2, 3, 4][wind]) return 2;
  return (day + climate) % 3 === 0 ? 1 : 0;
}
export const storm = (s: IslandSave) =>
  weather(s.day, s.climate) === 2 && !has(s, 'harbor');
