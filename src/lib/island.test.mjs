import test from 'node:test';
import { ART } from '../components/islandArt.ts';
import {
  LIGHT_SPEC,
  lighthouse,
  lighthouseFootprint,
  lighthouseGround,
  terraceWall,
} from '../components/islandLighthouse.ts';
import { roofSnow } from '../components/islandSnow.ts';
import { farmRoofA } from '../components/islandFarmhouse.ts';
import { farmRoofB, farmRoofC } from '../components/islandFarmhouseBC.ts';
import { DEPTH } from '../components/islandSolid.ts';
import { well } from '../components/islandBuildings.ts';

import assert from 'node:assert/strict';
import {
  world,
  fieldJobs,
  remaining,
  timed,
  limit,
  complete,
  start,
  allowed,
  has,
  afford,
  weather,
  storm,
  passage,
} from './island.ts';
const { jobs, spots, items } = world((en) => en);
const by = (id) => jobs.find((j) => j.id === id);
import {
  actor,
  duration,
  item,
  motion,
  scenery,
} from '../components/islandPixels.ts';
test('100 new activities at 20 sites have distinct IDs, mapped rewards and dependencies', () => {
  const life = jobs.filter(
    (j) =>
      j.motion &&
      j.id !== 'bait' &&
      !j.id.startsWith('study') &&
      !j.id.includes('-'),
  );
  assert.equal(jobs.length, 371);
  assert.equal(life.length, 100);
  assert.equal(new Set(jobs.map((j) => j.id)).size, 371);
  assert.equal(new Set(life.map((j) => j.name)).size, 100);
  const locations = new Set(life.map((j) => j.spot));
  assert.equal(locations.size, 20);
  for (const k of locations)
    assert.equal(life.filter((j) => j.spot === k).length, 5);
  for (const j of life) {
    assert.ok(spots[j.spot]);
    for (const k of j.needs) assert.ok(by(k), k);
    for (const k of Object.keys({ ...j.cost, ...j.gain }))
      assert.ok(items[k], k);
  }
});
import {
  elevation,
  grade,
  ground,
  accumulate,
  coverAt,
  threshold,
  phaseAt,
  seasonalJobs,
  sites,
  fieldSites,
  entries,
} from './islandSeasons.ts';
import { snowCap, drawGround } from '../components/islandWeather.ts';
const en = (text) => text;
test('High ground is flat, so taps land where they point', () => {
  for (const [x, y] of [
    [0, 0],
    [300, -500],
    [-900, -800],
  ]) {
    assert.equal(elevation(x, y), 0);
    assert.equal(grade(x, y, 1, 0), 0);
    assert.equal(ground(x, y), y);
  }
});
test('Weather cover persists independently by season and path, caps and pauses indoors', () => {
  const empty = start();
  const indoors = { ...empty, map: 1 };
  assert.equal(accumulate(indoors, 2), indoors);
  const early = accumulate(empty, 2, threshold(0));
  assert.equal(seasonalJobs(en, early, 2).length, 1);
  assert.equal(allowed(early, seasonalJobs(en, early, 2)[0]), false);
  const autumn = accumulate(complete(early, by('bottle')), 2, 24);
  assert.equal(accumulate(autumn, 2), autumn);
  const s = complete(autumn, seasonalJobs(en, autumn, 2)[1]);
  const saved = JSON.parse(JSON.stringify(s));
  assert.equal(coverAt(saved, 2, 0), 12);
  assert.equal(coverAt(saved, 2, 1), 0);
  assert.equal(phaseAt(saved, 2, 1), 1);
  assert.equal(coverAt(saved, 3, 0), 0);
  assert.equal(seasonalJobs(en, saved, 2).length, 5);
});
test('100 seasonal actions have valid locations, unique names, rewards, stages and replay protection', () => {
  let s = complete(start(), by('bottle')),
    math = 0;
  const ids = new Set(),
    titles = new Set();
  for (let season = 0; season < 4; season++) {
    for (let stage = 0; stage < 5; stage++) {
      if (stage === 0) s = accumulate(s, season, 12);
      const tasks = seasonalJobs(en, s, season);
      assert.equal(tasks.length, sites.length);
      for (const j of tasks) {
        assert.ok(fieldSites(en)[j.spot]);
        assert.equal(j.seasonal.phase, stage);
        assert.ok(allowed(s, j));
        ids.add(j.id);
        titles.add(j.name);
        if (j.topic >= 0) math++;
        const [reward] = Object.keys(j.gain);
        assert.ok(items[reward], reward);
        const next = complete(s, j);
        assert.equal(next.bag[reward], (s.bag[reward] ?? 0) + j.gain[reward]);
        assert.equal(complete(next, j), next);
        s = next;
      }
      assert.equal(seasonalJobs(en, s, season).length, stage === 4 ? 0 : 5);
    }
    const again = accumulate(s, season, 12);
    assert.ok(allowed(again, seasonalJobs(en, again, season)[0]));
  }
  assert.equal(ids.size, 100);
  assert.equal(titles.size, 100);
  assert.equal(math, 20);
  assert.equal(entries(en).length, 100);
});
test('Tree snow and leaf litter build up visibly, including the sweeping animation', () => {
  const count = (fn) => {
    let area = 0;
    fn((x, y, w, h) => {
      assert.ok(Number.isFinite(x + y + w + h));
      area += w * h;
    });
    return area;
  };
  for (const pine of [true, false]) {
    const cap = (n) => count((r) => snowCap(r, 0, 0, n, pine));
    assert.equal(cap(0), 0);
    assert.ok(cap(12) > cap(5) && cap(5) > cap(1));
  }
  for (const season of [0, 1, 2, 3]) {
    const covered = (n) => accumulate(start(), season, n);
    const draw = (n) =>
      count((r) => drawGround(r, covered(n), season, null, 0));
    assert.ok(draw(12) > draw(2));
    const task = seasonalJobs(en, covered(12), season)[0];
    const sweep = (t) =>
      count((r) => drawGround(r, covered(12), season, task, t));
    assert.ok(sweep(0.9) < sweep(0.1));
  }
});
test('Bottle persists once and a locked island activity spends nothing', () => {
  const after = complete(start(), by('bottle'));
  assert.equal(after.bag.bottle, 1);
  assert.equal(complete(after, by('bottle')), after);
  assert.equal(complete(after, by('fetch')), after);
  const dog = { ...after, done: [...after.done, 'kennel'], bag: { stick: 1 } };
  assert.deepEqual(complete(dog, by('fetch')).bag, { stick: 2, rock: 1 });
});
// The game palette: the 66 base colours from index.css, the seasonal
// ground ramp after them (66–70), then the art ramps from 200 on.
const validColour = (n) =>
  Number.isInteger(n) &&
  ((n >= 0 && n < 71) || (n >= 200 && n < 200 + ART.length));

