import type { Job, Spot, Bag } from './island';
import type { Translate } from './islandQuestions';
export const outposts = [
  'wind',
  'fern',
  'ridge',
  'glasshill',
  'orchid',
  'night',
  'rail',
  'pasture',
  'saltern',
  'pressroom',
];
export function extend(t: Translate, jobs: Job[], spots: Record<string, Spot>) {
  const sites: {
    id: string;
    x: number;
    y: number;
    entry: string;
    name: string;
    steps: [string, Bag, Bag, string][];
  }[] = [
    {
      id: 'wind',
      x: -508,
      y: -411,
      entry: 'bottle',
      name: t('Wind pass', '风口山隘'),
      steps: [
        ['pick', {}, { stick: 3 }, t('Gather kite spars', '捡风筝骨架')],
        ['lift', { stick: 2 }, {}, t('Assemble a wind vane', '拼风向标')],
        ['build', { reed: 2 }, {}, t('Braid a windsock', '编风袋')],
        ['lift', {}, { reed: 4 }, t('Collect ribbon grass', '采缎带草')],
        ['build', { stick: 1, reed: 1 }, {}, t('Frame a kite', '扎风筝')],
        [
          'cast',
          { cord: 1 },
          { feather: 2 },
          t('Test the updraft', '试飞测上升气流'),
        ],
        ['dig', { rock: 2 }, {}, t('Set cliff anchors', '钉崖钉')],
        ['lift', { feather: 1 }, {}, t('Balance a glider', '调滑翔翼配重')],
        ['play', {}, { seed: 3 }, t('Sound a wind harp', '拨响风弦琴')],
        [
          'build',
          { cord: 1, stick: 2 },
          {},
          t('Raise the sky pennant', '升山口三角旗'),
        ],
      ],
    },
    {
      id: 'fern',
      x: -555,
      y: 62,
      entry: 'track',
      name: t('Mushroom trail', '菌菇步道'),
      steps: [
        ['pick', {}, { herb: 4 }, t('Collect wild mint', '采野薄荷')],
        ['dig', {}, { mud: 3 }, t('Lift a spore sample', '取孢子土样')],
        ['water', { water: 1 }, {}, t('Wet the moss bed', '润湿苔床')],
        ['build', { wood: 1 }, {}, t('Notch a mushroom log', '刻菌木')],
        ['lift', { mud: 1 }, {}, t('Start a culture bed', '移植菌床')],
        ['pick', {}, { meal: 2 }, t('Gather edible caps', '采食用菌')],
        [
          'stir',
          { herb: 1, water: 1 },
          { meal: 4 },
          t('Brew mushroom broth', '煮野菌清汤'),
        ],
        ['lift', { reed: 1 }, {}, t('Hang a shade mat', '挂蔽日席')],
        ['dig', {}, { soil: 3 }, t('Turn leaf litter', '翻腐叶土')],
        ['build', { wood: 2 }, {}, t('Lay a forest boardwalk', '铺林间栈道')],
      ],
    },
    {
      id: 'ridge',
      x: -232,
      y: -512,
      entry: 'branch',
      name: t('Firewatch ridge', '瞭望山脊'),
      steps: [
        ['lift', {}, { rock: 3 }, t('Stack a cairn', '垒路标石')],
        ['build', { stick: 3 }, {}, t('Make a survey tripod', '扎测量脚架')],
        ['lift', { cord: 1 }, {}, t('Drop a plumb line', '垂铅线')],
        ['dig', { rock: 2 }, {}, t('Cut stair footholds', '凿登山脚窝')],
        ['build', { wood: 2 }, {}, t('Repair a rope rail', '修山路护栏')],
        ['pick', {}, { stick: 6 }, t('Gather storm debris', '捡断木')],
        ['build', { wood: 1 }, {}, t('Fit a sighting board', '装瞄准板')],
        ['lift', {}, { seed: 4 }, t('Chart the treeline', '标林线留种')],
        ['play', {}, {}, t('Send a patrol signal', '吹巡山号')],
        [
          'build',
          { rock: 3, wood: 2 },
          {},
          t('Finish the watch post', '盖护林哨所'),
        ],
      ],
    },
    {
      id: 'glasshill',
      x: 113,
      y: -478,
      entry: 'bench',
      name: t('Sandstone terrace', '砂岩台地'),
      steps: [
        ['dig', {}, { rock: 6 }, t('Split sandstone', '开砂岩')],
        ['lift', {}, { mud: 4 }, t('Sort river grit', '淘砂砾')],
        ['build', { rock: 3 }, {}, t('Set a grinding stone', '架磨石')],
        ['dig', {}, { shell: 3 }, t('Extract shell impressions', '凿贝印')],
        [
          'stir',
          { shell: 1, mud: 1 },
          { glass: 2 },
          t('Fuse shell glaze', '熔贝釉'),
        ],
        ['build', { glass: 1 }, {}, t('Set a prism', '装分光棱镜')],
        ['lift', { glass: 1 }, {}, t('Polish a sun filter', '磨滤光片')],
        ['water', { water: 1 }, {}, t('Cool the cutter', '水冷切割片')],
        ['lift', {}, { glass: 3 }, t('Recover colored shards', '收彩色玻璃片')],
        [
          'build',
          { glass: 2, wood: 1 },
          {},
          t('Set a mosaic arch', '砌彩窗拱门'),
        ],
      ],
    },
    {
      id: 'orchid',
      x: 458,
      y: -469,
      entry: 'fiber',
      name: t('Cloud garden', '云雾花园'),
      steps: [
        ['dig', {}, { soil: 3 }, t('Clear a seed terrace', '整梯田')],
        ['lift', { reed: 2 }, {}, t('Make seed tape', '做种带')],
        ['dig', { seed: 1 }, {}, t('Bury lily bulbs', '埋百合球')],
        ['water', { water: 1 }, {}, t('Collect morning dew', '接露灌花')],
        ['pick', {}, { flower: 4 }, t('Pick lilies', '剪百合')],
        ['build', { stick: 2 }, {}, t('Train climbing vines', '搭藤架')],
        ['pet', { flower: 1 }, {}, t('Attract butterflies', '引蝶授粉')],
        ['pick', {}, { seed: 6 }, t('Harvest seed pods', '收种荚')],
        [
          'lift',
          { flower: 1, reed: 1 },
          {},
          t('Press a flower bookmark', '压花书签'),
        ],
        [
          'build',
          { wood: 1, glass: 2 },
          {},
          t('Glaze the greenhouse', '给温室装玻璃'),
        ],
      ],
    },
    {
      id: 'night',
      x: 904,
      y: -430,
      entry: 'house',
      name: t('Night observatory', '星夜观测站'),
      steps: [
        ['lift', {}, { rock: 2 }, t('Level the telescope base', '校平镜座')],
        ['build', { plank: 1 }, {}, t('Mount the tripod head', '装云台')],
        ['lift', { glass: 1 }, {}, t('Align the finder', '校寻星镜')],
        ['play', {}, {}, t('Time a star transit', '恒星过中天计时')],
        ['dig', {}, { ore: 2 }, t('Recover meteor fragments', '挖陨石碎片')],
        ['build', { iron: 1 }, {}, t('Install a tracking gear', '装跟踪齿轮')],
        ['lift', {}, { seed: 3 }, t('Calibrate a moon dial', '校月晷')],
        ['lift', { glass: 1 }, {}, t('Fit a blue filter', '装蓝色滤镜')],
        ['play', {}, {}, t('Record a pulsar rhythm', '记录星脉冲')],
        ['build', { plank: 2 }, {}, t('Open the sliding roof', '开观测穹顶')],
      ],
    },
    {
      id: 'rail',
      x: 1080,
      y: -197,
      entry: 'pick',
      name: t('Ore railway', '山地矿轨'),
      steps: [
        ['dig', {}, { ore: 3 }, t('Clear a rockfall', '清塌方')],
        ['lift', { wood: 2 }, {}, t('Lay sleepers', '铺枕木')],
        ['build', { iron: 1 }, {}, t('Bolt the rail', '锁钢轨')],
        ['dig', {}, { coal: 3 }, t('Fill a coal cart', '装煤车')],
        ['build', { wood: 1 }, {}, t('Cut a brake block', '削刹车块')],
        ['lift', { rock: 2 }, {}, t('Balance the cart', '平衡矿车')],
        ['water', { water: 1 }, {}, t('Flush the axle', '洗车轴')],
        ['build', { iron: 1 }, {}, t('Fit a switch lever', '装道岔')],
        ['cast', {}, { ore: 4 }, t('Dispatch a test car', '试放矿车')],
        ['build', { wood: 2 }, {}, t('Open the freight shed', '开货运棚')],
      ],
    },
    {
      id: 'pasture',
      x: 1052,
      y: 80,
      entry: 'field',
      name: t('Highland meadow', '山顶草场'),
      steps: [
        ['pick', {}, { reed: 5 }, t('Cut hay', '割干草')],
        ['build', { plank: 1 }, {}, t('Build a manger', '做草槽')],
        ['pet', { reed: 1 }, {}, t('Call the alpaca', '唤羊驼')],
        ['water', { water: 1 }, {}, t('Fill the trough', '添饮水')],
        ['pet', {}, { thread: 3 }, t('Shear fleece', '剪绒毛')],
        ['stir', { thread: 1, water: 1 }, {}, t('Wash the fleece', '清洗羊绒')],
        ['lift', { thread: 1 }, {}, t('Felt a saddle pad', '压鞍垫')],
        ['build', { wood: 1 }, {}, t('Hang a paddock gate', '装牧门')],
        [
          'pet',
          { reed: 1 },
          { soil: 3 },
          t('Turn the grazing strip', '轮换牧区'),
        ],
        [
          'build',
          { stick: 2, thread: 1 },
          {},
          t('Rig a shade canopy', '支遮阳篷'),
        ],
      ],
    },
    {
      id: 'saltern',
      x: 938,
      y: 237,
      entry: 'kiln',
      name: t('Salt pans', '海盐梯池'),
      steps: [
        ['dig', {}, { mud: 4 }, t('Clear a brine channel', '挖卤渠')],
        ['build', { mud: 2 }, {}, t('Seal the pan floor', '夯池底')],
        ['water', {}, { water: 3 }, t('Pump seawater', '引潮水')],
        ['lift', { wood: 1 }, {}, t('Set a sluice gate', '立闸板')],
        ['stir', { water: 1 }, { salt: 4 }, t('Evaporate brine', '蒸卤')],
        ['pick', {}, { salt: 2 }, t('Skim salt flowers', '撇盐花')],
        ['dig', { rock: 1 }, {}, t('Carve a salt mortar', '凿盐臼')],
        [
          'lift',
          { herb: 1, salt: 1 },
          { meal: 3 },
          t('Blend herb salt', '调香草盐'),
        ],
        ['build', { reed: 2 }, {}, t('Weave salt sacks', '织盐袋')],
        [
          'cast',
          { salt: 2 },
          { gold: 4 },
          t('Ship a crate of salt', '发运海盐'),
        ],
      ],
    },
    {
      id: 'pressroom',
      x: -460,
      y: 212,
      entry: 'house',
      name: t('Shore print shop', '岸边印坊'),
      steps: [
        ['pick', {}, { reed: 3 }, t('Harvest paper sedge', '采纸莎草')],
        ['stir', { water: 1, reed: 1 }, { paper: 4 }, t('Beat pulp', '打纸浆')],
        ['lift', { paper: 1 }, {}, t('Dry a proof sheet', '晾样张')],
        ['build', { wood: 1 }, {}, t('Carve a wave block', '刻浪纹版')],
        ['stir', { herb: 1 }, { dye: 2 }, t('Mix green ink', '调绿墨')],
        [
          'lift',
          { dye: 1, paper: 1 },
          {},
          t('Print a coastal chart', '印沿岸图'),
        ],
        ['lift', { paper: 1 }, {}, t('Fold a pocket guide', '折口袋指南')],
        ['build', { wood: 1 }, {}, t('Set movable type', '排活字')],
        ['play', {}, {}, t('Announce the island news', '播海岛新闻')],
        [
          'lift',
          { paper: 1 },
          { gold: 5 },
          t('Publish the first gazette', '发行创刊号'),
        ],
      ],
    },
  ];
  const trials = [
    t('Kite bearings', '风筝方位'),
    t('Sort spores', '孢子排序'),
    t('Trail memory', '山径记忆'),
    t('Prism sum', '棱镜配对'),
    t('Flower symmetry', '花圃对称'),
    t('Star sequence', '星轨规律'),
    t('Switch logic', '道岔逻辑'),
    t('Pen perimeter', '牧栏周长'),
    t('Brine ratio', '卤水比例'),
    t('Type cipher', '活字解码'),
  ];
  for (const [index, site] of sites.entries()) {
    const { id, x, y, name, entry, steps } = site;
    spots[id] = { x, y, name, map: 0 };
    let prev = entry;
    for (const [k, [motion, cost, gain, name]] of steps.entries()) {
      const key = 'exp-' + id + k;
      jobs.push({
        id: key,
        spot: id,
        motion,
        cost,
        gain,
        name,
        needs: [prev],
        topic: (index + k) % 7,
      });
      prev = key;
    }
    for (let k = 0; k < 5; k++) {
      const key = 'trial-' + id + k;
      jobs.push({
        id: key,
        spot: id,
        trial: index,
        stage: k,
        motion: 'lift',
        cost: {},
        gain: { gold: k + 1 },
        name: trials[index] + ' ' + (k + 1),
        needs: [k ? 'trial-' + id + (k - 1) : 'bottle'],
        topic: -1,
      });
    }
  }
}
