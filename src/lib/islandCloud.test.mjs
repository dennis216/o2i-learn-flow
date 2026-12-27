import assert from 'node:assert/strict';
import test from 'node:test';
import { choose, readMark, loadAccount, Sync, takeAccount, moveGuest, keepDevice, markKey } from './islandCloud.ts';

const slots = (w) => ({ save: 'S:' + w, pos: 'P:' + w, cfg: 'C' });
const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), m }; };
/** The database functions, as one account sees them. */
function server() {
  const db = { rev: 0, data: null, answers: new Map(), down: false, calls: 0 };
  const rpc = async (name, a) => {
    db.calls++;
    if (db.down) throw new Error('offline');
    if (name === 'island_load') return { data: db.rev ? { rev: db.rev, data: db.data, saved_at: 'x' } : null, error: null };
    if (name === 'island_save') { if (a.p_base !== db.rev) return { data: { ok: false, rev: db.rev }, error: null }; db.rev++; db.data = a.p_data; return { data: { ok: true, rev: db.rev }, error: null }; }
    if (name === 'island_answer') { for (const r of a.p_rows) db.answers.set(r.id, r); return { data: a.p_rows.length, error: null }; }
  };
  return { db, rpc };
}
const ans = (id) => ({ id, q: 'bank#' + id, unit: 1, level: 0, choice: 0, right: true, redo: false, at: 1 });

test('which copy to play', () => {
  const c = (rev, save) => ({ rev, save, pos: null, at: '' });
  assert.equal(choose(null, { rev: 0, dirty: true }, null), 'none');
  assert.equal(choose('a', { rev: 0, dirty: true }, null), 'device');
  assert.equal(choose(null, { rev: 0, dirty: true }, c(3, 'b')), 'account');
  assert.equal(choose('a', { rev: 3, dirty: true }, c(3, 'b')), 'device');
  assert.equal(choose('a', { rev: 2, dirty: false }, c(3, 'b')), 'account');
  assert.equal(choose('a', { rev: 2, dirty: true }, c(3, 'b')), 'ask');
  assert.equal(choose('b', { rev: 0, dirty: true }, c(3, 'b')), 'account');
  assert.deepEqual(readMark('broken'), { rev: 0, dirty: true });
});

test('saves follow one another, and an unchanged farm is not sent again', async () => {
  const { db, rpc } = server(), s = box(), k = slots('u');
  const y = new Sync(rpc, k, s, { conflict() { assert.fail(); } });
  s.setItem(k.save, 'one'); y.touch(); assert.equal(await y.push(), true); assert.equal(db.rev, 1);
  s.setItem(k.save, 'two'); y.touch(); await y.push(); assert.equal(db.rev, 2); assert.equal(db.data.save, 'two');
  const n = db.calls; await y.push(); assert.equal(db.calls, n); y.stop();
});

test('a second device cannot overwrite a newer farm', async () => {
  const { db, rpc } = server(), A = box(), B = box(), k = slots('u'); let clash = 0;
  const a = new Sync(rpc, k, A, { conflict() { assert.fail(); } });
  A.setItem(k.save, 'a1'); a.touch(); await a.push();
  const r = await loadAccount(rpc); takeAccount(B, k, r.copy);
  const b = new Sync(rpc, k, B, { conflict() { clash++; } });
  A.setItem(k.save, 'a2'); a.touch(); await a.push();
  B.setItem(k.save, 'b2'); b.touch(); assert.equal(await b.push(), false);
  assert.equal(clash, 1); assert.equal(db.data.save, 'a2'); assert.equal(B.getItem(k.save), 'b2');
  // the player keeps device B
  const now = await loadAccount(rpc); keepDevice(B, k, now.copy); assert.ok([...B.m.values()].includes('a2'), 'the replaced farm is kept aside');
  const c = new Sync(rpc, k, B, { conflict() { assert.fail(); } }); await c.push(); assert.equal(db.data.save, 'b2');
  a.stop(); c.stop();
});

