import test from 'node:test';
import assert from 'node:assert/strict';
import {
  world,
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
    (j) => j.motion && !j.id.startsWith('study') && !j.id.includes('-'),
  );
  assert.equal(jobs.length, 368);
  assert.equal(life.length, 100);
  assert.equal(new Set(jobs.map((j) => j.id)).size, 368);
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
test('Bottle persists once and a locked island activity spends nothing', () => {
  const after = complete(start(), by('bottle'));
  assert.equal(after.bag.bottle, 1);
  assert.equal(complete(after, by('bottle')), after);
  assert.equal(complete(after, by('fetch')), after);
  const dog = { ...after, done: [...after.done, 'kennel'], bag: { stick: 1 } };
  assert.deepEqual(complete(dog, by('fetch')).bag, { stick: 2, rock: 1 });
});
test('Every action changes the character pose and uses valid palette indices', () => {
  let pixels = [];
  const paint = (...args) => {
    assert.ok(args.every(Number.isFinite));
    assert.ok(args[4] >= 0 && args[4] < 31);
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
    assert.ok(allowed(s, j));
    assert.ok(allowed(complete(s, j), j));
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
import katex from 'katex';
import { lesson } from './islandLessons.ts';
import { question } from './islandQuestions.ts';
test('All 168 island formulas and worked steps render with four answer choices', () => {
  for (let course = 0; course < 3; course++)
    for (let topic = 0; topic < 7; topic++)
      for (let seed = 0; seed < 8; seed++) {
        const { problem, step, hint } = lesson((en) => en, course, topic, seed);
        const q = question(course, topic, seed);
        assert.ok(hint.length > 10);
        assert.ok(q.options.includes(q.answer));
        for (const tex of [problem, step]) {
          assert.doesNotMatch(tex, /undefined|NaN/);
          assert.ok(katex.renderToString(tex, { throwOnError: true }));
        }
      }
});
import { exercise, assignment, pathTo } from './islandMath.ts';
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
  for (let i = 0; i < 70; i++) s = complete(s, by('branch'));
  assert.equal(s.day, 1);
  assert.equal(s.bag.stick, 280);
  assert.equal(complete({ ...s, done: [...s.done, 'bed'] }, by('rest')).day, 2);
});
test('Six subjects and three levels produce four distinct options and render', () => {
  for (let course = 0; course < 6; course++)
    for (let level = 0; level < 3; level++)
      for (let topic = 0; topic < 7; topic++)
        for (let seed = 0; seed < 24; seed++) {
          const q = exercise((e) => e, course, topic, seed, level);
          assert.equal(new Set(q.options).size, 4);
          assert.ok(q.options.includes(q.answer) && Number.isFinite(q.answer));
          assert.equal(Boolean(q.transform), level === 2);
          for (const f of [q.problem, q.step, q.transform])
            katex.renderToString(f, { throwOnError: true, strict: false });
        }
  assert.equal(assignment({ ...start(), subjects: [1, 4], right: 3 }, 1), 4);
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

for (let c = 0; c < 3; c++)
  test('Course ' + c + ' has four distinct options per task', () => {
    for (let topic = 0; topic < 7; topic++)
      for (let seed = 0; seed < 80; seed++) {
        const q = question(c, topic, seed);
        assert.equal(new Set(q.options).size, 4);
        assert.ok(q.options.includes(q.answer));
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
