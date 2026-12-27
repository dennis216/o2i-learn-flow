// Asking for a scene, without knowing how one is played: the story does, the
// interface does, and the canvas answers (game.on.scene).
import type { Game } from './game.ts';
import type { Scene } from './scenes16.ts';
export const SCENES: Record<string, Scene> = {};
export function playScene(g: Game, id: string, then?: () => void) { const x = SCENES[id]; if (x && g.on.scene) g.on.scene(x, then); else then?.(); }
