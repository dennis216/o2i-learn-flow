// The story's own panels (round 14): the letter that begins it, the name,
// the crossing, the card between chapters, and the page of the task book.
import { useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import * as S from './sim.ts';
import { iconUrl } from './icons.ts';
import { portraitUrl } from './people.ts';
import { call } from './who.ts';
import { ITEMS } from './items.ts';
import { beatOf, board, pay, why, type Side } from './favours.ts';
const NAME = (id: string): [string, string] => [ITEMS[id].en, ITEMS[id].zh];
import { CHAPTERS, KEEPSAKE, openSteps, over, stageOf } from './story.ts';
import { furniName } from './home.ts';
import { fill, setMe } from './names.ts';
import { cue } from '../../islandAudio';
import { itemSize, itemUrl } from './art16.ts';
import { PARCEL } from './scenes16.ts';
import { playScene, SCENES } from './play.ts';
type T = (en: string, zh: string) => string;
const Ico = ({ id, s = 48 }: { id: string; s?: number }) => <img src={iconUrl(id)} alt="" style={{ width: s, height: s, flex: 'none' }} />;
/** Ready for Enter, without rolling a long page down to the button. */
const hold = (b: HTMLButtonElement | null) => b?.focus({ preventScroll: true });
const Btn = ({ children, onClick, quiet, auto }: { children: React.ReactNode; onClick: () => void; quiet?: boolean; auto?: boolean }) => <button className="ii-btn" data-quiet={quiet || undefined} ref={auto ? hold : undefined} style={{ minHeight: 44, padding: '4px 18px' }} onClick={() => { cue('pick'); onClick(); }}>{children}</button>;
/** Between two chapters, and at the very end. */
export function ChapterCard({ g, t, done, n }: { g: Game; t: T; done: number; n: number }) {
  const c = CHAPTERS.find((x) => x.n === n), was = CHAPTERS.find((x) => x.n === done);
  return (
    <div className="ii-wood ii-pop" style={{ padding: 22, width: 'min(560px,100%)', textAlign: 'center' }}>
      {was && <p style={{ margin: 0, color: 'var(--ink2)' }}>{t(`Chapter ${was.n} finished: ${was.title[0]}`, `第${'一二三四五六'[was.n - 1]}章「${was.title[1]}」完成`)}<span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', marginLeft: 10 }}><Ico id="coin" s={20} />+{was.n * 100}</span>{KEEPSAKE[was.n] && <span style={{ display: 'block', marginTop: 6 }}>{t(`For the farmhouse: ${furniName(KEEPSAKE[was.n][0])[0].toLowerCase()}. Press H at home to place it.`, `送你一件家具：${furniName(KEEPSAKE[was.n][0])[1]}。回家按 H 就能摆上。`)}</span>}</p>}
      {c ? <>
        <p style={{ margin: '18px 0 0', fontSize: 18 }}>{t(`Chapter ${c.n}`, `第${'一二三四五六'[c.n - 1]}章`)}</p>
        <h2 style={{ fontSize: 34, lineHeight: 1.3, margin: '2px 0 8px' }}>{t(...c.title)}</h2>
        <p style={{ margin: '0 0 6px' }}>{t(...c.sub)}</p>
      </> : <>
        <h2 style={{ fontSize: 34, margin: '18px 0 8px' }}>{t('The road home', '回家的路')}</h2>
        <p>{t('The story is over, but the island isn’t. Farm, sail, restore, learn: everything stays open for as long as you like.', '故事讲完了，日子还在继续。种地、出海、修房子、做题，一切照旧，想待多久都行。')}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', margin: '10px 0' }}>{['n18', 'chen', 'wen', 'lys', 'hale', 'mira', 'lark'].map((id) => <img key={id} src={portraitUrl(id, 1)} alt="" style={{ width: 56, height: 56, outline: '3px solid #64381c' }} />)}</div>
        <p style={{ color: 'var(--ink2)' }}>{t(`Day ${g.s.day}. Problems solved: ${g.s.learn.right}. Harvested: ${g.s.stats.harvested}.`, `第 ${g.s.day} 天，答对 ${g.s.learn.right} 道题，收获 ${g.s.stats.harvested} 份作物。`)}</p>
      </>}
      <div style={{ marginTop: 14 }}><Btn auto onClick={() => { g.open(null); const x = openSteps(g.s)[0]; if (x) g.say(x.goal, { icon: 'scroll' }); }}>{c ? t('Continue', '继续') : t('Back to the island', '回到岛上')}</Btn></div>
    </div>
  );
}
/** The story's line in the corner of the screen. */
export function StoryLine({ g, t, all, short, alone }: { g: Game; t: T; all: boolean; short?: boolean; /** nothing is listed under it: no rule */ alone?: boolean }) {
  const st = openSteps(g.s), at = stageOf(g.s); if (!st.length || !at) return null;
  // people keep their own hours, so the line says where they are at this moment
  const now = (who?: string) => { const w = who ? g.on.find?.(who) : null; return w ? t(` (now: ${w.place ? w.place[0] : 'outdoors'})`, `（现在在${w.place ? w.place[1] : '户外'}）`) : ''; };
  return <span style={{ display: 'block', ...(short || alone ? {} : { borderBottom: '2px solid #c89c5c', paddingBottom: 4, marginBottom: 6 }) }}>
    <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ico id="star" s={16} /><span style={{ flex: 1 }}>{t(`Chapter ${at.c.n}: ${at.c.title[0]}`, `第${'一二三四五六'[at.c.n - 1]}章 ${at.c.title[1]}`)}</span></span>
    {(short ? [] : st.slice(0, all ? 3 : 1)).map((x) => <span key={x.id} style={{ display: 'block', color: 'var(--ink2)', fontSize: 14, lineHeight: 1.45, paddingLeft: 12, textIndent: -12 }}>· {t(...fill(x.goal))}{now(x.who)}</span>)}
  </span>;
}
/** Only the next thing to do, for a small screen. */
export const StoryNext = ({ g, t }: { g: Game; t: T }) => { const x = openSteps(g.s)[0]; return x ? <>{t(...fill(x.goal))}</> : null; };
/** The story in the task book: chapters told so far, and what comes next. */
export function StoryPage({ g, t }: { g: Game; t: T }) {
  const [part, turn] = useState<'now' | 'told' | 'kept'>('now');
  return <div>
    <div style={{ display: 'flex', gap: 6, marginBottom: view.h < 520 ? 6 : 12, flexWrap: 'wrap' }}>{([['now', 'Now', '眼下'], ['told', 'The story so far', '故事回顾'], ['kept', 'Keepsakes', '信物与过场']] as const).map(([k, e, z]) => <button key={k} className="ii-tag" aria-pressed={part === k} onClick={() => { cue('page'); turn(k); }} style={{ minHeight: 44, padding: view.w < 480 || view.h < 520 ? '2px 6px' : '2px 16px' }}>{t(e, z)}</button>)}</div>
    {part === 'now' ? <StoryNow g={g} t={t} /> : part === 'told' ? <Told g={g} t={t} /> : <Kept g={g} t={t} />}
  </div>;
}
/** Every step gone through, with what was said, newest chapter first. */
function Told({ g, t }: { g: Game; t: T }) {
  const s = g.s, [open, set] = useState<string | null>(null), L = CHAPTERS.map((c) => ({ c, st: c.stages.flat().filter((x) => s.tale[x.id]) })).filter((q) => q.st.length).reverse();
  if (!L.length) return <p>{t('Nothing has happened yet. Give it a day.', '故事还没开始呢，过一天再来看看。')}</p>;
  return <div style={{ display: 'grid', gap: 14 }}>{L.map(({ c, st }) => <section key={c.n}><h3 style={{ margin: '0 0 6px' }}>{t(`Chapter ${c.n}: ${c.title[0]}`, `第${'一二三四五六'[c.n - 1]}章 ${c.title[1]}`)}</h3><div style={{ display: 'grid', gap: 6 }}>{st.map((x) => <div key={x.id}>
    <button className="ii-tag" aria-expanded={open === x.id} disabled={!x.lines} onClick={() => { cue('page'); set(open === x.id ? null : x.id); }} style={{ display: 'flex', width: '100%', gap: 10, alignItems: 'center', minHeight: 44, padding: '4px 10px', textAlign: 'left' }}>{x.who ? <img src={portraitUrl(x.who, 0)} alt="" style={{ width: 32, height: 32, outline: '2px solid #64381c', flex: 'none' }} /> : <Ico id={x.icon ?? 'star'} s={32} />}<span style={{ flex: 1 }}>{t(...fill(x.goal))}</span><span style={{ color: 'var(--ink2)', fontSize: 14, flex: 'none' }}>{t(`Day ${s.tale[x.id]}`, `第 ${s.tale[x.id]} 天`)}</span>{x.lines && <span aria-hidden>{open === x.id ? '▴' : '▾'}</span>}</button>
    {open === x.id && <div style={{ padding: '8px 12px 4px', display: 'grid', gap: 6, lineHeight: 1.5 }}>{[...(x.ask ?? []), ...x.lines!].map((l, i) => { const who = l[2] === undefined ? x.who : l[2] || undefined, n = who ? call(who, 'me') : null; return <p key={i} style={{ margin: 0 }}>{n && <span style={{ color: 'var(--ink2)' }}>{t(...n)}{t(': ', '：')}</span>}{t(...fill([l[0], l[1]], who))}</p>; })}</div>}
  </div>)}</div></section>)}</div>;
}
/** What came in the parcel, and the scenes that can be watched again. */
function Kept({ g, t }: { g: Game; t: T }) {
  const s = g.s, [at, look] = useState<string | null>(null), whole = !!s.tale.c6fair, things = s.tale.opened ? [...PARCEL.map((q) => (q.id === 'badge' && whole ? { ...q, id: 'badge7', text: [['Seven settings, seven lights. The seventh is a chip of the old lens.', '七个小孔，七点光。第七点是当年那块镜片上的一小角。'] as [string, string]] } : q)), ...(whole ? [{ id: 'cert', name: ['A graduation certificate', '毕业证书'] as [string, string], text: [['“Graduate of the Infinity School: {me}.” The paper is forty years old. The ink isn’t.', '「无穷学堂毕业生：{me}」。纸是四十年前的，墨不是。'] as [string, string]] }] : [])] : [], it = things.find((q) => q.id === at), L = Object.values(SCENES).filter((q) => s.tale['scene_' + q.id]);
  if (it) return <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}><img src={itemUrl(it.id)} alt="" style={{ width: itemSize(it.id)[0] * 2, height: itemSize(it.id)[1] * 2, maxWidth: '100%', objectFit: 'contain' }} /><div style={{ flex: 1, minWidth: 220 }}><h3 style={{ margin: '0 0 6px' }}>{t(...it.name)}</h3>{it.text.map((x, i) => <p key={i} style={{ margin: '0 0 8px', lineHeight: 1.55 }}>{t(...fill(x))}</p>)}<Btn quiet onClick={() => look(null)}>{t('Back', '返回')}</Btn></div></div>;
  return <div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{things.map((q) => <button key={q.id} className="ii-tag" onClick={() => { cue('page'); look(q.id); }} style={{ width: 122, minHeight: 112, padding: 4, display: 'grid', justifyItems: 'center', alignContent: 'space-between' }}><img src={itemUrl(q.id)} alt="" style={{ height: 76, maxWidth: 108, objectFit: 'contain' }} /><span style={{ lineHeight: 1.2 }}>{t(...q.name)}</span></button>)}</div>
    <h3 style={{ margin: '18px 0 6px' }}>{t('Watch again', '重看过场')}</h3>
    {L.length ? <div style={{ display: 'grid', gap: 6 }}>{L.map((q) => <button key={q.id} className="ii-tag" onClick={() => { cue('pick'); playScene(g, q.id); }} style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 48, padding: '4px 12px', textAlign: 'left' }}><Ico id="star" s={24} /><span style={{ flex: 1 }}>{t(...q.name)}</span><span style={{ color: 'var(--ink2)' }}>▸</span></button>)}</div> : <p style={{ color: 'var(--ink2)' }}>{t('Scenes you have seen will be listed here.', '看过的过场会列在这里。')}</p>}
    <p style={{ color: 'var(--ink2)', fontSize: 14 }}>{t('Watching again changes nothing: the time, the place and your things stay as they are.', '重看不会改变任何进度，时间、位置和物品都不变。')}</p>
  </div>;
}
function StoryNow({ g, t }: { g: Game; t: T }) {
  const s = g.s, at = stageOf(s), st = openSteps(s);
  const done = at?.c.stages.flat().filter((x) => s.tale[x.id]) ?? [], left = (at?.c.stages.flat().length ?? 0) - done.length - st.length;
  return <div>
    <p style={{ margin: 0, color: 'var(--ink2)' }}>{t('The story of the island', '岛上的故事')}</p>
    {at ? <>
      <h2 style={{ margin: '2px 0 4px' }}>{t(`Chapter ${at.c.n}: ${at.c.title[0]}`, `第${'一二三四五六'[at.c.n - 1]}章 ${at.c.title[1]}`)}</h2>
      <p style={{ margin: '0 0 12px', lineHeight: 1.6 }}>{t(...at.c.sub)}</p>
      <div style={{ display: 'grid', gap: 10 }}>
        {st.map((x) => <div key={x.id} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {x.who ? <img src={portraitUrl(x.who, 0)} alt="" style={{ width: 48, height: 48, outline: '3px solid #64381c', flex: 'none' }} /> : <span style={{ width: 48, display: 'grid', placeItems: 'center', flex: 'none' }}><Ico id="star" s={32} /></span>}
          <div><div>{t(...fill(x.goal))}</div>{x.who && <div style={{ color: 'var(--ink2)', fontSize: 15 }}>{whereNow(g, x.who, t)}</div>}</div></div>)}
        {done.map((x) => <div key={x.id} style={{ color: 'var(--grn)', lineHeight: 1.4 }}>✓ {t(...fill(x.goal))}</div>)}
        {left > 0 && <div style={{ color: 'var(--ink2)', fontSize: 15 }}>{t('There’s more to uncover.', '后面还有没弄清楚的事。')}</div>}
      </div>
    </> : <h2 style={{ margin: '2px 0 10px' }}>{over(s) ? t('Story complete', '故事讲完了') : ''}</h2>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: '4px 16px', margin: '18px 0 10px', borderTop: '2px solid #c89c5c', paddingTop: 12 }}>{CHAPTERS.map((c) => { const past = !at || c.n < at.c.n, now = at?.c.n === c.n; return (
      <div key={c.n} style={{ color: past || now ? undefined : 'var(--ink2)', display: 'flex', gap: 8, alignItems: 'center' }}>{past ? <Ico id="star" s={16} /> : <span style={{ width: 16, textAlign: 'center' }}>{now ? '▸' : '·'}</span>}<span>{past || now ? t(`${c.n}. ${c.title[0]}`, `${'一二三四五六'[c.n - 1]} ${c.title[1]}`) : t(`Chapter ${c.n}`, `第${'一二三四五六'[c.n - 1]}章`)}</span></div>
    ); })}</div>
    {at && <p style={{ color: 'var(--ink2)', fontSize: 15 }}>{t('The star on the map shows where to go next. Take as long as you like.', '地图上的星星标着下一步去哪里。慢慢来，没有期限。')}</p>}
  </div>;
}
const whereNow = (g: Game, id: string, t: T) => { const w = g.on.find?.(id); return !w ? '' : w.place ? t(`Now at: ${w.place[0]}`, `现在在${w.place[1]}`) : t('Now outdoors', '现在在户外'); };
/** The board in the town hall: three small wants, and somebody's joke. */
export function Board({ g, t, close }: { g: Game; t: T; close?: () => void }) {
  const l = board(g.s);
  return (
    <div className={close ? 'ii-wood ii-pop' : ''} style={close ? { padding: 14, width: 'min(620px,100%)', maxHeight: '100%', overflow: 'auto' } : {}}>
      <div style={{ display: 'flex', alignItems: 'center' }}><h2 style={{ flex: 1 }}>{t('Neighbor requests', '镇上的委托')}</h2>{close && <button className="ii-btn" data-quiet="true" aria-label={t('Close', '关闭')} style={{ minWidth: 44, minHeight: 44 }} onClick={close}>✕</button>}</div>
      <div style={{ display: 'grid', gap: 8, margin: '10px 0' }}>{l.map((a) => { const n = S.count(g.s, a.item); return (
        <div key={a.id} className="ii-tag" style={{ display: 'flex', gap: 12, padding: 8, alignItems: 'center' }}>
          <img src={portraitUrl(a.who, 0)} alt="" style={{ width: 56, height: 56, outline: '3px solid #64381c', flex: 'none' }} />
          <div style={{ flex: 1, minWidth: 0 }}><div>{t(...call(a.who, 'me'))}<span style={{ color: 'var(--ink2)', fontSize: 14, marginLeft: 10 }}>{whereNow(g, a.who, t)}</span></div><div style={{ lineHeight: 1.4 }}>{t(...fill(why(a), a.who))}</div></div>
          <div style={{ flex: 'none', textAlign: 'right' }}><span style={{ display: 'flex', gap: 5, alignItems: 'center', justifyContent: 'flex-end', color: n >= a.n ? 'var(--grn)' : undefined }}><Ico id={a.item} s={24} />{t(...NAME(a.item))} {Math.min(n, a.n)}/{a.n}</span><span style={{ display: 'flex', gap: 5, alignItems: 'center', justifyContent: 'flex-end', color: 'var(--ink2)' }}><Ico id="coin" s={16} />{pay(a)}</span></div>
        </div>); })}{!l.length && <p>{t('Nothing on the board today. Check again tomorrow.', '今天没有新的委托，明天再来看看。')}</p>}</div>
      <p style={{ color: 'var(--ink2)', fontSize: 14 }}>{t('Bring it to them and say hello. There’s no rush; a new note goes up every morning.', '带着东西去找对方说话就行，不限时间。每天早上会贴一张新的。')}</p>
    </div>
  );
}
/** One islander's own story, as far as the player has heard it. */
export function SidePage({ g, t, d }: { g: Game; t: T; d: Side }) {
  const s = g.s, at = beatOf(s, d), n = at ? at.i : d.beats.length;
  return <div>
    <h2>{t(...d.title)}</h2>
    <div style={{ display: 'grid', gap: 10, margin: '12px 0' }}>{d.beats.slice(0, n + (at ? 1 : 0)).map((b, i) => <div key={i} style={{ display: 'flex', gap: 10 }}><img src={portraitUrl(b.who, 0)} alt="" style={{ width: 40, height: 40, outline: '2px solid #64381c', flex: 'none' }} /><div style={{ color: i < n ? 'var(--grn)' : undefined }}>{i < n ? '✓ ' : ''}{t(...fill(b.goal))}{i === n && <div style={{ color: 'var(--ink2)', fontSize: 14 }}>{b.ask?.map(([x, k]) => `${t(...NAME(x))} ${Math.min(S.count(s, x), k)}/${k}`).join('  ')}{b.ask ? ' · ' : ''}{whereNow(g, b.who, t)}</div>}</div></div>)}</div>
    {!at && <p style={{ color: 'var(--ink2)' }}>{t('Story complete.', '这个故事讲完了。')}</p>}
  </div>;
}