test('Every action changes the character pose and uses valid palette indices', () => {
  let pixels = [];
  const paint = (...args) => {
    assert.ok(args.every(Number.isFinite));
    assert.ok(validColour(args[4]), `colour ${args[4]}`);
    pixels.push(args);
  };
  for (const j of jobs) {
    assert.ok(duration(j) > 0);
    const frames = new Set();
    for (const time of [0, 0.22, 0.4, 0.65, 0.86, 1]) {
      pixels = [];
      actor(paint, j, time, 0, false, false);
      frames.add(JSON.stringify(pixels));
    }
    assert.ok(frames.size > 1, j.id);
    if (j.motion) scenery(paint, () => true, j.spot, 0, 0, 0.1, false);
  }
  for (const key of Object.keys(items)) item(paint, key, 0, 0);
  assert.equal(motion(by('chop')), 'chop');
  assert.equal(motion(by('bottle')), 'pick');
});
test('Opening puzzle and all seven field challenges are available on their intended days', () => {
  const first = by('bottle');
  assert.equal(first.topic, 0);
  const s = complete(start(), first);
  const field = jobs.filter((j) => j.id.startsWith('study'));
  assert.deepEqual(
    field.map((j) => j.topic),
    [0, 1, 2, 3, 4, 5, 6],
  );
  for (const j of field) {
    const ready = { ...s, done: [...s.done, ...j.needs] };
    assert.ok(allowed(ready, j));
    assert.ok(
      allowed(complete(ready, j), j) ||
        remaining(complete(ready, j), j.id) === 0,
    );
    assert.equal(spots[j.spot].map, 0);
  }
});
test('Empty shore has only the bottle', () => {
  const s = start();
  assert.deepEqual(
    jobs.filter((j) => allowed(s, j)).map((j) => j.id),
    ['bottle'],
  );
  for (const k of ['home', 'dock', 'rocks']) assert.ok(!passage(s, k));
  assert.equal(complete(s, by('boat')), s);
});
test('Every task reachable from an empty bag without free items', () => {
  let s = { ...start(), climate: 0 },
    steps = 0;
  const run = (id) => {
    assert.ok(++steps < 2500, id);
    const j = by(id);
    assert.ok(j, id);
    for (const n of j.needs) if (!has(s, n)) run(n);
    if (id === 'carrot') {
      if (!s.planted) run('sow');
      if (!s.watered) run('irrigate');
      if (s.day <= s.planted) run('rest');
      if (!s.watered) run('irrigate');
      if (s.day <= s.planted) run('rest');
    }
    for (const [k, n] of Object.entries(j.cost)) {
      assert.ok(items[k], k);
      while ((s.bag[k] || 0) < n) run(jobs.find((x) => x.gain[k]).id);
    }
    if (!afford(s, j)) return run(id);
    const m = spots[j.spot].map;
    if (m) assert.ok(passage(s, ['', 'home', 'dock', 'rocks'][m]), id);
    if (m === 2 && storm(s)) run('rest');
    if (!remaining(s, j.id)) run('camp-rest');
    if (!allowed(s, j) && has(s, id)) return;
    assert.ok(allowed(s, j), id);
    s = complete({ ...s, map: m }, j);
    assert.ok(Object.values(s.bag).every((n) => n >= 0));
  };
  for (const j of jobs) if (!has(s, j.id)) run(j.id);
  assert.equal(s.done.length, jobs.length);
  assert.ok(s.done.length > 80);
});
test('Breakwater and roof protect a settlement in a typhoon', () => {
  const s = { ...start(), day: 4, climate: 0, bag: { wood: 3 }, done: ['bed'] };
  const v = complete(s, by('rest'));
  assert.ok(storm(v));
  assert.equal(v.bag.wood, 2);
  const safe = complete({ ...s, done: ['bed', 'roof', 'harbor'] }, by('rest'));
  assert.equal(safe.bag.wood, 3);
  assert.ok(!storm(safe));
  assert.equal(weather(3), 1);
});

test('Storm schedule is stable after loading and never blocks two consecutive days', () => {
  for (let seed = 0; seed < 512; seed++)
    for (let day = 1; day <= 100; day++) {
      if (weather(day, seed) === 2) assert.notEqual(weather(day + 1, seed), 2);
    }
});
import { assignment, pathTo, subjects, levels } from './islandMath.ts';
import { calendar, chapters } from './islandCalendar.ts';
test('150 expansion stages and their dependencies are valid', () => {
  const stages = jobs.filter((j) => j.id.startsWith('exp-'));
  assert.equal(new Set(stages.map((j) => j.name)).size, 100);
  assert.equal(jobs.filter((j) => j.trial !== undefined).length, 50);
  for (const j of jobs) {
    assert.ok(spots[j.spot]);
    for (const n of j.needs) assert.ok(by(n));
    for (const k of [...Object.keys(j.gain), ...Object.keys(j.cost)])
      assert.ok(items[k]);
  }
});
test('Calendar reads local dates across year boundaries', () => {
  assert.equal(calendar(new Date(2026, 6, 4)).holiday, 'flag');
  assert.equal(calendar(new Date(2026, 9, 1)).holiday, '');
  assert.equal(calendar(new Date(2026, 6, 4)).season, 1);
  assert.equal(calendar(new Date(2026, 11, 25)).holiday, 'snow');
  assert.equal(calendar(new Date(2027, 0, 1)).holiday, 'newYear');
  assert.deepEqual(
    [2, 5, 8, 11].map((m) => calendar(new Date(2027, m, 1)).season),
    [0, 1, 2, 3],
  );
});
test('Unlimited actions and voluntary rest', () => {
  let s = complete(start(), by('bottle'));
  for (let i = 0; i < 70; i++) s = complete(s, by('flint'));
  assert.equal(s.day, 1);
  assert.equal(s.bag.rock, 350);
  assert.equal(complete({ ...s, done: [...s.done, 'bed'] }, by('rest')).day, 2);
});
test('Only Precal and the calculus courses are available', () => {
  assert.equal(subjects(en).length, 3);
  assert.deepEqual(levels(en), ['Easy', 'Medium', 'Hard']);
  assert.equal(assignment({ ...start(), subjects: [0, 2], right: 3 }, 0), 2);
});
test('Main quest navigation reaches each chapter without seeded inventory', () => {
  let s = { ...start(), climate: 0 };
  for (const [id] of chapters((e) => e)) {
    for (let i = 0; i < 500 && !has(s, id); i++) {
      const j = pathTo(
        id,
        jobs,
        jobs.filter((x) => allowed(s, x)),
        s,
      );
      assert.ok(j, id);
      assert.ok(afford(s, j), id + ' ' + j.id);
      s = complete(s, j);
    }
    assert.ok(has(s, id), id);
  }
});

