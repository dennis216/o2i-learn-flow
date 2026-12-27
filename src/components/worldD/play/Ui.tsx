// Every panel of the sandbox game: clock, purse, energy, hotbar, the book
// (bag, map, quests, craft, pets, learning, settings), chest, shipping box,
// shops, conversation, the night's report and the title screen.
import { progress } from './kiln.ts';
import { Ticket } from './Ticket.tsx';
import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as PE, type ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { plainQuotes } from './names.ts';
import { soundSettings, setSound, cue, enableIslandSound } from '../../islandAudio';
import { PETS } from '@/viewlab/art/pets';
import { PET_NAME } from './petnames.ts';
import { PetShot } from './PetShot.tsx';
import { PUZZLES } from './Puzzles.tsx';
import { SceneUi, PetPick } from './SceneUi.tsx';
import { adopt, petCalled, playScene } from './scenes16.ts';
import { drawPetSheet, petActs } from '../beastAtlas';
import * as S from './sim.ts';
import { fitView, view } from './view.ts';
import type { Game, Panel, Tab } from './game.ts';
import { NAME } from './game.ts';
import { ITEMS, RECIPES, type Cat } from './items.ts';
import { iconUrl } from './icons.ts';
import { portraitUrl } from './people.ts';
import { PeopleTab } from './PeopleUi.tsx';
import { WHO, call } from './who.ts';
import { sideList } from './favours.ts';
import { Board, ChapterCard, SidePage, StoryPage } from './StoryUi.tsx';
import { setMe } from './names.ts';
import Decor, { FurniShop } from './Decor.tsx';
import { skin } from './skin.ts';
import { bind, canon, KEYS, keyName, keyOf, type KeyId } from './keys.ts';
import Quiz from './Quiz';
import WorldMap from './WorldMap';
import { Handbook, Lend, PlaceCard, StoryThings, TaskCard } from './GuideUi.tsx';
import { guideNow, PHASES, tracks, wantsOf } from './guide.ts';
import { furniName } from './home.ts';
import { FEAT } from './secrets.ts';
import { theSite } from './store.ts';

const SEASON: [string, string][] = [['Spring', '春'], ['Summer', '夏'], ['Fall', '秋'], ['Winter', '冬']];
const WEEK: [string, string][] = [['Mon', '周一'], ['Tue', '周二'], ['Wed', '周三'], ['Thu', '周四'], ['Fri', '周五'], ['Sat', '周六'], ['Sun', '周日']];
const SKY: Record<S.Weather, [string, [string, string]]> = { sun: ['sun', ['Clear', '晴']], cloud: ['cloud', ['Cloudy', '多云']], rain: ['rain', ['Rain', '雨']], snow: ['snow', ['Snow', '雪']], wind: ['wind', ['Windy', '有风']] };
// one sitting, one page of problems: a new asking never shows the last one's card
const sittings = new WeakMap<object, number>(); let sitting = 0;
const quizNo = (a: object) => { if (!sittings.has(a)) sittings.set(a, ++sitting); return sittings.get(a); };
const TABS: [Tab, string, [string, string], string][] = [['guide', 'handbook', ['Island handbook', '岛屿手册'], 'G'], ['bag', 'bagicon', ['Bag', '背包'], 'B'], ['map', 'mapicon', ['Map', '地图'], 'M'], ['quests', 'scroll', ['Tasks', '任务'], 'Q'], ['craft', 'hammer', ['Craft', '制作'], 'C'], ['pets', 'paw', ['Pet', '伙伴'], 'P'], ['people', 'heart', ['Neighbors', '居民'], 'N'], ['learn', 'book', ['Learning', '学习'], 'K'], ['settings', 'gear', ['Settings', '设置'], 'Esc']];
type P = { g: Game; t: (en: string, zh: string) => string };
const two = (n: number) => String(n).padStart(2, '0');
export const clockText = (m: number) => two(Math.floor(m / 60) % 24) + ':' + two(Math.floor((m % 60) / 10) * 10);
const Ico = ({ id, s = 32 }: { id: string; s?: number }) => <img src={iconUrl(id)} width={s} height={s} alt="" draggable={false} style={{ width: s, height: s, flex: 'none' }} />;

function Slot({ b, on, dim, k, glow, onDown, onUp, label }: { b: S.Stack | null; glow?: boolean; on?: boolean; dim?: boolean; k?: string; onDown?: (e: PE) => void; onUp?: (e: PE) => void; label: string }) {
  return (
    <button className={glow ? 'ii-slot ii-glow' : 'ii-slot'} data-on={!!on} data-dim={!!dim} onPointerDown={onDown} onPointerUp={onUp} aria-label={label} title={label}>
      {b && <Ico id={b.id} />}
      {b && b.n > 1 && <span className="ii-n">{b.n}</span>}
      {k && <span className="ii-key">{k}</span>}
    </button>
  );
}

