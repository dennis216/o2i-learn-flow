// Infinity Island on the site: each account's farm, kept on the device and
// in the account, and the record of the problems answered in the game.
//
// The device copy is always written first, so the game never waits for the
// network. The account copy carries a revision: a save only goes through if
// it was made from the newest one, so two devices can't quietly overwrite
// each other. Island coins and stars stay inside the save; nothing here
// reads or writes site points, courses, practice or Arena.
import type { Answer, Slots } from '@/components/worldD/play/store';

export type Rpc = (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>;
export type Copy = { rev: number; save: string; pos: string | null; at: string };
/** What this device knows of the account copy: the revision it was made from, and whether it has been changed since. */
export type Mark = { rev: number; dirty: boolean };
export type Choice = 'device' | 'account' | 'ask' | 'none';

const LIMIT = 400_000;
export const markKey = (s: Slots) => s.save + ':mark', outKey = (s: Slots) => s.save + ':answers', keptKey = (s: Slots) => s.save + ':kept';

export function readMark(raw: string | null): Mark {
  try { const m = JSON.parse(raw ?? ''); if (Number.isInteger(m.rev) && m.rev >= 0) return { rev: m.rev, dirty: !!m.dirty }; } catch { /* none yet */ }
  return { rev: 0, dirty: true };
}
/** Which copy to play: only when both have moved on does the player have to say. */
export function choose(device: string | null, mark: Mark, account: Copy | null): Choice {
  if (!account) return device ? 'device' : 'none';
  if (!device) return 'account';
  if (device === account.save) return 'account';
  if (account.rev === mark.rev) return 'device';
  return mark.dirty ? 'ask' : 'account';
}
/** The database part has not been installed yet: play on, on this device. */
const missing = (e: { code?: string; message?: string } | null) => !!e && (e.code === 'PGRST202' || e.code === '42883' || /could not find the function/i.test(e.message ?? ''));

export type LoadReply = { ok: true; copy: Copy | null } | { ok: false; missing: boolean };
export async function loadAccount(rpc: Rpc, ms = 6000): Promise<LoadReply> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const r = await Promise.race([rpc('island_load'), new Promise<null>((f) => { timer = setTimeout(() => f(null), ms); })]);
    if (!r) return { ok: false, missing: false };
    if (r.error) return { ok: false, missing: missing(r.error) };
    const d = r.data as { rev?: number; data?: { save?: string; pos?: string | null }; saved_at?: string } | null;
    if (!d || typeof d.rev !== 'number' || typeof d.data?.save !== 'string') return { ok: true, copy: null };
    return { ok: true, copy: { rev: d.rev, save: d.data.save, pos: d.data.pos ?? null, at: d.saved_at ?? '' } };
  } catch { return { ok: false, missing: false }; } finally { clearTimeout(timer); }
}

