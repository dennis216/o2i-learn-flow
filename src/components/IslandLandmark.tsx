import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { IslandSave } from '@/lib/island';
import {
  biting,
  constellations,
  fishes,
  hooked,
  left,
  signs,
  tonight,
  used,
  type Fish,
} from '@/lib/islandActivities';
import { landmarks } from './islandLandmarks';
import { Sprite } from './IslandBag';
import { cue } from './islandAudio';

type Props = {
  s: IslandSave;
  id: string;
  season: number;
  minutes: number;
  rain: boolean;
  night: boolean;
  items: Record<string, string>;
  save: (v: IslandSave) => void;
  notice: (text: string) => void;
  rest: (minutes: number) => void;
};

const gain = (s: IslandSave, k: string, n: number): IslandSave => ({
  ...s,
  bag: { ...s.bag, [k]: (s.bag[k] ?? 0) + n },
});

/** Hold to lift the net; keep the fish inside it until the line is full. */
export function FishingGame({
  fish,
  done,
}: {
  fish: Fish;
  done: (caught: boolean) => void;
}) {
  const { t } = useLanguage();
  const track = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({
    net: 0,
    fish: 0.5,
    line: 0.3,
    biting: true,
  });
  const hold = useRef(false);
  useEffect(() => {
    const zone = 0.36 - fish.fight * 0.035;
    let net = 0,
      speed = 0,
      at = 0.5,
      aim = 0.5,
      line = 0.3,
      last = performance.now(),
      wait = 0.9,
      frame = 0,
      over = false;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (wait > 0) {
        wait -= dt;
        setView({ net, fish: at, line, biting: true });
        frame = requestAnimationFrame(step);
        return;
      }
      speed += (hold.current ? 2.6 : -2.1) * dt;
      speed *= 0.985;
      net += speed * dt;
      if (net < 0) {
        net = 0;
        speed = Math.abs(speed) * 0.3;
      }
      if (net > 1 - zone) {
        net = 1 - zone;
        speed = -Math.abs(speed) * 0.3;
      }
      if (Math.random() < dt * (0.6 + fish.fight * 0.45))
        aim = Math.random() * 0.94 + 0.03;
      at += (aim - at) * Math.min(1, dt * (0.9 + fish.fight * 0.55));
      const inside = at >= net && at <= net + zone;
      line += (inside ? 0.28 : -0.2) * dt;
      setView({ net, fish: at, line, biting: false });
      if (line >= 1 || line <= 0) {
        over = true;
        done(line >= 1);
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if ([' ', 'e', 'E', 'ArrowUp', 'w', 'W'].includes(e.key)) {
        e.preventDefault();
        hold.current = down;
      }
    };
    const press = key(true),
      release = key(false);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    return () => {
      if (!over) cancelAnimationFrame(frame);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
    };
  }, [fish, done]);
  const zone = 0.36 - fish.fight * 0.035;
  return (
    <div className="isle-fishing">
      <div
        ref={track}
        className="isle-fish-track"
        role="button"
        tabIndex={0}
        aria-label={t('Hold to lift the net', '按住抬网')}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          hold.current = true;
        }}
        onPointerUp={() => (hold.current = false)}
        onPointerCancel={() => (hold.current = false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <i
          className="isle-fish-net"
          style={{ bottom: view.net * 100 + '%', height: zone * 100 + '%' }}
        />
        <span
          className="isle-fish-icon"
          style={{ bottom: 'calc(' + view.fish * 100 + '% - 14px)' }}
        >
          <Sprite id="fish" />
        </span>
      </div>
      <div className="isle-fish-line" aria-hidden="true">
        <i style={{ height: Math.max(0, view.line) * 100 + '%' }} />
      </div>
      <p>
        {view.biting
          ? t('Something is biting…', '有鱼咬钩了……')
          : t(
              'Hold (or press Space) to lift the green net under the fish.',
              '按住（或按空格）抬起绿网，让鱼一直在网里。',
            )}
      </p>
    </div>
  );
}

