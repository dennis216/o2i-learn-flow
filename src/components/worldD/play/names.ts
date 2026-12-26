// {id} in any text stands for that person's name (people.ts, cast14.ts).
// Names are written once, there; every line, room, letter and task that
// speaks of someone is filled in from it.
import { personOf } from './people.ts';
type T2 = [string, string];
/** What the player is called; asked for in the opening, kept in the save. */
let me: T2 = ['friend', '朋友'];
export const setMe = (n?: string) => { me = n ? [n, n] : ['friend', '朋友']; };
const RE = /\{([a-z]+\d*)\}/g;
const one = (s: string, l: 'en' | 'zh') => s.replace(RE, (_, id: string, at: number) => { if (id === 'me') return me[l === 'en' ? 0 : 1]; const n = personOf(id)[l]; return l === 'en' && n.startsWith('The ') && at && !/[.!?“:] ?$/.test(s.slice(0, at)) ? 't' + n.slice(1) : n; });
export const fill = (t: T2): T2 => (t[0].includes('{') || t[1].includes('{') ? [one(t[0], 'en'), one(t[1], 'zh')] : t);
export const fill1 = one;
/** Fill every pair of texts found in a table, in place. */
export function fillAll(o: unknown) {
  if (Array.isArray(o)) { if (o.length === 2 && typeof o[0] === 'string' && typeof o[1] === 'string') { const f = fill(o as unknown as T2); o[0] = f[0]; o[1] = f[1]; } else o.forEach(fillAll); }
  else if (o && typeof o === 'object') for (const v of Object.values(o)) if (v && typeof v === 'object') fillAll(v);
}

/** The pixel face draws curled quotes a full Chinese character wide, so English is set with straight ones. */
export const straight = (e: string) => e.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
const tuned = new WeakMap<object, (e: string, z: string) => string>();
export function plainQuotes(t: (e: string, z: string) => string) {
  let f = tuned.get(t);
  if (!f) tuned.set(t, (f = (e, z) => { const o = t(e, z); return o === e ? straight(o) : o; }));
  return f;
}