import { designs, stamp, place, names } from './islandDecor.ts';
test('100 distinct decorations draw and place without changing gameplay', () => {
  assert.equal(new Set(designs.map((rows) => rows.join('/'))).size, 100);
  assert.equal(new Set(names((e) => e)).size, 100);
  for (let id = 0; id < 100; id++) {
    let pixels = 0;
    stamp(
      (x, y, w, h, n) => {
        assert.ok(n >= 0 && n <= 30);
        pixels++;
      },
      id,
      0,
      0,
    );
    assert.ok(pixels > 4);
  }
  const first = place([], 6, 0, 15, 20);
  assert.equal(place(first, 7, 0, 18, 21), first);
  const second = place(first, 8, 1, 15, 20);
  assert.equal(second.length, 2);
  assert.deepEqual(place(second, -1, 1, 15, 16), first);
  assert.equal(place(first, -1, 0, 15, 19).length, 0);
});
test('Course, difficulty and appearance carry through tasks and a new day', () => {
  const s = {
    ...start(),
    subjects: [1, 5],
    difficulty: 2,
    style: { hero: 'Kai' },
    done: ['bed'],
  };
  const next = complete(complete(s, by('bottle')), by('rest'));
  assert.equal(next.day, 2);
  assert.equal(next.style.hero, 'Kai');
  assert.deepEqual(next.subjects, [1, 5]);
  assert.equal(next.difficulty, 2);
});
import {
  available,
  islandBank,
  deal,
  courseUnits,
  readCards,
} from './islandBank.ts';
import { coastline, coastalStep } from '../components/islandLandscape.ts';
import { extent } from './islandLayout.ts';
test('All 400 existing practice cards retain unique references, answers and explanations across tiers', () => {
  const bank = islandBank(en),
    zh = islandBank((e, z) => z);
  assert.equal(bank.length, 400);
  assert.equal(new Set(bank.map((q) => q.id)).size, 400);
  for (const [i, q] of bank.entries()) {
    assert.equal(zh[i].id, q.id);
    assert.ok(q.solution && zh[i].solution);
    assert.ok(q.id.startsWith('https://openstax.org/'));
    assert.ok(q.choices[q.correct]);
    assert.equal(q.correct, zh[i].correct);
    assert.equal(q.choices.length, new Set(q.choices).size);
  }
  for (let level = 0; level < 3; level++)
    for (let unit = 1; unit <= 4; unit++) {
      assert.ok(available(bank, { 0: [unit] }, level));
      assert.equal(deal(bank, 0, [unit], level, 341).unit, unit);
    }
  assert.equal(available(bank, { 1: [1] }, 0), false);
  assert.deepEqual(
    courseUnits(en).map((a) => a.length),
    [4, 8, 10],
  );
});
test('Unpublished or incomplete imports never substitute a generated question', () => {
  const card = { ...islandBank(en)[0], course: 'AB', unit: 9 };
  assert.throws(() => readCards([card]));
  assert.throws(() => readCards([{ ...card, course: 'BC', solution: '' }]));
  assert.equal(readCards([{ ...card, course: 'BC' }])[0].unit, 9);
});
test('Daily foraging is limited, variable, stable on reload and restored next dawn', () => {
  let s = complete({ ...start(), climate: 0 }, by('bottle'));
  const qty = [];
  for (let day = 1; day <= 8; day++) {
    const n = limit(s, 'shell');
    assert.ok(n === 1 || n === 2);
    for (let k = 0; k < n; k++) {
      const shell = fieldJobs(s, [by('shell')])[0];
      qty.push(shell.gain.shell);
      assert.deepEqual(
        shell,
        fieldJobs(JSON.parse(JSON.stringify(s)), [by('shell')])[0],
      );
      s = complete(s, shell);
    }
    assert.equal(remaining(s, 'shell'), 0);
    assert.equal(complete(s, by('shell')), s);
    s = timed(s, 1440);
    assert.equal(s.day, day + 1);
    assert.equal(s.minutes, 360);
    assert.ok(remaining(s, 'shell') > 0);
  }
  assert.ok(new Set(qty).size >= 3);
});
test('Quest rolls are stable, mixed, frequent and do not affect the opening bottle', () => {
  let n = 0;
  for (let i = 0; i < 100; i++) {
    const s = { ...start(), climate: i };
    const [q, b] = fieldJobs(s, [by('house'), by('bottle')]);
    if (q.topic >= 0) n++;
    assert.equal(b.topic, 0);
  }
  assert.equal(n, 78);
});
test('The main quest works with daily caps, timed jobs, fog gates and alternate trees', () => {
  for (let climate = 0; climate < 12; climate++) {
    let s = { ...start(), climate };
    for (const [id] of chapters(en))
      for (let n = 0; n <= 150 && !has(s, id); n++) {
        assert.ok(n < 150, id);
        const all = fieldJobs(s, jobs);
        const j = pathTo(
          id,
          all,
          all.filter((q) => allowed(s, q)),
          s,
        );
        assert.ok(j && afford(s, j), id);
        s = complete(s, j);
      }
    assert.ok(has(s, 'cable'));
    assert.ok(has(s, 'festival'));
    assert.equal(
      new Set(
        [0, 1, 2].map(
          (timber) => fieldJobs({ ...s, timber }, [by('chop')])[0].spot,
        ),
      ).size,
      3,
    );
  }
});
test('Action and cable endpoints are on land at each stage of expansion', () => {
  for (let i = 0; i < 5; i++)
    for (const [k, a] of Object.entries(spots)) {
      if (
        a.map !== 0 ||
        ['north', 'west', 'east', 'south'].slice(i).includes(k)
      )
        continue;
      const [lo, hi] = coastline(
        a.y + 1,
        extent.top[i >= 1 ? 1 : 0],
        extent.bottom[i >= 4 ? 1 : 0],
        extent.left[i >= 2 ? 1 : 0],
        extent.right[i >= 3 ? 1 : 0],
      );
      assert.ok(
        a.x - 15 >= lo + 3 && a.x <= hi - 3,
        k + ' ' + i + ' ' + lo + ' ' + hi,
      );
    }
});

test('Selected units alternate before the next question in a unit', () => {
  const bank = islandBank(en);
  const five = Array.from({ length: 5 }, (_, i) =>
    deal(bank, 0, [1, 3, 4], 2, i),
  );
  assert.deepEqual(
    five.map((q) => q.unit),
    [1, 3, 4, 1, 3],
  );
  assert.equal(new Set(five.map((q) => q.id)).size, 5);
});
test('Following both steep shores respects walking speed', () => {
  const [top, bottom] = [extent.top[1], extent.bottom[1]];
  const limits = (y) =>
    coastline(y, top, bottom, extent.left[1], extent.right[1]);
  for (const dir of [0, 1]) {
    let p = { x: limits(top + 26)[dir], y: top + 26 };
    for (let i = 0; i < 9000 && p.y < bottom - 8; i++) {
      const next = coastalStep(p, 0, 2, limits);
      assert.ok(Math.hypot(next.x - p.x, next.y - p.y) <= 2.001);
      assert.ok(next.y > p.y);
      p = next;
    }
    assert.ok(p.y >= bottom - 8);
  }
});

