// What is written over a scene while it is played: the bars, the words, the
// things held up to be looked at, and the way out. One tap, click, E, Space
// or Enter goes on; a line still being typed is finished first.
import { useEffect, useRef, useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import type { Stage } from './stage.ts';
import { personOf, portraitUrl } from './people.ts';
import { WHO, call } from './who.ts';
import { itemUrl, itemSize } from './art16.ts';
import { CHAPTERS } from './story.ts';
import { PetShot } from './PetShot.tsx';
import { PETS } from '@/viewlab/art/pets';
import { PET_NAME } from './petnames.ts';
import { cue } from '../../islandAudio';
type T = (en: string, zh: string) => string;
const Btn = ({ children, onClick, quiet, auto }: { children: React.ReactNode; onClick: () => void; quiet?: boolean; auto?: boolean }) => <button className="ii-btn" data-quiet={quiet || undefined} ref={auto ? (b) => b?.focus({ preventScroll: true }) : undefined} style={{ minHeight: 46, padding: '4px 20px' }} onClick={(e) => { e.stopPropagation(); cue('pick'); onClick(); }}>{children}</button>;
const Item = ({ id, max }: { id: string; max: number }) => { const [w, h] = itemSize(id), k = Math.max(1, Math.min(5, Math.floor((max / h) * 2) / 2, Math.floor(((view.w - 60) / w) * 2) / 2)); return <img src={itemUrl(id)} alt="" style={{ width: w * k, height: h * k, filter: 'drop-shadow(0 6px 0 rgba(20,10,4,.35))' }} />; };
/** Letters as they are spoken; `n` of them so far. */
function useTyped(line: string, now: boolean) {
  const [n, set] = useState(now ? line.length : 0);
  useEffect(() => { if (now) { set(line.length); return; } set(0); const h = setInterval(() => set((v) => { if (v >= line.length) { clearInterval(h); return v; } if (v % 4 === 0) cue('tick'); return v + 1; }), 26); return () => clearInterval(h); }, [line, now]);
  return [n, () => set(line.length)] as const;
}
export function SceneUi({ g, t, prompt, act }: { g: Game; t: T; prompt: string; act: () => void }) {
  const s = g.stage!, u = s.ui, fast = !!g.cfg.quick, line = u.line ? t(...u.line.text) : '', [n, all] = useTyped(line, fast), [sure, ask] = useState(false);
  const next = () => { if (n < line.length) all(); else if (u.line) { cue('page'); s.reply(); } };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return; const c = e.key.toLowerCase();
      if (c === 'escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) ask((v) => !v); return; }
      if (u.line && !sure && (c === 'e' || c === ' ' || c === 'enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) next(); }
    };
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true);
  });
  const low = view.h < 520, bar = low ? 22 : 44, free = !!s.roam;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: free ? 'none' : 'auto', cursor: u.line ? 'pointer' : 'default' }} onClick={() => { if (u.line && !sure) next(); }}>
      {!free && <><i style={{ position: 'absolute', left: 0, right: 0, top: 0, height: bar, background: '#0c0810' }} /><i style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bar, background: '#0c0810' }} /></>}
      <div style={{ position: 'absolute', right: 'max(10px,env(safe-area-inset-right))', top: 'max(8px,env(safe-area-inset-top))', display: 'flex', gap: 6, pointerEvents: 'auto', zIndex: 3 }}>
        <button className="ii-btn" data-quiet aria-pressed={fast} style={{ minHeight: 44, padding: '2px 12px', opacity: fast ? 1 : 0.86 }} onClick={(e) => { e.stopPropagation(); g.setCfg({ quick: !fast }); }}>{fast ? t('Text: fast', '文字：快') : t('Text: normal', '文字：正常')}</button>
        <button className="ii-btn" data-quiet style={{ minHeight: 44, padding: '2px 14px' }} onClick={(e) => { e.stopPropagation(); ask(true); }}>{t('Skip', '跳过')} ▸▸</button>
      </div>
      {u.title && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}><div className="ii-title16" style={{ textAlign: 'center', color: '#fff6d8', textShadow: '0 4px 0 #3a2012,4px 0 0 #3a2012,-4px 0 0 #3a2012,0 -4px 0 #3a2012,0 9px 0 rgba(30,14,6,.5)' }}><div style={{ fontSize: Math.min(92, view.w * 0.13), lineHeight: 1.1 }}>{t('Infinity Island', '无穷岛')}</div><div style={{ fontSize: Math.min(26, view.w * 0.045), marginTop: 10 }}>{t('The Seventh Star', '消失的第七颗星')}</div></div></div>}
      {u.caption && <div key={u.caption[0]} className="ii-cap16" role="status" style={{ position: 'absolute', left: '50%', bottom: bar + 14, translate: '-50% 0', width: 'max-content', maxWidth: 'min(760px,92%)', textAlign: 'center', color: '#fff6dc', fontSize: low ? 18 : 21, lineHeight: 1.5, padding: '6px 18px', background: 'rgba(16,10,18,.66)', textWrap: 'balance' as never }}>{t(...u.caption)}</div>}
      {u.goal && !u.line && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, display: 'grid', placeItems: 'center', gap: 8, pointerEvents: 'none' }}>
        {prompt ? <button className="ii-btn" style={{ minHeight: 54, padding: '6px 24px', fontSize: 20, pointerEvents: 'auto' }} onClick={(e) => { e.stopPropagation(); act(); }}>{view.touch ? '' : 'E · '}{prompt}</button> : <div className="ii-tag" style={{ padding: '4px 18px', fontSize: 18 }}>{t(...u.goal)}<span style={{ color: 'var(--ink2)', marginLeft: 10, fontSize: 15 }}>{view.touch ? t('hold the screen to walk', '按住屏幕就能走过去') : t('WASD, arrows or the mouse', '方向键、WASD 或按住鼠标')}</span></div>}
      </div>}
      {u.line?.item && <div key={u.line.item} className="ii-pop" style={{ position: 'absolute', left: 0, right: 0, top: bar + 8, bottom: low ? 128 : 200, display: 'grid', placeItems: 'center', pointerEvents: 'none', overflow: 'visible' }}><Item id={u.line.item} max={Math.min(320, view.h - (low ? 170 : 290))} /></div>}
      {u.line && <Words u={u} g={g} t={t} line={line} n={n} low={low} />}
      {u.looks && <Looks s={s} t={t} low={low} />}
      {u.ask && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 12 }}><div className="ii-wood ii-pop" style={{ padding: 16, width: 'min(520px,100%)', textAlign: 'center' }}><h2>{t(...u.ask.head)}</h2>{u.ask.body && <p style={{ margin: '10px 0 14px', fontSize: 18 }}>{t(...u.ask.body)}</p>}<div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>{u.ask.options.map((o, i) => <Btn key={i} auto={i === 0} quiet={i > 0} onClick={() => s.reply(i)}>{t(...o)}</Btn>)}</div></div></div>}
      {u.name && <Name s={s} t={t} />}
      {u.pets && <Pets s={s} t={t} low={low} />}
      {u.chapter !== null && <Card s={s} t={t} n={u.chapter} />}
      {sure && <div style={{ position: 'absolute', inset: 0, background: 'rgba(12,8,16,.6)', display: 'grid', placeItems: 'center', pointerEvents: 'auto', zIndex: 4, padding: 12 }} onClick={(e) => e.stopPropagation()}><div className="ii-wood ii-pop" style={{ padding: 16, width: 'min(440px,100%)', textAlign: 'center' }}><h2>{t('Skip this scene?', '跳过这段剧情？')}</h2><p style={{ margin: '8px 0 14px' }}>{t('Nothing is lost: you keep every item and task. You can watch it later from Story in the task book.', '东西和任务一样不少。以后想看，可以在任务手册的「主线」里重看。')}</p><div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}><Btn auto onClick={() => { ask(false); s.skip(); }}>{t('Skip', '跳过')}</Btn><Btn quiet onClick={() => ask(false)}>{t('Keep watching', '继续看')}</Btn></div></div></div>}
    </div>
  );
}
function Words({ u, g, t, line, n, low }: { u: Stage['ui']; g: Game; t: T; line: string; n: number; low: boolean }) {
  const L = u.line!, me = L.who === 'me', who = L.who && !me ? (WHO[L.who] ? call(L.who, 'me') : ([personOf(L.who).en, personOf(L.who).zh] as [string, string])) : null, W = low ? 64 : view.w < 600 ? 72 : 108;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: low ? 6 : 14, display: 'grid', placeItems: 'center', padding: '0 max(10px,env(safe-area-inset-left))' }}>
      <div className="ii-wood" aria-live="polite" style={{ width: 'min(820px,100%)', padding: low ? '2px 6px' : 10, display: 'flex', gap: 14 }}>
        {L.who && <div style={{ flex: 'none', textAlign: 'center' }}><img src={me ? g.on.mug?.() : portraitUrl(L.who, L.mood)} alt="" style={{ width: W, height: W, outline: '4px solid #64381c' }} />{!low && <div style={{ marginTop: 8, maxWidth: W }}>{me ? g.s.me ?? t('You', '你') : t(...who!)}</div>}</div>}
        <div style={{ flex: 1, minHeight: low ? 58 : view.w < 600 ? 92 : 108, display: 'flex', flexDirection: 'column' }}>
          {low && L.who && <span style={{ color: 'var(--ink2)', fontSize: 14, lineHeight: 1 }}>{me ? g.s.me ?? t('You', '你') : t(...who!)}</span>}
          <p style={{ margin: 0, fontSize: low ? 17 : 20, lineHeight: 1.45, flex: 1, position: 'relative' }}><span style={{ visibility: 'hidden' }}>{line}</span><span style={{ position: 'absolute', inset: 0 }}>{line.slice(0, n)}</span></p>
          <span style={{ alignSelf: 'flex-end', color: 'var(--ink2)', fontSize: 14, lineHeight: 1, opacity: n >= line.length ? 1 : 0 }}>{view.touch ? t('Tap', '点一下继续') : t('E or click', 'E 或点击继续')} ▾</span>
        </div>
      </div>
    </div>
  );
}
/** The open parcel: each thing can be picked up and read about; the letter has to be. */
function Looks({ s, t, low }: { s: Stage; t: T; low: boolean }) {
  const L = s.ui.looks!, [at, pick] = useState<number | null>(null), [seen, see] = useState<Record<number, boolean>>({}), it = at === null ? null : L.list[at], ok = L.list.every((q, i) => !q.must || seen[i]);
  const take = (i: number) => { cue('page'); pick(i); see((v) => ({ ...v, [i]: true })); };
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: low ? '26px 10px 8px' : '56px 12px 16px', background: 'rgba(16,10,18,.5)' }}>
      <div className="ii-wood ii-pop" style={{ padding: low ? 8 : 16, width: 'min(760px,100%)' }} key={at === null ? 'all' : 'one'}>
        {it ? <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: view.w < 620 ? 'wrap' : 'nowrap', justifyContent: 'center' }}>
          <div style={{ flex: 'none' }}><Item id={it.id} max={low ? 180 : view.w < 620 ? 190 : 270} /></div>
          <div style={{ flex: 1, minWidth: 240 }}><h2 style={{ marginBottom: 6 }}>{t(...it.name)}</h2>{it.text.map((x, i) => <p key={i} style={{ margin: '0 0 8px', fontSize: low ? 16 : 18, lineHeight: 1.5 }}>{t(...x)}</p>)}<Btn auto onClick={() => pick(null)}>{t('Put it down', '放下')}</Btn></div>
        </div> : <>
          <h2 style={{ textAlign: 'center' }}>{t(...L.head)}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: low ? 8 : 12, justifyContent: 'center', margin: low ? '6px 0' : '14px 0' }}>{L.list.map((q, i) => <button key={q.id} className="ii-tag" onClick={(e) => { e.stopPropagation(); take(i); }} style={{ width: low ? 122 : view.w < 620 ? 138 : 128, padding: 4, display: 'grid', justifyItems: 'center', alignContent: 'space-between', gap: 4, minHeight: low ? 104 : 128, filter: seen[i] ? undefined : 'brightness(1.06)' }}><img src={itemUrl(q.id)} alt="" style={{ width: itemSize(q.id)[0] * (low ? 0.75 : 1), height: itemSize(q.id)[1] * (low ? 0.75 : 1) }} /><span style={{ lineHeight: 1.2 }}>{t(...q.name)}{seen[i] ? ' ✓' : ''}</span></button>)}</div>
          <div style={{ textAlign: 'center' }}>{ok ? <Btn auto onClick={() => s.reply()}>{t(...L.done)}</Btn> : <span style={{ color: 'var(--ink2)' }}>{t('Pick something up. The letter is at the bottom.', '点一件拿起来看看。信压在最底下。')}</span>}</div>
        </>}
      </div>
    </div>
  );
}
function Name({ s, t }: { s: Stage; t: T }) {
  const L = s.ui.name!, [v, type] = useState(L.value), box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!view.touch) box.current?.focus(); }, []);
  return <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 12 }}><div className="ii-wood ii-pop" style={{ padding: 18, textAlign: 'center', width: 'min(440px,100%)' }}><h2>{t(...L.head)}</h2><p style={{ color: 'var(--ink2)', margin: '6px 0 12px' }}>{t(...L.body)}</p>
    <input ref={box} className="ii-in" maxLength={12} value={v} placeholder={t('Your name', '你的名字')} aria-label={t('Your name', '你的名字')} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.nativeEvent.isComposing) s.reply(v); }} style={{ fontSize: 22, width: 'min(300px,100%)', textAlign: 'center', height: 50, pointerEvents: 'auto' }} />
    <div style={{ marginTop: 14 }}><Btn onClick={() => s.reply(v)}>{t('Write it down', '写上')}</Btn></div></div></div>;
}
/** Which small animal it is, and what to call it. */
export function PetPick({ t, low, value, done, label }: { t: T; low: boolean; value: string; done: (kind: string, name: string) => void; label?: string }) {
  const [k, set] = useState(value), [v, type] = useState('');
  return <div className="ii-wood ii-pop" style={{ padding: low ? 8 : 16, width: 'min(740px,100%)', textAlign: 'center' }}>
    <h2>{t('Who is it, on the step?', '蹲在台阶上的，是谁呢？')}</h2>
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, margin: low ? '6px 0' : '12px 0' }}>{PETS.map((q) => <button key={q} className="ii-tag" aria-pressed={k === q} onClick={(e) => { e.stopPropagation(); cue('tick'); set(q); }} style={{ display: 'grid', placeItems: 'center', minWidth: 84, minHeight: 88, background: k === q ? '#f8d868' : undefined }}><PetShot k={q} act={k === q ? 'happy' : 'idle'} /><span style={{ fontSize: 14, lineHeight: 1.1 }}>{t(...PET_NAME[q])}</span></button>)}</div>
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}><input className="ii-in" maxLength={12} value={v} placeholder={t('Give it a name', '给它起个名字')} aria-label={t('Pet’s name', '宠物的名字')} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.nativeEvent.isComposing) done(k, v); }} style={{ fontSize: 20, width: 220, textAlign: 'center', height: 48, pointerEvents: 'auto' }} /><Btn onClick={() => done(k, v)}>{label ?? t('Welcome home', '欢迎回家')}</Btn></div>
  </div>;
}
const Pets = ({ s, t, low }: { s: Stage; t: T; low: boolean }) => <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: low ? '4px 10px' : 12 }}><PetPick t={t} low={low} value={s.ui.pets!.value} done={(k, v) => s.reply(JSON.stringify([k, v]))} /></div>;
function Card({ s, t, n }: { s: Stage; t: T; n: number }) {
  const c = CHAPTERS.find((x) => x.n === n)!;
  return <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(12,10,22,.72)', color: '#fff3d4', textAlign: 'center', padding: 16 }}><div className="ii-title16"><div style={{ fontSize: 20, letterSpacing: 2 }}>{t(`Chapter ${n}`, `第${'一二三四五六'[n - 1]}章`)}</div><div style={{ fontSize: Math.min(54, view.w * 0.09), lineHeight: 1.25, margin: '6px 0 10px' }}>{t(...c.title)}</div><div style={{ fontSize: 19, marginBottom: 22 }}>{t(...c.sub)}</div><Btn auto onClick={() => s.reply()}>{t('Begin', '开始')}</Btn></div></div>;
}
