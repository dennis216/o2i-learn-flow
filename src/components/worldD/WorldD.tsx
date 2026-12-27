// Infinity Island, the walkable world at 6400x4800 (local route
// /arcade/world). Chunked ground (640 px), the game's own player, camera
// (whole-number "2x" view) and walking speed; round 9 adds the farm game
// (play/): free tilling, tools, days and seasons, rooms behind the doors,
// the islanders and the new interface. The question bank, answers, rewards
// and tasks of the real game are not changed: everything played here lives
// in its own save (play/sim.ts). The player's place is kept in the save's
// `worldD` field (worldSave.ts), never in the old map's fields.
import { Way } from './play/way.ts';
import { hang, type Hung } from './play/boards.ts';
import { aimNow, guidePost, guideTalk } from './play/guide.ts';
import { placeOf } from './play/places.ts';
import { useEffect, useRef, useState } from 'react';
import { actor, scenery, type Paint } from '../islandPixels';
import { explorer, still, type Pose } from '../islandWalker';
import { ART } from '../islandArt';
import { drawKit, drawKitBody, drawKitFront, castShadow } from '../islandKitHouses';
import { recentKey } from '@/lib/islandProgress';
import * as keep from './play/store.ts';
import { useLanguage } from '@/contexts/LanguageContext';
import { fill, plainQuotes } from './play/names.ts';
import { data, loadGrid, M, F, isFace as isFaceM, Solids, Walk, type Grid, type Building, type Prop } from './world';
import { vnoise, CHUNK, stepMax } from './paint';
import { plantSprites, TRUNK, TOWN_DECOR, artName, formal, graybox, type Built } from './sprites';
import { propArt, type PropKind } from '@/viewlab/art/townProps';
import { Soil } from './farm';
import { paintFarmGround } from './farmGround';
import { FARM_AREA, FARM_BUILDINGS, FARM_DROP, FARM_LAYOUTS, FARM_PROPS, FARM_TREES, TILE, type LayoutId } from './farmPlan';
import { animalArt, type Action as AnimalAction } from '@/viewlab/art/animals';
import { PETS, type PetKind, type PetDir } from '@/viewlab/art/pets';
import { makeHerd, stepHerd, beastFrame, type Beast } from './herd';
import { drawFarm, drawPetSheet, petActs } from './beastAtlas';
import type { KitSprite } from '../islandKitHouses';
import { drawPlant, setShore, shoreAt, waterPlants, wetAt } from './water';
import { bridgeLamps, byBridge, liftAt, railBoxes, railItems, SPANS, spanAt, spanDecks, tread } from './spans';
import type { Lamp, Pane } from './light';
import { PET_CYC, START, STRETCH, cycleAt, ease, gaitAt, newTurn, hopShift, poseFrame, restPose, turnTo, wantSpeed, type PetPose } from './petMotion';
import { readWorldPos, withWorldPos, type WorldPos } from './worldSave';
import { Game } from './play/game.ts';
import * as S from './play/sim.ts';
import { FarmWork, cropImg, type Drawn, type Ground, type Plan } from './play/farmwork.ts';
import type { Crop } from './play/crops9.ts';
import { iconCanvas } from './play/icons.ts';
import { bodyPose, toolFrame, TIMING, TOOL_ORIGIN } from './play/tools.ts';
import { cascade, thing } from './play/wild.ts';
import { Stage } from './play/stage.ts';
import { SCENES } from './play/scenes16.ts';
import './play/scenes16b.ts';
import { CRAFT, BOAT, drawAfloat, drawBuoy, pile, type BoatKind } from './play/boats.ts';
import { pierDecks, pierLamp, ringPost, ropeCoil, tyre } from './play/piers.ts';
import { isSea, layPier, quayPier, type Pier } from './play/harbour.ts';
import { BERTHS, LAIN, PIERS17, touch as knock, type Pose as SeaPose, type Side } from './play/docks.ts';
import { aboard, onDeck } from './play/hulls.ts';
import { allCourses, drawFerry, drawPlank, drawWake, poses, Voyage, wayOf, type Lie } from './play/voyage.ts';
import { LINES } from './play/seatable.ts';
import { SeaLife } from './play/sealife.ts';
import { personArt, PERSON_O } from './play/people.ts';
import { Land } from './ground12';
import { canon, keyName, keyOf } from './play/keys';
import { isWall, POSTS, STEPS, TRUNK11, woodAt, ZONES, zoneAt } from './land12';
import { BOATS14, JETTIES14 } from './land14';
import { Shade, undergrowth, type Tree } from './play/grove';
import { tree11, NEEDLED, GROWTHS, LOW, setTreeHand } from './play/flora';
import { strew } from './play/strew.ts';
import { ISLE, ISLE_DECOR } from './play/isles.ts';
import { allFacts, moorings, takeFacts } from './play/facts.ts';
import { drawBeam, drawSails, drawWheel, markArt } from './play/marks.ts';
import { standArt } from './play/props9.ts';
import { roomOf, ROOMS } from './play/rooms.ts';
import { furn } from './play/furn.ts';
import { homeRoom } from './play/home.ts';
import { mind } from './play/favours.ts';
import { setCue } from './play/cue.ts';
import { icebooth, shownIn, PLACES, SHEETS } from './play/deeds2.ts';
import { Room, type Spot } from './play/room.ts';
import { makeClime } from './clime';
import { Painters, type Tile } from './painters';
import { groundScene, Ways, type Site } from './groundScene';
import { drawPool, drawPuddles, drawWeather, glints, poolsIn, type Pool, inColour, lightAt, lightRoom, shadeAt, drifted, turned, snowed, tint } from './play/sky.ts';
import { People, talkTo, type Folk } from './play/folk.ts';
import { groundOf, LIFE } from './play/town.ts';
import { call as callName, talkLabel } from './play/who.ts';
import { doorOf, layField, mineDoor, openShop, roomAct, slotTalk } from './play/deeds.ts';
import { spot } from './play/secrets.ts';
import { SITES } from './play/sites.ts';
import { DARK, FAIR_POOLS, SQUARE, drawFair, fairFolk, fairPost, strung } from './play/fair.ts';
import { awaited, fairSky, keeperHome, keeperKnown, foggy, millStill, openSteps, over, postOf, storyTalk } from './play/story.ts';
import { CAMP15, TRAIL_LAMPS } from './land15';
import { FOG, paintMap } from './play/mapArt.ts';
import { MineLevel, mineOf } from './play/mine.ts';
import { baked, cool, fire } from './play/kiln.ts';
import { hasCast } from '../islandHouseArt';
import Ui, { type Where } from './play/Ui.tsx';
import { cue, footSound, setAmbience, setMusic, toolSound } from '../islandAudio';

const WW = data.size[0], WH = data.size[1];
const CX = Math.ceil(WW / CHUNK), CY = Math.ceil(WH / CHUNK);
/** The miller's wheat; the sea in front of the town; the pine across the stream. */
const MILLFIELD: [number, number] = [3456, 3168], HARBOR = [2960, 3690, 4600, 4420], JAM: [string, number, number, number][] = [['pinejam', 3272, 2806, 0]];
const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const CAP = coarse ? 40 : 64;

