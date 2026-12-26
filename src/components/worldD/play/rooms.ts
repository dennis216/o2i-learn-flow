// The interiors of round 9: what each building holds, who is in it and what
// can be done there. Coordinates are the room's own floor pixels.
import { ROOMS4 } from './rooms4.ts';
import { hang, rebuild15 } from './rooms15.ts';
import { POST_IN } from './cast14.ts';
import { fillAll } from './names.ts';
import { Room, type RoomDef } from './room.ts';
import { BLUEW, DARKW, PALE, REDW } from './furn.ts';
import { ramp } from './pixel.ts';
import { ROOMS2 } from './rooms2.ts';
import { ROOMS3 } from './rooms3.ts';
const L = (x: number, y: number, r = 60): [number, number, number, 'lamp'] => [x, y, r, 'lamp'];
export const ROOMS: Record<string, RoomDef> = {
  F01: { id: 'F01', name: ['Farmhouse', '农舍'], door: { x: 110, y: 150 }, dim: 0.3,
    rects: [
      { x: 0, y: 0, w: 190, h: 150, floor: 'plank', paper: 'rose' }, // living room
      { x: 226, y: 0, w: 110, h: 104, floor: 'check', paper: 'cream' }, // kitchen
      { x: 190, y: 0, w: 36, h: 118, floor: 'plank', paper: 'rose' }, // the way between
      { x: 226, y: 104, w: 110, h: 46, floor: 'plank', paper: 'cream' }, // dining end of the kitchen
      { x: -146, y: 0, w: 110, h: 112, floor: 'pale', paper: 'blue' }, // bedroom
      { x: -36, y: 62, w: 36, h: 28, floor: 'plank', paper: 'blue' },
    ],
    put: [
      ['rug', 88, 82, 0], ['fireplace', 92, 6], ['window', 28, 0, 0], ['window', 152, 0, 0], ['bookcase', 172, 12, 1], ['sofa', 88, 126, 0], ['armchair', 44, 72, 0], ['plant', 14, 16, 0], ['picture', 56, 0, 0], ['clock', 126, 0], ['desk', 28, 118, 1], ['chair', 28, 134, 1], ['lowshelf', 166, 140, 0], ['plant', 12, 148, 5], ['oldbox', 14, 52, 0], ['homebook', 142, 146],
      ['counter', 246, 12, 1], ['counter', 278, 12, 2], ['stove', 312, 14], ['shelf', 248, 0, 1], ['window', 280, 0, 2], ['fridge', 322, 70], ['table', 280, 116, 1], ['chair', 262, 92, 0], ['chair', 298, 92, 0], ['chair', 280, 136, 1], ['plant', 326, 146, 1],
      ['bed', -110, 54, 0], ['nightstand', -80, 14], ['wardrobe', -56, 14], ['window', -122, 0, 1], ['dresser', -128, 108, 0], ['rug', -84, 82, 6], ['picture', -82, 0, 3], ['plant', -46, 108, 2],
    ],
    spots: [{ id: 'decor', x: 140, y: 138, r: 16, label: ['Arrange the house', '布置屋子'] }, { id: 'bed', x: -84, y: 40, r: 22, label: ['Go to bed', '睡觉'] }, { id: 'desk', x: 28, y: 134, r: 22, label: ['Study desk', '书桌：学习'] }, { id: 'cook', x: 300, y: 28, r: 22, label: ['Cook a meal', '做饭'] }, { id: 'read', x: 172, y: 26, r: 18, label: ['Read about crops', '翻翻种植笔记'] }, { id: 'chest', x: -56, y: 28, r: 18, label: ['Wardrobe', '储物柜'] }, { id: 'oldbox', x: 14, y: 66, r: 20, label: ['The locked wooden box', '上锁的木箱'] }, { id: 'oldnotes', x: 150, y: 132, r: 22, label: ['An old notebook', '一本旧笔记'] }],
    lamps: [L(92, 4, 74), L(-80, -6, 48), L(320, 0, 44), L(280, 100, 46)] },
  F03: { id: 'F03', name: ['Barn', '谷仓'], door: { x: 116, y: 168 }, dim: 0.36, frame: DARKW,
    rects: [{ x: 0, y: 0, w: 232, h: 168, floor: 'darkplank', paper: 'barn' }],
    put: [['hayloose', 40, 60, 0], ['hayloose', 116, 100, 1], ['hayloose', 188, 66, 2], ['hayloose', 60, 140, 3], ['trough', 40, 14], ['trough', 92, 14], ['trough', 144, 14, 1], ['trough', 196, 14], ['window', 66, 0, 4], ['window', 168, 0, 4], ['stall', 66, 62], ['stall', 118, 62], ['stall', 170, 62], ['hay', 18, 150, 0], ['hay', 44, 158, 1], ['hay', 30, 138, 2], ['milkcan', 212, 158], ['milkcan', 200, 162], ['sack', 180, 162, 0], ['barrel', 216, 122, 0], ['sconce', 118, 0]],
    spots: [{ id: 'feed', x: 92, y: 26, r: 36, label: ['Fill the troughs', '往食槽里添草'] }, { id: 'milk', x: 144, y: 64, r: 26, label: ['Milk and shear', '挤奶、剪羊毛'] }],
    beasts: [{ sheet: 'cow_bw', x: 40, y: 48, w: 14, h: 14, acts: ['idle', 'chew', 'eat', 'rest'] }, { sheet: 'cow_brown', x: 92, y: 48, w: 14, h: 14, acts: ['eat', 'chew', 'idle'] }, { sheet: 'sheep_cream', x: 146, y: 50, w: 16, h: 14, acts: ['idle', 'rest', 'eat'] }, { sheet: 'goat_tan', x: 198, y: 50, w: 16, h: 14, acts: ['idle', 'eat', 'rest'] }],
    lamps: [L(118, -6, 86), L(30, 90, 40)] },
  F21: { id: 'F21', name: ['Stable', '马厩'], door: { x: 90, y: 120 }, dim: 0.34, frame: DARKW,
    rects: [{ x: 0, y: 0, w: 180, h: 120, floor: 'earth', paper: 'barn' }],
    put: [['hayloose', 30, 44, 0], ['hayloose', 92, 50, 1], ['hayloose', 150, 46, 2], ['trough', 30, 14], ['trough', 90, 14, 1], ['trough', 150, 14], ['stall', 60, 60], ['stall', 120, 60], ['gatebar', 30, 66], ['gatebar', 150, 66], ['toolrack', 90, 0], ['window', 30, 0, 4], ['window', 150, 0, 4], ['hay', 18, 112, 1], ['hay', 160, 114, 0], ['barrel', 140, 112, 1], ['sack', 42, 112, 1]],
    spots: [{ id: 'brush', x: 34, y: 78, r: 26, label: ['Brush the horse', '给马刷毛'] }],
    beasts: [{ sheet: 'horse_bay', x: 30, y: 46, w: 6, h: 10, acts: ['idle', 'eat'] }, { sheet: 'horse_chestnut', x: 150, y: 46, w: 6, h: 10, acts: ['idle', 'eat'] }], lamps: [L(90, 20, 80)] },
  F23: { id: 'F23', name: ['Cow and sheep shed', '牛羊棚'], door: { x: 100, y: 116 }, dim: 0.28, frame: ramp(0x2c1a12, 0x54341e, 0x7c5230, 0xa47444, 0xd0a068),
    rects: [{ x: 0, y: 0, w: 200, h: 116, floor: 'earth', paper: 'barn' }],
    put: [['hayloose', 50, 60, 1], ['hayloose', 120, 74, 0], ['trough', 36, 14], ['trough', 88, 14], ['trough', 164, 14, 1], ['gatebar', 24, 72], ['gatebar', 68, 72], ['stall', 128, 60], ['window', 60, 0, 4], ['window', 130, 0, 4], ['hopper', 188, 40], ['hay', 184, 108, 2], ['hay', 158, 112, 1], ['milkcan', 16, 110], ['milkcan', 28, 112], ['spinner', 60, 110]],
    spots: [{ id: 'wool', x: 60, y: 112, r: 22, label: ['Spin and collect wool', '收羊毛'] }, { id: 'feed', x: 140, y: 26, r: 24, label: ['Fill the troughs', '往食槽里添草'] }],
    beasts: [{ sheet: 'sheep_cream', x: 40, y: 46, w: 26, h: 12, n: 2, acts: ['idle', 'eat', 'rest'] }, { sheet: 'cow_brw', x: 160, y: 66, w: 20, h: 14, acts: ['idle', 'chew', 'rest'] }], lamps: [L(100, 6, 80)] },
  F04: { id: 'F04', name: ['Hen house', '鸡舍'], door: { x: 80, y: 108 }, dim: 0.26, frame: REDW,
    rects: [{ x: 0, y: 0, w: 160, h: 108, floor: 'pale', paper: 'barn' }],
    put: [['hayloose', 40, 60, 0], ['hayloose', 104, 70, 1], ['hayloose', 72, 88, 2], ['nests', 32, 14, 0], ['nests', 128, 14, 1], ['window', 80, 0, 4], ['hopper', 80, 18], ['perch', 34, 56], ['trough', 122, 58, 1], ['sack', 12, 102, 0], ['crate', 146, 102, 5]],
    spots: [{ id: 'eggs', x: 32, y: 28, r: 26, label: ['Look for eggs', '捡鸡蛋'] }, { id: 'eggs', x: 128, y: 28, r: 26, label: ['Look for eggs', '捡鸡蛋'] }, { id: 'feed', x: 80, y: 32, r: 20, label: ['Fill the feeder', '添饲料'] }],
    beasts: [{ sheet: 'chicken_brown', x: 80, y: 74, w: 110, h: 40, n: 3, acts: ['peck', 'idle', 'walk', 'peck'] }, { sheet: 'chicken_cream', x: 80, y: 74, w: 110, h: 40, n: 2, acts: ['peck', 'idle', 'walk', 'flap'] }], lamps: [L(80, 0, 70)] },
  F24: { id: 'F24', name: ['Duck house', '鸭舍'], door: { x: 56, y: 84 }, dim: 0.28, frame: BLUEW,
    rects: [{ x: 0, y: 0, w: 112, h: 84, floor: 'pale', paper: 'barn' }],
    put: [['hayloose', 36, 46, 2], ['hayloose', 78, 60, 1], ['nests', 32, 14, 2], ['window', 80, 0, 4], ['trough', 82, 32, 1], ['sack', 12, 78, 1]],
    spots: [{ id: 'duckeggs', x: 32, y: 28, r: 26, label: ['Look for duck eggs', '捡鸭蛋'] }],
    beasts: [{ sheet: 'duck_hen', x: 60, y: 60, w: 60, h: 20, n: 2, acts: ['idle', 'walk', 'rest'] }], lamps: [L(56, 0, 60)] },
  F02: { id: 'F02', name: ['Greenhouse', '温室'], door: { x: 120, y: 168 }, dim: 0, frame: ramp(0x54646c, 0x9cb0b0, 0xc8d4d0, 0xe4ece4, 0xffffff),
    rects: [{ x: 0, y: 0, w: 240, h: 168, floor: 'flag', paper: 'glass' }], beds: { x: 40, y: 32, w: 10, h: 6 },
    put: [['potbench', 40, 14, 0], ['potbench', 104, 14, 1], ['tank', 164, 16], ['potbench', 210, 14, 2], ['crate', 14, 160, 3], ['sack', 30, 162, 2], ['plant', 226, 162, 0], ['plant', 208, 164, 1], ['toolrack', 138, 0], ['barrel', 226, 60, 1]],
    spots: [{ id: 'tank', x: 164, y: 28, r: 20, label: ['Fill the can', '装满水壶'] }, { id: 'nursery', x: 72, y: 26, r: 26, label: ['Seedling bench', '育苗台'] }], lamps: [L(60, 60, 60), L(180, 60, 60)] },
  F22: { id: 'F22', name: ['Tool shed', '工具房'], door: { x: 66, y: 92 }, dim: 0.3,
    rects: [{ x: 0, y: 0, w: 132, h: 92, floor: 'darkplank', paper: 'barn' }],
    put: [['toolrack', 34, 0], ['workbench', 98, 18, 0], ['window', 96, 0, 4], ['barrel', 12, 24, 0], ['crate', 32, 24, 0], ['crate', 14, 84, 4], ['sack', 34, 86, 0], ['crate', 118, 84, 0], ['crate', 118, 66, 5], ['stool', 78, 44], ['rope', 52, 24]],
    spots: [{ id: 'craft', x: 98, y: 32, r: 26, label: ['Workbench', '工作台：制作'] }], lamps: [L(66, 6, 74)] },
  B02: { id: 'B02', name: ['Math Academy', '数学学院'], door: { x: 170, y: 190 }, dim: 0.2, frame: ramp(0x1c1210, 0x40281c, 0x64402a, 0x8c6040, 0xc4945c),
    rects: [
      { x: 60, y: 0, w: 220, h: 190, floor: 'parquet', paper: 'hall' }, // the great hall
      { x: -150, y: 0, w: 172, h: 130, floor: 'pale', paper: 'cream' }, // classroom
      { x: 22, y: 82, w: 38, h: 28, floor: 'parquet', paper: 'hall' },
      { x: 318, y: 0, w: 176, h: 130, floor: 'carpet', paper: 'plum' }, // reading room
      { x: 280, y: 82, w: 38, h: 28, floor: 'parquet', paper: 'hall' },
    ],
    put: [
      ['model', 170, 90], ['banner', 100, 0, 0], ['banner', 136, 0, 1], ['banner', 240, 0, 2], ['window', 82, 0, 1], ['window', 262, 0, 1], ['mapwall', 188, 0], ['lectern', 212, 26], ['reception', 110, 60], ['plant', 74, 184, 0], ['plant', 266, 184, 0], ['globe', 256, 60], ['candles', 74, 24], ['candles', 268, 24], ['bookcase', 80, 130, 1], ['telescope', 262, 134],
      ['board', -92, 0], ['lectern', -30, 24], ['schooldesk', -120, 60, 0], ['schooldesk', -78, 60, 1], ['schooldesk', -36, 60, 2], ['schooldesk', -120, 98, 1], ['schooldesk', -78, 98, 2], ['schooldesk', -36, 98, 0], ['chair', -120, 74, 1], ['chair', -78, 74, 1], ['chair', -36, 74, 1], ['chair', -120, 112, 1], ['chair', -78, 112, 1], ['chair', -36, 112, 1], ['abacus', -138, 16], ['window', -8, 0, 3], ['plant', 12, 126, 1],
      ['bookcase', 340, 12, 0], ['bookcase', 378, 12, 1], ['bookcase', 416, 12, 2], ['window', 452, 0, 1], ['longtable', 392, 72, 1], ['chair', 372, 44, 4], ['chair', 412, 44, 4], ['chair', 372, 90, 5], ['chair', 412, 90, 5], ['armchair', 474, 60, 1], ['nightstand', 474, 26], ['bookcase', 470, 126, 1], ['rug', 392, 112, 6],
    ],
    spots: [
      { id: 'gate', x: 170, y: 104, r: 30, label: ['Today’s three challenges', '今日三题'] }, { id: 'stars', x: 110, y: 76, r: 34, label: ['Exchange desk', '学习星兑换台'] }, { id: 'progress', x: 212, y: 40, r: 26, label: ['Record of learning', '学习进度簿'] },
      { id: 'unit1', x: -120, y: 74, r: 20, label: ['Desk: polynomial and rational functions', '课桌：多项式与有理函数'] }, { id: 'unit2', x: -78, y: 74, r: 20, label: ['Desk: exponentials and logarithms', '课桌：指数与对数函数'] }, { id: 'unit3', x: -36, y: 74, r: 20, label: ['Desk: trigonometry and polar', '课桌：三角函数与极坐标'] }, { id: 'unit4', x: -78, y: 112, r: 20, label: ['Desk: parameters, vectors, matrices', '课桌：参数、向量与矩阵'] },
      { id: 'review', x: 392, y: 92, r: 36, label: ['Review mistakes', '自习桌：错题复习'] },
    ],
    people: [{ who: 'chen', x: 196, y: 24, face: 'down' }, { who: 'mira', x: -56, y: 26, face: 'down' }, { who: 'toby', x: -120, y: 116, face: 'up' }, { who: 'ivy', x: 412, y: 96, face: 'up' }],
    lamps: [L(74, 4, 64), L(268, 4, 64), L(170, 40, 70), L(-80, 20, 70), L(392, 50, 80), L(474, 2, 40)] },
  B03: { id: 'B03', name: ['Library', '图书馆'], door: { x: 130, y: 160 }, dim: 0.26, frame: DARKW,
    rects: [{ x: 0, y: 0, w: 260, h: 160, floor: 'carpet', paper: 'plum' }],
    put: [['bookcase', 20, 12, 0], ['bookcase', 58, 12, 1], ['bookcase', 96, 12, 2], ['bookcase', 184, 12, 3], ['bookcase', 222, 12, 4], ['window', 140, 0, 3], ['bookcase', 20, 76, 5], ['bookcase', 58, 76, 0], ['bookcase', 20, 138, 1], ['reception', 198, 66], ['longtable', 108, 112, 0], ['chair', 88, 88, 4], ['chair', 128, 88, 4], ['chair', 88, 130, 5], ['chair', 128, 130, 5], ['globe', 140, 26], ['armchair', 236, 134, 2], ['plant', 246, 154, 2], ['plant', 14, 156, 0]],
    spots: [{ id: 'review', x: 108, y: 132, r: 30, label: ['Review mistakes', '错题复习'] }, { id: 'quiz', x: 88, y: 84, r: 22, label: ['Practice', '练习一题'] }], people: [{ who: 'lin', x: 198, y: 46, face: 'down' }], lamps: [L(140, 4, 60), L(108, 90, 70), L(210, 50, 50)] },
  B05: { id: 'B05', name: ['General store', '杂货店'], door: { x: 100, y: 128 }, dim: 0.24, frame: ramp(0x3a2012, 0x64381c, 0x8c5528, 0xb47a3c, 0xdcae68),
    rects: [{ x: 0, y: 0, w: 200, h: 128, floor: 'plank', paper: 'sage' }],
    put: [['goods', 28, 14, 0], ['goods', 74, 14, 2], ['window', 116, 0, 2], ['goods', 170, 14, 1], ['shopcounter', 150, 64, 0], ['crate', 16, 68, 1], ['crate', 38, 68, 3], ['crate', 16, 88, 2], ['crate', 38, 88, 5], ['barrel', 188, 116, 0], ['sack', 170, 120, 0], ['sack', 156, 122, 1], ['goods', 84, 76, 2], ['plant', 14, 122, 0], ['picture', 140, 0, 3]],
    spots: [{ id: 'shop', x: 150, y: 74, r: 34, label: ['Buy and sell', '买卖东西'] }], people: [{ who: 'bao', x: 150, y: 42, face: 'down' }], lamps: [L(100, 10, 86), L(160, 40, 50)] },
  B14: { id: 'B14', name: ['Blacksmith', '铁匠铺'], door: { x: 90, y: 118 }, dim: 0.46, frame: ramp(0x1c1c22, 0x3a3a42, 0x54545c, 0x74747a, 0xa0a0a0),
    rects: [{ x: 0, y: 0, w: 180, h: 118, floor: 'flag', paper: 'stone' }],
    put: [['forge', 40, 22], ['toolrack', 110, 0], ['anvil', 82, 56], ['quench', 52, 58], ['workbench', 146, 26, 1], ['shopcounter', 132, 88, 3], ['crate', 14, 110, 4], ['barrel', 34, 110, 0], ['crate', 14, 90, 0]],
    spots: [{ id: 'smith', x: 132, y: 98, r: 36, label: ['Smelt and buy', '熔炼与购买'] }], people: [{ who: 'gard', x: 104, y: 56, face: 'side', dir: -1 }], lamps: [L(38, 12, 96), L(140, 40, 40)] },
  B06: { id: 'B06', name: ['Bakery', '面包店'], door: { x: 80, y: 112 }, dim: 0.22,
    rects: [{ x: 0, y: 0, w: 160, h: 112, floor: 'tile', paper: 'cream' }],
    put: [['oven', 32, 20], ['shelf', 78, 0, 2], ['window', 112, 0, 0], ['goods', 142, 14, 2], ['shopcounter', 100, 62, 1], ['workbench', 40, 60, 0], ['sack', 12, 98, 0], ['sack', 26, 104, 0], ['table', 132, 102, 3], ['plant', 60, 106, 1]],
    spots: [{ id: 'bakery', x: 100, y: 72, r: 34, label: ['Buy bread', '买面包'] }], people: [{ who: 'pip', x: 100, y: 42, face: 'down' }], lamps: [L(32, 10, 74), L(110, 20, 60)] },
  B13: { id: 'B13', name: ['Restaurant', '海鲜餐厅'], door: { x: 110, y: 146 }, dim: 0.3, frame: REDW,
    rects: [{ x: 0, y: 0, w: 220, h: 146, floor: 'darkplank', paper: 'rose' }],
    put: [['stove', 24, 14], ['counter', 58, 12, 2], ['counter', 90, 12, 3], ['shelf', 74, 0, 4], ['shopcounter', 58, 58, 1], ['window', 130, 0, 0], ['window', 194, 0, 0], ['picture', 162, 0, 0], ['keg', 200, 18], ['table', 156, 62, 1], ['chair', 136, 40, 0], ['chair', 176, 40, 0], ['table', 46, 122, 1], ['chair', 28, 98, 0], ['chair', 64, 98, 0], ['table', 178, 122, 1], ['chair', 160, 98, 0], ['chair', 196, 98, 0], ['candles', 110, 50], ['plant', 208, 142, 0]],
    spots: [{ id: 'eatery', x: 58, y: 68, r: 34, label: ['Order food', '点菜'] }], people: [{ who: 'rosa', x: 58, y: 38, face: 'down' }, { who: 'wen', x: 176, y: 44, face: 'down' }], lamps: [L(24, 4, 50), L(110, 30, 66), L(178, 100, 56), L(46, 100, 56)] },
  B12: { id: 'B12', name: ['Seaside inn', '海边旅馆'], door: { x: 90, y: 136 }, dim: 0.28, frame: BLUEW,
    rects: [{ x: 0, y: 0, w: 180, h: 136, floor: 'plank', paper: 'blue' }, { x: 216, y: 0, w: 96, h: 96, floor: 'pale', paper: 'sage' }, { x: 180, y: 58, w: 36, h: 26, floor: 'plank', paper: 'blue' }],
    put: [['reception', 56, 44], ['keyrack', 56, 0], ['window', 116, 0, 1], ['fireplace', 152, 6], ['sofa', 140, 112, 2], ['armchair', 108, 82, 1], ['rug', 140, 84, 6], ['luggage', 14, 58], ['luggage', 30, 62], ['plant', 14, 130, 1], ['plant', 168, 132, 0], ['picture', 88, 0, 0], ['bed', 244, 54, 1], ['nightstand', 274, 14], ['window', 294, 0, 2], ['dresser', 288, 90, 1], ['picture', 270, 0, 0]],
    spots: [{ id: 'inn', x: 56, y: 56, r: 34, label: ['Rest an hour (20 coins)', '歇一小时（20 金币）'] }], people: [{ who: 'ada', x: 56, y: 24, face: 'down' }], lamps: [L(152, 0, 74), L(56, 10, 50), L(274, 0, 44)] },
  B16: { id: 'B16', name: ['Tackle shop', '渔具店'], door: { x: 70, y: 104 }, dim: 0.26, frame: BLUEW,
    rects: [{ x: 0, y: 0, w: 140, h: 104, floor: 'pale', paper: 'cream' }],
    put: [['net', 34, 0], ['rodrack', 22, 14], ['window', 88, 0, 1], ['wheel', 122, 0], ['shopcounter', 94, 56, 2], ['fishcrate', 18, 62, 0], ['fishcrate', 18, 80, 1], ['barrel', 128, 96, 2], ['rope', 108, 98], ['crate', 12, 98, 0]],
    spots: [{ id: 'tackle', x: 94, y: 66, r: 34, label: ['Rods and fish', '买钓竿、卖鱼'] }], people: [{ who: 'nan', x: 94, y: 36, face: 'down' }], lamps: [L(80, 6, 74)] },
  B19: { id: 'B19', name: ['Harbor office', '港务小屋'], door: { x: 60, y: 96 }, dim: 0.26, frame: DARKW,
    rects: [{ x: 0, y: 0, w: 124, h: 96, floor: 'plank', paper: 'blue' }],
    put: [['mapwall', 36, 0], ['window', 80, 0, 1], ['wheel', 108, 0], ['reception', 62, 48], ['bookcase', 106, 90, 1], ['rope', 14, 86], ['barrel', 14, 60, 2], ['globe', 108, 26]],
    spots: [{ id: 'ferrydesk', x: 62, y: 58, r: 34, label: ['Ferry tickets', '船票与航线'] }], people: [{ who: 'hale', x: 62, y: 28, face: 'down' }], lamps: [L(62, 6, 66)] },
  B18: { id: 'B18', name: ['Harbor warehouse', '港口仓库'], door: { x: 120, y: 140 }, dim: 0.42, frame: DARKW,
    rects: [{ x: 0, y: 0, w: 240, h: 140, floor: 'darkplank', paper: 'brick' }],
    put: [['crate', 20, 24, 0], ['crate', 42, 24, 1], ['crate', 20, 44, 4], ['crate', 64, 24, 0], ['barrel', 100, 22, 0], ['barrel', 120, 22, 2], ['barrel', 110, 36, 0], ['fishcrate', 150, 22, 0], ['fishcrate', 180, 22, 2], ['fishcrate', 210, 22, 1], ['fishcrate', 165, 40, 1], ['keg', 212, 66], ['keg', 212, 100], ['net', 60, 0], ['window', 128, 0, 4], ['window', 190, 0, 4], ['rope', 24, 126], ['rope', 46, 130], ['crate', 20, 96, 5], ['crate', 42, 96, 0], ['sack', 180, 130, 0], ['sack', 196, 132, 1]],
    spots: [{ id: 'crates', x: 42, y: 46, r: 30, label: ['Count the crates', '清点货箱'] }], lamps: [L(120, 10, 80), L(200, 70, 50)] },
  H02: { id: 'H02', name: ['{wen}’s house', '{wen}家'], door: { x: 76, y: 112 }, dim: 0.28,
    rects: [{ x: 0, y: 0, w: 152, h: 112, floor: 'plank', paper: 'sage' }],
    put: [['fireplace', 42, 6], ['window', 92, 0, 2], ['bookcase', 130, 12, 2], ['armchair', 26, 64, 2], ['rug', 52, 66, 7], ['spinner', 82, 48], ['table', 120, 74, 3], ['chair', 120, 94, 1], ['bed', 0 + 20, 108 + 0, 5], ['plant', 140, 108, 1], ['clock', 112, 0], ['picture', 74, 0, 3]],
    people: [{ who: 'wen', x: 60, y: 62, face: 'down' }], lamps: [L(42, 0, 74), L(120, 60, 50)] },
};
Object.assign(ROOMS, ROOMS2, ROOMS3, ROOMS4);
for (const [id, l] of Object.entries(POST_IN)) (ROOMS[id].people ??= []).push(...l);
rebuild15(ROOMS);
fillAll(ROOMS);
const made = new Map<string, Room>();
export function roomOf(id: string) { let r = made.get(id); if (!r && ROOMS[id]) { hang(ROOMS[id]); made.set(id, (r = new Room(ROOMS[id]))); } return r ?? null; }
void PALE;
