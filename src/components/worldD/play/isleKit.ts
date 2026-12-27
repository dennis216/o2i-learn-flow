// The words the island's houses are written in (isles.ts, isles14.ts).
import type { House, HPorch, HVol, HOpen, HRoof } from '@/viewlab/art/house';
import type { HDecor } from '@/viewlab/art/townDecor';
import type { BaseKey } from '@/viewlab/art/palette';

export const C = (n: number) => n as unknown as BaseKey;
export const DOOR = { kind: 'door' as const, z: 3, w: 14, h: 24 };
export const WIN = { kind: 'window' as const, z: 11, w: 13, h: 14 };
export type Mt = 'shingle' | 'slate' | 'shake';
export const rf = (tone: BaseKey, mat: Mt = 'shingle', trim: BaseKey = 'cream') => ({ mat, tone, trim });
export const gx = (rise: number, r: Partial<HRoof>, eave = 4, rake = 4): HRoof => ({ kind: 'gable', axis: 'x', rise, eave, rake, mat: 'shingle', tone: 'roofRed', ...r });
export const gy = (rise: number, r: Partial<HRoof>): HRoof => ({ kind: 'gable', axis: 'y', rise, eave: 3, rake: 3, mat: 'shingle', tone: 'roofRed', ...r });
export const hip = (rise: number, r: Partial<HRoof>, eave = 4): HRoof => ({ kind: 'hip', axis: 'x', rise, eave, rake: eave, mat: 'shingle', tone: 'roofRed', ...r });
export const shed = (rise: number, r: Partial<HRoof>): HRoof => ({ kind: 'shed', axis: 'x', rise, eave: 3, rake: 2, mat: 'shake', tone: 'roofBrown', ...r });
export const vol = (v: Partial<HVol> & Pick<HVol, 'id' | 'r' | 'h' | 'roof'>): HVol => ({ wall: 'boards', tone: 'woodWarm', plinth: 4, plinthTone: 'stone', corners: true, ...v });
export const step = (x0: number, x1: number, p: Partial<HPorch> = {}): HPorch => ({ r: [x0, 0, x1, 5], h: 3, tone: 'stone', rails: [], steps: 1, stepTone: 'stone', ...p });
export const beam = (v: string, x: number, z: number, w: number, h: number, tone: BaseKey = 'woodDark'): HDecor => ({ vol: v, kind: 'beam', x, z, w, h, tone });
export const lamp = (v: string, x: number, z = 18): HDecor => ({ vol: v, kind: 'lamp', x, z, w: 5, h: 9 });
export const hang = (v: string, x: number, z: number, icon: HDecor['icon']): HDecor => ({ vol: v, kind: 'hang', x, z, w: 11, h: 13, icon, tone: 'woodDark', tone2: 'cream' });
export const H = (seed: number, vols: HVol[], opens: HOpen[], porches: HPorch[] = [], decor: HDecor[] = [], more: Partial<House> = {}): House => ({ seed, vols, opens, porches, chims: [], decor, ...more });
export const ch = (x: number, y: number, top: number, w = 7, tone: BaseKey = 'brick') => ({ x, y, w, d: 6, top, tone });

