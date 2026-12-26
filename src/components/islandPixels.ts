import { well } from './islandBuildings.ts';
import { explorer, still, type Pose } from './islandWalker.ts';
import type { Job, IslandStyle } from '@/lib/island';
export type Paint = (
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
) => void;
// Each item occupies a 16 x 16 square. Coordinates are shared by the world, hand and backpack.
export function item(r: Paint, key: string, x: number, y: number) {
  const b: Paint = (i, j, w, h, n) => r(x + i - 8, y + j - 8, w, h, n);
  const among = (ids: string) => ids.split(' ').includes(key);
  if (key === 'bottle' || among('tea milk water juice dye')) {
    const n =
      key === 'milk'
        ? 15
        : key === 'tea'
          ? 6
          : key === 'juice'
            ? 20
            : key === 'dye'
              ? 23
              : 13;
    b(5, 0, 6, 6, 0);
    b(6, 0, 4, 2, 3);
    b(6, 3, 4, 3, 14);
    b(3, 5, 10, 10, 0);
    b(4, 6, 8, 8, 14);
    b(5, 7, 6, 6, n);
    b(4, 7, 1, 5, 15);
    b(5, 6, 2, 1, 15);
    if (key === 'bottle') {
      for (let i = 0; i < 5; i++) b(i + 5, 10 - Math.floor(i / 2), 2, 3, 15);
      b(9, 9, 2, 2, 19);
    }
  } else if (among('axe pick hoe rod can saw hook')) {
    for (let i = 0; i < 12; i++) {
      b(1 + i, 13 - i, 3, 3, 1);
      b(1 + i, 13 - i, 2, 1, 3);
    }
    if (key === 'rod') {
      b(14, 1, 1, 10, 15);
      b(13, 10, 3, 3, 20);
    } else {
      b(6, 1, 7, 4, 0);
      b(10, 3, 6, 6, 0);
      b(7, 2, 6, 2, 17);
      b(11, 4, 4, 4, 18);
      b(11, 7, 4, 1, 15);
    }
  } else if (among('fish tuna ration')) {
    b(1, 5, 3, 7, 11);
    b(4, 6, 11, 5, 0);
    b(6, 4, 7, 9, 0);
    b(6, 5, 7, 6, 13);
    b(5, 7, 9, 3, 14);
    b(11, 7, 2, 2, 0);
    b(7, 11, 5, 1, 15);
  } else if (among('stick reed herb feather carrot flower')) {
    for (let i = 0; i < 11; i++)
      b(2 + i, 12 - i, 2, 3, key === 'stick' ? 2 : key === 'feather' ? 15 : 5);
    b(5, 5, 2, 4, key === 'stick' ? 2 : 7);
    if (key === 'carrot') {
      b(3, 9, 5, 4, 20);
      b(5, 6, 5, 5, 21);
    }
    if (key === 'flower') {
      b(9, 0, 4, 10, 24);
      b(6, 3, 10, 4, 25);
      b(10, 4, 2, 2, 12);
    }
    if (key === 'feather') b(6, 4, 5, 5, 18);
  } else if (among('wood plank bread iron steel nail paper sail hide')) {
    const n =
      key === 'wood' || key === 'plank' || key === 'bread'
        ? 3
        : key === 'hide'
          ? 2
          : key === 'paper' || key === 'sail'
            ? 15
            : 18;
    for (let i = 0; i < 2; i++) {
      b(1 + i * 2, 3 + i * 5, 13, 6, 1);
      b(2 + i * 2, 4 + i * 5, 11, 4, n);
      b(3 + i * 2, 4 + i * 5, 7, 1, 10);
      b(3 + i * 2, 6 + i * 5, 2, 1, 3);
    }
  } else if (among('gold cord thread worm')) {
    b(2, 4, 12, 8, 1);
    b(4, 2, 8, 12, 1);
    b(3, 5, 10, 6, 12);
    b(5, 3, 6, 10, 12);
    b(6, 6, 4, 4, key === 'gold' ? 3 : 1);
    b(5, 4, 4, 2, 15);
  } else if (key === 'shell') {
    for (let j = 0; j < 6; j++) b(1 + j, 4 + j, 14 - 2 * j, 5, j % 2 ? 26 : 15);
    b(5, 13, 6, 1, 24);
  } else {
    const colors: Record<string, number> = {
      apple: 20,
      honey: 12,
      wax: 9,
      gem: 23,
      coal: 16,
      rock: 17,
      ore: 27,
      mud: 2,
      soil: 2,
      glass: 14,
      meat: 24,
      crab: 20,
      seed: 7,
      lotus: 26,
      meal: 9,
      pie: 3,
      cheese: 12,
      sweet: 25,
      fossil: 27,
      lamp: 12,
    };
    const n = colors[key] ?? 15;
    b(2, 5, 12, 8, 1);
    b(4, 3, 8, 12, 1);
    b(3, 6, 10, 6, n);
    b(5, 4, 6, 10, n);
    b(4, 6, 3, 2, 15);
    b(8, 11, 4, 2, colors[key] ? 3 : 10);
    if (key === 'apple') {
      b(7, 1, 2, 4, 1);
      b(9, 1, 4, 2, 6);
    }
    if (key === 'gem' || key === 'glass') b(6, 5, 4, 6, 14);
    if (key === 'crab') {
      b(0, 3, 3, 5, 20);
      b(13, 3, 3, 5, 20);
    }
  }
}
export function motion(j?: Job) {
  if (!j) return '';
  if (
    [
      'fetch',
      'catPlay',
      'skip',
      'escort',
      'releaseBird',
      'duckFeed',
      'sow',
    ].includes(j.id)
  )
    return 'throw';
  if (
    [
      'listen',
      'strings',
      'concert',
      'pitch',
      'tune',
      'duckCall',
      'chime',
    ].includes(j.id)
  )
    return 'play';
  if (
    [
      'sniff',
      'catCall',
      'hello',
      'chick',
      'brush',
      'catNap',
      'goat',
      'milk',
      'pet',
    ].includes(j.id)
  )
    return 'pet';
  if (j.id === 'track') return 'search';
  if (j.motion) return j.motion;
  const groups: Record<string, string> = {
    chop: 'chop cedar',
    pick: 'branch shell bottle seed egg apple honey carrot lotus track chart bait fiber pearl',
    dig: 'flint quarry crystal coal dig field clay hoe drill',
    water: 'water irrigate spring',
    cast: 'fish reef trawl trap dive hunt rescue net letter',
    pet: 'hen gift',
    stir: 'roast soup pie salt smelt juice glass grill compost steel cure candle fire',
    eat: 'eat rest',
    lift: 'rope sail cloth coat sell trade market shop compass mirror lens sow lantern hook rod',
  };
  return (
    Object.keys(groups).find((k) => groups[k].split(' ').includes(j.id)) ||
    'build'
  );
}
export const duration = (j?: Job) =>
  !j ? 410 : motion(j) === 'chop' ? 1680 : motion(j) === 'pick' ? 1150 : 1250;
