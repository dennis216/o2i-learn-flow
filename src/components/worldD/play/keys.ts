// The keys a player may choose. The game itself always speaks in the usual
// ones: whatever is pressed is turned into the usual key for that action.
export type KeyId = 'up' | 'down' | 'left' | 'right' | 'run' | 'use' | 'act' | 'wide' | 'bag' | 'map' | 'quests' | 'craft' | 'pets' | 'people' | 'learn' | 'guide';
export const KEYS: [KeyId, string, [string, string]][] = [
  ['up', 'w', ['Walk up', '向上走']], ['down', 's', ['Walk down', '向下走']], ['left', 'a', ['Walk left', '向左走']], ['right', 'd', ['Walk right', '向右走']],
  ['run', 'shift', ['Run', '跑']], ['use', ' ', ['Use the tool', '使用工具']], ['act', 'e', ['Talk, open, enter', '说话、打开、进门']], ['wide', 'r', ['One tile or nine', '工具范围：一格或九格']],
  ['bag', 'b', ['Bag', '背包']], ['map', 'm', ['Map', '地图']], ['quests', 'q', ['Tasks', '任务']], ['craft', 'c', ['Craft', '制作']], ['pets', 'p', ['Pet', '伙伴']], ['people', 'n', ['Neighbors', '居民']], ['learn', 'k', ['Learning', '学习']], ['guide', 'g', ['Handbook', '岛屿手册']],
];
export type KeyMap = Partial<Record<KeyId, string>>;
export const keyOf = (id: KeyId, m: KeyMap | undefined) => m?.[id] ?? KEYS.find((k) => k[0] === id)![1];
/** What a pressed key means; '' when it was given up for another. */
export function canon(pressed: string, m: KeyMap | undefined) {
  const k = pressed.toLowerCase();
  if (!m || !Object.keys(m).length) return k;
  for (const [id, usual] of KEYS) if (keyOf(id, m) === k) return usual;
  return KEYS.some(([, usual]) => usual === k) ? '' : k;
}
const FIXED = /^(escape|enter|tab|[1-9]|arrow.*|f\d+|control|alt|meta|capslock|`|dead|process|unidentified)$/;
/** Give an action a key. A key already in use changes places with it. */
export function bind(m: KeyMap | undefined, id: KeyId, pressed: string): KeyMap | null {
  const k = pressed.toLowerCase();
  if (FIXED.test(k)) return null;
  const n: KeyMap = { ...m }, had = keyOf(id, m), other = KEYS.find(([o]) => o !== id && keyOf(o, m) === k);
  n[id] = k; if (other) n[other[0]] = had;
  for (const [o, usual] of KEYS) if (n[o] === usual) delete n[o];
  return n;
}
export const keyName = (k: string, t: (e: string, z: string) => string) => (k === ' ' ? t('Space', '空格') : k === 'shift' ? 'Shift' : k.toUpperCase());
