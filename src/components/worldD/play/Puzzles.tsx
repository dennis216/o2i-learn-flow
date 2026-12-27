// Three things to work out by hand, which the story turns on: a gear for the
// mill, the bearing of a lamp, a star that does not move. They are parts of
// the island, not problems from the bank, and are not marked anywhere.
import { Children, useEffect, useMemo, useRef, useState } from 'react';
import { view } from './view.ts';
import { cue } from '../../islandAudio';
type T = (en: string, zh: string) => string;
type P = { t: T; done: () => void; close: () => void; calm: boolean };
const Btn = ({ children, onClick, quiet, off }: { children: React.ReactNode; onClick: () => void; quiet?: boolean; off?: boolean }) => <button className="ii-btn" data-quiet={quiet || undefined} data-slim={view.w < 480 || flat()} disabled={off} style={{ minHeight: 46 }} onClick={() => { cue('pick'); onClick(); }}>{children}</button>;
/** A canvas painted every frame in its own small pixels. */
function Board({ w, h, k, paint, onAt, label }: { w: number; h: number; k: number; paint: (g: CanvasRenderingContext2D, t: number) => void; onAt?: (x: number, y: number) => void; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(paint); f.current = paint;
  useEffect(() => { const g = ref.current!.getContext('2d')!; let id = 0, on = true; const go = (t: number) => { if (!on) return; f.current(g, t / 1000); id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => { on = false; cancelAnimationFrame(id); }; }, []);
  const at = (e: React.PointerEvent) => { if (!onAt || (e.type === 'pointermove' && !e.buttons)) return; const r = ref.current!.getBoundingClientRect(); onAt(((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h); };
  return <canvas ref={ref} width={w} height={h} role="img" aria-label={label} onPointerDown={at} onPointerMove={at} style={{ width: w * k, height: h * k, imageRendering: 'pixelated', touchAction: 'none', outline: '4px solid #64381c', display: 'block', margin: '0 auto', cursor: onAt ? 'pointer' : undefined }} />;
}
/** A phone on its side: the picture to the left, the words and buttons beside it. */
const flat = () => view.h < 520 && view.w > view.h;
const Frame = ({ t, title, body, children, foot, close }: { t: T; title: string; body: string; children: React.ReactNode; foot: React.ReactNode; close: () => void }) => {
  const [pic, ...rest] = Children.toArray(children), side = flat();
  const head = <div style={{ display: 'flex', gap: 10, alignItems: 'start' }}><div style={{ flex: 1 }}><h2 style={{ margin: 0, fontSize: side ? 20 : undefined }}>{title}</h2>{!side && <p style={{ margin: '4px 0 8px', lineHeight: 1.45 }}>{body}</p>}</div><button className="ii-btn" data-quiet="true" aria-label={t('Close', '关闭')} style={{ minWidth: 46, minHeight: 46 }} onClick={close}>✕</button></div>;
  const feet = <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', marginTop: side ? 4 : 10, minHeight: 46 }}>{foot}</div>;
  return <div className="ii-wood ii-pop" style={{ padding: side ? 6 : 16, width: side ? 'min(860px,100%)' : 'min(740px,100%)', maxHeight: '100%', overflow: 'auto' }}>
    {side ? <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><div style={{ flex: 'none', padding: 4 }}>{pic}</div><div style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}>{head}<p style={{ margin: '4px 0' }}>{body}</p>{rest}{feet}</div></div> : <>{head}{pic}{rest}{feet}</>}</div>;
};
const fits = (w: number, h: number, need: number) => Math.max(1, Math.min(2.75, Math.floor((flat() ? Math.min((view.w * 0.5) / w, (view.h - 72) / h) : Math.min((view.w - 72) / w, (view.h - need) / h)) * 8) / 8));

// ---- the mill: 60 teeth on the wheel's gear, five turns of the stone
const TEETH = [10, 12, 15, 20], BIG = 60;
function gearAt(g: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, a: number, c: [string, string, string]) {
  for (let i = 0; i < n; i++) { const q = a + (i / n) * 6.2832; g.fillStyle = c[0]; g.fillRect(Math.round(x + Math.cos(q) * (r + 1.5)) - 1, Math.round(y + Math.sin(q) * (r + 1.5)) - 1, 3, 3); }
  const disc = (R: number, f: string) => { g.fillStyle = f; for (let j = -Math.ceil(R); j <= R; j++) { const w = Math.sqrt(Math.max(0, R * R - j * j)); g.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2) + 1, 1); } };
  disc(r, c[0]); disc(r - 1.5, c[1]); disc(r * 0.62, c[2]); disc(Math.max(2, r * 0.2), c[0]);
  g.fillStyle = c[1]; for (let i = 0; i < 4; i++) for (let d = 0; d < r * 0.64; d += 0.7) g.fillRect(Math.round(x + Math.cos(a + i * 1.5708) * d), Math.round(y + Math.sin(a + i * 1.5708) * d), 2, 2);
  g.fillStyle = '#f8e0a0'; g.fillRect(Math.round(x + Math.cos(a) * (r - 4)) - 1, Math.round(y + Math.sin(a) * (r - 4)) - 1, 3, 3);
}
export function Gear({ t, done, close, calm }: P) {
  const [n, set] = useState<number | null>(null), [ran, run] = useState(false), t0 = useRef(0), k = fits(230, 116, 300), turns = n ? BIG / n : 0, ok = turns === 5;
  const try1 = (v: number) => { cue('clink'); set(v); run(false); t0.current = performance.now() / 1000; setTimeout(() => run(true), 2600); };
  const word = !n ? '' : !ran ? t('The wheel goes round once…', '大轮转一圈……') : ok ? t('One turn of the wheel, five turns of the stone. Listen to that!', '大轮一圈，石磨五圈。你听这声音！') : turns > 5 ? t(`The stone spins ${turns} times. Smoke! Too fast; it needs more teeth.`, `石磨转了 ${turns} 圈，冒烟了！太快，齿得多一点。`) : t(`The stone only turns ${turns} times. Too slow; it needs fewer teeth.`, `石磨才转了 ${turns} 圈，太慢，齿得少一点。`);
  return <Frame t={t} close={close} title={t('A gear for the mill', '给水车配个齿轮')} body={t('The wheel’s gear has 60 teeth. For every turn it makes, the stone has to turn 5 times. Which small gear?', '大轮上的齿轮有 60 个齿。它转一圈，石磨要转五圈。该装哪个小齿轮？')}
    foot={ran && ok ? <Btn onClick={done}>{t('Fix it in place', '装牢')}</Btn> : TEETH.map((v) => <Btn key={v} quiet={v !== n} onClick={() => try1(v)}>{t(`${v} teeth`, `${v} 齿`)}</Btn>)}>
    <Board w={230} h={116} k={k} label={t('A large gear turning a small one', '大齿轮带动小齿轮')} paint={(g, now) => {
      g.fillStyle = '#4a3222'; g.fillRect(0, 0, 230, 116); for (let y = 0; y < 116; y += 13) { g.fillStyle = '#3c2819'; g.fillRect(0, y, 230, 1); g.fillStyle = '#573c29'; g.fillRect(0, y + 1, 230, 1); }
      const e = n ? Math.min(1, (now - t0.current) / 2.5) : 0, q = (calm ? Math.round(e * 12) / 12 : e) * 6.2832, R = 42, r = n ? (R * n) / BIG : 0, going = ok && ran ? (now * 0.6) % 6.2832 : q;
      gearAt(g, 66, 58, R, BIG / 2, going - 1.5708, ['#5c3a1c', '#b47a3c', '#8c5528']);
      if (n) { const X = 66 + R + r + 3; gearAt(g, X, 58, r, n / 2, -going * (BIG / n) - 1.5708, ['#363848', '#b8c0d0', '#868ca0']); g.fillStyle = '#d8c8a0'; g.fillRect(Math.round(X), 57, 184 - Math.round(X), 3); g.fillStyle = '#7a6a50'; g.fillRect(Math.round(X), 60, 184 - Math.round(X), 1); } else { g.strokeStyle = '#d8b878'; g.setLineDash([3, 3]); g.strokeRect(112.5, 46.5, 24, 24); g.setLineDash([]); }
      // the stone, seen from above, and how often it has been round
      const c = going * turns; g.fillStyle = '#5c5c68'; g.beginPath(); g.arc(196, 58, 25, 0, 7); g.fill(); g.fillStyle = '#b0b0b2'; g.beginPath(); g.arc(196, 58, 23, 0, 7); g.fill(); g.strokeStyle = '#86868e'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(196, 58); g.lineTo(196 + Math.cos(c + i * 0.7854) * 22, 58 + Math.sin(c + i * 0.7854) * 22); g.stroke(); } g.fillStyle = '#c4523e'; g.fillRect(Math.round(196 + Math.cos(c - 1.57) * 18) - 2, Math.round(58 + Math.sin(c - 1.57) * 18) - 2, 5, 5); g.fillStyle = '#3a2012'; g.fillRect(193, 55, 7, 7);
      for (let i = 0; i < 6; i++) { const on = n && turns * (ok && ran ? 1 : e) >= i + 0.999; g.fillStyle = '#241610'; g.fillRect(172 + i * 9, 96, 7, 7); g.fillStyle = on ? (i > 4 ? '#e0583c' : '#f8d868') : '#6a4a30'; g.fillRect(173 + i * 9, 97, 5, 5); }
      if (n && ran && turns > 5) for (let i = 0; i < 6; i++) { const u = (now * 0.7 + i / 6) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#e8e4e0'; const z = 3 + u * 6; g.fillRect(190 + Math.sin(i * 2 + u * 3) * 10, 40 - u * 34, z, z); g.globalAlpha = 1; }
    }} />
    <p role="status" style={{ textAlign: 'center', margin: '8px 0 0', minHeight: 24 }}>{word || t('Try one. Nothing breaks that isn’t already broken.', '随便试，反正该坏的都已经坏了。')}</p>
  </Frame>;
}

// ---- the lamp on the cape: every four squares east, three squares up
const LAMP: [number, number] = [36, 132], BUOY: [number, number] = [36 + 4 * 33, 132 - 3 * 33 * 1], TRUE = (Math.atan2(3, 4) * 180) / Math.PI;
export function Bearing({ t, done, close, calm }: P) {
  const [a, set] = useState(12), k = fits(250, 160, 290), off = a - TRUE, ok = Math.abs(off) <= 0.6, near = Math.abs(off) < 6;
  const turn = (v: number) => set((q) => { const n = Math.max(0, Math.min(85, Math.round(q + v))); if (n !== q) cue('tick'); return n; });
  useEffect(() => { const f = (e: KeyboardEvent) => { const c = e.key; if (c === 'ArrowLeft' || c === 'ArrowUp' || c === 'a' || c === 'w') { e.preventDefault(); e.stopPropagation(); turn(e.shiftKey ? 5 : 1); } if (c === 'ArrowRight' || c === 'ArrowDown' || c === 'd' || c === 's') { e.preventDefault(); e.stopPropagation(); turn(e.shiftKey ? -5 : -1); } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, []);
  return <Frame t={t} close={close} title={t('Aim the light', '对准光束')} body={t('From the log: “Beam to the harbor buoy: for every four squares east, three squares up the chart.” Turn the lamp until the beam lies on the buoy.', '航海日志上写着：「光束对准港口浮标：每往东四格，往上三格。」转动灯，让光束落在浮标上。')}
    foot={ok ? <Btn onClick={done}>{t('Lock the ring', '固定灯环')}</Btn> : <><Btn quiet onClick={() => turn(-5)}>−5°</Btn><Btn onClick={() => turn(-1)}>−1°</Btn><strong style={{ minWidth: 46, textAlign: 'center', fontSize: 22 }}>{a}°</strong><Btn onClick={() => turn(1)}>+1°</Btn><Btn quiet onClick={() => turn(5)}>+5°</Btn></>}>
    <Board w={250} h={160} k={k} label={t(`Sea chart. The beam points ${a} degrees above east.`, `海图。光束朝东偏上 ${a} 度。`)} onAt={(x, y) => { const v = Math.round((Math.atan2(LAMP[1] - y, x - LAMP[0]) * 180) / Math.PI); if (v >= 0 && v <= 85 && Math.hypot(x - LAMP[0], y - LAMP[1]) > 12) set((q) => { if (q !== v) cue('tick'); return v; }); }} paint={(g, now) => {
      g.fillStyle = '#16264a'; g.fillRect(0, 0, 250, 160); g.fillStyle = '#22386a'; for (let i = 0; i * 33 + 3 < 250; i++) g.fillRect(3 + i * 33, 0, 1, 160); for (let j = 0; j * 33 < 160; j++) g.fillRect(0, j * 33, 250, 1);
      const land = (p: [number, number][], c: string) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
      land([[0, 118], [22, 122], [42, 130], [44, 140], [26, 150], [10, 160], [0, 160]], '#3c5a3c'); land([[196, 0], [250, 0], [250, 66], [226, 60], [212, 40], [190, 26]], '#3c5a3c'); land([[200, 0], [250, 0], [250, 58], [230, 54], [216, 36], [196, 22]], '#4c7048');
      // the beam, with fog where it does not reach
      const r = (a * Math.PI) / 180, L = 230; g.save(); g.globalCompositeOperation = 'lighter'; for (const [w, al] of [[0.1, 0.12], [0.06, 0.18], [0.025, 0.4]]) { g.fillStyle = `rgba(255,226,140,${al})`; g.beginPath(); g.moveTo(LAMP[0], LAMP[1]); g.lineTo(LAMP[0] + Math.cos(r + w) * L, LAMP[1] - Math.sin(r + w) * L); g.lineTo(LAMP[0] + Math.cos(r - w) * L, LAMP[1] - Math.sin(r - w) * L); g.fill(); } g.restore();
      // rise and run of the beam, as far as the fourth square east
      const R = Math.min(132, 118 / Math.max(0.01, Math.tan(r))), U = Math.tan(r) * R; g.fillStyle = '#f0b060'; for (let i = 0; i < R; i += 4) g.fillRect(LAMP[0] + i, LAMP[1], 2, 1); for (let i = 0; i < U; i += 4) g.fillRect(Math.round(LAMP[0] + R), LAMP[1] - i, 1, 2);
      g.font = '10px sans-serif'; g.fillText((R / 33).toFixed(1).replace('.0', ''), LAMP[0] + R / 2 - 5, LAMP[1] + 11); g.fillText((U / 33).toFixed(1).replace('.0', ''), LAMP[0] + R + 4, LAMP[1] - U / 2 + 4);
      for (let i = 0; i < 20; i++) { const x = ((i * 71 + (calm ? 0 : now * 3)) % 290) - 20, y = (i * 47) % 160, d = Math.abs(Math.atan2(LAMP[1] - y, x - LAMP[0]) - r); g.globalAlpha = 0.1 + Math.min(0.14, d * 0.3); g.fillStyle = '#b8cce0'; g.fillRect(x - 14, y, 30, 3); g.fillRect(x - 8, y - 2, 20, 7); } g.globalAlpha = 1;
      g.fillStyle = '#f0eadc'; g.fillRect(LAMP[0] - 3, LAMP[1] - 2, 7, 10); g.fillStyle = '#c4523e'; g.fillRect(LAMP[0] - 3, LAMP[1] + 1, 7, 3); g.fillStyle = '#fff2b0'; g.fillRect(LAMP[0] - 1, LAMP[1] - 5, 3, 3);
      const b = calm ? 0 : Math.round(Math.sin(now * 2)); if (ok) { g.globalAlpha = 0.4; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(BUOY[0], BUOY[1] + b, 11, 0, 7); g.fill(); g.globalAlpha = 1; } g.fillStyle = '#3a2012'; g.fillRect(BUOY[0] - 5, BUOY[1] + 3 + b, 11, 3); g.fillStyle = ok ? '#ffd050' : near ? '#e07050' : '#a04438'; g.fillRect(BUOY[0] - 3, BUOY[1] - 3 + b, 7, 6); g.fillRect(BUOY[0] - 1, BUOY[1] - 7 + b, 3, 4);
    }} />
    <p role="status" style={{ textAlign: 'center', margin: '8px 0 0', minHeight: 24 }}>{ok ? t('Four across, three up: about 37°. The buoy lights up.', '横四格，竖三格，大约 37°。浮标亮起来了。') : near ? t('Very close. One degree at a time now.', '很近了，一度一度地转。') : off < 0 ? t('The beam runs too low. It lights nothing but waves.', '光束太低，只照到一片浪。') : t('Too steep. That’s the cliffs.', '太陡了，照到崖壁上去了。')}</p>
  </Frame>;
}

// ---- the observatory's log: height above the horizon, hour by hour
const COLOR = ['#f0c060', '#8cd0f0', '#f09090', '#a8e08c', '#d0a8f0', '#f0a860', '#f8f0d0'];
const CURVES: [number, number, number][] = [[62, 1.2, 0], [48, 3.4, 0], [74, 5.0, 0], [38, 6.6, 0], [56, 8.2, 0], [68, 9.9, 0]]; // highest point, and the hour of it
const high = (i: number, h: number) => { if (i === 6) return 9; const [m, c] = CURVES[i]; return m * Math.cos(((h - c) * Math.PI) / 12); };
export function Star({ t, done, close }: P) {
  const [h, set] = useState(0), [pick, choose] = useState<number | null>(null), W = 250, H = 150, k = fits(W, H, 310), X = (v: number) => 24 + (v / 10) * (W - 34), Y = (v: number) => H - 20 - (v / 80) * (H - 32), ok = pick === 6;
  const clock = useMemo(() => { const v = 20 + h, q = Math.floor(v) % 24, m = Math.round((v % 1) * 60); return `${String(q).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }, [h]);
  return <Frame t={t} close={close} title={t('Seven lines from one night', '同一个晚上的七条线')} body={t('Each line is one star: how high it stood above the horizon, hour by hour. Everything in the sky turns with the hours. One of these isn’t in the sky. Slide through the night, then tap that line.', '一条线是一颗星：它在每个钟头离地平线有多高。天上的东西都会随时间转动，可有一条线不在天上。拖动时间看看，再点出那一条。')}
    foot={ok ? <Btn onClick={done}>{t('It’s a lamp', '是一盏灯')}</Btn> : <label style={{ display: 'flex', gap: 12, alignItems: 'center', width: 'min(520px,100%)' }}><strong style={{ minWidth: 60 }}>{clock}</strong><input type="range" min={0} max={10} step={0.25} value={h} aria-label={t('Hour of the night', '夜里的时间')} onChange={(e) => set(+e.target.value)} style={{ flex: 1, height: 44, accentColor: '#c4722c' }} /></label>}>
    <Board w={W} h={H} k={k} label={t('Seven curves of height against time; one of them is level', '七条高度随时间变化的曲线，其中一条是水平的')} onAt={(x, y) => { const v = ((x - 24) / (W - 34)) * 10; if (v < 0 || v > 10) return; let best = -1, d = 9; for (let i = 0; i < 7; i++) { const q = Math.abs(Y(high(i, v)) - y); if (high(i, v) > 0 && q < d) { d = q; best = i; } } if (best >= 0 && best !== pick) { cue(best === 6 ? 'star' : 'tick'); choose(best); } }} paint={(g) => {
      g.fillStyle = '#101a38'; g.fillRect(0, 0, W, H); g.fillStyle = '#24335e'; for (let i = 0; i <= 10; i += 2) g.fillRect(X(i), 10, 1, H - 30); for (let v = 0; v <= 80; v += 20) g.fillRect(24, Y(v), W - 34, 1);
      g.font = '9px sans-serif'; g.fillStyle = '#a8b8e0'; for (let v = 0; v <= 60; v += 20) g.fillText(v + '°', 4, Y(v) + 3); for (let i = 0; i <= 10; i += 2) g.fillText(String((20 + i) % 24) + 'h', X(i) - 6, H - 8);
      for (let i = 0; i < 7; i++) { g.fillStyle = COLOR[i]; g.globalAlpha = pick === null || pick === i ? 1 : 0.4; for (let x = 24; x < W - 10; x++) { const v = high(i, ((x - 24) / (W - 34)) * 10); if (v >= 0) g.fillRect(x, Math.round(Y(v)), 1, pick === i ? 3 : 2); } const v = high(i, h); if (v >= 0) { g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(Math.round(X(h)) - 2, Math.round(Y(v)) - 1, 5, 4); g.fillStyle = COLOR[i]; g.fillRect(Math.round(X(h)) - 1, Math.round(Y(v)) - 2, 3, 6); } }
      g.globalAlpha = 0.5; g.fillStyle = '#fff'; for (let y = 10; y < H - 20; y += 4) g.fillRect(Math.round(X(h)), y, 1, 2); g.globalAlpha = 1;
    }} />
    <p role="status" style={{ textAlign: 'center', margin: '8px 0 0', minHeight: 24 }}>{ok ? t('Nine degrees at eight, nine degrees at midnight, nine degrees at dawn. A constant. Nothing in the sky does that.', '八点是九度，半夜是九度，天亮还是九度。它一直不变。天上没有这样的东西。') : pick !== null ? t(`That one reaches ${CURVES[pick][0]}° and sinks again. It’s a star, like the others.`, `这一条升到 ${CURVES[pick][0]}° 又落下去了，跟别的一样，是颗星。`) : t('Watch the dots while you move the hour.', '拖动时间，看看那些点怎么动。')}</p>
  </Frame>;
}
export const PUZZLES: Record<string, (p: P) => React.ReactElement> = { gear: Gear, bearing: Bearing, star: Star };