test('offline: nothing is lost, and answers arrive once', async () => {
  const { db, rpc } = server(), s = box(), k = slots('u'), y = new Sync(rpc, k, s, { conflict() { assert.fail(); } });
  db.down = true; s.setItem(k.save, 'x'); y.answer(ans('1')); y.answer(ans('2'));
  assert.equal(await y.push(), false); assert.equal(y.state, 'offline'); assert.equal(y.waiting().length, 2);
  db.down = false; assert.equal(await y.push(), true); assert.equal(db.answers.size, 2); assert.equal(y.waiting().length, 0); assert.equal(db.data.save, 'x');
  await y.push(); assert.equal(db.answers.size, 2); y.stop();
});

test('a save that arrived though its answer was lost is not taken for another device', async () => {
  const { db, rpc } = server(), s = box(), k = slots('u'); let drop = false;
  const y = new Sync(async (n, a) => { const r = await rpc(n, a); if (drop) { drop = false; throw new Error('cut off'); } return r; }, k, s, { conflict() { assert.fail(); } });
  s.setItem(k.save, 'x1'); y.touch(); await y.push(); drop = true;
  s.setItem(k.save, 'x2'); y.touch(); assert.equal(await y.push(), false); assert.equal(db.rev, 2);
  s.setItem(k.save, 'x3'); y.touch(); assert.equal(await y.push(), true); assert.equal(db.data.save, 'x3'); assert.equal(db.rev, 3); y.stop();
});

test('a change made while a save is on its way is sent next time', async () => {
  const { db, rpc } = server(), s = box(), k = slots('u');
  const y = new Sync(async (n, a) => { const r = await rpc(n, a); if (n === 'island_save' && a.p_data.save === 'x1') { s.setItem(k.save, 'x2'); y.touch(); } return r; }, k, s, { conflict() { assert.fail(); } });
  s.setItem(k.save, 'x1'); y.touch(); await y.push(); assert.equal(readMark(s.getItem(markKey(k))).dirty, true);
  await y.push(); assert.equal(db.data.save, 'x2'); y.stop();
});

test('one row the record refuses does not hold up the others', async () => {
  const { db, rpc } = server(), s = box(), k = slots('u');
  const y = new Sync(async (n, a) => (n === 'island_answer' && a.p_rows.some((r) => r.id === 'bad') ? { data: null, error: { code: '23514' } } : rpc(n, a)), k, s, { conflict() { assert.fail(); } });
  s.setItem(k.save, 'x'); y.touch(); for (const i of ['1', 'bad', '3']) y.answer(ans(i));
  assert.equal(await y.push(), true); assert.deepEqual([...db.answers.keys()], ['1', '3']); assert.equal(y.waiting().length, 0); y.stop();
});

test('if the account copy is gone, the farm here becomes the first one again', async () => {
  const { db, rpc } = server(), s = box(), k = slots('u'), y = new Sync(rpc, k, s, { conflict() { assert.fail(); } });
  s.setItem(k.save, 'x'); y.touch(); await y.push(); db.rev = 0; db.data = null;
  s.setItem(k.save, 'y'); y.touch(); assert.equal(await y.push(), true); assert.equal(db.data.save, 'y'); assert.equal(db.rev, 1); y.stop();
});

test('without the database part the game plays on, on this device', async () => {
  const rpc = async () => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } });
  assert.deepEqual(await loadAccount(rpc), { ok: false, missing: true });
  const s = box(), k = slots('u'), y = new Sync(rpc, k, s, { conflict() { assert.fail(); } });
  s.setItem(k.save, 'x'); y.touch(); assert.equal(await y.push(), false); assert.equal(y.state, 'here'); assert.equal(s.getItem(k.save), 'x'); y.stop();
});

test('a guest farm moves once; accounts do not see each other', () => {
  const s = box(), g = slots('guest'), a = slots('a'), b = slots('b');
  s.setItem(g.save, 'farm'); s.setItem(g.pos, 'p'); moveGuest(s, g, a);
  assert.equal(s.getItem(a.save), 'farm'); assert.equal(s.getItem(g.save), null); assert.equal(s.getItem(b.save), null);
  moveGuest(s, g, b); assert.equal(s.getItem(b.save), null);
});