/** A panel that goes wrong is shut and said so; the island goes on. */
class Safe extends Component<{ g: Game; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.error(e); const g = this.props.g; setTimeout(() => { g.open(null); g.say(['That page wouldn’t open. Your farm is safe.', '这一页没能打开，存档没有受影响。'], { warn: true }); }, 0); }
  render() { return this.state.bad ? null : this.props.children; }
}
// ------------------------------------------------------------ while walking
/** Where the player is: out of doors, on the farm's ground, in a room, in a room with beds of earth. */
export type Where = 'out' | 'farm' | 'room' | 'beds';
function Hud({ g, t, prompt, place, where, touch }: P & { prompt: string; place: string; where: Where; touch: { use: (on: boolean) => void; act: () => void } }) {
  const s = g.s, sel = s.bag[s.sel], narrow = view.w < 760, coarse = matchMedia('(pointer: coarse)').matches, low = view.h < 520;
  const inside = where === 'room' || where === 'beds', slim = (inside || low) && !narrow, glow = guideNow(s)?.at.glow, wants = (b: S.Stack | null, i: number) => !!b && i !== s.sel && (glow === 'hoe' ? b.id === 'hoe' : glow === 'can' ? b.id === 'can' : glow === 'seed' ? ITEMS[b.id].cat === 'seed' : false);
  const field = (where === 'farm' || where === 'beds') && !!sel && (['hoe', 'can', 'scythe', 'basket', 'fert'].includes(sel.id) || (ITEMS[sel.id].cat === 'seed' && !sel.id.startsWith('sapling_')));
  // the words beside the nine squares: a moment after coming to the field or changing it, then only the squares
  const [area, setArea] = useState(true);
  useEffect(() => { if (!field) return; setArea(true); const id = setTimeout(() => setArea(false), 3500); return () => clearTimeout(id); }, [field, g.cfg.wide]);
  const size = narrow ? Math.min(44, Math.floor((view.w - 24) / S.BAR)) : 48;
  return (
    <>
      <div style={{ position: 'absolute', right: 10, top: 10, display: 'flex', flexDirection: slim ? 'row' : 'column', alignItems: 'flex-end', gap: slim ? 4 : 6, transformOrigin: 'top right', transform: narrow ? 'scale(.8)' : undefined }}>
        {slim ? <div className="ii-dark" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 6px', height: 44 }}><Ico id={s.min >= 19 * 60 && s.weather === 'sun' ? 'moon' : SKY[s.weather][0]} s={24} />{!inside && <span>{t(SEASON[S.seasonOf(s.day)][0] + ' ', SEASON[S.seasonOf(s.day)][1])}{S.dayOfSeason(s.day)}</span>}<span style={{ fontSize: 20 }}>{clockText(s.min)}</span><Ico id="coin" s={16} /><span>{s.gold}</span></div> :
        <div className="ii-wood" style={{ borderWidth: 14, minWidth: 176, padding: '2px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Ico id={s.min >= 19 * 60 && s.weather === 'sun' ? 'moon' : SKY[s.weather][0]} />
            <div style={{ lineHeight: 1.25 }}>
              <div>{t(SEASON[S.seasonOf(s.day)][0] + ' ', SEASON[S.seasonOf(s.day)][1] + '季')}{t(String(S.dayOfSeason(s.day)), S.dayOfSeason(s.day) + '日')} · {t(...WEEK[(s.day - 1) % 7])}</div>
              <div style={{ fontSize: 24, lineHeight: 1 }}>{clockText(s.min)}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, borderTop: '2px solid #c89c5c', paddingTop: 4 }}>
            <Ico id="coin" s={16} /><span style={{ flex: 1, fontSize: 18 }}>{s.gold}</span>
            <Ico id="star" s={16} /><span style={{ fontSize: 18 }}>{s.learn.stars}</span>
          </div>
        </div>}
        <div style={{ display: 'flex', gap: 4 }}>
          {TABS.filter(([k]) => k !== 'craft' && k !== 'pets' && k !== 'people').map(([k, ic, l, key]) => (
            <button key={k} className={glow === k ? 'ii-dark ii-glow' : 'ii-dark'} style={{ width: 44, height: 44, display: 'grid', placeItems: 'center' }} data-glow={glow === k || undefined} title={t(...l) + ' (' + key + ')'} aria-label={t(...l)} onClick={() => g.toggle(k)}><Ico id={ic} s={narrow ? 16 : 24} /></button>
          ))}
        </div>
      </div>
      {s.pep > s.min && <div className="ii-tag" style={{ position: 'absolute', right: 10, top: narrow ? 118 : slim ? 62 : 156, padding: '0 8px', display: 'flex', gap: 6, alignItems: 'center' }}><Ico id="bolt" s={16} />{t('Quick on your feet', '脚步轻快')}</div>}
      <TaskCard g={g} t={t} inside={inside} narrow={narrow} low={low} />
      <div style={{ position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        {prompt && <button className="ii-tag" style={{ padding: '0 8px', whiteSpace: 'nowrap', minHeight: 40 }} onClick={touch.act}>{!coarse && <span style={{ background: '#5a3620', color: '#fff4cc', padding: '1px 7px', marginRight: 8 }}>{keyName(keyOf('act', g.cfg.keys), t)}</span>}{prompt}</button>}
        {sel && !prompt && <div key={sel.id} className="ii-name" style={{ color: '#fff', textShadow: '2px 2px #2a1608,-1px 0 #2a1608,0 -1px #2a1608' }}>{t(...NAME(sel.id))}</div>}
        <div className="ii-dark" style={{ display: 'flex', gap: 2, padding: 0, pointerEvents: 'auto', position: 'relative' }}>
          {field && !(g.s.tale.new17 && !g.s.tale.first17) && <button className="ii-tag" style={{ position: 'absolute', [coarse ? 'left' : 'right']: -2, bottom: '100%', marginBottom: 8, padding: area ? '0 8px' : 0, minWidth: coarse ? 40 : 30, minHeight: coarse ? 40 : 30, display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', color: 'var(--ink)', whiteSpace: 'nowrap' }} aria-label={g.cfg.wide ? t('Tools cover 3×3 tiles', '工具一次管九格') : t('Tools cover one tile', '工具一次管一格')} title={t('Area covered by each use', '一次干多大一片')} onClick={() => { g.setCfg({ wide: !g.cfg.wide }); cue('tick'); }}>
            <svg width="17" height="17" viewBox="0 0 17 17" shapeRendering="crispEdges" aria-hidden="true">{[0, 6, 12].flatMap((y) => [0, 6, 12].map((x) => <rect key={x + '-' + y} x={x} y={y} width="5" height="5" fill={g.cfg.wide || (x === 6 && y === 6) ? '#a5622a' : '#dcc08c'} />))}</svg>
            {area && <span>{g.cfg.wide ? t('3×3 tiles', '九格') : t('1 tile', '一格')}{!coarse && ' ' + keyName(keyOf('wide', g.cfg.keys), t)}</span>}
          </button>}
          {s.bag.slice(0, S.BAR).map((b, i) => (
            <div key={i} style={{ width: size, height: size, display: 'grid', placeItems: 'center' }}><div style={{ transform: size < 48 ? `scale(${size / 48})` : undefined }}>
              <Slot b={b} glow={wants(b, i)} on={s.sel === i} k={coarse ? undefined : String(i + 1)} label={b ? t(...NAME(b.id)) : t('Empty', '空')} onDown={() => { s.sel = i; cue('pick'); g.touch(); }} />
            </div></div>
          ))}
        </div>
      </div>
      {coarse && (
        <div style={{ position: 'absolute', right: 10, bottom: 84, display: 'flex', gap: 10 }}>
          <button className={glow === 'act' && prompt ? 'ii-dark ii-glow' : 'ii-dark'} style={{ width: 72, height: 72, display: 'grid', placeItems: 'center' }} aria-label={t('Interact', '互动')} onClick={touch.act}><Ico id="hand" s={32} /></button>
          {sel && <button className="ii-dark" style={{ width: 84, height: 84, display: 'grid', placeItems: 'center' }} aria-label={t('Use the item in hand', '使用手里的东西')} onPointerDown={() => touch.use(true)} onPointerUp={() => touch.use(false)} onPointerCancel={() => touch.use(false)} onPointerLeave={() => touch.use(false)}><Ico id={sel.id} s={48} /></button>}
        </div>
      )}
      {place && !(inside && view.w < 1000) && <Place key={place} text={place} />}
    </>
  );
}
/** What was just finished or found: one at a time, then gone by itself. */
function Feats({ g, t }: P) {
  const f = g.feats[0], ph = f?.k === 'guide' ? PHASES.find((x) => x.id === f.id) : null, q: { en: string; zh: string; gold: number; items?: { id: string; n: number }[]; furni?: [string, number] } | null | undefined = ph ? { en: ph.title[0], zh: ph.title[1], gold: ph.gold, items: ph.items?.map(([id, n]) => ({ id, n })) } : f?.k === 'quest' ? (S.QUESTS.find((x) => x.id === f.id) as never) : null, more = f && !q ? FEAT[f.id] : null;
  // a panel hides it for a while; the time already read counts, so it does not start over behind every panel
  useEffect(() => { if (!f) return; const t0 = performance.now(), h = setTimeout(() => { g.feats.shift(); g.touch(); }, Math.max(900, 4200 - (f.shown ?? 0))); return () => { clearTimeout(h); f.shown = (f.shown ?? 0) + performance.now() - t0; }; }, [f, g]);
  if (!f || (!q && !more)) return null;
  return (
    <div className="ii-wood ii-pop" key={f.id} role="status" style={{ position: 'absolute', top: 62, left: '50%', translate: '-50% 0', padding: '6px 18px', textAlign: 'center', whiteSpace: 'nowrap', maxWidth: '94%' }}>
      <div style={{ color: 'var(--ink2)', fontSize: 14 }}>{ph ? t('First days', '新手引导') + t(' · done', ' · 完成') : q ? t('Task done', '任务完成') : f.k === 'secret' ? t('A hidden place', '发现隐藏地点') : t('Something new', '新的收获')}</div>
      <h2 style={{ margin: '2px 0' }}>{q ? t(q.en, q.zh) : t(...more![0])}</h2>
      {q ? <div style={{ display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center' }}><span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>{q.gold > 0 && <><Ico id="coin" s={24} />+{q.gold}</>}</span>{q.items?.map((i) => <span key={i.id} style={{ display: 'flex', gap: 4, alignItems: 'center' }}><Ico id={i.id} s={24} />{t(...NAME(i.id))} ×{i.n}</span>)}{q.furni && <span>{t(...furniName(q.furni[0], q.furni[1]))}</span>}</div> : <div style={{ whiteSpace: 'normal', maxWidth: 420 }}>{t(...more![1])}</div>}
    </div>
  );
}
function Place({ text }: { text: string }) {
  const [on, set] = useState(true);
  useEffect(() => { const h = setTimeout(() => set(false), 2600); return () => clearTimeout(h); }, []);
  return on ? <div className="ii-tag ii-pop" style={{ position: 'absolute', top: view.w < 760 ? 148 : view.h < 520 ? 60 : 14, ...(view.w < 760 ? { left: 10 } : { left: '50%', translate: '-50% 0' }), padding: '0 14px', whiteSpace: 'nowrap', textAlign: 'center', fontSize: 18 }}>{text}</div> : null;
}
function Toasts({ g, t }: P) {
  return (
    <div style={{ position: 'absolute', left: 10, /* on a small screen the panel's buttons are at the bottom: keep off them */ ...(g.panel ? { ...(view.h < 520 ? { bottom: 8 } : { top: 4 }), zIndex: 3 } : g.aside ? { top: 10 } : { bottom: 90 }), display: 'flex', flexDirection: 'column', gap: 5, maxWidth: 340 }} aria-live="polite">
      {g.toasts.map((x) => (
        <div key={x.id} className="ii-tag ii-toast" style={{ display: 'flex', gap: 8, padding: x.icon ? '0 8px 0 0' : '0 8px', alignItems: 'center', color: x.warn ? 'var(--red)' : undefined }}>{x.icon && <Ico id={x.icon} s={24} />}<span>{t(...x.text)}{x.n && x.n > 1 ? ' ×' + x.n : ''}</span></div>
      ))}
    </div>
  );
}

// -------------------------------------------------------------- bag, chest
const CATS: [string, [string, string], Cat[] | null][] = [['all', ['All', '全部'], null], ['tool', ['Tools', '工具'], ['tool', 'place']], ['seed', ['Seeds', '种子'], ['seed']], ['crop', ['Harvest', '收成'], ['crop', 'fruit', 'goods', 'food', 'fish']], ['mat', ['Materials', '材料'], ['material', 'ore']]];
/** Slots that take a drag, or a tap to lift and a tap to put down. */
function Grids({ g, t, boxes, narrow, cat = 'all', find = '', children }: P & { find?: string; boxes: { bag: (S.Stack | null)[]; title?: string; hot?: boolean }[]; narrow: boolean; cat?: string; children?: (sel: { bag: (S.Stack | null)[]; i: number } | null, clear: () => void) => ReactNode }) {
  const [up, lift] = useState<{ b: number; i: number } | null>(null);
  const downAt = useRef<{ b: number; i: number } | null>(null), [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const cats = CATS.find((c) => c[0] === cat)![2], word = find.trim().toLowerCase();
  const drop = (b: number, i: number) => {
    const from = downAt.current;
    downAt.current = null; setGhost(null);
    if (!from) return;
    if (from.b !== b || from.i !== i) { if (boxes[from.b].bag[from.i]) { S.move(boxes[from.b].bag, from.i, boxes[b].bag, i); cue('pick'); } lift(null); g.touch(); return; }
    if (up && (up.b !== b || up.i !== i) && boxes[up.b].bag[up.i]) { S.move(boxes[up.b].bag, up.i, boxes[b].bag, i); cue('pick'); lift(null); g.touch(); return; }
    lift(up && up.b === b && up.i === i ? null : boxes[b].bag[i] ? { b, i } : null);
    cue('tick');
  };
  useEffect(() => { const end = () => { setTimeout(() => { downAt.current = null; setGhost(null); }, 0); }; addEventListener('pointerup', end); return () => removeEventListener('pointerup', end); }, []);
  const cur = up && boxes[up.b]?.bag[up.i] ? { bag: boxes[up.b].bag, i: up.i } : null;
  const held = downAt.current && ghost ? boxes[downAt.current.b].bag[downAt.current.i] : null;
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 16 }} onPointerMove={(e) => { if (downAt.current) setGhost({ x: e.clientX / view.k, y: e.clientY / view.k }); }}>
      <div>
        {boxes.map((bx, b) => (
          <div key={b} style={{ marginBottom: 12 }}>
            {bx.title && <h3 style={{ marginBottom: 6 }}>{bx.title}</h3>}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${narrow ? 6 : 9},48px)`, gap: 4 }}>
              {bx.bag.map((s, i) => (
                <div key={i} style={{ marginBottom: bx.hot && !narrow && i < 9 ? 8 : 0 }}>
                  <Slot b={s} on={up?.b === b && up.i === i} dim={!!s && (!!cats && !cats.includes(ITEMS[s.id].cat) || !!word && !NAME(s.id).some((x) => x.toLowerCase().includes(word)))} k={bx.hot && i < 9 && !narrow ? String(i + 1) : undefined} label={s ? t(...NAME(s.id)) : t('Empty', '空')}
                    onDown={(e) => { (e.target as Element).releasePointerCapture?.(e.pointerId); downAt.current = { b, i }; }} onUp={() => drop(b, i)} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ width: narrow ? '100%' : 232, minHeight: 150 }}>{children?.(cur, () => lift(null))}</div>
      {held && ghost && <div style={{ position: 'fixed', left: ghost.x - 20, top: ghost.y - 20, pointerEvents: 'none', zIndex: 9 }}><Ico id={held.id} s={40} /></div>}
    </div>
  );
}
const full = (g: Game) => g.say(['It’s full', '放不下了'], { warn: true });
const CAT_NAME: Record<Cat, [string, string]> = { tool: ['Tool', '工具'], seed: ['Seed', '种子'], crop: ['Crop', '作物'], fruit: ['Fruit', '水果'], goods: ['Farm goods', '农产品'], material: ['Material', '材料'], ore: ['Mineral', '矿物'], place: ['Place it', '可摆放'], food: ['Food', '食物'], fish: ['Fish', '鱼'], bug: ['Insect', '昆虫'], relic: ['Fossil or relic', '化石文物'], rare: ['Curio', '珍奇'] };
function Card({ id, t, children }: { id: string; t: P['t']; children?: ReactNode }) {
  const it = ITEMS[id];
  return (
    <div className="ii-tag" style={{ padding: 6 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Ico id={id} s={48} /><div><h3>{t(it.en, it.zh)}</h3><span style={{ color: 'var(--ink2)' }}>{t(...CAT_NAME[it.cat])}</span></div></div>
      <p style={{ margin: '8px 0' }}>{t(...it.d)}</p>
      <div style={{ display: 'flex', columnGap: 14, flexWrap: 'wrap', whiteSpace: 'nowrap', color: 'var(--ink2)' }}>{it.sell ? <span style={{ display: 'flex', gap: 4 }}><Ico id="coin" s={16} />{t('Sells for ', '卖价 ')}{it.sell}</span> : null}{it.energy ? <span style={{ display: 'flex', gap: 4 }}><Ico id="bolt" s={16} />{t('Speed boost ', '脚步轻快 ')}{60 + it.energy * 2}{t(' min', ' 分钟')}</span> : null}</div>
      {children && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{children}</div>}
    </div>
  );
}
const Btn = ({ children, quiet, ...o }: { children: ReactNode; quiet?: boolean; disabled?: boolean; autoFocus?: boolean; onClick: () => void }) => <button className="ii-btn" data-quiet={!!quiet} {...o}>{children}</button>;
function BagTab({ g, t, narrow }: P & { narrow: boolean }) {
  const [cat, setCat] = useState('all'), [find, look] = useState(''), s = g.s;
  return (
    <>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
        {CATS.map(([k, l]) => <Btn key={k} quiet={cat !== k} onClick={() => { setCat(k); cue('tick'); }}>{t(...l)}</Btn>)}
        <span style={{ flex: 1 }} /><input className="ii-in" value={find} onChange={(e) => look(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { look(''); e.currentTarget.blur(); } }} placeholder={t('Search items', '搜索物品')} aria-label={t('Search items', '搜索物品')} style={{ width: 130 }} /><Btn onClick={() => { S.sortBag(s.bag); cue('page'); g.touch(); }}>{t('Sort', '整理')}</Btn>
      </div>
      <Grids g={g} t={t} narrow={narrow} cat={cat} find={find} boxes={[{ bag: s.bag, hot: true }]}>
        {(cur, clear) => cur ? <Card id={cur.bag[cur.i]!.id} t={t}>
          {ITEMS[cur.bag[cur.i]!.id].energy && <Btn onClick={() => { if (g.tell(S.eat(s, cur.i))) cue('loot'); }}>{t('Eat', '吃掉')}</Btn>}
          {cur.i >= S.BAR && <Btn quiet={guideNow(s)?.at.glow !== 'bag'} onClick={() => { let j = s.bag.slice(0, S.BAR).findIndex((b) => !b); if (j < 0) j = s.sel; S.move(s.bag, cur.i, s.bag, j); clear(); cue('pick'); g.touch(); }}>{t('Move to toolbar', '放到快捷栏')}</Btn>}
        </Card> : <p style={{ color: 'var(--ink2)' }}>{t('Tap an item to see what it does, then tap another slot to move it. You can also drag. The top row is your toolbar.', '点一下看说明，再点另一格就能移动，也可以直接拖。第一行就是手边的快捷栏。')}</p>}
      </Grids>
      {!s.bag.some(Boolean) && <p style={{ margin: '0 0 6px' }}>{t('Nothing in here yet. Tools and seeds come from the general store in town.', '背包还是空的。工具和种子都能在镇上的杂货店买到。')}</p>}
      <StoryThings g={g} t={t} />
    </>
  );
}
/** A task's words, with the keys the player really uses. */
const keyed = (s: string, g: Game, t: P['t']) => s.replace(/(按 |[Pp]ress )([ER])\b/g, (_m, w: string, k: string) => w + keyName(keyOf(k === 'E' ? 'act' : 'wide', g.cfg.keys), t));
function QuestTab({ g, t }: P) {
  const s = g.s, list = S.QUESTS.filter((q) => s.quests[q.id] && !s.quests[q.id]!.early && (!q.later || s.quests[q.id]!.claimed)).sort((a, b) => +!!s.quests[a.id]!.claimed - +!!s.quests[b.id]!.claimed);
  const [id, pick] = useState<string>('story'), q = S.QUESTS.find((x) => x.id === id) ?? list[0], st = s.quests[q.id]!;
  const follow = tracks(g).find((x) => x.key === (id === 'story' ? 'story' : id.startsWith('side_') ? id : 'q:' + id)), on = follow && (g.s.track ?? tracks(g)[0]?.key) === follow.key;
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 16 }}>
      <div style={{ width: view.h < 520 && view.w > 600 ? 184 : 260 }}><button className="ii-row" data-on={id === 'story'} onClick={() => { pick('story'); cue('tick'); }}><Ico id="star" s={24} /><span style={{ flex: 1 }}>{t('The story', '主线故事')}</span></button><button className="ii-row" data-on={id === 'board'} onClick={() => { pick('board'); cue('tick'); }}><Ico id="heart" s={24} /><span style={{ flex: 1 }}>{t('Neighbor requests', '镇上的委托')}</span></button>{sideList(s).map((d) => <button key={d.id} className="ii-row" data-on={id === 'side_' + d.id} onClick={() => { pick('side_' + d.id); cue('tick'); }}><Ico id={d.icon} s={24} /><span style={{ flex: 1 }}>{t(...d.title)}</span></button>)}{list.map((x) => { const e = s.quests[x.id]!; return <button key={x.id} className="ii-row" data-on={x.id === id} onClick={() => { pick(x.id); cue('tick'); }}><Ico id={e.claimed ? 'star' : 'scroll'} s={24} /><span style={{ flex: 1, opacity: e.claimed ? 0.6 : 1 }}>{t(x.en, x.zh)}</span><span style={{ color: e.done ? 'var(--grn)' : 'var(--ink2)' }}>{e.claimed ? t('Done', '已完成') : e.n + '/' + x.goal}</span></button>; })}</div>
      <div className="ii-tag" style={{ flex: 1, padding: 10, minWidth: 260 }}>{follow && <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}><Btn quiet={!!on} onClick={() => { delete s.trackStep; delete s.pin; if (on) s.track = 'none'; else { s.track = follow.key; g.setCfg({ card: true }); } cue('pick'); g.save(); g.touch(); if (!on) g.open(null); }}>{on ? t('Stop following', '取消追踪') : t('Follow this task', '追踪任务')}</Btn></div>}{id === 'story' ? <StoryPage g={g} t={t} /> : id === 'board' ? <Board g={g} t={t} /> : id.startsWith('side_') ? <SidePage g={g} t={t} d={sideList(s).find((d) => 'side_' + d.id === id)!} /> : <>
        <h2>{t(q.en, q.zh)}</h2><p style={{ margin: '10px 0' }}>{keyed(t(q.de, q.dz), g, t)}</p>
        <div className="ii-bar"><i style={{ width: (st.n / q.goal) * 100 + '%' }} /></div><p style={{ margin: '4px 0 12px' }}>{st.n} / {q.goal}</p>
        <h3>{t('Reward', '报酬')}</h3>
        <div style={{ display: 'flex', gap: 16, margin: '8px 0 14px', alignItems: 'center' }}><span style={{ display: 'flex', gap: 5, alignItems: 'center' }}><Ico id="coin" s={24} />{q.gold}</span>{q.items?.map((i) => <span key={i.id} style={{ display: 'flex', gap: 5, alignItems: 'center' }}><Ico id={i.id} />{t(...NAME(i.id))} ×{i.n}</span>)}{q.furni && <span>{t('Furniture: ', '家具：')}{t(...furniName(...q.furni))}</span>}</div>
        <p style={{ color: 'var(--ink2)', fontSize: 14 }}>{st.claimed ? t('Received.', '已经拿到了。') : t('You get it as soon as the task is done. There’s no time limit.', '做完自动到账。不用急，这里的事都没有期限。')}</p></>}
      </div>
    </div>
  );
}
function CraftTab({ g, t }: P) {
  const [i, pick] = useState(0), r = RECIPES[i];
  const able = r.need.every(([id, n]) => S.count(g.s, id) >= n);
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,60px)', gap: 10, alignContent: 'start' }}>{RECIPES.map((x, k) => { const ok = x.need.every(([id, n]) => S.count(g.s, id) >= n); return <Slot key={x.id} b={{ id: x.id, n: x.n }} on={k === i} dim={!ok && k !== i} label={t(...NAME(x.id))} onDown={() => { pick(k); cue('tick'); }} />; })}</div>
      <div style={{ flex: 1, minWidth: 0 }}><Card id={r.id} t={t}>
        <div style={{ width: '100%' }}>{r.need.map(([id, n]) => { const h = S.count(g.s, id); return <div key={id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Ico id={id} s={24} /><span style={{ flex: 1 }}>{t(...NAME(id))}</span><span style={{ color: h >= n ? 'var(--grn)' : 'var(--red)' }}>{h}/{n}</span></div>; })}</div>
        <Btn disabled={!able} onClick={() => { if (g.tell(S.craft(g.s, r))) cue('house'); }}>{t('Make ', '制作 ')}{r.n > 1 ? '×' + r.n : ''}</Btn>
      </Card></div>
    </div>
  );
}
function PetTab({ g, t }: P) {
  const [act, set] = useState('idle'), [called, call] = useState(g.s.petName ?? '');
  const acts: [string, [string, string]][] = [['idle', ['Stand', '站立']], ['walk', ['Walk', '走']], ['run', ['Run', '跑']], ['sit', ['Sit', '坐']], ['lie', ['Lie', '趴']], ['sleep', ['Sleep', '睡']], ['eat', ['Eat', '进食']], ['drink', ['Drink', '喝水']], ['stretch', ['Stretch', '伸懒腰']], ['happy', ['Pet', '抚摸']]];
  return (
    <div>
      {!g.s.tale.pet ? <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}><p style={{ margin: 0 }}>{t('Somebody small has been sitting on your step every evening. Will you let it in?', '每天傍晚，都有个小家伙蹲在你家台阶上。要不要让它进来？')}</p><PetPick t={t} low={view.h < 520} value={g.s.pet} done={(k, v) => { adopt(g, k, v); cue('loot'); }} /></div> : <div className="ii-cols" style={{ display: 'flex', gap: 18 }}>
        <div style={{ textAlign: 'center' }}><PetShot k={g.s.pet} act={act} big /><h2>{t(...petCalled(g.s))}</h2><input className="ii-in" maxLength={12} value={called} placeholder={t('Give it a name', '给它起个名字')} aria-label={t('Pet’s name', '宠物的名字')} onChange={(e) => { call(e.target.value); g.s.petName = e.target.value.replace(/[{}<>]/g, '').trim() || undefined; g.touch(); }} style={{ width: 170, textAlign: 'center', height: 40, marginTop: 4 }} /><div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 290, margin: '8px auto 0', justifyContent: 'center' }}>{acts.map(([k, l]) => <button key={k} className="ii-tag" aria-pressed={act === k} style={{ padding: '0 4px' }} onClick={() => set(k)}>{t(...l)}</button>)}</div></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(88px,1fr))', flex: 1, gap: 6, alignContent: 'start' }}>{PETS.map((k) => <button key={k} className="ii-tag" aria-pressed={g.s.pet === k} style={{ display: 'grid', placeItems: 'center' }} onClick={() => { g.s.pet = k; g.on.pet?.(k); cue('loot'); g.touch(); }}><PetShot k={k} act="idle" /><span>{t(...PET_NAME[k])}</span></button>)}</div>
      </div>}
    </div>
  );
}
const UNITS: [string, string][] = [['Polynomial and rational functions', '多项式与有理函数'], ['Exponentials and logarithms', '指数与对数函数'], ['Trigonometry and polar', '三角函数与极坐标'], ['Parameters, vectors, matrices', '参数、向量与矩阵']];
function LearnTab({ g, t }: P) {
  const l = g.s.learn;
  const ask = (a: Parameters<Game['open']>[0]) => g.open(a);
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 18 }}>
      <div style={{ width: 380 }}>
        {UNITS.map((u, i) => { const [r, n] = l.units['u' + (i + 1)] ?? [0, 0]; return (
          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
            <div style={{ flex: 1 }}><div style={{ display: 'flex' }}><span style={{ flex: 1 }}>{i + 1} · {t(...u)}{g.s.certs['u' + (i + 1)] && <img src={iconUrl('star')} title={t('Certificate', '结业证书')} alt={t('Certificate', '结业证书')} style={{ width: 18, height: 18, marginLeft: 6, verticalAlign: -3 }} />}</span><span style={{ color: 'var(--ink2)' }}>{r}/{n}</span></div><div className="ii-bar"><i style={{ width: (n ? r / n : 0) * 100 + '%' }} /></div></div>
            <Btn quiet onClick={() => ask({ k: 'quiz', ask: { where: ['Practice', '练习'], unit: i + 1 } })}>{t('Practice', '练习')}</Btn>
          </div>
        ); })}
      </div>
      <div className="ii-tag" style={{ flex: 1, minWidth: 250, padding: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 22 }}><Ico id="star" />{l.stars}<span style={{ fontSize: 16, color: 'var(--ink2)' }}>{t('stars', '学习星')}</span></div>
        <p style={{ margin: '8px 0' }}>{t(`${l.asked} answered, ${l.right} correct. Current streak: ${l.streak}.`, `共答 ${l.asked} 题，答对 ${l.right} 题，当前连对 ${l.streak} 题。`)}</p>
        <h3>{t('Today', '今天')}</h3>
        <p style={{ margin: '4px 0 8px' }}>{t('Get three right in one day: +60 coins.', '一天答对 3 题，得 60 金币。')} {Math.min(3, l.daily.right)}/3</p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Btn disabled={l.daily.claimed || l.daily.right < 3} onClick={() => { l.daily.claimed = true; g.s.gold += 60; cue('coin'); g.touch(); }}>{l.daily.claimed ? t('Claimed', '已领取') : t('Claim', '领取')}</Btn>
          <Btn quiet disabled={!l.wrong.length} onClick={() => ask({ k: 'quiz', ask: { where: ['Review', '错题复习'], review: true } })}>{t('Review mistakes ', '错题本 ')}{l.wrong.length}</Btn>
        </div>
        <p style={{ color: 'var(--ink2)', marginTop: 12, fontSize: 14 }}>{theSite()?.user ? t('These problems come from the O2I question bank. Your island answers are kept in your account, separate from Practice and Arena.', '题目来自网站原有题库。岛上的答题记录存在你的账号里，和练习、Arena 分开。') : t('These problems come from the O2I question bank. Results are kept only on this device.', '题目来自网站原有题库。成绩只保存在这台设备上。')}</p>
      </div>
    </div>
  );
}
function SetTab({ g, t }: P) {
  const { language, setLanguage } = useLanguage() as { language?: string; setLanguage?: (l: string) => void };
  const [snd, setS] = useState(soundSettings()), [sure, ask] = useState(false), [page, turn] = useState<'main' | 'keys'>('main');
  const touchy = matchMedia('(pointer: coarse)').matches, kn = (id: KeyId) => keyName(keyOf(id, g.cfg.keys), t);
  if (page === 'keys') return <KeysPage g={g} t={t} back={() => turn('main')} />;
  const vol = (k: 'music' | 'effects' | 'ambience', l: [string, string]) => <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 36 }}><span style={{ width: 90 }}>{t(...l)}</span><input type="range" min={0} max={1} step={0.05} value={(snd as unknown as Record<string, number>)[k]} style={{ flex: 1, accentColor: '#b8742c', pointerEvents: 'auto' }} onChange={(e) => { enableIslandSound(); setSound({ [k]: +e.target.value }); setS({ ...soundSettings() }); }} /></label>;
  const pickOne = <T,>(v: T, now: T, l: string, f: () => void) => <Btn quiet={v !== now} onClick={() => { f(); cue('tick'); }}>{l}</Btn>;
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 22 }}>
      <div style={{ width: 340 }}>
        <h3>{t('Sound', '声音')}</h3>{vol('music', ['Music', '音乐'])}{vol('effects', ['Effects', '音效'])}{vol('ambience', ['Nature', '环境声'])}
        <h3 style={{ marginTop: 12 }}>{t('Interface size', '界面大小')}</h3><div style={{ display: 'flex', gap: 5, margin: '6px 0' }}>{([1, 1.15, 1.3] as const).map((v, i) => <span key={v}>{pickOne(v, g.cfg.ui, t(['Normal', 'Larger', 'Largest'][i], ['标准', '大', '特大'][i]), () => g.setCfg({ ui: v }))}</span>)}</div>
        <h3 style={{ marginTop: 12 }}>{t('Day length', '一天的快慢')}</h3><div style={{ display: 'flex', gap: 5, margin: '6px 0' }}>{pickOne(1, g.cfg.clock, t('Normal', '标准'), () => g.setCfg({ clock: 1 }))}{pickOne(0.5, g.cfg.clock, t('Slow', '慢'), () => g.setCfg({ clock: 0.5 }))}</div>
        <h3 style={{ marginTop: 12 }}>{t('Motion', '画面动态')}</h3><div style={{ display: 'flex', gap: 5, margin: '6px 0' }}>{pickOne(false, g.cfg.calm, t('Normal', '标准'), () => g.setCfg({ calm: false }))}{pickOne(true, g.cfg.calm, t('Reduced', '减少动画'), () => g.setCfg({ calm: true }))}</div>
        <h3 style={{ marginTop: 12 }}>{t('Names over buildings', '建筑名称')}</h3><div style={{ display: 'flex', gap: 5, margin: '6px 0', flexWrap: 'wrap' }}>{(['auto', 'always', 'near', 'off'] as const).map((v, i) => <span key={v}>{pickOne(v, g.cfg.names ?? 'auto', t(['Auto', 'Always', 'When near', 'Off'][i], ['自动', '一直显示', '仅靠近时', '关闭'][i]), () => g.setCfg({ names: v }))}</span>)}</div>
        <h3 style={{ marginTop: 12 }}>{t('Trail on the ground', '地面路线')}</h3><div style={{ display: 'flex', gap: 5, margin: '6px 0' }}>{pickOne(true, g.cfg.trail !== false, t('Show', '显示'), () => g.setCfg({ trail: true }))}{pickOne(false, g.cfg.trail !== false, t('Arrow only', '只留箭头'), () => g.setCfg({ trail: false }))}</div>
        {setLanguage && <><h3 style={{ marginTop: 12 }}>{t('Language', '语言')}</h3><div style={{ display: 'flex', gap: 5, margin: '6px 0' }}>{pickOne('zh', language, '中文', () => setLanguage('zh'))}{pickOne('en', language, 'English', () => setLanguage('en'))}</div></>}
      </div>
      <div style={{ flex: 1, minWidth: 260 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><h3 style={{ flex: 1 }}>{t('How to play', '操作')}</h3>{!touchy && <Btn quiet onClick={() => { turn('keys'); cue('page'); }}>{t('Change keys', '修改按键')}</Btn>}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 14px', margin: '6px 0 12px' }}>{([[(['up', 'left', 'down', 'right'] as KeyId[]).map(kn).join(''), ['Walk', '走路']], [kn('run'), ['Run', '跑']], [kn('use') + t(' / click', ' / 点击'), ['Use the item in your hand (hold to repeat)', '用手里的东西，按住可以连续用']], [kn('act'), ['Talk, open, pick up, enter', '说话、打开、采摘、进门']], [kn('wide'), ['Tools: one tile or nine', '工具范围：一格或九格']], [t('1–9 / wheel', '1–9 / 滚轮'), ['Pick a toolbar slot', '切换快捷栏']], [(['bag', 'map', 'quests', 'craft', 'pets', 'learn', 'guide'] as KeyId[]).map(kn).join(' '), ['Bag, map, tasks, craft, pets, learning, handbook', '背包、地图、任务、制作、伙伴、学习、手册']], ['Esc', ['Close, or open settings', '关闭，或打开设置']]] as [string, [string, string]][]).filter(([k]) => !matchMedia('(pointer: coarse)').matches || k === 'none').concat(matchMedia('(pointer: coarse)').matches ? [[t('Drag', '拖动'), ['Press and hold to walk that way', '按住前方的地面走路']], [t('Big button', '大按钮'), ['Use the item in your hand (hold to repeat)', '用手里的东西，按住可以连续用']], [t('Hand', '小手'), ['Talk, open, pick up, enter', '说话、打开、采摘、进门']]] : []).map(([k, l]) => [<span key={k} style={{ color: '#8c4a1c' }}>{k}</span>, <span key={k + 'd'}>{t(...l)}</span>])}</div>
        {import.meta.env.DEV && <><h3>{t('Try a ready-made farm', '试试排好的农场')}</h3>
        <p style={{ color: 'var(--ink2)', margin: '4px 0', fontSize: 14 }}>{t('This replaces your current fields. You can still change anything afterward.', '会换掉现在田里的作物，换完照样可以继续种。')}</p>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>{([['A', ['Family', '家庭']], ['B', ['Large', '规模']], ['C', ['Free', '自由']]] as ['A' | 'B' | 'C', [string, string]][]).map(([k, l]) => <Btn key={k} quiet onClick={() => { g.on.layout?.(k); g.open(null); }}>{k} {t(...l)}</Btn>)}</div></>}
        <div style={{ marginTop: 16, display: 'flex', gap: 6, flexWrap: 'wrap' }}><Btn onClick={() => { g.save(); cue('loot'); const w = theSite(); if (!w?.user) { g.say(['Saved on this device', '已保存在这台设备上'], { icon: 'book' }); return; } void w.push().then((ok) => g.say(ok ? ['Saved to your account', '已保存到你的账号'] : ['Saved on this device. Your account will catch up later.', '已保存在这台设备上，稍后会同步到账号。'], { icon: 'book' })); }}>{t('Save', '保存')}</Btn>{theSite() && <Btn quiet onClick={() => { g.save(); theSite()!.leave(); }}>{t('Back to O2I', '回到 O2I 网站')}</Btn>}{sure ? <><Btn onClick={() => { g.restart(); g.open(null); }}>{t('Yes, start over', '确定重来')}</Btn><Btn quiet onClick={() => ask(false)}>{t('Keep mine', '不了')}</Btn></> : <Btn quiet onClick={() => ask(true)}>{t('Start over', '重新开始')}</Btn>}<Btn quiet onClick={() => g.open({ k: 'title' })}>{t('Title', '回到标题')}</Btn></div>
      </div>
    </div>
  );
}
/** Choose the keys: press the one wanted; Esc leaves it as it was. */
function KeysPage({ g, t, back }: P & { back: () => void }) {
  const [on, wait] = useState<KeyId | null>(null), [no, refuse] = useState(false);
  useEffect(() => {
    if (!on) return;
    const f = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { wait(null); refuse(false); return; } const m = bind(g.cfg.keys, on, e.key); if (!m) { refuse(true); return; } g.setCfg({ keys: m }); cue('pick'); wait(null); refuse(false); };
    addEventListener('keydown', f, true);
    return () => removeEventListener('keydown', f, true);
  }, [on, g]);
  return (
    <div>
      <p style={{ color: 'var(--ink2)', marginBottom: 8, minHeight: 24 }}>{no ? t('The game already uses that key. Try another one.', '这个键有固定用途，换一个试试。') : on ? t('Press the new key. Esc cancels.', '按下想用的键。按 Esc 保持不变。') : t('Choose an action, then press a key. Arrow keys, 1–9, Enter and Esc always work.', '先点一项，再按想用的键。方向键、1–9、回车和 Esc 一直可用。')}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(330px,1fr))', gap: '2px 18px' }}>{KEYS.map(([id, , l]) => <button key={id} className="ii-row" data-on={on === id} onClick={() => { wait(id); refuse(false); cue('tick'); }}><span style={{ flex: 1 }}>{t(...l)}</span><span style={{ background: on === id ? '#b8742c' : '#5a3620', color: '#fff4cc', padding: '2px 10px', minWidth: 44, textAlign: 'center' }}>{on === id ? '…' : keyName(keyOf(id, g.cfg.keys), t)}</span></button>)}</div>
      <div style={{ display: 'flex', gap: 6, marginTop: 14 }}><Btn onClick={back}>{t('Done', '完成')}</Btn><Btn quiet onClick={() => { g.setCfg({ keys: undefined }); wait(null); cue('page'); }}>{t('Reset to default', '恢复默认')}</Btn></div>
    </div>
  );
}
function Book({ g, t, tab, narrow }: P & { tab: Tab; narrow: boolean }) {
  const T = TABS.find((x) => x[0] === tab)!, low = view.h < 520;
  return (
    <div style={{ maxWidth: '100%', maxHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', paddingLeft: 14, alignItems: 'flex-end' }} role="tablist">{TABS.map(([k, ic, l]) => <button key={k} role="tab" aria-selected={k === tab} className="ii-tab" data-on={k === tab} title={t(...l)} aria-label={t(...l)} onClick={() => { cue('page'); g.open({ k: 'book', tab: k }); }}><Ico id={ic} s={28} /></button>)}{low && <button className="ii-dark" aria-label={t('Close', '关闭')} onClick={() => g.open(null)} style={{ marginLeft: 'auto', width: 44, height: 40, display: 'grid', placeItems: 'center', marginRight: 6 }}>✕</button>}</div>
      <div className="ii-wood ii-pop" key={tab} style={{ padding: 12, width: narrow ? '100%' : tab === 'map' ? 1040 : 880, maxWidth: '100%', minHeight: narrow || view.h < 600 ? 0 : 480 }}>
        {!low && <Head t={t} title={t(...T[2])} close={() => g.open(null)} />}
        {tab === 'guide' ? <Handbook g={g} t={t} narrow={narrow} /> : tab === 'bag' ? <BagTab g={g} t={t} narrow={narrow} /> : tab === 'map' ? <WorldMap g={g} t={t} /> : tab === 'quests' ? <QuestTab g={g} t={t} /> : tab === 'craft' ? <CraftTab g={g} t={t} /> : tab === 'pets' ? <PetTab g={g} t={t} /> : tab === 'people' ? <PeopleTab g={g} t={t} narrow={narrow} /> : tab === 'learn' ? <LearnTab g={g} t={t} /> : <SetTab g={g} t={t} />}
      </div>
    </div>
  );
}
const Head = ({ title, close, t, children }: { title: string; close: () => void; t: P['t']; children?: ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: view.h < 520 ? 2 : 12 }}><h2 style={{ flex: 1 }}>{title}</h2>{children}<button className="ii-btn" data-quiet="true" aria-label={t('Close', '关闭')} onClick={close} style={{ minWidth: 44, padding: '2px 6px' }}>✕</button></div>
);

// ------------------------------------------------------------------ shops
/** A question with a few answers; as in a talk, the number keys pick one too. */
function Choose({ t, p, close }: { t: P['t']; p: Extract<Panel, { k: 'choice' }>; close: () => void }) {
  const many = p.options.length > 1 && !matchMedia('(pointer: coarse)').matches;
  useEffect(() => { const k = (e: KeyboardEvent) => { const o = /^[1-9]$/.test(e.key) && !e.repeat && !(e.target instanceof HTMLInputElement) && p.options[+e.key - 1]; if (o) { e.preventDefault(); e.stopPropagation(); cue('pick'); o.run(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [p]);
  return <div className="ii-wood ii-pop" style={{ padding: 14, width: 'min(460px,100%)' }}><Head t={t} title={t(...p.title)} close={close} /><p style={{ marginBottom: 14 }}>{t(...p.body)}</p><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{p.options.map((o, i) => <Btn key={i} autoFocus={i === 0} quiet={i > 0} onClick={() => o.run()}>{many && <span aria-hidden="true" style={{ opacity: 0.6, marginRight: 6 }}>{i + 1}</span>}{t(...o.label)}</Btn>)}</div></div>;
}
function Shop({ g, t, p, narrow }: P & { p: Extract<Panel, { k: 'shop' }>; narrow: boolean }) {
  const s = g.s, [mode, setMode] = useState<'buy' | 'sell'>('buy'), [id, pick] = useState<string>(p.kind === 'star' ? '0' : p.kind === 'smith' ? 'copperbar' : wantsOf(s).find((x) => p.stock.includes(x) && !S.owns(s, x)) ?? p.stock.find((x) => ITEMS[x].buy) ?? p.stock[0]), [n, setN] = useState(() => (p.kind !== 'star' && p.stock.includes('seed_carrot') && wantsOf(s).every((x) => x.startsWith('seed_') || S.owns(s, x)) && wantsOf(s).length ? 6 : 1)), [slot, setSlot] = useState(-1);
  const who = { name: call(p.who, 'me'), role: WHO[p.who].job };
  const bar = p.kind === 'smith' ? [['copperbar', 'copper'], ['ironbar', 'iron']] : [];
  // what the first days call for stands at the top, with a mark, until it is bought
  const store = p.stock.includes('hoe') && p.stock.includes('seed_carrot'), want = store ? wantsOf(s).filter((x) => p.stock.includes(x)) : [], goods = p.kind === 'star' ? [] : p.stock.filter((x) => ITEMS[x]?.buy).sort((a, b) => +want.includes(b) - +want.includes(a)), bought = (x: string) => S.owns(s, x) || (x.startsWith('seed_') && Object.values(s.tiles).some((q) => q.crop));
  const nextBuy = () => { const x = want.find((y) => !bought(y)); if (x) { pick(x); setN(x.startsWith('seed_') ? 6 : 1); } };
  const buyable = mode === 'buy' && p.kind !== 'star';
  const wrongSeason = id.startsWith('seed_') && !S.inSeason(id, s.day), low = view.h < 520;
  const turn = p.kind !== 'star' && <div style={{ display: 'flex', gap: 5, marginBottom: low ? 0 : 8 }}><Btn quiet={mode !== 'buy'} onClick={() => { setMode('buy'); cue('tick'); }}>{t('Buy', '买入')}</Btn><Btn quiet={mode !== 'sell'} onClick={() => { setMode('sell'); cue('tick'); }}>{t('Sell', '卖出')}</Btn></div>;
  return (
    <div className="ii-wood ii-pop" style={{ padding: 12, width: narrow ? '100%' : 800 }}>
      <Head t={t} title={t(...p.name)} close={() => g.open(null)}>{low && turn}<span style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 20 }}><Ico id={p.kind === 'star' ? 'star' : 'coin'} s={24} />{p.kind === 'star' ? s.learn.stars : s.gold}</span></Head>
      <div className="ii-cols" style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: 1 }}>
          {store && <Lend g={g} t={t} />}
          {!low && turn}
          {p.kind === 'star' ? S.PRIZES.map((z, i) => <button key={i} className="ii-row" data-on={id === String(i)} onClick={() => pick(String(i))}><Ico id={z.id} /><span style={{ flex: 1 }}>{t(...NAME(z.id))} ×{z.n}</span><Ico id="star" s={16} />{z.stars}</button>)
            : mode === 'buy' ? <div style={{ maxHeight: low ? view.h - 112 : 330, overflow: 'auto' }}>{bar.map(([b, o]) => <button key={b} className="ii-row" data-on={id === b} onClick={() => { pick(b); setN(1); }}><Ico id={b} /><span style={{ flex: 1 }}>{t(...NAME(b))}<br /><small style={{ color: 'var(--ink2)' }}>5 {t(...NAME(o))} + 1 {t(...NAME('coal'))}</small></span>{t('Smelt', '熔炼')}</button>)}{goods.map((x) => <button key={x} className={want.includes(x) && !bought(x) ? 'ii-row ii-want' : 'ii-row'} data-on={id === x} onClick={() => { pick(x); setN(want.includes(x) && x.startsWith('seed_') ? 6 : 1); cue('tick'); }}><Ico id={x} /><span style={{ flex: 1 }}>{t(...NAME(x))}{want.includes(x) && <small style={{ marginLeft: 8, color: bought(x) ? 'var(--grn)' : '#a83c20' }}>{bought(x) ? t('✓ got it', '✓ 有了') : x.startsWith('seed_') ? t('needed today · 6', '今天要用 · 6 粒') : t('needed today', '今天要用')}</small>}</span><Ico id="coin" s={16} /><span style={{ color: s.gold < ITEMS[x].buy! ? 'var(--red)' : undefined }}>{ITEMS[x].buy}</span></button>)}</div>
              : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,48px)', gap: 4 }}>{s.bag.map((b, i) => <Slot key={i} b={b} on={slot === i} dim={!!b && (!ITEMS[b.id].sell || ITEMS[b.id].cat === 'tool')} label={b ? t(...NAME(b.id)) : t('Empty', '空')} onDown={() => { setSlot(b ? i : -1); setN(1); }} />)}</div>}
        </div>
        <div style={{ width: narrow ? '100%' : 300 }}>
          <div style={{ display: low ? 'none' : 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><img src={portraitUrl(p.who, 1)} alt="" style={{ width: 72, height: 72 }} /><div>{t(...who.name)}<br /><span style={{ color: 'var(--ink2)' }}>{t(...who.role)}</span></div></div>
          {p.kind === 'star' ? <Card id={S.PRIZES[+id].id} t={t}><Btn disabled={s.learn.stars < S.PRIZES[+id].stars} onClick={() => { if (g.tell(S.redeem(s, +id))) cue('coin'); }}>{t('Exchange', '兑换')}</Btn></Card>
            : buyable ? <Card id={id} t={t}>
              {wrongSeason && <span style={{ color: 'var(--red)', width: '100%' }}>{t('Out of season outdoors, but fine in the greenhouse.', '这个季节只能种在温室里。')}</span>}
              {bar.some((b) => b[0] === id) ? <Btn onClick={() => { const o = bar.find((b) => b[0] === id)![1]; if (g.tell(S.craft(s, { id, n: 1, need: [[o, 5], ['coal', 1]] }))) cue('house'); }}>{t('Smelt one', '熔一块')}</Btn>
                : ITEMS[id].cat === 'tool' && S.owns(s, id) ? <span style={{ color: 'var(--grn)' }}>{t('You have one already.', '你已经有一件了。')}</span> : <>{ITEMS[id].cat !== 'tool' && <Num t={t} n={n} set={setN} max={Math.max(1, Math.min(99, Math.floor(s.gold / ITEMS[id].buy!)))} />}<Btn disabled={s.gold < ITEMS[id].buy! * n} onClick={() => { if (g.tell(S.buy(s, id, n))) { cue('coin'); if (want.includes(id)) nextBuy(); } }}>{t('Buy for ', '购买 ')}{ITEMS[id].buy! * n}</Btn></>}
              {want.length > 0 && want.every(bought) && <p style={{ width: '100%', margin: '6px 0 0', color: 'var(--grn)' }}>{t('That’s everything for today. Close the shop and open your bag.', '今天要用的齐了。合上货单，打开背包看看。')}</p>}
            </Card>
              : slot >= 0 && s.bag[slot] && ITEMS[s.bag[slot]!.id].sell && ITEMS[s.bag[slot]!.id].cat !== 'tool' ? <Card id={s.bag[slot]!.id} t={t}><Num t={t} n={Math.min(n, s.bag[slot]!.n)} set={setN} max={s.bag[slot]!.n} /><Btn onClick={() => { if (g.tell(S.sell(s, slot, Math.min(n, s.bag[slot]!.n)))) cue('coin'); }}>{t('Sell for ', '卖出 ')}{ITEMS[s.bag[slot]!.id].sell! * Math.min(n, s.bag[slot]!.n)}</Btn></Card>
                : <p>{t('Pick something from your bag.', '从背包里挑一样。')}</p>}
        </div>
      </div>
    </div>
  );
}
const Num = ({ n, set, max, t }: { n: number; set: (n: number) => void; max: number; t: P['t'] }) => <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Btn quiet disabled={n <= 1} onClick={() => set(Math.max(1, n - 1))}>－</Btn><span style={{ width: 34, textAlign: 'center', fontSize: 20 }}>{n}</span><Btn quiet disabled={n >= max} onClick={() => set(Math.min(max, n + 1))}>＋</Btn><Btn quiet disabled={n >= max} onClick={() => set(max)}>{t('Max', '最多')}</Btn></span>;
function Bin({ g, t, narrow }: P & { narrow: boolean }) {
  const s = g.s, total = s.bin.reduce((a, b) => a + ITEMS[b.id].sell! * b.n, 0);
  return (
    <div className="ii-wood ii-pop" style={{ padding: 12, width: narrow ? '100%' : 640 }}>
      <Head t={t} title={t('Shipping box', '出售箱')} close={() => g.open(null)} />
      <p style={{ margin: '0 0 8px' }}>{t('Tap an item to ship it. The boat picks everything up overnight, and you get paid in the morning.', '点一下放进去一组。夜里有船来收，第二天早上到账。')}</p>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', minHeight: 56, marginBottom: 8 }}>{s.bin.map((b, i) => <Slot key={b.id} b={b} label={t(...NAME(b.id))} onDown={() => { const left = S.give(s.bag, b.id, b.n); if (left) b.n = left; else s.bin.splice(i, 1); cue('pick'); g.touch(); }} />)}{!s.bin.length && <span style={{ color: 'var(--ink2)', alignSelf: 'center' }}>{t('Empty', '还是空的')}</span>}</div>
      <p style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '0 0 10px' }}><Ico id="coin" s={24} />{t('Tomorrow: ', '明早到账：')}{total}</p>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${narrow ? 6 : 9},48px)`, gap: 4 }}>{s.bag.map((b, i) => <Slot key={i} b={b} glow={!!b && !s.bin.length && guideNow(s)?.at.id === 'sell' && ITEMS[b.id].cat === 'crop'} dim={!!b && (!ITEMS[b.id].sell || ITEMS[b.id].cat === 'tool')} label={b ? t(...NAME(b.id)) : t('Empty', '空')} onDown={() => { if (b && g.tell(S.ship(s, i, b.n))) cue('loot'); }} />)}</div>
    </div>
  );
}

// ----------------------------------------------------------- conversation
function TalkBox({ g, t, p }: P & { p: Extract<Panel, { k: 'talk' }> }) {
  const says = p.talk.by?.[p.i] ?? p.talk.who, seen = p.talk.by ? !says : false, who = call(says, 'me'), line = t(...p.talk.lines[p.i]), last = p.i === p.talk.lines.length - 1;
  const [n, setN] = useState(0), tap = matchMedia('(pointer: coarse)').matches, face = view.w < 600 || view.h < 460 ? 72 : 120;
  useEffect(() => { setN(0); const h = setInterval(() => setN((v) => { if (v >= line.length) { clearInterval(h); return v; } if (v % 3 === 0) cue('tick'); return v + 1; }), 28); return () => clearInterval(h); }, [line]);
  const next = () => { if (n < line.length) setN(line.length); else if (!last) g.open({ ...p, i: p.i + 1 }); else if (!p.talk.then?.length) g.open(null); };
  useEffect(() => { const k = (e: KeyboardEvent) => { const c = e.key.toLowerCase(); if (c === 'e' || c === ' ' || c === 'enter') { if (last && n >= line.length && p.talk.then?.length) { if (p.talk.then.length === 1 && !e.repeat) { e.preventDefault(); e.stopPropagation(); cue('pick'); p.talk.then[0].run(); } return; } e.preventDefault(); e.stopPropagation(); if (!e.repeat) next(); } else if (last && n >= line.length && p.talk.then && +c >= 1 && +c <= p.talk.then.length) { e.stopPropagation(); p.talk.then[+c - 1].run(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 12, display: 'grid', placeItems: 'center', pointerEvents: 'none', padding: '0 10px' }}>
      <div className="ii-wood ii-pop" style={{ width: 'min(820px,100%)', padding: 10, display: 'flex', gap: 14, cursor: 'pointer' }} onClick={next}>
        <div style={{ textAlign: 'center', flex: 'none' }}>{(p.talk.note && !says) || seen ? <div style={{ width: face, height: face, outline: '4px solid #64381c', background: '#f3deb0', display: 'grid', placeItems: 'center' }}><Ico id={p.talk.note?.icon ?? 'scroll'} s={face < 100 ? 48 : 80} /></div> : <img src={portraitUrl(says, p.i % 2)} alt="" style={{ width: face, height: face, outline: '4px solid #64381c' }} />}<div style={{ marginTop: 8, maxWidth: face }}>{(p.talk.note && !says) || seen ? (p.talk.note ? t(...p.talk.note.title) : '') : t(...who)}</div></div>
        <div style={{ flex: 1, minHeight: face, display: 'flex', flexDirection: 'column' }}>
          {p.i === 0 && p.talk.hi && <p style={{ margin: '0 0 4px', fontSize: 15, lineHeight: 1.35, color: '#7a4a1c' }}>{g.s.me ?? t('You', '你')}{t(': ', '：')}{t(...p.talk.hi)}</p>}
          <p style={{ margin: 0, fontSize: face < 100 ? 17 : 19, flex: 1 }}>{line.slice(0, n)}</p>
          {n >= line.length && (last && p.talk.then?.length ? <div style={{ display: 'grid', gap: 4 }}>{p.talk.then.map((o, i) => <button key={i} className="ii-row" onClick={(e) => { e.stopPropagation(); cue('pick'); o.run(); }}><span style={{ color: '#8c4a1c' }}>{i + 1}</span>{t(...o.label)}</button>)}</div> : <span style={{ alignSelf: 'flex-end', color: 'var(--ink2)' }}>{tap ? (last ? t('Tap to close', '点一下结束') : t('Tap to go on', '点一下继续')) : last ? t('E close', 'E 结束') : t('E next', 'E 继续')} ▾</span>)}
        </div>
      </div>
    </div>
  );
}
function Night({ g, t, p }: P & { p: Extract<Panel, { k: 'night' }> }) {
  const s = g.s, r = p.report;
  return (
    <div className="ii-wood ii-pop" style={{ padding: 16, width: 'min(520px,100%)' }}>
      <h2 style={{ textAlign: 'center' }}>{t(SEASON[S.seasonOf(s.day)][0] + ' ' + S.dayOfSeason(s.day), SEASON[S.seasonOf(s.day)][1] + '季 ' + S.dayOfSeason(s.day) + ' 日')}</h2>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center', margin: '8px 0' }}><Ico id={SKY[s.weather][0]} />{t('Today: ', '今天：')}{t(...SKY[s.weather][1])}<span style={{ color: 'var(--ink2)' }}>{t('Tomorrow: ', '明天：')}{t(...SKY[s.tomorrow][1])}</span></div>
      <div className="ii-tag" style={{ padding: 8, margin: '8px 0' }}>{r.sold.length ? r.sold.map((b) => <div key={b.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Ico id={b.id} s={24} /><span style={{ flex: 1 }}>{t(...NAME(b.id))} ×{b.n}</span>{ITEMS[b.id].sell! * b.n}</div>) : <span style={{ color: 'var(--ink2)' }}>{t('You didn’t ship anything yesterday.', '昨天没有放东西进出售箱。')}</span>}{r.sold.length > 0 && <div style={{ display: 'flex', gap: 8, borderTop: '2px solid #c89c5c', marginTop: 6, paddingTop: 6 }}><Ico id="coin" s={24} /><span style={{ flex: 1 }}>{t('Earned', '到账')}</span>{r.earned}</div>}</div>
      {r.ripe > 0 && <p style={{ margin: '4px 0' }}>{t(`${r.ripe} crops are ready to harvest.`, `田里有 ${r.ripe} 格作物可以收了。`)}</p>}
      {r.news.includes('season') && <p style={{ margin: '4px 0' }}>{t('A new season has started. Ripe crops went into your bag, and anything still growing was returned as seeds.', '换季了。熟了的作物已经收进背包，没长成的变回了种子。')}</p>}
      <div style={{ textAlign: 'center', marginTop: 12 }}><Btn autoFocus onClick={() => { cue('morning'); g.open(null); }}>{t('Good morning', '开始新的一天')}</Btn></div>
    </div>
  );
}
/** The two things only the player can decide, for whoever went past the opening. */
function Setup({ g, t }: P) {
  const [step, set] = useState(g.s.tale.named ? 1 : 0), [name, type] = useState(g.s.me ?? '');
  const named = () => { g.s.me = name.replace(/[{}<>]/g, '').trim().slice(0, 12) || undefined; g.s.tale.named = 1; setMe(g.s.me); if (g.s.tale.new17 && !g.s.tale.pet) g.s.tale.petlater ??= g.s.day; if (g.s.tale.pet || g.s.tale.petlater) end(); else set(1); }; // whoever skips the story meets the animals later: on the step, or in the shop
  const end = () => g.open(null); // the card in the corner says what comes next
  return <div className="ii-veil">{step === 0 ? <div className="ii-wood ii-pop" style={{ padding: 18, textAlign: 'center', width: 'min(460px,100%)' }}><h2>{t('A letter with an ∞ brought you here', '一封画着 ∞ 的信，把你带到了这里')}</h2><p style={{ margin: '8px 0 12px' }}>{t('You came by ferry this morning, and the old farmhouse is yours now. What should people call you?', '你今早坐渡船上了岛，这间老农舍从此归你了。大家该怎么称呼你？')}</p><input className="ii-in" maxLength={12} value={name} placeholder={t('Your name', '你的名字')} aria-label={t('Your name', '你的名字')} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.nativeEvent.isComposing) named(); }} style={{ fontSize: 22, width: 'min(300px,100%)', textAlign: 'center', height: 50 }} /><div style={{ marginTop: 14 }}><Btn onClick={named}>{t('Next', '下一步')}</Btn></div></div>
    : <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}><PetPick t={t} low={view.h < 520} value={g.s.pet} done={(k, v) => { adopt(g, k, v); end(); }} /><Btn quiet onClick={() => { g.s.tale.petlater ??= g.s.day; end(); }}>{t('No pet for now', '先不养宠物')}</Btn></div>}</div>;
}
/** Dawn over the sea, and how far along the painting of the island is. */
function Loading({ t }: { t: P['t'] }) {
  const [k, set] = useState(0);
  useEffect(() => { const h = setInterval(() => set(progress()), 120); return () => clearInterval(h); }, []);
  const sky = ['#2c4a78', '#3c6494', '#5a88ac', '#86aebc', '#c4cdb4', '#f0d8a4', '#f6c88a'], sea = ['#3a8a9c', '#2c7490', '#225e80', '#1a4a6c', '#143a58'];
  const bands = (c: string[], a: number, b: number) => c.map((v, i) => `${v} ${a + ((b - a) * i) / c.length}% ${a + ((b - a) * (i + 1)) / c.length}%`).join(',');
  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: -1, background: `linear-gradient(${bands(sky, 0, 62)},${bands(sea, 62, 100)})` }} />
      <div className="ii-tag" style={{ padding: '6px 20px 10px', textAlign: 'center', width: 260 }}>{t('Unrolling the map…', '正在铺开地图……')}<div className="ii-bar" style={{ marginTop: 6 }}><i style={{ width: Math.round(6 + k * 90) + '%' }} /></div></div>
    </>
  );
}
function Title({ g, t, ready }: P & { ready: boolean }) {
  const [sure, ask] = useState(false);
  const go = (fresh = false) => { enableIslandSound(); cue('morning'); if (fresh || (!g.s.tale.opened && !g.s.tale.on)) playScene(g, 'opening'); else g.open(null); };
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto', background: 'linear-gradient(rgba(20,30,50,.25),rgba(20,30,50,.05) 40%,rgba(20,12,8,.6))', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: `${Math.max(16, view.h * 0.05)}px 12px ${view.h * 0.04}px` }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div className="ii-planks" style={{ padding: '14px 44px 18px', border: '6px solid #3a2012', boxShadow: 'inset 0 0 0 4px #b47a3c,0 10px 0 rgba(30,16,8,.45)' }}>
            <div style={{ fontSize: Math.min(76, view.w * 0.15), lineHeight: 1.1, color: '#ffe9a8', textShadow: '4px 0 #5a2c10,-4px 0 #5a2c10,0 4px #5a2c10,0 -4px #5a2c10,4px 8px #3a1c0a' }}>{t('Infinity Island', '无穷岛')}</div>
            <div style={{ color: '#fff4d6', fontSize: 18, marginTop: 8 }}>{t('Farm, explore, solve', '种地 · 逛岛 · 解题')}</div>
          </div>
          <img src={iconUrl('sunflower')} alt="" style={{ position: 'absolute', left: -26, bottom: -20, width: 64 }} /><img src={iconUrl('strawberry')} alt="" style={{ position: 'absolute', right: -22, bottom: -18, width: 48 }} />
        </div>
      </div>
      <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
        {!ready ? <Loading t={t} /> : sure ? <div className="ii-tag" style={{ padding: 10, textAlign: 'center' }}><p style={{ margin: '0 0 8px' }}>{theSite()?.user ? t('This will erase the farm saved in your account.', '会覆盖账号里现在的农场。') : t('This will erase the farm saved on this device.', '会覆盖这台设备上的农场。')}</p><div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}><Btn onClick={() => { g.restart(); go(true); }}>{t('Start over', '重新开始')}</Btn><Btn quiet onClick={() => ask(false)}>{t('Back', '返回')}</Btn></div></div>
          : <>{g.hadSave && <Btn onClick={() => go()}>{t(`Continue (Day ${g.s.day})`, `继续：第 ${g.s.day} 天`)}</Btn>}<Btn quiet={g.hadSave} onClick={() => (g.hadSave ? ask(true) : go(true))}>{t('New farm', '新的农场')}</Btn></>}
        <div style={{ color: '#fff4d6', textShadow: '1px 1px #2a1608', textAlign: 'center' }}>{theSite()?.user ? (theSite()!.state() === 'here' ? t('Your farm is saved on this device.', '农场保存在这台设备上。') : t('Your farm is saved to your account.', '农场保存在你的账号里。')) : theSite() ? t('You’re playing as a guest. Your farm is saved only on this device.', '你还没登录，农场只保存在这台设备上。') : t('Trial version. Saved only on this device; your real game isn’t affected.', '本地试玩版，只存在这台设备上，不会动正式存档。')}</div>
        {theSite() && <div style={{ display: 'flex', gap: 6 }}>{theSite()!.signIn && <Btn quiet onClick={() => theSite()!.signIn!()}>{t('Sign in', '登录')}</Btn>}<Btn quiet onClick={() => theSite()!.leave()}>{t('Back to O2I', '回到 O2I 网站')}</Btn></div>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- root
export default function Ui({ g, ready, prompt, place, where, touch }: { g: Game; ready: boolean; prompt: string; place: string; where: Where; touch: { use: (on: boolean) => void; act: () => void } }) {
  const t = plainQuotes(useLanguage().t);
  useSyncExternalStore(g.sub, g.snap);
  const [, sized] = useState(0);
  useEffect(() => { const f = () => sized((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  // the panels' keys; the quiz and the talk box take their own first
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !ready || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const c = canon(e.key, g.cfg.keys), q = g.panel;
      if (q && ['title', 'scene', 'setup', 'chapter', 'quiz', 'night', 'talk', 'puzzle'].includes(q.k)) { if (c === 'escape' && (q.k === 'talk' || q.k === 'puzzle')) shut(); return; }
      const tab = TABS.find((x) => x[3].toLowerCase() === c);
      if (tab && (!q || q.k === 'book')) { e.preventDefault(); g.toggle(tab[0]); }
      else if (c === 'escape' || (q && q.k !== 'book' && c === 'e')) { e.preventDefault(); if (q) shut(); else g.toggle('settings' as never); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });
  const css = useMemo(skin, []), p = g.panel, k = fitView(g.cfg.ui), narrow = view.w < 760;
  const shut = () => g.open(null);
  const box = (c: ReactNode, close = true) => <div className="ii-veil" onPointerDown={(e) => { if (close && e.target === e.currentTarget) shut(); }}><Safe key={p?.k} g={g}>{c}</Safe></div>;
  return (
    <div className={'ii' + (narrow ? ' ii-narrow' : '') + (g.cfg.calm ? ' ii-calm' : '')} style={{ zoom: k } as never}>
      <style>{css}</style>
      {!p && ready && <Feats g={g} t={t} />}
      {!p && ready && <Hud g={g} t={t} prompt={prompt} place={place} where={where} touch={touch} />}
      {p?.k === 'title' && <Title g={g} t={t} ready={ready} />}
      {p?.k === 'decor' && <div className="ii-veil" style={{ padding: 10 }}><Decor g={g} t={t} /></div>}
      {p?.k === 'board' && box(<Board g={g} t={t} close={shut} />)}
      {p?.k === 'furni' && box(<FurniShop g={g} t={t} close={shut} />)}
      {p?.k === 'scene' && g.stage && <SceneUi g={g} t={t} prompt={prompt} act={touch.act} />}
      {p?.k === 'puzzle' && (() => { const Z = PUZZLES[p.id]; return <div className="ii-veil"><Z t={t} calm={!!g.cfg.calm} close={() => g.open(null)} done={p.done} /></div>; })()}
      {p?.k === 'setup' && <Setup g={g} t={t} />}
      {p?.k === 'chapter' && box(<ChapterCard g={g} t={t} done={p.done} n={p.n} />, false)}
      {p?.k === 'book' && box(<Book g={g} t={t} tab={p.tab} narrow={narrow} />)}
      {p?.k === 'chest' && box(<div className="ii-wood ii-pop" style={{ padding: 12 }}><Head t={t} title={t('Chest', '储物箱')} close={shut} /><Grids g={g} t={t} narrow={narrow} boxes={[{ bag: g.s.placed[p.at]?.box ?? [], title: t('In the chest', '箱子里') }, { bag: g.s.bag, title: t('Bag', '背包'), hot: true }]}>{(c, clear) => { const box = g.s.placed[p.at]?.box ?? [], put = (from: (S.Stack | null)[], i: number) => { const q = from[i]!; const left = S.give(from === box ? g.s.bag : box, q.id, q.n); if (left) { q.n = left; full(g); } else from[i] = null; }; const crops = () => g.s.bag.map((q, i) => (q && ['crop', 'fruit', 'goods', 'fish', 'ore', 'material'].includes(ITEMS[q.id].cat) ? i : -1)).filter((i) => i >= 0); return c ? <Card id={c.bag[c.i]!.id} t={t}><Btn onClick={() => { put(c.bag, c.i); clear(); cue('pick'); g.touch(); }}>{c.bag === box ? t('Take it out', '拿回背包') : t('Put it in', '放进箱子')}</Btn></Card> : <><p style={{ color: 'var(--ink2)', marginBottom: 10 }}>{t('Tap an item, then tap the slot you want it in.', '点一样东西，再点要放的格子。')}</p><Btn quiet disabled={!crops().length} onClick={() => { for (const i of crops()) put(g.s.bag, i); cue('loot'); g.touch(); }}>{t('Put in the harvest', '收成全放进去')}</Btn></>; }}</Grids></div>)}
      {p?.k === 'bin' && box(<Bin g={g} t={t} narrow={narrow} />)}
      {p?.k === 'shop' && box(<Shop g={g} t={t} p={p} narrow={narrow} />)}
      {p?.k === 'talk' && <TalkBox g={g} t={t} p={p} />}
      {p?.k === 'quiz' && box(<Quiz key={quizNo(p.ask)} g={g} t={t} ask={p.ask} narrow={narrow} />, false)}
      {p?.k === 'night' && box(<Night g={g} t={t} p={p} />, false)}
      {p?.k === 'ticket' && box(<Ticket t={t} p={p} close={shut} />)}
      {p?.k === 'choice' && box(<Choose key={p.title[0]} t={t} p={p} close={shut} />)}
      {!p && ready && g.card && <div style={{ position: 'absolute', right: 10, bottom: narrow ? 176 : 84, width: Math.min(320, view.w - 20), pointerEvents: 'none' }}><PlaceCard key={g.card} g={g} t={t} id={g.card} inWorld close={() => { g.card = null; g.touch(); }} /></div>}
      <Toasts g={g} t={t} />
    </div>
  );
}