export type SyncState = 'here' | 'saved' | 'saving' | 'offline';
/** Keeps the account copy up to date while the game is open. */
export class Sync {
  state: SyncState;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private busy: Promise<boolean> | null = null;
  private stopped = false;
  private wait = 15000;
  /** a save whose answer never came back: it may have arrived all the same */
  private lost: string | null = null;
  private rpc: Rpc;
  private slots: Slots;
  private store: Storage;
  private hooks: { conflict: () => void; changed?: () => void };
  constructor(rpc: Rpc, slots: Slots, store: Storage, hooks: { conflict: () => void; changed?: () => void }, on = true) {
    this.rpc = rpc; this.slots = slots; this.store = store; this.hooks = hooks; this.state = on ? 'saved' : 'here';
  }
  private set(s: SyncState) { if (s !== this.state) { this.state = s; this.hooks.changed?.(); } }
  private mark() { return readMark(this.store.getItem(markKey(this.slots))); }
  private put(m: Mark) { try { this.store.setItem(markKey(this.slots), JSON.stringify(m)); } catch { /* full: the next save tries again */ } }
  /** The game has written the device copy. */
  touch() { if (this.stopped) return; const m = this.mark(); if (!m.dirty) this.put({ ...m, dirty: true }); if (this.state !== 'here' && !this.timer) this.later(this.wait); }
  private later(ms: number) { this.timer = setTimeout(() => { this.timer = null; void this.push(); }, ms); }
  /** An answer to keep. It waits on the device until the account has it. */
  answer(a: Answer) {
    if (this.state === 'here') return;
    const l = this.waiting(); l.push(a);
    try { this.store.setItem(outKey(this.slots), JSON.stringify(l.slice(-500))); } catch { /* full */ }
    this.touch();
  }
  waiting(): Answer[] { try { const l = JSON.parse(this.store.getItem(outKey(this.slots)) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
  push(): Promise<boolean> {
    if (this.stopped || this.state === 'here') return Promise.resolve(false);
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    return (this.busy ??= this.send().finally(() => { this.busy = null; if (!this.stopped && this.state !== 'here' && (this.mark().dirty || this.waiting().length) && !this.timer) this.later(this.state === 'offline' ? 30000 : this.wait); }));
  }
  private async send(): Promise<boolean> {
    const m = this.mark(), save = this.store.getItem(this.slots.save);
    let flying = false;
    this.set('saving');
    try {
      if (save && m.dirty && save.length < LIMIT) {
        this.put({ rev: m.rev, dirty: false }); flying = true; // whatever is written from here on marks it again
        const { data, error } = await this.rpc('island_save', { p_data: { save, pos: this.store.getItem(this.slots.pos) }, p_base: m.rev });
        if (error) { this.put({ rev: m.rev, dirty: true }); if (missing(error)) { this.set('here'); return false; } throw error; }
        const r = data as { ok: boolean; rev: number };
        flying = false;
        if (!r.ok && this.lost !== null) {
          const lost = this.lost, now = await loadAccount(this.rpc); this.lost = null;
          if (now.ok && now.copy?.save === lost) { this.put({ rev: now.copy.rev, dirty: true }); return await this.send(); }
          if (!now.ok) { this.lost = lost; this.put({ rev: m.rev, dirty: true }); throw Error('no answer'); }
        }
        if (!r.ok && !r.rev) { this.put({ rev: 0, dirty: true }); return m.rev ? await this.send() : false; } // the account has no farm any more: this one becomes its first
        if (!r.ok) { this.put({ rev: m.rev, dirty: true }); this.stop(); this.set('offline'); this.hooks.conflict(); return false; }
        this.lost = null; this.put({ rev: r.rev, dirty: this.mark().dirty });
      }
      let one = false;
      for (let l = this.waiting(); l.length; l = this.waiting()) {
        const part = l.slice(0, one ? 1 : 50); let { error } = await this.rpc('island_answer', { p_rows: part });
        if (error && /^2[23]/.test(error.code ?? '')) { if (!one) { one = true; continue; } error = null; } // a row the record will never take must not hold up the rest
        if (error) throw error;
        const sent = new Set(part.map((a) => a.id));
        this.store.setItem(outKey(this.slots), JSON.stringify(this.waiting().filter((a) => !sent.has(a.id))));
      }
      this.set('saved'); return true;
    } catch { if (flying) { this.put({ rev: m.rev, dirty: true }); this.lost = save; } this.set('offline'); return false; }
  }
  /** Leaving: nothing more is sent. */
  stop() { this.stopped = true; if (this.timer) clearTimeout(this.timer); this.timer = null; }
}
/** Put the account copy on this device; the copy it replaces is kept aside once. */
export function takeAccount(store: Storage, slots: Slots, c: Copy) {
  const old = store.getItem(slots.save);
  if (old && old !== c.save) store.setItem(keptKey(slots), old);
  store.setItem(slots.save, c.save);
  if (c.pos) store.setItem(slots.pos, c.pos); else store.removeItem(slots.pos);
  store.setItem(markKey(slots), JSON.stringify({ rev: c.rev, dirty: false }));
}
/** Keep the device copy, and let it follow on from the account's newest revision. */
export function keepDevice(store: Storage, slots: Slots, c: Copy) {
  if (c.save !== store.getItem(slots.save)) store.setItem(keptKey(slots), c.save); // the account's copy is about to be replaced: keep it aside here
  store.setItem(markKey(slots), JSON.stringify({ rev: c.rev, dirty: true }));
}
/** A guest's farm moves into the account; the guest's own place is left empty. */
export function moveGuest(store: Storage, guest: Slots, own: Slots) {
  const save = store.getItem(guest.save), pos = store.getItem(guest.pos);
  if (!save) return;
  store.setItem(own.save, save); if (pos) store.setItem(own.pos, pos);
  store.setItem(markKey(own), JSON.stringify({ rev: 0, dirty: true }));
  store.removeItem(guest.save); store.removeItem(guest.pos);
}
