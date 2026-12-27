// One companion, moving, on a panel.
import { useEffect, useRef } from 'react';
import { petActs, drawPetSheet } from '../beastAtlas';
export function PetShot({ k, act, big }: { k: string; act: string; big?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let on = true, f = 0; const go = () => { if (!on) return; const c = ref.current!, x = c.getContext('2d')!; x.clearRect(0, 0, 48, 40); const acts = petActs(k as never) as Record<string, number>, a = acts[act] ? act : 'idle'; try { drawPetSheet(x, k as never, a as never, 'right', f % acts[a], 24, 34); } catch { /* sheet still loading */ } f++; setTimeout(go, 180); }; go(); return () => { on = false; }; }, [k, act]);
  return <canvas ref={ref} width={48} height={40} style={{ width: big ? 144 : 72, height: big ? 120 : 60, imageRendering: 'pixelated' }} />;
}
