// The island map: drawn like a chart on parchment (mapArt.ts), with the
// player, every house under its own sign, search, filters, a way to follow,
// and zoom and drag. The home valley is on it from the first day: the old
// map in the parcel shows it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import { iconUrl } from './icons.ts';
import { signUrl } from './signs.ts';
import { explored, mapMarks, FOG, REGIONS } from './mapArt.ts';
import { fill } from './names.ts';
import { data } from '../world';
import { matches, places, type Group, type Place } from './places.ts';
import { PlaceCard } from './GuideUi.tsx';
import { aimNow, aimName, pinTo, soilAt, tracks } from './guide.ts';
import { WHO, call } from './who.ts';
import { portraitUrl } from './people.ts';
import { cue } from '../../islandAudio';

const HALO = '1px 1px #f6e6bc,-1px 0 #f6e6bc,0 -1px #f6e6bc,1px 0 #f6e6bc,0 1px #f6e6bc,-1px -1px #f6e6bc';
const HALO2 = '2px 0 #f6e6bc,-2px 0 #f6e6bc,0 2px #f6e6bc,0 -2px #f6e6bc,2px 2px #f6e6bc,-2px 2px #f6e6bc,2px -2px #f6e6bc,-2px -2px #f6e6bc';
const HOME = [2480, 2400, 3520, 3840];
type Show = Group | 'tasks' | 'folk';
const FILTERS: [Show, string, [string, string]][] = [['shop', 'coin', ['Shops', '商店']], ['learn', 'book', ['Learning', '学习']], ['home', 'heart', ['Homes', '住宅']], ['farm', 'carrot', ['Farms', '农业']], ['travel', 'rod', ['Travel', '交通']], ['explore', 'fiber', ['Sights', '探索']], ['tasks', 'star', ['Tasks', '任务']], ['folk', 'paw', ['Neighbors', '居民']]];
/** Written on the chart however far off it is held. */
const BIG = new Set(['F01', 'B02', 'B05', 'B03', 'MUS', 'B09', 'B01', 'F16', 'F09', 'W01', 'W02', 'W04', 'S01', 'B12', 'A04', 'B19', 'F06', 'F12', 'W03']);

const FIRST = new Set(['F01', 'B02', 'B05', 'F16', 'W01']);

