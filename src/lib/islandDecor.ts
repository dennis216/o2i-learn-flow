import type { Paint } from '../components/islandPixels';
import type { Translate } from './islandQuestions';
import type { Decoration } from './island';

const inks: Record<string, number> = {
  w: 15,
  r: 20,
  y: 12,
  p: 25,
  k: 0,
  s: 17,
  t: 9,
  b: 3,
  d: 1,
  a: 14,
  c: 11,
  v: 23,
  g: 5,
  l: 7,
};
export const designs = [
  '..rrr../.rwrwr./rrrwrwr/..ww.../..tt...', // American redcap
  '....g../.g.gl.g/g.gl.g./.gglg.g/..glgg./...g...', // Fern
  '..t../.bdb./bdbdb/dbdbd/.dbd./..d..', // Pine cone
  '.....b./..b.b../b..bd../.bbd.../..d.bbb/.d.....', // Twig
  '.ddddd./btbbbtb/btttbtb/dbbbdbd/dbdbdbd/ddbdddd', // Stump
  '..w.w./.www.ww/bbwwtbb/.btbbt./..dbd..', // Bird nest
  '.ll..../glg.ll./..lglg./.ggg.../glgg.../.gg.g..', // Clover
  '.gllgg.../.dgggddt./dbbdbdtbt/dbbbdbtbt/.ddddddt.', // Moss log
  '..gg.../.g..gg./www.g.g/.w.www./...gw../.glg...', // Lily of the valley
  '...d../.dbdd./dbdbdd/.tttb./.btbb./..bb..', // Acorn
  '...y.../...y.../yyrrryy/.ryyr../..r.r../.r...r.', // Starfish
  '.pwpwp./pwpwpwp/.pwpwp./..ppp../..www..', // Scallop
  'r.r...r.r/.r.w.w.r./.rrrrrrr./r.rrrrr.r/.r.....r.', // Crab
  '...ww../..wtw../.wpptw./wtwtptw/.wwtww./..tt...', // Conch
  '..g...g/g..g.g./.g.g.g./g.gl.g./.gglg../..ggg..', // Kelp
  '.....b.../....db..t/.bdbbbbbd/bbbbbddd./.dddb....', // Driftwood
  '..ppp../.pwwpp./pwpwpwp/.ppppp./.p.p.p./p...p.p', // Jellyfish
  'k..k..k/.kkkkk./.kvkvk./kkkvkkk/.kkkkk./k.k.k.k', // Sea urchin
  '..p.p../p.p.p.p/ppp.ppp/..prp../.prrp.p/..rrrr./...r...', // Coral branch
  '...d.../.dtwtd./dtaccct/dcaatct/.dtctd./..ddd..', // Glass float
  '..w.w../.wwwww./..wyw../.wwwww./..wgw../.l.g.../..ggg..', // Daisy
  '...v.../.v.vv../.vvv.v./.gvv.vv/..gg.g./..ggg..', // Lavender
  '..yyy../.yybyy./.ybdby./.yybyy./..ygy../.l.g.l./..ggg..', // Sunflower
  '.r.r.r./.rprpr./.rrrrr./..rrr../g..g..l/.glgll./..ggg..', // Tulip
  '.v..vv./vvvvpvv/.v.gvv./.ggg..g/..glgg./...g...', // Morning glory
  '...w.../.w.w.w./..www../wwwwwww/..www../.w.g.w./...gll.', // Dandelion
  '..vap../.avavp./vpavapa/pvavavv/.vvavv./gglggll/.ggggg.', // Hydrangea
  '.glg../glgggl/rrryrr/.ryrr./.rryr./..rr..', // Strawberry
  '..lgg./.glg../.av.va/vvkavv/.avkv./.vv...', // Blueberry
  '..p.y../.pgpgg./..gg.g./rrrrrrr/.rtttr./.bbbr../..ddd..', // Flowerpot
  'ddddddd/dtbbbtb/dbtbtbb/dbbtbbb/dbtbtbb/dtbbbtb/ddddddd', // Crate
  '..kkk../.k...k./sttttts/bbaaabb/sbbbbbs/.bbdbb./.sssss.', // Pail
  '...d.../..ddd../.ddddd./.dywyd./.dyyyd./.ddddd./...d.../...b.../..ddd..', // Lamp post
  '.bbbbbbbb/btttttttb/ddddddddd/.d.....d./.b.....b.', // Bench seat
  '...kkk.../..k...k../.rrrrrrr./rtttttttr/ddddydddd/brrryrrrb/ddddddddd', // Toolbox
  'ss....ss/ssssssss/.kksssk./...ss.../..skks../.kkkkkk.', // Anvil
  '..d...../..drr.../..drrrr./..drr.../..d...../..b...../.ddd....', // Pennant
  '...tb.../..tbbt../.bbttbb./.tbbbtb./bbtttbbb/dddddddd', // Log pile
  '...y.../...r.y./.ryyry./.rywyr./b.rrr.b/.bdddb./bd...db', // Campfire
  '....d..../...tyt.../..tyyyt../..tydyt../.tydddyt./.tdddddyt/ddd...ddd', // Tent
  '..sss../...s.../..ssw../.swsss./.swsss./.sssss./..kkk..', // Milk can
  '..yyyy.../.ytttyyy./yytyytyyy/yytbttyyt/ttyyytytt/.bbbbbbb.', // Hay bale
  '...y.../.y.y.y./..yyy../.y.t.y./..yty../.y.t.../..tt...', // Wheat ear
  '..bbb../.b...b./.w.w.w./wwwwwww/btbttbb/.bbdbb.', // Egg basket
  '...g.../..gg.../.ryrrr./ryryryr/ryryryr/.rrrrr./..ddd..', // Pumpkin
  '.g..g../..gggg./.rrrr../.ryrr../.rrr.../..rr.../..r....', // Radish
  '.www.w./wwwwwww/wswwsww/.wswww./.sssss.', // Wool ball
  '...yy.../.yyyyyy./..tkt.../...r..../bcccaccb/..ccac../...b..../...d....', // Scarecrow
  '..tttt../.yyyyyy./.tbyybt./.yyyyyy./.ttkktt./.yyyyyy./.b....b.', // Beehive
  '..dd.../.dyyd../.dwyd../.dwyd../dywwwyd/..ddd../...y...', // Cowbell
  '.ssss.../sksksk../bbbbbbbd/.bbybbd./.ddddd../.k...k..', // Mine cart
  '.ssssk./s..bsks/...b..s/..b..../..b..../.b...../.d.....', // Pickaxe
  '...bb../..brtb./.tbrtrb/brtbrbb/.bdddd.', // Copper ore
  '...p.../..pvv../.pvkv.p/.avvvpv/vvvkvvv/.kkkkk.', // Amethyst
  '..w..../.waw.w./.wawawa/.waacaa/swaacss/.skkss.', // Quartz
  '...v.../..kvk../..kvkk./.kvkkk./kvkkvkk/.kkkkk.', // Obsidian
  '.y..y../..ywy.y/yy.yyt./.tytyy./.bbtt..', // Gold dust
  '..sss../.k...k./.kkkkk./.kwwwk./.kwyyk./.kyyrk./kkkkkkk', // Pit lamp
  '...ss.../..swss../..kkkk../.ss..ss./wwssswss/skkskskk', // Cairn
  '..tttt./.tbddbt/ttdbdbt/tbdbbbt/tbdddbt/.ttttt.', // Fossil stone
  '...s.../..s.s../...s.../.sssss./...s.../s..s..s/ss.s.ss/.sssss./...s...', // Anchor
  '..rrr../.rwwwr./rw...wr/rw...wr/ww...ww/.rwwwr./..rrr..', // Life ring
  '...r.../..rrr../..www../..rrr../.rrrrr./.wwwww./aaaaaaa', // Channel marker
  '...d.../..wdw../.wwdww./wwwdwww/...d.../bbbbbbb/.ddddd.', // Sailboat
  '..dddd./..ttbb./.bbttbb/btbbttb/bbttbbb/.bdddb.', // Creel
  '.ttttt./tbbtbbt/tbtttbt/tbtdtbt/tbtttbt/.bbtbb./..ttttt', // Rope coil
  '......s/.....b./....b../...b.../.tt..../ttt..../tt.....', // Oar
  'b.....b/bts.tsb/bststsb/b.sts.b/b..s..b/b.....b', // Fishing net
  '...k.../.kkykk./kwyrywk/kyyryyk/kyyayyk/.kkwkk./...k...', // Compass
  '....wk./...wwwy/.wwww../wssww../.www.../..y.y..', // Gull
  '....s.../..s.s.s./...sss../....s.../...sk.../..s.ks../.s..k.s.', // Antenna
  '.....ss./...ssks./.asskk../.akk..../..d...../.d.d..../d...d...', // Telescope
  '.tttttt./twkwywwt/twwkwwwt/twywkwwt/twwwwywt/.tttttt.', // Star chart
  '..yy.../.yw..../yy...../yw...../yy...y./.yyyy..', // Crescent
  '..aaa../.aggca./cagggca/caaagca/.caaac./..ccc../...d.../.ddddd.', // Globe
  'ddddddd/.swyws./..sys../...y.../..sys../.syyys./ddddddd', // Hourglass
  '...t.../..yty../.ywwwy./ywwkwwy/ywwkkwy/.ywwwy./..yyy..', // Pocket watch
  'bbbbbbb/btttttb/byyybbb/bdddddb/bbbyyyb/btttttb/bbbbbbb', // Abacus
  '..ddd../..vvv../.kkkkk./kvvvkvk/kvwwwvk/.kkkkk.', // Inkwell
  '.....ww/....wws/..wwss./..wss../.wss.../.s...../s......', // Quill
  '...c.../..cakc./..cccy./accwc../.ccw.../..y....', // Songbird
  '.g...g./gkwgwkg/ggglggg/.gyyyg./gg...gg', // Frog
  '..tt..../.tbbt..k/tbttbt.g/tbbtbtgg/.ggggggg', // Snail
  '...k.../.krkrk./rkrkrkr/rkrkrkr/.rrkrr./..kkk..', // Ladybug
  '.d.d.d.../dbdbdbd../dbdbdbdt./.dbdbtktk/..ttttt..', // Hedgehog
  'a..k..a/.a.k.a./..aca../..aca../.a.c.a./a..c..a/...c...', // Dragonfly
  'p...p/pvkvp/.pkp./vpkkv/v...v', // Butterfly
  '.rr..r../rtr.rtr./r...rkt./.rrrttt./..rrrt../..dd.dd.', // Squirrel
  '...yy../..yyky./..yyyyy/y.yyy../yyyyy../.yyy.../..rr...', // Duckling
  '.ww.ww./.wkwkw./kykykyk/.ykykyy/..kkk..', // Honeybee
  '.rrrrrr./.wwwwwr./cccccc../cwwwww../.yyyyyyy/.wwwwwwy/.ddddddd', // Stack of books
  '...w..../..w...../wwwwww../wcccwwww/wcccw..w/.wwwwww./..ddd...', // Teacup
  '..gggg../.gllglg./gggggggg/...yy.../...d..../...d..../.dddddd.', // Desk lamp
  '.....yy./..yyyyt./..tbyyy./..b...y./..b...../.kkkkkk./bttttttb/bbbbbbbb', // Record player
  '......s./.....s../bbbbbbbb/byybyybb/bsbsbskb/bsssbskb/dddddddd', // Radio
  'tttttttt/twwwwywt/twaawwwt/twgggwwt/tggggggt/tttttttt', // Picture frame
  '..bbb../.bwwwb./bwwkwwb/bwwkkwb/.bwwwb./..bdb../..byb..', // Wall clock
  '.rrrrr./rpppppr/rpwywpr/rppyppr/rpppppr/.rrrrr.', // Cushion
  'wwwwwww/wbwwwbw/wwbwbww/wwwrwww/wwwwwww', // Envelope
  '..r.r../.ryryr./yyrryyy/yyrryyy/wwrrwww/yyrryyy/ddddddd', // Gift box
].map((s) => s.split('/'));
export const names = (t: Translate) => [
  t('American redcap', '红伞菇'),
  t('Fern', '蕨丛'),
  t('Pine cone', '松果'),
  t('Twig', '折枝'),
  t('Stump', '树桩'),
  t('Bird nest', '鸟巢'),
  t('Clover', '三叶草'),
  t('Moss log', '苔木'),
  t('Lily of the valley', '铃兰'),
  t('Acorn', '橡子'),
  t('Starfish', '海星'),
  t('Scallop', '扇贝'),
  t('Crab', '螃蟹'),
  t('Conch', '海螺'),
  t('Kelp', '海带'),
  t('Driftwood', '漂木'),
  t('Jellyfish', '水母'),
  t('Sea urchin', '海胆'),
  t('Coral branch', '珊瑚'),
  t('Glass float', '玻璃浮球'),
  t('Daisy', '野雏菊'),
  t('Lavender', '薰衣草'),
  t('Sunflower', '向日葵'),
  t('Tulip', '郁金香'),
  t('Morning glory', '牵牛花'),
  t('Dandelion', '蒲公英'),
  t('Hydrangea', '绣球花'),
  t('Strawberry', '草莓'),
  t('Blueberry', '蓝莓'),
  t('Flowerpot', '花盆'),
  t('Crate', '木箱'),
  t('Pail', '水桶'),
  t('Lamp post', '路灯'),
  t('Bench seat', '木凳'),
  t('Toolbox', '工具箱'),
  t('Anvil', '铁砧'),
  t('Pennant', '风向旗'),
  t('Log pile', '柴堆'),
  t('Campfire', '篝火'),
  t('Tent', '帐篷'),
  t('Milk can', '牛奶罐'),
  t('Hay bale', '稻草捆'),
  t('Wheat ear', '麦穗'),
  t('Egg basket', '鸡蛋篮'),
  t('Pumpkin', '南瓜'),
  t('Radish', '萝卜'),
  t('Wool ball', '羊毛团'),
  t('Scarecrow', '稻草人'),
  t('Beehive', '蜂箱'),
  t('Cowbell', '牛铃'),
  t('Mine cart', '矿车'),
  t('Pickaxe', '镐头'),
  t('Copper ore', '铜矿'),
  t('Amethyst', '紫晶'),
  t('Quartz', '石英'),
  t('Obsidian', '黑曜石'),
  t('Gold dust', '金砂'),
  t('Pit lamp', '矿灯'),
  t('Cairn', '石堆'),
  t('Fossil stone', '化石块'),
  t('Anchor', '锚'),
  t('Life ring', '救生圈'),
  t('Channel marker', '航标'),
  t('Sailboat', '帆船'),
  t('Creel', '鱼篓'),
  t('Rope coil', '绳盘'),
  t('Oar', '木桨'),
  t('Fishing net', '渔网'),
  t('Compass', '罗盘'),
  t('Gull', '海鸥'),
  t('Antenna', '天线'),
  t('Telescope', '望远镜'),
  t('Star chart', '星图'),
  t('Crescent', '月牙'),
  t('Globe', '地球仪'),
  t('Hourglass', '沙漏'),
  t('Pocket watch', '怀表'),
  t('Abacus', '算盘'),
  t('Inkwell', '墨水瓶'),
  t('Quill', '羽毛笔'),
  t('Songbird', '小鸟'),
  t('Frog', '青蛙'),
  t('Snail', '蜗牛'),
  t('Ladybug', '瓢虫'),
  t('Hedgehog', '刺猬'),
  t('Dragonfly', '蜻蜓'),
  t('Butterfly', '蝴蝶'),
  t('Squirrel', '松鼠'),
  t('Duckling', '鸭雏'),
  t('Honeybee', '蜜蜂'),
  t('Stack of books', '书摞'),
  t('Teacup', '茶杯'),
  t('Desk lamp', '台灯'),
  t('Record player', '唱片机'),
  t('Radio', '收音机'),
  t('Picture frame', '相框'),
  t('Wall clock', '挂钟'),
  t('Cushion', '靠枕'),
  t('Envelope', '信封'),
  t('Gift box', '礼盒'),
];
export function stamp(r: Paint, id: number, x: number, y: number, scale = 1) {
  const rows = designs[id];
  if (!rows) return;
  const left = x - Math.floor((rows[0].length * scale) / 2);
  for (const [j, line] of rows.entries()) {
    for (let i = 0; i < line.length; i++) {
      const col = inks[line[i]];
      if (col !== undefined)
        r(left + i * scale, y + (j - rows.length) * scale, scale, scale, col);
    }
  }
}
// Small groups share a habitat, keeping paths and station markers unobstructed.
const habitats = [
  [
    [126, 117],
    [13, -165],
    [-507, 39],
    [-135, -176],
    [-405, -78],
    [-333, -330],
  ],
  [
    [152, 266],
    [404, 269],
    [679, 256],
    [723, 268],
    [875, 261],
    [-265, 269],
  ],
  [
    [183, 169],
    [390, 109],
    [519, -154],
    [470, -441],
    [672, -90],
    [853, 45],
  ],
  [
    [306, 132],
    [-492, -381],
    [-277, -492],
    [1086, -166],
  ],
  [
    [443, 207],
    [1010, 91],
    [711, -59],
    [627, 157],
  ],
  [
    [396, 64],
    [720, -238],
    [1030, -186],
    [189, -466],
  ],
  [
    [386, 260],
    [748, 254],
    [902, 245],
    [-170, 246],
  ],
  [
    [224, -183],
    [866, -428],
    [-198, -497],
    [111, -456],
  ],
  [
    [286, 213],
    [128, 203],
    [-83, 176],
    [-156, -130],
    [489, -165],
  ],
  [
    [-494, 187],
    [941, -414],
    [-246, -211],
    [523, 108],
  ],
];
export function sceneryDetails(
  r: Paint,
  map: number,
  own: (id: string) => boolean,
) {
  if (map === 0)
    habitats.forEach((sites, i) =>
      sites.forEach(([x, y], j) => {
        for (let k = 0; k < 5; k++) {
          const id = i * 10 + ((j * 5 + k) % 10),
            a = x + [0, 13, 19, -11, -20][k],
            b = y + [0, 3, -5, 6, -2][k];

          if (
            (i === 3 || i === 4 || i === 6) &&
            j === 0 &&
            !own(['', '', '', 'bench', 'hen', '', 'boat'][i])
          )
            continue;
          r(a - 4, b - 1, 8, 2, i === 1 || i === 6 ? 9 : 7);
          stamp(r, id, a, b, [32, 35, 39, 47, 48, 50, 71].includes(id) ? 2 : 1);
        }
      }),
    );
  if (map === 1 && own('house'))
    for (let i = 0; i < 10; i++)
      stamp(
        r,
        90 + i,
        [92, 102, 373, 70, 461, 222, 306, 177, 397, 447][i],
        [91, 186, 121, 146, 118, 70, 62, 179, 121, 237][i],
        2,
      );
}
export function place(
  existing: Decoration[],
  id: number,
  map: number,
  x: number,
  y: number,
) {
  if (id < 0) {
    let index = -1,
      best = 18;
    existing.forEach((a, i) => {
      if (a.map !== map) return;
      const d = Math.hypot(a.x - x, a.y - y - 6);
      if (d <= best) {
        index = i;
        best = d;
      }
    });
    return existing.filter((_, i) => i !== index);
  }
  if (
    !designs[id] ||
    existing.length >= 150 ||
    existing.some((a) => a.map === map && Math.hypot(a.x - x, a.y - y) < 10)
  )
    return existing;
  return [...existing, { id, map, x: Math.round(x), y: Math.round(y) }];
}
