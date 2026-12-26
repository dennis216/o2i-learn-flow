// The residents' names: node --experimental-transform-types who.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { WHO, PLAYER_NO, call, said, watch } from './who.ts';
import { fill } from './names.ts';
import { TIES } from './ties.ts';
import { LIFE } from './town.ts';
const ids = Object.keys(WHO), here = new URL('.', import.meta.url);
const NAMES = 'Dennis Olivia Hannah Chloe Kai Noni Brian Barnett Danny Michelle Oscar Eleanor Henry Piero Emily Calista Alex Chandler Kelly Lucy Alice George Oneil Nora Monica Ruby Ben Maya Wolliamson Celine Mikel Kate Rose Stella Martin Lily - Nick Sophie Stevie Hazel David Joseph Coco Jackson Justin Iris Bruno Claire Blazer Amelia Allen Audrey Ezri'.split(' ').concat('Uncle Jiang');
test('fifty-three residents and the player, in the order of the original table, and one more who is a surprise', () => {
  assert.equal(ids.length, 54); assert.deepEqual(ids.filter((i) => WHO[i].egg), ['n22']); assert.equal(PLAYER_NO, 37);
  for (const id of ids) assert.equal(WHO[id].name[0], NAMES[WHO[id].no - 1], id);
  for (const l of [0, 1]) assert.equal(new Set(ids.map((i) => WHO[i].name[l])).size, 54);
  assert.equal(new Set(ids.map((i) => WHO[i].no)).size, 54);
  assert.deepEqual(Object.keys(LIFE).sort(), [...ids].sort());
});
test('the people whose age or sex was set', () => {
  assert.deepEqual([WHO.mei.sex, WHO.mei.age], ['m', 55]); assert.equal(WHO.tang.age, 19); assert.equal(WHO.n08.sex, 'm'); assert.equal(WHO.n18.sex, 'f'); assert.deepEqual([WHO.n19.sex, WHO.n19.age], ['?', null]);
});
test('anyone can name anyone, and what is not a person has no name', () => {
  for (const a of ids) { for (const b of [...ids, 'me', undefined, '', 'gramp']) assert.ok(call(a, b).every((x) => x.length > 0), a + ' by ' + b); for (const w of ['name', 'formal', 'warm']) assert.ok(said(a, w).every(Boolean)); }
  assert.deepEqual(call(''), ['', '']);
});
test('her name is not given away before she gives it', () => {
  watch(() => ({ tale: {} })); assert.ok(!/Audrey|奥黛丽/.test([call('n18'), call('n18', 'me'), said('n18', 'formal'), fill(['{n18}', '{n18}'])].join()));
  watch(() => ({ tale: { c5keeper: 3 } })); assert.match(call('n18', 'me')[0], /Audrey/); watch(() => null);
});
test('every name in the texts is a token somebody answers to, and none is typed in by hand', () => {
  for (const [a, b] of TIES) assert.ok(WHO[a] && WHO[b], a + b);
  const free = new Set(['who.ts', 'who.test.mjs']), bad = [];
  // short or everyday words that are also names
  const words = NAMES.filter((n) => n.length > 2 && !['Rose', 'Iris', 'Hazel', 'Ben', 'Ruby'].includes(n));
  for (const f of readdirSync(here).filter((x) => /\.tsx?$/.test(x) && !free.has(x))) readFileSync(new URL(f, here), 'utf8').split('\n').forEach((l, i) => {
    if (/^\s*(\/\/|\/?\*)/.test(l)) return;
    for (const m of l.matchAll(/\{([a-z]+\d*)(?:\.(?:name|formal|warm))\}/g)) if (!WHO[m[1]]) bad.push(`${f}:${i + 1} ${m[0]}`);
    if (f !== 'chat16.ts') for (const n of words) if (new RegExp(`\\b${n}\\b`).test(l.replace(/\/\/.*|\/\*.*?\*\//g, ''))) bad.push(`${f}:${i + 1} ${n}`);
  });
  assert.deepEqual(bad, []);
});