function Stars({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    const k = constellations.find((q) => q.id === id) ?? constellations[0];
    const W = 260,
      H = 150;
    c.fillStyle = '#102038';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 5 ? '#6a8fc1' : '#c6deed';
      c.fillRect((i * 97) % W, (i * 57 + i * i) % H, 1, 1);
    }
    const at = ([x, y]: [number, number]) =>
      [20 + x * (W - 40), 12 + y * (H - 24)] as const;
    c.strokeStyle = '#ffd287';
    c.globalAlpha = 0.55;
    c.beginPath();
    k.stars.forEach((q, i) => {
      const [x, y] = at(q);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.stroke();
    c.globalAlpha = 1;
    for (const q of k.stars) {
      const [x, y] = at(q);
      c.fillStyle = '#fff3ce';
      c.fillRect(x - 1, y - 1, 3, 3);
      c.fillStyle = '#ffbf42';
      c.fillRect(x - 2, y, 5, 1);
      c.fillRect(x, y - 2, 1, 5);
    }
  }, [id]);
  return <canvas ref={ref} width={260} height={150} className="isle-stars" />;
}

export default function IslandLandmark(props: Props) {
  const { s, id, season, minutes, rain, night, items, save, notice, rest } =
    props;
  const { t } = useLanguage();
  const l = landmarks.find((m) => m.id === id);
  const [fish, cast] = useState<Fish | null>(null);
  const [lore, showLore] = useState(id === 'stones');
  const [sky, look] = useState(false);
  if (!l) return null;
  const n = left(s, id);
  const give = (k: string, count: number, line: string) => {
    save(gain(used(s, id), k, count));
    cue('loot');
    notice(line + ' · ' + items[k] + ' ×' + count);
  };
  const action = (() => {
    if (id === 'jetty') {
      const list = biting(season, minutes, rain);
      return (
        <>
          <p className="isle-telemetry">
            {t('Biting now: ', '这会儿会咬钩：')}
            {list.map((f) => t(...f.name)).join(t(', ', '、'))}
          </p>
          <button
            className="isle-confirm"
            disabled={!n || !list.length}
            onClick={() => {
              cue('fish');
              cast(hooked(season, minutes, rain, Math.random()));
            }}
          >
            {n
              ? t('Cast the line', '抛竿') + ` (${n})`
              : t('Done fishing for today', '今天钓够了')}
          </button>
        </>
      );
    }
    if (id === 'greenhouse')
      return (
        <button
          className="isle-confirm"
          disabled={!n}
          onClick={() =>
            give('carrot', 1, t('Picked from the beds', '从苗床里摘下'))
          }
        >
          {n
            ? t('Pick vegetables', '摘蔬菜')
            : t('Picked today, come back tomorrow', '今天摘过了，明天再来')}
        </button>
      );
    if (id === 'oak')
      return (
        <button
          className="isle-confirm"
          onClick={() => {
            if (n)
              give(
                'seed',
                1,
                t('Acorns fell as you swung', '荡秋千时掉下橡果'),
              );
            else {
              cue('rest');
              notice(t('You swing for a while.', '你荡了一会儿秋千。'));
            }
          }}
        >
          {t('Swing', '荡秋千')}
        </button>
      );
    if (id === 'pumpkins')
      return season === 2 ? (
        <button
          className="isle-confirm"
          disabled={!n}
          onClick={() =>
            give('seed', 2, t('Scooped pumpkin seeds', '挖出南瓜子'))
          }
        >
          {n
            ? t('Harvest pumpkin seeds', '收南瓜子')
            : t('Harvested today', '今天收过了')}
        </button>
      ) : (
        <p className="isle-telemetry">
          {
            [
              t(
                'Seedlings are just up. Pumpkins come in autumn.',
                '刚出苗，秋天才结南瓜。',
              ),
              t(
                'The vines are running. Pumpkins come in autumn.',
                '藤蔓正在爬，秋天才结南瓜。',
              ),
              '',
              t(
                'The field sleeps under snow until spring.',
                '田地在雪下睡着，等春天。',
              ),
            ][season]
          }
        </p>
      );
    if (id === 'ring')
      return season === 3 ? (
        <p className="isle-telemetry">
          {t(
            'The caps are frozen hard. Try again in spring.',
            '菌盖冻硬了，春天再来。',
          )}
        </p>
      ) : (
        <button
          className="isle-confirm"
          disabled={!n}
          onClick={() =>
            give('herb', 1, t('Gathered from the ring', '在蘑菇圈采到'))
          }
        >
          {n
            ? t('Gather mushrooms', '采蘑菇')
            : t('Gathered today', '今天采过了')}
        </button>
      );
    if (id === 'shelter')
      return (
        <button
          className="isle-confirm"
          disabled={minutes >= 1380}
          onClick={() => {
            cue('rest');
            rest(60);
            notice(
              t('You rest an hour under the shelter.', '你在棚下歇了一小时。'),
            );
          }}
        >
          {t('Rest an hour', '歇一小时')}
        </button>
      );
    if (id === 'stones')
      return (
        <button
          className="isle-confirm"
          onClick={() => {
            cue('page');
            showLore(!lore);
          }}
        >
          {lore
            ? t('Hide the signs', '收起')
            : t('Read the signs', '读石上的符号')}
        </button>
      );
    if (id === 'telescope')
      return night ? (
        <button
          className="isle-confirm"
          onClick={() => {
            const k = tonight(s.day);
            look(true);
            cue('page');
            if (!s.stars?.includes(k.id)) {
              save({ ...s, stars: [...(s.stars ?? []), k.id] });
              notice(t('New constellation: ', '新星座：') + t(...k.name));
            }
          }}
        >
          {t('Look through the telescope', '看望远镜')}
        </button>
      ) : (
        <p className="isle-telemetry">
          {t(
            'The sky is too bright. Come back after dark.',
            '天还亮着，天黑以后再来。',
          )}
        </p>
      );
    return null;
  })();
  const k = tonight(s.day);
  return (
    <div className="isle-landmark space-y-3">
      <h2>{t(...l.name)}</h2>
      <p>{t(...l.line)}</p>
      {fish ? (
        <FishingGame
          fish={fish}
          done={(caught) => {
            const v = used(s, id);
            if (caught) {
              save({
                ...gain(v, 'fish', 1),
                fish: { ...s.fish, [fish.id]: (s.fish?.[fish.id] ?? 0) + 1 },
              });
              cue('loot');
              notice(t('Caught: ', '钓到：') + t(...fish.name));
            } else {
              save(v);
              cue('close');
              notice(t('It got away…', '鱼跑掉了……'));
            }
            cast(null);
          }}
        />
      ) : (
        action
      )}
      {lore && (
        <ul className="isle-signs">
          {signs.map(([g, line]) => (
            <li key={g}>
              <b>{g}</b> {t(...line)}
            </li>
          ))}
        </ul>
      )}
      {sky && (
        <figure className="isle-sky">
          <Stars id={k.id} />
          <figcaption>
            <b>{t(...k.name)}</b> · {t(...k.line)}
          </figcaption>
        </figure>
      )}
      <details className="isle-journal">
        <summary>
          {t('Island journal', '岛屿图鉴')} · {t('places', '地标')}{' '}
          {s.found?.length ?? 0}/{landmarks.length} · {t('fish', '鱼')}{' '}
          {fishes.filter((f) => s.fish?.[f.id]).length}/{fishes.length} ·{' '}
          {t('stars', '星座')} {s.stars?.length ?? 0}/{constellations.length}
        </summary>
        <ul>
          {landmarks.map((m) => (
            <li key={m.id} data-found={!!s.found?.includes(m.id)}>
              {s.found?.includes(m.id) ? t(...m.name) : '？？？'}
            </li>
          ))}
        </ul>
        <ul>
          {fishes.map((f) => (
            <li key={f.id} data-found={!!s.fish?.[f.id]}>
              {s.fish?.[f.id] ? t(...f.name) + ' ×' + s.fish[f.id] : '？？？'}
            </li>
          ))}
        </ul>
        <ul>
          {constellations.map((c) => (
            <li key={c.id} data-found={!!s.stars?.includes(c.id)}>
              {s.stars?.includes(c.id) ? t(...c.name) : '？？？'}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
