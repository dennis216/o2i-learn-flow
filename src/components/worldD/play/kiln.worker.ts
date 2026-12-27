// Paints houses off the main thread (kiln.ts).
import { LEANS, paintOne } from './houses.ts';

const send = (m: unknown) => (postMessage as (m: unknown) => void)(m);
// the day's other shadows, one at a time once no house is waiting
const later: (() => void)[] = []; let t: ReturnType<typeof setTimeout> | undefined;
const idle = () => { later.shift()?.(); if (later.length) t = setTimeout(idle, 5); };
onmessage = (e: MessageEvent<{ name: string; winter: boolean; sun: [number, number] }>) => {
  const { name, winter, sun } = e.data, { art, shadow } = paintOne(name, winter);
  send({ name, winter, art, cast: winter ? null : shadow(...sun) });
  if (!winter) for (const x of LEANS) later.push(() => send({ name, sun: [x, sun[1]], more: shadow(x, sun[1]) }));
  clearTimeout(t); t = setTimeout(idle, 400);
};
