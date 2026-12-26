// Where the player stands in the 6400x4800 test world (plan D graybox).
//
// It lives in a field of its own, `worldD`, next to the old save's fields.
// The old map's `playerPos` and `map` are never written here: the old
// loader rejects a playerPos past |x| 1600 / |y| 1100 and a map outside
// 0..3, so the new world's coordinates must never reach them. The old
// loader keeps unknown fields as they are and the old game spreads the
// whole save when it writes, so `worldD` also survives a round trip
// through the old version. A damaged `worldD` is dropped, never thrown.

export type WorldScene = 'world' | 'mine';
export type WorldPos = {
  v: 1;
  x: number;
  y: number;
  level: number;
  scene: WorldScene;
  savedAt?: number;
};

export const WORLD_W = 6400;
export const WORLD_H = 4800;
const MINE_W = 960;
const MINE_H = 720;

/** The `worldD` field of a save, checked; null if missing or damaged. */
export function readWorldPos(save: unknown): WorldPos | null {
  if (!save || typeof save !== 'object') return null;
  const w = (save as { worldD?: unknown }).worldD;
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const p = w as Record<string, unknown>;
  const scene = p.scene === 'mine' ? 'mine' : p.scene === 'world' ? 'world' : null;
  if (!scene || p.v !== 1) return null;
  const [mw, mh] = scene === 'mine' ? [MINE_W, MINE_H] : [WORLD_W, WORLD_H];
  if (
    typeof p.x !== 'number' ||
    typeof p.y !== 'number' ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    p.x < 0 ||
    p.y < 0 ||
    p.x >= mw ||
    p.y >= mh
  )
    return null;
  const level =
    typeof p.level === 'number' && Number.isInteger(p.level) && p.level >= -1 && p.level <= 7
      ? p.level
      : 0;
  return { v: 1, x: p.x, y: p.y, level, scene };
}

/**
 * The save text with only its `worldD` field set: every other field is
 * kept exactly as it was (progress, rewards, pets, items, the old map's
 * position). Returns null if the text is not a save object.
 */
export function withWorldPos(text: string, pos: WorldPos): string | null {
  let x: unknown;
  try {
    x = JSON.parse(text);
  } catch {
    return null;
  }
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const clean: WorldPos = {
    v: 1,
    x: Math.round(pos.x * 10) / 10,
    y: Math.round(pos.y * 10) / 10,
    level: pos.level,
    scene: pos.scene,
    savedAt: pos.savedAt ?? Date.now(),
  };
  if (!readWorldPos({ worldD: clean })) return null;
  return JSON.stringify({ ...(x as object), worldD: clean });
}
