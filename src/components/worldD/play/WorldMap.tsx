// The island map: drawn like a chart on parchment (mapArt.ts), with the
// player, the places found so far, a legend, and zoom and drag.
import { useEffect, useMemo, useRef, useState } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import { iconUrl } from './icons.ts';
import { explored, mapMarks, FOG, REGIONS } from './mapArt.ts';
import { openSteps } from './story.ts';
import { fill } from './names.ts';
import { data } from '../world';

const HALO = '1px 1px #f6e6bc,-1px 0 #f6e6bc,0 -1px #f6e6bc,1px 0 #f6e6bc,0 1px #f6e6bc,-1px -1px #f6e6bc';
const HALO2 = '2px 0 #f6e6bc,-2px 0 #f6e6bc,0 2px #f6e6bc,0 -2px #f6e6bc,2px 2px #f6e6bc,-2px 2px #f6e6bc,2px -2px #f6e6bc,-2px -2px #f6e6bc';

export default function WorldMap({ g, t }: { g: Game; t: (e: string, z: string) => string }) {
  const src = g.on.map!(), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  // open on what has been walked so far, not on a whole sheet of blank paper
  const first = useMemo(() => { let a = 40, b = 30, c = 0, d = 0; for (const k in g.s.explored) { const [x, y] = k.split(',').map(Number); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + 1); d = Math.max(d, y + 1); } if (c <= a) return { z: 1, x: src.x / 6400, y: src.y / 4800 }; return { z: Math.max(1, Math.min(3, Math.floor(Math.min(FOG.w / (c - a + 3), FOG.h / (d - b + 3)) * 10) / 10)), x: (a + c) / 2 / FOG.w, y: (b + d) / 2 / FOG.h }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [z, setZ] = useState(first.z), [at, setAt] = useState({ x: first.x, y: first.y }), [show, setShow] = useState({ town: true, farm: true, nature: true, travel: true });
  const drag = useRef<{ x: number; y: number; ax: number; ay: number } | null>(null), [size, setSize] = useState({ w: 760, h: 440 });
  useEffect(() => { const f = () => { const r = box.current!; setSize({ w: r.clientWidth, h: r.clientHeight }); }; f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const k = Math.min(size.w / 800, size.h / 600) * z, W = 800 * k, H = 600 * k;
  const ox = W <= size.w ? (size.w - W) / 2 : Math.min(0, Math.max(size.w - W, size.w / 2 - at.x * W)), oy = H <= size.h ? (size.h - H) / 2 : Math.min(0, Math.max(size.h - H, size.h / 2 - at.y * H));
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!;
    c.width = 800; c.height = 600; x.imageSmoothingEnabled = false;
    if (src.canvas) x.drawImage(src.canvas, 0, 0);
    // what has not been walked yet is still blank paper
    const cw = 800 / FOG.w, ch = 600 / FOG.h;
    for (let j = 0; j < FOG.h; j++) for (let i = 0; i < FOG.w; i++) if (!g.s.explored[i + ',' + j]) for (let y = 0; y < ch; y += 2) for (let xx = 0; xx < cw; xx += 2) {
      const near = [[-1, 0, xx], [1, 0, cw - xx], [0, -1, y], [0, 1, ch - y]].some(([a, b, d]) => d < 7 && g.s.explored[(i + a) + ',' + (j + b)] && ((xx + y * 2 + i * 7) % 10) / 10 > d / 7);
      if (near) continue;
      const v = ((i * cw + xx) * 7 + (j * ch + y) * 13) % 97;
      x.fillStyle = v < 5 ? '#d4b882' : v < 9 ? '#efdcb0' : '#e3ca96'; x.fillRect(Math.floor(i * cw + xx), Math.floor(j * ch + y), 2, 2);
    }
  }, [src.canvas, g.s.explored]);
  const seen = (x: number, y: number) => !!g.s.explored[Math.floor(x / (6400 / FOG.w)) + ',' + Math.floor(y / (4800 / FOG.h))];
  const px = (x: number, y: number) => [ox + (x / 6400) * W, oy + (y / 4800) * H] as const;
  // names are set down one after another; one that would lie over another, or
  // over the player's own mark, waits until the map is held closer
  const laid: number[][] = [], me = px(src.x, src.y);
  laid.push([me[0] - 13, me[1] - 32, me[0] + 13, me[1] + 4]);
  const fits = (cx: number, top: number, text: string, fs: number, pad = 2) => { let w = 0; for (const c of text) w += c > '\u2e80' ? fs : fs * 0.56; const r = [cx - w / 2 - pad, top, cx + w / 2 + pad, top + fs + 1]; if (r[0] < 2 || r[2] > size.w - 2 || r[1] < 2 || r[3] > size.h - 2 || laid.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false; laid.push(r); return true; };
  const lands = REGIONS.filter((r) => r.at.some(([x, y]) => seen(x, y))).map((r) => { const [x, y] = px(r.x, r.y), fs = z > 1.6 ? 26 : 19; return { ...r, X: x, Y: y, fs, ok: fits(x, y - fs / 2, t(r.en, r.zh), fs + 3, 4) }; }).filter((r) => r.ok);
  const marks = mapMarks().filter((m) => show[m.g] && (z > 1.6 || m.big) && seen(m.x, m.y)).sort((a, b) => +!!b.big - +!!a.big).map((m) => { const [x, y] = px(m.x, m.y); return { ...m, X: x, Y: y, icon: m.icon && !laid.some((q) => x - 9 < q[2] && x + 9 > q[0] && y - 34 < q[3] && y - 14 > q[1]) ? m.icon : undefined, fs: m.big ? 16 : 14 }; }).map((m) => { if (m.icon) laid.push([m.X - 9, m.Y - 33, m.X + 9, m.Y - 15]); return m; }).map((m) => ({ ...m, name: fits(m.X, m.Y - 14, t(m.en, m.zh), m.fs) }));
  const done = explored(g.s.explored);
  const zoom = (d: number) => setZ((v) => Math.max(1, Math.min(6, Math.round(v * d * 10) / 10)));
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 12 }}>
      <div ref={box} style={{ flex: '1 1 auto', minWidth: 0, position: 'relative', height: view.w < 760 ? Math.min(view.h * 0.55, (view.w - 60) * 0.75) : Math.max(220, Math.min(570, view.h - 214)), overflow: 'hidden', background: '#e3ca96', outline: '4px solid #64381c', touchAction: 'none', cursor: 'grab' }}
        onWheel={(e) => zoom(e.deltaY < 0 ? 1.25 : 0.8)}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, ax: at.x, ay: at.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (d) setAt({ x: Math.max(0, Math.min(1, d.ax - (e.clientX - d.x) / view.k / W)), y: Math.max(0, Math.min(1, d.ay - (e.clientY - d.y) / view.k / H)) }); }} onPointerUp={() => { drag.current = null; }}>
        <canvas ref={cv} style={{ position: 'absolute', left: ox, top: oy, width: W, height: H, imageRendering: 'pixelated' }} />
        {lands.map((r) => <div key={r.en} style={{ position: 'absolute', left: r.X, top: r.Y, transform: 'translate(-50%,-50%)', pointerEvents: 'none', whiteSpace: 'nowrap', color: '#6a2c10', fontSize: r.fs, lineHeight: 1, letterSpacing: 3, textShadow: HALO + ',' + HALO2 }}>{t(r.en, r.zh)}</div>)}
        {marks.map((m, i) => (
          <div key={i} style={{ position: 'absolute', left: m.X, top: m.Y - 14, pointerEvents: 'none', color: '#3c2414', textShadow: HALO, fontSize: m.fs, lineHeight: 1 }}>{m.icon && <img src={iconUrl(m.icon)} alt="" style={{ position: 'absolute', width: 20, height: 20, left: -10, top: -20, maxWidth: 'none' }} />}{m.name && <span style={{ position: 'absolute', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>{t(m.en, m.zh)}</span>}</div>
        ))}
        {openSteps(g.s).map((q) => { const w = q.who ? g.on.find?.(q.who) : null, b = w ? w : typeof q.at === 'string' ? data.buildings.find((z) => z.id === q.at) : null, p = b ? [b.x, b.y] : Array.isArray(q.at) ? q.at : null; if (!p) return null; const [x, y] = px(p[0], p[1]); return <img key={q.id} src={iconUrl('star')} title={t(...fill(q.goal))} alt={t(...fill(q.goal))} style={{ position: 'absolute', left: x - 14, top: y - 30, width: 28, height: 28, maxWidth: 'none', filter: 'drop-shadow(0 0 2px #fff4d6) drop-shadow(0 0 2px #6a2c10)' }} />; })}
        {src.posts.filter((p) => p.been).map((p) => { const [x, y] = px(p.x, p.y); return <div key={p.id} style={{ position: 'absolute', left: x - 6, top: y - 6, width: 12, height: 12, background: '#3c78a8', border: '2px solid #fff4d6', outline: '2px solid #1c3048', pointerEvents: 'none' }} />; })}
        <div style={{ position: 'absolute', left: ox + (src.x / 6400) * W, top: oy + (src.y / 4800) * H, width: 0, height: 0, pointerEvents: 'none' }} title={t('You', '你在这里')}><div style={{ position: 'absolute', left: -9, top: -26, width: 18, height: 18, background: '#d8402c', border: '3px solid #fff4d6', outline: '2px solid #4c1410', transform: 'rotate(45deg)', borderRadius: '9px 9px 0 9px' }} /></div>
      </div>
      <div style={{ width: 186, flex: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ color: 'var(--ink2)', lineHeight: 1.35 }}>{src.place && <div>{t('You’re at ', '你在：') + src.place}</div>}<div>{t('Explored ', '已探索 ')}{done >= 1 ? 100 : Math.min(99, Math.round(done * 100))}%</div></div>
        <div style={{ display: 'flex', gap: 6 }}><button className="ii-btn ii-sq" aria-label={t('Zoom in', '放大')} onClick={() => zoom(1.5)}>＋</button><button className="ii-btn ii-sq" aria-label={t('Zoom out', '缩小')} onClick={() => zoom(0.66)}>－</button><button className="ii-btn ii-sq" data-quiet="true" aria-label={t('Find me', '回到我的位置')} title={t('Find me', '回到我的位置')} onClick={() => { setAt({ x: src.x / 6400, y: src.y / 4800 }); if (z < 2) setZ(3); }}>◎</button></div>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}><i style={{ width: 12, height: 12, background: '#3c78a8', outline: '2px solid #1c3048', marginLeft: 2 }} />{t('Free coach', '免费驿站')}</h3>
        {src.posts.filter((p) => p.been).map((p) => <button key={p.id} className="ii-btn" style={{ minHeight: 40, padding: '3px 10px' }} disabled={!p.been || !src.ride} title={!p.been ? t('Walk there once to unlock it', '先走去那里一次吧') : !src.ride ? t('Go outside first', '先走到户外') : undefined} onClick={() => src.ride?.(p.id)}>{p.been ? t(...p.name) : t('Not reached yet', '还没去过')}</button>)}
        {src.posts.some((p) => !p.been) && <div style={{ fontSize: 14, opacity: 0.75, lineHeight: 1.4 }}>{((n) => t(`${n} more ${n > 1 ? 'stops' : 'stop'} on the island. Walk to one to unlock it.`, `岛上还有 ${n} 个驿站，走到那里就会加进来。`))(src.posts.filter((p) => !p.been).length)}</div>}
        {!src.ride && <p style={{ color: 'var(--ink2)', fontSize: 14 }}>{t('Go outside to take the coach.', '走到户外就能坐车。')}</p>}
        <h3 style={{ marginTop: 6 }}>{t('Show', '显示')}</h3>
        <div>{([['town', 'coin', ['Town', '小镇']], ['farm', 'carrot', ['Farmland', '农场']], ['nature', 'fiber', ['Nature', '自然']], ['travel', 'rod', ['Boats and mine', '渡船与矿洞']]] as const).map(([key, ic, l]) => <button key={key} className="ii-row" aria-pressed={show[key]} style={{ opacity: show[key] ? 1 : 0.5, minHeight: 34 }} onClick={() => setShow({ ...show, [key]: !show[key] })}><span style={{ width: 16, height: 16, border: '2px solid #5a3010', background: show[key] ? '#b8742c' : 'none' }} /><img src={iconUrl(ic)} width={16} height={16} alt="" />{t(l[0], l[1])}</button>)}</div>
      </div>
    </div>
  );
}