export function actor(
  r: Paint,
  job: Job | undefined,
  t: number,
  step: number,
  coat: boolean,
  scarf: boolean,
  style: IslandStyle = {},
  pose: Pose = still,
) {
  const mode = motion(job),
    hit = mode === 'chop' || mode === 'dig' || mode === 'build';
  const arc = Math.sin(Math.PI * t),
    swing = Math.min(1, t * 1.38) * 2,
    phase = swing % 1;
  const force =
    hit && swing < 2 ? Math.sin(Math.PI * Math.min(1, phase * 1.65)) : 0;
  const reach =
    mode === 'pick' || mode === 'pet' || mode === 'search'
      ? Math.sin(Math.PI * Math.min(1, t * 1.23))
      : 0;
  const lean = Math.round(reach * 4 + force * 2),
    drop = Math.round(reach * 6 + force * 2);
  const tool =
    job?.id === 'bottle'
      ? 'bottle'
      : Object.keys(job?.gain || {})[0] ||
        Object.keys(job?.cost || {})[0] ||
        'paper';
  const line = (
    x: number,
    y: number,
    u: number,
    v: number,
    n: number,
    width = 2,
  ) => {
    const steps = Math.ceil(Math.hypot(u - x, v - y)) || 1;
    for (let i = 0; i <= steps; i++)
      r(
        Math.round(x + ((u - x) * i) / steps),
        Math.round(y + ((v - y) * i) / steps),
        width,
        width,
        n,
      );
  };
  explorer(r, pose, style, coat, scarf, job ? { lean, drop } : undefined);
  if (!job) return;
  let x = 4 + lean,
    y = -7 + drop + step;
  if (mode === 'sweep') {
    const angle = Math.sin(t * 4 * Math.PI),
      end = 14 + angle * 6;
    x = 5 + angle * 2;
    y = -9 + angle * 2;
    line(x - 3, y - 6, end, -3, 2, 2);
    line(x - 3, y - 6, end, -3, 9, 1);
    for (let i = -3; i <= 3; i++)
      line(end, -4, end + i, 0, job.seasonal?.zone >= 15 ? 17 : 9, 1);
    r(end - 3, -3, 7, 1, 1);
    if (job.seasonal?.zone >= 15) r(end - 4, -1, 9, 1, 18);
  } else if (hit) {
    const a =
      phase < 0.25
        ? -1.95
        : phase < 0.6
          ? -1.95 + (2.22 * (phase - 0.25)) / 0.35
          : 0.27 - (2.22 * (phase - 0.6)) / 0.4;
    const angle = swing === 2 ? -0.8 : a;
    x = 4 + Math.round(Math.cos(angle) * 4);
    y = -10 + Math.round(Math.sin(angle) * 4);
    const u = x + Math.round(Math.cos(angle) * 9),
      v = y + Math.round(Math.sin(angle) * 9);
    line(x, y, u, v, 2, 3);
    line(x, y, u, v, 9, 1);
    r(u - 2, v - 3, 6, 7, 0);
    r(u - 1, v - 2, 5, 5, 17);
    r(u + 2, v - 2, 2, 5, 15);
    if (mode === 'dig') r(u, v - 5, 2, 12, 18);
    if (mode === 'build') {
      r(12, -3, 10, 3, 2);
      r(14, -5, 7, 2, 3);
    }
    if (phase > 0.58 && swing < 2)
      for (let i = 0; i < 7; i++) {
        const a = (phase - 0.58) * 2.4;
        r(
          16 + Math.sin(i * 3) * a * 16,
          -6 - Math.sin(a * 3) * (7 + i),
          2,
          2,
          mode === 'dig' ? 18 : 9,
        );
      }
  } else if (mode === 'pick' || mode === 'lift') {
    const up = Math.max(0, Math.min(1, (t - 0.41) * 2.55));
    x = 4 + Math.round(6 * reach - 3 * up);
    y = -9 + Math.round(7 * reach - 16 * up);
    item(
      r,
      tool,
      mode === 'pick' && t < 0.41 ? 13 : x + 2,
      mode === 'pick' && t < 0.41 ? -5 : y - 4,
    );
  } else if (mode === 'pet') {
    x = 6 + Math.round(6 * reach);
    y = -9 + Math.round(4 * reach + Math.sin(t * 25) * 2);
    if (t > 0.42) {
      const h = -15 - Math.floor((t - 0.42) * 18);
      r(12, h, 7, 3, 24);
      r(13, h + 2, 5, 2, 24);
      r(15, h + 4, 1, 1, 24);
      r(15, h, 1, 1, 15);
    }
  } else if (mode === 'search') {
    x = 4 + Math.round(8 * reach);
    y = -7 + Math.round(6 * reach);
    for (let i = 0; i < 5 * t; i++) {
      r(13 + 3 * i, -4 + (i % 2) * 3, 2, 2, 2);
      r(15 + 3 * i, -5 + (i % 2) * 3, 1, 1, 1);
    }
  } else if (mode === 'throw') {
    x = 4 + Math.round(5 * arc);
    y = -7 - Math.round(8 * arc);
    if (job.id !== 'releaseBird') {
      const k =
        job.id === 'catPlay'
          ? 'feather'
          : job.id === 'fetch'
            ? 'stick'
            : job.id === 'skip'
              ? 'rock'
              : job.id === 'escort'
                ? 'herb'
                : 'seed';
      item(r, k, 6 + 30 * t, -6 - Math.round(18 * arc));
    }
  } else if (mode === 'play') {
    x = 6;
    y = -13 + Math.round(Math.sin(t * 24));
    r(5, -13, 11, 2, 9);
    r(14, -14, 3, 4, 3);
    for (let i = 0; i < 3; i++) {
      const v = -14 - ((i * 6 + t * 21) % 18);
      r(13 + 5 * i, v, 3, 2, 14);
      r(15 + 5 * i, v - 5, 1, 6, 15);
    }
  } else if (mode === 'cast') {
    x = 7;
    y = -10;
    const u = 6 + Math.round(14 * arc);
    line(x, y, u, -22, 2);
    line(u, -22, 10 + arc * 24, 0, 15, 1);
    if (job.id === 'hunt' || job.id === 'trawl')
      for (let i = -6; i < 7; i += 3)
        line(10 + arc * 24 + i, -9, 10 + arc * 24 + i, 0, 15, 1);
    else r(9 + arc * 24, -2, 4, 3, 20);
    if (t > 0.72) item(r, tool, 12, -5 - (t - 0.72) * 75);
  } else if (mode === 'water') {
    x = 7;
    y = -10;
    r(6, -11, 8, 6, 11);
    r(12, -10, 5, 2, 14);
    for (let i = 0; i < 5; i++)
      r(16 + i, -8 + ((t * 25 + i * 2) % 10), 1, 2, 14);
  } else if (mode === 'stir') {
    x = 8 + Math.round(Math.sin(t * 22) * 3);
    y = -11;
    r(9, -7, 12, 7, 0);
    r(8, -8, 14, 2, 17);
    line(x, y, 14, -6, 3);
    for (let i = 0; i < 3; i++)
      r(11 + i * 4, -9 - ((t * 19 + i * 4) % 12), 2, 2, 15);
  } else if (mode === 'eat') {
    x = 5;
    y = -7 - Math.round(arc * 7);
    if (job.id !== 'rest') item(r, job.id === 'sip' ? 'tea' : tool, x + 4, y);
    else r(1, -17, 4, 1, 1);
  }
  line(lean, -10 + drop, x, y, style.shirt ?? (coat ? 11 : 20), 3);
  r(x, y, 3, 3, 10);
}
export function scenery(
  r: Paint,
  own: (id: string) => boolean,
  key: string,
  x: number,
  y: number,
  time: number,
  near: boolean,
) {
  const bob = Math.round(Math.sin(time * 3));
  const b: Paint = (i, j, w, h, n) => r(x + i, y + j, w, h, n);
  function table(n: number) {
    b(-10, -7, 21, 4, 1);
    b(-10, -8, 21, 3, n);
    for (const j of [-9, 7]) b(j, -4, 3, 5, 2);
  }
  function roof(n: number) {
    b(-10, -14, 20, 14, 2);
    b(-4, -9, 8, 9, 1);
    for (let i = 0; i < 8; i++) b(-5 - i, i - 21, 11 + 2 * i, 2, i % 2 ? n : 3);
  }
  function bird(n: number) {
    b(-4, -5, 9, 5, n);
    b(2, -9 + bob, 5, 6, n);
    b(6, -7 + bob, 3, 2, 12);
    b(4, -8 + bob, 1, 1, 0);
    b(-5, -7, 3, 4, n);
  }
  function pet(n: number, cat = false) {
    const dx = near ? 0 : Math.round(5 * Math.cos(time)),
      v = near ? 0 : bob;
    b(dx - 6, -7 + v, 12, 6, n);
    b(dx - 6, -11 + v, 7, 8, n);
    b(dx - 6, -14 + v, 2, 4, n);
    b(dx - 1, -14 + v, 2, 4, n);
    b(dx - 5, -9 + v, 1, 2, 0);
    b(dx - 2, -9 + v, 1, 2, 0);
    b(dx - 6, -6 + v, 3, 2, 15);
    b(dx + 5, -10 + bob, 2, 6, n);
    b(dx - 4, -2, 2, 3, 1);
    b(dx + 3, -2, 2, 3, 1);
    if (!cat && own('collar')) b(dx - 5, -4 + v, 6, 1, 20);
  }
  switch (key) {
    case 'dog':
      if (own('kennel')) {
        x += 17;
        roof(19);
        x -= 17;
      }
      pet(3);
      break;
    case 'cat':
      if (own('catNap')) b(-8, -2, 18, 4, 24);
      pet(17, true);
      if (own('catBowl')) b(8, -2, 7, 3, 11);
      break;
    case 'goat':
      if (own('pen')) for (let i = -15; i < 17; i += 5) b(i, -12, 3, 9, 3);
      if (own('goat')) {
        pet(15, true);
        b(-7, -15, 2, 5, 17);
        b(0, -15, 2, 5, 17);
      } else item(r, 'reed', x, y - 4);
      break;
    case 'duck':
      if (own('raft')) b(-11, -1, 23, 3, 3);
      if (own('duckFeed')) bird(15);
      else b(-5, -2, 10, 2, 14);
      break;
    case 'nest':
      b(-9, -3, 19, 4, 2);
      b(-8, -5, 17, 3, 9);
      if (!own('releaseBird')) bird(17);
      break;
    case 'ren':
      if (own('promise')) {
        b(-14, -13, 7, 13, 23);
        b(-15, -19, 9, 7, 10);
        b(-16, -20, 10, 3, 1);
      }
      break;
    case 'turtle':
      b(-9, -4, 19, 5, 14);
      b(-7, -9, 14, 8, 4);
      b(-5, -10, 10, 7, 6);
      b(6, -6, 5, 4, 7);
      b(9, -6, 1, 1, 0);
      break;
    case 'buoy':
      b(-9, -1, 18, 2, 14);
      b(-5, -8 + bob, 10, 7, 20);
      b(-4, -6 + bob, 8, 2, 15);
      b(-2, -14 + bob, 4, 6, 1);
      b(-2, -16 + bob, 4, 4, own('buoyLamp') ? 12 : 18);
      break;
    case 'flowers':
      for (let i = 0; i < 9; i++) {
        const u = (i % 3) * 7 - 8,
          v = Math.floor(i / 3) * 6 - 15;
        b(u, v, 6, 6, 2);
        if (own('bulb')) b(u + 2, v - 3, 2, 6, 5);
        if (own('sprinkle')) b(u, v - 4, 5, 4, i % 2 ? 25 : 12);
      }
      break;
    case 'dry':
      for (const i of [-14, 14]) b(i, -19, 2, 20, 2);
      if (own('rack')) {
        b(-14, -17, 29, 1, 1);
        for (let i = -11; i < 12; i += 6)
          b(i + bob, -16, 4, 7, i % 3 ? 15 : 19);
      }
      if (own('smoker')) b(9, -11, 8, 12, 16);
      break;
    case 'well':
      if (own('sink')) well(r, x + 4, y, own('bucket'), time);
      else item(r, 'stick', x, y - 3);
      break;
    case 'post':
      if (own('mailbox')) {
        b(-1, -17, 3, 18, 2);
        b(-6, -19, 14, 9, 19);
        b(-5, -17, 12, 2, 20);
        b(2, -23, 5, 4, 12);
        if (!own('parcel')) b(-5, -14, 9, 5, 15);
      } else {
        // No mailbox yet: a marker stake with a blank plate where it will
        // stand (was a bare brown square that read as a stray tile).
        b(-3, 0, 7, 1, 227);
        b(-1, -9, 3, 10, 1);
        b(0, -9, 1, 10, 2);
        b(-5, -14, 11, 7, 1);
        b(-4, -13, 9, 5, 2);
        b(-4, -13, 9, 1, 3);
      }
      break;
    case 'tide':
      // A rock pool ringed with stones, a starfish and a shell inside.
      b(-12, -6, 24, 11, 16);
      b(-15, -4, 30, 7, 16);
      b(-11, -5, 22, 9, 17);
      b(-13, -3, 26, 5, 17);
      b(-9, -4, 18, 7, 11);
      b(-11, -2, 22, 3, 11);
      b(-8, -3, 16, 5, 13);
      b(-6, -3, 6, 1, bob > 0 ? 15 : 14);
      for (const [i, j] of [
        [-15, -3],
        [11, -2],
        [-5, -7],
        [4, 3],
        [-10, 2],
        [8, -6],
      ])
        b(i, j, 4, 3, 18);
      b(2, -1, 5, 1, 20);
      b(4, -3, 1, 5, 20);
      b(3, -2, 3, 3, 21);
      b(-6, 0, 3, 2, 25);
      b(-5, -1, 1, 1, 26);
      break;
    case 'dye':
      for (let i = -10; i < 10; i += 3) {
        b(i, -9, 2, 10, 5);
        b(i, -12 + bob, 3, 5, 23);
      }
      if (own('vat')) {
        b(-6, -7, 12, 8, 2);
        b(-6, -8, 12, 3, 22);
      }
      break;
    case 'music':
      // Crystal chimes hang from a timber frame; strings add a small harp.
      b(-15, -28, 3, 29, 2);
      b(13, -28, 3, 29, 2);
      b(-16, -29, 33, 3, 2);
      b(-16, -29, 33, 1, 3);
      for (let i = 0; i < 6; i++) {
        const u = -11 + i * 4,
          len = 15 - i * 2,
          swing = Math.round(Math.sin(time * 2 + i) * (near ? 1 : 0));
        b(u + 1, -26, 1, 3, 18);
        b(u + swing, -23, 3, len, i % 2 ? 23 : 13);
        b(u + swing, -23, 1, len, i % 2 ? 25 : 14);
        b(u + swing, -24 + len, 3, 1, i % 2 ? 22 : 11);
      }
      if (own('strings')) {
        b(18, -22, 2, 22, 12);
        b(18, -23, 9, 2, 12);
        b(26, -21, 2, 14, 12);
        b(20, -8, 8, 2, 21);
        for (let i = 0; i < 3; i++) b(21 + i * 2, -21, 1, 13, 15);
      }
      break;
    case 'oven':
    case 'hearth':
      if (own('oven')) roof(19);
      else item(r, 'rock', x, y - 4);
      break;
    case 'loom':
      table(2);
      for (let i = -8; i < 9; i += 3) b(i, -20, 2, 13, own('spin') ? 24 : 9);
      b(-10, -21, 21, 2, 1);
      break;
    default:
      table(key === 'fossil' ? 17 : 3);
      item(
        r,
        key === 'tea' ? 'tea' : key === 'fossil' ? 'fossil' : 'paper',
        x,
        y - 13,
      );
  }
}