import {
  orientation,
  behavior,
  explorer,
  actorScale,
  still,
} from '../components/islandWalker.ts';
import {
  freshSnow,
  tread,
  depth,
  settleSnow,
  clearDrift,
  material,
  Tracks,
  cell,
} from '../components/islandTracks.ts';
import { daylight } from '../components/islandLife.ts';
import { fauna, visitors } from '../components/islandVisitors.ts';
test('Explorer faces the dominant axis, retaining facing when stationary or near a diagonal', () => {
  assert.equal(orientation(0, 1, 'side'), 'down');
  assert.equal(orientation(0, -1, 'side'), 'up');
  assert.equal(orientation(-1, 0, 'up'), 'side');
  assert.equal(orientation(1, 1, 'down'), 'down');
  assert.equal(orientation(1, 1, 'side'), 'side');
  assert.equal(orientation(0, 0, 'up'), 'up');
});
test('Standing and walking stay below half a mature pine in every outfit and direction', () => {
  for (const face of ['up', 'down', 'side']) {
    for (const wearHat of [false, true]) {
      for (let step = -1; step < 8; step++) {
        let top = Infinity,
          bottom = -Infinity;
        explorer(
          (_, y, w, h) => {
            top = Math.min(top, y);
            bottom = Math.max(bottom, y + h);
          },
          { ...still, face, step },
          { wearHat },
          wearHat,
          wearHat,
        );
        const height = Math.round((bottom - top) * actorScale);
        // Drawn 1:1 (no resampling), a person is about as tall as the
        // farmhouse door (25) and still under half a mature pine (~93).
        assert.ok(
          height >= 22 && height <= 25,
          JSON.stringify({ face, step, wearHat, height }),
        );
      }
    }
  }
});
test('All three drawn angles have distinct silhouettes and alternating contacts', () => {
  const renders = new Set();
  for (const face of ['up', 'down', 'side']) {
    const strides = new Set();
    for (const step of [-1, 0, 1, 2, 3, 4, 5, 6, 7]) {
      const pixels = [];
      explorer(
        (...args) => {
          assert.ok(args.every(Number.isFinite));
          pixels.push(args);
        },
        { ...still, face, step },
        {},
        false,
        false,
      );
      const key = JSON.stringify(pixels);
      strides.add(key);
      if (step === -1) renders.add(key);
    }
    assert.ok(strides.size >= 6, face);
  }
  assert.equal(renders.size, 3);
});
test('Winter breath, delayed shivering in a coat, shelter, motion and warm weather', () => {
  const chilly = { ...still, cold: true, idle: 7.3 };
  assert.ok(behavior({ ...chilly, idle: 2.1 }, false).breath < 0.2);
  assert.ok(behavior(chilly, false).shiver);
  assert.ok(!behavior(chilly, true).shiver);
  assert.ok(behavior({ ...chilly, idle: 14.2 }, true).shiver);
  for (const opt of [
    { step: 0 },
    { riding: true },
    { sheltered: true },
    { cold: false },
    { reduced: true },
  ]) {
    const b = behavior({ ...chilly, ...opt }, false);
    assert.ok(!b.shiver);
    assert.equal(b.breath, 10);
  }
  assert.ok(behavior({ ...still, idle: 10, hot: true }, false).wipe);
  assert.ok(behavior({ ...still, idle: 11, night: true }, false).yawn);
});
test('Powder deepens off the path, compacts per cell and refills more slowly after repeated traffic', () => {
  const snow = freshSnow(),
    before = depth(snow, 100, 50);
  settleSnow(snow, 95);
  assert.ok(depth(snow, 100, 50) > before);
  tread(snow, 100, 50);
  for (let i = 0; i < 4; i++) tread(snow, 130, 50);
  assert.equal(depth(snow, 100, 50), 0);
  const restored = JSON.parse(JSON.stringify(snow));
  settleSnow(restored, 25);
  assert.ok(depth(restored, 100, 50) > depth(restored, 130, 50));
  assert.ok(depth(restored, 130, 50) < depth(restored, 150, 50));
  settleSnow(restored, 105);
  assert.equal(Object.keys(restored.marks).length, 0);
  assert.equal(depth(restored, 130, 50), 1);
});
test('Clearing one seasonal site leaves all other banks intact, including across the origin', () => {
  const s = freshSnow();
  settleSnow(s, 180);
  clearDrift(s, 3);
  assert.equal(depth(s, 337, 52), 0);
  assert.equal(depth(s, 132, 126), 1);
  assert.notEqual(cell(-1, -1), cell(0, 0));
  for (let i = 0; i < 3000; i++)
    tread(s, (i % 100) * 9, Math.floor(i / 100) * 9);
  settleSnow(s, 6);
  assert.ok(Object.keys(s.marks).length <= 1024);
});
test('Footfalls are distance driven and independent of frame granularity', () => {
  const snapshots = [1, 3, 9].map((d) => {
    const tracks = new Tracks(),
      s = freshSnow();
    for (let x = 0; x < 180; x += d)
      tracks.update(180 + x, 144, d, 0, 3, false, false, 9, s);
    assert.equal(tracks.prints.length, 21);
    for (let i = 1; i < tracks.prints.length; i++)
      assert.notEqual(tracks.prints[i - 1].side, tracks.prints[i].side);
    return tracks.prints;
  });
  assert.deepEqual(snapshots[0], snapshots[2]);
  assert.deepEqual(snapshots[0], snapshots[1]);
});
test('Surface effects distinguish ice, water, both bridges, pier, sand, mud and high ground', () => {
  assert.equal(material(114, 185, true, false), 'ice');
  assert.equal(material(114, 185, false, false), 'water');
  for (const y of [123, -190])
    assert.equal(
      material(36 + 27 * Math.sin((y + 259) / 57), y, false, false),
      'wood',
    );
  assert.equal(material(370, 260, false, true), 'wood');
  assert.equal(material(370, 260, false, false), 'sand');
  assert.equal(material(546, 248, true, true), 'mud');
  assert.equal(material(224, -370, false, false), 'stone');
});
test('Winter dusk arrives earlier, shadows reverse and sunset fades continuously', () => {
  assert.ok(daylight(1040, 3).dark > daylight(1040, 1).dark);
  assert.ok(daylight(360, 0).shadow > 0 && daylight(1050, 0).shadow < 0);
  assert.equal(daylight(720, 0).warm, 0);
  assert.equal(daylight(1300, 0).dark, 1);
});
test('Wildlife reacts to the player, settles again and respects quiet mode', () => {
  const list = visitors(),
    bird = list[0],
    area = { x: 0, y: 0, w: 550, h: 315 },
    air = {
      season: 1,
      t: 10,
      weather: 0,
      minute: 390,
      animals: true,
      motion: true,
    };
  const paint = () => {},
    ctx = { save() {}, restore() {}, translate() {}, scale() {} };
  fauna(paint, ctx, { x: bird.x0 - 10, y: bird.y0 }, air, list, area, false);
  assert.equal(bird.start, 10);
  fauna(paint, ctx, { x: 0, y: 0 }, { ...air, t: 11 }, list, area, false);
  assert.ok(bird.x > bird.x0 + 30);
  fauna(paint, ctx, { x: 0, y: 0 }, { ...air, t: 17 }, list, area, false);
  assert.ok(Math.abs(bird.x - bird.x0) < 7);
  fauna(
    () => assert.fail('wildlife disabled'),
    ctx,
    { x: 0, y: 0 },
    { ...air, animals: false },
    list,
    area,
    false,
  );
});

test('Island shows the positive inverse branch for OpenStax 3.8 #11 in every reused option', () => {
  const cards = islandBank(en).filter((q) =>
    q.choices.some((s) => s.includes('\\sqrt{9-x}')),
  );
  assert.equal(cards.length, 4);
  for (const card of cards)
    assert.ok(card.choices.includes('\\(f^{-1}(x)=\\sqrt{9-x}\\)'));
  const q = cards.find((card) => card.source.endsWith('#11'));
  assert.equal(q.choices[q.correct], '\\(f^{-1}(x)=\\sqrt{9-x}\\)');
  assert.ok(q.solution.includes('y\\ge0') && q.solution.includes('x\\le9'));
});

import {
  markAnswer,
  progress,
  loadIsland,
  combined,
} from './islandProgress.ts';
import { answeredCards } from './islandBank.ts';
import { formula } from './islandWording.ts';

