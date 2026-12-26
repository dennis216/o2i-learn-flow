// Paints the island's ground off the main thread (painters.ts), a chunk at a time.
import './offscreen';
import { groundScene, type GroundScene, type Site } from './groundScene';
import type { FarmGround } from './farmGround';
import type { Grid } from './world';
import type { Season } from './play/items.ts';

const send = (m: unknown, t: Transferable[] = []) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, t);
let scene: GroundScene;
onmessage = (e: MessageEvent<{ site?: Site; farmer?: boolean; farm?: FarmGround; grid?: Grid; k?: number; season?: Season; run?: number }>) => {
  const m = e.data;
  if (m.site) {
    scene = groundScene(m.site);
    if (m.farmer) { const { bare, ...f } = scene.farm(); scene.setFarm({ ...f, bare }); send({ farm: { ...f, bareMap: bareMap(f.x0, f.y0, f.W, f.H, bare) } }); }
    return;
  }
  if (m.farm) { scene.setFarm(m.farm); return; }
  if (m.grid) { scene.laid(m.grid); return; }
  const j = scene.job(m.k!, m.season!); while (!j.step(1e9));
  const pic = (j.canvas as unknown as OffscreenCanvas).transferToImageBitmap();
  send({ k: m.k, season: m.season, run: m.run, ms: j.ms, pic }, [pic]);
};
/** Worn earth or paving, one byte a pixel: a function cannot be posted. */
function bareMap(x0: number, y0: number, W: number, H: number, bare: (x: number, y: number) => boolean) {
  const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bare(x0 + x, y0 + y)) o[y * W + x] = 1; return o;
}
