// Round 17: what the player sees of the guide: the task card in the corner,
// the card about a house, the island handbook, and the story's own things,
// which are kept apart from the bag.
import { useEffect, useState, type ReactNode } from 'react';
import { view } from './view.ts';
import type { Game } from './game.ts';
import { NAME } from './game.ts';
import * as S from './sim.ts';
import { iconUrl } from './icons.ts';
import { signUrl } from './signs.ts';
import { portraitUrl } from './people.ts';
import { call } from './who.ts';
import { fill } from './names.ts';
import { placeOf, places, hoursText, openNow, signed } from './places.ts';
import { PHASES, guideNow, guideOn, keysOf, partsDone, pinTo, resumeGuide, skipGuide, skipPhase, tracked, tracks, aimName, type Track } from './guide.ts';
import { StoryPage } from './StoryUi.tsx';
import { itemUrl } from './art16.ts';
import { PARCEL } from './scenes16.ts';
import { cue } from '../../islandAudio';
type T = (en: string, zh: string) => string;
type P = { g: Game; t: T };
type T2 = [string, string];
const Ico = ({ id, s = 24 }: { id: string; s?: number }) => <img src={iconUrl(id)} alt="" draggable={false} style={{ width: s, height: s, flex: 'none' }} />;
export const Sign = ({ id, s = 32 }: { id: string; s?: number }) => <img src={signUrl(id)} alt="" draggable={false} style={{ width: s, height: s, flex: 'none' }} />;
const Btn = ({ children, quiet, slim, ...o }: { children: ReactNode; quiet?: boolean; slim?: boolean; disabled?: boolean; onClick: () => void; 'aria-pressed'?: boolean }) => <button className="ii-btn" data-quiet={!!quiet} data-slim={!!slim} {...o}>{children}</button>;
const INK: Record<Track['kind'], string> = { guide: '#2f7048', story: '#a83c20', task: '#7c5a34', side: '#34608c' };

