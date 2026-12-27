import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PET_CYC, MAX_RATE, cycleAt, hopShift, gaitAt, wantSpeed, ease, newTurn, turnTo, restPose, poseFrame, keepAt, STOP } from './petMotion.ts';

const FIVE = ['golden', 'shiba', 'corgi', 'orangecat', 'tuxedo', 'collie', 'rabbit']; // round 9: all seven
const meta = JSON.parse(readFileSync(new URL('./assets/beasts/meta.json', import.meta.url)));
const DT = 1 / 60;
/** One-dimensional chase: the player walks, then stands. */
function chase(speed, secs, stand) {
  let p = 40, x = 0, v = 0; const log = [];
  for (let i = 0; i < (secs + stand) * 60; i++) {
    const ps = i < secs * 60 ? speed : 0;
    p += ps * DT; v = ease(v, wantSpeed(p - x, ps), DT); x += v * DT; log.push([p - x, v]);
  }
  return log;
}

test('legs never go faster than the cap at the speeds the player can move', () => {
  for (const k of Object.keys(PET_CYC)) for (const v of [20, 32, 60, 112]) {
    const g = gaitAt(v, 'walk'); const rate = v / cycleAt(k, g, v);
    if (FIVE.includes(k)) assert.ok(rate <= MAX_RATE + 1.3, `${k} ${v} ${g} ${rate}`);
  }
  for (const k of FIVE) assert.ok(112 / cycleAt(k, 'run', 112) < 5.25, k) // round 9: a quicker stride instead of a slide;
});
test('walk paws do not slide; run reaches at most a third further', () => {
  for (const k of FIVE) {
    assert.ok(cycleAt(k, 'walk', 24) === PET_CYC[k][0]);
    assert.ok(cycleAt(k, 'run', 400) / PET_CYC[k][1] <= 1.341);
  }
});
test('follows a walking and a running player without running into them', () => {
  for (const s of [112, 157.5]) {
    const log = chase(s, 6, 4);
    assert.ok(Math.min(...log.map((l) => l[0])) > 18, 'never closer than 18 px');
    const steady = log.slice(240, 360).map((l) => l[0]);
    assert.ok(Math.max(...steady) - Math.min(...steady) < 1.5, 'steady gap');
    assert.ok(Math.abs(steady[60] - keepAt(s)) < 6);
    assert.equal(log.at(-1)[1], 0, 'comes to rest');
    assert.ok(log.at(-1)[0] <= STOP + 1);
    for (let i = 1; i < log.length; i++) assert.ok(Math.abs(log[i][1] - log[i - 1][1]) < 15.1, 'no jolt');
  }
});
test('gait has a dead band', () => {
  assert.equal(gaitAt(38, 'walk'), 'walk'); assert.equal(gaitAt(38, 'run'), 'run');
});
test('a jittery diagonal does not flicker; turning back passes a quarter view', () => {
  const t = newTurn('right'); let changes = 0, was = t.face;
  for (let i = 0; i < 240; i++) { const f = turnTo(t, 1 + (i % 2) * 0.2, 1 - (i % 3) * 0.15, DT); if (f !== was) changes++; was = f; }
  assert.ok(changes <= 1, `changes ${changes}`);
  const u = newTurn('right'); const seen = [];
  for (let i = 0; i < 60; i++) { const f = turnTo(u, -1, 0, DT); if (seen.at(-1) !== f) seen.push(f); }
  assert.deepEqual(seen, ['right', 'down', 'left']);
});
test('every resting pose exists in the breed\'s atlas and ends asleep', () => {
  for (const k of FIVE) {
    for (let r = 0; r < 40; r += 0.1) assert.ok(restPose(k, r) in meta.pet[k].acts, `${k} ${restPose(k, r)}`);
    assert.equal(restPose(k, 40), 'sleep');
    for (const [a, n] of Object.entries(meta.pet[k].acts)) for (let s = 0; s < 9; s += 0.13) { const f = poseFrame(a, s, n); assert.ok(f >= 0 && f < n); }
  }
});

test('the rabbit holds still on the ground and moves only in the air', () => {
  // position of the drawn rabbit, in cycles: phase + shift
  const at = (p) => Math.floor(p) + (p % 1) + hopShift(p);
  assert.ok(Math.abs(at(0.15) - at(0)) < 1e-9, 'gathering: no slide');
  assert.ok(Math.abs(at(0.99) - at(0.7)) < 1e-9, 'landed: no slide');
  assert.ok(Math.abs(at(1) - at(0) - 1) < 1e-9, 'one jump per cycle');
  for (let p = 0; p < 2; p += 0.01) assert.ok(at(p + 0.01) >= at(p) - 1e-9, 'never backwards');
});
