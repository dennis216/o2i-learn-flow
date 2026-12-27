// Infinity Island on the site (/island). It finds out who is playing, sets
// out that player's own farm, and only then opens the game. Guests play from
// this device; signed-in students also have their farm kept in the account.
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { skin } from '@/components/worldD/play/skin';
import * as keep from '@/components/worldD/play/store';
import { choose, keepDevice, loadAccount, markKey, moveGuest, readMark, Sync, takeAccount, type Copy, type Rpc } from '@/lib/islandCloud';

const WorldD = lazy(() => import('@/components/worldD/WorldD'));
const rpc: Rpc = (name, args) => supabase.rpc(name as never, args as never) as never;
type Ask = { k: 'which'; copy: Copy; again?: boolean } | { k: 'guest' };

/** The day and the coins of a save, to tell two farms apart. */
function brief(save: string | null): { day: number; gold: number } | null {
  try { const s = JSON.parse(save ?? ''); return typeof s.day === 'number' ? { day: s.day, gold: Math.round(s.gold ?? 0) } : null; } catch { return null; }
}

export default function InfinityIsland() {
  const { user, loading } = useAuth(), { t } = useLanguage(), go = useNavigate();
  const who = user?.id ?? 'guest', signed = !!user;
  const [open, setOpen] = useState<string | null>(null), [ask, setAsk] = useState<Ask | null>(null), [turn, setTurn] = useState(0);
  const sync = useRef<Sync | null>(null);

  const start = useCallback((account: boolean) => {
    const own = keep.slotsOf(who);
    const s = new Sync(rpc, own, localStorage, {
      // another device has saved since: stop here and let the player choose
      conflict: () => { void loadAccount(rpc).then((r) => { if (r.ok && r.copy) { setOpen(null); setAsk({ k: 'which', copy: r.copy, again: true }); } }); },
    }, account);
    sync.current = s;
    keep.use(own, {
      user: signed ? who : null, saved: () => s.touch(), answered: (a) => s.answer(a), push: () => s.push(), state: () => s.state,
      leave: () => { void s.push(); go('/'); },
      signIn: signed ? undefined : () => go('/auth?returnTo=/island'),
    });
    setAsk(null); setOpen(who); setTurn((n) => n + 1);
    if (account) void s.push();
  }, [who, signed, go]);

  useEffect(() => {
    if (loading) return;
    let on = true;
    const own = keep.slotsOf(who), guest = keep.slotsOf('guest');
    setAsk(null);
    if (!signed) start(false);
    else void loadAccount(rpc).then((r) => {
      if (!on) return;
      if (!r.ok) { start(!('missing' in r && r.missing)); return; } // no answer: play from the device, and catch up later
      const mine = localStorage.getItem(own.save), way = choose(mine, readMark(localStorage.getItem(markKey(own))), r.copy);
      if (way === 'ask') setAsk({ k: 'which', copy: r.copy! });
      else if (way === 'none' && localStorage.getItem(guest.save)) setAsk({ k: 'guest' });
      else { if (way === 'account') takeAccount(localStorage, own, r.copy!); start(true); }
    });
    return () => { on = false; const s = sync.current; sync.current = null; if (s) setTimeout(() => void s.push().finally(() => s.stop()), 0); }; // after the game's own last save
  }, [who, signed, loading, start]);

  // the page is put away or the network comes back: a good moment to save
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'hidden') void sync.current?.push(); }, n = () => void sync.current?.push();
    document.addEventListener('visibilitychange', f); addEventListener('online', n);
    return () => { document.removeEventListener('visibilitychange', f); removeEventListener('online', n); };
  }, []);

  if (open === who && !ask) return createPortal(<Suspense fallback={<Cover>{t('Opening the island…', '正在前往无穷岛……')}</Cover>}><WorldD key={who + turn} /></Suspense>, document.body);
  const own = keep.slotsOf(who);
  if (ask?.k === 'which') {
    const a = brief(localStorage.getItem(own.save)), b = brief(ask.copy.save);
    const line = (x: typeof a) => (x ? t(`Day ${x.day}, ${x.gold} coins`, `第 ${x.day} 天，${x.gold} 金币`) : '');
    return (
      <Cover title={t('Which farm do you want to keep playing?', '要接着玩哪一个农场？')}>
        <p>{ask.again ? t('Your farm was just saved from another device.', '你的农场刚刚在另一台设备上存过档。') : t('This farm was also played on another device.', '这个农场在另一台设备上也玩过。')}</p>
        <Pick onClick={() => { keepDevice(localStorage, own, ask.copy); start(true); }} title={t('The farm on this device', '这台设备上的农场')} note={line(a)} />
        <Pick onClick={() => { takeAccount(localStorage, own, ask.copy); start(true); }} title={t('The farm in your account', '账号里的农场')} note={line(b)} />
      </Cover>
    );
  }
  if (ask?.k === 'guest') {
    const a = brief(localStorage.getItem(keep.slotsOf('guest').save));
    return (
      <Cover title={t('Bring your guest farm with you?', '要把未登录时的农场带进来吗？')}>
        <p>{t('You played on this device before signing in.', '登录之前，你在这台设备上玩过。')}</p>
        <Pick onClick={() => { moveGuest(localStorage, keep.slotsOf('guest'), own); start(true); }} title={t('Keep playing that farm', '接着玩那个农场')} note={a ? t(`Day ${a.day}, ${a.gold} coins`, `第 ${a.day} 天，${a.gold} 金币`) : ''} />
        <Pick onClick={() => start(true)} title={t('Start a new farm', '重新开始')} note={t('The guest farm stays on this device.', '原来的农场仍留在这台设备上。')} />
      </Cover>
    );
  }
  return <Cover>{t('Opening the island…', '正在前往无穷岛……')}</Cover>;
}
/** Straight under <body>: the page's fade-in would otherwise pin a fixed layer to the page box, below the site's own bar. */
function Cover({ title, children }: { title?: string; children: ReactNode }) {
  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: '#22352b', overflow: 'auto' }}>
      <style>{skin()}</style>
      <div className="ii" style={{ display: 'grid', placeItems: 'center', padding: 16, fontSize: 18, minHeight: '100%', position: 'relative', inset: 'auto' }} role={title ? 'dialog' : 'status'} aria-label={title}>
        {title ? <div className="ii-wood" style={{ width: 'min(480px,100%)', padding: 14, display: 'grid', gap: 10 }}><h2 style={{ fontSize: 24, lineHeight: 1.3 }}>{title}</h2>{children}</div> : <div className="ii-tag" style={{ padding: '6px 20px' }}>{children}</div>}
      </div>
    </div>, document.body);
}
const Pick = ({ title, note, onClick }: { title: string; note: string; onClick: () => void }) => (
  <button className="ii-tag" onClick={onClick} style={{ textAlign: 'left', padding: '4px 10px 8px', minHeight: 60 }}><span style={{ display: 'block', fontSize: 20 }}>{title}</span><span style={{ color: 'var(--ink2)' }}>{note}</span></button>
);