test('Game migration merges AB and BC without losing multi-unit choices', () => {
  assert.deepEqual(combined({ 0: [2], 1: [2, 1], 2: [1, 9, 10] }), {
    0: [2],
    1: [1, 2, 9, 10],
  });
});
test('A saved dawn preserves the player, choices and visual state', () => {
  const data = {
    ...start(),
    units: { 1: [1, 8] },
    difficulty: 0,
    playerPos: { x: 101, y: 178 },
    intro: true,
    snow: { age: 34, marks: { 17: [4, 2] } },
  };
  const restored = loadIsland(JSON.stringify(timed(data, 1440)));
  assert.equal(restored.minutes, 360);
  assert.equal(restored.day, 2);
  assert.deepEqual(restored.snow, data.snow);
  assert.deepEqual(restored.playerPos, data.playerPos);
  assert.deepEqual(restored.subjects, [1]);
});
test('Reject damage before opening a save in the live scene', () => {
  const data = { ...start(), units: { 0: [1] }, difficulty: 0 };
  for (const invalid of [
    { map: 4 },
    { units: { 0: [5] } },
    { snow: { marks: [] } },
    { style: { hero: {} } },
    { page: 6 },
    { review: [null] },
    { playerPos: { x: null, y: 23 } },
    { record: { q: { seen: 1, right: 2 } } },
  ])
    assert.throws(() => loadIsland(JSON.stringify({ ...data, ...invalid })));
  assert.throws(() => loadIsland('{'));
});
test('Study desk aggregates individual attempts without changing story inventory', () => {
  const s = start(),
    q = islandBank(en)[0];
  s.record = markAnswer(s, q, false);
  assert.equal(progress(s, [q]).weak, q.skill);
  for (let i = 0; i < 4; i++) s.record = markAnswer(s, q, true);
  const state = progress(s, [q]);
  assert.equal(state.seen, 5);
  assert.equal(state.right, 4);
  assert.equal(state.mastered, 1);
  assert.deepEqual(s.bag, {});
  assert.deepEqual(s.done, []);
});
test('Website review adapter retains option IDs and excludes unanswered, out-of-scope, duplicate and image questions', () => {
  const q = {
    version_id: 'v',
    difficulty: 'easy',
    topic: { code: '1.5' },
    options: [
      { id: 'b', text: 'B' },
      { id: 'a', text: 'A' },
    ],
    stem: 's',
    attempt: { solution: 'solution', correct_option_id: 'a' },
  };
  const cards = answeredCards(
    [
      q,
      q,
      { ...q, version_id: 'old' },
      { ...q, version_id: 'fig', requires_figure: true },
      { ...q, version_id: 'next', attempt: null },
    ],
    ['v', 'fig', 'next'],
  );
  assert.equal(cards.length, 1);
  assert.equal(cards[0].correct, 1);
  assert.equal(cards[0].level, 0);
  assert.ok(!JSON.stringify(cards).includes('correct_option_id'));
});
test('Chinese game prompts and options avoid untranslated source prose', () => {
  const zh = islandBank((_, z) => z);
  for (const q of zh) {
    assert.ok(/[\u4e00-\u9fa5]/.test(q.stem));
    for (const text of [q.stem, ...q.choices, q.solution])
      assert.doesNotMatch(
        text.replace(/\\\([\s\S]*?\\\)/g, ''),
        /\b(?:domain|inverse|there|solutions?|graph|evaluate|given|only|vertical|asymptote|multiplicity|equal|endpoints|foci|and|the)\b/i,
      );
    assert.ok(formula(q.formulaKey), q.formulaKey);
  }
});

import { cacheJobs, caches } from './islandProgress.ts';
test('Each hidden chest follows its own beacon and the prize can only be retrieved once', () => {
  let s = start();
  assert.equal(cacheJobs(s, en).length, 0);
  for (const c of caches) {
    s.done.push(c.requires);
    const jobs = cacheJobs(s, en);
    assert.equal(jobs.length, 1);
    s = complete(s, jobs[0]);
    assert.equal(s.bag[c.prize], 1);
    assert.equal(cacheJobs(s, en).length, 0);
  }
});

import { hopFrame, surfLine, shower } from '../components/islandCoast.ts';
import {
  levelAt,
  edge,
  CLIFF,
  passable,
  standable,
  climb,
  stairs as plateauStairs,
} from './islandSeasons.ts';
import { verifyStep } from './islandGuide.ts';
import { liveDeck } from './islandBank.ts';
import { reefQuest } from './islandProgress.ts';
test('Plateaus are walled, and the steps climb each tier', () => {
  for (const st of plateauStairs) {
    assert.equal(levelAt(st.foot.x, st.foot.y), st.tier);
    assert.equal(levelAt(st.top.x, st.top.y), st.tier + 1);
    let at = { ...st.foot };
    for (let v = st.foot.y - 1; v >= st.top.y; v--) {
      const next = { x: st.x, y: v };
      assert.ok(passable(at, next), `steps ${st.x} at ${v}`);
      at = next;
    }
    for (const u of [st.x - 40, st.x + 40]) {
      if (edge(st.tier, u) !== edge(st.tier, st.x)) continue;
      let q = { x: u, y: st.foot.y },
        blocked = false;
      for (let v = q.y - 1; v > st.top.y - 4 && !blocked; v--) {
        const next = { x: u, y: v };
        if (passable(q, next)) q = next;
        else blocked = true;
      }
      assert.ok(blocked, `tier ${st.tier} climbable at ${u}`);
    }
    assert.ok(!standable(st.x + 40, edge(st.tier, st.x) + CLIFF / 2));
  }
  const below = { x: 224, y: -300 },
    up = { x: 224, y: -500 },
    summit = { x: 400, y: -800 };
  assert.equal(climb(below, up).length, 2);
  assert.equal(climb(below, summit).length, 4);
  assert.deepEqual(climb(up, below).reverse(), climb(below, up));
});
test('Tide contours track reclamation without abrupt height jumps', () => {
  const [low, high] = extent.bottom;
  for (let x = extent.left[1]; x < extent.right[1]; x++) {
    assert.ok(Math.abs(surfLine(x + 1, low) - surfLine(x, low)) < 1);
    assert.ok(
      Math.abs(surfLine(x, high) - surfLine(x, low) - (high - low)) < 0.01,
    );
  }
});
test('Four reward patterns have distinct trajectories and colors', () => {
  const shapes = new Set(
    [0, 1, 2, 3].map((i) => {
      const a = [];
      shower((...q) => a.push(q), { x: 10, y: 20 }, 0.55, i);
      return JSON.stringify(a);
    }),
  );
  assert.equal(shapes.size, 4);
});
test('Turtle side story unlocks in order and has no main-line cost', () => {
  let state = start();
  const jobs = reefQuest(en);
  assert.ok(jobs.every((j) => !by(j.id) && !allowed(state, j)));
  state = complete(state, by('bottle'));
  for (const j of jobs) {
    assert.ok(allowed(state, j));
    assert.ok(afford(state, j));
    state = complete(state, j);
  }
  assert.equal(state.bag.pearl, 1);
});
test('Each local skill has a checking strategy in both languages', () => {
  for (const q of islandBank(en)) {
    assert.notEqual(verifyStep(q.formulaKey, en), verifyStep('', en));
    assert.match(
      verifyStep(q.formulaKey, (e, z) => z),
      /[\u4e00-\u9fa5]/,
    );
  }
});
test('Official catalog refresh, per-unit requests, deduplication and delayed grading', async () => {
  const log = [];
  let total = 12;
  const rpc = async (action, args) => {
    log.push({ action, args });
    if (action === 'catalog') return { counts: { 1: total, 9: 6, 10: 0 } };
    if (action === 'next')
      return {
        status: 'ok',
        topic: '1.4 · Test',
        unit: 1,
        tier: 1,
        stem: 'stem',
        opts: ['a', 'b', 'c', 'd'],
        issue_id: 'one',
      };
    return {
      status: 'ok',
      selected_index: 1,
      correct_index: 2,
      explanation: 'solution',
    };
  };
  const deck = await liveDeck(rpc);
  assert.equal(deck.length, 6);
  assert.equal(log.length, 1);
  const slot = deck[1].live;
  const [a, b] = await Promise.all([slot.draw(), slot.draw()]);
  assert.equal(a, b);
  assert.equal(log.length, 2);
  assert.equal(log[1].args.tier, 2);
  assert.equal(a.level, 0);
  assert.equal(a.correct, -1);
  assert.equal(a.solution, '');
  await assert.rejects(a.judge(8));
  assert.deepEqual(await a.judge(1), {
    selected: 1,
    correct: 2,
    solution: 'solution',
  });
  await slot.draw();
  assert.equal(log.length, 4);
  total++;
  assert.equal((await liveDeck(rpc))[0].live.count, 13);
});
test('Unavailable live questions can be retried without a substitute', async () => {
  let attempt = 0;
  const [slot] = await liveDeck(async (action) =>
    action === 'catalog'
      ? { counts: { 1: 2 } }
      : (attempt++, { status: 'rate_limited' }),
  );
  await assert.rejects(slot.live.draw());
  await assert.rejects(slot.live.draw());
  assert.equal(attempt, 2);
});

