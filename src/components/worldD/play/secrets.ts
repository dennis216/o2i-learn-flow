// Places the map says nothing about. Standing at one for the first time
// notes it down (`State.secrets`) and tells the player what it is.
import * as S from './sim.ts';
type Two = [string, string];
type Secret = { id: string; x: number; y: number; r: number; name: Two; d: Two };
/** Only places that can really be seen in the world. The rest of the plan's
 * hidden spots have no picture yet and must not be announced. */
const HIDDEN: Secret[] = [
  { id: 'mist', x: 302, y: 972, r: 48, name: ['Mist Isle sea cave', '雾岛海蚀洞'], d: ['Few boats come this far.', '很少有船开到这么远。'] },
  { id: 'ruins', x: 5150, y: 3125, r: 60, name: ['The old ruins', '古代遗迹'], d: ['Stones cut square by someone who could measure.', '石头切得方方正正，是会量尺寸的人留下的。'] },
  { id: 'x01', x: 3452, y: 1318, r: 40, name: ['The cave by the falls', '听瀑洞'], d: ['The roar outside turns into a hum.', '外面的轰鸣，到了洞里只剩下嗡嗡声。'] },
  { id: 'x02', x: 5424, y: 3070, r: 40, name: ['The cave of hands', '手印洞'], d: ['Someone was here a very long time ago, and waved.', '很久很久以前有人来过，还挥了挥手。'] },
  { id: 'x03', x: 5744, y: 3762, r: 40, name: ['The smugglers’ sea cave', '藏宝海洞'], d: ['Barrels, rope, and a flag drawn in crayon.', '木桶、缆绳，还有一面蜡笔画的旗子。'] },
  { id: 'hollow', x: 1410, y: 3122, r: 34, name: ['The hollow oak', '有树洞的老橡树'], d: ['A door just the size of a secret.', '洞口的大小，刚好藏得下一个秘密。'] },
];
export const FEAT: Record<string, [Two, Two]> = Object.fromEntries(HIDDEN.map((h) => [h.id, [h.name, h.d]]));
/** Called a few times a second while walking outdoors. */
export function spot(s: S.State, x: number, y: number) {
  for (const h of HIDDEN) {
    if (s.secrets[h.id] || Math.hypot(h.x - x, h.y - y) > h.r) continue;
    s.secrets[h.id] = s.day;
    S.news.push({ k: 'secret', id: h.id });
    S.bump(s, 'secret');
    return true;
  }
  return false;
}
