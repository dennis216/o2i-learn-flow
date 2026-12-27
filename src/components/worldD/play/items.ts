// The sandbox game's catalogue (round 9). Everything here belongs to the
// local trial: it is kept apart from the real game's bag, coins and prices.
import type { Crop } from './crops9.ts';
import { fill } from './names.ts';
export type Cat = 'tool' | 'seed' | 'crop' | 'fruit' | 'goods' | 'material' | 'ore' | 'place' | 'food' | 'fish' | 'bug' | 'relic' | 'rare';
export type Item = { id: string; cat: Cat; zh: string; en: string; sell?: number; buy?: number; energy?: number; d: [string, string] };
export type Season = 0 | 1 | 2 | 3;
export type CropRule = { days: [number, number, number, number, number]; regrow?: number; yield: [number, number]; seasons: Season[]; sell: number; seed: number; zh: string; en: string; support?: boolean };
/** days: nights from seed to sprout, to seedling, to growing, to flower,
 * to ripe. All of them only pass on watered nights. */
export const CROP_RULES: Record<Crop, CropRule> = {
  carrot: { days: [1, 1, 1, 0, 1], yield: [1, 2], seasons: [0, 2], sell: 28, seed: 8, zh: '胡萝卜', en: 'Carrot' },
  potato: { days: [1, 1, 1, 1, 1], yield: [2, 3], seasons: [0, 2], sell: 24, seed: 14, zh: '土豆', en: 'Potato' },
  strawberry: { days: [1, 1, 2, 1, 1], regrow: 3, yield: [1, 3], seasons: [0, 1], sell: 36, seed: 45, zh: '草莓', en: 'Strawberry' },
  cabbage: { days: [1, 1, 2, 1, 1], yield: [1, 1], seasons: [0, 2, 3], sell: 74, seed: 30, zh: '卷心菜', en: 'Cabbage' },
  tulip: { days: [1, 1, 1, 0, 1], yield: [1, 1], seasons: [0], sell: 30, seed: 10, zh: '郁金香', en: 'Tulip' },
  tomato: { days: [1, 1, 2, 1, 1], regrow: 3, yield: [2, 3], seasons: [1, 2], sell: 26, seed: 35, zh: '番茄', en: 'Tomato', support: true },
  corn: { days: [1, 2, 2, 1, 1], regrow: 4, yield: [2, 2], seasons: [1, 2], sell: 34, seed: 40, zh: '玉米', en: 'Corn' },
  blueberry: { days: [1, 2, 2, 1, 1], regrow: 3, yield: [3, 4], seasons: [1], sell: 22, seed: 50, zh: '蓝莓', en: 'Blueberry' },
  sunflower: { days: [1, 1, 2, 1, 1], yield: [1, 1], seasons: [1, 2], sell: 62, seed: 28, zh: '向日葵', en: 'Sunflower' },
  wheat: { days: [1, 1, 1, 0, 1], yield: [2, 3], seasons: [0, 1, 2], sell: 14, seed: 5, zh: '小麦', en: 'Wheat' },
  pumpkin: { days: [1, 2, 2, 2, 1], yield: [1, 1], seasons: [2], sell: 150, seed: 55, zh: '南瓜', en: 'Pumpkin' },
  grape: { days: [1, 2, 2, 1, 1], regrow: 3, yield: [2, 3], seasons: [1, 2], sell: 40, seed: 60, zh: '葡萄', en: 'Grape', support: true },
};
export type Fruit = 'apple' | 'orange' | 'peach' | 'pear' | 'cherry';
export const FRUITS: Record<Fruit, { zh: string; en: string; sell: number; sapling: number; season: Season }> = {
  apple: { zh: '苹果', en: 'Apple', sell: 32, sapling: 180, season: 2 },
  orange: { zh: '橙子', en: 'Orange', sell: 34, sapling: 190, season: 1 },
  peach: { zh: '桃子', en: 'Peach', sell: 38, sapling: 200, season: 1 },
  pear: { zh: '梨', en: 'Pear', sell: 34, sapling: 190, season: 2 },
  cherry: { zh: '樱桃', en: 'Cherry', sell: 30, sapling: 170, season: 0 },
};
const I = (id: string, cat: Cat, zh: string, en: string, dz: string, de: string, o: Partial<Item> = {}): Item => ({ id, cat, zh, en, d: [de, dz], ...o });
const list: Item[] = [
  I('hoe', 'tool', '锄头', 'Hoe', '翻开草地，做成能播种的土。', 'Turns grass into soil you can plant in.', { buy: 60 }),
  I('can', 'tool', '水壶', 'Watering can', '给作物浇水，水用不完。', 'Waters crops. It never runs dry.', { buy: 60 }),
  I('scythe', 'tool', '镰刀', 'Scythe', '割草、收小麦。', 'Cuts weeds and harvests wheat.', { buy: 40 }),
  I('axe', 'tool', '斧头', 'Axe', '劈开地上的树枝和木桩。', 'Splits fallen branches and stumps.', { buy: 80 }),
  I('pick', 'tool', '镐子', 'Pickaxe', '敲碎石头和矿石；也能把翻开的土填平。', 'Breaks stones and ore; also levels tilled soil.', { buy: 80 }),
  I('basket', 'tool', '收获篮', 'Harvest basket', '一次收下身边所有成熟的作物。', 'Picks every ripe crop within reach.', { buy: 120 }),
  ...(Object.keys(CROP_RULES) as Crop[]).flatMap((k) => {
    const c = CROP_RULES[k], n = c.days.reduce((a, b) => a + b, 0);
    return [
      I('seed_' + k, 'seed', c.zh + '种子', c.en + ' seeds', `浇水后约 ${n} 天成熟${c.regrow ? `，之后每 ${c.regrow} 天再收` : ''}。`, `Ripe after ${n} watered days${c.regrow ? `, then every ${c.regrow}` : ''}.`, { buy: c.seed, sell: Math.floor(c.seed / 3) }),
      I(k, 'crop', c.zh, c.en, '自己种出来的。可以吃、卖，或者送给镇上的人。', 'Home grown. Eat it, sell it or give it away.', { sell: c.sell, energy: k === 'tulip' || k === 'wheat' ? undefined : 8 + Math.round(c.sell / 8) }),
    ];
  }),
  ...(Object.keys(FRUITS) as Fruit[]).flatMap((k) => {
    const c = FRUITS[k];
    return [I('sapling_' + k, 'seed', c.zh + '树苗', c.en + ' sapling', '种在开阔的草地上，周围留一格空地。', 'Plant on open grass with a tile of space around it.', { buy: c.sapling, sell: 40 }), I(k, 'fruit', c.zh, c.en, '从果树上摘下来的。', 'Picked from the tree.', { sell: c.sell, energy: 14 })];
  }),
  I('egg', 'goods', '鸡蛋', 'Egg', '鸡舍里捡到的，还是温的。', 'Still warm from the coop.', { sell: 26, energy: 10 }),
  I('duckegg', 'goods', '鸭蛋', 'Duck egg', '比鸡蛋大一圈，壳带一点青。', 'Bigger than a hen’s, a little blue.', { sell: 38, energy: 12 }),
  I('milk', 'goods', '牛奶', 'Milk', '清早挤的。', 'From this morning.', { sell: 60, energy: 24 }),
  I('wool', 'goods', '羊毛', 'Wool', '蓬松干净，可以卖给裁缝。', 'Clean and springy.', { sell: 80 }),
  I('hay', 'material', '干草', 'Hay', '收小麦时会得到，喂一次动物会多产一份。', 'Comes with the wheat. A treat brings one more egg or pail.', { sell: 4, buy: 10 }),
  I('wood', 'material', '木头', 'Wood', '做家具和工具的材料。', 'For building and crafting.', { sell: 2, buy: 6 }),
  I('stone', 'material', '石头', 'Stone', '铺路、做机器都要用。', 'For paths and machines.', { sell: 2, buy: 8 }),
  I('fiber', 'material', '草纤维', 'Fiber', '割草得到，做稻草人会用到。', 'From cut weeds. A scarecrow needs some.', { sell: 1 }),
  I('fert', 'material', '堆肥', 'Compost', '撒在翻开的土上，作物会快一天成熟。', 'Spread on soil: the crop ripens a day sooner.', { sell: 5, buy: 25 }),
  I('coal', 'ore', '煤', 'Coal', '熔矿石的燃料。', 'Fuel for smelting.', { sell: 12, buy: 40 }),
  I('copper', 'ore', '铜矿石', 'Copper ore', '浅层矿道里最多。', 'Common in the upper galleries.', { sell: 9, buy: 30 }),
  I('iron', 'ore', '铁矿石', 'Iron ore', '第 4 层往下能找到。', 'Found from level 4 down.', { sell: 16, buy: 60 }),
  I('gold', 'ore', '金矿石', 'Gold ore', '深处的岩浆层才有。', 'Only in the deep, hot galleries.', { sell: 40 }),
  I('copperbar', 'ore', '铜锭', 'Copper bar', '铁匠铺熔炼：5 铜矿石 + 1 煤。', 'Smelted at the blacksmith’s: 5 ore + 1 coal.', { sell: 60 }),
  I('ironbar', 'ore', '铁锭', 'Iron bar', '铁匠铺熔炼：5 铁矿石 + 1 煤。', 'Smelted at the blacksmith’s: 5 ore + 1 coal.', { sell: 110 }),
  I('quartz', 'ore', '石英', 'Quartz', '六棱柱，敲起来声音很脆。', 'A six-sided prism that rings when tapped.', { sell: 35 }),
  I('amethyst', 'ore', '紫晶', 'Amethyst', '水晶洞里的紫色晶体。', 'Violet crystal from the crystal cave.', { sell: 90 }),
  I('topaz', 'ore', '黄玉', 'Topaz', '岩浆层的蜜色宝石。', 'Honey-colored stone from the deep.', { sell: 120 }),
  I('sprinkler', 'place', '洒水器', 'Sprinkler', '每天早晨给周围八格浇水。', 'Waters the eight tiles around it each morning.', { sell: 60 }),
  I('scarecrow', 'place', '稻草人', 'Scarecrow', '立在田里，麻雀喜欢停在它帽子上。', 'Stands in the field. Sparrows like its hat.', { sell: 20 }),
  I('trellis', 'place', '作物支架', 'Crop support', '番茄和葡萄的架子，立着的那格会多收一个。', 'For tomatoes and grapes: one more at harvest.', { sell: 8 }),
  I('chest', 'place', '储物箱', 'Chest', '放在地上，能存 24 种东西。', 'Place it anywhere. Holds 24 kinds of items.', { sell: 20 }),
  I('fence', 'place', '木栅栏', 'Fence', '自己围一块地。', 'Fence off a plot of your own.', { sell: 1 }),
  I('stonepath', 'place', '石板路', 'Stone path', '铺在草地或土上。', 'Lay it over grass or soil.', { sell: 1 }),
  I('bread', 'food', '面包', 'Bread', '面包房早上六点出炉。', 'Out of the oven at six.', { sell: 20, buy: 45, energy: 40 }),
  I('soup', 'food', '南瓜浓汤', 'Pumpkin soup', '餐厅的招牌。', 'What the restaurant is known for.', { sell: 60, buy: 110, energy: 80 }),
  I('salad', 'food', '农家沙拉', 'Farm salad', '卷心菜、胡萝卜和一点柠檬。', 'Cabbage, carrot and a little lemon.', { sell: 40, buy: 75, energy: 55 }),
  I('sardine', 'fish', '沙丁鱼', 'Sardine', '港口最常见的鱼。', 'The most common fish off the pier.', { sell: 22 }),
  I('trout', 'fish', '鳟鱼', 'Trout', '喜欢急流。', 'Likes quick water.', { sell: 40 }),
  I('snapper', 'fish', '红鲷', 'Red snapper', '外海才有。', 'From the open sea.', { sell: 66 }),
  I('rod', 'tool', '钓竿', 'Fishing rod', '在岸边或码头对着水面用。', 'Use it facing water, from the bank or a pier.', { buy: 120 }),
  // ---- round 11: the town's kitchens
  I('flour', 'material', '面粉', 'Flour', '水磨坊磨的，还带着麦香。', 'Ground at the water mill.', { sell: 46 }),
  I('coffee', 'food', '热咖啡', 'Coffee', '{cora}用了二十一颗豆子。', '{cora} used twenty-one beans.', { sell: 12, buy: 30, energy: 45 }),
  I('cake', 'food', '草莓蛋糕', 'Strawberry cake', '面粉、糖和黄油，三比二比一。', 'Flour, sugar and butter: three, two, one.', { sell: 40, buy: 70, energy: 60 }),
  I('icecream', 'food', '冰淇淋', 'Ice cream', '海边小亭的，走快点，会化。', 'From the ice cream stand. Walk fast, it melts.', { sell: 14, buy: 35, energy: 50 }),
  I('tea', 'food', '草药茶', 'Herb tea', '{xu}泡的，微苦回甘。', '{xu}’s blend: bitter, then sweet.', { sell: 10, energy: 40 }),
  I('smokedfish', 'food', '熏鱼', 'Smoked fish', '果木慢熏，能放很久。', 'Slowly smoked over fruit wood.', { sell: 95, energy: 45 }),
  I('omelette', 'food', '番茄炒蛋', 'Tomato and eggs', '家的味道。', 'Tastes of home.', { sell: 70, energy: 60 }),
  I('jam', 'food', '果酱', 'Jam', '一整个夏天装进瓶子里。', 'A whole summer in a jar.', { sell: 110, energy: 50 }),
  I('sashimi', 'food', '海鲜拼盘', 'Seafood platter', '{rosa}说要按斐波那契摆盘。', '{rosa} plates it in Fibonacci numbers.', { sell: 130, energy: 70 }),
  I('honey', 'food', '蜂蜜', 'Honey', '蜂箱排成六边形，蜜也是。', 'From hives set out in a hexagon.', { sell: 24, buy: 60, energy: 50 }),
  I('coconut', 'food', '椰子', 'Coconut', '摇一摇，里面有水声。', 'Shake it: there is a small sea inside.', { sell: 14, buy: 40, energy: 35 }),
  I('postcard', 'goods', '明信片', 'Postcard', '画的是傍晚的海港，送人正好。', 'The harbor at dusk. Makes a nice gift.', { sell: 5, buy: 20 }),
  I('seashellbox', 'goods', '贝壳盒', 'Shell box', '盒盖上拼着一圈贝壳，数一数是十三枚。', 'Thirteen shells in a ring on the lid.', { sell: 20, buy: 65 }),
  // ---- more fish: each has its own water
  I('carp', 'fish', '鲤鱼', 'Carp', '湖和池塘里慢悠悠的大鱼。', 'Big and slow, in ponds and lakes.', { sell: 34 }),
  I('smelt', 'fish', '银鱼', 'Smelt', '透明得能看见骨头，喜欢上游。', 'Clear as glass, from the upper river.', { sell: 30 }),
  I('squid', 'fish', '鱿鱼', 'Squid', '天黑以后才靠近码头。', 'Comes to the piers after dark.', { sell: 58 }),
  I('puffer', 'fish', '河豚', 'Puffer', '一生气就变成球。', 'Puffs into a sphere when upset.', { sell: 72 }),
  I('tuna', 'fish', '金枪鱼', 'Tuna', '只从离岛的深水里来。', 'Only from the deep water off the islets.', { sell: 96 }),
  I('lantern', 'fish', '灯笼鱼', 'Lantern fish', '住在矿洞的地下湖里，自己带灯。', 'Lives in the mine’s dark pools and brings its own lamp.', { sell: 88 }),
  // ---- insects
  I('whitefly', 'bug', '菜粉蝶', 'Cabbage white', '春夏的田边到处都是。', 'Common by the fields in spring and summer.', { sell: 12 }),
  I('morpho', 'bug', '蓝闪蝶', 'Blue morpho', '雨林里一闪一闪的蓝。', 'A blue flash in the rainforest.', { sell: 60 }),
  I('dragonfly', 'bug', '蜻蜓', 'Dragonfly', '贴着水面飞。', 'Skims the water.', { sell: 24 }),
  I('ladybug', 'bug', '七星瓢虫', 'Ladybug', '七个点，不多不少。', 'Seven spots, no more, no less.', { sell: 16 }),
  I('firefly', 'bug', '萤火虫', 'Firefly', '夏夜的草地上。', 'On summer lawns after dark.', { sell: 30 }),
  I('beetle', 'bug', '独角仙', 'Rhino beetle', '森林里的大力士。', 'The strong one of the forest.', { sell: 48 }),
  I('cricket', 'bug', '蟋蟀', 'Cricket', '数它一分钟叫几声，能算出气温。', 'Count its chirps and you know the temperature.', { sell: 18 }),
  I('snowmoth', 'bug', '雪蛾', 'Snow moth', '只在冬天飞，翅膀像霜。', 'Flies only in winter, wings like frost.', { sell: 55 }),
  // ---- fossils, relics, manuscripts, rare plants, keepsakes
  I('ammonite', 'relic', '菊石', 'Ammonite', '一圈一圈，是对数螺线。', 'Coil after coil: a logarithmic spiral.', { sell: 70 }),
  I('trilobite', 'relic', '三叶虫', 'Trilobite', '五亿年前的左右对称。', 'Symmetry, five hundred million years old.', { sell: 85 }),
  I('leaffossil', 'relic', '蕨叶化石', 'Fern fossil', '每片小叶都像整片大叶。', 'Every leaflet looks like the whole leaf.', { sell: 60 }),
  I('bigbone', 'relic', '巨兽骨', 'Great bone', '博物馆的石台等的就是它。', 'The plinth in the museum is waiting for this.', { sell: 120 }),
  I('shard', 'relic', '彩陶片', 'Painted shard', '花纹每隔四格重复一次。', 'Its pattern repeats every fourth square.', { sell: 45 }),
  I('rods', 'relic', '铜算筹', 'Counting rods', '一横当五，一竖当一。', 'A bar is five, a stroke is one.', { sell: 80 }),
  I('oldcoin', 'relic', '方孔古币', 'Old coin', '外圆内方。', 'Round outside, square inside.', { sell: 50 }),
  I('stonebell', 'relic', '石铃', 'Stone bell', '敲两下，会相差一个八度。', 'Its two sides ring an octave apart.', { sell: 90 }),
  I('page1', 'rare', '手稿：直角', 'Manuscript: right angles', '画着三个正方形，围住一个三角形。', 'Three squares around one triangle.', {}),
  I('page2', 'rare', '手稿：圆', 'Manuscript: the circle', '把圆切成细条，再排成长方形。', 'A circle cut into slivers and laid out as a rectangle.', {}),
  I('page3', 'rare', '手稿：数列', 'Manuscript: sequences', '1, 1, 2, 3, 5, 8……旁边画着一朵花。', '1, 1, 2, 3, 5, 8… and a flower beside it.', {}),
  I('page4', 'rare', '手稿：曲线', 'Manuscript: curves', '两条轴，一条潮水一样的线。', 'Two axes and a line like the tide.', {}),
  I('clover', 'rare', '四叶草', 'Four-leaf clover', '草原上一万株里有一株。', 'One in ten thousand on the prairie.', { sell: 40 }),
  I('orchid', 'rare', '幽兰', 'Ghost orchid', '雨林树荫里的白花。', 'White, in the deepest jungle shade.', { sell: 75 }),
  I('glowshroom', 'rare', '夜光蘑菇', 'Glowing mushroom', '天越黑越亮。', 'The darker it is, the brighter it gets.', { sell: 55 }),
  I('snowlotus', 'rare', '雪莲', 'Snow lotus', '长在高山的石缝里。', 'Grows between the high rocks.', { sell: 90 }),
  I('starsand', 'rare', '星沙', 'Star sand', '每一粒都是五角星。', 'Every grain is a five-pointed star.', { sell: 35 }),
  I('seaglass', 'rare', '海玻璃', 'Sea glass', '海浪磨了几十年。', 'Ground smooth by decades of waves.', { sell: 28 }),
  I('pearl', 'rare', '珍珠', 'Pearl', '几乎是完美的球。', 'Very nearly a perfect sphere.', { sell: 140 }),
  I('oldkey', 'rare', '生锈的钥匙', 'Rusty key', '随信寄来的，只有半截，柄上刻着 ∞。', 'It came with the letter. Only half a key, with ∞ cut into the bow.', {}),
  I('net', 'tool', '捕虫网', 'Insect net', '拿着它，慢慢走近小虫，按使用键。跑动会把它们吓跑。', 'Hold it, walk up slowly and use it. Running scares them off.', { buy: 80 }),
];
for (const i of list) i.d = fill(i.d);
export const ITEMS: Record<string, Item> = Object.fromEntries(list.map((i) => [i.id, i]));
export const STACK = (id: string) => (ITEMS[id]?.cat === 'tool' ? 1 : 99);
export type Recipe = { id: string; n: number; need: [string, number][] };
export const RECIPES: Recipe[] = [
  { id: 'fence', n: 2, need: [['wood', 2]] },
  { id: 'stonepath', n: 2, need: [['stone', 1]] },
  { id: 'chest', n: 1, need: [['wood', 20]] },
  { id: 'scarecrow', n: 1, need: [['wood', 12], ['fiber', 10]] },
  { id: 'trellis', n: 2, need: [['wood', 5]] },
  { id: 'sprinkler', n: 1, need: [['copperbar', 1], ['stone', 5]] },
];