import { bay } from '../components/islandCoast.ts';
test('Waves wrap around both sides of the southern cove and the reclaimed beach', () => {
  for (const bottom of [281, 422]) {
    const rim = bay(bottom, (y) => coastline(y, -784, bottom, -809, 1334));
    for (const x of [0, 75, 170, 300, 410, 530]) {
      assert.ok(Number.isFinite(rim(x)));
      assert.ok(
        new Set(Array.from({ length: 40 }, (_, i) => rim(x + i))).size >= 3,
      );
    }
  }
});

test('Every song is well formed, in range and fits its chords', async () => {
  const { songs, pickTrack, chord } = await import(
    '../components/islandSongs.ts'
  );
  assert.deepEqual(chord('C').notes, [55, 60, 64]);
  assert.deepEqual(chord('G').notes, [55, 59, 62]);
  assert.equal(chord('E').root, 40);
  for (const [name, song] of Object.entries(songs)) {
    assert.ok(song.bpm >= 56 && song.bpm <= 120, name + ' tempo');
    assert.ok(song.form.length >= 2, name + ' form');
    for (const id of song.form) {
      const sec = song.sections[id];
      assert.ok(sec, name + ' section ' + id);
      assert.equal(sec.lead.length, sec.chords.length * 8, name + ' bars');
      assert.ok(sec.lead.some(Boolean), name + ' has a tune');
      sec.lead.forEach((hit, i) => {
        if (!hit) return;
        assert.ok(hit.m >= 60 && hit.m <= 91, name + ' note ' + hit.m);
        assert.ok(i + hit.steps <= sec.lead.length, name + ' note overruns');
        // Notes on the beat belong to the bar's chord or the key's scale.
        if (i % 2 === 0 && hit.steps >= 4) {
          const pcs = sec.chords[Math.floor(i / 8)].map((n) => n % 12);
          assert.ok(pcs.includes(hit.m % 12), name + ' long note ' + i);
        }
      });
      for (const r of sec.roots) assert.ok(r >= 40 && r <= 51, name + ' bass');
    }
  }
  const at = (o) =>
    pickTrack({
      map: 0,
      minutes: 600,
      dusk: 1080,
      storm: false,
      season: 0,
      ...o,
    });
  assert.equal(at({}), 'spring');
  assert.equal(at({ season: 3 }), 'winter');
  assert.equal(at({ minutes: 1200 }), 'night');
  assert.equal(at({ storm: true }), 'night');
  assert.equal(at({ map: 2 }), 'sea');
  assert.equal(at({ map: 3 }), 'cave');
});
test('The spread-out first region keeps places apart, reachable and off the cliffs', async () => {
  const { moved, startRegion, riverX } = await import('./islandLayout.ts');
  const { faceAt: hillOf } = await import('./islandSeasons.ts');
  const first = Object.entries(spots).filter(
    ([id, a]) =>
      a.map === 0 &&
      a.x >= 16 &&
      a.x <= startRegion.east &&
      a.y >= startRegion.north &&
      a.y < 290 &&
      id !== 'timber0',
  );
  const together = new Set(['ren dock', 'dock ren', 'timber0 grove']);
  for (const id of Object.keys(moved)) {
    const a = spots[id];
    assert.deepEqual([a.x, a.y], moved[id].slice(2), id);
    assert.equal(hillOf(a.x, a.y), -1, id + ' sits on a plateau');
    assert.ok(a.x - riverX(a.y) > 40, id + ' is too close to the river');
    for (const [other, b] of first)
      if (other !== id && !together.has(id + ' ' + other))
        assert.ok(
          Math.hypot(a.x - b.x, a.y - b.y) >= 70,
          id + ' crowds ' + other,
        );
    // The new places do not lock work behind later regions.
    for (const j of jobs.filter((j) => j.spot === id))
      assert.ok(!j.needs.includes('study2'), j.id);
  }
});
test('Landmarks and ground finds stand clear of places, plateaus and water', async () => {
  const { landmarks, landmarkAt } = await import(
    '../components/islandLandmarks.ts'
  );
  const { forageSpots, forageToday, reachable } = await import(
    './islandForage.ts'
  );
  const { faceAt: hillOf } = await import('./islandSeasons.ts');
  const { riverX } = await import('./islandLayout.ts');
  const places = Object.values(spots).filter((a) => a.map === 0);
  assert.equal(new Set(landmarks.map((l) => l.id)).size, landmarks.length);
  for (const l of landmarks) {
    assert.equal(hillOf(l.x, l.y), -1, l.id);
    for (const a of places)
      assert.ok(
        Math.hypot(a.x - l.x, a.y - l.y) >= 50,
        l.id + ' near ' + a.name,
      );
    for (const [dx, dy] of l.solid)
      assert.equal(landmarkAt(l.x + dx, l.y + dy), l);
    assert.ok(l.name[1] && l.line[1] && l.name[0] && l.line[0]);
  }
  for (const [x, y, h] of forageSpots) {
    if (h === 'shore') continue;
    assert.equal(hillOf(x, y), -1, `${x},${y}`);
    assert.equal(landmarkAt(x, y), undefined, `${x},${y}`);
    if (y > -259 && y < 259)
      assert.ok(Math.abs(x - riverX(y)) > 18, `${x},${y} is in the river`);
    for (const a of places)
      assert.ok(Math.hypot(a.x - x, a.y - y) >= 24, `${x},${y} on ${a.name}`);
  }
  const fresh = { ...start(), done: ['bottle'], day: 3 };
  const today = forageToday(fresh, 0);
  assert.equal(today.length, 5);
  assert.deepEqual(forageToday(fresh, 0), today);
  assert.ok(today.every((f) => reachable(fresh, f.x, f.y)));
  assert.ok(today.every((f) => f.x >= 16 && f.x <= 700 && f.y >= -410));
  const picked = { ...fresh, forage: { day: 3, got: [today[0].i] } };
  assert.equal(forageToday(picked, 0).length, 4);
  // Yesterday's pickings do not hide today's finds.
  assert.equal(forageToday({ ...picked, day: 4 }, 0).length, 5);
  assert.ok(
    forageToday({ ...fresh, done: ['bottle', 'cable', 'study2'] }, 0).length ===
      9,
  );
  assert.ok(
    forageToday(fresh, 3).every((f) => !['flower', 'reed'].includes(f.item)),
  );
});
test('Saves keep the day’s finds and discovered landmarks', async () => {
  const { loadIsland } = await import('./islandProgress.ts');
  const base = { ...start(), units: { 0: [1] }, difficulty: 0 };
  const ok = loadIsland(
    JSON.stringify({
      ...base,
      forage: { day: 1, got: [2, 5] },
      found: ['oak'],
    }),
  );
  assert.deepEqual(ok.forage, { day: 1, got: [2, 5] });
  assert.deepEqual(ok.found, ['oak']);
  assert.throws(() =>
    loadIsland(JSON.stringify({ ...base, forage: { day: 1, got: ['x'] } })),
  );
  assert.throws(() => loadIsland(JSON.stringify({ ...base, found: [3] })));
});
test('Landmark activities: fish by season, hour and rain; daily limits; constellations', async () => {
  const A = await import('./islandActivities.ts');
  const { landmarks } = await import('../components/islandLandmarks.ts');
  // Every landmark has a daily rule, and something always bites by day.
  for (const l of landmarks) assert.ok(l.id in A.perDay, l.id);
  for (let season = 0; season < 4; season++) {
    assert.ok(A.biting(season, 600, false).length > 0, 'day ' + season);
    assert.ok(A.biting(season, 1380, false).length > 0, 'night ' + season);
    for (const roll of [0, 0.3, 0.7, 0.999])
      assert.ok(
        A.biting(season, 600, true).includes(A.hooked(season, 600, true, roll)),
      );
  }
  assert.ok(A.biting(3, 600, false).some((f) => f.id === 'icecod'));
  assert.ok(!A.biting(1, 600, false).some((f) => f.id === 'icecod'));
  assert.ok(A.biting(1, 600, true).some((f) => f.id === 'raincarp'));
  assert.ok(!A.biting(1, 600, false).some((f) => f.id === 'raincarp'));
  assert.ok(A.biting(0, 60, false).some((f) => f.id === 'catfish'));
  // Three casts a day at the jetty, reset the next day.
  let s = { ...start(), day: 4 };
  for (let i = 0; i < 3; i++) s = A.used(s, 'jetty');
  assert.equal(A.left(s, 'jetty'), 0);
  assert.equal(A.left({ ...s, day: 5 }, 'jetty'), 3);
  assert.equal(A.left(s, 'greenhouse'), 1);
  // Constellations are distinct and their stars sit inside the chart.
  assert.equal(
    new Set(A.constellations.map((c) => c.id)).size,
    A.constellations.length,
  );
  for (const c of A.constellations)
    for (const [x, y] of c.stars)
      assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, c.id);
  assert.equal(A.tonight(6).id, A.constellations[0].id);
});
test('Saves keep landmark visits, fish and constellations', async () => {
  const { loadIsland } = await import('./islandProgress.ts');
  const base = { ...start(), units: { 0: [1] }, difficulty: 0 };
  const ok = loadIsland(
    JSON.stringify({
      ...base,
      visits: { day: 2, ids: ['jetty', 'oak'] },
      fish: { trout: 2 },
      stars: ['sine'],
    }),
  );
  assert.deepEqual(ok.fish, { trout: 2 });
  assert.throws(() =>
    loadIsland(JSON.stringify({ ...base, fish: { trout: -1 } })),
  );
  assert.throws(() =>
    loadIsland(JSON.stringify({ ...base, visits: { day: 2, ids: [3] } })),
  );
});

