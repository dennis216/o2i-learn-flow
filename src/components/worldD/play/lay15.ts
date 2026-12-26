import type { Rect } from './room.ts';
/** A patch of floor, written short. */
export const R = (x: number, y: number, w: number, h: number, floor: Rect['floor'], paper: Rect['paper'], more: Partial<Rect> = {}): Rect => ({ x, y, w, h, floor, paper, ...more });