/** How far it is, read a few times a second so that the rest need not be drawn again. */
function Way({ g, t, small }: P & { small?: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => { const h = setInterval(() => tick((n) => n + 1), 350); return () => clearInterval(h); }, []);
  const w = g.way; if (!w) return null;
  const far = w.here ? (w.indoors ? t('Go inside', '从门进去') : t('You’re here', '就在这儿')) : w.none ? t('No way on foot', '走不过去') : w.via === 'door' ? t('Outside', '先出门') : t(`${w.m} m`, `${w.m} 米`);
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', fontSize: small ? 14 : 15 }}><i className="ii-dot" />{!small && !w.here && !w.none && w.via !== 'door' && <span style={{ color: 'var(--ink2)' }}>{t('Distance', '距离')}</span>}<b style={{ fontWeight: 400 }}>{far}</b>{w.via === 'ferry' && w.pier && <span style={{ color: '#34608c', whiteSpace: 'normal' }}>{t(`by boat from ${w.pier[0]}`, `到${w.pier[1]}坐船`)}</span>}{w.rest !== undefined && !w.none && <span style={{ color: 'var(--ink2)', whiteSpace: 'normal' }}>{t(`there from ${w.rest}:00`, `${w.rest}:00 才到`)}</span>}</span>;
}
/** The card in the corner: one task, ticked off step by step. */
export function TaskCard({ g, t, inside, narrow, low }: P & { inside: boolean; narrow: boolean; low: boolean }) {
  const all = tracks(g), now = tracked(g), small = narrow || low, [open, set] = useState(g.cfg.card ?? !small), [, blink] = useState(0), K = keysOf(g);
  const lit = g.ticked && performance.now() - g.ticked.at < 1600 ? g.ticked.id : null;
  useEffect(() => { if (!lit) return; const h = setTimeout(() => blink((n) => n + 1), 1700); return () => clearTimeout(h); }, [lit]);
  // a new part of the guide unfolds the card on a large screen
  const flip = () => { set(!open); g.setCfg({ card: !open }); cue('page'); };
  const pin = g.s.pin ? aimName(g, g.s.pin) : null;
  if (!now && !all.length && !pin) return null;
  const step = now?.steps.find((q) => q.now && !q.done) ?? null, others = all.filter((q) => q.key !== now?.key), at = g.aside && !small ? { left: 10, bottom: 10 } : { left: 10, top: narrow && open ? 146 : 10 };
  const follow = (q: Track) => { g.s.track = q.key; delete g.s.trackStep; delete g.s.pin; g.auto = false; cue('pick'); g.save(); g.touch(); };
  if (!open) return (
    <div className="ii-corner" style={{ position: 'absolute', ...at, display: 'grid', gap: 5, justifyItems: 'start', maxWidth: narrow ? view.w - 176 : small ? Math.min(268, view.w * 0.6) : 268 }}>
      <button className="ii-tag ii-task" aria-expanded={false} style={{ textAlign: 'left', padding: '2px 8px 3px', display: 'flex', gap: 7, alignItems: 'flex-start', minHeight: 40 }} onClick={flip}>
        <span style={{ marginTop: 4 }}><Ico id={pin ? 'mapicon' : now?.icon ?? 'scroll'} s={20} /></span>
        <span style={{ fontSize: 14, lineHeight: 1.35 }}>{pin ? t('To ', '前往：') + t(...pin) : now ? t(...(step?.text ?? now.title)) : t('Tasks', '任务')}{(now?.at || pin) && <span style={{ display: 'block', color: 'var(--ink2)' }}><Way g={g} t={t} small /></span>}</span>
        <span aria-hidden style={{ color: 'var(--ink2)', marginLeft: 'auto' }}>▾</span>
      </button>
    </div>
  );
  return (
    <div className="ii-corner" style={{ position: 'absolute', ...at, width: small ? Math.min(276, view.w * 0.64) : 282, display: 'grid', gap: 5, maxHeight: view.h - (narrow ? 330 : small ? 96 : 120), overflow: small ? 'auto' : 'visible' }}>
      {now && <section className="ii-wood ii-task" style={{ borderWidth: 12, padding: '5px 9px 7px' }} aria-label={t('Task', '任务')}>
        <button aria-expanded onClick={flip} style={{ display: 'flex', width: '100%', gap: 7, alignItems: 'center', textAlign: 'left', minHeight: 36 }}>
          <Ico id={now.icon} s={24} /><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 13, lineHeight: 1.3, color: INK[now.kind] }}>{t(...now.tag)}</span><span style={{ display: 'block', fontSize: 18, lineHeight: 1.2 }}>{t(...now.title)}</span></span>
          {now.count ? <span style={{ color: 'var(--ink2)' }}>{now.count[0]}/{now.count[1]}</span> : low && now.steps.length > 1 && <span style={{ color: 'var(--ink2)', fontSize: 14 }}>{now.steps.filter((q) => q.done).length}/{now.steps.length}</span>}<span aria-hidden style={{ color: 'var(--ink2)' }}>▴</span>
        </button>
        {!!now.steps.length && <ul style={{ listStyle: 'none', margin: '3px 0 0', padding: '4px 0 0', borderTop: '2px solid #c89c5c' }}>
          {(low ? now.steps.filter((q) => q.now && !q.done) : now.steps).map((q) => { const main = q.now && !q.done, pickable = !q.done && !q.now && !!q.aim && (now.kind === 'story' || !!now.count); return (
            <li key={q.id} className={lit === q.id ? 'ii-lit' : undefined} style={{ display: 'flex', gap: 6, fontSize: main ? 16 : 14, lineHeight: 1.35, padding: '1px 0', color: q.done ? '#6c7c48' : main ? 'var(--ink)' : 'var(--ink2)' }}>
              <span aria-hidden style={{ width: 14, flex: 'none', textAlign: 'center' }}>{q.done ? '✓' : '○'}</span>
              {pickable ? <button style={{ textAlign: 'left' }} title={t('Follow this one', '改为追踪这一项')} onClick={() => { g.s.track = now.key; g.s.trackStep = 'step:' + q.id; delete g.s.pin; cue('pick'); g.save(); g.touch(); }}>{t(...q.text)}</button> : <span>{t(...q.text)}</span>}
            </li>); })}
        </ul>}
        {now.how && <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.45, color: '#5c4022', background: 'rgba(200,156,92,.22)', padding: '3px 6px' }}>{t(...now.how)}</p>}
        {(now.gold || now.items?.length) && <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 5, fontSize: 14, flexWrap: 'wrap' }}><span style={{ color: 'var(--ink2)' }}>{t('Reward', '奖励')}</span>{!!now.gold && <span style={{ display: 'flex', gap: 3, alignItems: 'center' }}><Ico id="coin" s={16} />{now.gold}</span>}{now.items?.map(([id, n]) => <span key={id} style={{ display: 'flex', gap: 3, alignItems: 'center' }}><Ico id={id} s={16} />{t(...NAME(id))} ×{n}</span>)}</div>}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 5, borderTop: '2px solid #c89c5c', paddingTop: 5, flexWrap: 'wrap' }}>
          {now.at && !pin && <Way g={g} t={t} />}<span style={{ flex: 1 }} />
          {now.at && !pin && !inside && !g.way?.here && <Go g={g} t={t} done={small ? () => { set(false); g.setCfg({ card: false }); } : undefined} />}
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 5 }}>
          <button className="ii-mini" onClick={() => g.toggle('map')}>{K.touch ? t('Map', '看地图') : t(`${K.k('map')} Map`, `${K.z('map')} 查看地图`)}</button><span style={{ flex: 1 }} />
        {now.kind === 'guide' && <><button className="ii-link" onClick={() => skipPhase(g)}>{t('Skip part', '跳过这段')}</button><button className="ii-link" onClick={() => skipGuide(g)}>{t('Turn off guide', '关闭引导')}</button></>}
        </div>
      </section>}
      {pin && <div className="ii-tag ii-task" style={{ padding: '2px 8px 4px', display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap' }}><Ico id="mapicon" s={20} /><span style={{ flex: 1, minWidth: 100 }}>{t('To ', '前往：')}{t(...pin)}<span style={{ display: 'block' }}><Way g={g} t={t} small /></span></span>{!inside && <Go g={g} t={t} done={small ? () => { set(false); g.setCfg({ card: false }); } : undefined} />}<button className="ii-mini" aria-label={t('Stop', '取消导航')} onClick={() => { pinTo(g, null); cue('tick'); }}>✕</button></div>}
      {others.slice(0, low ? 0 : small ? 1 : 2).map((q) => <button key={q.key} className="ii-tag ii-task" style={{ textAlign: 'left', padding: '0 7px', display: 'flex', gap: 6, alignItems: 'center', minHeight: 30, opacity: 0.94 }} title={t('Follow this instead', '改为追踪这件事')} onClick={() => follow(q)}><i style={{ width: 6, height: 16, background: INK[q.kind], flex: 'none' }} /><Ico id={q.icon} s={16} /><span style={{ flex: 1, fontSize: 14, lineHeight: 1.3 }}>{t(...q.title)}</span>{q.count && <span style={{ fontSize: 14, color: 'var(--ink2)' }}>{q.count[0]}/{q.count[1]}</span>}</button>)}
    </div>
  );
}
const Go = ({ g, t, done }: P & { done?: () => void }) => (g.way?.here || g.way?.none) ? null : <button className="ii-mini" aria-pressed={g.auto} onClick={() => { g.auto = !g.auto; if (g.auto) done?.(); cue('pick'); g.touch(); }}>{g.auto ? t('Stop', '停下') : t('Walk me', '自动走')}</button>;

/** What a house is for. On the map it sits beside the chart; while walking it is a small card. */
export function PlaceCard({ g, t, id, close, inWorld }: P & { id: string; close: () => void; inWorld?: boolean }) {
  const p = placeOf(id); if (!p) return null;
  const s = g.s, on = openNow(p, s), h = hoursText(p, s), jobs = tracks(g).flatMap((q) => [...(q.at?.includes(':' + id) ? [q.steps.find((x) => x.now)?.text ?? q.title] : q.steps.filter((x) => !x.done && x.aim?.includes(':' + id)).map((x) => x.text))]);
  const going = s.pin === 'b:' + id;
  return (
    <div className={inWorld ? 'ii-wood ii-pop' : 'ii-tag'} style={{ padding: inWorld ? '2px 6px 6px' : 8, width: '100%', ...(inWorld ? { borderWidth: 14 } : {}) }} role="dialog" aria-label={t(...fill(p.name))}>
      <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}><Sign id={p.sign} s={40} /><div style={{ flex: 1, minWidth: 0 }}><h3 style={{ lineHeight: 1.2 }}>{t(...fill(p.name))}</h3><span style={{ fontSize: 14, color: on ? 'var(--grn)' : 'var(--red)' }}>{on ? t('Open', '营业中') : t('Closed for now', '现在没人看店')}</span></div><button className="ii-mini" aria-label={t('Close', '关闭')} onClick={close}>✕</button></div>
      <p style={{ margin: '6px 0 4px', lineHeight: 1.45, fontSize: 15 }}>{t(...fill(p.what))}</p>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1px 10px', fontSize: 14, lineHeight: 1.45 }}>
        <dt style={{ color: 'var(--ink2)' }}>{t('Hours', '时间')}</dt><dd style={{ margin: 0 }}>{t(...h)}</dd>
        {p.offer && <><dt style={{ color: 'var(--ink2)' }}>{t('Here you can', '能做什么')}</dt><dd style={{ margin: 0 }}>{t(...fill(p.offer))}</dd></>}
        {p.who && <><dt style={{ color: 'var(--ink2)' }}>{p.g === 'home' ? t('Lives here', '住在这儿') : t('Keeper', '负责人')}</dt><dd style={{ margin: 0, display: 'flex', gap: 6, alignItems: 'center' }}><img src={portraitUrl(p.who, 0)} alt="" style={{ width: 24, height: 24 }} />{t(...call(p.who, 'me'))}</dd></>}
        {jobs.length > 0 && <><dt style={{ color: '#a83c20' }}>{t('Task', '任务')}</dt><dd style={{ margin: 0 }}>{jobs.slice(0, 2).map((j, i) => <div key={i}>{t(...j)}</div>)}</dd></>}
      </dl>
      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}><Btn onClick={() => { pinTo(g, going ? null : 'b:' + id); cue('pick'); if (!going) { if (inWorld) close(); else g.open(null); } }}>{going ? t('Stop navigating', '取消导航') : t('Take me there', '导航到这里')}</Btn></div>
    </div>
  );
}