export default function WorldMap({ g, t }: { g: Game; t: (e: string, z: string) => string }) {
  const [, again] = useState(0); useEffect(() => { const h = setInterval(() => again((n) => n + 1), 500); return () => clearInterval(h); }, []); // people walk on, and the way is still being worked out
  const src = g.on.map!(), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), small = view.w < 760, low = view.h < 520;
  const seen = (x: number, y: number) => (x >= HOME[0] && x < HOME[2] && y >= HOME[1] && y < HOME[3]) || !!g.s.explored[Math.floor(x / (6400 / FOG.w)) + ',' + Math.floor(y / (4800 / FOG.h))];
  // open on what is known so far, not on a whole sheet of blank paper
  const first = useMemo(() => { let a = HOME[0] / 160, b = HOME[1] / 160, c = HOME[2] / 160, d = HOME[3] / 160; const near = src.x > HOME[0] - 400 && src.x < HOME[2] + 400 && src.y > HOME[1] - 400 && src.y < HOME[3] + 400; if (!near) for (const k in g.s.explored) { const [x, y] = k.split(',').map(Number); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + 1); d = Math.max(d, y + 1); } return { z: Math.max(1, Math.min(3, Math.floor(Math.min(FOG.w / (c - a + 1), FOG.h / (d - b + 1)) * 10) / 10)), x: (a + c) / 2 / FOG.w, y: (b + d) / 2 / FOG.h }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [z, setZ] = useState(first.z), [at, setAt] = useState({ x: first.x, y: first.y }), [show, setShow] = useState<Record<Show, boolean>>({ shop: true, learn: true, home: false, farm: true, travel: true, explore: true, tasks: true, folk: false });
  const [word, look] = useState(''), [on, pick] = useState<string | null>(null), [spot, setSpot] = useState<[number, number] | null>(null), [tip, setTip] = useState<{ x: number; y: number; s: string } | null>(null), [tab, turn] = useState<'info' | 'coach' | 'show'>('info');
  const drag = useRef<{ x: number; y: number; ax: number; ay: number; far: boolean } | null>(null), pinch = useRef(new Map<number, [number, number]>()), [size, setSize] = useState({ w: 760, h: 440 });
  useEffect(() => { const f = () => { const r = box.current!; setSize({ w: r.clientWidth, h: r.clientHeight }); }; f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const k = Math.min(size.w / 800, size.h / 600) * z, W = 800 * k, H = 600 * k;
  const ox = W <= size.w ? (size.w - W) / 2 : Math.min(0, Math.max(size.w - W, size.w / 2 - at.x * W)), oy = H <= size.h ? (size.h - H) / 2 : Math.min(0, Math.max(size.h - H, size.h / 2 - at.y * H));
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!;
    c.width = 800; c.height = 600; x.imageSmoothingEnabled = false;
    if (src.canvas) x.drawImage(src.canvas, 0, 0);
    // what has not been walked yet is still blank paper
    const cw = 800 / FOG.w, ch = 600 / FOG.h, open = (i: number, j: number) => seen((i + 0.5) * 160, (j + 0.5) * 160);
    for (let j = 0; j < FOG.h; j++) for (let i = 0; i < FOG.w; i++) if (!open(i, j)) for (let y = 0; y < ch; y += 2) for (let xx = 0; xx < cw; xx += 2) {
      const near = [[-1, 0, xx], [1, 0, cw - xx], [0, -1, y], [0, 1, ch - y]].some(([a, b, d]) => d < 7 && open(i + a, j + b) && ((xx + y * 2 + i * 7) % 10) / 10 > d / 7);
      if (near) continue;
      const v = ((i * cw + xx) * 7 + (j * ch + y) * 13) % 97;
      x.fillStyle = v < 5 ? '#d4b882' : v < 9 ? '#efdcb0' : '#e3ca96'; x.fillRect(Math.floor(i * cw + xx), Math.floor(j * ch + y), 2, 2);
    }
  }, [src.canvas, g.s.explored]); // eslint-disable-line react-hooks/exhaustive-deps
  const px = (x: number, y: number) => [ox + (x / 6400) * W, oy + (y / 4800) * H] as const, back = (X: number, Y: number): [number, number] => [((X - ox) / W) * 6400, ((Y - oy) / H) * 4800];
  const bs = useMemo(() => new Map(data.buildings.map((b) => [b.id, b])), []), jobs = tracks(g), aim = aimNow(g);
  const wanted = new Set(jobs.flatMap((q) => [q.at, ...q.steps.filter((x) => !x.done).map((x) => x.aim)]).map((a) => (a && /^[bi]:/.test(a) ? a.split(':')[1] : '')).filter(Boolean));
  // names are set down one after another; one that would lie over another, or
  // over the player's own mark, waits until the map is held closer
  const laid: number[][] = [], me = px(src.x, src.y);
  laid.push([me[0] - 13, me[1] - 32, me[0] + 13, me[1] + 4]);
  const fits = (cx: number, top: number, text: string, fs: number, pad = 2) => { let w = 0; for (const c of text) w += c > '\u2e80' ? fs : fs * 0.56; const r = [cx - w / 2 - pad, top, cx + w / 2 + pad, top + fs + 1]; if (r[0] < 2 || r[2] > size.w - 2 || r[1] < 2 || r[3] > size.h - 2 || laid.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false; laid.push(r); return true; };
  const lands = REGIONS.filter((r) => r.at.some(([x, y]) => seen(x, y))).map((r) => { const [x, y] = px(r.x, r.y), fs = z > 1.6 ? 22 : 19; return { ...r, X: x, Y: y, fs }; });
  const found = word.trim() ? places().filter((p) => matches(p, word)) : [], hit = new Set(found.map((p) => p.id));
  const folk = Object.keys(WHO).filter((id) => (g.s.friends[id]?.pts ?? 0) > 0);
  const near = z * (size.w / 760);
  const houses = places().filter((p) => { const b = bs.get(p.id)!; if (p.id === on || hit.has(p.id)) return true; if (wanted.has(p.id) && show.tasks) return seen(b.x, b.y) || aim?.aim.includes(p.id); return !word.trim() && show[p.g] && seen(b.x, b.y) && (BIG.has(p.id) || near > 1.9 || (near > 1.4 && p.g !== 'home')); })
    .sort((a, b) => +(b.id === on) - +(a.id === on) || +wanted.has(b.id) - +wanted.has(a.id) || +FIRST.has(b.id) - +FIRST.has(a.id) || +BIG.has(b.id) - +BIG.has(a.id))
    .map((p) => { const b = bs.get(p.id)!, [X, Y] = px(b.x, b.y - 26), s = near > 3 ? 28 : near > 1.9 ? 22 : 18, r = [X - s / 2, Y - s / 2, X + s / 2, Y + s / 2]; if (X < -20 || Y < -20 || X > size.w + 20 || Y > size.h + 20) return null; const crowd = laid.slice(1).some((q) => r[0] + 3 < q[2] && r[2] - 3 > q[0] && r[1] + 3 < q[3] && r[3] - 3 > q[1]); if (crowd && p.id !== on && !wanted.has(p.id) && !hit.has(p.id)) return null; laid.push(r); return { p, X, Y, s }; }).filter((q): q is { p: Place; X: number; Y: number; s: number } => !!q)
    .map((q) => { const n = t(...fill(q.p.name)), w = [...n].reduce((a, c) => a + (c > '\u2e80' ? 14 : 8), 0), low = q.s / 2 + 1, tell = BIG.has(q.p.id) || near > 2.6 || q.p.id === on || hit.has(q.p.id) || wanted.has(q.p.id); return { ...q, name: !tell ? null : fits(q.X, q.Y + low, n, 14) ? [0, low] : fits(q.X, q.Y - low - 14, n, 14) ? [0, -low - 14] : fits(q.X + w / 2 + low + 3, q.Y - 7, n, 14) ? [w / 2 + low + 3, -7] : fits(q.X - w / 2 - low - 3, q.Y - 7, n, 14) ? [-w / 2 - low - 3, -7] : null }; });
  const sights = word.trim() || !show.explore ? [] : mapMarks().filter((m) => m.g !== 'town' && !places().some((p) => { const b = bs.get(p.id)!; return Math.abs(b.x - m.x) < 4 && Math.abs(b.y - m.y) < 4; }) && (z > 1.6 || m.big) && seen(m.x, m.y)).map((m) => { const [X, Y] = px(m.x, m.y); return { ...m, X, Y, ok: fits(X, Y - 7, t(m.en, m.zh), 14) }; });
  const names = lands.filter((r) => fits(r.X, r.Y - r.fs / 2, t(r.en, r.zh), r.fs + 3, 4));
  const done = explored(g.s.explored);
  const zoom = (d: number, mx?: number, my?: number) => { const nz = Math.max(1, Math.min(7, Math.round(z * d * 10) / 10)); if (mx !== undefined && my !== undefined && nz !== z) { const [wx, wy] = back(mx, my), q = nz / z; setAt({ x: wx / 6400 + (size.w / 2 - mx) / (W * q), y: wy / 4800 + (size.h / 2 - my) / (H * q) }); } setZ(nz); };
  const tap = (X: number, Y: number) => {
    const best = houses.map((q) => ({ q, d: Math.hypot(X - q.X, Y - q.Y - (q.name ? 6 : 0)) })).filter((q) => q.d < 24).sort((a, b) => a.d - b.d)[0];
    if (best) { pick(best.q.p.id); setSpot(null); turn('info'); cue('tick'); return; }
    const p = back(X, Y); if (p[0] < 0 || p[1] < 0 || p[0] > 6400 || p[1] > 4800) return; setSpot(p); pick(null); turn('info'); cue('tick');
  };
  const goTo = (p: Place) => { const b = bs.get(p.id)!; setAt({ x: b.x / 6400, y: b.y / 4800 }); if (z < 3) setZ(3.4); pick(p.id); setSpot(null); turn('info'); look(''); cue('page'); };
  const local = (e: { clientX: number; clientY: number }) => { const r = box.current!.getBoundingClientRect(); return [(e.clientX - r.left) / view.k, (e.clientY - r.top) / view.k] as const; };
  const pinB = aim?.aim.startsWith('f:') ? soilAt(g.s, aim.aim.slice(2), 0, 0) : aim?.aim.startsWith('xy:') ? aim.aim.slice(3).split(',').map(Number) as [number, number] : null, pinP = aim?.aim.startsWith('p:') ? g.on.find?.(aim.aim.slice(2)) : null, pinH = aim && /^[bi]:/.test(aim.aim) ? bs.get(aim.aim.split(':')[1]) : null, goal = pinB ? pinB : pinP ? [pinP.x, pinP.y] : pinH ? [pinH.x, pinH.y] : null;
  const tall = small ? Math.max(210, Math.min(view.h * 0.42, (view.w - 60) * 0.75)) : low ? Math.max(170, view.h - 112) : Math.max(240, Math.min(560, view.h - 226));
  const find = <input className="ii-in" value={word} onChange={(e) => { look(e.target.value); turn('info'); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') { look(''); e.currentTarget.blur(); } if (e.key === 'Enter' && found[0]) goTo(found[0]); }} placeholder={t('Find a place or person', '找建筑或居民')} aria-label={t('Find a place or person', '找建筑或居民')} style={{ width: small ? 150 : low ? '100%' : 190, height: 36, flex: 'none', pointerEvents: 'auto' }} />;
  const chips = FILTERS.map(([id, ic, l]) => <button key={id} className="ii-chip" aria-pressed={show[id]} style={{ display: 'flex', gap: 4, alignItems: 'center', flex: 'none' }} onClick={() => { setShow({ ...show, [id]: !show[id] }); cue('tick'); }}><img src={iconUrl(ic)} width={16} height={16} alt="" />{t(...l)}</button>);
  const side = <div style={{ width: small ? '100%' : low ? 232 : 262, flex: 'none', display: 'flex', flexDirection: 'column', gap: 6, maxHeight: small ? undefined : low ? tall : tall + 44, overflow: small ? 'visible' : 'auto', paddingRight: small ? 0 : 4 }}>
    {low && !small && find}
    <div style={{ display: 'flex', gap: 6 }}><button className="ii-chip" style={{ flex: 1 }} aria-pressed={tab === 'info'} onClick={() => turn('info')}>{t('Places', '地点')}</button><button className="ii-chip" style={{ flex: 1 }} aria-pressed={tab === 'coach'} onClick={() => turn('coach')}>{low && !small ? t('Coach', '驿站') : t('Free coach', '免费驿站')}</button>{low && !small && <button className="ii-chip" style={{ flex: 1 }} aria-pressed={tab === 'show'} onClick={() => turn('show')}>{t('Show', '筛选')}</button>}</div>
    {tab === 'show' && low && !small ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>{chips}</div> : tab === 'coach' ? <>
      {src.posts.filter((p) => p.been).map((p) => <button key={p.id} className="ii-btn" style={{ minHeight: 40, padding: '3px 10px' }} disabled={!src.ride} title={!src.ride ? t('Go outside first', '先走到户外') : undefined} onClick={() => src.ride?.(p.id)}>{t(...p.name)}</button>)}
      {src.posts.some((p) => !p.been) && <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.4 }}>{((n) => t(`${n} more ${n > 1 ? 'stops' : 'stop'} on the island. Walk to one to unlock it.`, `岛上还有 ${n} 个驿站，走到那里就会加进来。`))(src.posts.filter((p) => !p.been).length)}</div>}
      {!src.ride && <p style={{ color: 'var(--ink2)', fontSize: 14 }}>{t('Go outside to take the coach.', '走到户外就能坐车。')}</p>}
    </> : word.trim() ? <div style={{ display: 'grid', gap: 2 }}>
      {found.slice(0, 9).map((p) => { const b = bs.get(p.id)!; return <button key={p.id} className="ii-row" style={{ minHeight: 40 }} onClick={() => goTo(p)}><img src={signUrl(p.sign)} width={26} height={26} alt="" /><span style={{ flex: 1, lineHeight: 1.25 }}>{t(...fill(p.name))}{!seen(b.x, b.y) && <small style={{ display: 'block', color: 'var(--ink2)' }}>{t('Not been there yet', '还没去过')}</small>}</span></button>; })}
      {folk.filter((id) => call(id, 'me').concat(WHO[id].job).some((x) => x.toLowerCase().includes(word.trim().toLowerCase()))).slice(0, 5).map((id) => { const w = g.on.find?.(id); return <button key={id} className="ii-row" style={{ minHeight: 40 }} onClick={() => { pinTo(g, 'p:' + id); cue('pick'); g.open(null); }}><img src={portraitUrl(id, 0)} width={26} height={26} alt="" /><span style={{ flex: 1, lineHeight: 1.25 }}>{t(...call(id, 'me'))}<small style={{ display: 'block', color: 'var(--ink2)' }}>{w?.place ? t(...w.place) : t('Out and about', '在外面')}</small></span><span style={{ fontSize: 14, color: '#34608c' }}>{t('Find', '去找')}</span></button>; })}
      {!found.length && <p style={{ color: 'var(--ink2)' }}>{t('Nothing by that name.', '没有找到。')}</p>}
    </div> : on ? <PlaceCard g={g} t={t} id={on} close={() => pick(null)} /> : spot ? <div className="ii-tag" style={{ padding: 8 }}><h3>{t('This spot', '地图上的这个位置')}</h3><p style={{ margin: '4px 0 8px', color: 'var(--ink2)', fontSize: 15 }}>{seen(spot[0], spot[1]) ? t('Mark it, and the arrow will lead you there.', '标记以后，脚边的箭头会带你过去。') : t('You haven’t been here yet. The arrow will still find the way.', '这里还没去过，箭头一样能带路。')}</p><button className="ii-btn" onClick={() => { pinTo(g, `xy:${Math.round(spot[0])},${Math.round(spot[1])}`); cue('pick'); g.open(null); }}>{t('Go here', '去这里')}</button></div>
      : <>
        <div style={{ color: 'var(--ink2)', lineHeight: 1.4 }}>{src.place && <div>{t('You’re at ', '你在：') + src.place}</div>}<div>{t('Explored ', '已探索 ')}{done >= 1 ? 100 : Math.min(99, Math.round(done * 100))}%</div></div>
        <p style={{ color: 'var(--ink2)', fontSize: 14, margin: 0, lineHeight: 1.45 }}>{t('Tap a sign to see what the place is for. Tap anywhere else to mark a spot.', '点招牌看这家店是做什么的，点空白处可以标记地点。')}</p>
        {aim && <div className="ii-tag" style={{ padding: '3px 8px', display: 'flex', gap: 6, alignItems: 'center' }}><i className="ii-dot" /><span style={{ flex: 1, lineHeight: 1.35 }}>{t('Heading for ', '正在前往：')}{((q) => (q ? t(...q) : t('the task', '任务地点')))(aimName(g, aim.aim))}</span>{aim.pin && <button className="ii-mini" onClick={() => { pinTo(g, null); cue('tick'); }}>{t('Clear', '取消')}</button>}</div>}
      </>}
  </div>;
  return (
    <div>
      {(!low || small) && <div style={{ display: 'flex', gap: 5, flexWrap: small ? 'nowrap' : 'wrap', overflowX: small ? 'auto' : undefined, marginBottom: 7, alignItems: 'center', scrollbarWidth: 'none' }}>{find}{chips}</div>}
      <div className="ii-cols" style={{ display: 'flex', gap: 10 }}>
        <div ref={box} style={{ flex: '1 1 auto', minWidth: 0, position: 'relative', height: tall, overflow: 'hidden', background: '#e3ca96', outline: '4px solid #64381c', touchAction: 'none', cursor: 'grab', pointerEvents: 'auto' }}
          onWheel={(e) => { const [x, y] = local(e); zoom(e.deltaY < 0 ? 1.25 : 0.8, x, y); }}
          onPointerDown={(e) => { pinch.current.set(e.pointerId, [e.clientX, e.clientY]); drag.current = pinch.current.size > 1 ? null : { x: e.clientX, y: e.clientY, ax: W <= size.w ? 0.5 : (size.w / 2 - ox) / W, ay: H <= size.h ? 0.5 : (size.h / 2 - oy) / H, far: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            const was = pinch.current.get(e.pointerId); if (was && pinch.current.size === 2) { const o = [...pinch.current].find(([id]) => id !== e.pointerId)![1], a = Math.hypot(was[0] - o[0], was[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (Math.abs(b - a) > 12) { zoom(b / a); pinch.current.set(e.pointerId, [e.clientX, e.clientY]); } return; }
            const d = drag.current; if (d) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.far = true; if (d.far) setAt({ x: Math.max(0, Math.min(1, d.ax - (e.clientX - d.x) / view.k / W)), y: Math.max(0, Math.min(1, d.ay - (e.clientY - d.y) / view.k / H)) }); setTip(null); return; }
            const [x, y] = local(e), q = houses.find((h) => Math.hypot(h.X - x, h.Y - y) < 15); setTip(q ? { x: q.X, y: q.Y - q.s / 2 - 24, s: t(...fill(q.p.name)) } : null);
          }}
          onPointerUp={(e) => { const d = drag.current; drag.current = null; pinch.current.delete(e.pointerId); if (d && !d.far) { const [x, y] = local(e); tap(x, y); } }} onPointerCancel={(e) => { drag.current = null; pinch.current.delete(e.pointerId); }} onPointerLeave={() => setTip(null)}>
          <canvas ref={cv} style={{ position: 'absolute', left: ox, top: oy, width: W, height: H, imageRendering: 'pixelated', maxWidth: 'none' }} />
          {src.path && src.path.length > 2 && <svg width={size.w} height={size.h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden><polyline points={src.path.filter((_, i) => i % 3 === 0 || i === src.path!.length - 1).map(([x, y]) => px(x, y).map((v) => Math.round(v)).join(',')).join(' ')} fill="none" stroke="#fff4d6" strokeWidth={6} /><polyline points={src.path.filter((_, i) => i % 3 === 0 || i === src.path!.length - 1).map(([x, y]) => px(x, y).map((v) => Math.round(v)).join(',')).join(' ')} fill="none" stroke="#c83c2c" strokeWidth={3} strokeDasharray="7 5" /></svg>}
          {names.map((r) => <div key={r.en} style={{ position: 'absolute', left: r.X, top: r.Y, transform: 'translate(-50%,-50%)', pointerEvents: 'none', whiteSpace: 'nowrap', color: '#6a2c10', fontSize: r.fs, lineHeight: 1, letterSpacing: 3, textShadow: HALO + ',' + HALO2 }}>{t(r.en, r.zh)}</div>)}
          {sights.map((m, i) => m.ok && <div key={i} style={{ position: 'absolute', left: m.X, top: m.Y - 7, transform: 'translateX(-50%)', pointerEvents: 'none', whiteSpace: 'nowrap', color: '#5c4022', textShadow: HALO, fontSize: 14, lineHeight: 1 }}>{t(m.en, m.zh)}</div>)}
          {src.posts.filter((p) => p.been).map((p) => { const [x, y] = px(p.x, p.y); return <div key={p.id} style={{ position: 'absolute', left: x - 5, top: y - 5, width: 10, height: 10, background: '#3c78a8', border: '2px solid #fff4d6', outline: '2px solid #1c3048', pointerEvents: 'none' }} />; })}
          {houses.map(({ p, X, Y, s, name }) => <div key={p.id} style={{ position: 'absolute', left: X, top: Y, pointerEvents: 'none', zIndex: p.id === on ? 2 : 1 }}><img src={signUrl(p.sign)} alt="" style={{ position: 'absolute', width: s, height: s, left: -s / 2, top: -s / 2, maxWidth: 'none', outline: p.id === on || hit.has(p.id) ? '3px solid #d8402c' : undefined }} />{wanted.has(p.id) && show.tasks && <img src={iconUrl('star')} alt="" style={{ position: 'absolute', width: 16, height: 16, left: s / 2 - 8, top: -s / 2 - 8, maxWidth: 'none' }} />}{name && <span style={{ position: 'absolute', left: name[0], top: name[1], transform: 'translateX(-50%)', whiteSpace: 'nowrap', color: '#3c2414', textShadow: HALO, fontSize: 14, lineHeight: 1 }}>{t(...fill(p.name))}</span>}</div>)}
          {show.folk && folk.map((id) => { const w = g.on.find?.(id); if (!w) return null; const [x, y] = px(w.x, w.y); return <img key={id} src={portraitUrl(id, 0)} title={t(...call(id, 'me'))} alt={t(...call(id, 'me'))} style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, maxWidth: 'none', background: '#f6e6bc', outline: '1px solid #64381c', pointerEvents: 'none' }} />; })}
          {goal && (([x, y]) => <div style={{ position: 'absolute', left: x, top: y, pointerEvents: 'none', zIndex: 3 }}><i style={{ position: 'absolute', left: -8, top: -34, width: 16, height: 16, background: '#d8402c', border: '3px solid #fff4d6', outline: '2px solid #4c1410', transform: 'rotate(45deg)' }} /></div>)(px(goal[0], goal[1]))}
          {spot && (([x, y]) => <div style={{ position: 'absolute', left: x - 7, top: y - 7, width: 14, height: 14, border: '3px solid #d8402c', outline: '2px solid #fff4d6', pointerEvents: 'none' }} />)(px(spot[0], spot[1]))}
          <svg width="30" height="34" viewBox="-15 -17 30 34" style={{ position: 'absolute', left: me[0] - 15, top: me[1] - 17, pointerEvents: 'none', zIndex: 4 }} role="img" aria-label={t('You', '你在这里')}><g transform={`rotate(${src.dir ?? 0})`}><path d="M0 -15 L9 -1 L3 -3 L-3 -3 L-9 -1Z" fill="#fff4d6" stroke="#4c1410" strokeWidth="2" /></g><circle r="6.5" fill="#d8402c" stroke="#fff4d6" strokeWidth="2.5" /><circle r="8.5" fill="none" stroke="#4c1410" strokeWidth="1.5" /></svg>
          {tip && <div className="ii-plate ii" style={{ opacity: 1, left: tip.x, top: Math.max(2, tip.y), transform: 'translateX(-50%)', zIndex: 5 }}>{tip.s}</div>}
          <div style={{ position: 'absolute', right: 6, bottom: 6, display: 'flex', flexDirection: 'column', gap: 4, zIndex: 6 }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>{([['＋', t('Zoom in', '放大'), () => zoom(1.5)], ['－', t('Zoom out', '缩小'), () => zoom(0.66)], ['◎', t('Find me', '回到我的位置'), () => { setAt({ x: src.x / 6400, y: src.y / 4800 }); if (z < 3) setZ(3.4); }]] as [string, string, () => void][]).map(([c, l, f]) => <button key={c} className="ii-dark" style={{ width: 40, height: 40, display: 'grid', placeItems: 'center' }} title={l} aria-label={l} onClick={f}>{c}</button>)}</div>
        </div>
        {side}
      </div>
    </div>
  );
}