// The farm field: tilling, sowing, watering, growth, seasons, crows.
import * as F from './islandFarm.ts';
const tt = (en) => en;
test('a parsnip grows only on watered nights and is ready after 4', () => {
  let f = F.give(F.emptyFarm(), 'seed:parsnip', 2);
  f = F.hoe(f, '0,0', tt).farm;
  f = F.sow(f, '0,0', 'parsnip', 1, 0, tt).farm;
  assert.equal(f.items['seed:parsnip'], 1);
  let day = 1;
  // A dry night: no growth.
  f = F.overnight(f, day, { day: ++day, season: 0, rain: false });
  assert.equal(f.plots['0,0'].age, 0);
  for (let i = 0; i < 4; i++) {
    f = F.water(f, '0,0', day, tt).farm;
    f = F.overnight(f, day, { day: ++day, season: 0, rain: false });
  }
  assert.ok(F.ripe(f.plots['0,0']));
  const out = F.harvest(f, '0,0', 0.9, tt);
  assert.equal(out.got, 'parsnip');
  assert.equal(out.farm.items.parsnip, 1);
  assert.ok(out.farm.plots['0,0'] && !out.farm.plots['0,0'].crop);
});
test('seeds only go in during their season; a new season withers crops', () => {
  let f = F.give(F.emptyFarm(), 'seed:parsnip', 1);
  f = F.hoe(f, '1,1', tt).farm;
  assert.ok(F.sow(f, '1,1', 'parsnip', 1, 3, tt).note);
  f = F.sow(f, '1,1', 'parsnip', 1, 0, tt).farm;
  f = { ...f, season: 0 };
  f = F.overnight(f, 1, { day: 2, season: 1, rain: true });
  assert.equal(f.plots['1,1'].dead, true);
  assert.equal(f.plots['1,1'].water, 2);
});
test('regrowing crops fruit again; shipped goods are paid overnight', () => {
  let f = F.give(F.emptyFarm(), 'seed:strawberry', 1);
  f = F.hoe(f, '2,0', tt).farm;
  f = F.sow(f, '2,0', 'strawberry', 1, 0, tt).farm;
  let day = 1;
  const grow = (n) => {
    for (let i = 0; i < n; i++) {
      f = F.water(f, '2,0', day, tt).farm;
      f = F.overnight(f, day, { day: ++day, season: 0, rain: false });
    }
  };
  grow(F.ripeAt(F.crop('strawberry')));
  f = F.harvest(f, '2,0', 0.9, tt).farm;
  assert.equal(F.ripe(f.plots['2,0']), false);
  grow(4);
  assert.equal(F.ripe(f.plots['2,0']), true);
  f = F.ship(f, 'strawberry', 1);
  const night = F.overnight(f, day, { day: day + 1, season: 0, rain: false });
  assert.equal(night.paid, F.price('strawberry'));
  assert.deepEqual(night.bin, {});
});
test('speed fertilizer shortens growth; one fertilizer per tile', () => {
  const k = F.crop('cauliflower') ?? F.crop('kale');
  assert.ok(
    F.ripeAt({ ...k, stages: F.stagesOf(k, 'growplus') }) < F.ripeAt(k),
  );
  let f = F.give(F.give(F.emptyFarm(), 'fert:basic', 2), 'fert:grow', 1);
  f = F.hoe(f, '0,1', tt).farm;
  f = F.fertilize(f, '0,1', 'basic', tt).farm;
  assert.ok(F.fertilize(f, '0,1', 'grow', tt).note);
});
test('scarecrows guard crops within 8 tiles from crows', () => {
  let f = F.give(F.emptyFarm(), 'scarecrow', 1);
  f = F.placeScarecrow(f, '5,3', tt).farm;
  assert.ok(F.guarded(f, '11,5'));
  assert.ok(F.guarded(f, '0,0'));
  assert.ok(!F.guarded(f, '14,0'));
  // Plenty of unguarded crops: some nights a crow eats one.
  let g = F.emptyFarm();
  for (let c = 0; c < 12; c++)
    for (let r = 0; r < 6; r++)
      g.plots[c + ',' + r] = { crop: 'parsnip', age: 0, sown: 0 };
  let eaten = 0;
  for (let d = 1; d < 40; d++)
    eaten += F.overnight(g, d, { day: d + 1, season: 0, rain: true }).crows;
  assert.ok(eaten > 0);
});
test('the night runs the farm and pays into the coin purse', () => {
  const s = {
    ...start(),
    farm: F.ship(F.give(F.emptyFarm(), 'parsnip', 3), 'parsnip', 3),
    season: 0,
    bag: { gold: 1 },
  };
  const n = timed(s, 1440);
  assert.equal(n.bag.gold, 1 + 3 * F.price('parsnip'));
  assert.deepEqual(n.farm.bin, {});
});