type Face = 'down' | 'up' | 'side';
type Walker = { x: number; y: number; level: number; face: Face; dir: 1 | -1; moving: boolean; dist: number; idle: number };
/** the ferries' two ends by name, in the order the boats are listed */
const PIERS = LINES.map((q) => [q.a.name, q.b.name]);
type Slot = { id: string; x: number; y: number; label: [string, string]; kind: 'study' | 'ferry' | 'door' | 'thing' | 'site'; ferry?: number; r?: number; when?: (s: S.State) => boolean };
/** Any place behind a door: a furnished room or a level of the mine. */
type Inside = Room | MineLevel;

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------- props
const PROP_BOX: Record<string, [number, number]> = {
  boulder: [12, 6], standing: [6, 4], lamp: [4, 3], bench: [16, 4], fountain: [38, 20], well: [22, 14], statue: [8, 6],
  stall: [24, 10], crates: [10, 6], barrels: [8, 6], bandstand: [30, 20], beehive: [6, 4], ruinpillar: [7, 5], seastack: [18, 10],
  stump: [16, 7], log: [36, 6], crag: [28, 9], crag1: [28, 8], crag2: [30, 9], bones: [30, 7], campfire: [22, 8],
  timber: [32, 6], anvil: [12, 5], playground: [70, 5], mast: [30, 14], upturned: [52, 8], fishstall: [48, 10], shellstall: [48, 10], netframe: [50, 4], crane: [24, 8], anchor: [28, 8], slip: [84, 12], pots: [34, 8], handcart: [32, 8], lifering: [6, 3], bunting: [0, 0], board: [14, 3], beacon: [8, 8], picnic: [14, 6], turtle: [8, 4], parasol: [2, 2],
};
// Props built as small solids (townProps.ts): the old flat kinds map onto
// them, and the formal buildings bring their own dressing (TOWN_DECOR).
const SOLID: Record<string, PropKind> = {
  bench: 'bench', lamp: 'lamppost', fountain: 'fountain', well: 'well', stall: 'producestand', crates: 'crates',
  barrels: 'barrel', board: 'noticeboard', picnic: 'cafetable',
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
function drawBeast(c: CanvasRenderingContext2D, b: Beast) {
  if (b.sheet) {
    // round I: baked 3D-model atlas
    if (b.sheet.startsWith('pet:')) {
      const br = b.sheet.slice(4);
      const act = b.act === 'walk' || b.act === 'sleep' || b.act === 'eat' ? b.act : 'idle';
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
/** Never shown as a place name: study notes, and hidden spots with nothing to see yet. */
const UNNAMED = /预留|秘洞|树洞|海蚀洞$|隐秘沙滩/;
/** Is it winter at a spot? (The warm south never is.) */
let winterAt: (x: number, y: number) => boolean = () => false;
/** The season a spot shows: the warm south and the rainforest never turn. */
let seasonAt: (x: number, y: number) => 0 | 1 | 2 | 3 = () => 0;
const SUMMER = new Set(['poppy', 'daisy', 'bell', 'gold', 'heather']);
function drawProp(c: CanvasRenderingContext2D, p: Prop, t: number) {
  const th = thing(p.k === 'seastack' ? 'seastack' + ['', 1, 2][(p.x >> 3) % 3] : p.k), cold = winterAt(p.x, p.y);
  if (cold && SUMMER.has(p.k)) return;
  if (th) {
    c.drawImage(p.k === 'campfire' ? th.img : turned(th.img, p.k, seasonAt(p.x, p.y)), Math.round(p.x) - th.ox, Math.round(p.y) - th.oy);
    if (p.k === 'campfire') for (let i = 0; i < 9; i++) { const q = (t * 1.7 + i / 9) % 1, w = (1 - q) * 5 + 1; c.fillStyle = q < 0.3 ? '#fff0a0' : q < 0.6 ? '#f8a63a' : '#d83a2c'; c.fillRect(Math.round(p.x - w / 2 + Math.sin(t * 7 + i * 2) * 2 * q), Math.round(p.y - 5 - q * 13), Math.ceil(w), 2); }
    return;
  }
  const sk = (p.k.startsWith('+') ? p.k.slice(1) : SOLID[p.k]) as PropKind | undefined;
  if (sk) {
    const s = solidOf(sk, p.h ?? (p.k === 'standing' ? 1 + (Math.round(p.x) % 3) : 1));
    // a soft contact shadow, then the prop on its foot
    c.fillStyle = 'rgba(28,40,24,0.28)';
    const sw = Math.round(s.w + 4);
    c.fillRect(Math.round(p.x - sw / 2 + 2), Math.round(p.y - 1), sw, 2);
    c.fillRect(Math.round(p.x - sw / 2 + 4), Math.round(p.y + 1), sw - 4, 1);
    c.drawImage(turned(s.c, sk, seasonAt(p.x, p.y)), Math.round(p.x - s.ox), Math.round(p.y - s.oy));
    if (sk === 'pergola' && p.x === 2954) {
      const rect=(x:number,y:number,w:number,h:number,color:string)=>{
        c.fillStyle=color;c.fillRect(p.x+x,p.y+y,w,h)
      };
      for (const side of [-1,1]) {
        for (let j=0;j<5;j++) {
          const x=side*(17-j*2), y=-43+j%3;
          rect(x,y,4,3,'#3d6948');rect(x+1,y-1,2,2,'#8caf57');
          if(j%3===1)rect(x,y+1,2,2,'#f9d878')
        }
        rect(side*14-1,-47,2,19,'#805438');rect(side*14-1,-47,1,19,'#d29a5f')
      }
      rect(-22,-48,44,2,'#7f5036');rect(-21,-48,42,1,'#d2a064');
      // A brass open-book crest over the reading desk.
      rect(-8,-36,16,9,'#62422f');rect(-7,-35,14,7,'#345d54');
      for(const x of [-5,1]){rect(x,-34,5,5,'#ffe5ab');rect(x+1,-33,3,1,'#bb935b')}
      rect(-1,-30,2,2,'#d8a457');
      for(const x of [-18,18]){rect(x-1,-21,3,4,'#ffcb64');rect(x,-21,1,3,'#fff3bf')}
      for(let i=0;i<5;i++){
        rect(8+i*2,-16-i%2,2,5,['#ad5740','#527c87','#cb8b4e','#e3c896','#62845b'][i])
      }
      rect(7,-11,11,1,'#b7824c');
      rect(-7,-20,5,4,'#eee4bc');rect(-1,-20,5,4,'#fff1ca');
      rect(-6,-19,3,1,'#967958');rect(0,-18,3,1,'#967958')
    }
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
    default: r(-3, -6, 6, 6, '#8a8a8a');
  }
}

const PLACES_EN: Record<string, string> = { '鹰巢岩': "Eagle's Nest Rock", '废弃木屋': "Forsaken cabin", '林溪河口芦苇荡': "Creek-mouth reeds", '藤蔓岩壁': "Vine wall", '湾心岛（隐秘遗迹岛）': "Mid-Bay Isle", '潮汐水池': "Tide pools", '西南岬观景点': "Southwest cape", '鲸湾礁石岸': "Whale Bay rocks", '雾岛（礁石与海蚀洞岛）': "Mist Isle", '龟岛（野生动物岛）': "Turtle Isle", '星沙洲（小型度假岛）': "Star Sand Isle", '海鸟礁': "Seabird Reef", '河畔水磨坊': "Riverside mill", '风筝坡': "Kite Slope", '沙溪观鸟台': "Bird blind", '林边露营地': "Woodside camp", '野莓坡': "Berry Slope", '茶园梯田': "Tea terraces", '鳟鱼滩': "Trout Shallows", '雨林边缘营地': "Rainforest camp", '北岭垭口': "North Ridge pass", '西坡丘陵': "West hills", '西坡小农庄': "West hill farmstead", '柳塘': "Willow Pond", '平原废弃木屋': "Old cabin on the plain", '卧牛石': "Resting Ox Stone", '芦苇湿地': "Reed marsh", '银溪河湾休息处': "Silver Creek bend", '东坡丘陵': "East hills", '东坡小农庄': "East hill farmstead", '风蚀石群': "Wind-carved stones", '南坡果园': "South orchard", '蓝花坡': "Blueflower Slope", '蛙鸣池': "Frog Pond", '丘顶望台': "Hilltop lookout", '椰林岛（热带植物岛）': "Coconut Isle", 玩家农场: 'Your farm', 果园: 'Orchard', 野花草甸: 'Flower meadow', 老石圈: 'Stone circle', 风车丘: 'Windmill hill', 蜂箱坡: 'Beehive slope', 十字路口小神龛: 'Crossroads shrine', 北麓牧场: 'North pasture', 钟楼广场: 'Clock Square', 数学学院: 'Math Academy', 木码头与渔船: 'Old pier', 渔村: 'Fishing village', 河畔公园: 'Riverside park', 海滨步行街: 'Waterfront', 三叠瀑: 'Triple Falls', 天池: 'Sky Pool', 山顶观景台: 'Summit lookout', 山间木屋: 'Mountain cabin', 北岭矿洞: 'North mine', 矿洞入口营地: 'Mine camp', 矿石装车台: 'Loading stage', 高山草甸: 'High meadow', 岩石山顶: 'Rocky top', 银溪峡谷: 'Silver gorge', 山脚松林: 'Pine foot', 千年古树: 'The old tree', 镜湖: 'Mirror Lake', 林间空地: 'Clearing', 蘑菇林: 'Mushroom woods', 林瀑: 'Forest falls', 深林: 'Deep woods', 古代遗迹: 'Ancient ruins', 翠瀑与翠潭: 'Jade falls', 丛林河谷: 'Jungle valley', 鹦鹉林: 'Parrot woods', 灯塔: 'Lighthouse', 长滩: 'Long beach', 隐湾: 'Hidden cove', 芦苇潟湖: 'Reed lagoon', 沙丘: 'Dunes' };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;

// --------------------------------------------------------- the component
export default function WorldD() {
  const t = plainQuotes(useLanguage().t);
  const say = useRef(t);
  say.current = t;
  const ref = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const boards = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null), tagA = useRef<HTMLDivElement>(null), tagB = useRef<HTMLDivElement>(null);
  const [game] = useState(() => { const g = new Game(); g.panel = { k: 'title' }; return g; });
  const [ready, setReady] = useState(false), [warm, setWarm] = useState(false);
  const [hud, setHud] = useState({ place: '', prompt: '', dbg: '', where: 'out' as Where });
  const [debug, setDebug] = useState(false);
  const debugRef = useRef(debug);
  debugRef.current = debug;
  const api = useRef<{ act: () => void; use: (on: boolean) => void } | null>(null);

  // the houses are painted off this thread, while the title shows
  useEffect(() => {
    let on = true;
    Promise.all([fire([...new Set([...data.buildings, ...FARM_BUILDINGS].map((b) => artName(b as Building)).filter((n): n is string => !!n))]), loadGrid(), takeFacts()]).then(() => on && setWarm(true));
    return () => { on = false; cool(); };
  }, []);

  useEffect(() => {
    if (!warm) return;
   let alive = true, raf = 0;
    const t = (en: string, zh: string) => say.current(en, zh);
    const s9 = () => game.s;
    const paused = () => !!game.panel && !game.stage?.roam;
    const cv = ref.current!, ctx = cv.getContext('2d')!;
    const pal = getComputedStyle(document.documentElement).getPropertyValue('--island-colors').trim().split(/\s+/);
    ART.forEach((c, i) => (pal[200 + i] = c));
    pal[11] = '#3c7f93'; pal[13] = '#5a9ea6'; pal[14] = '#b4ddd5'; pal[49] = '#2c6274';
    const plant = plantSprites(pal);
    let grid: Grid;
    let walk: Walk;
    const solids = new Solids(); for (const b of railBoxes()) solids.add(b); // the bridges' rails
    const keys = new Set<string>();
    let pointer: { x: number; y: number } | null = null;

    // ---------- view: the game's own whole-number scale ("2x" camera)
    let VW = 400, VH = 254, PXS = 2, FOOT = 38 /* what the toolbar covers at the foot of the screen */, view: Inside | null = null; // view: the room the scale was chosen for
    let forceS = 0; // dev only: a fixed scale for layout checks
    const fit = () => {
      const el = box.current!;
      const bw = el.clientWidth, bh = el.clientHeight, dpr = devicePixelRatio || 1;
      const ratio = bw / Math.max(1, bh);
      const frame = 1.25 * (ratio < 1 ? Math.min(216, 250 * ratio) : Math.min(400, (innerHeight < 520 ? 130 : innerWidth <= 1100 ? 176 : 190) * ratio));
      const device = bw * dpr;
      // Desktop review uses two physical pixels per world pixel at DPR 1.
      // Keep the adaptive framing on phones and tablets.
      PXS = forceS || (!coarse && bw >= 1200 ? Math.round(2 * dpr) : Math.max(1, Math.round(device / frame)));
      // Indoors every room has its own whole-number scale: as large as the
      // room allows, so a cottage fills the screen and a museum still fits.
      const span = view && !(view instanceof MineLevel) ? view.span : null;
      if (span && !forceS) {
        const best = Math.floor(Math.min((device * 0.95) / (span.x1 - span.x0), (bh * dpr * (bh < 520 ? 0.96 : 0.88)) / (span.y1 - span.y0)));
        PXS = Math.max(Math.ceil(PXS * 0.7), Math.min(Math.round(PXS * 2.5), best));
      }
      VW = Math.ceil(device / PXS);
      VH = Math.ceil((bh * dpr) / PXS);
      FOOT = Math.ceil(((bw < 760 || bh < 520 ? 58 : 74) * dpr) / PXS);
      cv.width = VW;
      cv.height = VH;
      cv.style.width = (VW * PXS) / dpr + 'px';
      cv.style.height = (VH * PXS) / dpr + 'px';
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
    data.trees.push(...(FARM_TREES.filter((x) => x[2] !== 'fruit') as typeof data.trees)); // the orchard is planted ground now (farmwork.ts)
    // round H: the farm's own buildings (stable, tool shed, byre, duck
    // house); the graybox silo is a prop now
    data.buildings = data.buildings.filter((b) => !FARM_DROP.includes(b.id));
    for (const fb of FARM_BUILDINGS)
      if (!data.buildings.some((b) => b.id === fb.id)) data.buildings.push({ ...fb, roof: null, face: 'S', refs: '', graybox: false });
    // round 9: a few plots nudged so no house stands in another's doorway,
    // and no tree hides a front door or grows through the ruins
        data.trees = data.trees.filter(([x, y]) => !data.buildings.some((b) => { const dx = x - b.x, dy = y - b.y; return b.id === 'F12' ? Math.hypot(dx / 120, (dy - 30) / 110) < 1 : b.id === 'F16' ? Math.abs(dx) < 104 && dy > -60 && dy < 110 : Math.abs(dx) < b.w / 2 + 16 && dy > -b.d / 2 - 6 && dy < b.d / 2 + (Math.abs(dx) < 26 ? 104 : 62); }));
    const stars: { o: Obj; box: Parameters<Solids['add']>[0] | null }[] = [];
    for (const tr of data.trees) {
      const star = tr[2][0] === '*', o: Obj = { x: tr[0], y: tr[1], kind: 'tree', t: tr, top: 136, w: star ? 150 : 110 };
      put(o);
      const tb = star ? TRUNK11[tr[2].slice(1)] : TRUNK[tr[2]], box = tb && { x0: tr[0] - tb[0] / 2, y0: tr[1] - tb[1], x1: tr[0] + tb[0] / 2, y1: tr[1] + 1 };
      if (box) solids.add(box);
      if (star) stars.push({ o, box: box || null });
    }
    /** The ground before a building's door. */
    const doorAt = (id: string) => { const d = doors.get(id), b = data.buildings.find((q) => q.id === id); return d ?? (b ? { x: b.x, y: b.y + b.d / 2 + 8 } : null); };
    // where to stand in front of each formal building's door
    const dressed: { decor: (typeof TOWN_DECOR)[keyof typeof TOWN_DECOR]; id: string }[] = [];
    const farmWalls: [number, number, number, number][] = [];
    const farmDoors: [number, number][] = [];
    const faceY = new Map<string, number>(), bulk: { id: string; x0: number; x1: number; y0: number; y1: number }[] = []; // each house's front, and the room its picture takes
    const doors = new Map<string, { x: number; y: number }>();
    const kits = new Map<string, KitSprite>(), footOf = new Map<string, Built['foot']>();
    for (const b of data.buildings) {
      const built = formal(b) ?? graybox(b);
      if (built.dy !== undefined) {
        // a formal town building: its record now gives the front wall's foot
        b.y += built.dy;
        b.graybox = false;
      }
      footOf.set(b.id, built.foot);
      if (built.kit) kits.set(b.id, built.kit);
      if (built.kit) doors.set(b.id, { x: b.x + built.kit.anchors.steps.x, y: b.y + built.kit.anchors.steps.y + 3 });
      if (built.town) dressed.push({ decor: TOWN_DECOR[built.town], id: b.id }); else if (ISLE_DECOR[b.id]) dressed.push({ decor: ISLE_DECOR[b.id], id: b.id });
      if (built.mark) doors.set(b.id, { x: b.x, y: b.y + 8 });
      faceY.set(b.id, b.y + (built.kit ? 0 : b.d / 2)); bulk.push({ id: b.id, x0: b.x - built.img.width / 2, x1: b.x + built.img.width / 2, y0: b.y - built.oy + 12, y1: b.y + 4 });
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
      // The bounding rectangle of the two gateposts used to close the gap.
      if (k === 'gate') {
        solids.add({ x0: x - 9, y0: y - 6, x1: x - 6, y1: y + 1 });
        solids.add({ x0: x + 7, y0: y - 2, x1: x + 9, y1: y + 1 });
      } else if (k === 'pergola') {
        for (const dx of [-18, 18]) for (const dy of [-20, 0])
          solids.add({ x0: x + dx - 1.5, y0: y + dy - 1.5, x1: x + dx + 1.5, y1: y + dy + 1.5 });
        solids.add({ x0: x - 18, y0: y - 16, x1: x - 13, y1: y - 3 });
        solids.add({ x0: x - 14, y0: y - 20, x1: x + 10, y1: y - 15 });
      } else if (k === 'gazebo') {
        // railed on three sides, open at the front step: walk in and rest
        solids.add({ x0: x - 17, y0: y - 16, x1: x + 17, y1: y - 12 });
        for (const dx of [-15, 15]) solids.add({ x0: x + dx - 2, y0: y - 16, x1: x + dx + 2, y1: y + 3 });
      } else if (f && k !== 'jetty' && k !== 'ramp' && k !== 'duckramp') solids.add({ x0: x + f[0], y0: y + f[1], x1: x + f[2], y1: y + f[3] + 1 });
    }
        // the neighbours' fields, on the 16 px tiles: clear of doorstep and pond
    const FIELD: Record<number, [number, number, number, number]> = { 2150: [2128, 2848, 112, 64], 3960: [3808, 2672, 96, 64] };
    data.props.push({ k: 'plot', x: MILLFIELD[0], y: MILLFIELD[1], w: 96, h: 48 } as Prop); // the miller's wheat, watered by the ditch (story, chapter 2)
    for (const p of data.props) if (p.k === 'plot' && FIELD[p.x]) [p.x, p.y, p.w, p.h] = FIELD[p.x];
    for (const p of data.props) {
      if (p.k === 'plot') { put({ x: p.x + p.w! / 2, y: p.y + p.h!, kind: 'prop', p, top: p.h! + 40, w: p.w! + 40 }); continue; }
      put({ x: p.x, y: p.y, kind: 'prop', p, top: 40, w: 60 });
      const pb = PROP_BOX[p.k];
      const pf = p.k.startsWith('+') ? propArt(p.k.slice(1) as PropKind, p.h ?? 1).foot : null;
      if (pf) solids.add({ x0: p.x + pf[0], y0: p.y + pf[1], x1: p.x + pf[2], y1: p.y + pf[3] + 1 });
      else if (pb) solids.add({ x0: p.x - pb[0] / 2, y0: p.y - pb[1], x1: p.x + pb[0] / 2, y1: p.y + 1 });
    }

    // ---------- chunks: near-camera load, neighbour preload, far release
    // the season colours lawns and leaves; the rainforest, its bay and
    // the palm isles off the south-east keep their green all year
    let season = S.seasonOf(s9().day), rung = Math.floor(s9().min / 60);
    const { evergreen, thaw } = makeClime(() => grid);
    // the neighbours' fields: real tilled soil, their crops by season (they
    // are scenery: the neighbours tend them)
    const NEIGHBOUR: [Crop | null, Crop | null][] = [['cabbage', 'potato'], ['corn', 'tomato'], ['pumpkin', 'sunflower'], [null, null]];
    const fields = new Map<Prop, Soil>(); let millDry = false, wheelT = 0;
    /** 0 while the wheel stands still, 1 once it runs. */
    const milling = () => (stage.lit || !millStill(s9()) ? 1 : 0);
    const parched = new Map<HTMLCanvasElement, HTMLCanvasElement>(), parch = (c: HTMLCanvasElement) => { let q = parched.get(c); if (!q) { q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const g = q.getContext('2d')!; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(190,146,58,.5)'; g.fillRect(0, 0, q.width, q.height); parched.set(c, q); } return q; };
    const fieldOf = (p: Prop) => {
      let so = fields.get(p); const mill = p.x === MILLFIELD[0], dry = mill && milling() < 1;
      if (so && (!mill || millDry === dry)) return so; if (mill) millDry = dry;
      const open = (x: number, y: number) => {
        for (let dx = -10; dx <= 10; dx += 5) for (let dy = -10; dy <= 10; dy += 5) if ((grid.flag[((y + dy) >> 2) * grid.W + ((x + dx) >> 2)] & 16) || grid.mat[((y + dy) >> 2) * grid.W + ((x + dx) >> 2)] !== M.grass) return false;
        return !data.trees.some(([a, b]) => Math.abs(a - x) < 16 && Math.abs(b - y) < 14);
      };
      so = new Soil(() => true, { x0: p.x - 16, y0: p.y - 16, x1: p.x + p.w! + 16, y1: p.y + p.h! + 16 } as typeof FARM_AREA, true);
      for (let ty = p.y / 16; ty < (p.y + p.h!) / 16; ty++) for (let tx = p.x / 16; tx < (p.x + p.w!) / 16; tx++)
        if (open(tx * 16 + 8, ty * 16 + 8)) so.tiles.set(ty * 4096 + tx, { st: mill ? (dry ? 'tilled' : 'wet') : ty % 2 ? 'wet' : 'tilled', stage: 0, g: 0, dry: 0, seed: hash(tx * 3, ty * 5), still: true });
      so.paintAll();
      fields.set(p, so);
      return so;
    };
    winterAt = (x, y) => season === 3 && !evergreen(x, y);
    seasonAt = (x, y) => (evergreen(x, y) ? 0 : season as 0 | 1 | 2 | 3);
    // the houses under snow come from the kiln; until one is done, snow just
    // lies along its edges
    const colds = new Map<string, KitSprite>();
    const coldKit = (b: Building, k: KitSprite): KitSprite => {
      if (!winterAt(b.x, b.y)) return k;
      const hit = colds.get(b.id); if (hit) return hit;
      const n = artName(b);
      if (n && k.winter && !baked(n, true)) return { ...k, img: snowed(k.img), front: k.front && snowed(k.front), winter: undefined, lit: undefined };
      const c = { ...(k.winter ? drifted(k, k.winter()) : k), shadowFor: k.shadowFor, ...(k.winter ? { winter: undefined, lit: undefined } : {}) }; colds.set(b.id, c); return c;
    };
    const snowSoon = () => { if (s9().day % 56 >= 38 || season === 3) void fire([...new Set(data.buildings.filter((b) => kits.has(b.id) && !evergreen(b.x, b.y)).sort((p, q) => Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y)).map((b) => artName(b as Building)).filter((n): n is string => !!n))], true); };
    const chunks = new Map<number, Tile>();
    let painters: Painters | null = null, stale = new Set<number>(); // stale: painted for the season before, shown until the new one is ready
    const stats = { painted: 0, evicted: 0, sync: 0, lastMs: 0, totalMs: 0, maxMs: 0, stallMs: 0, workMs: 0 };
    /** The ground of a chunk, or null while the painters are still at it. */
    const getChunk = (k: number) => {
      const c = chunks.get(k); if (!c) return null;
      chunks.delete(k); chunks.set(k, c); return c;
    };
    const laid = (k: number, _se: number, pic: Tile, ms: number) => {
      const old = chunks.get(k); if (old && 'close' in old) old.close();
      chunks.set(k, pic); stale.delete(k);
      stats.painted++; stats.lastMs = ms; stats.totalMs += ms; stats.maxMs = Math.max(stats.maxMs, ms);
    };
    const release = (keep: Set<number>) => {
      for (const [k, c] of chunks) {
        if (chunks.size <= CAP) break;
        if (!keep.has(k)) { if ('close' in c) c.close(); chunks.delete(k); stale.delete(k); stats.evicted++; }
      }
    };
    /** Is all the ground in view painted? A change of scene stays dark until it is. */
    const inView = () => { const out: number[] = []; for (let y = Math.max(0, Math.floor(cam.y / CHUNK)); y <= Math.min(CY - 1, Math.floor((cam.y + VH - 1) / CHUNK)); y++) for (let x = Math.max(0, Math.floor(cam.x / CHUNK)); x <= Math.min(CX - 1, Math.floor((cam.x + VW - 1) / CHUNK)); x++) out.push(y * CX + x); return out; };
    const groundDone = () => inView().every((k) => chunks.has(k));
    /** Wanted chunks: all that is in view and a screen's margin round it, more of it ahead in the direction of travel; the nearest first. */
    const preload = (x: number, y: number, vx: number, vy: number) => {
      const l = Math.hypot(vx, vy), ax = l > 0.1 ? vx / l : 0, ay = l > 0.1 ? vy / l : 0, M1 = CHUNK * 0.9, px = x + ax * 220, py = y + ay * 220;
      const x0 = Math.max(0, Math.floor((cam.x - M1 + Math.min(0, ax) * 300) / CHUNK)), x1 = Math.min(CX - 1, Math.floor((cam.x + VW + M1 + Math.max(0, ax) * 300) / CHUNK)), y0 = Math.max(0, Math.floor((cam.y - M1 + Math.min(0, ay) * 300) / CHUNK)), y1 = Math.min(CY - 1, Math.floor((cam.y + VH + M1 + Math.max(0, ay) * 300) / CHUNK));
      const key = ((x0 * 64 + x1) * 64 + y0) * 64 + y1 + (chunks.size + stale.size * 1000) * 2 ** 26 + season * 2 ** 44;
      if (key === asked) return kept; asked = key;
      const far = (k: number) => Math.hypot((k % CX) * CHUNK + CHUNK / 2 - px, Math.floor(k / CX) * CHUNK + CHUNK / 2 - py), see = new Set(inView()), want: number[] = [];
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) want.push(j * CX + i);
      for (const k of see) if (!want.includes(k)) want.push(k);
      want.sort((p, q) => (see.has(q) ? 1 : 0) - (see.has(p) ? 1 : 0) || far(p) - far(q));
      painters!.ask([...want.filter((k) => !chunks.has(k)), ...want.filter((k) => stale.has(k))], season);
      return (kept = new Set(want));
    };
    let asked = -1, kept = new Set<number>();

    // ---------- the walkers
    const me: Walker = { x: data.start[0], y: data.start[1], level: 0, face: 'down', dir: 1, moving: false, dist: 0, idle: 0 };
    const pet: Walker & { path: [number, number][]; repath: number; stuck: number; sit: number } = { ...me, path: [], repath: 0, stuck: 0, sit: 0 };
    const petStats = { teleports: 0, maxGap: 0, searches: 0, failed: 0, searchMs: 0 };
    // footprints: where the player has walked since the pet last had a clear
    // line to them. Every crumb is a spot the player stood on, so the pet can
    // always follow them over stairs and around cliffs.
    const trail: [number, number, number][] = [];
    // the place behind a door the player is in; null: out on the island
    let room: Inside | null = null;
    let outDoor = { x: me.x, y: me.y }; // where they come out again
    /** May someone stand here? The new level, or -1; indoors the level is 0. */
    const stand = (x: number, y: number, lv: number, half = 4) => (room ? (room.feet(x, y, half) ? 0 : -1) : walk.feet(x, y, lv, half));
    let cam = { x: me.x - 200, y: me.y - 127 };
    let fade = 0, fadeHeld = 0, fadeTo: (() => void) | null = null;
    let ride: Voyage | null = null; const sea = new SeaLife();
    // the ferries' piers (play/harbour.ts), and where each ferry lies now
    const piers: { a: Pier | null; b: Pier | null }[] = [];
    const lies: Lie[] = BERTHS.map((q) => ({ side: 'a', bow: q.a.ways[0].bow })), allPiers = () => [...new Set(piers.flatMap((q) => [q.a, q.b]).filter((p): p is Pier => !!p))];
    /** the boat hand of each ferry: a job, not one of the island's named people */
    const crew = (g: CanvasRenderingContext2D, x: number, y: number, v: Voyage) => { const s = Math.sin(v.h), c = Math.cos(v.h), f = v.stage === 'on' || v.stage === 'ashore' ? 'down' : Math.abs(c) > 0.6 ? 'side' : s > 0 ? 'down' : 'up'; g.save(); g.translate(Math.round(x), Math.round(y)); if (f === 'side' && c < 0) g.scale(-1, 1); g.drawImage(personArt('crew', f as Face, -1, false, v.stage === 'ashore' ? 'v' + (Math.floor(v.t * 4) % 2) : ''), -PERSON_O[0], -PERSON_O[1]); g.restore(); };
    /** on the planks of the boat and not on the pier or the gangplank */
    const onHull = (v: Voyage, w: { x: number; y: number }) => { const c = Math.cos(v.h), q = Math.sin(v.h); return Math.abs((w.y - v.y) * c - (w.x - v.x) * q) < BOAT[v.k].D - 1; };
    const moored: { k: BoatKind; x: number; y: number; dir: number }[] = [], buoys: [number, number][] = [];
    const slots: Slot[] = [];
    /** The open ground a place in the islanders' day stands for. */
    const groundAt = (at: string) => {
      const g = groundOf(at), [a, b, c] = g.slice(1).split(',');
      if (g[0] === '=') return nearWalk(+a, +b, 160);
      const d = doorAt(a); return d ? nearWalk(d.x + +b, d.y + +c, 90) : null;
    };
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
    const findPath = (sx: number, sy: number, slv: number, tx: number, ty: number, limit = 9000, pad = 96, body = 3, G = 8, cost?: (x: number, y: number) => number) => {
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
          const g2 = gs[cur] + (dx && dy ? 1.414 : 1) * (cost ? cost((x0 + nx) * G + G / 2, (y0 + ny) * G + G / 2) : 1);
          if (g2 >= gs[ni]) continue;
          const nl = stand((x0 + nx) * G + G / 2, (y0 + ny) * G + G / 2, lvl[cur], body);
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
      if (!keep.isTrial()) return null; // the site page has its own place, and leaves the old island's save alone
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
        return readWorldPos({ worldD: JSON.parse(localStorage.getItem(keep.at().pos) ?? 'null') });
      } catch {
        return null;
      }
    };
    let lastSave = 0;
    const savePos = () => {
      if (ride) return;
      const pos: WorldPos = room ? { v: 1, x: outDoor.x, y: outDoor.y, level: walk.level(outDoor.x, outDoor.y), scene: 'world', savedAt: Date.now() } : { v: 1, x: me.x, y: me.y, level: me.level, scene: 'world', savedAt: Date.now() };
      try {
        const id = activeId();
        if (id) {
          const next = withWorldPos(localStorage.getItem(id)!, pos);
          if (next) localStorage.setItem(id, next);
        } else localStorage.setItem(keep.at().pos, JSON.stringify(pos));
      } catch {
        /* storage full or blocked: the graybox keeps going */
      }
    };

    // ---------- the farm game (play/): the soil painted here, the rules and
    // the bag in play/sim.ts, what each tool does in play/farmwork.ts
    let soil: Soil | null = null, field: FarmWork | null = null, bench: Ground | null = null;
    let farmFg: ReturnType<typeof paintFarmGround> | null = null;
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
    type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; col: string; w: number; icon?: string; bag?: number; leaf?: boolean };
    // the bag on the player's back puffs up as something goes in
    let bagPop = 0;
    let bits: Bit[] = [];
    const burst = (x: number, y: number, n: number, col: string[], up = 1, spread = 1) => {
      for (let i = 0; i < n; i++)
        bits.push({ x, y, z: 4, vx: (Math.random() - 0.5) * 40 * spread, vy: (Math.random() - 0.5) * 16 * spread, vz: (20 + Math.random() * 30) * up, life: 0.5 + Math.random() * 0.4, col: col[i % col.length], w: 1 + (Math.random() < 0.3 ? 1 : 0) });
    };
    const fly = (id: string, x: number, y: number, delay = 0.2) => { bits.push({ x, y, z: 6, vx: 0, vy: 0, vz: 66, life: 4, col: '', w: 0, icon: id, bag: delay }); };
    const isWet = (x: number, y: number, cast = false) => {
      if (room) return room.wet?.(x, y) ?? false;
      const m = walk.material(x, y);
      if (!cast && Math.hypot(x - 2716, (y - 2662) * 1.3) < 20) return true; // the well fills a can, but holds no fish
      return m <= M.reef || m === M.river || m === M.lake || (x > FARM_AREA.x0 && x < FARM_AREA.x1 && y > FARM_AREA.y0 && y < FARM_AREA.y1 && wetAt(x, y));
    };
    /** The tile the player is facing; a click near them turns them to it. */
    const aim = { t: 0, tx: 0, ty: 0 };
    const aimTile = (): [number, number] => {
      if (aim.t > 0) return [aim.tx, aim.ty];
      const fx = me.face === 'side' ? me.dir * 14 : 0, fy = me.face === 'up' ? -15 : me.face === 'down' ? 10 : -3;
      const b = room instanceof MineLevel || !room ? null : room.def.beds, o = b ? bedAt(b) : [0, 0];
      return [Math.floor((me.x + fx - o[0]) / TILE), Math.floor((me.y + fy - o[1]) / TILE)];
    };
    const bedAt = (b: { x: number; y: number }) => (room as Room ? [b.x + (room as Room).ox, b.y + (room as Room).oy] : [0, 0]);
    // fishing: cast, wait for the float to dip, then pull at once
    let fish: null | { x: number; y: number; t: number; bite: number; state: 'fly' | 'wait' | 'bite' } = null;
    const rod = (): Plan | null => {
      const fx = me.face === 'side' ? me.dir : 0, fy = me.face === 'up' ? -1 : me.face === 'down' ? 1 : 0;
      let at: [number, number] | null = null;
      for (let d = 18; d <= 52; d += 6) if (isWet(me.x + fx * d, me.y - 4 + fy * d, true)) at = [me.x + fx * d, me.y - 4 + fy * d];
      if (!at) return { kind: 'rod', ok: false, run: () => ({ ok: false, why: ['Face the water to cast your line', '对着水面才能抛竿'] }) };
      const [x, y] = at;
      return { kind: 'rod', ok: true, run: () => { fish = { x, y, t: 0.35, bite: 1.6 + Math.random() * 4, state: 'fly' }; toolSound('swish'); } };
    };
    const pull = () => {
      const f = fish!;
      fish = null;
      if (f.state !== 'bite') { game.say(['Too early', '收早了'], { warn: true }); toolSound('splash'); return; }
      const m = room ? M.lake : walk.material(f.x, f.y), r = Math.random(), id = m <= M.reef ? (r < 0.72 ? 'sardine' : 'snapper') : 'trout';
      if (S.give(s9().bag, id)) { game.say(['The bag is full', '背包满了'], { warn: true }); return; }
      s9().stats.caught++;
      fly(id, f.x, f.y, 0.1); burst(f.x, f.y, 12, ['#8ad0f0', '#e4f6ff'], 1.2); toolSound('splash'); cue('loot'); game.got([{ id, n: 1 }]);
    };
    /** What the thing in hand would do on the tile aimed at. */
    const planNow = (): { p: Plan; tx: number; ty: number } | null => {
      if (!field) return null;
      const id = S.held(s9())?.id, [tx, ty] = aimTile();
      if (!id) return null;
      if (id === 'rod') { const p = rod(); return p && { p, tx, ty }; }
      if (room instanceof MineLevel) { const p = room.plan(id, me.x + (me.face === 'side' ? me.dir * 13 : 0), me.y + (me.face === 'up' ? -13 : me.face === 'down' ? 10 : -2), game, { burst, fly }); return p && { p, tx, ty }; }
      field.here = room ? bench : field.out;
      field.face = me.face === 'side' ? [me.dir, 0] : [0, me.face === 'up' ? -1 : 1];
      { const b = room && !(room instanceof MineLevel) ? room.def.beds : null, o = b ? bedAt(b) : [0, 0]; field.hand = [me.x - o[0] + (me.face === 'side' ? me.dir * 14 : 2), me.y - o[1] + (me.face === 'up' ? -7 : me.face === 'down' ? 3 : 0), 11]; }
      const p = field.plan(id, tx, ty);
      return p && { p, tx, ty };
    };
    const swing = () => {
      if (fade || ride || paused() || !field || field.swing) return;
      if (fish) { if (fish.state !== 'fly') pull(); return; }
      const q = planNow(), id = S.held(s9())?.id;
      if (!q || !id) return;
      me.moving = false;
      field.begin(q.p.kind, id, () => { const d = q.p.run(); if (d) game.tell(d); else game.touch(); });
    };

    // ---------- interaction
    const nearest = () => {
      if (room) return null;
      let best: Slot | null = null, bd = 1e9;
      for (const s of slots) {
        const d = Math.hypot(s.x - me.x, s.y - me.y);
        if (d < (s.r ?? 26) && d < bd && (!s.when || s.when(s9()))) { best = s; bd = d; }
      }
      return best;
    };
    const go = (mid: () => void) => { if (fade) return; me.moving = false; fade = 0.001; fadeTo = mid; };
    game.on.fade = go;
    game.on.fair = (then) => { go(() => { const s = s9(); s.min = Math.max(s.min, DARK + 5); for (const p of folk!.all) if (fairFolk.includes(p.id)) p.at = null; me.face = 'down'; game.touch(); }); setTimeout(() => { if (alive && !game.panel) then(); }, 1900); };
    setCue(cue);
    const settle = () => {
      if (view !== room) { view = room; fit(); }
      // the pet arrives beside its person, never on top of them
      const by = ([[-17, 1], [17, 1], [-15, -9], [15, -9], [0, 14], [0, -18]] as const).find(([a, b]) => stand(me.x + a, me.y + b, me.level, 3) >= 0) ?? [-10, room ? -2 : 4];
      pet.x = me.x + by[0]; pet.y = me.y + by[1]; pet.level = me.level; pet.path = []; pet.stuck = 0; pet.sit = 0; trail.length = 0; petLook.px = pet.x; petLook.py = pet.y;
      if (stand(pet.x, pet.y, pet.level, 3) < 0) { pet.x = me.x; pet.y = me.y; }
      const b = camBounds(); cam = { x: me.x - VW / 2, y: me.y - 12 - VH / 2 }; clampCam(b);
      bits = []; fish = null; savePos(); game.save();
    };
    /** Through a door: into room `id`, or out (null). */
    /** The guide's arrow, prints and leader (play/way.ts). */
    const way = new Way({ game, me: me as never, folk: () => folk, room: () => (room ? { id: room instanceof MineLevel ? 'mine' : room.id, exit: room instanceof MineLevel ? undefined : room.exit, spots: room.spots } : null), stand: (x, y, lv, q) => stand(x, y, lv, q), near: (x, y, q) => nearWalk(x, y, q), level: (x, y) => walk.level(x, y), door: (id) => doorAt(id), slot: (id) => slots.find((q) => q.id === id) ?? null, mat: (x, y) => walk.material(x, y) });
    game.on.shop = (k) => openShop(game, k);
    /** Where the story puts someone, whatever their usual day. */
    const storyAt = (id: string): string | null => {
      const post = stage.on ? null : guidePost(s9(), id) ?? postOf(s9(), id); if (post) return post;
      const s = s9(), eve = fairPost(s, id);
      // people slip into the square, and out of it again, while nobody is looking
      if (eve) { const p = folk!.all.find((q) => q.id === id)!, far = !!room || Math.abs(SQUARE.x - me.x) > VW / 2 + 130 || Math.abs(SQUARE.y - me.y) > VH / 2 + 130; if (p.at === eve || p.at === null || (far && (p.room !== null || Math.hypot(p.x - me.x, p.y - me.y) > 380))) return eve; }
      if (id === 'n18') return !keeperKnown(s) ? '~M01' : keeperHome(s) ? 'M01' : over(s) ? (s.min >= 9 * 60 && s.min < 17 * 60 && s.weather !== 'rain' ? '@B04,-64,40' : '~B12') : null;
      return null;
    };
    // ---- scenes (play/stage.ts): people, camera and weather lent to the story for a while
    let rise = 0;
    const stage = new Stage({
      touch: () => game.touch(), cue, calm: () => !!game.cfg.calm, me: me as never, dark: () => !!fade,
      fade: (mid) => soon(mid),
      roomAt: () => (room && !(room instanceof MineLevel) ? [room.ox, room.oy] : [0, 0]),
      put: (id, x, y, f, dir) => {
        const was = room; room = id === null ? null : id === 'F01' ? homeRoom(s9()) : roomOf(id); const R = room && !(room instanceof MineLevel) ? room : null;
        me.x = x + (R?.ox ?? 0); me.y = y + (R?.oy ?? 0); me.level = R || stage.set ? 0 : walk.level(me.x, me.y); me.face = f; if (dir) me.dir = dir; me.moving = false; if (was !== room) { view = room; fit(); }
        pet.x = me.x - 16; pet.y = me.y + 2; pet.level = me.level; pet.path = []; trail.length = 0; const b = camBounds(); cam = { x: me.x - VW / 2, y: me.y - 12 - VH / 2 }; clampCam(b); bits = [];
      },
      path: (x0, y0, x1, y1) => (room || stage.set ? [[x1, y1]] : (findPath(x0, y0, walk.level(x0, y0), x1, y1, 160000, 200, 4, 6) ?? [[x1, y1]]).map((q) => [q[0], q[1]] as [number, number]).concat([[x1, y1]])),
      level: (x, y) => (room || stage.set ? 0 : walk.level(x, y)),
      hour: (h, sky) => { s9().min = h * 60; if (sky) s9().weather = sky as never; },
      doorOf: (id) => doors.get(id)!, drawMe: (g) => { oval(me.x, me.y, 7, 2, 0.3); drawPlayer(me, g); },
      sail: (from, dur) => {
        room = null; const c = allCourses().open; ride = new Voyage(5, { side: 'b', bow: 0 }, cue, { P: poses(c.p), to: c.to, time: dur }); sea.start(ride); [me.x, me.y] = ride.deck(aboard(ride.k).stand); me.moving = false; cam = { x: me.x - VW / 2, y: me.y - VH / 2 }; clampCam(camBounds()); void from;
      },
      sailing: () => !!ride, boat: () => (ride ? { x: ride.x, y: ride.y, at: (u: number, v: number) => ride!.deck([u, v]), face: Math.cos(ride.h) >= 0 ? 1 as const : -1 as const } : null),
      pet: () => pet as never, petAt: (x, y) => { pet.x = x; pet.y = y; pet.level = room ? 0 : walk.level(x, y); pet.path = []; pet.sit = 0; trail.length = 0; petLook.happy = 1.6; },
      pier: () => ({ near: (x, y) => { const q = nearWalk(x, y, 80); return q ? [q.x, q.y] : [x, y]; } }),
      rally: () => { for (const p of folk!.all) if (fairFolk.includes(p.id)) p.at = null; },
      spark: (x, y, n, cols, v) => burst(x, y, n, cols, v ?? 1),
    });
    game.stage = stage;
    /** Into the dark now, whatever fade is under way. */
    const soon = (mid: () => void) => { me.moving = false; if (!fade) { go(mid); return; } fadeTo = mid; if (fade >= 1) fade = Math.min(0.999, 2 - fade); };
    game.on.scene = async (sc, then) => {
      if (stage.on) return;
      const s = s9(), was = { min: s.min, weather: s.weather, room, x: me.x, y: me.y, level: me.level, face: me.face, out: { ...outDoor } }, first = !s.tale.opened && sc.id === 'opening';
      if (first) { s.tale.begun = s.day; game.save(); }
      keys.clear(); pointer = null; holding = false; fish = null; game.open({ k: 'scene' });
      const whole = await stage.play(sc.id, (q) => sc.run(q, game));
      if (!alive) return;
      soon(() => {
        stage.close(); ride = null; lies[5] = { side: 'a', bow: BERTHS[5].a.ways[0].bow }; s.min = was.min; s.weather = was.weather; room = was.room; me.x = was.x; me.y = was.y; me.level = was.level; me.face = was.face; outDoor = was.out; view = undefined as never;
        sc.end(game, whole);
        if (first) { const d = doors.get('F01')!, h = homeRoom(s), bed = h.spots.find((q) => q.id === 'bed')!; outDoor = { x: d.x, y: d.y + 12 }; room = h; me.x = bed.x; me.y = bed.y; me.level = 0; me.face = 'down'; }
        for (const p of folk!.all) p.at = null;
        settle(); game.open(null); game.save();
        if (first && !(s.tale.named && (s.tale.pet || s.tale.petlater))) game.open({ k: 'setup' });
        then?.(); game.touch();
      });
    };
    let mug = '';
    game.on.mug = () => {
      if (mug) return mug;
      pc.clearRect(0, 0, 160, 128); actor(paint, undefined, 0, 0, false, false, {}, { ...still, face: 'down', step: -1, seconds: 1 });
      const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
      for (let x = 0; x < 48; x += 8) { g.fillStyle = x % 16 ? '#d8c494' : '#d0b988'; g.fillRect(x, 0, 8, 48); } g.fillStyle = '#a88454'; g.fillRect(0, 34, 48, 14); g.fillStyle = '#7c5a34'; g.fillRect(0, 33, 48, 2);
      g.drawImage(pix, 64 - 10, 92 - 25, 20, 20, 4, 8, 40, 40); pc.clearRect(0, 0, 160, 128); return (mug = c.toDataURL());
    };
    const enter = (id: string | null, at?: { x: number; y: number }) => {
      const r = id === null ? null : id.startsWith('mine') ? mineOf(+id.slice(4), s9()) : id === 'F01' ? homeRoom(s9()) : roomOf(id);
      if (id !== null && !r) return;
      if (!room && r) outDoor = { x: me.x, y: me.y };
      cue(id === null || !id.startsWith('mine') ? 'open' : 'house');
      go(() => {
        room = r;
        if (r) { me.x = at?.x ?? r.spawn.x; me.y = at?.y ?? r.spawn.y; me.level = 0; me.face = r instanceof MineLevel ? 'down' : 'up'; if (r instanceof MineLevel) r.arrive(s9(), game); }
        else { const p = nearWalk(outDoor.x, outDoor.y, 60) ?? { ...outDoor, level: walk.level(outDoor.x, outDoor.y) }; me.x = p.x; me.y = p.y; me.level = p.level; me.face = 'down'; }
        if (r && !(r instanceof MineLevel) && r.def.beds) openBeds(r);
        settle();
      });
    };
    const openBeds = (r: Room) => {
      const b = r.def.beds!;
      if (!bench) { const so = new Soil(() => true, { x0: 0, y0: 0, x1: b.w * TILE, y1: b.h * TILE } as typeof FARM_AREA, true); bench = { f: s9().green, soil: so, indoors: true }; }
      field!.sync(bench);
    };
    /** Something to do with E: people first, then things, doors, ripe crops, trees, the pet. */
    let atDoor: string | null = null; // the door E would open just now
    const offer = (): { label: [string, string]; run: () => void } | null => {
      atDoor = null;
      if (stage.on) { const q = stage.roam?.spots.map((p) => ({ p, d: Math.hypot(p.x - me.x, p.y - me.y) })).filter((p) => p.d < p.p.r).sort((a, b) => a.d - b.d)[0]?.p; return q && !fade ? { label: q.label, run: () => stage.roam?.pick(q.id) } : null; }
      if (!field || ride || fade) return null;
      if (fish) return { label: fish.state === 'bite' ? ['Pull!', '收竿！'] : ['Wait for a bite…', '等鱼上钩……'], run: () => { if (fish && fish.state !== 'fly') pull(); } };
      const rid = room?.id ?? null, s = s9(), ax = me.x + (me.face === 'side' ? me.dir * 10 : 0), ay = me.y + (me.face === 'up' ? -10 : me.face === 'down' ? 8 : 0);
      const who = folk?.near(rid, ax, ay, 24);
      const spot = room ? room.spots.filter((q: Spot) => Math.hypot(q.x - me.x, q.y - me.y) < (q.r ?? 24)).sort((a: Spot, b: Spot) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] : null;
      if (room && !(room instanceof MineLevel) && me.face === 'down' && Math.hypot(room.exit.x - me.x, room.exit.y - me.y) < 22) return { label: ['Go out', '出门'], run: () => enter(null) };
      const dr = !room && me.face === 'up' ? nearest() : null; // walking up to a door means wanting in, whoever stands beside it
      if (dr?.kind === 'door') { atDoor = dr.id; return { label: dr.label, run: () => slotAct(dr) }; }
      if (who && (!(spot && who.seat) || awaited(s, who.id))) return { label: talkLabel(who.id), run: () => chat(who) };
      if (room) {
        if (spot) {
          const run = () => roomAct(spot, room!, { g: game, enter, who: (id) => folk!.all.find((q) => q.id === id && q.room === rid) ?? null, chat });
          // whoever keeps the counter says hello once a day, and speaks up when something is on their mind
          return { label: spot.id === 'hull' && s.works.boat ? ['Look over the boat', '看看小船'] : spot.label, run: () => (who && (!s.friends[who.id]?.talk || mind(game, who.id).length) ? chat(who, [{ label: spot.label, run }]) : run()) };
        }
        if (who) return { label: talkLabel(who.id), run: () => chat(who) };
        if (!(room instanceof MineLevel) && Math.hypot(room.exit.x - me.x, room.exit.y - me.y) < 20) return { label: ['Go out', '出门'], run: () => enter(null) };
      }
      const [tx, ty] = aimTile(), gr = room ? bench : field.out;
      if (gr && (!room || (room as Room).def?.beds)) {
        const k = S.tk(tx, ty), under = S.tk(Math.floor((me.x - (room ? bedAt((room as Room).def.beds!)[0] : 0)) / TILE), Math.floor((me.y - (room ? bedAt((room as Room).def.beds!)[1] : 0) - 1) / TILE));
        for (const q of [k, under]) if (S.ripe(gr.f[q])) return { label: ['Harvest', '收获'], run: () => { me.moving = false; const [hx, hy] = S.un(q); field!.begin('hand', 'basket', () => { if (game.tell(field!.reapAll(gr, hx, hy))) cue('pick'); }); } };
        if (!room) for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const c = S.tk(tx + i, ty + j);
          if (s.placed[c]?.k === 'chest' && Math.hypot((tx + i) * TILE + 8 - me.x, (ty + j) * TILE + 10 - me.y) < 24) return { label: ['Open the chest', '打开储物箱'], run: () => game.open({ k: 'chest', at: c }) };
        }
      }
      const st = nearest();
      if (st) { if (st.kind === 'door') atDoor = st.id; return { label: st.label, run: () => slotAct(st) }; }
      if (!room) {
        const tr = field.treeAt(ax, ay, 19);
        if (tr) { const g5 = S.treeStage(tr, s.day); return { label: g5 === 5 ? ['Pick the fruit', '摘果子'] : ['Look at the tree', '看看果树'], run: () => { me.moving = false; field!.begin('hand', 'basket', () => game.tell(field!.pick(tr))); } }; }
      }
      const pdx = pet.x - me.x, pdy = pet.y - me.y, fdx = me.face === 'side' ? me.dir : 0, fdy = me.face === 'up' ? -1 : me.face === 'down' ? 1 : 0;
      if (petKind !== 'dog' && !noPet() && Math.hypot(pdx, pdy) < 24 && pdx * fdx + pdy * fdy > Math.hypot(pdx, pdy) * 0.5) return { label: ['Pet your companion', '摸摸它'], run: () => { petLook.happy = 1.8; petLook.wake = 0; pet.sit = Math.min(pet.sit, 1); cue('rest'); } };
      // someone a step away with nothing else at hand: no need to stand just so
      const by = folk?.near(rid, me.x, me.y, 34);
      if (by) return { label: talkLabel(by.id), run: () => { me.face = Math.abs(by.x - me.x) > Math.abs(by.y - me.y) ? 'side' : by.y < me.y ? 'up' : 'down'; if (me.face === 'side') me.dir = by.x < me.x ? -1 : 1; chat(by); } };
      return null;
    };
    const chat = (p: Folk, extra?: { label: [string, string]; run: () => void }[]) => { folk!.look(p, me); p.stay = 6; if (guideTalk(game, p.id) || storyTalk(game, p.id)) return; game.open({ k: 'talk', i: 0, talk: talkTo(game, p.id, extra ?? slotTalk(p.id, game)) }); };
    const slotAct = (s: Slot) => {
      if (s.kind === 'site') { SITES.find((q) => q.id === s.id)?.run({ g: game, night: (at) => game.on.night?.(at), travel: (x, y) => { game.open(null); go(() => { const q = nearWalk(x, y, 120); if (!q) return; me.x = q.x; me.y = q.y; me.level = q.level; me.face = 'down'; settle(); savePos(); S.bump(s9(), 'ferry'); game.touch(); }); } }); return; }
      if (s.id === 'M01' && !keeperKnown(s9())) { game.say(['A lamp burns inside, but nobody answers', '里面亮着灯，却没有人应门'], { icon: 'moon' }); return; }
      if (s.kind === 'door') { if (s.id.startsWith('mine')) mineDoor(game, enter); else enter(s.id); return; }
      if (s.kind === 'study') { game.open({ k: 'quiz', ask: { where: ['Study courtyard', '学习庭院'], count: 3 } }); return; }
      if (s.id === 'bin') { game.open({ k: 'bin' }); return; }
      if (s.id === 'compost') { compost(); return; }
      if (s.id === 'bowls') { errand = { x: s.x, y: s.y - 6, t: 0 }; cue('water'); burst(s.x + 8, s.y - 12, 6, ['#8ad0f0', '#e4f6ff'], 0.6); game.say(['Dinner is served', '开饭啦'], { icon: 'heart' }); return; }
      if (s.id === 'woof') { woof(); return; }
      if (s.id === 'icebooth') { icebooth(game); return; }
      if (s.id === 'mailbox') { game.open({ k: 'book', tab: 'quests' }); return; }
      if (s.id.startsWith('post_')) { coach(s.id); return; }
      if (s.kind === 'ferry') ticket(s);
    };
    let pats = 0;
    /** Officer Woof, on Coconut Isle: he stands still for it, and says his piece. */
    const woof = () => {
      const b = herd.find((q) => q.tag); if (!b) return;
      b.act = 'idle'; b.t = 4; b.dir = Math.abs(me.x - b.x) > Math.abs(me.y - b.y) ? (me.x > b.x ? 'right' : 'left') : me.y > b.y ? 'down' : 'up'; cue('rest');
      game.say(([['Officer Woof sniffs your shoelaces. You may pass.', '汪警卫闻了闻你的鞋带，准许通行。'], ['Officer Woof accepts the pat. He’s still on duty.', '汪警卫让你摸了一下，不过他还在执勤。'], ['Officer Woof has counted the coconuts. All present.', '汪警卫清点完椰子，一个不少。'], ['Woof.', '汪。']] as [string, string][])[pats++ % 4], { icon: 'heart' });
    };
    const toPost = (id: string) => {
      const p = POSTS.find((q) => q.id === id)!; game.open(null);
      const q = nearWalk(p.x, p.y + 16, 60);
      if (!q || !s9().been['post_' + p.id]) { game.say(['Walk there once to unlock it', '先走去那里一次吧']); return; }
      cue('bell'); go(() => { me.x = q.x; me.y = q.y; me.level = q.level; me.face = 'down'; settle(); savePos(); game.touch(); });
    };
    /** A coach post: free, no waiting; only places already reached on foot. */
    const coach = (at: string) => {
      const s = s9(), dark = POSTS.find((p) => 'post_' + p.id === at && p.need && !s.tale[p.need]); if (dark) { game.say(['A note on the post: “No coach to the cape while there’s no light.”', '牌子上贴着字条：「海岬没有灯，马车暂不通行。」'], { icon: 'scroll' }); return; }
      const to = POSTS.filter((p) => 'post_' + p.id !== at && (!p.need || s.tale[p.need]));
      game.open({ k: 'choice', title: ['Coach stop', '驿站'], body: to.some((p) => s.been['post_' + p.id]) ? ['Free rides to any stop you’ve already visited.', '去过的驿站都能免费往返，不花金币，也不用等。'] : ['Walk to another stop once, and the coach will take you there any time.', '先走到别的驿站一次，以后就能免费往返。'],
        options: to.map((p) => ({ label: s.been['post_' + p.id] ? p.name : [p.name[0] + ' (not reached yet)', p.name[1] + '（还没去过）'] as [string, string], run: () => toPost(p.id) })) });
    };
    const compost = () => {
      const s = s9(), c = s.compost, h = S.held(s);
      if (c.ready) { const left = S.give(s.bag, 'fert', c.ready), n = c.ready - left; c.ready = left; if (n) { game.got([{ id: 'fert', n }]); cue('loot'); } else game.say(['The bag is full', '背包满了'], { warn: true }); game.touch(); return; }
      const id = h && ['fiber', 'crop', 'fruit'].includes(h.id === 'fiber' ? 'fiber' : '') ? h.id : 'fiber', n = Math.min(10, S.count(s, id));
      if (!n) { game.say([`Add fiber from cut weeds (${c.fiber}/5)`, `放点割下来的草纤维（里面有 ${c.fiber}/5）`]); return; }
      S.take(s.bag, id, n); c.fiber += n; game.say([`Compost: ${c.fiber} fiber inside. Every 5 become 2 compost overnight`, `堆肥箱里有 ${c.fiber} 份草，5 份一夜变 2 份堆肥`], { icon: 'fert' }); toolSound('dig'); game.touch();
    };
    /** The boats lie where the player is: one that is wanted on this side has come over by the time anybody can see its berth. */
    const boatAt = (i: number) => { const v = ride?.line === i ? ride : null, [x, y, h] = v ? [v.x, v.y, v.h] as const : wayOf(i, lies[i]).pose; return { x, y, h }; };
    const settleBoats = (now = false) => { for (let i = 0; i < BERTHS.length; i++) { const L = lies[i], P = BERTHS[i], da = Math.hypot(P.a.step[0] - me.x, P.a.step[1] - me.y), db = Math.hypot(P.b.step[0] - me.x, P.b.step[1] - me.y), side: Side = da < db ? 'a' : 'b'; if (L.side !== side && (now || Math.min(da, db) > 620 && Math.max(da, db) > 620)) lies[i] = { side, bow: P[side].ways[0].bow }; } };
    const board = (s: Slot) => {
      const line = s.ferry!, side: Side = s.id.endsWith('b') ? 'b' : 'a';
      if (lies[line].side !== side) lies[line] = { side, bow: BERTHS[line][side].ways[0].bow };
      ride = new Voyage(line, lies[line], cue); sea.start(ride); me.moving = false; S.bump(s9(), 'ferry'); game.touch(); savePos();
    };
    /** the ticket is shown first: where it goes, how long, and what else sails from here */
    const ticket = (s: Slot) => { const side: Side = s.id.endsWith('b') ? 'b' : 'a'; game.open({ k: 'ticket', line: s.ferry!, side, go: () => { game.open(null); board(s); } }); };
    /** under way on an ordinary crossing: it may be cut short */
    const ashore = () => !!ride && !fade && !paused() && !stage.on && ride.sailing;
    const act = () => {
      if (ashore()) { go(() => { ride?.skip(); }); return; }
      if (fade || ride || paused() || field?.swing) return;
      const o = offer();
      if (o) o.run(); else if (!stage.on) swing();
    };
    game.on.night = (at) => {
      if (fade) return;
      game.panel = null; game.touch();
      go(() => {
        const report = S.sleep(s9(), { grow: () => field!.litter(4 + Math.floor(Math.random() * 6), s9().day * 97) });
        field!.sync();
        if (season !== S.seasonOf(s9().day)) turnSeason(); else snowSoon();
        if (at) { const q = nearWalk(at.x, at.y, 60) ?? me; room = null; me.x = q.x; me.y = q.y; me.level = q.level; me.face = 'down'; settle(); game.panel = { k: 'night', report }; game.save(); game.touch(); return; }
        const home = homeRoom(s9());
        if (!room || room.id !== 'F01') { const d = doors.get('F01')!; outDoor = { x: d.x, y: d.y }; }
        room = home; const bed = home.spots.find((q) => q.id === 'bed')!; me.x = bed.x; me.y = bed.y; me.level = 0; me.face = 'down';
        settle();
        game.panel = { k: 'night', report }; game.save(); game.touch();
      });
    };
    const turnSeason = () => { season = S.seasonOf(s9().day); snowSoon(); stale = new Set(chunks.keys()); soilTint = null; };
    game.on.field = () => { if (!field) return; field.start(); field.sync(); turnSeason(); setPet(s9().pet); if (room) { room = null; const p = nearWalk(data.start[0], data.start[1], 200)!; me.x = p.x; me.y = p.y; me.level = p.level; } settle(); };
    game.on.field2 = () => { if (bench) field!.sync(bench); };
    game.on.pet = (k) => { setPet(k); burst(pet.x, pet.y - 6, 14, ['#fff2a4', '#ffffff', '#ffd0dc'], 1.2); };
    const setPet = (k: string) => { petKind = (PETS as string[]).includes(k) ? (k as PetKind) : 'golden'; petLook.act = 'idle'; petLook.t = 0; };
    game.on.layout = (id) => { layField(s9(), id); field!.sync(); game.save(); game.touch(); };
    let mapPic: HTMLCanvasElement | null = null;
    game.on.map = () => { const p = room ? outDoor : me; return { dir: me.face === 'up' ? 0 : me.face === 'down' ? 180 : me.dir > 0 ? 90 : 270, path: room ? null : way.path, x: p.x, y: p.y, place: placeName(), canvas: (mapPic ??= paintMap(grid)), posts: POSTS.filter((q) => !q.need || s9().tale[q.need]).map((q) => ({ ...q, been: !!s9().been['post_' + q.id] })), ride: room || ride || fade ? null : toPost }; };
    game.on.where = () => placeName();
    // the house as it was just arranged: step into it, off anything set down on the player
    game.on.home = () => { if (room?.id !== 'F01') return; const r = homeRoom(s9()); if (r === room) return; room = r; if (!r.feet(me.x, me.y)) { me.x = r.spawn.x; me.y = r.spawn.y; } settle(); };
    game.on.find = (id) => {
      const p = folk?.all.find((q) => q.id === id); if (!p) return null;
      const b = p.room ? data.buildings.find((q) => q.id === p.room) : null;
      return b ? { x: b.x, y: b.y, place: roomOf(b.id)?.name ?? null } : { x: p.x, y: p.y, place: null };
    };
    const placeName = () => {
      if (room) return t(room.name[0], room.name[1]);
      if (ride) return t('At sea', '渡船上') ;
      let place = '', pd2 = 1e9;
      for (const p of data.places) { const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < pd2 && d < 260 && !UNNAMED.test(p.name)) { pd2 = d; place = p.name; } }
      if (me.x > FARM_AREA.x0 && me.x < FARM_AREA.x1 && me.y > FARM_AREA.y0 && me.y < FARM_AREA.y1) place = '玩家农场';
      return t(PLACE_EN[place] ?? place, place === '玩家农场' ? '你的农场' : place.replace(/（.*）/, ''));
    };
    /** The tool in motion: drawn at the hand, in step with the body's lean. */
    const drawTool = (g: CanvasRenderingContext2D, behind: boolean) => {
      const w = field?.swing, idle = fish;
      if (!w && !idle) return;
      const kind = w ? w.kind : 'rod', k = w ? Math.min(0.999, w.t / w.dur) : 0.7;
      if ((me.face === 'up') !== behind) return;
      const im = toolFrame(kind, me.face, k, w?.id ?? 'rod');
      g.save(); g.translate(Math.round(me.x), Math.round(me.y));
      if (me.face === 'side' && me.dir < 0) g.scale(-1, 1);
      g.drawImage(im, -TOOL_ORIGIN[0], -TOOL_ORIGIN[1]); g.restore();
    };
    const drawPop = () => {
      if (bagPop <= 0) return;
      const k = Math.sin((bagPop / 0.35) * Math.PI), bx = Math.round(me.x - (me.face === 'side' ? me.dir * 7 : 0) - 3), by = Math.round(me.y - 17 - k * 2);
      ctx.fillStyle = '#6a4424'; ctx.fillRect(bx, by, 6 + Math.round(k), 6); ctx.fillStyle = '#946634'; ctx.fillRect(bx, by, 6 + Math.round(k), 2); ctx.fillStyle = '#f4e0a0'; ctx.fillRect(bx + 2, by + 3, 2, 1);
    };
    const drawFish = (g: CanvasRenderingContext2D) => {
      if (!fish) return;
      const f = fish, hx = me.x + (me.face === 'side' ? me.dir * 26 : me.face === 'up' ? 6 : 8), hy = me.y - (me.face === 'side' ? 32 : me.face === 'up' ? 40 : 18), dip = f.state === 'bite' ? 2 + Math.round(Math.sin(clock * 30)) : Math.round(Math.sin(clock * 2.4)), k = f.state === 'fly' ? 1 - f.t / 0.35 : 1, fx = hx + (f.x - hx) * k, fy = hy + (f.y - hy) * k - Math.sin(k * 3.14) * 18 + (k === 1 ? dip : 0);
      g.fillStyle = 'rgba(244,244,236,.8)';
      for (let i = 0; i <= 24; i++) { const u = i / 24; g.fillRect(Math.round(hx + (fx - hx) * u), Math.round(hy + (fy - 4 - hy) * u + Math.sin(u * 3.14) * 6), 1, 1); }
      g.fillStyle = '#c8322c'; g.fillRect(Math.round(fx) - 1, Math.round(fy) - 4, 3, 2); g.fillStyle = '#fff4e0'; g.fillRect(Math.round(fx) - 1, Math.round(fy) - 2, 3, 2);
      if (k === 1) { g.fillStyle = 'rgba(224,242,250,.7)'; const r = 3 + Math.floor((clock * 3) % 3); g.fillRect(Math.round(fx) - r, Math.round(fy), 2, 1); g.fillRect(Math.round(fx) + r - 1, Math.round(fy), 2, 1); }
      if (f.state === 'bite') { g.fillStyle = '#5a2410'; g.fillRect(Math.round(me.x) - 2, Math.round(me.y) - 46, 5, 12); g.fillStyle = '#ffd860'; g.fillRect(Math.round(me.x) - 1, Math.round(me.y) - 45, 3, 6); g.fillRect(Math.round(me.x) - 1, Math.round(me.y) - 37, 3, 2); }
    };

    // ---------- input
    const kd = (e: KeyboardEvent) => {
      if (paused() || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = canon(e.key, game.cfg.keys);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      keys.add(k);
      if (e.repeat) return;
      if (k === 'r' && game.s.tale.new17 && !game.s.tale.first17) game.say(['After your first harvest, tools can cover 3×3 tiles', '收过第一茬庄稼，工具就能一次管九格'], { icon: 'hoe' });
      else if (k === 'r') { game.setCfg({ wide: !game.cfg.wide }); game.say(game.cfg.wide ? ['Tools now cover 3×3 tiles', '工具一次管九格'] : ['Tools now cover one tile', '工具一次管一格']); cue('tick'); }
      else if (k === 'e' || k === 'enter') act();
      else if (k === ' ') { holding = true; swing(); }
      else if (k >= '1' && k <= '9') pick(+k - 1);
      else if (k === 'h') { if (room?.id === 'F01') { cue('page'); game.open({ k: 'decor' }); } }
      else if (k === 'f3' || k === '`') setDebug((v) => !v);
    };
    const pick = (i: number) => { if (field?.swing || fish) return; s9().sel = ((i % S.BAR) + S.BAR) % S.BAR; cue('tick'); game.touch(); };
    const wheel = (e: WheelEvent) => { if (!paused() && Math.abs(e.deltaY) > 4) pick(s9().sel + (e.deltaY > 0 ? 1 : -1)); };
    let holding = false, later: { x: number; y: number } | null = null;
    const ku = (e: KeyboardEvent) => { const k = canon(e.key, game.cfg.keys); keys.delete(k); if (k === ' ') holding = false; };
    const blur = () => { keys.clear(); holding = false; pointer = null; };
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    addEventListener('blur', blur);
    cv.addEventListener('wheel', wheel, { passive: true });
    const touch = (x: number, y: number, on: boolean) => {
      pointer = on ? { x, y } : null;
    };
    let drag: { x: number; y: number } | null = null;
    const pd = (e: PointerEvent) => {
      if (paused()) return;
      const r = cv.getBoundingClientRect(), vx = ((e.clientX - r.left) / r.width) * VW, vy = ((e.clientY - r.top) / r.height) * VH;
      // near the player: use the thing in hand on that very tile (or do
      // what E would do there); farther off: walk
      const wx = cam.x + vx, wy = cam.y + vy, dx = wx - me.x, dy = wy - (me.y - 4);
      if (stage.on) { const o = e.type === 'pointerdown' ? offer() : null, q = o && stage.roam?.spots.find((p) => Math.hypot(p.x - wx, p.y - wy) < p.r + 8 && Math.hypot(p.x - me.x, p.y - me.y) < p.r); if (o && q) o.run(); else touch(vx, vy, true); return; }
      if (e.type === 'pointerdown' && Math.hypot(dx, dy) < 30 && !ride && !fade) {
        // a click during a swing is kept and done straight after it
        if (field?.swing) { later = { x: e.clientX, y: e.clientY }; return; }
        if (Math.hypot(dx, dy) > 6) { me.face = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : 'side'; if (Math.abs(dx) > 3) me.dir = dx > 0 ? 1 : -1; }
        const b = room && !(room instanceof MineLevel) && room.def.beds ? bedAt(room.def.beds) : [0, 0];
        aim.t = 0.5; aim.tx = Math.floor((wx - b[0]) / TILE); aim.ty = Math.floor((wy - b[1]) / TILE);
        const q = planNow();
        if (q?.p.ok || fish) { holding = true; swing(); } else if (offer()) act(); else if (e.pointerType !== 'mouse') drag = { x: e.clientX, y: e.clientY }; else act();
        return;
      }
      if (!fish) touch(vx, vy, true);
    };
    const pm = (e: PointerEvent) => {
      // a finger put down beside the player and then drawn away means: walk
      if (drag) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { drag = null; pd(e); } return; }
      if (pointer) { pd(e); return; }
      if (e.pointerType !== 'mouse' || room || ride || stage.on || paused() || e.target !== cv) { hover = null; return; }
      const r = cv.getBoundingClientRect(); hover = houseAt(cam.x + ((e.clientX - r.left) / r.width) * VW, cam.y + ((e.clientY - r.top) / r.height) * VH);
    };
    // a short tap on a house, from farther off than an arm's length, tells what it is for
    let tapped: { x: number; y: number; t: number; wx: number; wy: number } | null = null;
    const pu = (e?: Event) => {
      touch(0, 0, false); holding = false; drag = null;
      const p = e as PointerEvent | undefined, q = tapped; tapped = null;
      if (!q || !p || p.clientX === undefined || room || ride || stage.on || paused() || performance.now() - q.t > 280 || Math.hypot(p.clientX - q.x, p.clientY - q.y) > 9 || Math.hypot(q.wx - me.x, q.wy - me.y) < 34) return;
      const id = houseAt(q.wx, q.wy); if (id) { game.card = game.card === id && !peek ? null : id; peek = null; cue('page'); game.touch(); } else if (game.card) { game.card = null; game.touch(); }
    };
    const pt = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); tapped = { x: e.clientX, y: e.clientY, t: performance.now(), wx: cam.x + ((e.clientX - r.left) / r.width) * VW, wy: cam.y + ((e.clientY - r.top) / r.height) * VH }; };
    cv.addEventListener('pointerdown', pt);
    cv.addEventListener('pointerdown', pd);
    addEventListener('pointermove', pm);
    addEventListener('pointerup', pu);
    api.current = { act, use: (on) => { holding = on; if (on) swing(); } };

    // ---------- drawing helpers
    const pix = document.createElement('canvas');
    pix.width = 160; pix.height = 128;
    const pc = pix.getContext('2d')!;
    const paint: Paint = (x, y, w, h, n) => {
      pc.fillStyle = pal[n];
      pc.fillRect(x + 64, y + 92, w, h);
    };
    let clock = 0;
    let hung: Hung[] = [];
    /** The names over the houses: the nearest few, a little way off the door. */
    const boardEls: HTMLElement[] = [];
    const drawBoards = () => {
      // resting the mouse on a house a moment opens its card; it goes away with the mouse
      if (hover !== (rest?.id ?? null)) { rest = hover ? { id: hover, t: performance.now() } : null; if (peek && peek === game.card) { game.card = null; game.touch(); } peek = null; }
      else if (rest && !peek && !game.card && game.cfg.names !== 'off' && !me.moving && performance.now() - rest.t > 800) { peek = game.card = rest.id; game.touch(); }
      const box2 = boards.current; if (!box2) return; const how = game.cfg.names ?? 'auto', k = cv.clientWidth / VW, list: { q: Hung; o: number; near: boolean }[] = [];
      if (!room && !ride && !fade && !stage.on && !paused()) {
        const aim = aimNow(game)?.aim, target = aim && /^[bi]:/.test(aim) ? aim.split(':')[1] : null;
        for (const q of hung) {
          const x = q.dx - cam.x, y = q.dy - cam.y; if (x < -10 || y < 40 || x > VW + 10 || y > VH + 40) continue;
          const d = Math.hypot(q.dx - me.x, (q.dy - me.y) * 1.2), near = atDoor === q.p.id, hot = q.p.id === hover || q.p.id === game.card, far = how === 'always' ? 1e9 : how === 'near' ? 74 : 150;
          if (how === 'off' ? hot || near : hot || d < far || (how !== 'near' && q.p.id === target)) list.push({ q, o: d, near });
        }
        list.sort((a, b) => a.o - b.o); if (how !== 'always') list.length = Math.min(list.length, 4);
      }
      const laid: number[][] = [];
      for (let i = 0; i < Math.max(list.length, boardEls.length); i++) {
        let el = boardEls[i]; if (!el) { el = document.createElement('div'); el.className = 'ii ii-plate ii-board2'; box2.appendChild(el); boardEls.push(el); }
        const e = list[i]; if (!e) { el.style.opacity = '0'; continue; }
        const key = keyName(keyOf('act', game.cfg.keys), t), nm = t(...fill(e.q.p.name)), html = nm + (e.near && !coarse2 ? '|' + key : e.near ? '|' : '');
        if (el.dataset.k !== html) { el.dataset.k = html; el.textContent = nm; if (e.near) { const u = document.createElement('span'), b = document.createElement('b'); u.className = 'ii-go'; if (!coarse2) { b.textContent = key; u.appendChild(b); } u.appendChild(document.createTextNode(t('Enter', '进入'))); el.appendChild(u); } }
        const X = Math.round((e.q.dx - Math.round(cam.x)) * k), Y = Math.round((e.q.dy - Math.round(cam.y) - (e.near ? 44 : 52)) * k), w = nm.length * (/[\u2e80-\uffff]/.test(nm) ? 16 : 9) + 18, r2 = [X - w / 2, Y - 24, X + w / 2, Y + 2];
        if (laid.some((z) => r2[0] < z[2] && r2[2] > z[0] && r2[1] < z[3] && r2[3] > z[1])) { el.style.opacity = '0'; continue; } laid.push(r2);
        el.style.transform = `translate(${X}px, ${Y}px) translate(-50%, -100%)`; el.style.opacity = '1';
      }
    };
    let hover: string | null = null, rest: { id: string; t: number } | null = null, peek: string | null = null; const coarse2 = matchMedia('(pointer: coarse)').matches;
    /** The house whose picture lies under a point of the world. */
    const houseAt = (x: number, y: number) => bulk.filter((q) => x > q.x0 + 4 && x < q.x1 - 4 && y > q.y0 && y < q.y1 && placeOf(q.id)).sort((a, b) => b.y1 - a.y1)[0]?.id ?? hung.find((q) => q.art && Math.abs(q.x + (q.post ? 0 : q.art.ox ? -12 : 12) - x) < 13 && y < q.y + 4 && y > q.y - 40)?.p.id ?? null;
    const pondWater = (x: number, y: number) => {
        if (x>=2719 && x<2745 && y>=2745 && y<2760) return false;
        return shoreAt(x, y) > 2;
    };
    let herd: Beast[] = [];
    let pondPlants: ReturnType<typeof waterPlants> = [];
    /** On a bridge one stands as high as its deck. */
    const lifted = (g: CanvasRenderingContext2D, w: { x: number; y: number }, f: () => void) => { const u = ride ? 0 : liftAt(w.x, w.y); if (!u) return f(); g.save(); g.translate(0, -u); f(); g.restore(); };
    const drawPlayer = (w: Walker, g: CanvasRenderingContext2D = ctx) => {
      pc.clearRect(0, 0, 160, 128);
      const step = w.moving ? Math.floor((w.dist / 9) * 4) % 8 : -1;
      const sw = field?.swing, pose: Pose = { ...still, face: w.face, step, seconds: clock, idle: sw ? 0 : Math.min(w.idle, 4), speed: keys.has('shift') ? 2 : 1 };
      if (sw || fish) explorer(paint, pose, {}, false, false, sw ? bodyPose(sw.kind, sw.t / sw.dur) : { lean: 0, drop: 0 });
      else actor(paint, undefined, 0, w.moving ? Math.round(Math.sin((step * Math.PI) / 4) * 2) : 0, false, false, {}, pose);
      g.save();
      const up = stage.on && w === me ? stage.meUp + (stage.meAct === 'write' && clock * 3 % 1 < 0.4 ? -1 : 0) : 0;
      g.translate(Math.round(w.x), Math.round(w.y - up));
      if (w.face === 'side' && w.dir < 0) g.scale(-1, 1);
      g.drawImage(pix, -64, -92);
      g.restore();
    };
    // the follower's breed (round G pets; 'dog' is the old dog, kept as the
    // fallback) and its pose, worked out each frame from how it moves
    let petKind: PetKind | 'dog' = (PETS as string[]).includes(s9().pet) ? (s9().pet as PetKind) : 'golden';
    // sprites staged by the dev hook for review shots; always null in the game
    let devLook: [number, number] | null = null; // photographs of the whole map: the camera held still, nobody in it
    let devStage: { hidePet?: boolean; cast: (t: number) => { img: CanvasImageSource; sx: number; sy: number; w: number; h: number; ox: number; oy: number; x: number; y: number }[] } | null = null;
    const petLook = { face: 'down' as PetDir, act: 'idle' as PetPose, t: 0, happy: 0, px: 0, py: 0, speed: 0, force: null as PetPose | null, turn: newTurn(), v: 0, wake: 0, phase: 0 };
    // the hour colours the world (play/sky.ts); lamps and windows glow as it darkens
    let lamps: Lamp[] | null = null, litFor = -1; // made again when a work changes what is lit
    const panes: Pane[] = [];
    const grade = (ox: number, oy: number) => {
      const L = lightAt(s9().min, s9().weather, season);
      const lit = +!!s9().works.lamps * 2 + +!!s9().works.camp + +strung(s9()) * 4 + +(!!s9().tale.c3light || stage.lit) * 8;
      if (!lamps || lit !== litFor) {
        litFor = lit; panes.length = 0;
        // lamps light the ground below them; a door's lantern its step
        lamps = [[2936, 2548, 30, 'lamp'], [2972, 2548, 30, 'lamp']];
        const post = (x: number, y: number) => lamps!.push([x, y - 2, 46, 'lamp']);
        const unlit = new Set(s9().works.lamps ? [] : TRAIL_LAMPS.map((q) => q.join()));
        for (const p of data.props) if ((p.k === 'lamp' || p.k === '+lamppost' || p.k === 'lamppost') && !unlit.has(p.x + ',' + p.y)) post(p.x, p.y);
        if (s9().works.camp) lamps.push([822, 2892, 74, 'lamp']);
        if (strung(s9())) lamps.push(...FAIR_POOLS);
        if (s9().tale.c3light || stage.lit) lamps.push([212, 3600, 74, 'lamp'], [212, 3510, 40, 'lamp']);
        for (const [k, x, y] of FARM_PROPS) if (k === 'lamppost') post(x, y);
        for (const q of bridgeLamps()) lamps.push([q.x, q.y - 4, 52, 'lamp']);
        for (const b of data.buildings) {
          if (b.graybox) continue;
          for (const [gx, gy, q] of markArt(b.id)?.glow ?? []) lamps.push([b.x + gx, b.y + gy + 18, q, 'lamp']);
          if (markArt(b.id)) continue;
          const kit = kits.get(b.id);
          const d = doors.get(b.id) ?? { x: b.x, y: b.y + 6 };
          lamps.push([d.x, d.y + 2, b.id === 'F01' ? 44 : 32, 'door']);
          if (!kit) continue;
          for (const w of [kit.anchors.window, ...kit.anchors.extra]) if (w.w > 2 && w.h > 2) {
            panes.push({ x: b.x + w.x, y: b.y + w.y, w: w.w, h: w.h, id: b.id });
          }
        }
      }
      const boat: Lamp[] = room ? [] : data.ferries.flatMap((_, i): Lamp[] => { const b = boatAt(i); if (Math.abs(b.x - ox - VW / 2) > VW || CRAFT[i] === 'rowboat') return []; const small = CRAFT[i] === 'launch', [x, y] = onDeck(CRAFT[i], b.x, b.y, b.h, [small ? 27 : 56, 0]); return [[x, y - (small ? 17 : 25), small ? 40 : 58, 'boat']]; });
      const shine = panes.filter((p) => p.x > ox - 60 && p.x < ox + VW + 60 && p.y > oy - 60 && p.y < oy + VH + 60 && atHome(p.id!));
      shadeAt(ctx, L.c, L.up, ox, oy, VW, VH, [...lamps, ...boat, ...shine.map((p): Lamp => [p.x + p.w / 2, p.y + p.h + 12, 20, 'window']), [me.x, me.y - 8, 44, 'me']], shine, game.cfg.calm ? 0.5 : hash(Math.floor(clock * 8), 3), L.gold);
      glints(ctx, L.up, game.cfg.calm ? 0 : clock, wetRows, underBoat, [...lamps, ...boat], ox, oy, VW, VH);
      const lh = data.buildings.find((b) => b.id === 'F09');
      if (lh && Math.abs(lh.x - ox - VW / 2) < 760 && Math.abs(lh.y - oy - VH / 2) < 560) drawBeam(ctx, lh.x, lh.y - 128, clock, L.up);
      drawCape(L.up);
    };
    /** Is there a light in this house's windows? Someone in and awake; the inn all evening; your own lamp till midnight. */
    const homes = new Set(Object.values(LIFE).map((q) => q.home?.slice(1)));
    const atHome = (id: string) => {
      const h = s9().min / 60, late = 21.6 + hash(id.charCodeAt(1) * 7 + id.charCodeAt(2), id.charCodeAt(0)) * 2; if (h < 6 || h > 25) return false;
      if (id === 'F01' || id === 'B01') return h < 24.5; if (h > late) return false;
      if (folk?.all.some((p) => p.room === id || (p.room === 'home' && p.at === '~' + id))) return true;
      return !homes.has(id) && /^[HNVI]/.test(id); // a neighbour the story does not follow
    };
    /** The rows of water a lamp can shine on: from its foot down, over the quay's wall. */
    const wetRow = new WeakMap<object, number[]>();
    const wetRows = (l: Lamp) => { let r = wetRow.get(l); if (!r) { r = []; if (l[3] === 'boat') { for (let q = 0; q < 34; q++) r.push(Math.round(l[1]) + (l[2] > 50 ? 40 : 30) + q); return r; } for (let y = Math.round(l[1]) + 2; y < l[1] + 84 && r.length < 52; y++) { const m = walk.material(l[0], y); if ((m <= M.reef || m === M.river || m === M.lake) && !(grid.flag[(y >> 2) * grid.W + (Math.round(l[0]) >> 2)] & 16)) r.push(y); else if (r.length) break; } wetRow.set(l, r); } return r; };
    const pooled = new WeakMap<Tile, Pool[]>();
    const underBoat = (x: number, y: number) => moored.some((b) => Math.abs(b.x - x) < 46 && y > b.y - 34 && y < b.y + 8) || data.ferries.some((_, i) => { const b = boatAt(i), B = BOAT[CRAFT[i]], c = Math.abs(Math.cos(b.h)), q = Math.abs(Math.sin(b.h)); return Math.abs(b.x - x) < B.L * c + B.D * q + 3 && y > b.y - B.L * q - B.D * c - 34 && y < b.y + B.L * q + B.D * c * 0.6 + B.H; });
    const darks = new Map<HTMLCanvasElement, HTMLCanvasElement>(); let darkIn = false; // on snow a shadow is blue
    /** A sprite's outline in the shadow's colour. */
    const dark = (img: HTMLCanvasElement) => {
      if (darkIn !== (season === 3)) { darks.clear(); darkIn = season === 3; }
      let c = darks.get(img);
      if (!c) { c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d')!; g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = darkIn ? '#2c4a78' : '#0d2a1c'; g.fillRect(0, 0, c.width, c.height); darks.set(img, c); }
      return c;
    };
    let errand: null | { x: number; y: number; t: number; at?: number; way?: [number, number][] } = null, shortT = 0;
    const drawPet = (w: Walker & { sit: number }, ctx2: CanvasRenderingContext2D = ctx) => {
      if (petKind !== 'dog') {
        const acts = petActs(petKind);
        const act = petLook.act === 'drink' ? 'eat' : petLook.act, a = act in acts ? act : 'idle';
        const n = acts[a], go2 = a === 'walk' || a === 'run';
        // paws step with the ground covered (petLook.phase), poses with time
        const f = a === 'walk' || a === 'run' ? Math.floor(petLook.phase * n) % n : poseFrame(petLook.act, petLook.t, n);
        const hop = petKind === 'rabbit' && go2 ? hopShift(petLook.phase) * cycleAt('rabbit', a as 'walk', petLook.speed) : 0, hv = petLook.turn, hl = Math.hypot(hv.hx, hv.hy) || 1;
        drawPetSheet(ctx2, petKind, a, petLook.face, f, Math.round(w.x + (hop * hv.hx) / hl), Math.round(w.y + (hop * hv.hy) / hl) + 2);
        return;
      }
      pc.clearRect(0, 0, 160, 128);
      const bob = w.moving ? Math.round(Math.abs(Math.sin(w.dist / 5)) * -1) : 0;
      scenery(paint, () => false, 'dog', 0, bob + (w.sit > 0.5 ? 1 : 0), clock, true);
      ctx2.save();
      ctx2.translate(Math.round(w.x), Math.round(w.y));
      if (w.dir > 0) ctx2.scale(-1, 1);
      ctx2.drawImage(pix, -64, -92);
      ctx2.restore();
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
    /** One sun for houses and trees: long soft shadows early and late, short
     * ones at noon, faint under cloud. The light stays on the left. */
    const shadeOfHouse = new Map<string, number>(); let shadeTurn = 0, frameNo = 0;
    const sunAt = (min: number, weather: string) => { const h = min / 60, up = Math.max(0, Math.sin(((h - 5) / 15.5) * Math.PI)), day = h > 5.4 && h < 19.6; return { x: Math.round((day ? 1.02 - up * 0.56 + (h > 16.5 ? Math.min(0.3, (h - 16.5) * 0.14) : 0) : 0.5) * 50) / 50, y: 0.42 - up * 0.08, a: (weather === 'rain' ? 0.13 : weather === 'cloud' ? 0.17 : day ? 0.16 + up * 0.16 : 0.13) }; };
    const shadowLayer = document.createElement('canvas'), sh = shadowLayer.getContext('2d')!;
    const ghost = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = 48; c.height = 56; return c; });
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
      const T = clock; let cell = -1, swash = 0;
      const FOAM = 0xf0f6f2e8 >>> 0, FOAM2 = 0xc0f0e8d8 >>> 0, SWELL = 0x50e8d8a0 >>> 0, GLINT = 0xa0f0f0e0 >>> 0;
      for (let ly = part < 0 ? 0 : part; ly < h; ly += part < 0 ? 1 : 2) {
        const y = y0 + ly;
        if (part >= 0) px.fill(0, ly * w, ly * w + w);
        if (y < 0 || y >= WH) continue;
        for (let lx = 0; lx < w; lx++) {
          const x = x0 + lx;
          if (x < 0 || x >= WW) continue;
          // on dry land, under planks and far out nothing moves: on to the next cell
          const e = (y >> 2) * GW + (x >> 2), m = mat[e];
          if ((m > M.reef && m !== M.river && m !== M.lake) || grid.flag[e] & 16 || (m <= M.reef && val[e] > 84 && (y >> 2) > 0 && (y >> 2) < grid.H - 1 && val[e - 1] > 84 && val[e + 1] > 84 && val[e - GW] > 84 && val[e + GW] > 84 && val[e - GW - 1] > 84 && val[e - GW + 1] > 84 && val[e + GW - 1] > 84 && val[e + GW + 1] > 84)) { lx += 3 - (x & 3); continue; }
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
            if (pk !== cell) { cell = pk; swash = 0.9 + 1.1 * (0.5 + 0.5 * Math.sin(T * 1.15 + ph)); }
            // swash: the foam edge runs up the shore and back
            const s = swash;
            if (d < s && d > s - 0.55) { px[ly * w + lx] = (hash(x, y >> 1) < 0.85 ? FOAM : FOAM2); continue; }
            if (d < s - 0.55 && d > 0.15 && hash(x >> 1, y >> 1) < 0.18 * (1 - d / s)) { px[ly * w + lx] = FOAM2; continue; }
            // swells rolling in to the shore
            const sw = (T * 0.13 + d / 8 + ph * 0.08) % 1;
            if (d > 2.4 && sw < 0.045 && Math.sin(x * 0.09 + y * 0.03 + ph) > -0.2) px[ly * w + lx] = SWELL;
          } else if (m === M.river) {
            if (hash(x >> 1, Math.floor((y - T * 24) / 5)) < 0.022 && shoreAt(x, y) > 4 && shoreAt(x, y - 5) > 1) px[ly * w + lx] = GLINT;
          } else if (m === M.lake) {
            if ((y & 1) === 0 && hash(Math.floor((x + T * 4) / 6), y >> 1) < 0.014 && shoreAt(x, y) > 5) px[ly * w + lx] = GLINT;
          }
        }
      }
      wv.putImageData(img, 0, 0);
      waveAt = { x: x0, y: y0, t: part === 0 ? waveAt.t : T };
    };

    // waterfalls (play/wild.ts): each stands across its river, between rock
    // shoulders; where the river comes down cliffs, one in every cliff
    const river = (x: number, y: number) => { const m = walk.material(x, y); return m === M.river || m === M.lake; };
    const findFalls = () => data.falls.flatMap((f, i) => {
      const mid = (y: number): [number, number] | null => { for (let d = 0; d < 170; d += 2) for (const s of [-1, 1]) { const x = f.x + d * s; if (!river(x, y)) continue; let a = x, b = x; while (x - a < 60 && river(a - 2, y)) a -= 2; while (b - x < 60 && river(b + 2, y)) b += 2; return b - a > 6 && b - a < 70 ? [(a + b) / 2, b - a + 4] : null; } return null; };
      const got: { x: number; y: number; w: number; h: number }[] = [];
      let run = 0, last: [number, number] | null = null;
      for (let y = f.y - 130; y < f.y + 60; y += 2) { const m = mid(y), face = !!m && [-1, 1].some((s) => isFaceM(walk.material(m[0] + s * (m[1] / 2 + 10), y))); if (face) { run += 2; last = m; } else { if (run >= 14 && last) got.push({ x: last[0], y, w: last[1], h: run }); run = 0; } }
      if (!got.length) { const m = mid(f.y); if (m) got.push({ x: m[0], y: f.y + 8, w: m[1], h: 20 + Math.round(f.drop * 8) }); }
      return got.map((g, k) => ({ ...g, art: null as ReturnType<typeof cascade> | null, seed: i * 10 + k }));
    });
    let falls: ReturnType<typeof findFalls> = [];
    const drawFall = (f: (typeof falls)[number]) => {
      f.art ??= cascade(Math.round(f.w), f.h, f.seed);
      const a = f.art[Math.floor(clock * 14) % 12];
      ctx.drawImage(winterAt(f.x, f.y) ? inColour(a.img, 3) : seasonAt(f.x, f.y) ? turned(a.img, 'falls', seasonAt(f.x, f.y)) : a.img, Math.round(f.x) - a.ox, Math.round(f.y) - a.oy);
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(f.x + Math.sin(clock * 0.7 + i * 2) * f.w * 0.5 - 7), Math.round(f.y + 2 + Math.cos(clock * 0.5 + i) * 4), 14, 5);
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
    // the fog that never lifts from Mist Isle, until somebody answers its lamp (story, chapter 5): banks of
    // it lie out on the reefs, wisps over the land, and all of it drifts
    const bank = (n: number) => {
      const w = 150, h = 46, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, im = g.createImageData(w, h);
      const R = S.rng(n * 131 + 7), L = Array.from({ length: 6 }, () => [22 + R() * (w - 44), 18 + R() * (h - 30), 18 + R() * 26, 6 + R() * 8]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let v = 0; for (const [a, b, p, q] of L) v += Math.max(0, 1 - Math.hypot((x - a) / p, (y - b) / q)); v += (((x + y * 2) & 3) / 3 - 0.5) * 0.09;
        const a = v > 0.85 ? 150 : v > 0.5 ? 112 : v > 0.24 ? 72 : v > 0.08 ? 34 : 0, i = (y * w + x) * 4;
        im.data[i] = 226; im.data[i + 1] = 235; im.data[i + 2] = 242; im.data[i + 3] = a;
      }
      g.putImageData(im, 0, 0); return c;
    };
    let banks: HTMLCanvasElement[] | null = null;
    const ISLE = [330, 985];
    const drawIsleFog = (x0: number, y0: number, x1: number, y1: number) => {
      if (x0 > ISLE[0] + 480 || x1 < ISLE[0] - 480 || y0 > ISLE[1] + 440 || y1 < ISLE[1] - 440) return;
      banks ??= [0, 1, 2, 3].map(bank); const lifted = !!s9().tale.c5keeper;
      for (let i = 0; i < 40; i++) {
        const far = i % 5 !== 0, a = i * 2.399 + (far ? 0 : 1), r = far ? 190 + ((i * 53) % 190) : 30 + ((i * 37) % 110);
        const x = ISLE[0] + Math.cos(a) * r * 1.1 + Math.sin(clock * 0.06 + i) * 34, y = ISLE[1] + Math.sin(a) * r * 0.95 + Math.sin(clock * 0.045 + i * 2.1) * 9;
        if (x < x0 - 80 || x > x1 + 80 || y < y0 - 30 || y > y1 + 30 || (lifted && i % 4)) continue;
        ctx.globalAlpha = (far ? 0.8 : 0.42) * (lifted ? 0.45 : 1); ctx.drawImage(banks[i & 3], Math.round(x - 75), Math.round(y - 23));
      }
      ctx.globalAlpha = 1;
    };
    /** The fog that shuts the harbor in chapter 3, and thins once the little light burns. */
    let fogK = -1;
    const drawSeaFog = (x0: number, y0: number, x1: number, y1: number, dt: number) => {
      const want = foggy(s9()) && !stage.lit ? 1 : 0; fogK = fogK < 0 ? want : fogK + Math.max(-dt * 0.14, Math.min(dt * 0.5, want - fogK)); if (fogK < 0.02) return;
      const [a, b, c, d] = HARBOR; if (x1 < a - 90 || x0 > c + 90 || y1 < b - 40 || y0 > d + 40) return; banks ??= [0, 1, 2, 3].map(bank);
      for (let i = 0; i < 230; i++) {
        const x = a + ((((i * 0.618034) % 1) * (c - a) + (game.cfg.calm ? 0 : clock * (3 + (i % 5) * 0.9))) % (c - a)), y = b + (i / 230) * (d - b) + Math.sin(clock * 0.1 + i) * 4;
        if (x < x0 - 160 || x > x1 + 90 || y < y0 - 50 || y > y1 + 50) continue; const e = Math.min(1, (y - b) / 150, (x - a) / 160, (c - x) / 160);
        ctx.globalAlpha = Math.max(0, e) * 0.68 * Math.min(1, fogK * (1.4 + (i % 4) * 0.3)); ctx.drawImage(banks[i & 3], Math.round(x - 105), Math.round(y - 30 - (1 - fogK) * 30), 225, 69);
      }
      ctx.globalAlpha = 1;
    };
    /** The little light on Misty Cape: dark until the lens is back in it, then lit every night. */
    const drawCape = (up: number) => {
      const on = s9().tale.c3light ? 1 : stage.lit ? stage.shine : 0, x = 212, y = 3580 - 74, ox = Math.round(cam.x), oy = Math.round(cam.y);
      if (on > 0.02 && up > 0.05 && Math.abs(x - ox - VW / 2) < 760 && Math.abs(y - oy - VH / 2) < 560) drawBeam(ctx, x, y, clock * 0.8 + 1.2, up * on);
      // whoever is out there answers, seven and then one
      if (stage.far && (clock * 1.6) % 1 < 0.45) { const a = ox + VW * 0.16, b = oy + VH * 0.2; ctx.globalCompositeOperation = 'lighter'; for (const [r, al] of [[16, 0.08], [9, 0.16], [4, 0.5]]) { ctx.fillStyle = `rgba(255,232,170,${al})`; ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
    };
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
    // ---------- the frame
    const prof = { wave: 0, work: 0, frame: 0, slow: 0 };
    let last = performance.now(), frames = 0, fpsT = 0, fps = 0, hudT = 0;
    const frameTimes: number[] = [];
    let shown = false; // the title's buttons come once there is ground to stand on
    const tick = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      frameTimes.push(now - last);
      if (frameTimes.length > 600) frameTimes.shift();
      last = now;
      clock += dt;
      const still2 = paused(), live = !still2 && !fade;
      if (!shown && groundDone()) { shown = true; setReady(true); }
      game.tick(now);
      if (live && !ride && !stage.on) passTime(dt);
      if (walk && !room) stepHerd(herd, dt, (x, y, lv) => walk.step(x, y, lv), pondWater);
      if (room?.herd) stepHerd(room.herd as Beast[], dt, (x, y) => (room!.feet(x, y, 3) ? 0 : -1));
      (room ? bench?.soil : soil)?.step(dt, () => {});
      wheelT += dt * milling(); // the mill wheel turns once the water runs again
      if (live) {
        field?.step(dt);
        if (aim.t > 0) aim.t -= dt;
        if (later && !field?.swing) { const l = later; later = null; pd(new PointerEvent('pointerdown', { clientX: l.x, clientY: l.y })); holding = false; }
        else if (holding && !field?.swing && !fish && planNow()?.p.ok) swing(); // held down: only where there is work, so walking on opens the next tile
        if (fish) {
          fish.t -= dt;
          if (fish.state === 'fly' && fish.t <= 0) { fish.state = 'wait'; fish.t = fish.bite; toolSound('splash'); burst(fish.x, fish.y, 6, ['#8ad0f0', '#e4f6ff'], 0.6, 0.6); }
          else if (fish.state === 'wait' && fish.t <= 0) { fish.state = 'bite'; fish.t = 0.95; cue('tick'); burst(fish.x, fish.y, 8, ['#e4f6ff', '#8ad0f0'], 0.8, 0.6); }
          else if (fish.state === 'bite' && fish.t <= 0) { fish.state = 'wait'; fish.t = 1.5 + Math.random() * 3; game.say(['It got away', '鱼跑了'], { warn: true }); }
        }
        if (room instanceof MineLevel) room.step(dt);
        // the mended clock: eight, noon and six, louder near the college
        { const h = Math.floor(s9().min / 60); if (h !== rung) { fairSky(game); if (s9().works.clock && (h === 8 || h === 12 || h === 18) && h === rung + 1 && !(room instanceof MineLevel)) { cue('bell'); if (!room && Math.hypot(me.x - 3276, me.y - 3380) < 900) game.say([h === 12 ? 'The clock strikes noon' : h === 8 ? 'The clock strikes eight' : 'The clock strikes six', h === 12 ? '钟楼敲响了正午' : h === 8 ? '钟楼敲了八下' : '钟楼敲了六下'], { icon: 'sun' }); } rung = h; } }
      }
      if (live && !ride && !stage.on) way.lead(dt, (x, y) => x > cam.x - 24 && x < cam.x + VW + 24 && y > cam.y - 8 && y < cam.y + VH + 40);
      if (!ride && !stage.on) way.step(dt, live); else if (game.way) { game.way = null; game.auto = false; game.touch(); } // aboard there is nothing to walk to
      folk?.step(live || stage.on ? dt : 0, { day: s9().day, min: s9().min, rain: s9().weather === 'rain' }, room?.id ?? null, me, (id) => { const r = roomOf(id); return r ? [r.ox, r.oy] : [0, 0]; }, (x, y, lv) => stand(x, y, lv, 4), (id) => storyAt(id));
      for (const b of bits) {
        if (b.bag !== undefined && (b.bag -= dt) <= 0) {
          // into the bag: fly to the player's back, then gone
          const dx = me.x + 6 - b.x, dy = me.y - b.y, dz = 18 - b.z, d = Math.hypot(dx, dy, dz);
          if (d < 4) { b.life = 0; bagPop = 0.35; cue('loot'); continue; }
          const sp = Math.min(d, 220 * dt);
          b.x += (dx / d) * sp; b.y += (dy / d) * sp; b.z += (dz / d) * sp;
          b.life -= dt;
          continue;
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        // a leaf rocks down on the air; anything else falls
        if (b.leaf) { b.vz = b.z > 0.1 ? -9 : 0; if (b.z > 0.1) b.x += Math.sin((b.life + b.y) * 3.4) * 9 * dt; } else b.vz -= 160 * dt;
        if (b.z < 0) { b.z = 0; b.vz = 0; b.vx *= 0.5; b.vy *= 0.5; }
        b.life -= dt;
      }
      bits = bits.filter((b) => b.life > 0);
      if (bagPop > 0) bagPop -= dt;
      frames++; fpsT += dt;
      if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
      const t0 = performance.now();

      // move
      let vx = 0, vy = 0;
      if (!ride && live && !field?.swing) {
        if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
        if (keys.has('arrowright') || keys.has('d')) vx += 1;
        if (keys.has('arrowup') || keys.has('w')) vy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) vy += 1;
        if (pointer) {
          const tx = cam.x + pointer.x, ty = cam.y + pointer.y, dx = tx - me.x, dy = ty - (me.y - 10), l = Math.hypot(dx, dy);
          if (l > 6) { vx = dx / l; vy = dy / l; }
        }
      }
      if (game.auto && !ride && live && !field?.swing) { if (vx || vy) { game.auto = false; game.touch(); } else { const q = way.auto(dt); if (q) [vx, vy] = q; } }
      const run = keys.has('shift');
      const speed = 90 * (run ? 1.75 : 1.25) * (s9().pep > s9().min ? 1.18 : 1);
      const l = Math.hypot(vx, vy);
      me.moving = false;
      if (l > 0) {
        vx /= l; vy /= l;
        // never more than three pixels at a time, so that nothing thin is stepped over on a slow machine
        const parts = Math.max(1, Math.ceil((speed * dt) / 3)), step = (speed * dt) / parts;
        // people take up room: you go round them, not through. Leaning on someone for half a second squeezes past, so nobody can ever wall you in
        const here = (folk?.all ?? []).filter((p) => p.room === (room?.id ?? null) && p.lv === me.level && p.alpha > 0.5 && Math.abs(p.x - me.x) < 40 && Math.abs(p.y - me.y) < 40);
        const gap = (p: { x: number; y: number }, x: number, y: number) => Math.hypot((x - p.x) / 10, (y - p.y) / 7);
        let bumped = false;
        const tryMove = (nx: number, ny: number) => {
          const lv = stand(nx, ny, me.level);
          if (lv < 0) return false;
          if (here.some((p) => { const d = gap(p, nx, ny); return d < 1 && d < gap(p, me.x, me.y); })) { bumped = true; if (lean < 0.5) return false; }
          me.dist += Math.hypot(nx - me.x, ny - me.y);
          me.x = nx; me.y = ny;
          me.level = lv;
          return true;
        };
        // slide along walls: whole move, then each axis, then a small
        // sideways nudge so corners and edges never snag
        for (let part = 0; part < parts; part++) if (!tryMove(me.x + vx * step, me.y + vy * step)) {
          if (!(Math.abs(vx) > 0.01 && tryMove(me.x + vx * step, me.y))) {
            if (!(Math.abs(vy) > 0.01 && tryMove(me.x, me.y + vy * step))) {
              // up to 9 px off an opening (a stair, a gate, a bridge head):
              // walk along the edge towards it rather than stop dead
              const flat = Math.abs(vx) >= Math.abs(vy);
              for (let n = 1; n <= 9; n++) {
                const sgn = [1, -1].find((g) => stand(flat ? me.x + vx * step : me.x + g * n, flat ? me.y + g * n : me.y + vy * step, me.level) >= 0);
                if (!sgn) continue;
                const d = sgn * Math.min(n, step);
                if (n <= 3 ? tryMove(flat ? me.x + vx * step : me.x + d, flat ? me.y + d : me.y + vy * step) || tryMove(flat ? me.x : me.x + d, flat ? me.y + d : me.y) : tryMove(flat ? me.x : me.x + d, flat ? me.y + d : me.y)) break;
              }
            }
          }
        }
        lean = bumped ? lean + dt : here.some((p) => gap(p, me.x, me.y) < 1) ? lean : 0;
        me.moving = true;
        if (fish && fish.state !== 'fly') fish = null;
        feetSound();
        me.face = Math.abs(vy) > Math.abs(vx) * (me.face === 'side' ? 1.12 : 0.88) ? (vy < 0 ? 'up' : 'down') : 'side';
        if (Math.abs(vx) > 0.2) me.dir = vx > 0 ? 1 : -1;
        me.idle = 0;
        // over the sill: out of the house
        if (room && !(room instanceof MineLevel) && !fade && !stage.on && vy > 0.3 && Math.abs(me.x - room.exit.x) < 18 && me.y > room.exit.y - 5) enter(null);
      } else me.idle += dt;
      if (stage.on) { stage.step(dt); if (me.moving) me.idle = 0; }

      // the ferry ride (play/voyage.ts)
      if (ride) {
        if (!paused() || stage.on) ride.step(dt, me, noPet() || devStage?.hidePet ? null : pet as never);
        sea.step(dt, ride);
        if (ride.stage === 'done') {
          lies[ride.line] = { side: ride.to, bow: ride.end.bow }; me.level = walk.level(me.x, me.y); me.moving = false; pet.level = me.level; pet.path = []; pet.moving = false; if (noPet()) { pet.x = me.x; pet.y = me.y; }
          ride = null; trail.length = 0; trail.push([me.x, me.y, me.level]); game.touch(); savePos();
        }
      } else { sea.step(dt, null); settleBoats(); }

      // pet: walk in the player's footprints, pause, sit. Every footprint is a
      // spot the player stood on (and the pet is narrower), so the pet gets
      // over stairs, bridges and round cliffs without a path search.
      if (!ride) {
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
        petLook.wake = Math.max(0, petLook.wake - dt);
        const hx = me.face === 'side' ? me.dir : 0, hy = me.face === 'up' ? -1 : me.face === 'down' ? 1 : 0;
        const ahead = (pet.x - me.x) * hx + (pet.y - me.y) * hy, aslant = Math.abs((pet.x - me.x) * -hy + (pet.y - me.y) * hx);
        // a pet at rest stays put to be petted, and only moves if walked into
        const inWay = me.moving && petLook.wake <= 0 && ahead > -4 && ahead < (pet.sit > 1.2 ? 13 : 34) && aslant < (hx ? 13 : 17) && petKind !== 'dog';
        // it ended up on the player's feet: it makes room before it sits
        const crowd = !me.moving && petKind !== 'dog' && petLook.happy <= 0 && pet.sit < 0.6 && Math.abs(pet.x - me.x) < 20 && Math.abs(pet.y - me.y) < 14;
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
            lv = stand(pet.x + ((x1 - pet.x) * i) / n, pet.y + ((y1 - pet.y) * i) / n, lv, 3);
            if (lv < 0) return false;
          }
          return true;
        };
        // it does not walk every bend the player walked: when the way to
        // them is open it takes it (four looks a second)
        if ((shortT -= dt) < 0) {
          shortT = 0.25;
          if (trail.length > 5 && behind > dP * 1.4 && dP < 240 && lineClear(me.x, me.y)) { trail.length = 0; trail.push([me.x, me.y, me.level]); }
        }
        if (dP > 380 || pet.stuck > 2.5) {
          petStats.teleports++;
          const spot = room ? { x: me.x, y: me.y, level: 0 } : nearWalk(gx, gy, 40);
          if (spot) { pet.x = spot.x; pet.y = spot.y; pet.level = spot.level; }
          pet.stuck = 0; pet.path = []; trail.length = 0;
          trail.push([me.x, me.y, me.level]);
        } else if (errand) {
          // called to its bowls: it goes there by itself, eats, drinks
          const q = errand, dx = q.x - pet.x, dy = q.y - pet.y, dl = Math.hypot(dx, dy);
          if (dP > 260 || (q.t += dt) > 14) errand = null;
          else if (dl > 1.5 && !q.at) {
            petLook.v = ease(petLook.v, Math.min(70, 26 + dl * 1.6), dt);
            if (!q.way) q.way = lineClear(q.x, q.y) ? [] : findPath(pet.x, pet.y, pet.level, q.x, q.y) ?? [];
            while (q.way.length && Math.hypot(q.way[0][0] - pet.x, q.way[0][1] - pet.y) < 4) q.way.shift();
            const [ax, ay] = q.way[0] ?? [q.x, q.y], l = Math.hypot(ax - pet.x, ay - pet.y) || 1, m = Math.min(l, petLook.v * dt);
            const nx = pet.x + ((ax - pet.x) / l) * m, ny = pet.y + ((ay - pet.y) / l) * m, lv = stand(nx, ny, pet.level, 3);
            if (lv < 0) errand = null; else { pet.x = nx; pet.y = ny; pet.level = lv; pet.moving = true; pet.sit = 0; }
          } else { q.at = (q.at ?? 0) + dt; petLook.v = 0; pet.sit = 0.5; if (q.at > 7) { errand = null; petLook.happy = 1.4; burst(pet.x, pet.y - 16, 5, ['#ff8a9a', '#ffd0d8'], 1); } }
        } else if (crowd) {
          petLook.v = ease(petLook.v, 30, dt);
          const s0 = pet.x < me.x ? -1 : 1;
          for (const ux of [s0, -s0]) {
            const nx = pet.x + ux * petLook.v * dt;
            const lv = stand(nx, pet.y, pet.level, 3);
            if (lv < 0) continue;
            pet.x = nx; pet.moving = true;
            pet.level = lv;
            break;
          }
          if (!pet.moving) pet.sit += dt;
        } else if (inWay) {
          // the player walks towards it: it steps out of the way, sideways
          petLook.v = Math.max(petLook.v, 105);
          const l = dP || 1;
          const side = (pet.x - me.x) * -hy + (pet.y - me.y) * hx >= 0 ? 1 : -1;
          for (const [ux, uy] of [[-hy * side, hx * side], [hy * side, -hx * side], [(pet.x - me.x) / l, (pet.y - me.y) / l]]) {
            const nx = pet.x + ux * petLook.v * dt, ny = pet.y + uy * petLook.v * dt;
            const lv = stand(nx, ny, pet.level, 3);
            if (lv < 0) continue;
            pet.x = nx; pet.y = ny; pet.moving = true;
            pet.level = lv;
            break;
          }
          pet.sit = 0;
        } else if (petLook.wake <= 0 && dP > 20 && (petLook.v > 1 || Math.max(dP, behind) > START)) {
          // its own pace, eased: the player's speed while they walk, a gentle
          // walk up to them when they stand (petMotion.ts)
          const gap = trail.length ? Math.max(dP, behind) : dP;
          petLook.v = ease(petLook.v, wantSpeed(gap, me.moving ? speed : 0), dt);
          const spd = petLook.v * dt;
          let tx = gx, ty = gy;
          if (trail.length) {
            // drop footprints already passed; then aim at the furthest of the
            // next few that is in a clear line, so corners are cut a little
            while (trail.length > 1 && Math.hypot(trail[0][0] - pet.x, trail[0][1] - pet.y) < 3) trail.shift();
            pet.repath -= dt;
            if (pet.stuck > 0.35 && pet.repath <= 0) {
              // something stands between it and the footprints (it was petted
              // or stepped aside): find a way round, and follow that instead
              const ts = performance.now(), way = findPath(pet.x, pet.y, pet.level, me.x, me.y, 24000, 72, 4, 3) ?? findPath(pet.x, pet.y, pet.level, me.x, me.y);
              petStats.searches++; petStats.searchMs = Math.max(petStats.searchMs, performance.now() - ts);
              if (way?.length) { trail.length = 0; for (const [x, y] of way) trail.push([x, y, room ? 0 : walk.level(x, y)]); trail.push([me.x, me.y, me.level]); }
              else petStats.failed++;
              pet.repath = 0.6;
            }
            for (let k = Math.min(trail.length - 1, 6); k > 0; k--) {
              if (lineClear(trail[k][0], trail[k][1])) { trail.splice(0, k); break; }
            }
            [tx, ty] = trail[0];
          } else if (!lineClear(gx, gy)) {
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
          if (dl > 0.5 && spd > 0) {
            let nx = pet.x + (dx / dl) * Math.min(spd, dl), ny = pet.y + (dy / dl) * Math.min(spd, dl);
            const at = (x: number, y: number) => stand(x, y, pet.level, 3);
            let lv = at(nx, ny);
            // slide along an edge, like the player does
            if (lv < 0) {
              const ax = at(nx, pet.y), ay = at(pet.x, ny);
              if (Math.abs(dx) >= Math.abs(dy) && ax >= 0) { ny = pet.y; lv = ax; }
              else if (ay >= 0) { nx = pet.x; lv = ay; }
              else if (ax >= 0) { ny = pet.y; lv = ax; }
            }
            if (lv >= 0) {
              // sliding on the spot against a wall is not getting anywhere
              const got = Math.hypot(nx - pet.x, ny - pet.y);
              pet.dist += got;
              pet.x = nx; pet.y = ny;
              pet.level = lv;
              if (got > Math.min(spd, dl) * 0.25) { pet.stuck = 0; pet.moving = true; } else pet.stuck += dt;
              // turn only on a clear sideways move, so it does not flicker
              if (Math.abs(dx) > dl * 0.35) pet.dir = dx > 0 ? 1 : -1;
            } else if (trail.length && dl < 16) {
              // a bridge or ramp keeps the level it was entered with; the
              // footprint knows the player's level there, so step onto it
              [pet.x, pet.y, pet.level] = trail.shift()!;
              pet.moving = true;
              pet.stuck = 0;
            } else pet.stuck += dt;
          }
          if (pet.moving) pet.sit = 0;
        } else {
          petLook.v = 0;
          pet.sit += dt;
          if (Math.abs(me.x - pet.x) > 4 && pet.sit < 0.3) pet.dir = me.x > pet.x ? 1 : -1;
        }
      }
      {
        // the pet's pose: its way of going from its speed, its facing from its
        // smoothed heading; at rest each breed has its own habits; one that
        // slept stretches on the spot before it follows
        const L = petLook;
        const vx = pet.x - L.px, vy = pet.y - L.py;
        L.px = pet.x; L.py = pet.y;
        const gone = Math.hypot(vx, vy);
        const sp = dt > 0 && gone < 40 ? gone / dt : 0;
        L.speed += (sp - L.speed) * Math.min(1, dt * 10);
        const prev = L.act;
        let next: PetPose;
        const down = prev === 'sleep' || prev === 'lie' || prev === 'curl';
        if (pet.moving && down && L.happy <= 0 && !L.force) L.wake = STRETCH;
        if (L.wake > 0) next = 'stretch';
        else if (pet.moving) {
          L.face = turnTo(L.turn, vx, vy, dt);
          next = petKind === 'dog' ? 'walk' : gaitAt(L.speed, prev);
          L.phase = (L.phase + gone / cycleAt(petKind, next as 'walk' | 'run', L.speed)) % 1;
        } else {
          const r = pet.sit;
          if (r > 0.12 && r < 0.9) L.face = turnTo(L.turn, me.x - pet.x, me.y - pet.y, dt);
          next = restPose(petKind, r);
        }
        if (errand?.at) { next = errand.at < 3.6 ? 'eat' : 'drink'; L.face = errand.at < 3.6 ? 'left' : 'right'; }
        else if (!pet.moving && !room && pet.sit > 3.4 && pet.sit < 7 && petKind !== 'dog' && isWet(pet.x + (L.face === 'left' ? -13 : 13), pet.y + 2)) next = 'drink';
        if (L.happy > 0) {
          L.happy -= dt;
          next = 'happy';
          L.face = turnTo(L.turn, me.x - pet.x, me.y - pet.y, dt);
        }
        if (L.force) next = L.force;
        if (next !== prev) { L.act = next; L.t = 0; } else L.t += dt;
      }

      // camera: smooth follow, whole pixels, inside the world
      const bnd = camBounds();
      const f = 1 - Math.exp(-dt * 13);
      // what is said sits at the foot of the screen: the picture moves up to make room for it
      const wantRise = stage.on && stage.ui.line ? VH * 0.13 : game.panel?.k === 'talk' && VH < 260 ? VH * 0.2 : 0; rise += (wantRise - rise) * Math.min(1, dt * 7);
      const eye = stage.on ? stage.eye : null, tx = (eye?.x ?? me.x) - VW / 2, ty = (eye?.y ?? me.y - 12) - VH / 2 + rise;
      cam.x += (tx - cam.x) * (ride || eye ? 1 : f);
      cam.y += (ty - cam.y) * (ride || eye ? 1 : f);
      clampCam(bnd);
      if (devLook) { cam.x = devLook[0]; cam.y = devLook[1]; me.x = cam.x + VW / 2; me.y = cam.y + VH / 2; }
      const ox = Math.round(cam.x), oy = Math.round(cam.y);

      // fade between scenes
      if (fade) {
        const dark = fade >= 1; fade += dt * 3;
        if (fade >= 1 && fadeTo) { fadeTo(); fadeTo = null; fade = 1.001; fadeHeld = 0; }
        else if (dark && fade < 1.2 && !room && !stage.set && !groundDone() && (fadeHeld += dt) < 8) fade = 1.001; // stay dark until the ground is there
        if (fade >= 2) fade = 0;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = room ? (room instanceof MineLevel ? ['#1a120e', '#0e1424', '#120808'][room.zone] : '#0c0807') : '#16406e';
      ctx.fillRect(0, 0, VW, VH);
      ctx.setTransform(1, 0, 0, 1, -ox, -oy);

      if (stage.set) drawSet(stage.set, ox, oy);
      else if (room) drawInside(room, ox, oy);
      else {
        mark();
        // ground chunks
        const need = new Set<number>();
        for (let cy2 = Math.floor(oy / CHUNK); cy2 <= Math.floor((oy + VH - 1) / CHUNK); cy2++)
          for (let cx2 = Math.floor(ox / CHUNK); cx2 <= Math.floor((ox + VW - 1) / CHUNK); cx2++) {
            if (cx2 < 0 || cy2 < 0 || cx2 >= CX || cy2 >= CY) continue;
            const k = cy2 * CX + cx2;
            need.add(k);
            const c = getChunk(k);
            if (c) ctx.drawImage(c, cx2 * CHUNK, cy2 * CHUNK);
            else { const m = walk.material(cx2 * CHUNK + CHUNK / 2, cy2 * CHUNK + CHUNK / 2); ctx.fillStyle = m <= M.reef ? '#2f7088' : m === M.sand ? '#e6cf96' : season === 3 ? '#dfe8f0' : '#5b9f35'; ctx.fillRect(cx2 * CHUNK, cy2 * CHUNK, CHUNK, CHUNK); }
          }
        if (soil && soil.x0 < ox + VW && soil.x0 + soil.W > ox && soil.y0 < oy + VH && soil.y0 + soil.H > oy) ctx.drawImage(soilNow(), soil.x0, soil.y0);
        field?.flat(ctx, ox, oy, VW, VH);
        drawAim(); if (!devLook && !stage.on && !ride && !paused()) way.ground(ctx, clock, !!game.cfg.calm);
        const keep = preload(me.x, me.y, ride ? ride.ahead[0] : vx, ride ? ride.ahead[1] : vy);
        release(keep);
        const tw = performance.now();
        painters!.step(dt > 0.022 ? 2.5 : coarse ? 5 : 6);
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
        sea.under(ctx, clock); if (ride) drawWake(ctx, ride, clock);
        pierDecks(ctx, allPiers(), ox, oy, VW, VH, winterAt);
        spanDecks(ctx, ox, oy, VW, VH, winterAt);
        if (s9().weather === 'rain') {
          let once = true; // one chunk's hollows are looked for in a frame
          for (let cy = Math.floor(oy / CHUNK); cy <= Math.floor((oy + VH) / CHUNK); cy++) for (let cx = Math.floor(ox / CHUNK); cx <= Math.floor((ox + VW) / CHUNK); cx++) {
            const c = chunks.get(cy * CX + cx); if (!c) continue; let L = pooled.get(c);
            if (!L) { if (!once) continue; once = false; pooled.set(c, (L = poolsIn(c, cx * CHUNK, cy * CHUNK, (x, y) => !solids.hit(x, y) && [-10, 0, 10].every((q) => { const i = ((y + q) >> 2) * grid.W + (x >> 2); return !(grid.flag[i] & 24) && walk.level(x, y + q) === walk.level(x, y) && grid.mat[i] !== M.sand && grid.mat[i] !== M.wetsand && grid.mat[i] > M.reef; })))); }
            for (const p of L) if (p.x > ox - 20 && p.x < ox + VW + 20 && p.y > oy - 10 && p.y < oy + VH + 10) drawPool(ctx, p, game.cfg.calm ? 0 : clock);
          }
          drawPuddles(ctx, clock, ox, oy, VW, VH);
        }

        // objects in view (with margin for tall sprites), y-sorted
        const items: Item[] = [], sun = (frameNo++, sunAt)(s9().min, s9().weather);
        items.push(...railItems(ox, oy, VW, VH, winterAt, lightAt(s9().min, s9().weather, season).up));
        for (const p of pondPlants) if (p.x > ox - 20 && p.x < ox + VW + 20 && p.y > oy - 10 && p.y < oy + VH + 30) { if (p.k === 'lily') drawPlant(ctx, p, clock); else items.push({ y: p.y, draw: (g) => drawPlant(g, p, clock) }); }
        if (shadowLayer.width !== VW || shadowLayer.height !== VH) { shadowLayer.width = VW; shadowLayer.height = VH; }
        sh.setTransform(1, 0, 0, 1, 0, 0);
        sh.clearRect(0, 0, VW, VH);
        sh.setTransform(1, 0, 0, 1, -ox, -oy);
        sh.fillStyle = '#0d2a1c';
        // is any of this rectangle on the screen? And of the shadow it throws?
        const seen = (x: number, y: number, w: number, h: number) => x < ox + VW && x + w > ox && y < oy + VH && y + h > oy;
        const seenShade = (x: number, y: number, w: number, a: number, up: number) => { const X = sun.x * up, Y = -sun.y * up; return seen(x - a + Math.min(0, X), y + Math.min(0, Y) - 2, w + Math.abs(X), Math.abs(Y) + 4); };
        for (let cy2 = Math.max(0, Math.floor((oy - 40) / CHUNK)); cy2 <= Math.min(CY - 1, Math.floor((oy + VH + 260) / CHUNK)); cy2++)
          for (let cx2 = Math.max(0, Math.floor((ox - 180) / CHUNK)); cx2 <= Math.min(CX - 1, Math.floor((ox + VW + 180) / CHUNK)); cx2++)
            for (const o of buckets[cy2 * CX + cx2]) {
              if (o.x < ox - o.w / 2 || o.x > ox + VW + o.w / 2 || o.y < oy - 30 || o.y > oy + VH + o.top) continue;
              if (o.kind === 'tree') {
                const tr = o.t!;
                if (tr[2][0] === '*') { // the new trees: a crown that stirs as the gust reaches it
                  const kind = tr[2].slice(1), se = evergreen(tr[0], tr[1]) ? 1 : season, g0 = (clock * (s9().weather === 'wind' ? 0.34 : 0.16) - tr[0] * 0.0021 - tr[1] * 0.0012 + hash(tr[0], tr[1]) * 0.22) % 1, gu = g0 < 0 ? g0 + 1 : g0, f = !GROWTHS[kind] || se === 3 || game.cfg.calm ? 0 : gu < 0.09 ? 1 : gu < 0.17 ? 2 : gu < 0.25 ? 3 : 0, a = tree11(kind, tr[3], se, kind === 'shrub' || kind === 'sapling' || kind === 'dead' ? 0 : f, kind === 'fruit' ? ['apple', 'orange', 'peach'][tr[3] % 3] : undefined);
                  if (!LOW.includes(kind) && seenShade(tr[0], tr[1], a.img.width, a.ox, a.oy)) { sh.save(); sh.translate(tr[0], tr[1] - 1); sh.transform(1, 0, -sun.x, sun.y, 0, 0); sh.drawImage(dark(a.img), 0, 0, a.img.width, a.oy + 1, -a.ox, -a.oy, a.img.width, a.oy + 1); sh.restore(); }
                  // blossom and leaves let go now and then
                  if (((kind === 'cherry' && se === 0) || (se === 2 && GROWTHS[kind] && !NEEDLED.has(kind) && kind !== 'holly' && kind !== 'dead')) && !paused() && !game.cfg.calm && Math.random() < 0.0035) { const c = kind === 'cherry' && se === 0 ? ['#f4d6da', '#e8b8c4'] : kind === 'maple' ? ['#c66c40', '#a24632'] : ['#d8ae58', '#be893c']; bits.push({ x: tr[0] + (Math.random() - 0.5) * 50, y: tr[1] + (Math.random() - 0.3) * 14, z: 34 + Math.random() * 26, vx: 7 + Math.random() * 7, vy: 0, vz: -9, life: 3.4, col: c[Math.random() < 0.5 ? 0 : 1], w: 2, leaf: true }); }
                  if (seen(tr[0] - a.ox, tr[1] - a.oy, a.img.width, a.img.height)) items.push({ y: tr[1], draw: (g) => g.drawImage(a.img, tr[0] - a.ox, tr[1] - a.oy), box: LOW.includes(kind) ? undefined : [tr[0] - a.ox, tr[1] - a.oy, a.img.width, a.img.height] });
                  continue;
                }
                const s = plant(tr[2], tr[3]);
                if (seenShade(tr[0], tr[1], s.img.width, s.ox, s.oy)) { sh.save(); sh.translate(tr[0], tr[1]); sh.transform(1, 0, -sun.x, sun.y, 0, 0); sh.drawImage(s.shade!, -s.ox, -s.oy); sh.restore(); }
                if (!seen(tr[0] - s.ox, tr[1] - s.oy, s.img.width, s.img.height)) continue;
                const img = WARM.has(tr[2]) || evergreen(tr[0], tr[1]) || (season < 3 && (tr[2] === 'pine' || tr[2] === 'dark')) ? s.img : inColour(s.img, season);
                items.push({ y: tr[1], draw: (g) => g.drawImage(img, tr[0] - s.ox, tr[1] - s.oy), box: [tr[0] - s.ox, tr[1] - s.oy, s.img.width, s.img.height] });
              } else if (o.kind === 'bld') {
                const b = o.b!, bt = o.built!;
                if (bt.kit) {
                  // a house's shadow is a real volume, dear to work out: it moves in
                  // tenths, one house at a time, a few frames apart
                  const want = Math.min(1, Math.round(sun.x * 10) / 10); let held = shadeOfHouse.get(b.id) ?? 0.6; if (held !== want && frameNo - shadeTurn > 5 && hasCast(artName(b) ?? '', want, -0.35) || want === 0.6) { if (held !== want) shadeTurn = frameNo; shadeOfHouse.set(b.id, (held = want)); }
                  castShadow(sh, bt.kit, b.x, b.y, held, -0.35);
                  const kit = coldKit(b, bt.kit);
                  if (/^F(0[2-4]|2[1-4])$/.test(b.id)) {
                    const [x0,,x1]=kit.foot[0];
                    sh.fillRect(b.x+x0,b.y-1,x1-x0,3);
                    sh.fillRect(b.x+x0+3,b.y+2,x1-x0-3,1);
                  }
                  const box: [number, number, number, number] = [b.x - bt.ox, b.y - bt.oy, bt.img.width, bt.img.height];
                  if (kit.front && (ISLE[b.id] || ['F01', 'F02', 'F03', 'F04', 'F21', 'F22', 'F23', 'F24'].includes(b.id))) {
                    // Separate the walkable deck from posts/rails/eaves. All
                    // actors (including the horse) sort in the gap between.
                    const right = box[0] + box[2];
                    // The floor of the open byre is behind the whole bay,
                    // whereas the enclosed wall stops at the front sill.
                    const edge = b.id === 'F23' ? b.x + 22 : right;
                    if (edge < right) items.push({ y: b.y - 26, draw: g => drawKitBody(g, kit, b.x, b.y, edge, right), box });
                    items.push({ y: b.y + (kit.bodyFoot ?? 0), draw: g => drawKitBody(g, kit, b.x, b.y, box[0], edge), box });
                    items.push({ y: b.y + (kit.frontFoot ?? 0) + 0.5, draw: g => drawKitFront(g, kit, b.x, b.y), box });
                  } else items.push({ y: b.y, draw: g => drawKit(g, kit, b.x, b.y), box });
                  if (b.id === 'F15') items.push({ y: b.y - 1, draw: g => drawWheel(g, b.x - 38, b.y - 18, wheelT, milling() < 1) });
                } else if (bt.mark) {
                  const m = bt.mark, si = (c: HTMLCanvasElement) => turned(c, b.id, seasonAt(b.x, b.y));
                  const cast = (q: typeof m, x: number, y: number) => { sh.save(); sh.transform(1, 0, -sun.x * 0.92, sun.y * 0.9, x, y); sh.drawImage(dark(q.img), -q.ox, -q.oy); sh.restore(); };
                  if (m.parts) {
                    items.push({ y: b.y - 1000, draw: g => g.drawImage(si(bt.img), b.x - bt.ox, b.y - bt.oy) });
                    for (const { m: q, dx, dy } of m.parts) { cast(q, b.x + dx, b.y + dy); items.push({ y: b.y + dy, draw: g => g.drawImage(si(q.img), b.x + dx - q.ox, b.y + dy - q.oy), box: [b.x + dx - q.ox, b.y + dy - q.oy, q.img.width, q.img.height] }); }
                  } else {
                    cast(m, b.x, b.y - 4);
                    items.push({ y: b.y, draw: g => { g.drawImage(si(bt.img), b.x - bt.ox, b.y - bt.oy); if (b.id === 'F06') drawSails(g, b.x, b.y - 65, clock, s9().weather === 'rain' ? 1.8 : 1); }, box: [b.x - bt.ox, b.y - bt.oy, bt.img.width, bt.img.height] });
                  }
                } else {
                  const H = 24, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.d / 2, y1 = b.y + b.d / 2;
                  sh.beginPath();
                  sh.moveTo(x0, y1); sh.lineTo(x1, y1); sh.lineTo(x1 + H * 0.55, y1 - H * 0.35); sh.lineTo(x1 + H * 0.55, y0 - H * 0.35); sh.lineTo(x0 + H * 0.55, y0 - H * 0.35); sh.lineTo(x0, y0); sh.closePath(); sh.fill();
                  items.push({ y: y1, draw: (g) => g.drawImage(bt.img, b.x - bt.ox, b.y - bt.oy), box: [b.x - bt.ox, b.y - bt.oy, bt.img.width, bt.img.height] });
                }
              } else {
                const p = o.p!;
                if (p.k === 'plot') {
                  const so = fieldOf(p);
                  items.push({ y: p.y - 1000, draw: (g) => { g.drawImage(so.canvas, so.x0, so.y0); if (season === 3) { g.globalAlpha = 0.45; g.drawImage(snowed(so.canvas), so.x0, so.y0); g.globalAlpha = 1; } } });
                  for (const [k, q] of so.tiles) {
                    const tx = k % 4096, ty = k >> 12, row = ty - p.y / 16, crop = p.x === MILLFIELD[0] ? (season === 3 ? null : 'wheat' as Crop) : NEIGHBOUR[season][row % 2], X = tx * 16 + 8, Y = ty * 16 + 12;
                    if (!crop || q.seed < 0.05) continue;
                    const st = Math.min(4, 1 + Math.floor((s9().day % 14) / 3) - (q.seed > 0.85 ? 1 : 0)), a = cropImg(crop, Math.max(1, st), Math.sin(clock * 1.4 + X * 0.05) > 1 - 0.1 ? 2 : 1, Math.floor(q.seed * 7.99) % 4);
                    const c = millDry && p.x === MILLFIELD[0] ? parch(a.c) : a.c; items.push({ y: Y, draw: (g) => g.drawImage(c, X - a.ox, Y - a.oy) });
                  }
                }
                else if (p.k === 'rose') drawProp(ctx, p, clock); // laid in the paving
                else if (p.k === '+ramp' || p.k === '+duckramp') items.push({ y: p.y - (p.k === '+duckramp' ? 14 : 8), draw: g => drawProp(g, p, clock) });
                else if (p.k === '+gazebo') {
                  // the deck lies under whoever stands on it, the roof and
                  // the front posts over them
                  const sp = { ...solidOf('gazebo', p.h ?? 1) }; if (winterAt(p.x, p.y)) sp.c = snowed(sp.c, 'gazebo'); const cut = sp.oy - 21, X = Math.round(p.x - sp.ox), Y = Math.round(p.y - sp.oy);
                  items.push({ y: p.y - 16, draw: (g) => g.drawImage(sp.c, 0, cut, sp.c.width, sp.c.height - cut, X, Y + cut, sp.c.width, sp.c.height - cut) });
                  items.push({ y: p.y + 5, draw: (g) => {
                    g.drawImage(sp.c, 0, 0, sp.c.width, cut, X, Y, sp.c.width, cut);
                    for (const dx of [-16, 12]) g.drawImage(sp.c, sp.ox + dx, cut, 4, 19, X + sp.ox + dx, Y + cut, 4, 19);
                  } });
                }
                else if (p.k === '+pergola' || p.k === '+silo') {
                  const sp = solidOf(p.k === '+pergola' ? 'pergola' : 'silo', p.h ?? 1);
                  items.push({ y: p.y + 1, draw: g => drawProp(g, p, clock), box: [p.x - sp.ox, p.y - sp.oy, sp.c.width, sp.c.height] });
                } else items.push({ y: p.y, draw: (g) => drawProp(g, p, clock), box: [p.x - 14, p.y - 30, 28, 30] });
              }
            }
        // towards evening the shadows lengthen and turn violet
        const eve = lightAt(s9().min, s9().weather, season).gold;
        if (eve > 0.05) { sh.save(); sh.setTransform(1, 0, 0, 1, 0, 0); sh.globalCompositeOperation = 'source-atop'; sh.globalAlpha = 0.75 * eve; sh.fillStyle = '#34265c'; sh.fillRect(0, 0, shadowLayer.width, shadowLayer.height); sh.restore(); }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = sun.a + eve * 0.12;
        ctx.drawImage(shadowLayer, 0, 0);
        ctx.restore();
        if (s9().works.camp) for (const [k, x, y, v] of CAMP15) if (x > ox - 60 && x < ox + VW + 60 && y > oy - 20 && y < oy + VH + 70) items.push({ y, draw: (g) => drawProp(g, { k: '+' + k, x, y, h: v } as Prop, clock) });
        for (const fl of falls) if (fl.x > ox - 40 && fl.x < ox + VW + 40 && fl.y > oy - 160 && fl.y < oy + VH + 160) drawFall(fl);
        // the farm's boxes by the road, and the notices of doors and piers
        for (const s of slots) if (s.kind === 'thing' && s.id !== 'woof' && s.id !== 'mailbox' && s.id !== 'icebooth' && !s.id.startsWith('post_') && s.x > ox - 30 && s.x < ox + VW + 30 && s.y > oy - 20 && s.y < oy + VH + 50) {
          const a = standArt(s.id);
          items.push({ y: s.id === 'bowls' ? s.y - 14 : s.y - 12, draw: (g) => { if (s.id === 'bowls') { g.drawImage(a.c, s.x - a.ox, s.y - 12 - a.oy); return; } g.fillStyle = 'rgba(20,34,20,.3)'; g.fillRect(s.x - 12, s.y - 13, 26, 3); g.drawImage(a.c, s.x - a.ox, s.y - 12 - a.oy); } });
        }
        // the signs of the houses
        for (const q of hung) if (q.art && q.x > ox - 30 && q.x < ox + VW + 30 && q.y > oy - 4 && q.y < oy + VH + 50) items.push({ y: q.z, draw: (g) => { if (q.post) { g.fillStyle = 'rgba(20,34,20,.28)'; g.fillRect(q.x - 5, q.y - 2, 12, 3); g.fillRect(q.x + 2, q.y - 1, 9, 2); } g.drawImage(q.art.c, q.x - q.art.ox, q.y - q.art.oy); } });
        if (field) items.push(...(field.items(field.out, clock, ox, oy, VW, VH, s9().weather === 'wind' ? 0.9 : 0, [[me.x, me.y], [pet.x, pet.y]]) as Item[]));
        if (folk) for (const p of folk.all) if (p.room === null && !stage.cast.has(p.id) && p.x > ox - 20 && p.x < ox + VW + 20 && p.y > oy - 4 && p.y < oy + VH + 34) items.push({ y: p.y, draw: (g) => lifted(g, p, () => folk!.draw(g, p, clock)) });
        // animals in view: a soft shadow, then the animal (fliers cast
        // theirs on the ground beneath them)
        for (const b of herd)
          if (!(b.kind === 'butterfly' && (winterAt(b.x, b.y) || s9().weather === 'rain')) && b.x > ox - 30 && b.x < ox + VW + 30 && b.y > oy - 10 && b.y < oy + VH + 40)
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
              if (!b.sheet) oval(b.x, b.y, b.kind === 'cow' ? 9 : b.kind === 'butterfly' ? 1 : 4, b.kind === 'cow' ? 2 : 1, b.kind === 'seagull' ? 0.12 : 0.24); lifted(ctx, b, () => drawBeast(ctx, b));
            } });
        if (farmFg)
          for (const tf of farmFg.tufts) {
            if (byBridge(tf.x, tf.y, 6)) continue;
            if (tf.x < ox - 8 || tf.x > ox + VW + 8 || tf.y < oy - 2 || tf.y > oy + VH + 12) continue;
            // a breath of wind passes over each tuft at its own time
            const w = game.cfg.calm ? 0 : Math.sin(clock * 1.3 + tf.s * 40 + tf.x * 0.013);
            const sway = w > 0.8 ? 1 : w < -0.9 ? -1 : 0;
            if (field && S.tk(Math.floor(tf.x / TILE), Math.floor((tf.y - 2) / TILE)) in s9().tiles) continue;
            const img0 = tuftImg(tf.n, tf.shade, Math.floor(tf.s * 4), sway);
            const img = inColour(img0, season);
            items.push({ y: tf.y, draw: (g) => g.drawImage(img, tf.x - 6, tf.y - 9) });
          }
        for (const b of bits) items.push({ y: b.y + 1, draw: (g) => drawBit(g, b) });
        if (fish) items.push({ y: Math.max(fish.y, me.y) + 1, draw: drawFish });
        // walkers
        if (openSteps(s9()).some((q) => q.id === 'c2river' || q.id === 'c2mill')) for (const q of JAM) if (q[1] > ox - 60 && q[1] < ox + VW + 60 && q[2] > oy - 40 && q[2] < oy + VH + 60) { const f = furn(q[0], q[3]); items.push({ y: q[2] + 4, draw: (g) => g.drawImage(f.c, q[1] - f.ox, q[2] - f.oy) }); }
        if (stage.on) items.push(...(stage.items() as Item[]));
        if (!devStage?.hidePet && !devLook && !noPet() && !stage.hideMe) items.push({ y: pet.y, draw: () => { if (ride && ride.stage !== 'on') return; lifted(ctx, pet, () => { if (petKind === 'dog') oval(pet.x, pet.y, 6, 2, 0.28); drawPet(pet); }); } });
        if (devStage) for (const a of devStage.cast(performance.now() / 1000)) items.push({ y: a.y, draw: () => ctx.drawImage(a.img, a.sx, a.sy, a.w, a.h, Math.round(a.x) - a.ox, Math.round(a.y) - a.oy, a.w, a.h) });
        const near = (x: number, y: number, q = 90) => x > ox - q && x < ox + VW + q && y > oy - 40 && y < oy + VH + q;
        if (!devLook && !stage.hideMe && !ride) items.push({ y: me.y, draw: () => lifted(ctx, me, () => { oval(me.x, me.y, 7, 2, 0.3); drawTool(ctx, true); drawPlayer(me); drawTool(ctx, false); drawPop(); }) });
        BERTHS.forEach((_, i) => {
          const v = ride?.line === i ? ride : null, [x, y, h] = v ? [v.x, v.y, v.h] as const : wayOf(i, lies[i]).pose; if (!near(x, y, 130)) return;
          items.push({ y, draw: () => drawFerry(ctx, CRAFT[i], x, y, h, clock, v ? { speed: v.speed, roll: v.roll, plank: () => drawPlank(ctx, v.stage === 'land' || v.stage === 'ashore' ? v.B : v.A, v.plank), people: (bob) => {
            const sit = (w: { x: number; y: number }, f: () => void) => { const on = v.stage !== 'on' && v.stage !== 'ashore' && v.stage !== 'down' || Math.hypot(w.x - v.x, w.y - v.y) < BOAT[v.k].L && (onHull(v, w)); ctx.save(); ctx.translate(0, on ? bob : 0); f(); ctx.restore(); };
            const all: [number, () => void][] = [[me.y, () => sit(me, () => { oval(me.x, me.y, 7, 2, 0.3); drawPlayer(me); })]]; if (!noPet() && !devStage?.hidePet) all.push([pet.y, () => sit(pet, () => { oval(pet.x, pet.y, 6, 2, 0.24); drawPet(pet); })]);
            if (!stage.on) { const q = v.deck(aboard(v.k).mate); if (v.k !== 'rowboat') all.push([q[1], () => sit({ x: q[0], y: q[1] }, () => { oval(q[0], q[1], 6, 2, 0.24); crew(ctx, q[0], q[1], v); })]); }
            all.sort((a, b) => a[0] - b[0]); for (const q of all) q[1](); ctx.save(); ctx.translate(0, bob); stage.deck(ctx); ctx.restore();
          } } : {}) });
        });
        for (const it of sea.items()) if (near(it.x, it.y)) items.push({ y: it.y, draw: () => it.draw(ctx) });
        for (const m of moored) if (near(m.x, m.y)) items.push({ y: m.y, draw: () => drawAfloat(ctx, m.k, m.x, m.y, m.dir, clock, 0) });
        for (const [x, y] of buoys) if (near(x, y)) items.push({ y, draw: () => drawBuoy(ctx, x, y, clock) });
        for (const p of allPiers()) if (near(p.head[0], p.head[1], 180)) for (const [x, y, tall] of p.piles) items.push({ y: y + 1, draw: () => pile(ctx, x, y, clock, tall) });
        items.sort((a, b) => a.y - b.y);
        for (const it of items) {
          it.draw(ctx);
        }
        // round 12: a walker behind crowns or a roof is never lost. All that
        // covers them is taken together; there they show through it, half as
        // strong, inside a clear pale line.
        if (!ride && !devLook && !stage.hideMe) for (const [w, drawW] of [[pet, (g: CanvasRenderingContext2D) => drawPet(pet, g)], [me, (g: CanvasRenderingContext2D) => drawPlayer(me, g)]] as [{ x: number; y: number }, (g: CanvasRenderingContext2D) => void][]) {
          const wb: [number, number, number, number] = [w.x - 11, w.y - 30, 22, 31], over = w === pet && noPet() ? [] : items.filter((it) => it.box && it.y > w.y && overlaps(it.box, wb)); if (!over.length) continue;
          const gx = Math.round(w.x) - 24, gy = Math.round(w.y) - 44, [cov, body, line] = ghost, at = (c: HTMLCanvasElement) => { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 48, 56); return g; };
          const c = at(cov); c.setTransform(1, 0, 0, 1, -gx, -gy); for (const it of over) it.draw(c);
          const g = at(body); g.setTransform(1, 0, 0, 1, -gx, -gy); drawW(g); g.setTransform(1, 0, 0, 1, 0, 0);
          const l = at(line); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) l.drawImage(body, dx, dy);
          l.globalCompositeOperation = 'source-in'; l.fillStyle = '#fff3c4'; l.fillRect(0, 0, 48, 56); l.globalCompositeOperation = 'destination-out'; l.drawImage(body, 0, 0); l.globalCompositeOperation = 'destination-in'; l.drawImage(cov, 0, 0);
          g.globalCompositeOperation = 'destination-in'; g.drawImage(cov, 0, 0);
          ctx.save(); ctx.globalAlpha = 0.62; ctx.drawImage(body, gx, gy); ctx.globalAlpha = 0.85; ctx.drawImage(line, gx, gy); ctx.restore();
        }
        if (season !== 3 && s9().weather !== 'rain') critters(ox, oy, ox + VW, oy + VH);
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
        drawMist(ox, oy, ox + VW, oy + VH); drawSeaFog(ox, oy, ox + VW, oy + VH, dt); drawIsleFog(ox, oy, ox + VW, oy + VH);
        grade(ox, oy);
        drawFair(ctx, s9(), lightAt(s9().min, s9().weather, season).up, clock, !!game.cfg.calm, ox, oy, VW, VH, folk?.all ?? []);
        drawWeather(ctx, s9().weather, season, clock, ox, oy, VW, VH);
      }

      if (!devLook && !stage.on && !ride && !paused() && !fade) { ctx.setTransform(1, 0, 0, 1, -ox, -oy); way.over(ctx, clock, !!game.cfg.calm); }
      if (stage.on) { ctx.setTransform(1, 0, 0, 1, -ox, -oy); stage.over(ctx, ox, oy, VW, VH); }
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

      // the name of whoever is close by, over their head
      if (plate.current) {
        const el = plate.current, p = paused() || stage.on || ride || fade ? null : folk?.near(room?.id ?? null, me.x, me.y - 2, 46) ?? null, name = p && p.id !== 'n22' ? t(...callName(p.id, 'me')) : '';
        if (p) { const k = cv.clientWidth / VW; if (el.textContent !== name) el.textContent = name; el.style.transform = `translate(${Math.round((p.x - Math.round(cam.x)) * k)}px, ${Math.round((p.y - Math.round(cam.y) - (p.seat ? 27 : 32)) * k)}px) translate(-50%, -100%)`; }
        el.style.opacity = name ? '1' : '0';
      }

      drawBoards();
      // the two on Coconut Isle always have theirs on show
      {
        const off = paused() || stage.on || !!ride || !!fade, k = cv.clientWidth / VW, he = off ? null : folk?.all.find((p) => p.id === 'n22' && p.room === (room?.id ?? null)), dog = off || room ? null : herd.find((b) => b.tag);
        for (const [el, q, name, up] of [[tagA.current, he, he && callName('n22', 'me'), he?.seat ? 27 : 32], [tagB.current, dog, dog?.tag, 21]] as const) {
          if (!el) continue;
          const on = !!q && q.x > cam.x - 20 && q.x < cam.x + VW + 20 && q.y > cam.y && q.y < cam.y + VH + 30;
          if (on) { const n = t(...(name as [string, string])); if (el.textContent !== n) el.textContent = n; el.style.transform = `translate(${Math.round((q!.x - Math.round(cam.x)) * k)}px, ${Math.round((q!.y - Math.round(cam.y) - up) * k)}px) translate(-50%, -100%)`; }
          el.style.opacity = on ? '1' : '0';
        }
      }

      // the interface's words, a few times a second
      hudT += dt;
      if (hudT > 0.12) {
        hudT = 0;
        if (!paused() && !fade && !stage.on && !ride) way.note();
        { // the card in the corner never lies over the player
          const c = box.current?.querySelector('.ii-corner')?.getBoundingClientRect(), r = cv.getBoundingClientRect();
          if (c && c.height > 60) { const x = r.left + ((me.x - cam.x) / VW) * r.width, y = r.top + ((me.y - 12 - cam.y) / VH) * r.height, m = game.aside ? 70 : 26, over = x < c.right + m && y < r.top + 10 + c.height + m, low2 = x < c.right + 26 && y > r.bottom - 10 - c.height - 26, aside = over && !(low2 && !game.aside); if (aside !== game.aside) { game.aside = aside; game.touch(); } }
        }
        if (game.card && !room) { const b = data.buildings.find((q) => q.id === game.card); if (b && Math.hypot(b.x - me.x, b.y - me.y) > 420) { game.card = null; game.touch(); } } else if (game.card && room) { game.card = null; game.touch(); }
        if (!room && !ride && !fade && !stage.on && !paused() && spot(s9(), me.x, me.y)) game.touch();
        if (!room && !ride && !fade && !stage.on && !paused()) for (const p of POSTS) if (Math.abs(p.x - me.x) < 60 && Math.abs(p.y - me.y) < 50 && !s9().been['post_' + p.id] && (!p.need || s9().tale[p.need])) { s9().been['post_' + p.id] = s9().day; cue('bell'); game.say([`Coach stop unlocked: ${p.name[0]}. Rides are free.`, `找到驿站：${p.name[1]}，以后可以免费往返`], { icon: 'star' }); game.touch(); }
        const o = paused() ? null : offer(), next = { where: (room ? (!(room instanceof MineLevel) && room.def.beds ? 'beds' : 'room') : me.x > FARM_AREA.x0 && me.x < FARM_AREA.x1 && me.y > FARM_AREA.y0 && me.y < FARM_AREA.y1 ? 'farm' : 'out') as Where, place: placeName(), prompt: ashore() ? t('Skip the ride', '直接靠岸') : o ? (!coarse2 && nearest()?.kind === 'door' && o.label[0].startsWith('Go in') && !room ? '' : t(o.label[0], o.label[1])) : '', dbg: debugRef.current ? `${Math.round(me.x)},${Math.round(me.y)} L${me.level} · ${fps} fps · chunks ${chunks.size}/${CAP} · stalls ${stats.sync} (${stats.stallMs.toFixed(0)} ms) · frame ${frameMs.toFixed(1)} ms` : '' };
        setHud((h) => (h.place === next.place && h.where === next.where && h.prompt === next.prompt && h.dbg === next.dbg ? h : next));
      }
      if (now - lastSave > 4000 && !fade && !stage.on && !(game.panel?.k === 'title')) { lastSave = now; savePos(); game.save(); }
    };
    type Item = Drawn;
    // ---- indoors: the room's picture, its furniture and people y-sorted
    const camBounds = () => { if (stage.set) { const w = stage.set.w, h = stage.set.h; return { x0: Math.min(0, (w - VW) / 2), x1: Math.max(w - VW, (w - VW) / 2), y0: Math.min(0, (h - VH) / 2), y1: Math.max(h - VH, (h - VH) / 2) }; } const w = room ? room.w : WW, h = room ? room.h : WH; if (room && !(room instanceof MineLevel)) { /* a room that fits is centred, a longer one scrolls just past its own walls */ const q = room.span, cx = (q.x0 + q.x1 - VW) / 2, mid = (q.y0 + q.y1 - VH) / 2 + 3, /* clear of the toolbar while the back wall stays in sight */ cy = Math.max(mid, Math.min(q.y1 + 6 - (VH - FOOT), q.y0 - 3)), fx = q.x1 - q.x0 <= VW, fy = q.y1 - q.y0 <= VH; return { x0: fx ? cx : q.x0 - 34, x1: fx ? cx : q.x1 + 34 - VW, y0: fy ? cy : q.y0 - 26, y1: fy ? cy : q.y1 + Math.max(34, FOOT + 8) - VH }; } return { x0: Math.min(0, (w - VW) / 2), y0: room ? Math.min(-46, (h - VH) / 2) : 0, x1: Math.max(w - VW, (w - VW) / 2), y1: room ? Math.max(h - VH + 40, (h - VH) / 2) : h - VH }; };
    const clampCam = (b: ReturnType<typeof camBounds>) => { cam.x = Math.max(b.x0, Math.min(b.x1, cam.x)); cam.y = Math.max(b.y0, Math.min(b.y1, cam.y)); };
    /** The mainland, when the story is there. */
    const drawSet = (q: NonNullable<typeof stage.set>, ox: number, oy: number) => {
      ctx.fillStyle = '#0c0a14'; ctx.fillRect(ox, oy, VW, VH); q.ground(ctx, clock);
      const items: Item[] = [...q.items(clock), ...stage.items()] as Item[];
      if (!stage.hideMe) items.push({ y: me.y, draw: () => { oval(me.x, me.y, 7, 2, 0.35); drawPlayer(me); } });
      items.sort((a, b) => a.y - b.y).forEach((i) => i.draw(ctx)); q.air?.(ctx, clock);
      if (q.w < VW || q.h < VH) { ctx.fillStyle = '#0c0a14'; ctx.fillRect(ox, oy, -ox, VH); ctx.fillRect(q.w, oy, VW, VH); ctx.fillRect(ox, oy, VW, -oy); ctx.fillRect(ox, q.h, VW, VH); }
    };
    const noPet = () => !s9().tale.pet;
    const drawInside = (r: Inside, ox: number, oy: number) => {
      ctx.drawImage(r.c, 0, 0);
      const items: Item[] = [], L = lightAt(s9().min, s9().weather, season), day = Math.max(0, 1 - L.up * 1.25), mine = r instanceof MineLevel;
      if (!mine && r.def.beds && bench) {
        const [bx, by] = bedAt(r.def.beds), so = bench.soil;
        ctx.save(); ctx.translate(bx, by); ctx.drawImage(so.canvas, 0, 0); drawAim();
        ctx.restore();
        for (const it of field!.items(bench, clock, -40, -40, so.W + 80, so.H + 80, 0, [[me.x - bx, me.y - by], [pet.x - bx, pet.y - by]])) items.push({ y: it.y + by, draw: (g) => { g.save(); g.translate(bx, by); it.draw(g); g.restore(); } });
      }
      // what the player has given stands in the cases, and swims in the tanks
      if (!mine && (r.id === 'MUS' || r.id === 'S01' || r.id === 'W03')) {
        const got = shownIn(s9(), r.id), boxes = (r as Room).items.filter((it) => it.kind === 'case3'), tank = (r as Room).items.find((it) => it.kind === 'seatank' || it.kind === 'aquarium');
        if (r.id === 'S01' && tank) got.forEach((id, i) => items.push({ y: tank.y + 0.1, draw: (g) => { const v = Math.sin(clock * (0.16 + i * 0.03) + i * 2), x = Math.round(tank.x + v * (tank.kind === 'seatank' ? 66 : 24)), y = tank.y - 34 + (i * 7) % 15, back = Math.cos(clock * (0.16 + i * 0.03) + i * 2) > 0; g.save(); g.translate(x, y); if (back) g.scale(-1, 1); g.globalAlpha = 0.92; g.drawImage(iconCanvas(id), -8, -4); g.restore(); } }));
        else (PLACES[r.id] ?? []).forEach((id, n) => { const it = boxes[Math.floor(n / 3)]; if (it && s9().museum[id]) items.push({ y: it.y + 0.1, draw: (g) => g.drawImage(iconCanvas(id), it.x - 32 + (n % 3) * 24, it.y - 28) }); });
        if (r.id === 'MUS') for (const [id, at] of SHEETS) { const x = at + (r as Room).ox - 10, y = (r as Room).oy - 30, on = !!s9().museum[id]; items.push({ y: -0.5, draw: (g) => { g.fillStyle = '#4a2c16'; g.fillRect(x - 1, y - 1, 22, 24); g.fillStyle = on ? '#efe0b4' : '#2c4a48'; g.fillRect(x + 1, y + 1, 18, 20); if (on) g.drawImage(iconCanvas(id), x + 2, y + 3); else { g.fillStyle = '#c8a050'; g.fillRect(x + 7, y + 16, 6, 2); } } }); }
      }
      if (!mine) for (const it of r.items) { const fr = it.f.frames; if (it.kind === 'skeleton' && !it.v && s9().museum.bigbone) { const f2 = furn('skeleton', 2); items.push({ y: it.y, draw: (g) => g.drawImage(f2.c, it.x - f2.ox, it.y - f2.oy) }); continue; } items.push({ y: it.f.wall ? -1 : it.y, draw: (g) => g.drawImage(fr ? fr[(it.kind === 'nightstand' || it.kind === 'walllamp' || it.kind === 'floorlamp' ? (L.up > 0.3 ? 1 : 0) : Math.floor(clock * (it.kind === 'clock' ? 2 : it.kind === 'model' ? 1 : 7) + it.x)) % fr.length] : it.f.c, it.x - it.f.ox, it.y - it.f.oy) }); }
      else items.push(...r.things(clock));
      if (!mine) { r.panes(ctx, Math.min(1, L.up * 1.15)); r.shafts(ctx, day * (s9().weather === 'sun' ? 1 : 0.4), s9().min > 16.5 * 60); }
      for (const b of (r.herd ?? []) as Beast[]) items.push({ y: b.y, draw: () => drawBeast(ctx, b) });
      if (folk) for (const p of folk.all) if (p.room === r.id && !stage.cast.has(p.id)) items.push({ y: p.y, draw: (g) => folk!.draw(g, p, clock) });
      for (const b of bits) items.push({ y: b.y + 1, draw: (g) => drawBit(g, b) });
      if (!noPet() && !(stage.on && stage.hideMe) && r.id !== 'CITY') items.push({ y: pet.y, draw: () => { if (petKind === 'dog') oval(pet.x, pet.y, 6, 2, 0.35); drawPet(pet); } });
      if (stage.on) items.push(...(stage.items() as Item[]));
      if (!stage.hideMe) items.push({ y: me.y, draw: () => { oval(me.x, me.y, 7, 2, 0.35); drawTool(ctx, true); drawPlayer(me); drawTool(ctx, false); drawPop(); if (fish) drawFish(ctx); } });
      items.sort((a, b) => a.y - b.y).forEach((i) => i.draw(ctx));
      // light: the day through the windows, then the room's own lamps
      const under = !mine && !!r.def.cave, dim = under ? r.def.dim! - (0.06 * day) : r.dark ? r.dark : 0.1 + (1 - day) * 0.42 + (mine ? 0 : (r.def.dim ?? 0) * 0.35), k = 1 - dim, c: [number, number, number] = mine ? r.air : under ? [Math.round(255 * k * 0.94), Math.round(255 * k), Math.round(255 * Math.min(1, k * 1.1))] : [Math.round(255 * Math.min(1, k * 1.06)), Math.round(255 * k), Math.round(255 * Math.min(1, k * (day > 0.5 ? 0.97 : 1.06)))];
      if (mine) shadeAt(ctx, c, 1, ox, oy, VW, VH, [...r.lamps, [me.x, me.y - 10, 92, 'lamp']], [], game.cfg.calm ? 0.5 : hash(Math.floor(clock * 7), 5));
      else {
        const own: Lamp[] = under || !r.fires.length ? (r.def.lamps ?? []).map(([a, b2, q, z]) => [a + r.ox, b2 + r.oy, q, z === 'lamp' ? 'me' : z] as Lamp) : [];
        if (under) own.push([r.exit.x, r.exit.y - 6, 66, 'sky']);
        lightRoom(ctx, c, under ? 1 : Math.min(1, Math.max(0, (1 - day) * 1.3 - 0.1) + (r.def.dim ?? 0) * 0.5), r.fires, [...own, [me.x, me.y - 10, under ? 60 : 40, 'me']], r.inside, ox, oy, VW, VH, (n) => (game.cfg.calm ? 0.5 : hash(Math.floor(clock * 7), 5 + n)));
      }
    };
    /** The tile the thing in hand would work on. */
    let aimKey = '', aimAt = 0; // the nine squares show when the aim or the tool changes, then only the corners stay
    const drawAim = () => {
      if (!field || field.swing || paused() || me.moving || ride) { if (me.moving) aimKey = ''; return; }
      const q = planNow();
      if (stage.on || !q || q.p.kind === 'eat' || q.p.kind === 'rod' || room instanceof MineLevel) return;
      const key = q.tx + ',' + q.ty + q.p.kind + game.s.sel + !!q.p.wide; if (key !== aimKey) { aimKey = key; aimAt = clock; }
      const x = q.tx * TILE, y = q.ty * TILE, on = Math.max(0, Math.min(1, 1 - (clock - aimAt - 1.8) / 0.5)), a = (0.55 + Math.sin(clock * 4) * 0.2) * (0.6 + 0.4 * on);
      ctx.fillStyle = q.p.ok ? `rgba(255,250,214,${a})` : 'rgba(70,40,30,.28)';
      if (q.p.wide && on > 0) { const c = ctx.fillStyle; ctx.fillStyle = `rgba(255,250,214,${a * 0.26 * on})`; for (const [i, j] of q.p.wide) ctx.fillRect(i * TILE + 1, j * TILE + 1, 14, 14); ctx.fillStyle = c; }
      for (const [i, j, w, h] of [[0, 0, 5, 1], [0, 0, 1, 5], [11, 0, 5, 1], [15, 0, 1, 5], [0, 15, 5, 1], [0, 11, 1, 5], [11, 15, 5, 1], [15, 11, 1, 5]]) ctx.fillRect(x + i, y + j, w, h);
    };
    const drawBit = (g: CanvasRenderingContext2D, b: Bit) => {
      if (b.icon) { const c = iconCanvas(b.icon); g.drawImage(c, Math.round(b.x - 8), Math.round(b.y - b.z - 12), 16, 16); }
      else { g.fillStyle = b.col; if (b.leaf) { const t = Math.sin((b.life + b.y) * 3.4) > 0; g.globalAlpha = Math.min(1, b.life * 1.5); g.fillRect(Math.round(b.x), Math.round(b.y - b.z), t ? 2 : 1, t ? 1 : 2); g.globalAlpha = 1; } else g.fillRect(Math.round(b.x), Math.round(b.y - b.z), b.w, b.w); }
    };
    // the soil's grassy rim follows the season
    let soilTint: HTMLCanvasElement | null = null, soilAt = -1;
    const soilNow = () => {
      if (season === 0) return soil!.canvas;
      if (!soilTint || clock - soilAt > 0.25 || clock < soilAt) { soilAt = clock; soilTint ??= Object.assign(document.createElement('canvas'), { width: soil!.W, height: soil!.H }); const g = soilTint.getContext('2d')!; g.clearRect(0, 0, soil!.W, soil!.H); g.drawImage(soil!.canvas, 0, 0); tint(soilTint, season); }
      return soilTint;
    };
    // ---- the day: one game minute is about 0.7 s; it stops while a panel is open
    let hush = '', soundT = 0;
    const passTime = (dt2: number) => {
      const s = s9(), was = Math.floor(s.min / 10);
      // the clock waits at ten to midnight: nobody is ever sent to bed
      s.min = Math.min(S.DAY_END - 10, s.min + (dt2 / 0.7) * game.cfg.clock);
      if (Math.floor(s.min / 10) !== was) {
        if (s.min >= S.DAY_END - 10 && !s.tips.night) { s.tips.night = true; game.say(['It’s late, but there’s no rush. Go to sleep whenever you like.', '夜晚会一直等着你，想睡的时候再回家。'], { icon: 'moon' }); }
        game.touch();
      }
      if ((soundT -= dt2) < 0) {
        soundT = 1;
        const mine = room instanceof MineLevel || !!room?.def.cave, song = mine ? 'cave' : s.min > 20 * 60 ? 'night' : !room && (ride || walk.material(me.x, me.y) === M.sand) ? 'sea' : (['spring', 'summer', 'fall', 'winter'] as const)[season], key = song + s.weather + (room?.id ?? '') + (s.min > 19.5 * 60);
        if (key !== hush) { hush = key; setMusic(song); setAmbience({ birds: !room && s.weather !== 'rain' && season !== 3 && s.min < 18.5 * 60, crickets: !room && s.min > 19.5 * 60 && season < 3, rain: s.weather === 'rain' ? (room ? 0.35 : 1) : 0, wind: s.weather === 'wind' && !room ? 0.8 : 0, drips: mine, fire: room instanceof Room && room.items.some((i) => ['fireplace', 'forge', 'oven'].includes(i.kind)) }); }
      }
    };
    let stepAt = 0, stepSide = 1;
    const feetSound = () => {
      if (Math.abs(me.dist - stepAt) < 19) return;
      stepAt = me.dist; stepSide = -stepSide;
      const m = walk.material(me.x, me.y);
      footSound((room ? (room instanceof MineLevel || room.def.cave ? 'mine' : 'room') : m === M.sand ? 'sand' : m === M.grass || m === M.meadow || m === M.forest || m === M.jungle ? 'grass' : 'stone') as never, season === 3 && !room, stepSide);
    };
    // the map is inked in as the island is walked: 160 px cells
    const mark = () => { const s = s9(), cx = Math.floor(me.x / (WW / FOG.w)), cy = Math.floor(me.y / (WH / FOG.h)); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s.explored[(cx + i) + ',' + (cy + j)] = true; };
    const WARM = new Set(['palm', 'banana', 'jbig', 'fern', 'vine']);
    let folk: People | null = null;
    /** seconds spent leaning on someone who is in the way */
    let lean = 0;
    const PLACE_EN: Record<string, string> = Object.fromEntries(data.places.map((p) => [p.name, PLACES_EN[p.name] ?? p.name]));
    const overlaps = (a: [number, number, number, number], b: [number, number, number, number]) =>
      a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    // ---------- start
    painters = new Painters(laid);
    (async () => {
     grid = await loadGrid();
      {
// a wood's floor lies only where its crowns close; open places are lawn
        const { W, H, mat } = grid, open: number[] = [M.forest, M.pine];
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i; if (open.includes(mat[o])) mat[o] = M.grass; }
      }
      const woods = new Shade(data.trees as unknown as Tree[]), ways = new Ways();
      setShore(grid);
      // the new places: sift out plants in the water, then read the land
      for (const q of stars) { const [x, y] = q.o.t!, e = (y >> 2) * grid.W + (x >> 2), f = grid.flag[e]; if (shoreAt(x, y) > -5 || isFaceM(grid.mat[e]) || f & (8 | 16 | 32)) { for (const b of buckets) { const i = b.indexOf(q.o); if (i >= 0) b.splice(i, 1); } if (q.box) solids.remove(q.box); q.o.x = -999; } }
      // rushes in clumps along the lake and the pond, willows where it is open
      for (const z of ZONES) for (let y = z.y0 + 40; y < z.y1 - 40; y += 7) for (let x = z.x0 + 40; x < z.x1 - 40; x += 9) {
        const h = hash(x, y), X = x + Math.round(h * 5), Y = y + Math.round(hash(y, x) * 4), d = -shoreAt(X, Y); if (d < 1.5 || d > 6 || hash(X >> 6, Y >> 6) < 0.42 || h > 0.42 || grid.flag[(Y >> 2) * grid.W + (X >> 2)] & 24) continue;
        if (data.roads.some((r) => r.box![0] < X + 20 && r.box![2] > X - 20 && r.box![1] < Y + 20 && r.box![3] > Y - 20 && r.pts.some((p, i) => { if (!i) return false; const [ax, ay] = r.pts[i - 1], dx = p[0] - ax, dy = p[1] - ay, t = Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(X - ax - dx * t, Y - ay - dy * t) < 15; }))) continue;
        if (byBridge(X, Y, 20, 14)) continue;
        put({ x: X, y: Y, kind: 'tree', t: [X, Y, '*reed', Math.floor(h * 60)], top: 40, w: 50 });
      }
     const site: Site = {
        grid: { ...grid, mat: grid.mat.slice(), flag: grid.flag.slice(), val: grid.val },
        trees: data.trees as unknown as Tree[],
        walls: data.buildings.filter((b) => ZONES.some((z) => b.x > z.x0 - 90 && b.x < z.x1 + 90 && b.y > z.y0 - 90 && b.y < z.y1 + 90)).flatMap((b) => (footOf.get(b.id) ?? []).map(([a, c, d, e]) => [b.x + a, b.y + c, b.x + d, b.y + e] as [number, number, number, number])),
        stars: stars.map((q) => ({ x: q.o.x, y: q.o.y, k: q.o.t![2].slice(1), v: q.o.t![3] })),
        farm: {
          walls: farmWalls,
          doors: farmDoors,
          trees: data.trees.filter((tr) => tr[0] > FARM_AREA.x0 - 30 && tr[0] < FARM_AREA.x1 + 30 && tr[1] > FARM_AREA.y0 - 30 && tr[1] < FARM_AREA.y1 + 30 && tr[2] !== 'shrub').map((tr) => [tr[0], tr[1]] as [number, number]),
          posts: FARM_PROPS.filter(([k]) => k === 'fence' || k === 'fencev' || k === 'gate' || k === 'picket' || k === 'hitch' || k === 'well' || k === 'trough').map(([, x, y]) => [x, y] as [number, number]),
        },
      };
      painters!.begin(site);
      const farmDone = painters!.farm();
      const plants = waterPlants(2650, 2730, 2850, 2890, [[2732, 2758, 30], [2826, 2820, 26]]);
      pondPlants = plants.filter((p) => !byBridge(p.x, p.y, 12, 12));
     walk = new Walk(grid, solids);
      falls = findFalls();
      {
        const set = (p: Pier) => { p.piles = []; layPier(grid, p); return p; };
        for (const p of PIERS17) set(p);
        BERTHS.forEach((q) => piers.push({ a: q.a.pier, b: q.b.pier })); for (const j of JETTIES14) piers.push({ a: set(quayPier(j)), b: null });
        if (moorings) { moored.push(...moorings.moored); buoys.push(...moorings.buoys); } else {
        // nothing is moored where a ferry lies or passes
        const lanes: SeaPose[] = [], lain = LAIN(); for (const c of Object.values(allCourses())) lanes.push(...poses(c.p)); for (const q of BERTHS) for (const e of [q.a, q.b]) for (const w of e.ways) lanes.push(...w.out, w.in);
        const inLane = (k: BoatKind, x: number, y: number) => lain.some((o) => knock(k, [x, y, 0], o.k, o.pose, 22)) || lanes.some((q) => Math.abs(q[0] - x) < 130 && Math.abs(q[1] - y) < 90 && knock(k, [x, y, 0], 'ferry', q, 12));
        const free = (x: number, y: number, w: number) => { for (let i = -w; i <= w; i += 8) for (let j = -10; j <= 24; j += 8) if (!isSea(grid, x + i, y + j)) return false; return moored.every((m) => Math.abs(m.x - x) > w + 50 || Math.abs(m.y - y) > 40); };
        const tie = (k: BoatKind, x: number, y: number, dir: number, far = 200) => { const w = BOAT[k].L + 6; for (let r = 0; r < far; r += 10) for (let a = 0; a < 12; a++) { const X = Math.round(x + Math.cos(a * 0.524) * r), Y = Math.round(y + Math.sin(a * 0.524) * r); if (free(X, Y, w) && !inLane(k, X, Y)) { moored.push({ k, x: X, y: Y, dir }); return; } } };
        for (const [x, y, d, k, far] of [[3390, 3862, 1], [3300, 3880, -1, 'sail'], [3790, 4010, -1, 'rowboat'], [3770, 4058, 1, 'rowboat'], [4240, 4010, 1, 'sail'], [4580, 4006, -1], [4170, 4070, 1, 'trawler'], [4540, 4002, 1, 'rowboat'], [1440, 4640, -1, 'rowboat'], [2010, 4420, 1, 'rowboat'], [5060, 4420, 1, 'rowboat'], [5440, 2310, 1, 'rowboat'], [5900, 1560, 1, 'rowboat'], ...BOATS14] as [number, number, number, BoatKind?, number?][]) tie(k ?? 'fishing', x, y, d, far);
        for (const [x, y] of [[3560, 4080], [3830, 4130], [4300, 4140], [4640, 4180], [2300, 4420], [5700, 1960], [460, 1130], [3300, 4150]]) if (isSea(grid, x, y) && !lanes.some((q) => Math.hypot(q[0] - x, q[1] - y) < 80)) buoys.push([x, y]);
        }
        settleBoats(true);
      }
      painters!.start(grid);
      // the ground where the player is, first of all
      { const p = loadPos() ?? { x: data.start[0], y: data.start[1] }; cam = { x: p.x - VW / 2, y: p.y - 12 - VH / 2 }; painters!.ask(inView(), season); }
     for (const f of falls) for (const q of [-1, 1]) solids.add({ x0: f.x + q * (f.w / 2 + 8) - 9, y0: f.y - 8, x1: f.x + q * (f.w / 2 + 8) + 9, y1: f.y + 2 });
      {
        // strewn ground: off the roads, clear of houses, trunks and the farm
        const near = new Uint8Array(400 * 300), block = (x: number, y: number, q: number) => { for (let j = Math.floor((y - q) / 16); j <= (y + q) / 16; j++) for (let i = Math.floor((x - q) / 16); i <= (x + q) / 16; i++) if (i >= 0 && j >= 0 && i < 400 && j < 300) near[j * 400 + i] = 1; };
        for (const rd of data.roads) for (let i = 1; i < rd.pts.length; i++) { const [ax, ay] = rd.pts[i - 1], [bx, by] = rd.pts[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8); for (let q = 0; q <= n; q++) block(ax + ((bx - ax) * q) / n, ay + ((by - ay) * q) / n, 14); }
        for (const b of data.buildings) for (let x = b.x - b.w / 2 - 14; x <= b.x + b.w / 2 + 14; x += 14) for (let y = b.y - 90; y <= b.y + 48; y += 14) block(x, y, 8);
        for (const tr of data.trees) if (tr[2] !== 'fern') block(tr[0], tr[1] - 4, 6);
        for (const q of data.props) block(q.x, q.y, 24);
        for (const q of data.props) if (q.k === 'plot') for (let x = q.x; x <= q.x + q.w!; x += 16) for (let y = q.y; y <= q.y + q.h!; y += 16) block(x, y, 14);
        for (const [k, x, y] of FARM_PROPS) if (k === 'gazebo') block(x, y, 30);
        for (const q of piers) for (const p of [q.a, q.b]) if (p) block(p.x, p.y, 26);
        for (const b of SPANS) for (let t = b.a - 16; t <= b.b + 16; t += 10) for (const q of [-b.w / 2 - 4, 0, b.w / 2 + 8]) { const [x, y] = b.axis === 'x' ? [t, b.c + q] : [b.c + q, t]; block(x, y, 10); }
        for (const f of falls) block(f.x, f.y, 60);
        const g2 = grid, free = (x: number, y: number) => { if (zoneAt(x, y, -20)) return false; if (x > FARM_AREA.x0 - 20 && x < FARM_AREA.x1 + 20 && y > FARM_AREA.y0 - 20 && y < FARM_AREA.y1 + 20) return false; if (near[(y >> 4) * 400 + (x >> 4)]) return false; for (const [dx, dy] of [[0, 0], [-16, 0], [16, 0], [0, -12], [0, 8]]) { const i = ((y + dy) >> 2) * g2.W + ((x + dx) >> 2); if (g2.flag[i] & (8 | 16 | 32 | 64) || isFaceM(g2.mat[i])) return false; } return true; };
        for (const q of strew((x, y) => { const m = g2.mat[(y >> 2) * g2.W + (x >> 2)]; return m === M.grass && woods.at(x, y) > 0.42 ? M.forest : m; }, free)) {
          put({ x: q.x, y: q.y, kind: 'prop', p: q, top: 40, w: 60 });
          const pb = PROP_BOX[q.k];
          if (pb) solids.add({ x0: q.x - pb[0] / 2, y0: q.y - pb[1], x1: q.x + pb[0] / 2, y1: q.y + 1 });
        }
        // and beneath the trees, what grows in the shade (not in the finished
        // zones, which are planted by hand, but for the western woods)
        const west = (x: number, y: number) => { const z = ZONES.find((q) => x > q.x0 - 10 && x < q.x1 + 10 && y > q.y0 - 10 && y < q.y1 + 10); return !z || (z.x1 <= 2400 && z.id !== 'C'); };
        const low = undergrowth(woods, (x, y, r) => {
          if (!west(x, y) || shoreAt(x - r, y) > -9 || shoreAt(x + r, y) > -9 || (x > FARM_AREA.x0 - 20 && x < FARM_AREA.x1 + 20 && y > FARM_AREA.y0 - 20 && y < FARM_AREA.y1 + 20) || shoreAt(x, y) > -9 || ways.near(x, y) < 12) return false;
          for (const [dx, dy] of [[0, 0], [-r, 0], [r, 0], [0, -8], [0, 5]]) { const X = x + dx, Y = y + dy, e = (Y >> 2) * g2.W + (X >> 2); if (near[(Y >> 4) * 400 + (X >> 4)] || isFaceM(g2.mat[e]) || g2.mat[e] <= M.reef || g2.flag[e] & (8 | 16 | 32 | 64) || solids.hit(X, Y)) return false; }
          return true;
        }, (x, y) => { const m = g2.mat[(y >> 2) * g2.W + (x >> 2)]; return m === M.jungle ? 'warm' : m === M.grass || m === M.meadow || m === M.marsh ? 'wood' : m === M.alpine || m === M.heath ? 'high' : null; });
        for (const t of low) { const k = t[2].slice(1), tb = TRUNK11[k]; put({ x: t[0], y: t[1], kind: 'tree', t, top: 60, w: 60 }); if (tb) solids.add({ x0: t[0] - tb[0] / 2, y0: t[1] - tb[1], x1: t[0] + tb[0] / 2, y1: t[1] + 1 }); }
      }
      // the home farm's ground and soil (farmGround.ts, farm.ts)
      {
       const fg = await farmDone; if (!alive) return;
       farmFg = { ...fg, tufts: fg.tufts.filter((q) => !(zoneAt(q.x, q.y) && ways.near(q.x, q.y) < 6)) };
        farmMs = fg.ms;
        soil = new Soil((x, y) => {
          const i = x - fg.x0, j = y - fg.y0;
          return i >= 0 && j >= 0 && i < fg.W && j < fg.H && fg.wt[j * fg.W + i] === 255 && !fg.bare(x, y);
        });
      }
      // a greenhouse bed counts from its own corner; what flies off it is seen in the room
      const o2 = (): number[] => { const b = field?.here === bench && bench && room && !(room instanceof MineLevel) ? room.def.beds : null; return b ? bedAt(b) : [0, 0]; };
      field = new FarmWork(game, soil!, {
        burst: (x, y, n, col, up, spread) => { const [a, b] = o2(); burst(x + a, y + b, n, col, up, spread); },
        fly: (id, x, y, delay) => { const [a, b] = o2(); fly(id, x + a, y + b, delay); },
        toss: (x0, y0, z0, x1, y1, t, col) => { const [a, b] = o2(); bits.push({ x: x0 + a, y: y0 + b, z: z0, vx: (x1 - x0) / t, vy: (y1 - y0) / t, vz: 80 * t - z0 / t, life: t + 0.05, col, w: 1 }); },
        water: isWet,
        free: (tx, ty) => { const x = tx * TILE, y = ty * TILE; if (walk.step(x + 8, y + 8, 0) < 0 && walk.step(x + 8, y + 8, 1) < 0) return false; for (const [a, b] of [[2, 3], [13, 3], [2, 13], [13, 13], [8, 8]]) if (solids.hit(x + a, y + b)) return false; return true; },
        solid: (b, on) => (on ? solids.add(b) : solids.remove(b)),
      });
      folk = new People(groundAt);
      herd = makeHerd((x, y) => (walk.step(x, y, walk.level(x, y)) < 0 ? -1 : walk.level(x, y)), pondWater);
      { const b = herd.find((q) => q.sheet === 'pet:shiba'); if (b) { b.tag = ['Officer Woof', '汪警卫']; slots.push({ id: 'woof', get x() { return b.x; }, get y() { return b.y; }, kind: 'thing', r: 22, label: ['Pet Officer Woof', '摸摸汪警卫'] }); } }
      // dress the formal buildings: a prop goes down only on open ground at
      // the door's own level, so nothing blocks a path or hangs off a cliff
      for (const { decor, id } of dressed) {
        const d = doors.get(id);
        if (!d) continue;
        const lv = walk.level(d.x, d.y);
        for (const [dx, dy, k, v] of decor) {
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
      // what can be done with E out of doors: the piers, the doors, the
      // study courtyard's desk, the farm's boxes
      BERTHS.forEach((q, i) => { for (const e of ['a', 'b'] as const) { const [en, zh] = PIERS[i][e === 'a' ? 1 : 0], row = CRAFT[i] === 'rowboat'; slots.push({ id: 'ferry' + i + e, x: q[e].step[0], y: q[e].step[1], kind: 'ferry', ferry: i, r: 26, label: [(row ? 'Boat to ' : 'Ferry to ') + en, (row ? '划小船去' : '坐船去') + zh] }); } });
      for (const b of data.buildings) {
        const id = doorOf(b.id), d = doorAt(b.id);
        if (!id || !d) continue;
        const s = nearWalk(d.x, d.y, 60);
        if (s) slots.push({ id, x: s.x, y: s.y, kind: 'door', r: 20, label: [id.startsWith('mine') ? 'Go down the mine' : 'Go in', (id.startsWith('mine') ? '下矿洞' : '进去：' + (ROOMS[id]?.name[1] ?? ''))] });
      }
      for (const p of SITES) { const q = nearWalk(p.x, p.y, 60); if (q) slots.push({ id: p.id, x: q.x, y: q.y, kind: 'site', r: p.r, label: p.label, when: p.when }); else if (import.meta.env.DEV) console.warn('site out of reach', p.id); }
      for (const p of POSTS) { const q = nearWalk(p.x, p.y + 12, 40); if (q) slots.push({ id: 'post_' + p.id, x: q.x, y: q.y, kind: 'thing', r: 22, label: ['Coach stop', '驿站'] }); }
      const desk = nearWalk(2948, 2548, 20);
      if (desk) slots.push({ id: 'desk', x: desk.x, y: desk.y, kind: 'study', label: ['Study courtyard: solve a problem', '学习庭院：做题'] });
      { const b = data.buildings.find((q) => q.id === 'B21'), q = b && nearWalk(b.x, b.y + 10, 30); if (q) slots.push({ id: 'icebooth', x: q.x, y: q.y, kind: 'thing', r: 22, label: ['Ice cream', '冰淇淋'] }); }
      slots.push({ id: 'bin', x: 2890, y: 2632, kind: 'thing', r: 22, label: ['Shipping box', '出售箱'] }, { id: 'compost', x: 2994, y: 2676, kind: 'thing', r: 22, label: ['Compost', '堆肥箱'] }, { id: 'bowls', x: 2738, y: 2582, kind: 'thing', r: 20, label: ['Fill the food bowls', '给宠物添粮添水'] }, { id: 'mailbox', x: 2782, y: 2592, kind: 'thing', r: 18, label: ['Mail and tasks', '信箱：看任务'] });
      for (const s of slots) if (s.id === 'bin' || s.id === 'compost') solids.add({ x0: s.x - 12, y0: s.y - 20, x1: s.x + 13, y1: s.y - 11 });
      hung = hang((id) => doorAt(id), (id) => faceY.get(id) ?? 0, (x, y, q) => nearWalk(x, y, q));
      // where the player was
      const saved = loadPos();
      {
        const s = saved && saved.scene === 'world' ? nearWalk(saved.x, saved.y, 60) : null;
        const st = s ?? nearWalk(data.start[0], data.start[1], 200)!;
        me.x = st.x; me.y = st.y; me.level = st.level;
      }
      pet.x = me.x - 14; pet.y = me.y + 4; pet.level = me.level;
      cam = { x: me.x - VW / 2, y: me.y - VH / 2 };
      if (!alive) return;
     raf = requestAnimationFrame(tick);
    })();

    // the stand-alone sample file's own panel (never set in the site's build)
    if (import.meta.env.VITE_ISLE_TOUR) (window as unknown as { __isle: unknown }).__isle = {
      go: (x: number, y: number) => { if (room) room = null; const p = nearWalk(x, y, 160); if (!p) return; me.x = p.x; me.y = p.y; me.level = p.level; pet.x = p.x - 14; pet.y = p.y + 2; pet.level = p.level; settle(); },
      season: (n: number) => { const h = s9().min; s9().day = n * S.SEASON_DAYS + 3; S.sleep(s9()); s9().min = h; s9().weather = 'sun'; field.sync(); turnSeason(); game.touch(); }, time: (h: number) => { s9().min = h * 60; game.touch(); }, weather: (w: 'sun' | 'rain') => { s9().weather = w as never; game.touch(); }, trees: setTreeHand,
    };
    if (import.meta.env.DEV) (window as unknown as { __worldD: unknown }).__worldD = { roomRaw: () => room,
      game, S, enter, offer: () => offer()?.label ?? null, use: swing, field: () => field, folk: () => folk?.all.map((p) => ({ ...p })), room: () => room && { id: room.id, w: room.w, h: room.h, spots: room.spots, spawn: room.spawn, exit: room.exit, rocks: room instanceof MineLevel ? room.rocks.map((q) => ({ x: q.x, y: q.y, k: q.k, hp: q.hp })) : [] },
      cam: () => ({ x: cam.x, y: cam.y }), start: () => { game.panel = null; game.touch(); },
      setTime: (v: 'day' | 'dusk' | 'night' | number) => { s9().min = typeof v === 'number' ? v * 60 : v === 'day' ? 10 * 60 : v === 'dusk' ? 18.7 * 60 : 21 * 60; game.touch(); },
      trees: setTreeHand, weather: (w: S.Weather) => { s9().weather = w; game.touch(); },
      setDay: (d: number) => { s9().day = d; turnSeason(); game.touch(); },
      /** stand by someone, on ground one could have walked to */
      stand: (id: string) => { const p = folk?.all.find((q) => q.id === id); if (!p) return false; const ok = (x: number, y: number) => (room ? room.feet(x, y, 4) : walk.feet(x, y, p.lv, 4)); for (const [dx, dy, f, d] of [[0, 1, 'up', 1], [-1, 0.2, 'side', 1], [1, 0.2, 'side', -1], [0, -1, 'down', 1]] as const) for (const r of [18, 22, 26, 30, 34, 38, 42]) { const x = p.x + dx * r, y = p.y + dy * r; if (ok(x, y)) { me.x = x; me.y = y; if (!room) me.level = p.lv; me.face = f as Face; me.dir = d; settle(); if (offer()?.label[0].startsWith('Talk')) return [x, y]; } } return null; },
      place: (x: number, y: number, f?: Face, d?: 1 | -1) => { me.x = x; me.y = y; if (!room) me.level = walk.level(x, y); if (f) me.face = f; if (d) me.dir = d; settle(); },
      setPet: (k: PetKind | 'dog', a?: PetPose | null, d?: PetDir) => { petKind = k; petLook.force = a ?? null; if (d) { petLook.face = d; petLook.turn = newTurn(d); } petLook.t = 0; },
      stage: (s: typeof devStage) => { devStage = s; },
      look: (at: [number, number] | null) => { devLook = at; }, idle: () => !!painters?.quiet && ![...stale].some((k) => kept.has(k)),
      petState: () => ({ x: pet.x, y: pet.y, level: pet.level, act: petLook.act, face: petLook.face, speed: petLook.speed, phase: petLook.phase, wake: petLook.wake, moving: pet.moving, dP: Math.hypot(me.x - pet.x, me.y - pet.y) }),
      setLayout: (id: LayoutId | null) => game.on.layout!(id),
      farmAt: (x: number, y: number) => { const f = farmFg; if (!f) return null; const k = (y - f.y0) * f.W + (x - f.x0); return { wt: f.wt[k], px: f.px[k].toString(16), bare: f.bare(x, y) }; },
      scene: (id: string) => { const sc = SCENES[id as keyof typeof SCENES] as never; game.on.scene?.(sc); },
      stats: () => ({ fade, ride: ride?.stage ?? null, pending: !!fadeTo, ...stats, farmMs, loaded: chunks.size, cap: CAP, fps, frames: frameTimes.slice(), me: { ...me }, riding: !!ride, fading: !!fade, prof: { ...prof, ...stepMax }, pet: { x: pet.x, y: pet.y, level: pet.level, stuck: pet.stuck, path: pet.path.length, sit: pet.sit, moving: pet.moving, trailN: trail.length, ...petStats }, scene: room?.id ?? 'world', S: PXS, VW, VH }),
      scale: (n: number) => {
        forceS = n;
        fit();
      },
      builds: () => data.buildings, falls: () => data.falls, wet: (x: number, y: number) => isWet(x, y), face: (x: number, y: number) => isFaceM(walk.material(x, y)), mat: (x: number, y: number) => walk.material(x, y), teleport: (x: number, y: number) => {
        if (room) { me.x = x; me.y = y; pet.x = x; pet.y = y; return { x, y, level: 0 }; }
        const s = nearWalk(x, y, 200);
        if (s) { me.x = s.x; me.y = s.y; me.level = s.level; pet.x = s.x - 12; pet.y = s.y + 4; pet.level = s.level; pet.path = []; pet.sit = 0; trail.length = 0; cam = { x: me.x - VW / 2, y: me.y - VH / 2 }; }
        return s;
      },
      debug: (on: boolean) => setDebug(on),
      resetProf: () => { prof.wave = prof.work = prof.frame = prof.slow = 0; for (const k of Object.keys(stepMax) as (keyof typeof stepMax)[]) stepMax[k] = 0; },
      keys: (k: string[], on: boolean) => k.forEach((x) => (on ? keys.add(x) : keys.delete(x))),
      act, spots: () => (stage.on ? stage.roam?.spots.map((q) => ({ id: q.id, x: q.x, y: q.y, r: q.r })) ?? null : null), state: () => ({ room: room ? (room instanceof MineLevel ? 'mine' : room.id) : null }), way: () => ({ path: way.path, goal: way.target }),
      facts: () => allFacts({ piers, moored, buoys }),
      tile: (k: number) => { const c = chunks.get(k); if (!c) return null; const n = document.createElement('canvas'); n.width = n.height = CHUNK; n.getContext('2d')!.drawImage(c, 0, 0); return n.toDataURL(); },
      roomFeet: (x: number, y: number) => !!room && room.feet(x, y, 4),
      piers: () => JSON.parse(JSON.stringify({ piers, moored, buoys })),
      slots: () => slots.map((s) => ({ ...s })),
      walkable: (x: number, y: number, lv: number, half = 4) => walk.feet(x, y, lv, half),
      solidAt: (x: number, y: number) => solids.hit(x, y),
      // the islanders' walks, worked out ahead of time (routes11.cjs writes assets/routes.json)
      ground: (at: string) => groundAt(at), townRoute: (a: string, b: string) => {
        const p = groundAt(a), q = groundAt(b); if (!p || !q) return null;
        const near = new Set<number>(); for (const r of data.roads) for (let i = 1; i < r.pts.length; i++) { const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6), w = ((data.widths as Record<string, number>)[r.kind] ?? 16) / 2; for (let k = 0; k <= n; k++) for (let u = -w; u <= w; u += 6) for (let v = -w; v <= w; v += 6) near.add(Math.floor((ay + ((by - ay) * k) / n + v) / 8) * 1000 + Math.floor((ax + ((bx - ax) * k) / n + u) / 8)); }
        const way = findPath(p.x, p.y, p.level, q.x, q.y, 4000000, 360, 4, 4, (x, y) => (near.has(Math.floor(y / 8) * 1000 + Math.floor(x / 8)) || walk.material(x, y) === M.town ? 1 : 2.2)); if (!way) return null;
        const all: [number, number, number][] = [[p.x, p.y, p.level]]; let lv = p.level; for (const [x, y] of way) { lv = stand(x, y, lv, 4); all.push([x, y, lv]); } all.push([q.x, q.y, q.level]); return all;
      },
      route: (x0: number, y0: number, x1: number, y1: number) => findPath(x0, y0, walk.level(x0, y0), x1, y1, 1500000, 320, 4, 4),
      level: (x: number, y: number) => walk.level(x, y),
      grid: () => grid, voyage: () => (ride ? { stage: ride.stage, x: ride.x, y: ride.y, h: ride.h, v: ride.speed, gone: ride.gone, k: ride.k, line: ride.line } : null), lies: () => lies.map((q) => ({ ...q })), foot: (x: number, y: number, l: number) => walk.feet(x, y, l), flag: (x: number, y: number) => grid!.flag[walk.idx(x, y)],
      save: savePos,
      overview: (scale = 8) => {
        const out = document.createElement('canvas');
        out.width = WW / scale; out.height = WH / scale;
        const g = out.getContext('2d')!;
        g.imageSmoothingEnabled = true;
        for (let k = 0; k < CX * CY; k++) {
          const c = chunks.get(k); if (!c) continue;
          g.drawImage(c, ((k % CX) * CHUNK) / scale, (Math.floor(k / CX) * CHUNK) / scale, CHUNK / scale, CHUNK / scale);
        }
        return out.toDataURL('image/png');
      },
    };

    return () => {
      alive = false;
      cancelAnimationFrame(raf); painters?.stop();
      try { savePos(); game.save(); setMusic(null); setAmbience({}); } catch { /* */ }
      removeEventListener('resize', fit);
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      removeEventListener('blur', blur);
      cv.removeEventListener('wheel', wheel);
      removeEventListener('pointermove', pm);
      removeEventListener('pointerup', pu);
      cv.removeEventListener('pointerdown', pd);
      chunks.clear();
      if (import.meta.env.DEV) delete (window as unknown as { __worldD?: unknown }).__worldD;
    };
  }, [game, warm]);

  return (
    <div ref={box} style={{ position: 'fixed', inset: 0, zIndex: 2000, background: '#0c0807', overflow: 'hidden', touchAction: 'none', userSelect: 'none' }}>
      <canvas ref={ref} style={{ imageRendering: 'pixelated', display: 'block' }} />
      <div ref={plate} className="ii ii-plate" aria-hidden /><div ref={tagA} className="ii ii-plate" aria-hidden /><div ref={tagB} className="ii ii-plate" aria-hidden /><div ref={boards} aria-hidden />
      {debug && <div style={{ position: 'absolute', left: 8, bottom: 8, font: '11px ui-monospace, monospace', color: '#fff', background: 'rgba(10,20,30,.72)', padding: '4px 8px', pointerEvents: 'none', zIndex: 9 }}>{hud.dbg}</div>}
      <Ui g={game} ready={ready} prompt={hud.prompt} place={hud.place} where={hud.where} touch={{ use: (on) => api.current?.use(on), act: () => api.current?.act() }} />
    </div>
  );
}
