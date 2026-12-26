// Round I15: the larger buildings, planned again one by one. No two share a
// plan: the academy is a gallery with classrooms behind it, the museum an L
// round a tank wall, the observatory a drum, the inn a lobby and a corridor.
// Every spot and every person keeps the id it always had; only where they
// stand changes, so saves, errands and daily rounds are not touched.
import { SMALL } from './rooms15b.ts';
import { R } from './lay15.ts';
import { furn } from './furn.ts';
import type { Put, Rect, RoomDef, Zone } from './room.ts';
export type Face = 'side' | 'down' | 'up';
export type New = { rects?: Rect[]; zones?: Zone[]; door?: [number, number]; put?: Put[]; /** kept from before, plus these */ add?: Put[]; /** old things to leave out: kind, or kind@x,y */ drop?: string[]; at?: Record<string, [number, number, number?]>; who?: Record<string, [number, number, Face?, (1 | -1)?]>; dim?: number };
const NEW: Record<string, New> = {
  // ---- the academy: one long gallery, and behind it a classroom, the
  // professor's study and the reading room, each with its own door
  B02: { door: [270, 240], rects: [R(30, 152, 480, 88, 'parquet', 'hall'), R(0, 0, 188, 98, 'pale', 'cream'), R(206, 0, 128, 86, 'darkplank', 'plum'), R(352, 0, 188, 98, 'carpet', 'sage'), R(140, 98, 30, 54, 'pale', 'cream'), R(255, 86, 30, 66, 'darkplank', 'plum'), R(372, 98, 30, 54, 'carpet', 'sage')],
    zones: [{ x: 226, y: 170, w: 88, h: 44, floor: 'marble', edge: 'trim', round: true }],
    put: [['board', 76, 0, 0], ['lectern', 132, 28], ['abacus', 18, 16], ['window', 166, 0, 3], ['schooldesk', 34, 54, 0], ['schooldesk', 76, 54, 1], ['schooldesk', 118, 54, 2], ['schooldesk', 34, 82, 1], ['schooldesk', 76, 82, 2], ['chair', 34, 67, 1], ['chair', 76, 67, 1], ['chair', 118, 67, 1], ['chair', 34, 95, 1], ['chair', 76, 95, 1], ['plant', 178, 90, 1], ['bookpile', 172, 24, 0],
      ['bookcase', 230, 12, 0], ['window', 270, 0, 4], ['bookcase', 312, 12, 3], ['bigdesk', 272, 56, 0], ['armchair', 320, 76, 1], ['globe', 224, 60], ['bookpile', 222, 80, 1],
      ['bookcase', 374, 12, 0], ['bookcase', 412, 12, 1], ['bookcase', 450, 12, 2], ['window', 494, 0, 1], ['longtable', 462, 66, 1], ['chair', 442, 40, 4], ['chair', 482, 40, 4], ['chair', 442, 86, 5], ['chair', 482, 86, 5], ['armchair', 524, 56, 1], ['floorlamp', 526, 22, 2], ['bookpile', 522, 88, 1],
      ['window', 58, 152, 1], ['mapwall', 104, 152], ['scroll', 194, 152, 0], ['banner', 226, 152, 0], ['banner', 314, 152, 1], ['scroll', 346, 152, 1], ['window', 432, 152, 1], ['clock', 470, 152], ['window', 494, 152, 1],
      ['model', 270, 200], ['reception', 96, 202], ['lectern', 184, 176], ['column', 146, 214, 0], ['column', 394, 214, 0], ['trophy', 452, 166, 0], ['starglobe', 350, 178], ['pewrow', 446, 224, 0], ['plant', 44, 234, 0], ['plant', 498, 234, 0], ['coatrack', 44, 172, 0]],
    at: { gate: [270, 212], stars: [96, 218], progress: [184, 192], unit1: [34, 68], unit2: [76, 68], unit3: [118, 68], unit4: [76, 96], review: [462, 90] }, who: { chen: [272, 34], mira: [104, 28], toby: [34, 97, 'up'], ivy: [482, 90, 'up'] } },
  // ---- the library: stacks to walk between, a desk by the door, and a
  // carpeted reading floor with a window nook
  B03: { door: [176, 158], rects: [R(0, 0, 340, 158, 'darkplank', 'plum'), R(340, 40, 58, 96, 'carpet', 'plum')], zones: [{ x: 214, y: 46, w: 126, h: 104, floor: 'carpet', edge: 'trim' }],
    put: [['bookcase', 20, 12, 0], ['bookcase', 58, 12, 1], ['bookcase', 96, 12, 2], ['bookcase', 134, 12, 3], ['window', 172, 0, 3], ['aisle', 34, 116, 0], ['aisle', 78, 116, 1], ['aisle', 122, 116, 0], ['bookpile', 58, 148, 0], ['reception', 196, 58], ['fireplace', 268, 6], ['bookcase', 316, 12, 4], ['longtable', 274, 106, 0], ['chair', 254, 82, 4], ['chair', 294, 82, 4], ['chair', 254, 126, 5], ['chair', 294, 126, 5], ['globe', 228, 28], ['window', 370, 40, 3], ['armchair', 372, 84, 2], ['floorlamp', 390, 66, 2], ['bookpile', 352, 74, 1], ['plant', 388, 130, 2], ['plant', 14, 152, 0], ['lowshelf', 122, 150, 1]],
    at: { review: [274, 130], quiz: [254, 78] }, who: { lin: [196, 38] } },
  // ---- the island museum: a floor of glass cases, and a stone hall for the bones
  MUS: { door: [122, 164], rects: [R(0, 0, 236, 164, 'parquet', 'hall'), R(248, 14, 134, 118, 'slate', 'stone'), R(236, 56, 12, 44, 'slate', 'hall')], zones: [{ x: 262, y: 42, w: 106, h: 48, floor: 'earth', edge: 'trim' }],
    put: [['window', 28, 0, 1], ['tapestry', 118, 0, 0], ['window', 208, 0, 1], ['case3', 68, 54, 0], ['case3', 154, 54, 0], ['case3', 68, 92, 0], ['case3', 154, 92, 0], ['case3', 160, 132, 0], ['case3', 330, 126, 2], ['reception', 40, 132], ['tablet', 222, 24, 0], ['statue', 214, 146, 0], ['skeleton', 315, 78, 0], ['ropepost', 315, 104], ['tablet', 366, 40, 1], ['sconce', 270, 14], ['sconce', 352, 14], ['boulder', 264, 124, 0], ['plant', 14, 34, 0], ['plant', 66, 158, 0]],
    at: { donate: [40, 146] }, who: { quill: [40, 112] } },
  // ---- the ocean museum: a deck-floored lobby opening on the tank wall
  S01: { door: [54, 200], rects: [R(112, 0, 290, 200, 'slate', 'blue'), R(0, 72, 112, 128, 'deck', 'blue'), R(414, 44, 112, 110, 'pale', 'cream'), R(402, 92, 12, 34, 'pale', 'cream')], zones: [{ x: 132, y: 80, w: 108, h: 62, floor: 'pool', round: true }], dim: 0.34,
    put: [['window', 26, 72, 1], ['mapwall', 76, 72], ['reception', 50, 132], ['lobsterpot', 20, 192], ['shipmodel', 94, 100], ['plant', 96, 194, 0], ['coatrack', 14, 100, 1],
      ['seatank', 226, 16, 0], ['drum', 336, 22, 0], ['drum', 378, 30, 1], ['drum', 378, 90, 2], ['whalebones', 316, 142], ['ropepost', 292, 164], ['ropepost', 340, 164], ['shelltable', 156, 186], ['pewrow', 236, 190, 0], ['boulder', 126, 96, 6], ['boulder', 246, 142, 8], ['pebbles', 232, 88, 6],
      ['bookcase', 436, 56, 0], ['window', 478, 44, 1], ['medcase', 506, 56], ['desk', 474, 104, 1], ['chair', 474, 120, 1], ['tank', 506, 140], ['stool', 440, 142], ['bookpile', 430, 86, 0]],
    at: { whale: [316, 174, 34], tanks: [226, 34, 60], seadesk: [474, 120] }, who: { n03: [50, 112] } },
  // ---- the observatory: a drum under an open dome. The telescope stands on
  // its own turning floor; charts and study hang off the side of the wall
  W01: { door: [155, 196], rects: [R(40, 0, 230, 178, 'slate', 'hall', { round: true }), R(124, 160, 62, 36, 'slate', 'hall'), R(292, 58, 122, 106, 'carpet', 'plum'), R(250, 106, 42, 32, 'slate', 'hall'), R(-72, 86, 92, 86, 'darkplank', 'blue'), R(20, 114, 40, 30, 'slate', 'hall')], zones: [{ x: 88, y: 56, w: 134, h: 78, floor: 'deck', edge: 'step', round: true }],
    put: [['domeslit', 155, 4], ['greatscope', 155, 112], ['console', 86, 60, 0], ['console', 224, 60, 1], ['orrery', 98, 154], ['starglobe', 214, 152], ['sconce', 82, 12], ['sconce', 228, 12],
      ['bookcase', 312, 70, 0], ['bookcase', 350, 70, 3], ['window', 390, 58, 4], ['desk', 344, 112, 1], ['chair', 344, 128, 1], ['bed', 392, 156, 1], ['nightstand', 394, 98], ['plant', 304, 158, 0], ['bookpile', 372, 78, 1],
      ['bookcase', -52, 98, 1], ['mapwall', -10, 86, 0], ['charttable', -34, 136], ['chair', -34, 152, 1], ['bookpile', 8, 166, 0]],
    at: { stargaze: [155, 124], starchart: [-34, 152] }, who: { n08: [206, 118] } },
  // ---- the botanic garden: a round palm house with a pond, and a long bed-house
  W02: { door: [92, 184], rects: [R(0, 0, 184, 170, 'flag', 'glass', { round: true }), R(64, 150, 56, 34, 'flag', 'glass'), R(190, 18, 226, 126, 'flag', 'glass'), R(168, 70, 22, 34, 'flag', 'glass')], zones: [{ x: 54, y: 62, w: 76, h: 46, floor: 'pool', round: true }, { x: 214, y: 58, w: 88, h: 48, floor: 'earth', edge: 'trim' }, { x: 318, y: 58, w: 84, h: 48, floor: 'lawn', edge: 'trim' }],
    put: [['sapling', 40, 62, 0], ['sapling', 146, 66, 0], ['sapling', 92, 40, 1], ['plant', 24, 104, 0], ['plant', 160, 122, 2], ['flowerstand', 50, 146, 0], ['bucketrow', 142, 142, 1], ['hangbasket', 62, 10, 0], ['hangbasket', 124, 10, 3], ['potbench', 222, 32, 0], ['potbench', 284, 32, 1], ['seedrack', 334, 30], ['potbench', 384, 32, 2], ['plant', 232, 80, 0], ['plant', 258, 92, 1], ['plant', 284, 80, 2], ['flowerstand', 346, 98, 0], ['sapling', 388, 88, 2], ['reception', 246, 138], ['stool', 360, 124], ['bucketrow', 388, 138, 0], ['hangbasket', 254, 18, 1], ['hangbasket', 354, 18, 2]],
    at: { rareplants: [346, 112], leafcount: [246, 108, 30] }, who: { n09: [246, 118] } },
  // ---- the nature museum: a corner of the forest brought indoors
  W03: { door: [140, 156], rects: [R(0, 0, 268, 156, 'plank', 'cream'), R(280, 24, 126, 108, 'slate', 'stone'), R(268, 62, 12, 40, 'slate', 'cream')], zones: [{ x: 58, y: 36, w: 124, h: 62, floor: 'lawn', edge: 'trim' }],
    put: [['window', 94, 0, 2], ['window', 172, 0, 2], ['scroll', 34, 0, 0], ['scroll', 224, 0, 1], ['sapling', 76, 56, 1], ['sapling', 168, 58, 0], ['sapling', 124, 50, 1], ['deer', 116, 88], ['boulder', 162, 92, 3], ['pebbles', 96, 86, 3], ['ropepost', 110, 106], ['ropepost', 156, 106], ['stumpring', 32, 66], ['case3', 226, 44, 3], ['case3', 226, 86, 3], ['reception', 60, 138], ['perch', 24, 98], ['plant', 14, 150, 0], ['skeleton', 343, 82, 1], ['ropepost', 343, 104], ['sconce', 300, 24], ['sconce', 386, 24], ['case3', 336, 126, 3], ['tablet', 392, 122, 0]],
    at: { rings: [32, 78], exhibits: [226, 100] }, who: { n10: [60, 118] } },
  // ---- the manor: a stair hall between a drawing room and the dining room
  W04: { door: [206, 176], rects: [R(120, 0, 172, 176, 'parquet', 'cream'), R(0, 36, 108, 118, 'carpet', 'sage'), R(108, 88, 12, 36, 'parquet', 'cream'), R(304, 0, 156, 112, 'darkplank', 'plum'), R(292, 58, 12, 36, 'parquet', 'cream')], zones: [{ x: 152, y: 76, w: 108, h: 70, floor: 'marble', edge: 'trim' }],
    put: [['grandstair', 206, 62], ['window', 142, 0, 1], ['portrait', 270, 0, 0], ['column', 146, 90, 0], ['column', 266, 90, 0], ['reception', 158, 154], ['vase', 268, 146, 1], ['plant', 280, 170, 0], ['armchair', 246, 168, 1],
      ['fireplace', 54, 42], ['window', 14, 36, 1], ['window', 94, 36, 1], ['rug', 54, 92, 6], ['armchair', 20, 92, 1], ['armchair', 88, 78, 1], ['sofa', 54, 130, 1], ['floorlamp', 14, 132, 0], ['bookcase', 90, 148, 2],
      ['window', 334, 0, 1], ['tapestry', 382, 0, 1], ['window', 430, 0, 1], ['feast', 388, 72, 0], ['chair', 362, 48, 0], ['chair', 388, 48, 0], ['chair', 414, 48, 0], ['chair', 362, 92, 1], ['chair', 414, 92, 1], ['dresser', 442, 14, 0], ['candles', 446, 104], ['lectern', 324, 28], ['plant', 316, 106, 1]],
    at: { manor: [158, 168], guestbook: [324, 42] }, who: { n11: [158, 134] } },
  // ---- the town hall: a council chamber with benches; mayor and records behind
  B01: { door: [120, 188], rects: [R(0, 0, 240, 188, 'parquet', 'cream'), R(252, 0, 134, 88, 'carpet', 'plum'), R(240, 50, 12, 34, 'parquet', 'cream'), R(252, 142, 134, 64, 'darkplank', 'sage'), R(240, 146, 12, 32, 'parquet', 'cream')], zones: [{ x: 40, y: 14, w: 160, h: 38, floor: 'carpet', edge: 'step' }, { x: 4, y: 132, w: 232, h: 50, floor: 'marble', edge: 'trim' }],
    put: [['rostrum', 120, 38], ['flagpole', 58, 30, 0], ['flagpole', 182, 30, 1], ['window', 30, 0, 1], ['portrait', 80, 0, 0], ['tapestry', 120, 0, 1], ['window', 160, 0, 1], ['notice', 208, 0, 0], ['rugrun', 120, 112, 0], ['pewrow', 66, 86, 0], ['pewrow', 174, 86, 0], ['pewrow', 66, 114, 0], ['pewrow', 174, 114, 0], ['islemodel', 58, 162, 0], ['column', 14, 144, 0], ['column', 226, 136, 0], ['plant', 14, 182, 0], ['sofa', 192, 180, 0],
      ['window', 280, 0, 1], ['mapwall', 324, 0], ['bigdesk', 322, 62, 0], ['trophy', 366, 12, 0], ['globe', 268, 30], ['armchair', 282, 80, 1], ['plant', 374, 82, 1],
      ['archive', 274, 154, 0], ['archive', 312, 154, 1], ['archive', 350, 154, 2], ['desk', 352, 196, 1], ['parcels', 288, 200, 0], ['bookpile', 376, 172, 0]],
    at: { revival: [58, 176], notice: [208, 14], goals: [312, 168] }, who: { mei: [322, 40], sol: [352, 176] } },
  // ---- the café: a counter with its kitchen behind, a little stage, a window bay
  B07: { door: [92, 140], rects: [R(0, 0, 222, 140, 'plank', 'rose'), R(222, 40, 52, 82, 'plank', 'rose')], zones: [{ x: 0, y: 0, w: 114, h: 40, floor: 'check' }, { x: 126, y: 0, w: 72, h: 42, floor: 'deck', edge: 'step' }],
    put: [['shelf', 22, 0, 2], ['menu', 58, 0, 0], ['shelf', 94, 0, 4], ['coffeebar', 56, 54, 0], ['window', 128, 0, 0], ['picture', 196, 0, 0], ['piano', 162, 22], ['stool', 162, 38], ['pendant', 112, 8, 0], ['roundtable', 134, 82, 0], ['chair', 112, 76, 2], ['chair', 156, 76, 3], ['booth', 38, 98, 1], ['diner', 38, 118, 0], ['roundtable', 186, 116, 2], ['chair', 166, 110, 2], ['chair', 206, 110, 3], ['window', 248, 40, 0], ['armchair', 248, 78, 2], ['roundtable', 248, 112, 1], ['plant', 210, 34, 1], ['plant', 142, 136, 0]],
    at: { cafe: [56, 68], coaster: [134, 88], piano: [162, 42] }, who: { cora: [78, 34] } },
  // ---- the seaside café: half of it is a glazed veranda over the water
  S05: { door: [104, 134], rects: [R(0, 28, 184, 106, 'pale', 'blue'), R(196, 40, 128, 88, 'deck', 'glass'), R(184, 74, 12, 42, 'deck', 'blue')], zones: [{ x: 0, y: 28, w: 104, h: 34, floor: 'tile' }],
    put: [['menu', 40, 28, 0], ['shelf', 78, 28, 2], ['window', 116, 28, 1], ['coffeebar', 50, 78, 0], ['piano', 156, 42], ['stool', 156, 58], ['pendant', 112, 34, 0], ['roundtable', 134, 104, 0], ['chair', 114, 98, 2], ['chair', 154, 98, 3], ['sofa', 38, 122, 0], ['plant', 172, 128, 1], ['roundtable', 226, 86, 2], ['chair', 206, 80, 2], ['chair', 246, 80, 3], ['roundtable', 292, 96, 1], ['chair', 272, 90, 2], ['chair', 312, 90, 3], ['hangbasket', 230, 40, 0], ['hangbasket', 290, 40, 3], ['plant', 210, 122, 0], ['plant', 314, 124, 2], ['shipmodel', 260, 122]],
    at: { seacafe: [50, 92], song: [156, 64] }, who: { n06: [80, 58] } },
  // ---- the academy restaurant: long shared table, booths, and a real kitchen
  A01: { door: [128, 154], rects: [R(0, 0, 230, 154, 'parquet', 'sage'), R(242, 0, 120, 104, 'check', 'cream'), R(230, 46, 12, 36, 'check', 'cream')], zones: [{ x: 6, y: 0, w: 62, h: 24, floor: 'flag', edge: 'trim' }],
    put: [['fireplace', 36, 6], ['window', 84, 0, 0], ['menu', 122, 0, 0], ['window', 160, 0, 0], ['picture', 200, 0, 0], ['reception', 184, 58], ['feast', 62, 82, 0], ['chair', 36, 58, 0], ['chair', 62, 58, 0], ['chair', 88, 58, 0], ['booth', 38, 122, 1], ['diner', 38, 142, 0], ['booth', 186, 116, 1], ['diner', 186, 138, 1], ['candles', 124, 34], ['plant', 220, 148, 0], ['stove', 272, 14], ['hood', 272, 0], ['counter', 304, 12, 2], ['sink', 341, 12, 0], ['shelf', 324, 0, 4], ['island', 294, 62, 0], ['larder', 334, 102, 0], ['sack', 254, 98, 0], ['sack', 270, 100, 1]],
    at: { academymeal: [184, 72], splitbill: [62, 96] }, who: { n21: [184, 38] } },
  // ---- the seafood restaurant: kitchen and cold store on one side, a tank to choose from
  B13: { door: [204, 172], rects: [R(108, 0, 200, 172, 'darkplank', 'cream'), R(0, 0, 96, 84, 'tile', 'brick'), R(96, 40, 12, 34, 'tile', 'cream'), R(0, 138, 96, 52, 'flag', 'brick'), R(34, 84, 30, 54, 'flag', 'brick')],
    put: [['stove', 30, 14], ['hood', 30, 0], ['counter', 66, 12, 2], ['island', 48, 62, 1], ['fishline', 48, 138, 0], ['barrel', 14, 180, 2], ['fishcrate', 76, 182, 0], ['fishcrate', 76, 166, 2], ['shopcounter', 158, 52, 1], ['menu', 134, 0, 0], ['aquarium', 236, 16, 0], ['window', 290, 0, 0], ['net', 182, 0], ['table', 248, 84, 1], ['chair', 228, 62, 0], ['chair', 268, 62, 0], ['booth', 146, 102, 0], ['diner', 146, 124, 0], ['table', 262, 144, 1], ['chair', 242, 122, 0], ['chair', 282, 122, 0], ['candles', 196, 96], ['wheel', 212, 0], ['lobsterpot', 126, 164], ['plant', 298, 166, 0]],
    at: { eatery: [158, 66] }, who: { rosa: [158, 32], wen: [268, 66] } },
  // ---- the clinic: waiting room, then a ward with curtained beds
  B11: { door: [62, 168], rects: [R(0, 60, 128, 108, 'check', 'cream'), R(140, 0, 212, 112, 'pale', 'cream'), R(128, 72, 12, 36, 'check', 'cream')],
    put: [['reception', 42, 106], ['window', 84, 60, 1], ['clock', 60, 60], ['herbs', 26, 60, 0], ['pewrow', 86, 138, 0], ['plant', 14, 162, 0], ['plant', 116, 162, 1], ['coatrack', 112, 84, 0], ['window', 166, 0, 1], ['window', 222, 0, 1], ['cot', 164, 62, 0], ['drape', 194, 60, 0], ['cot', 224, 62, 1], ['drape', 254, 60, 0], ['eyechart', 280, 0], ['medcase', 316, 12], ['washstand', 338, 100], ['desk', 298, 80, 1], ['stool', 322, 96], ['scale', 270, 42], ['herbs', 330, 0, 0]],
    at: { checkup: [298, 94], tea: [42, 120] }, who: { xu: [298, 60] } },
  // ---- the inn: a lobby by the fire, then a passage with two rooms off it
  B12: { door: [78, 150], rects: [R(0, 0, 176, 150, 'plank', 'blue'), R(188, 92, 166, 34, 'plank', 'blue', { cut: 0 }), R(176, 92, 12, 34, 'plank', 'blue'), R(188, -36, 78, 72, 'pale', 'sage'), R(276, -36, 78, 72, 'pale', 'rose'), R(196, 36, 26, 56, 'plank', 'blue'), R(284, 36, 26, 56, 'plank', 'blue')],
    put: [['reception', 48, 48], ['keyrack', 48, 0], ['window', 86, 0, 1], ['fireplace', 134, 6], ['rug', 134, 56, 6], ['armchair', 106, 66, 1], ['armchair', 160, 66, 1], ['luggage', 14, 64], ['sofa', 128, 142, 2], ['plant', 14, 144, 1], ['feast', 48, 110, 0], ['chair', 28, 88, 0], ['chair', 68, 88, 0], ['bed', 244, 22, 1], ['nightstand', 218, -22], ['window', 218, -36, 2], ['picture', 246, -36, 0], ['bed', 332, 22, 0], ['nightstand', 306, -22], ['window', 306, -36, 0], ['luggage', 334, 32], ['plant', 344, 120, 0], ['picture', 250, 92, 0], ['clock', 334, 92]],
    at: { inn: [48, 62] }, who: { ada: [48, 28] } },
  // ---- the warehouse: the sea comes in at one side, under the hoist
  B18: { door: [104, 172], rects: [R(0, 0, 340, 172, 'deck', 'brick', { cut: 0 })], zones: [{ x: 236, y: 62, w: 104, h: 110, floor: 'pool' }],
    put: [['window', 60, 0, 4], ['window', 150, 0, 4], ['net', 240, 0], ['window', 300, 0, 4], ['pallet', 38, 40, 0], ['pallet', 104, 40, 1], ['pallet', 170, 40, 2], ['pallet', 38, 104, 2], ['crate', 90, 96, 0], ['crate', 112, 98, 4], ['barrel', 138, 96, 0], ['barrel', 154, 100, 2], ['hoist', 226, 130], ['fishcrate', 214, 164, 0], ['fishcrate', 214, 148, 2], ['dinghy', 290, 130, 0], ['keg', 24, 146], ['sack', 58, 150, 0], ['sack', 70, 154, 1], ['rope', 150, 160], ['toolrack', 200, 0], ['fishline', 104, 0, 1], ['lantern', 190, 96]],
    at: { crates: [104, 54] } },
};
/** Visitors' places in the rebuilt rooms: x, y, facing. */
export const SEATS15: Record<string, [number, number, Face, (1 | -1)?][]> = {
  B01: [[84, 124, 'up'], [160, 124, 'up']], B02: [[330, 212, 'up'], [212, 214, 'up']], B03: [[234, 106, 'side', 1], [316, 106, 'side', -1], [146, 136, 'up']], MUS: [[300, 114, 'up'], [78, 70, 'up'], [190, 112, 'side', -1]], S01: [[196, 60, 'up']], W01: [[116, 122, 'side', 1]], B07: [[108, 86, 'side', 1], [160, 86, 'side', -1], [66, 124, 'side', -1]], S05: [[110, 106, 'side', 1], [158, 106, 'side', -1]], A01: [[104, 80, 'side', -1], [152, 134, 'side', 1]], B13: [[196, 116, 'up'], [180, 130, 'side', -1], [236, 142, 'side', 1]], B12: [[134, 82, 'up'], [88, 112, 'side', -1]],
};
export function rebuild15(all: Record<string, RoomDef>) {
  for (const [id, n] of [...Object.entries(NEW), ...Object.entries(SMALL)] as [string, New & { more?: Rect[] }][]) {
    const d = all[id]; if (!d) { console.warn('no room', id); continue; }
    if (n.more) d.rects = [...d.rects, ...n.more];
    if (n.rects) d.rects = n.rects; if (n.zones) d.zones = n.zones; if (n.dim !== undefined) d.dim = n.dim;
    if (n.door) d.door = { x: n.door[0], y: n.door[1] };
    if (n.drop) d.put = d.put.filter((p) => !n.drop!.includes(p[0]) && !n.drop!.includes(`${p[0]}@${p[1]},${p[2]}`));
    if (n.put) d.put = n.put; if (n.add) d.put = [...d.put, ...n.add];
    for (const s of d.spots ?? []) { const q = n.at?.[s.id]; if (q) { s.x = q[0]; s.y = q[1]; if (q[2]) s.r = q[2]; } }
    for (const p of d.people ?? []) { const q = n.who?.[p.who]; if (q) { p.x = q[0]; p.y = q[1]; if (q[2]) p.face = q[2]; if (q[3]) p.dir = q[3]; } }
  }
}
const FIRE = new Set(['fireplace', 'forge', 'oven', 'candles', 'sconce', 'pendant', 'nightstand', 'lantern', 'floorlamp', 'walllamp', 'seatank', 'lens', 'smokerack']);
/** Every room of any size has lamps on its wall, and they hang where the wall is free: about one to every hundred paces of it. */
const hung = new WeakSet<RoomDef>();
/** Done when a room is first wanted: it measures every piece of furniture in it. */
export function hang(d: RoomDef) {
  if (d.cave || hung.has(d)) return; hung.add(d);
  for (const r of d.rects) {
    if (r.w < 48 || r.h < 34 || r.paper === 'glass') continue;
    const lit = d.put.filter((p) => FIRE.has(p[0]) && p[1] >= r.x && p[1] <= r.x + r.w && p[2] >= r.y - 8 && p[2] <= r.y + r.h).map((p) => p[1]), top = (x: number) => (r.round ? r.y + (r.h / 2) * (1 - Math.sqrt(Math.max(0, 1 - ((x - r.x - r.w / 2) / (r.w / 2)) ** 2))) : r.y);
    const free = (x: number) => !d.rects.some((q) => q !== r && x + 7 > q.x && x - 7 < q.x + q.w && q.y < r.y + 4 && q.y + q.h > r.y - 44)
      && !d.put.some((p) => { const f = furn(p[0], p[3] ?? 0); return x + 8 > p[1] - f.ox && x - 8 < p[1] - f.ox + f.c.width && p[2] - f.oy < top(x) - 20 && p[2] - f.oy + f.c.height > top(x) - 40; });
    const n = Math.max(1, Math.round(r.w / 110));
    for (let i = 0; i < n; i++) {
      const want = r.x + (r.w * (i + 0.5)) / n; if (lit.some((x) => Math.abs(x - want) < 44)) continue;
      let best = NaN; for (let x = r.x + 14; x <= r.x + r.w - 14; x++) if (free(x) && (Number.isNaN(best) || Math.abs(x - want) < Math.abs(best - want))) best = x;
      if (!Number.isNaN(best) && !lit.some((x) => Math.abs(x - best) < 36)) { d.put = [...d.put, ['walllamp', Math.round(best), Math.round(top(best))]]; lit.push(best); }
    }
  }
}