test('Lighthouses and the well paint only palette colours, at the right place', () => {
  for (const design of ['A', 'B', 'C']) {
    for (const parts of [
      { stairs: false, optic: false, lit: false, wall: false },
      { stairs: true, optic: true, lit: true, wall: true },
    ]) {
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity;
      const paint = (x, y, w, h, n) => {
        assert.ok([x, y, w, h].every(Number.isFinite));
        assert.ok(validColour(n), `${design} colour ${n}`);
        left = Math.min(left, x);
        right = Math.max(right, x + w);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + h);
      };
      lighthouseGround(paint, 0, 0, design, parts);
      lighthouse(paint, 0, 0, design, parts);
      if (parts.wall) terraceWall(paint, 0, 0, design);
      const S = LIGHT_SPEC[design];
      // Centred on its footing, no taller than its lamp and roof, and its
      // flagstone path runs no further than the knoll.
      assert.ok(Math.abs(left + right) < 16, `${design} centred`);
      // The steeper default view draws the knoll deeper on screen.
      assert.ok(top > -(S.lamp + 40) && bottom < 80, `${design} height`);
    }
  }
  const paint = (x, y, w, h, n) => assert.ok(validColour(n), `well ${n}`);
  well(paint, 0, 0, true, 0.5);
});

test('The lighthouse footprint is its drawn footing: a 2:1 ellipse', () => {
  for (const design of ['A', 'B', 'C']) {
    const S = LIGHT_SPEC[design];
    const solid = (x, y) =>
      lighthouseFootprint(0, 0, design, false).some(
        (f) => x >= f.x0 && x < f.x1 && y >= f.y0 && y < f.y1,
      );
    assert.ok(solid(0, 0));
    assert.ok(solid(S.plinth - 3, 0) && solid(-(S.plinth - 3), 0));
    // Half as deep as it is wide.
    assert.ok(solid(0, -(S.plinth - 3) * DEPTH + 1));
    assert.ok(!solid(0, -(S.plinth + 2) * DEPTH - 1));
    assert.ok(!solid(S.plinth + 2, 0));
    // With the terrace wall built, the front gap stays open for the path.
    const walled = lighthouseFootprint(0, 0, design, true);
    const R = S.plinth + 13;
    const at = (x, y) =>
      walled.some((f) => x >= f.x0 && x < f.x1 && y >= f.y0 && y < f.y1);
    assert.ok(!at(0, R * DEPTH), `${design} front gap`);
    assert.ok(at(R, 0) && at(-R, 0), `${design} wall sides`);
  }
});

test('Roof snow lies in drifts on the roof only, never in plain stripes', () => {
  const shapes = [
    {
      roof: 'gable',
      peak: -82,
      eave: -34,
      half: 58,
      chimney: { x: 28, y: -101 },
      gableWindow: { x: 20, y: -56 },
    },
    {
      roof: 'hip',
      peak: -76,
      eave: -40,
      half: 58,
      chimney: { x: -58, y: -93 },
      gableWindow: { x: -21, y: -57 },
    },
    {
      roof: 'front',
      peak: -114,
      eave: -72,
      half: 58,
      chimney: { x: 27, y: -118 },
      gableWindow: { x: 0, y: -96 },
    },
    // The solid-built farmhouses, each with its own roof mask.
    ...[
      [farmRoofA, -75, -33, 51],
      [farmRoofB, -75, -32, 49],
      [farmRoofC, -87, -38, 52],
    ].map(([mask, peak, eave, half]) => ({
      roof: 'kit',
      mask,
      peak,
      eave,
      half,
      chimney: { x: 0, y: -104 },
      gableWindow: { x: 0, y: 0 },
    })),
  ];
  for (const s of shapes) {
    const rows = new Map();
    let left = 0,
      right = 0;
    roofSnow(
      (x, y, w, h, n) => {
        assert.ok(validColour(n) || n === 34 || n === 35);
        assert.ok(
          x >= -s.half - 8 && x + w <= s.half + (s.mask ? 27 : 9),
          `${s.roof} inside`,
        );
        assert.ok(y >= Math.min(s.peak - 24, s.chimney.y) && y < s.eave + 8);
        if (h === 1 && n === 35) rows.set(y, (rows.get(y) ?? 0) + w);
        // Count snow either side of the house's middle.
        for (let i = x; i < x + w; i++) i < 0 ? left++ : right++;
      },
      0,
      0,
      s,
      0.8,
    );
    // Drifts: rows differ in how much snow they hold, and none is a full
    // unbroken stripe across the roof.
    const widths = [...rows.values()];
    assert.ok(widths.length > 6, s.roof);
    assert.ok(new Set(widths).size > widths.length / 3, `${s.roof} varied`);
    if (s.mask) {
      // A solid roof is wider than the house (it leans with depth): compare
      // each row with the roof's own width there; few rows are full.
      const full = [...rows].filter(([y, w]) => {
        let roof = 0;
        for (let x = -s.half - 8; x <= s.half + 26; x++)
          if (s.mask(x, y) >= 0) roof++;
        return w >= roof;
      });
      assert.ok(full.length < rows.size / 3, `${s.roof} not stripes`);
    } else
      assert.ok(Math.max(...widths) < s.half * 2, `${s.roof} not a stripe`);
    // Snow lies on both halves of the roof (runs left of the middle start
    // at a negative x and were once dropped).
    assert.ok(left > (left + right) * 0.2, `${s.roof} snow on the left`);
  }
});
