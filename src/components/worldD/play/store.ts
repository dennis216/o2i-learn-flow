// Where a player's island is kept on this device, and who is told when it
// changes. The development route (/arcade/world) keeps its own old keys; the
// site page (/island) gives every account, and the guest, a set of its own.
import { SAVE_KEY } from './sim.ts';

export type Slots = { save: string; pos: string; cfg: string };
const TRIAL: Slots = { save: SAVE_KEY, pos: 'worldD-graybox-pos', cfg: SAVE_KEY.replace('v1', 'settings') };
export const slotsOf = (who: string): Slots => ({ save: `o2i-island-v1:${who}`, pos: `o2i-island-v1:${who}:pos`, cfg: 'o2i-island-settings' });

/** One answered problem, as the learning record keeps it. */
export type Answer = { id: string; q: string; unit: number; level: number; choice: number; right: boolean; redo: boolean; at: number };
/** What the site page wants to hear, and what it has to say back. */
export type Site = {
  /** null: a guest, kept on this device only */
  user: string | null;
  saved: () => void;
  answered: (a: Answer) => void;
  /** save now, and say how it went */
  push: () => Promise<boolean>;
  state: () => 'here' | 'saved' | 'saving' | 'offline';
  leave: () => void;
  /** guests only: go and sign in, then come back here */
  signIn?: () => void;
};
let slots = TRIAL, site: Site | null = null;
export const use = (s: Slots, w: Site | null) => { slots = s; site = w; };
export const at = () => slots;
export const theSite = () => site;
/** The development route also carries the old island's save about; the site page never touches it. */
export const isTrial = () => slots === TRIAL;
export const trial = () => { slots = TRIAL; site = null; };