/** The story’s own things: they were never bought, take no room, and cannot be lost. */
export function StoryThings({ g, t }: P) {
  const s = g.s, [on, pick] = useState<string | null>(null);
  if (!s.tale.opened || !(s.tale.new17 || s.tale.begun)) return null;
  const list = [...PARCEL.map((q) => ({ id: q.id, name: q.name, text: q.text, url: itemUrl(q.id) })), ...(s.tale.new17 && !s.tale.c5box ? [{ id: 'halfkey', name: ['Half an old key', '半截旧钥匙'] as T2, text: [['It came with the letter. The other half was filed off, on purpose.', '随信寄来的。另外半截是有人故意锉掉的。']] as T2[], url: itemUrl('halfkey') }] : [])], cur = list.find((q) => q.id === on);
  return (
    <div style={{ marginTop: 6 }}>
      <h3 style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>{t('Story keepsakes', '故事物品')}<span style={{ fontSize: 14, color: 'var(--ink2)' }}>{t('These take no space in your bag.', '不占背包格子')}</span></h3>
      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>{list.map((q) => <button key={q.id} className="ii-tag" aria-pressed={on === q.id} title={t(...q.name)} aria-label={t(...q.name)} style={{ width: 56, height: 56, display: 'grid', placeItems: 'center' }} onClick={() => { pick(on === q.id ? null : q.id); cue('page'); }}><img src={q.url} alt="" style={{ maxWidth: 40, maxHeight: 40, objectFit: 'contain' }} /></button>)}</div>
      {cur && <div className="ii-tag" style={{ marginTop: 6, padding: '4px 10px 6px' }}><b style={{ fontWeight: 400, color: '#8c4a1c' }}>{t(...cur.name)}</b>{cur.text.map((l, i) => <p key={i} style={{ margin: '2px 0', lineHeight: 1.5 }}>{t(...fill(l))}</p>)}</div>}
    </div>
  );
}

