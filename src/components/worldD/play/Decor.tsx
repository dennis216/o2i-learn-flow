// Arranging the farmhouse. The room is drawn exactly as it is walked in, and
// every piece can be dragged with a finger or a mouse, or moved by keyboard.
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import * as S from './sim.ts';
import { furn } from './furn.ts';
import { cannot, FLOORS, homeRoom, keep, packed, PAPERS, PIECES, standing, store, unpack } from './home.ts';
import { cue } from '../../islandAudio';
import { mark } from './guide.ts';
type T = (en: string, zh: string) => string;
const pics = new Map<string, string>();
const pic = (k: string, v: number) => { const q = k + v; let u = pics.get(q); if (!u) pics.set(q, (u = furn(k, v).c.toDataURL())); return u; };
export default function Decor({ g, t }: { g: Game; t: T }) {
  const [, draw] = useReducer((n: number) => n + 1, 0), [put, setPut] = useState<S.Stood[]>(() => standing(g.s).map((p) => ({ ...p }))), [on, pick] = useState(-1), [tab, setTab] = useState<'box' | 'paper' | 'floor'>('box');
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), drag = useRef<{ i: number; dx: number; dy: number; x: number; y: number } | null>(null), [size, setSize] = useState({ w: 900, h: 480 });
  // the room without what is being moved, so that each step is only a few pictures
  const back = useMemo(() => { const s = g.s, old = s.house.put; s.house.put = []; const r = homeRoom(s); s.house.put = old; return r; }, [g.s.house.paper, g.s.house.floor]); // eslint-disable-line react-hooks/exhaustive-deps
  const bad = on >= 0 && put[on] ? cannot(put, on) : null;
  // only the house itself, with a hand's breadth round it
  const [OX, OY, W, H] = useMemo(() => { const w = back.c.width, h = back.c.height, d = back.c.getContext('2d')!.getImageData(0, 0, w, h).data; let a = w, b = h, c = 0, e = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 40 && d[i] + d[i + 1] + d[i + 2] > 60) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } } a = Math.max(0, a - 6); b = Math.max(0, b - 6); return [a, b, Math.min(w, c + 7) - a, Math.min(h, e + 7) - b]; }, [back]);
  const  D = view.k, fit = Math.min(size.w / W, size.h / H) * D, /* whole screen pixels to a drawn one, whatever size the interface is */ z = (fit >= 1 ? (fit >= 2 ? Math.min(4, Math.floor(fit + 0.02)) : Math.floor(fit * 2) / 2) : Math.max(1, Math.min(2, Math.floor((size.h / H) * 2) / 2))) / D, wide = view.w >= 1000 || (view.w > 600 && view.h < 520), slim = size.w < 560, pan = useRef<[number, number, number, number] | null>(null); // on a small screen the house is wider than the window, and the floor drags it along
  useEffect(() => { const e = box.current!; const f = () => setSize({ w: e.clientWidth, h: e.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []);
  useEffect(() => {
    const c = cv.current!.getContext('2d')!; c.setTransform(1, 0, 0, 1, -OX, -OY); c.clearRect(OX, OY, W, H); c.drawImage(back.c, 0, 0);
    const all = put.map((p, i) => ({ p, i, f: furn(p.k, p.v), x: p.x + back.ox, y: p.y + back.oy }));
    const one = (q: (typeof all)[0]) => { if (q.i === on) { c.globalAlpha = bad ? 0.55 : 1; } c.drawImage(q.f.c, q.x - q.f.ox, q.y - q.f.oy); c.globalAlpha = 1; };
    all.filter((q) => q.f.flat).forEach(one);
    [...all.filter((q) => !q.f.flat), ...back.items.map((q) => ({ p: null as unknown as S.Stood, i: -2, f: q.f, x: q.x, y: q.y }))].sort((a, b) => a.y - b.y).forEach(one); if (bad && all[on]) one(all[on]);
    const q = all[on]; if (q) { const f = q.f, [a, b, d, e] = f.foot ?? [6 - f.ox, 6 - f.oy, f.c.width - f.ox - 6, f.c.height - f.oy - 6]; c.strokeStyle = bad ? '#e04030' : '#ffe27a'; c.lineWidth = 1; c.strokeRect(q.x + a - 1.5, q.y + b - 1.5, d - a + 4, e - b + 4); }
  });
  const world = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W + OX - back.ox, ((e.clientY - r.top) / r.height) * H + OY - back.oy]; };
  useEffect(() => { const b = box.current!; b.scrollTo((b.scrollWidth - b.clientWidth) / 2, 0); }, [z, size.w]);
  const save = (l: S.Stood[]) => { mark(g.s, 'decor'); keep(g.s, l); g.save(); };
  const hit = (x: number, y: number) => { let best = -1; put.forEach((p, i) => { const f = furn(p.k, p.v), a = p.x - f.ox, b = p.y - f.oy; if (x < a || y < b || x > a + f.c.width || y > b + f.c.height) return; if (best < 0) best = i; else { const o = furn(put[best].k, put[best].v); if (!!o.flat === !!f.flat ? p.y > put[best].y : o.flat) best = i; } }); return best; };
  const move = (i: number, x: number, y: number) => setPut((l) => l.map((p, j) => (j === i ? { ...p, x: Math.round(x / 2) * 2, y: Math.round(y / 2) * 2 } : p)));
  const settle = () => { // let go: it stays, or slides back to where it came from
    const d = drag.current; drag.current = null; if (!d) return; const p = put[d.i]; if (!p) return;
    const no = cannot(put, d.i);
    if (no) { cue('tick'); g.say(no, { warn: true }); move(d.i, d.x, d.y); } else if (p.x !== d.x || p.y !== d.y) { cue('house'); save(put); }
  };
  const add = (q: string, v: number) => { // the first free place, nearest the middle of the living room
    const l = [...put, { k: q, v, x: 95, y: 90 }], i = l.length - 1, spots: [number, number][] = []; for (let y = 6; y < 148; y += 6) for (let x = -140; x < 334; x += 6) spots.push([x, y]);
    spots.sort((a, b) => Math.hypot(a[0] - 95, a[1] - 90) - Math.hypot(b[0] - 95, b[1] - 90));
    for (const [x, y] of spots) { l[i] = { k: q, v, x, y }; if (!cannot(l, i)) { if (!unpack(g.s, q, v)) return; setPut(l); pick(i); save(l); S.bump(g.s, 'home'); g.save(); g.touch(); cue('house'); return; } }
    cue('tick'); g.say(['There’s no room for it. Put something away first.', '放不下了，先收起一件吧。'], { warn: true });
  };
  const away = () => { const p = put[on]; if (!p) return; store(g.s, p); const l = put.filter((_, i) => i !== on); setPut(l); pick(-1); save(l); g.touch(); cue('pick'); };
  const look = () => { const p = put[on], n = p ? PIECES[p.k].looks : 0; if (n < 2) return; const l = put.map((q, i) => (i === on ? { ...q, v: (q.v + 1) % n } : q)); if (cannot(l, on)) { cue('tick'); return; } setPut(l); save(l); cue('tick'); };
  const nudge = (dx: number, dy: number) => { if (on < 0) return; const l = put.map((p, i) => (i === on ? { ...p, x: p.x + dx, y: p.y + dy } : p)); if (cannot(l, on)) { cue('tick'); return; } setPut(l); save(l); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { const c = e.key.toLowerCase(), a = { arrowup: [0, -2], w: [0, -2], arrowdown: [0, 2], s: [0, 2], arrowleft: [-2, 0], a: [-2, 0], arrowright: [2, 0], d: [2, 0] }[c]; if (a) { e.preventDefault(); nudge(a[0], a[1]); } else if (c === 'tab') { e.preventDefault(); pick((on + 1) % Math.max(1, put.length)); cue('tick'); } else if (c === 'r') look(); else if (c === 'x' || c === 'delete') away(); else if (c === 'h') g.open(null); else return; e.stopPropagation(); };
    addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true);
  });
  const Btn = ({ children, off, onClick, label }: { children: React.ReactNode; off?: boolean; onClick: () => void; label?: string }) => <button className="ii-btn" data-quiet="true" disabled={off} aria-label={label} style={{ minHeight: 44, padding: '2px 14px' }} onClick={onClick}>{children}</button>;
  const cur = put[on], bags = packed(g.s);
  return (
    <div className="ii-wood" style={{ width: '100%', height: '100%', padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: slim ? 6 : 10, flexWrap: 'wrap' }}><h2 style={{ flex: slim ? '1 1 100%' : 1, whiteSpace: 'nowrap' }}>{t('Arrange the house', '布置屋子')}</h2><span style={{ color: 'var(--ink2)', fontSize: 14, ...(slim ? { flex: '1 1 100%' } : {}) }}>{cur ? t(...PIECES[cur.k].name) : slim ? t('Drag furniture to move it, or drag the floor to look around', '按住家具能拖动，按住地板能看别的房间') : t('Drag furniture to move it', '按住家具就能拖动')}</span>
        <Btn off={!cur || PIECES[cur.k].looks < 2} onClick={look}>{t('Switch style', '换款')}</Btn><Btn off={!cur} onClick={away}>{t('Put away', '收起')}</Btn><button className="ii-btn" style={{ minHeight: 44, padding: '2px 16px' }} onClick={() => { cue('page'); g.open(null); }}>{t('Done', '完成')}</button></div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: wide ? 'row' : 'column', gap: 8 }}>
      <div ref={box} style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'grid', placeItems: 'safe center', background: '#0c0806', outline: '3px solid #64381c', overflow: 'hidden' }}>
        <canvas ref={cv} width={W} height={H} style={{ width: W * z, height: H * z, imageRendering: 'pixelated', touchAction: 'none', cursor: drag.current ? 'grabbing' : 'grab' }}
          onPointerDown={(e) => { const [x, y] = world(e), i = hit(x, y), b = box.current!; pick(i); e.currentTarget.setPointerCapture(e.pointerId); if (i < 0) { pan.current = [e.clientX / view.k, e.clientY / view.k, b.scrollLeft, b.scrollTop]; return; } drag.current = { i, dx: put[i].x - x, dy: put[i].y - y, x: put[i].x, y: put[i].y }; cue('pick'); }}
          onPointerMove={(e) => { const d = drag.current, q = pan.current; if (q) { box.current!.scrollTo(q[2] + q[0] - e.clientX / view.k, q[3] + q[1] - e.clientY / view.k); return; } if (!d) return; const [x, y] = world(e); move(d.i, x + d.dx, y + d.dy); }} onPointerUp={() => { pan.current = null; settle(); }} onPointerCancel={() => { pan.current = null; settle(); }} />
      </div>
      <div style={wide ? { width: 172, flex: 'none', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 } : { display: 'flex', gap: 8, alignItems: 'center', minHeight: 96 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 'none' }}>{([['box', 'In storage', '收着的家具'], ['paper', 'Wallpaper', '墙纸'], ['floor', 'Floor', '地板']] as const).map(([q, en, zh]) => <button key={q} className="ii-row" data-on={tab === q} style={{ padding: '2px 10px', minHeight: 24 }} onClick={() => { setTab(q); cue('tick'); }}>{t(en, zh)}</button>)}</div>
        <div style={wide ? { display: 'flex', flexWrap: 'wrap', gap: 6, overflowY: 'auto', flex: 1, alignContent: 'flex-start', padding: 3 } : { display: 'flex', gap: 6, overflowX: 'auto', flex: 1, alignItems: 'stretch', padding: 3 }}>
          {tab === 'box' && (bags.length ? bags.map((b) => <button key={b.k + b.v} className="ii-tag" style={{ width: wide ? 76 : 92, flex: 'none', height: 88, display: 'grid', placeItems: 'center', cursor: 'pointer', position: 'relative' }} onClick={() => add(b.k, b.v)}><img src={pic(b.k, b.v)} alt="" style={{ maxWidth: wide ? 56 : 76, maxHeight: 46, objectFit: 'contain', imageRendering: 'pixelated' }} /><span style={{ fontSize: 13 }}>{t(...PIECES[b.k].name)}{b.n > 1 ? ' ×' + b.n : ''}</span></button>) : <p style={{ color: 'var(--ink2)', margin: 'auto 8px' }}>{t('Nothing in storage. The carpenter in town sells furniture, and some tasks give it as a reward.', '没有收着的家具。镇上的木匠铺有卖，有些任务也会送。')}</p>)}
          {(tab === 'paper' ? PAPERS : tab === 'floor' ? FLOORS : []).map(([q, n]) => <Btn key={q} onClick={() => { if (tab === 'paper') g.s.house.paper = q; else g.s.house.floor = q; g.save(); cue('house'); draw(); }}>{(tab === 'paper' ? g.s.house.paper : g.s.house.floor) === q ? '✓ ' : ''}{t(...n)}</Btn>)}
        </div>
        {wide && view.h >= 520 && <div style={{ color: 'var(--ink2)', fontSize: 14, lineHeight: 1.6 }}>{([['Tab', 'next item', '换下一件'], ['↑↓←→', 'move', '移动'], ['R', 'switch style', '换款'], ['X', 'put away', '收起'], ['H', 'done', '完成']] as const).map(([q, en, zh]) => <div key={q} style={{ display: 'flex', gap: 8 }}><span style={{ width: 62 }}>{q}</span>{t(en, zh)}</div>)}</div>}
      </div>
      </div>
      <div style={{ color: 'var(--ink2)', fontSize: 13, display: slim || wide ? 'none' : undefined }}>{t('Keys: Tab next item, arrows move, R switch style, X put away, H done.', '键盘：Tab 换下一件，方向键移动，R 换款，X 收起，H 完成。')}</div>
    </div>
  );
}
/** The carpenter's shop: pieces with their pictures, brought home for you. */
export function FurniShop({ g, t, close }: { g: Game; t: T; close: () => void }) {
  const s = g.s;
  return (
    <div className="ii-wood ii-pop" style={{ padding: 14, width: 'min(760px,100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><h2 style={{ flex: 1 }}>{t('Furniture', '家具')}</h2><span>{t(`${s.gold} coins`, `${s.gold} 金币`)}</span><button className="ii-btn" data-quiet="true" aria-label={t('Close', '关闭')} style={{ minWidth: 44, minHeight: 44 }} onClick={close}>✕</button></div>
      <p style={{ color: 'var(--ink2)' }}>{t('Everything is delivered to your farmhouse. At home, press H or open the book by the door to place it.', '买下就会送到农舍。回家后按 H，或翻开门边的册子，就能摆放。')}</p>
      <div style={{ overflow: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(128px,1fr))', gap: 8 }}>
        {Object.entries(PIECES).filter(([, p]) => p.price).map(([k, p]) => (
          <button key={k} className="ii-tag" disabled={s.gold < p.price} style={{ display: 'grid', placeItems: 'center', gap: 4, padding: 8, cursor: 'pointer', opacity: s.gold < p.price ? 0.5 : 1 }} onClick={() => { s.gold -= p.price; S.own(s, k); cue('coin'); g.say([`${p.name[0]}: on its way home`, `${p.name[1]}已经送到农舍`], { icon: 'chest' }); g.save(); g.touch(); }}>
            <span style={{ height: 62, display: 'grid', placeItems: 'center' }}><img src={pic(k, 0)} alt="" style={{ maxWidth: 110, maxHeight: 62, imageRendering: 'pixelated' }} /></span><span>{t(...p.name)}</span><span style={{ color: 'var(--ink2)', fontSize: 14 }}>{p.price}</span>
          </button>))}
      </div>
    </div>
  );
}
