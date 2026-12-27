// Round 17: the ticket. Where this boat goes, how long it takes, what is over
// there, and what else sails from the same water.
import type { Panel } from './game.ts';
import { BERTHS, type Side } from './docks.ts';
import { CRAFT } from './boats.ts';
import { LINES, stopName } from './seatable.ts';
import { allCourses } from './voyage.ts';
type TF = (en: string, zh: string) => string;
const seconds = (i: number, side: Side) => { const c = allCourses()[i + side + BERTHS[i][side].ways[0].bow]; if (!c) return 20; let L = 0; for (let n = 3; n < c.p.length; n += 3) L += Math.hypot(c.p[n] - c.p[n - 3], c.p[n + 1] - c.p[n - 2]); const small = CRAFT[i] === 'rowboat', v = Math.max(small ? 78 : 100, Math.min(small ? 92 : 205, L / 20)); return Math.round((L / v) * 1.25 + 8); };
export function Ticket({ t, p, close }: { t: TF; p: Extract<Panel, { k: 'ticket' }>; close: () => void }) {
  const far: Side = p.side === 'a' ? 'b' : 'a', from = stopName(p.line, p.side), to = stopName(p.line, far), here = BERTHS[p.line][p.side].step, row = CRAFT[p.line] === 'rowboat';
  const also = BERTHS.flatMap((q, i) => (i === p.line ? [] : (['a', 'b'] as const).filter((s) => Math.hypot(q[s].step[0] - here[0], q[s].step[1] - here[1]) < 420).map((s) => ({ i, s, dx: q[s].step[0] - here[0] }))));
  const cell = (k: [string, string], v: string) => <div style={{ flex: 1, minWidth: 92 }}><div style={{ opacity: 0.7, fontSize: 14 }}>{t(...k)}</div><b>{v}</b></div>;
  return (
    <div className="ii-wood ii-pop" style={{ padding: 14, width: 'min(520px,100%)' }} role="dialog" aria-label={t('Ferry ticket', '船票')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><h2 style={{ flex: 1, margin: 0 }}>{row ? t('Rowing boat', '小船') : t('Ferry ticket', '船票')}</h2><button className="ii-btn" data-quiet="true" onClick={close} aria-label={t('Close', '关闭')} style={{ minWidth: 44 }}>×</button></div>
      <p style={{ margin: '6px 0 10px' }}>{row ? t('“Hop in when you’re ready. Mind the edge.”', '“准备好就上来，小心脚下。”') : t('“We leave as soon as you’re on board. Your pet rides free too.”', '“你上船我们就开。宠物也免费。”')}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', border: '2px dashed #a8804c', borderRadius: 2, background: 'rgba(255,248,220,.55)' }}>
        <div style={{ flex: 1, textAlign: 'center' }}><div style={{ opacity: 0.7, fontSize: 14 }}>{t('From', '从')}</div><b style={{ fontSize: 18 }}>{t(...from)}</b></div>
        <svg width="54" height="22" viewBox="0 0 54 22" shapeRendering="crispEdges" aria-hidden="true"><path d="M2 16h38v2H2z" fill="#a8804c" /><path d="M40 11h2v12h-2zM42 13h2v8h-2zM44 15h2v4h-2z" fill="#a8804c" /><path d="M12 8h22l-3 6H14z" fill="#4460d0" /><path d="M16 3h9v5h-9z" fill="#eff2ec" /><path d="M18 5h2v2h-2zM22 5h2v2h-2z" fill="#58a0bc" /></svg>
        <div style={{ flex: 1, textAlign: 'center' }}><div style={{ opacity: 0.7, fontSize: 14 }}>{t('To', '到')}</div><b style={{ fontSize: 18 }}>{t(...to)}</b></div>
      </div>
      <p style={{ margin: '10px 0' }}>{t(...LINES[p.line][far].about)}</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>{cell(['Fare', '票价'], t('Free', '免费'))}{cell(['Takes about', '航程大约'], t(`${seconds(p.line, p.side)} seconds`, `${seconds(p.line, p.side)} 秒`))}{cell(['On the way', '途中'], t('Can be skipped', '可以跳过'))}</div>
      {also.length > 0 && <div style={{ marginBottom: 12 }}><div style={{ opacity: 0.7, fontSize: 14 }}>{t('Other boats from here', '这里还有别的船')}</div>{also.map((q) => <div key={q.i + q.s}>{t(...stopName(q.i, q.s === 'a' ? 'b' : 'a'))}{' · '}{Math.abs(q.dx) < 30 ? t('the other side of this pier', '就在这座码头的另一边') : q.dx < 0 ? t('the pier to the left', '左边那座码头') : t('the pier to the right', '右边那座码头')}</div>)}</div>}
      <div style={{ display: 'flex', gap: 8 }}><button className="ii-btn" autoFocus style={{ flex: 1 }} onClick={() => p.go()}>{t('Go aboard', '上船')}</button><button className="ii-btn" data-quiet="true" onClick={close}>{t('Not now', '先不走')}</button></div>
    </div>
  );
}