// -------------------------------------------------------------- the handbook
type Page = { id: string; icon: string; name: T2; body: (g: Game) => (T2 | { aim: string; label: T2 })[] };
const PAGES: Page[] = [
  { id: 'move', icon: 'hand', name: ['Getting around', '走路和操作'], body: (g) => { const K = keysOf(g); return K.touch ? [['Press and hold anywhere on the ground to walk that way. Tap a house to read about it.', '按住地面上任何地方，就会朝那边走。点一下房子，能看到它的介绍。'], ['The hand button talks, opens doors and picks things up. The big button uses whatever is in your hand.', '小手按钮用来说话、开门、捡东西；大按钮使用手里的东西。'], ['The row at the bottom is your toolbar. Tap a slot to hold what’s in it.', '屏幕下方那一排是快捷栏，点哪格就拿起哪样。']] : [['Walk with WASD or the arrow keys. Hold Shift to run. You can also hold the mouse button to walk toward the pointer.', '用 WASD 或方向键走路，按住 Shift 会跑。也可以按住鼠标，朝指针方向走。'], [`${K.k('act')} talks, opens doors, picks things up and enters houses. ${K.k('use')} or a click uses what’s in your hand.`, `按 ${K.z('act')} 说话、开门、采摘、进屋。按${K.z('use')}或点鼠标，使用手里的东西。`], [`${K.k('bag')} bag, ${K.k('map')} map, ${K.k('quests')} tasks, ${K.k('guide')} this handbook. Esc closes whatever is open.`, `${K.z('bag')} 背包，${K.z('map')} 地图，${K.z('quests')} 任务，${K.z('guide')} 打开这本手册。按 Esc 关掉当前窗口。`], ['Click a house to read about it.', '点一下房子，能看到它的介绍。']]; } },
  { id: 'signs', icon: 'mapicon', name: ['Which house is which', '认识建筑'], body: () => [['Every shop hangs out a sign with its trade on it. Walk up to a door and the name appears.', '每家店门口都挂着自己的招牌。走近门口，名字就会浮出来。']] },
  { id: 'farm', icon: 'carrot', name: ['Growing things', '怎么种地'], body: () => [['Hoe the grass, plant seeds in the soil, then water. Crops grow overnight, but only on days they were watered.', '用锄头翻开草地，把种子种进土里，再浇水。作物夜里生长，哪天浇过水，哪天才会长。'], ['When a crop is ripe, walk up to it and pick it with the same button you use to talk.', '熟了就走过去，用说话的那个键收下来。'], ['Tools work nine tiles at once. The little grid above the toolbar switches to one.', '工具一次能管九格。快捷栏上方的小方格可以换成一格。'], ['Each seed has its seasons. Nothing ever dies: when the season turns, ripe crops go to your bag and the rest come back as seeds.', '每种种子有自己的季节。不会枯死：换季时，熟的收进背包，没熟的变回种子。'], { aim: 'xy:2992,2704', label: ['Show me the field', '带我去田里'] }] },
  { id: 'trade', icon: 'coin', name: ['Buying and selling', '买东西和卖东西'], body: () => [['Tools and seeds come from the general store. Talk to whoever is at the counter.', '工具和种子在杂货店买，和柜台后的人说话就行。'], ['Sell there too, or drop things in the shipping box by your house and get paid the next morning.', '收成也能卖给店里，或者放进屋前的出售箱，第二天早上到账。'], ['Out of coins and out of tools? The store lends a hoe and a can, and gives you a few seeds. It’s free.', '没钱也没工具？杂货店可以免费借给你锄头和水壶，再送几粒种子。'], { aim: 'b:B05', label: ['To the general store', '去杂货店'] }] },
  { id: 'earn', icon: 'coin', name: ['Earning coins', '怎么赚钱'], body: () => [['Sell what you grow, pick, catch or dig up.', '种的、摘的、钓的、挖的，都能卖。'], ['Each problem pays coins the first time you solve it, and tasks pay when they’re done.', '每道题第一次答对都有金币，任务做完也有报酬。'], ['Neighbors pin requests on the board in the town hall.', '镇政厅的公告板上贴着大家的委托。'], { aim: 'b:B01', label: ['To the town hall', '去镇政厅'] }] },
  { id: 'math', icon: 'book', name: ['Learning math', '怎么学数学'], body: () => [['The Math Academy teaches by topic. Sit at any desk and choose what you want to work on.', '数学学院按主题上课。坐到课桌前，想练哪一块自己挑。'], ['There are hints for every problem and a full solution afterward. Mistakes cost nothing and wait in your notebook.', '每道题都有提示，答完能看完整解法。做错不扣东西，会记进错题本。'], ['Right answers earn stars. Trade them at the academy for sprinklers, compost and saplings.', '答对得学习星，可以在学院兑换洒水器、堆肥和树苗。'], { aim: 'b:B02', label: ['To the academy', '去数学学院'] }] },
  { id: 'pet', icon: 'paw', name: ['Finding a companion', '怎么领养宠物'], body: () => [['Visit the pet shop in town and take your time choosing. A companion follows you everywhere, even onto boats.', '去镇上的宠物店慢慢挑。它会一直跟着你，坐船也带得上。'], ['They never go hungry or get sick. Pet them whenever you like.', '它们不会饿，也不会生病，想摸就摸摸它。'], { aim: 'b:B09', label: ['To the pet shop', '去宠物店'] }] },
  { id: 'mine', icon: 'pick', name: ['Going down the mine', '怎么下矿洞'], body: () => [['The north mine is on the mountain road. Bring a pickaxe to break the rocks.', '北岭矿洞在山路上，带上镐子才能敲开石头。'], ['Copper and coal are near the top, iron and crystals below, gold at the bottom. New ore every morning.', '上层是铜和煤，往下有铁和水晶，最深处有金子。每天早上都有新矿石。'], ['Every third level has a sealed door with a problem on it. Nothing down there will hurt you.', '每三层有一道刻着题的石门。下面没有东西会伤到你。'], { aim: 'b:F16', label: ['To the mine', '去矿洞'] }] },
  { id: 'boat', icon: 'rod', name: ['Taking a boat', '怎么坐船'], body: () => [['Stand by a boat at any pier to see where it goes. Every ferry is free and leaves when you board.', '站到码头的船边就能看到去哪儿。渡船全都免费，上船就开。'], ['You can skip the crossing at any time.', '开船以后随时可以直接靠岸。'], { aim: 's:ferry0a', label: ['To the town pier', '去镇上的码头'] }] },
  { id: 'coach', icon: 'bell', name: ['Getting there quickly', '怎么快速到达'], body: () => [['Coach stops open once you’ve walked to them. After that, rides are free, from any stop or from the map.', '走到过的驿站就会开通，以后在任何驿站或地图上都能免费坐车。'], ['Pick any place on the map and choose “Take me there”. An arrow at your feet shows the way, and you can let yourself be walked there.', '在地图上点任何地方，选「导航到这里」。脚边会有箭头指路，也可以让人物自动走过去。']] },
  { id: 'time', icon: 'sun', name: ['Days and seasons', '时间和季节'], body: () => [['A day runs from 6:00 to midnight and waits for you there. Sleep in your bed to start the next one.', '一天从早上 6 点到半夜，到了半夜时间会停下来等你。回床上睡觉就到第二天。'], ['A season is 14 days. Shops have hours; the card for each house shows them.', '一季 14 天。店铺各有营业时间，点开建筑的介绍就能看到。'], ['Time stands still while you read, shop or work on a problem.', '看书、买东西、做题的时候，时间不会走。'], { aim: 'i:F01:bed', label: ['Take me home', '带我回家'] }] },
];
export function Handbook({ g, t, narrow }: P & { narrow: boolean }) {
  const s = g.s, [on, pick] = useState<string>('guide'), p = PAGES.find((q) => q.id === on), w = guideNow(s), done = partsDone(s);
  const row = (id: string, icon: string, name: T2) => <button key={id} className="ii-row" data-on={on === id} onClick={() => { pick(id); cue('page'); }}><Ico id={icon} s={24} /><span style={{ flex: 1 }}>{t(...name)}</span></button>;
  return (
    <div className="ii-cols" style={{ display: 'flex', gap: 16 }}>
      <div style={{ width: narrow ? '100%' : 232, flex: 'none', ...(narrow ? { display: 'grid', gridTemplateColumns: '1fr 1fr' } : {}) }}>{row('guide', 'handbook', ['First days', '新手引导'])}{row('story', 'star', ['The story so far', '主线回顾'])}{PAGES.map((q) => row(q.id, q.icon, q.name))}</div>
      <div className="ii-tag" style={{ flex: 1, minWidth: 0, padding: 12 }}>
        {on === 'story' ? <StoryPage g={g} t={t} /> : on === 'guide' ? <>
          <h2>{t('First days on the island', '上岛头几天')}</h2>
          <p style={{ margin: '6px 0 10px', color: 'var(--ink2)' }}>{w ? t('You’re doing this now. Each step ticks itself off as you do it.', '正在进行。做到了，对应的一步会自动打勾。') : s.tale.guide === 2 ? t('All done. Everything here can still be read.', '全部走完了，想看随时能翻。') : t('Six short parts, from your first tool to your first boat ride.', '一共六小段，从买第一件工具到第一次出海。')}</p>
          {PHASES.map((q, i) => { const did = !!s.tale['g17_' + q.id] || (!s.tale.guide && !s.tale.new17), cur = w?.p === q; return <details key={q.id} open={cur} style={{ marginBottom: 4 }}><summary style={{ cursor: 'pointer', pointerEvents: 'auto', color: cur ? '#2f7048' : undefined }}>{did ? '✓ ' : '○ '}{i + 1}. {t(...q.title)}</summary><ul style={{ listStyle: 'none', margin: '2px 0 6px', padding: '0 0 0 18px', fontSize: 15, lineHeight: 1.5 }}>{q.steps.map((x) => <li key={x.id} style={{ marginBottom: 3 }}>{cur && x.done(s) ? '✓ ' : '· '}{t(...fill(x.goal))}<span style={{ display: 'block', color: 'var(--ink2)', fontSize: 14, paddingLeft: 12 }}>{t(...fill(x.how(keysOf(g))))}</span></li>)}</ul></details>; })}
          {!!s.tale.new17 && <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>{guideOn(s) ? <><Btn onClick={() => g.open(null)}>{t('Carry on', '继续引导')}</Btn><Btn quiet onClick={() => skipGuide(g)}>{t('Turn off the guide', '关闭引导')}</Btn></> : done < PHASES.length ? <Btn onClick={() => { resumeGuide(g); g.open(null); }}>{t('Pick up where I left off', '从上次的地方继续')}</Btn> : null}</div>}
        </> : p && <>
          <h2 style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Ico id={p.icon} s={32} />{t(...p.name)}</h2>
          {p.body(g).map((q, i) => (Array.isArray(q) ? <p key={i} style={{ margin: '8px 0', lineHeight: 1.6 }}>{t(...fill(q))}</p> : <div key={i} style={{ marginTop: 10 }}><Btn onClick={() => { pinTo(g, q.aim); g.open(null); }}>{t(...q.label)}</Btn></div>))}
          {p.id === 'signs' && <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill,minmax(${narrow ? 130 : 160}px,1fr))`, gap: 6 }}>{places().filter((q) => signed(q) && /^(B|A0|MUS|F16|W01|S01|F01)/.test(q.id)).map((q) => <button key={q.id} className="ii-row" style={{ minHeight: 40 }} onClick={() => { pinTo(g, 'b:' + q.id); g.open(null); }} title={t('Take me there', '导航到这里')}><Sign id={q.sign} s={30} /><span style={{ fontSize: 14, lineHeight: 1.25 }}>{t(...fill(q.name))}</span></button>)}</div>}
        </>}
      </div>
    </div>
  );
}
/** Out of coins: the store sees to it that nobody is stuck. */
export function Lend({ g, t }: P) {
  const need = S.helpFor(g.s); if (!need.length) return null;
  const words = need.map((q) => (q.n > 1 ? t(`${q.n} ${NAME(q.id)[0].toLowerCase()}`, `${q.n} 粒${NAME(q.id)[1]}`) : t(NAME(q.id)[0].toLowerCase(), NAME(q.id)[1]))).join(t(', ', '、'));
  return <div className="ii-tag" style={{ padding: '6px 10px', marginBottom: 8, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><span style={{ flex: 1, minWidth: 180, lineHeight: 1.45 }}>{t(`Short of coins? Take these for now: ${words}. No charge.`, `手头不够？先拿去用：${words}。不收钱。`)}</span><Btn onClick={() => { for (const q of need) { S.give(g.s.bag, q.id, q.n); } g.got(need); cue('loot'); g.save(); g.touch(); }}>{t('Thank you', '谢谢，我收下了')}</Btn></div>;
}
