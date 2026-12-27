// Everyone the player has met: who they are, what they do, how to address
// them, and who they are to one another.
import { useEffect, useRef, useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import { iconUrl } from './icons.ts';
import { personArt, portraitUrl, PERSON_O, type Face } from './people.ts';
import { PLAYER_NO, WHO, call, close, said, unmasked, type Area } from './who.ts';
import { tiesOf } from './ties.ts';
import { LIFE } from './town.ts';
import { ROOMS } from './rooms.ts';
import { setMe } from './names.ts';
import { cue } from '../../islandAudio';
type T = (en: string, zh: string) => string;
const AREAS: [Area, [string, string]][] = [['town', ['Academy Town', '学院小镇']], ['harbor', ['The harbor', '海港小镇']], ['farm', ['Around the farm', '农场周边']], ['west', ['The west', '西部']], ['hills', ['Hills and mine', '山地与矿洞']], ['isles', ['The isles', '周边小岛']], ['special', ['Elsewhere', '别处']]];
const EVERY = Object.entries(WHO).sort((a, b) => a[1].no - b[1].no).map(([id]) => id);
const known = (g: Game, id: string) => (id === 'n18' ? unmasked(g.s) : !!g.s.friends[id]);
/** The roster, with the one who is not on it once he has been found. */
const roll = (g: Game) => EVERY.filter((id) => !WHO[id].egg || known(g, id));
/** The figure as it is on the island, walking on the spot in four directions. */
function Walk({ id, s = 3 }: { id: string; s?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let n = 0; const calm = matchMedia?.('(prefers-reduced-motion:reduce)').matches;
    const draw = () => { const c = ref.current?.getContext('2d'); if (!c) return; c.imageSmoothingEnabled = false; c.clearRect(0, 0, 400, 200); ([['down', 1], ['side', 1], ['up', 1], ['side', -1]] as [Face, number][]).forEach(([f, d], i) => { const a = personArt(id, f, calm ? -1 : n % 8), x = 15 + i * 26; c.fillStyle = 'rgba(70,40,20,.28)'; c.fillRect(x - 6, 32, 13, 2); c.save(); c.translate(x, 33); c.scale(d, 1); c.drawImage(a, -PERSON_O[0], -PERSON_O[1]); c.restore(); }); n++; };
    draw(); if (calm) return; const h = setInterval(draw, 130); return () => clearInterval(h);
  }, [id]);
  return <canvas ref={ref} width={108} height={36} aria-hidden style={{ width: 108 * s, height: 36 * s, maxWidth: '100%', imageRendering: 'pixelated', background: '#ecd6a4', outline: '2px solid #c89c5c' }} />;
}
export function PeopleTab({ g, t, narrow }: { g: Game; t: T; narrow: boolean }) {
  const ALL = roll(g), met = ALL.filter((id) => known(g, id)), [id, pick] = useState<string | null>(g.sayer === 'me' || g.sayer && known(g, g.sayer) ? g.sayer : narrow ? null : met[0] ?? null), low = view.h < 520, box = useRef<HTMLDivElement>(null);
  const go = (x: string | null) => { cue(x ? 'tick' : 'page'); pick(x); if (x) g.sayer = x; box.current?.scrollIntoView?.({ block: 'nearest' }); };
  const list = <div style={{ width: narrow ? '100%' : low ? 236 : 306, maxHeight: narrow ? undefined : low ? view.h - 110 : 520, overflow: 'auto', flex: 'none' }}>
    <p style={{ margin: '0 0 6px', color: 'var(--ink2)' }}>{t(`You have met ${met.length} of ${ALL.length}.`, `已经认识 ${met.length} / ${ALL.length} 人`)}</p>
    {AREAS.map(([a, l]) => <section key={a} style={{ marginBottom: 8 }}><h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{t(...l)}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{a === 'farm' && <Tile id="me" on={id === 'me'} name={g.s.me ?? t('You', '你')} src={g.on.mug?.()} go={go} />}{ALL.filter((x) => WHO[x].area === a).map((x) => { const k = known(g, x), n = call(x); return <Tile key={x} id={x} on={x === id} name={k ? t(...(x === 'n18' ? n : WHO[x].name)) : ' '} src={k ? portraitUrl(x) : undefined} label={k ? t(...n) : t('Someone you have not met yet', '还没认识的人')} go={go} />; })}</div>
    </section>)}
  </div>;
  if (!met.length) return <p>{t('Nobody yet. Say hello to someone and they’ll be written down here.', '还没有认识的人。去跟岛上的人打声招呼，就会记在这里。')}</p>;
  if (narrow && !id) return <div ref={box}>{list}</div>;
  return <div ref={box} style={{ display: 'flex', gap: 18 }}>{!narrow && list}<div style={{ flex: 1, minWidth: 0 }}>{id === 'me' ? <Me g={g} t={t} met={met.length} narrow={narrow} /> : id ? <About g={g} t={t} id={id} narrow={narrow} go={go} /> : <p style={{ color: 'var(--ink2)' }}>{t('Pick someone.', '选一个人看看。')}</p>}{narrow && <button data-back className="ii-btn" data-quiet="true" style={{ marginTop: 10, minHeight: 44 }} onClick={() => go(null)}>{t('Everyone', '返回名单')}</button>}</div></div>;
}
function Tile({ id, on, name, src, label, go }: { id: string; on: boolean; name: string; src?: string; label?: string; go: (id: string) => void }) {
  return <button data-who={id} className="ii-tag" disabled={!src} aria-pressed={on} aria-label={label ?? name} title={src ? label ?? name : undefined} onClick={() => go(id)} style={{ width: 68, height: 68, padding: 0, display: 'grid', justifyItems: 'center', alignContent: 'center', background: on ? '#f8d878' : undefined }}>{src ? <img src={src} alt="" style={{ width: 34, height: 34, outline: on ? '2px solid #b8402c' : undefined }} /> : <span style={{ color: 'var(--ink2)', fontSize: 20, height: 34 }}>?</span>}<span style={{ fontSize: 12, lineHeight: '13px', height: 13, margin: '0 -9px', maxWidth: 62, overflow: 'hidden', whiteSpace: 'nowrap' }}>{name}</span></button>;
}
/** The player's own page. The name can be changed here at any time; everyone uses it from then on. */
function Me({ g, t, met, narrow }: { g: Game; t: T; met: number; narrow: boolean }) {
  const [name, type] = useState(g.s.me ?? ''), tidy = name.replace(/[{}<>]/g, '').trim().slice(0, 12), fresh = tidy !== (g.s.me ?? '');
  const keep = () => { g.s.me = tidy || undefined; setMe(g.s.me); type(tidy); cue('morning'); g.save(); g.touch(); };
  const rows: [string, string][] = [
    [t('Work', '职业'), t('Farmer, and newest islander', '农场主，岛上最新的居民')],
    [t('Neighbors call you', '大家叫你'), g.s.me ?? t('“friend,” until you give a name', '还没起名字，大家先叫你「朋友」')],
    [t('Lives at', '住处'), t('The old farmhouse', '爷爷留下的老农舍')], [t('On the island', '上岛'), t(`${g.s.day} days`, `第 ${g.s.day} 天`)], [t('Neighbors met', '认识的人'), `${met} / ${roll(g).length}`],
  ];
  return <article aria-label={t('You', '你')}>
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <img src={g.on.mug?.()} alt="" style={{ width: narrow ? 96 : 144, height: narrow ? 96 : 144, outline: '4px solid #64381c' }} />
      <div style={{ flex: 1, minWidth: 180 }}>
        <div style={{ color: 'var(--ink2)', fontSize: 14 }}>No. {PLAYER_NO}</div>
        <h2 style={{ margin: '0 0 8px' }}>{g.s.me ?? t('You', '你')}</h2>
        <label style={{ display: 'block', color: 'var(--ink2)', fontSize: 14, marginBottom: 4 }} htmlFor="ii-me">{t('What should people call you?', '大家该怎么称呼你？')}</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><input id="ii-me" className="ii-in" maxLength={12} value={name} placeholder={t('Your name', '你的名字')} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.nativeEvent.isComposing && fresh) keep(); }} style={{ width: 170, height: 44 }} /><button className="ii-btn" disabled={!fresh} onClick={keep} style={{ minHeight: 44 }}>{t('Save', '保存')}</button></div>
      </div>
    </div>
    <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '3px 14px', margin: '14px 0 0' }}>{rows.map(([a, b]) => <div key={a} style={{ display: 'contents' }}><dt style={{ color: 'var(--ink2)' }}>{a}</dt><dd style={{ margin: 0 }}>{b}</dd></div>)}</dl>
  </article>;
}
function About({ g, t, id, narrow, go }: { g: Game; t: T; id: string; narrow: boolean; go: (id: string) => void }) {
  const p = WHO[id], l = LIFE[id], f = g.s.friends[id], at = g.on.find?.(id), home = ROOMS[l.home.replace('~', '')]?.name, near = tiesOf(id).filter((x) => x.id !== 'n18' || unmasked(g.s));
  const head = call(id), way = call(id, 'me'), hearts = Math.min(5, Math.floor((f?.pts ?? 0) / 40)), child = p.age !== null && p.age < 13;
  const age = p.age === null ? t('Unknown', '不明') : String(p.age), sex = p.sex === '?' ? t('Unknown', '不明') : p.sex === 'm' ? (child ? t('Boy', '男孩') : t('Man', '男')) : child ? t('Girl', '女孩') : t('Woman', '女');
  const rows: [string, string][] = [
    [t('Work', '职业'), t(...p.job)], [t('Age', '年龄'), age], [t('Gender', '性别'), sex],
    [t('Formal address', '正式称呼'), t(...said(id, 'formal'))], [t('You call them', '你现在叫'), t(...way) + (close(id) ? t(` (since day ${close(id)})`, `（第 ${close(id)} 天起）`) : '')],
    ...(home ? [[t('Lives at', '住处'), t(...home)] as [string, string]] : []),
    [t('Now', '现在'), !at ? t('Away', '不在岛上') : at.place ? t(...at.place) : t('Outdoors', '在户外')],
  ];
  return <article aria-label={t(...head)}>
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <img src={portraitUrl(id, 1)} alt="" style={{ width: narrow ? 96 : 144, height: narrow ? 96 : 144, outline: '4px solid #64381c' }} />
      <div style={{ flex: 1, minWidth: 180 }}>
        <div style={{ color: 'var(--ink2)', fontSize: 14 }}>No. {String(p.no).padStart(2, '0')} · {t(p.name[0], p.name[1])}</div>
        <h2 style={{ margin: '0 0 2px' }}>{t(...head)}</h2>
        <div style={{ margin: '0 0 6px' }}>{t(...l.nature)}</div>
        <div aria-label={t(`Friendship ${hearts} of 5`, `交情 ${hearts} / 5`)} style={{ display: 'flex', gap: 2 }}>{[0, 1, 2, 3, 4].map((i) => <img key={i} src={iconUrl('heart')} alt="" style={{ width: 18, height: 18, filter: i < hearts ? undefined : 'grayscale(1) opacity(.35)' }} />)}</div>
        {!narrow && <div style={{ marginTop: 8 }}><Walk id={id} s={2} /></div>}
      </div>
    </div>
    <p style={{ margin: '10px 0' }}>{t(...l.tale)}</p>
    <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '3px 14px', margin: 0 }}>{rows.map(([a, b]) => <div key={a} style={{ display: 'contents' }}><dt style={{ color: 'var(--ink2)' }}>{a}</dt><dd style={{ margin: 0 }}>{b}</dd></div>)}</dl>
    {near.length > 0 && <><h3 style={{ margin: '12px 0 6px', fontSize: 16 }}>{t('People close by', '身边的人')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 4 }}>{near.map((x) => { const k = known(g, x.id); return <button key={x.id} className="ii-row" disabled={!k} onClick={() => go(x.id)} style={{ minHeight: 44 }}><img src={portraitUrl(x.id)} alt="" style={{ width: 32, height: 32, flex: 'none', filter: k ? undefined : 'brightness(.25)' }} /><span style={{ lineHeight: 1.25 }}>{t(...WHO[x.id].name)}<br /><small style={{ color: 'var(--ink2)' }}>{t(...x.label)}</small></span></button>; })}</div></>}
  </article>;
}
