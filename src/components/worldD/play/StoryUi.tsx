// The story's own panels (round 14): the letter that begins it, the name,
// the crossing, the card between chapters, and the page of the task book.
import { useEffect, useRef, useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import * as S from './sim.ts';
import { iconUrl } from './icons.ts';
import { personOf, portraitUrl } from './people.ts';
import { ITEMS } from './items.ts';
import { beatOf, board, pay, why, type Side } from './favours.ts';
const NAME = (id: string): [string, string] => [ITEMS[id].en, ITEMS[id].zh];
import { CHAPTERS, KEEPSAKE, openSteps, over, stageOf } from './story.ts';
import { furniName } from './home.ts';
import { fill, setMe } from './names.ts';
import { cue } from '../../islandAudio';
type T = (en: string, zh: string) => string;
const Ico = ({ id, s = 48 }: { id: string; s?: number }) => <img src={iconUrl(id)} alt="" style={{ width: s, height: s, flex: 'none' }} />;
/** Ready for Enter, without rolling a long page down to the button. */
const hold = (b: HTMLButtonElement | null) => b?.focus({ preventScroll: true });
const Btn = ({ children, onClick, quiet, auto }: { children: React.ReactNode; onClick: () => void; quiet?: boolean; auto?: boolean }) => <button className="ii-btn" data-quiet={quiet || undefined} ref={auto ? hold : undefined} style={{ minHeight: 44, padding: '4px 18px' }} onClick={() => { cue('pick'); onClick(); }}>{children}</button>;
const LETTER: [string, string][] = [
  ['To whoever opens this,', '拆开这封信的人：'],
  ['There is an island that most charts leave out. It has a school, a harbor, a mountain, and a farmhouse that has stood empty for forty years.', '有一座岛，大多数海图上都没有画。岛上有学院，有港口，有高山，还有一间空了四十年的农舍。'],
  ['The house is yours, if you want it. The soil is best by the south wall. The people are kind, though they will not tell you everything at once.', '你要是愿意，那间房子就归你了。南墙根的土最好。岛上的人都很和气，只是有些事，他们不会一下子全告诉你。'],
  ['I left a problem unfinished there. I would be glad if someone finished it.', '我在那里留了一道没算完的题。要是有人能把它算完，我会很高兴。'],
  ['The boat leaves on Monday morning. Someone will meet you.', '船星期一早上开，会有人去接你。'],
];
const THINGS: [string, [string, string], [string, string]][] = [
  ['postcard', ['A one-way ticket', '一张单程船票'], ['Harbor – Academy Pier', '港口 — 学院渡口']],
  ['oldkey', ['Half an old key', '半截旧钥匙'], ['∞ is cut into the bow', '柄上刻着 ∞']],
  ['page2', ['A hand-drawn map', '一张手绘地图'], ['One island is left blank', '有一座岛是空白的']],
];
export function Opening({ g, t }: { g: Game; t: T }) {
  const [step, set] = useState(0), [name, type] = useState(g.s.me ?? ''), box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (step === 2) box.current?.focus(); }, [step]);
  const begin = (voyage: boolean) => {
    const n = name.replace(/[{}<>]/g, '').trim().slice(0, 12); g.s.me = n || undefined; setMe(g.s.me); S.grant(g.s, 'oldkey', 1); g.s.tale.on = 1; g.save();
    if (voyage) { g.on.voyage?.(); return; }
    g.s.tale.c1meet = g.s.day; g.open(null); g.say(['The farmhouse is yours. Look inside when you like.', '这间农舍归你了，进去看看吧。'], { icon: 'heart' });
  };
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto', background: 'linear-gradient(rgba(22,26,44,.82),rgba(28,18,14,.9))', display: 'grid', placeItems: 'center', padding: 12, overflow: 'auto' }}>
      <div className="ii-pop" key={step} style={{ width: `min(${view.h < 520 ? 780 : 620}px,100%)` }}>
        {step === 0 && <div style={{ background: '#f6e8c4', color: '#4a2c18', padding: view.h < 520 ? '14px 22px' : view.w < 560 ? 16 : 34, border: '4px solid #c8a468', boxShadow: '0 0 0 4px #64381c,0 12px 0 rgba(0,0,0,.35)', fontSize: view.h < 520 ? 16 : 18, lineHeight: view.h < 520 ? 1.45 : 1.75 }}>
          {LETTER.map((l, i) => <p key={i} style={{ margin: view.h < 520 ? '0 0 6px' : '0 0 10px' }}>{t(...l)}</p>)}
          <p style={{ textAlign: 'right', margin: '4px 0 0', fontSize: 30, lineHeight: 1 }}>∞</p>
          <p style={{ textAlign: 'right', margin: 0, color: '#8c6a44', fontSize: 15 }}>{t('No name. Only this mark.', '没有署名，只有这个记号。')}</p>
        </div>}
        {step === 1 && <div className="ii-wood" style={{ padding: 18 }}>
          <h2 style={{ textAlign: 'center' }}>{t('Also in the envelope', '信封里还有')}</h2>
          <div style={{ display: 'grid', gap: 10, margin: '14px 0' }}>{THINGS.map(([id, n, d]) => <div key={id} className="ii-tag" style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 8 }}><Ico id={id} /><div>{t(...n)}<div style={{ color: 'var(--ink2)', fontSize: 15 }}>{t(...d)}</div></div></div>)}</div>
        </div>}
        {step === 2 && <div className="ii-wood" style={{ padding: 18, textAlign: 'center' }}>
          <h2>{t('The ferry captain asks your name', '船家问你叫什么名字')}</h2>
          <p style={{ color: 'var(--ink2)' }}>{t('It’s for the passenger list. You can leave it blank.', '要写在乘客名单上。不填也可以。')}</p>
          <input ref={box} className="ii-in" maxLength={12} value={name} placeholder={t('Your name', '你的名字')} aria-label={t('Your name', '你的名字')} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') begin(true); }} style={{ fontSize: 22, width: 'min(300px,100%)', textAlign: 'center', height: 48 }} />
        </div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: view.h < 520 ? 14 : 18, flexWrap: 'wrap' }}>
          {step < 2 ? <Btn auto onClick={() => { set(step + 1); cue('page'); }}>{step ? t('Pack your bag', '收拾行李') : t('Look in the envelope', '看看信封里还有什么')}</Btn> : <Btn onClick={() => begin(true)}>{t('Get on board', '上船')}</Btn>}
          {step > 0 && <Btn quiet onClick={() => set(step - 1)}>{t('Back', '返回')}</Btn>}
          <Btn quiet onClick={() => begin(false)}>{t('Skip to the farm', '跳过，直接去农场')}</Btn>
        </div>
      </div>
    </div>
  );
}
/** While the boat is on its way over. */
export function Voyage({ g, t }: { g: Game; t: T }) {
  const [i, set] = useState(0), said: [string, string][] = [['Monday morning. The harbor is behind you.', '星期一早上，港口渐渐落在了身后。'], ['Everything you own is in one bag. The key is in your pocket.', '全部家当就一只背包，钥匙揣在兜里。'], ['A blue dome rises out of the haze. That must be the academy.', '薄雾里露出一个蓝色的圆顶，那一定就是学院了。']];
  useEffect(() => { const h = setInterval(() => set((v) => Math.min(said.length - 1, v + 1)), 5200); return () => clearInterval(h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div key={i} className="ii-tag ii-pop" role="status" style={{ position: 'absolute', left: '50%', bottom: 40, translate: '-50% 0', padding: '8px 22px', fontSize: 20, maxWidth: '92%', textAlign: 'center' }}>{t(...said[i])}</div>
    <button className="ii-btn" data-quiet style={{ position: 'absolute', right: 12, top: 12, minHeight: 44, padding: '4px 16px' }} onClick={() => g.on.skip?.()}>{t('Skip', '跳过')}</button>
  </>;
}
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
      <div style={{ display: 'grid', gap: 8, margin: '10px 0' }}>{l.map((a) => { const p = personOf(a.who), n = S.count(g.s, a.item); return (
        <div key={a.id} className="ii-tag" style={{ display: 'flex', gap: 12, padding: 8, alignItems: 'center' }}>
          <img src={portraitUrl(a.who, 0)} alt="" style={{ width: 56, height: 56, outline: '3px solid #64381c', flex: 'none' }} />
          <div style={{ flex: 1, minWidth: 0 }}><div>{t(p.en, p.zh)}<span style={{ color: 'var(--ink2)', fontSize: 14, marginLeft: 10 }}>{whereNow(g, a.who, t)}</span></div><div style={{ lineHeight: 1.4 }}>{t(...fill(why(a)))}</div></div>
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
