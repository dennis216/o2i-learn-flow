import {
  accumulate,
  fieldSites,
  seasonalJobs,
  fieldNames,
  coverAt,
  phaseAt,
  threshold,
  sites,
} from '@/lib/islandSeasons';
import IslandIntro from '@/components/IslandIntro';
import IslandBag, { Sprite } from '@/components/IslandBag';
import { duration } from '@/components/islandPixels';
import IslandChallenge from '@/components/IslandChallenge';
import {
  Mountain,
  Settings,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Wind,
  CloudRain,
  Map as MapIcon,
  Backpack,
  BookOpen,
  Navigation,
} from 'lucide-react';
import { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Link } from 'react-router-dom';
import {
  world,
  start,
  has,
  allowed,
  afford,
  complete,
  portals,
  passage,
  weather,
  storm,
  type Job,
  type Bag,
  type IslandSave,
} from '@/lib/island';

import { IslandView } from '@/components/IslandView';
import { Wardrobe, Catalog } from '@/components/IslandDesign';
import { names, place } from '@/lib/islandDecor';
import { Paintbrush, Flag } from 'lucide-react';
import IslandTrials from '@/components/IslandTrials';
import { levels, subjects, assignment, pathTo } from '@/lib/islandMath';
import { calendar, dates, chapters, narration } from '@/lib/islandCalendar';
const btn = 'isle-action';
const main = 'isle-action important';
// The finished island, drawn behind the title screen. It keeps animating
// (water, snow, leaves) unless the player asked for reduced motion.
export function IslandCover({ live = false }: { live?: boolean }) {
  const { t } = useLanguage();
  const [still] = useState(
    () => !live || matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const s = useMemo(() => start(), []);
  const season = useMemo(() => calendar(new Date()), []);
  return (
    <IslandView
      s={s}
      season={season}
      spots={world(t).spots}
      pins={[]}
      goal=""
      open={() => {}}
      paused={still}
      zoom={false}
      cover
      coverWidth={live ? 640 : 460}
    />
  );
}
export default function Island({
  course,
  slot,
  setup,
  rank,
  back,
}: {
  course: number;
  slot?: string;
  setup?: number[];
  rank?: number;
  back: () => void;
}) {
  const { t } = useLanguage(),
    key = slot ?? 'infinity-shore-v3-' + course;
  const [fold, foldGuide] = useState(false);
  const base = useMemo(() => world(t), [t]);
  const { items } = base;
  const spots = useMemo(() => ({ ...base.spots, ...fieldSites(t) }), [base, t]);
  const [s, set] = useState<IslandSave>(() => {
    try {
      let save = JSON.parse(localStorage.getItem(key));
      if (!save && slot) {
        for (let i = 0; i < 3; i++) {
          const old = JSON.parse(
            localStorage.getItem('infinity-shore-v3-' + i),
          );
          if (
            old?.bag &&
            Array.isArray(old.done) &&
            [...(old.subjects || [i])].sort().join() == setup.join() &&
            (old.difficulty ?? 1) === rank
          ) {
            save = { ...old, subjects: setup, difficulty: rank };
            break;
          }
        }
      }
      if (
        save &&
        Array.isArray(save.done) &&
        save.bag &&
        [0, 1, 2, 3].includes(save.map)
      )
        return save;
    } catch {
      /* private browsing */
    }
    return { ...start(), subjects: setup ?? [course], difficulty: rank ?? 1 };
  });
  const [brush, paint] = useState<number | null>(null);
  const [history, remember] = useState<IslandSave['designs'][]>([]);
  function decorate(id: number) {
    close();
    scale(false);
    say('');
    report('');
    paint(id);
  }
  const [comic, read] = useState(!s.intro && !s.done.length);
  const [date, today] = useState(() => new Date()),
    [preview, previewDate] = useState(0);
  const season = calendar(date, preview);
  const jobs = [...base.jobs, ...seasonalJobs(t, s, season.season)];
  const [hike, climb] = useState(0);
  useEffect(() => {
    const h = setInterval(() => {
      const d = new Date();
      if (d.toDateString() !== date.toDateString()) today(d);
    }, 30000);
    return () => clearInterval(h);
  }, [date]);
  const subtitles = narration(t);
  const [caption, say] = useState('');
  const [panel, show] = useState(''),
    [zoom, scale] = useState(false),
    [focus, track] = useState(''),
    [large, expand] = useState(false),
    [error, warn] = useState(false);
  const [result, report] = useState(''),
    [task, pick] = useState<Job>(null);
  const root = useRef<HTMLDivElement>(null);
  const [action, animate] = useState<Job>(null);
  const [destination, depart] = useState<number>(null);
  const [reward, loot] = useState('');
  const [aside, note] = useState('');
  const [filter, changeFilter] = useState(1);
  const [reviewing, revise] = useState(false);
  const queue = s.review || [],
    activeReview = reviewing ? queue[0] : null;
  const subject = activeReview?.course ?? assignment(s, course);
  const difficulty = activeReview?.level ?? s.difficulty ?? 1;
  const pool = s.subjects?.length ? s.subjects : [course];
  const route = chapters(t);
  const mission = route.find(([id]) => !has(s, id));
  useEffect(() => {
    if (!caption) return;
    const h = setTimeout(() => say(''), 6500);
    return () => clearTimeout(h);
  }, [caption]);
  const stations = [
    ...new Set(
      jobs
        .filter((j) => j.motion && (allowed(s, j) || has(s, j.id)))
        .map((j) => j.spot),
    ),
  ];
  async function toggleScreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (large) expand(false);
    else {
      expand(true);
      try {
        await root.current.requestFullscreen();
      } catch {
        /* Use the full viewport on embedded browsers. */
      }
    }
  }
  useEffect(() => {
    const sync = () => expand(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const story: Record<string, string> = {
    sniff: t(
      'A wet nose brushes your palm. The pup keeps looking at your food bag.',
      '湿漉漉的鼻尖蹭了蹭你的掌心。小狗一直盯着你的口粮袋。',
    ),
    releaseBird: t(
      'The swift circles twice and drops seeds in your palm.',
      '雨燕绕了两圈，把几粒种子留在你手心。',
    ),
    parcel: t(
      'A note from home! “Plant these where the first morning light falls.”',
      '家里寄来了种子。「种在清早第一束光落下的地方吧。」',
    ),
    catNap: t(
      'The kitten finally sleeps. The scratching above your bed falls silent.',
      '小猫蜷成一团。床头那阵挠木头的声音终于停了。',
    ),
    hello: t(
      'Ren unfolds a torn sail. “My sister steered by a whistle. I lost it in the storm.”',
      '澄摊开一角破帆。「妹妹靠我的哨声辨方向。那天风太大，哨子丢了。」',
    ),
    tune: t(
      'Beyond the breakers someone answers with two short notes.',
      '浪墙后面传回两声短哨。澄突然抬起头。',
    ),
    promise: t(
      'A small boat rounds the reef. Ren runs down the pier waving the flowers.',
      '一只小船绕过礁石。澄握着花束，沿着栈桥跑了过去。',
    ),
    concert: t(
      'The cave sings back. Even outside, the lighthouse bell vibrates.',
      '洞壁唱回最后一小节。远处，港钟也跟着响了起来。',
    ),
    bottle: t(
      '“I am Ren, keeper of the light. My boat is stranded on the east reef. Look for tracks in the woods. Never sail hungry.”',
      '瓶中纸条写着「我是守塔人澄。灯熄了，船困在东礁。先在林间找足迹，别空着肚子出海。」',
    ),
    house: t(
      'A chart is carved into the door. Go inside to weave canvas.',
      '门框背面刻着一幅海图。走到家门前，可以进屋织帆布。',
    ),
    boat: t(
      'The sail fills with wind. Set out from the dock with bait and provisions.',
      '帆鼓起来了。码头可以出海，记得带上鱼饵和口粮。',
    ),
    chart: t(
      'Fresh pencil marks! Someone is behind the wreck.',
      '航海图上有一道新的铅笔印。有人在沉船后面！',
    ),
    rescue: t(
      'Ren climbs aboard with a lighthouse plan. “Let’s bring them home.”',
      '澄爬上船，递来一张灯塔图纸。「让我们把大家带回家。」',
    ),
    light: t(
      'Fog lifts. Three ships blink back across the bay.',
      '雾散了。远处三盏船灯依次回应。',
    ),
    festival: t(
      'Lanterns line the shore. The bottle finally has an answer.',
      '灯火沿岸亮起。最初那只漂流瓶，终于有了回音。',
    ),
  };
  const maps = [
    s.style?.name?.trim() || t('Infinity Island', '无穷岛'),
    t('Seaside cabin', '海边小屋'),
    t('Open sea', '外海'),
    t('Crystal cave', '水晶矿洞'),
  ];
  const sky = [
    t('Clear', '晴'),
    t('Rain · watering', '雨 · 自动浇水'),
    t('Typhoon · reinforce roof and crops', '台风 · 加固屋顶和田地'),
  ];
  const [walk, go] = useState(0);
  const avail = jobs.filter((j) => allowed(s, j));
  const next =
    avail.find((j) => !has(s, j.id) && afford(s, j)) ||
    avail.find((j) => !has(s, j.id)) ||
    avail[0];
  const selected = pathTo(focus || mission?.[0], jobs, avail, s) || next;
  const goal =
    spots[selected.spot].map === s.map
      ? selected.spot
      : s.map
        ? 'exit'
        : ['', 'home', 'dock', 'rocks'][spots[selected.spot].map];
  const pins = Object.keys(spots).filter(
    (k) =>
      (spots[k].map === s.map || (k === 'exit' && s.map)) &&
      (passage(s, k) || avail.some((j) => j.spot === k)),
  );
  const loc = spots[panel];
  const q = task && task.topic >= 0;
  const latest = useRef(s);
  const save = useCallback(
    (v: IslandSave) => {
      latest.current = v;
      set(v);
      try {
        localStorage.setItem(key, JSON.stringify({ ...v, at: Date.now() }));
      } catch {
        warn(true);
      }
    },
    [key],
  );
  function close() {
    revise(false);
    show('');
    pick(null);
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (brush !== null) paint(null);
        else if (panel) {
          close();
        } else if (!document.fullscreenElement) expand(false);
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [panel, brush]);

  function list(b: Bag) {
    return Object.entries(b)
      .map(([k, v]) => items[k] + ' ×' + v)
      .join(' · ');
  }
  function finish(j: Job) {
    if (action || !afford(s, j) || !allowed(s, j)) return;
    close();
    report('');
    animate(j);
  }
  function commit(j: Job) {
    const completed = complete(s, j);
    if (completed === s) return;
    const v = j.seasonal
      ? completed
      : accumulate(completed, season.season, j.id === 'rest' ? 3 : 1);
    if (j.seasonal?.clear)
      say(t('The path is clear again.', '路面清出来了，走起来轻快多了。'));
    if (j.id.startsWith('study') && !has(s, j.id)) say(subtitles.beacon);
    if (subtitles[j.id]) say(subtitles[j.id]);
    if (j.topic >= 0) {
      v.seed++;
      v.right++;
      v.attempts++;
    }
    save(v);
    close();
    if (j.seasonal && j.seasonal.phase % 5 < 4)
      track('season-' + (j.seasonal.zone * 5 + (j.seasonal.phase % 5) + 1));
    else if (focus === j.id) track('');
    const rewards = Object.fromEntries(
      Object.keys(j.gain).map((k) => [k, v.bag[k] - (s.bag[k] || 0)]),
    );

    const event =
      v.day !== s.day && v.day % 4 === 2
        ? t('A crate washed ashore! +2 boards', '浪花送来一只木箱！木板 +2')
        : v.day !== s.day && weather(v.day, v.climate) === 2 && !has(v, 'roof')
          ? t('Gale damage · check wood stocks', '台风来袭，检查木材损耗')
          : '';
    loot(j.id === 'bottle' ? 'bottle' : Object.keys(j.gain)[0] || '');
    report((list(rewards) || j.name + ' ✓') + ' ' + event);
    // A story beat always opens its panel the first time, with the narration
    // line beneath it, so the bottle letter and the ending are actually read.
    if (story[j.id] && !has(s, j.id)) {
      report((story[j.id] + ' ' + event).trim());
      note(subtitles[j.id] || '');
      say('');
      show('story');
    }
  }
  function choose(j: Job) {
    report('');
    if (
      j.topic >= 0 ||
      j.trial !== undefined ||
      ['hunt', 'fish', 'reef', 'chop'].includes(j.id)
    )
      pick(j);
    else finish(j);
  }
  function travel() {
    const map = portals[panel];
    depart(map);
    loot('');
    close();
    report(maps[map]);
  }
  const near = !!loc && !task;
  const content = panel && (
    <section
      aria-label={loc?.name || maps[s.map]}
      className={near ? 'isle-near' : 'isle-dialog space-y-4'}
      style={
        q
          ? {
              width: 'min(96%, ' + (s.style?.quizWidth ?? 440) + 'px)',
              height: 'min(94dvh, ' + (s.style?.quizHeight ?? 640) + 'px)',
              maxHeight: '94dvh',
            }
          : undefined
      }
      data-mode={task ? 'exercise' : panel}
    >
      <button
        className="float-right px-3 text-xl"
        aria-label={t('Close', '关闭')}
        onClick={close}
      >
        ×
      </button>
      {task ? (
        <>
          <h2 className="font-bold text-lg">
            {task.id === 'bottle'
              ? t('Solve to unlock the bottle', '解开漂流瓶密码')
              : task.name}
          </h2>
          {task.id === 'bottle' && !s.guideGone && s.day <= 2 && (
            <p className="text-sm">
              {t('Pip', '小羽')} ·{' '}
              {t(
                'Write the first step on the scratchpad, then choose an answer.',
                '可以先在草稿纸上写下第一步，再选答案。',
              )}
            </p>
          )}
          {task.trial !== undefined ? (
            <IslandTrials job={task} win={() => finish(task)} />
          ) : q ? (
            <IslandChallenge
              key={s.seed}
              size={s.style || {}}
              resize={(change) =>
                save({ ...s, style: { ...s.style, ...change } })
              }
              draftKey={
                key +
                '-' +
                task.id +
                '-' +
                (activeReview?.seed ?? s.seed) +
                '-' +
                subject +
                '-' +
                difficulty
              }
              course={subject}
              level={difficulty}
              job={task}
              seed={activeReview?.seed ?? s.seed}
              finish={() => {
                if (!reviewing) return finish(task);
                save({
                  ...s,
                  attempts: s.attempts + 1,
                  right: s.right + 1,
                  review: queue.slice(1),
                });
                close();
                say(t('Review complete', '错题已订正'));
              }}
              miss={() =>
                save({
                  ...s,
                  attempts: s.attempts + 1,
                  review:
                    reviewing ||
                    queue.some(
                      (a) =>
                        a.seed === s.seed &&
                        a.course === subject &&
                        a.topic === task.topic &&
                        a.field === task.field,
                    )
                      ? queue
                      : [
                          ...queue,
                          {
                            seed: s.seed,
                            course: subject,
                            level: difficulty,
                            topic: task.topic,
                            field: task.field,
                          },
                        ].slice(-24),
                })
              }
              retry={() => save({ ...s, seed: s.seed + 1 })}
            />
          ) : (
            <FieldSkill task={task} win={() => finish(task)} />
          )}
        </>
      ) : panel === 'story' ? (
        <>
          {reward === 'bottle' && <h2>{t('Message in a bottle', '瓶中信')}</h2>}
          {has(s, 'festival') && !s.ended && (
            <h2>{t('Finale · A fleet comes home', '终章 · 船队归港')}</h2>
          )}
          <div className="isle-story">{reward && <Sprite id={reward} />}</div>
          <p className="text-lg leading-relaxed">{result}</p>
          {aside && <p className="text-sm italic opacity-80">{aside}</p>}
          {has(s, 'festival') && !s.ended && (
            <p className="text-sm">
              {t('Day', '第')} {s.day}
              {t('', ' 天')} · {t('Correct answers', '答对')} {s.right}/
              {s.attempts} ·{' '}
              {t(
                'The island stays open: keep building and exploring.',
                '岛屿会一直开放，可以继续建造和探索。',
              )}
            </p>
          )}
          <button
            className={main}
            onClick={() => {
              if (has(s, 'festival') && !s.ended) save({ ...s, ended: true });
              close();
              report('');
              note('');
            }}
          >
            {t('Explore', '继续探索')}
          </button>
        </>
      ) : panel === 'reset' ? (
        <button
          className={main}
          onClick={() => {
            remember([]);
            foldGuide(false);
            save({ ...start(), subjects: pool, difficulty: s.difficulty ?? 1 });
            read(true);
            track('');
            report('');
            close();
          }}
        >
          {t('Erase this course save', '确认清除此课程存档')}
        </button>
      ) : panel === 'bag' ? (
        <IslandBag s={s} jobs={jobs} story={story} items={items} />
      ) : panel === 'quest' ? (
        <>
          <h2>{t('Seven lights home', '七盏归航灯')}</h2>
          {route.map(([id, name]) => (
            <button
              className={
                'isle-action block w-full text-left ' +
                (mission?.[0] === id ? 'important' : '')
              }
              key={id}
              disabled={has(s, id)}
              onClick={() => {
                track(id);
                close();
                scale(false);
                go((n) => n + 1);
              }}
            >
              {has(s, id) ? '✓ ' : '◇ '}
              {name}
            </button>
          ))}
          {Object.entries(subtitles)
            .filter(([id]) => id === 'intro' || id === 'beach' || has(s, id))
            .map(([id, line]) => (
              <p key={id}>{line}</p>
            ))}
        </>
      ) : panel === 'design' ? (
        <Catalog count={s.designs?.length || 0} choose={decorate} />
      ) : panel === 'style' ? (
        <>
          <h2>{t('My island', '我的岛屿')}</h2>
          <Wardrobe
            style={s.style || {}}
            save={(style) => save({ ...s, style })}
          />
          <button className={btn} onClick={() => show('help')}>
            ← {t('Back to settings', '返回设置')}
          </button>
        </>
      ) : panel === 'help' ? (
        <>
          <h2>{maps[s.map]}</h2>
          <p>
            {sky[weather(s.day, s.climate)]} · {s.right}/{s.attempts}
          </p>
          <div className="flex gap-2">
            <button className={main} onClick={() => show('style')}>
              {t('My island', '我的岛屿')}
            </button>
            {s.map < 2 && (
              <button className={btn} onClick={() => show('design')}>
                {t('Decorate', '布置')}
              </button>
            )}
          </div>
          <p>
            {pool.map((i) => subjects(t)[i]).join(' · ')} ·{' '}
            {levels(t)[s.difficulty ?? 1]}
          </p>
          {s.day <= 2 && (
            <button
              className={btn}
              onClick={() => {
                save({ ...s, guideGone: !s.guideGone });
                foldGuide(false);
              }}
            >
              {s.guideGone
                ? t('Show guide', '展开小助手')
                : t('Leave the guide behind', '让小羽离开')}
            </button>
          )}
          <label className="block">
            {t('Season preview', '季节预览')}{' '}
            <select
              className={btn}
              value={preview}
              onChange={(e) => {
                previewDate(+e.target.value);
                if (focus.startsWith('season-')) track('');
              }}
            >
              {dates(t).map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <button
            className={btn}
            onClick={() => {
              close();
              read(true);
            }}
          >
            {t('Replay prologue', '重看序章')}
          </button>
          <button className={btn} onClick={back}>
            ← {t('Course selection', '返回选课')}
          </button>
          <button
            className="block underline text-sm"
            onClick={() => show('reset')}
          >
            {t('Restart', '重新开始')}
          </button>
        </>
      ) : panel === 'journal' ? (
        <>
          <h2>
            {filter === 3 ? t('Math trails', '数学探索') : t('Journal', '日志')}{' '}
            ·{' '}
            {filter === 3
              ? s.right + '/' + s.attempts
              : s.done.length + '/' + (base.jobs.length + 100)}
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              t('All', '全部'),
              t('New', '未完成'),
              t('Island life', '岛上生活'),
              t('Math trails', '数学探索'),
              t('Skill games', '技巧挑战'),
              t('Seasonal errands', '四季支线'),
            ].map((text, i) => (
              <button
                className={i === filter ? main : btn}
                key={i}
                onClick={() => changeFilter(i)}
              >
                {text}
              </button>
            ))}
          </div>
          {filter === 5 && (
            <div className="space-y-2">
              <p>
                {!has(s, 'bottle')
                  ? t('Solve to unlock the bottle', '解开漂流瓶密码')
                  : t(
                      'Stay outdoors to see the landscape change.',
                      '在岛上活动一会儿，留意周围的变化。',
                    )}
              </p>
              {sites.map((_, i) => {
                const depth = coverAt(s, season.season, i),
                  phase = phaseAt(s, season.season, i);
                return (
                  <div
                    key={i}
                    className="flex gap-2 items-center justify-between text-sm"
                  >
                    <span>
                      {spots['field' + i].name} ·{' '}
                      {phase > 0 && phase % 5 === 0 ? '✓ ' : ''}
                      {phase % 5}/5
                    </span>
                    <progress
                      className="w-1/4"
                      max={12}
                      value={depth}
                      aria-label={fieldNames(t)[season.season]}
                    />
                    <span>
                      {(phase % 5 > 0 || depth >= threshold(i)) &&
                      has(s, 'bottle')
                        ? t('Ready', '可接取')
                        : fieldNames(t)[season.season] +
                          ' ' +
                          Math.min(depth, threshold(i)) +
                          '/' +
                          threshold(i)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {filter === 3 && queue.length > 0 && (
            <button
              className={main}
              onClick={() => {
                revise(true);
                pick({
                  ...jobs[0],
                  id: 'review',
                  name: t('Review mistakes', '复习错题'),
                  topic: queue[0].topic,
                  field: queue[0].field,
                });
              }}
            >
              {t('Review mistakes', '复习错题')} · {queue.length}
            </button>
          )}
          {avail
            .slice()
            .sort((a, b) =>
              filter === 3
                ? Number(b.id.startsWith('study')) -
                  Number(a.id.startsWith('study'))
                : 0,
            )
            .filter((j) =>
              filter === 1
                ? !has(s, j.id)
                : filter === 2
                  ? j.motion && !j.id.startsWith('study')
                  : filter === 3
                    ? j.topic >= 0
                    : filter === 4
                      ? j.trial !== undefined
                      : filter === 5
                        ? !!j.seasonal
                        : true,
            )
            .map((j) => (
              <button
                key={j.id}
                className={btn + ' block w-full text-left'}
                onClick={() => {
                  track(j.id);
                  scale(false);
                  close();
                  go((n) => n + 1);
                }}
              >
                {has(s, j.id) ? '✓ ' : '◇ '}
                {j.name} · {spots[j.spot].name}
                <br />
                {list(j.cost)} {list(j.gain) && ' → ' + list(j.gain)}
              </button>
            ))}
          {filter === 0 &&
            Object.entries(story)
              .filter(([id]) => has(s, id))
              .map(([id, line]) => <p key={id}>{line}</p>)}
        </>
      ) : (
        loc && (
          <>
            <h2 className="font-bold">{loc.name}</h2>
            {passage(s, panel) && (
              <button
                className={main}
                disabled={panel === 'dock' && storm(s)}
                onClick={travel}
              >
                {panel === 'dock' && storm(s)
                  ? t('Port closed', '台风封港')
                  : '→ ' + maps[portals[panel]]}
              </button>
            )}
            {avail
              .filter((j) => j.spot === panel)
              .map((j) => (
                <button
                  key={j.id}
                  className={btn + ' w-full text-left'}
                  disabled={!afford(s, j)}
                  onClick={() => choose(j)}
                >
                  {j.name} {j.topic >= 0 ? ' ∑' : ''}
                  <div className="text-xs">
                    {Object.entries(j.cost)
                      .map(
                        ([k, n]) => items[k] + ' ' + (s.bag[k] || 0) + '/' + n,
                      )
                      .join(' · ')}{' '}
                    {list(j.gain) && ' → ' + list(j.gain)}
                  </div>
                </button>
              ))}
          </>
        )
      )}
    </section>
  );
  const side = panel && !near;
  const guide = selected.name;
  const busy = !!action || destination !== null;
  const outdoors =
    !s.map && !busy && !panel && !comic && brush === null && !zoom;
  useEffect(() => {
    if (!outdoors) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const before = latest.current;
      const after = accumulate(before, season.season);
      if (after !== before) save(after);
    }, 6000);
    return () => clearInterval(id);
  }, [outdoors, season.season, save]);
  const availableFields = avail.filter((j) => j.seasonal);
  const urgent =
    availableFields.find((j) => j.id === focus) ||
    availableFields.sort(
      (a, b) =>
        coverAt(s, season.season, b.seasonal.zone % 5) -
        coverAt(s, season.season, a.seasonal.zone % 5),
    )[0];
  const mainJob = pathTo(mission?.[0], jobs, avail, s) || next;
  const depth = Math.max(...sites.map((_, i) => coverAt(s, season.season, i)));
  function guideTo(id: string) {
    track(id);
    go((n) => n + 1);
  }
  const fullName = large
    ? t('Leave full screen', '退出全屏')
    : t('Full screen', '全屏');
  const goalName = t('Walk to goal', '走向目标');
  return (
    <div
      ref={root}
      className={'isle-game isle-cinema ' + (large ? 'immersive' : '')}
      data-busy={busy}
      data-subtitles={true}
    >
      {comic && (
        <IslandIntro
          hero={s.style?.hero?.trim() || t('Kai', '岚')}
          captions
          finish={() => {
            read(false);
            save({ ...s, intro: true });
            say(subtitles.intro);
          }}
        />
      )}
      <div className={'isle-layout ' + (side ? 'reading' : '')}>
        <div className="isle-board">
          <IslandView
            s={s}
            season={season}
            walk={walk}
            hike={hike}
            edit={
              brush === null
                ? undefined
                : (x, y, valid) => {
                    const before = s.designs || [];
                    const after = place(before, brush, s.map, x, y);
                    if (brush < 0 && before.length === after.length)
                      return report(t('No decoration here', '这里没有摆件'));
                    if (brush >= 0 && before.length >= 150)
                      return report(
                        t('Decoration limit reached', '摆件已放满'),
                      );
                    if (brush >= 0 && (!valid || after === before))
                      return report(
                        t(
                          'Use open ground away from water, trees and markers.',
                          '请选空地，避开水面、树和路标。',
                        ),
                      );
                    remember([...history.slice(-19), before]);
                    save({ ...s, designs: after });
                    report('');
                  }
            }
            spots={spots}
            pins={pins}
            goal={goal}
            open={(id) => {
              if (id === 'beach' && !has(s, 'bottle')) say(subtitles.beach);
              if (
                id &&
                selected.spot === id &&
                selected.id === focus &&
                (selected.id.startsWith('study') ||
                  selected.id.startsWith('trial-') ||
                  (selected.id.startsWith('exp-') && afford(s, selected)))
              )
                choose(selected);
              show(id);
            }}
            paused={!!side || comic}
            current={near ? panel : ''}
            choices={near ? content : null}
            zoom={zoom}
            action={action}
            stations={stations}
            transition={destination !== null}
            settle={() => {
              if (action) {
                commit(action);
                animate(null);
              }
              if (destination !== null) {
                save({ ...s, map: destination });
                depart(null);
                report(maps[destination]);
              }
            }}
          />
          <div
            className="isle-hud"
            hidden={!!panel || busy || comic || brush !== null}
          >
            <div className="isle-clock">
              {weather(s.day, s.climate) === 2 ? (
                <Wind />
              ) : weather(s.day, s.climate) === 1 ? (
                <CloudRain />
              ) : s.turn >= 9 ? (
                <Moon />
              ) : (
                <Sun />
              )}
              <div title={sky[weather(s.day, s.climate)]}>
                {s.style?.name?.trim() && (
                  <small className="block truncate max-w-32">
                    {s.style.name}
                  </small>
                )}
                {t('Day', '天数')} {s.day} ·{' '}
                {String(6 + s.turn).padStart(2, '0')}:00
                <small className="block">
                  {dates(t)[season.season + 1]} · {subjects(t)[subject]}
                </small>
              </div>
            </div>
            <div className="isle-controls">
              {s.map < 2 && (
                <button
                  title={t('Decorate', '布置')}
                  onClick={() => show('design')}
                >
                  <Paintbrush />
                </button>
              )}
              <button
                title={t('Main quest', '主线任务')}
                onClick={() => show('quest')}
              >
                <Flag />
              </button>
              <button
                title={zoom ? t('Follow', '跟随') : t('Map', '全图')}
                onClick={() => scale(!zoom)}
              >
                {zoom ? <Navigation /> : <MapIcon />}
              </button>
              <button
                title={t('Settings', '设置')}
                onClick={() => {
                  close();
                  show('help');
                }}
              >
                <Settings />
              </button>
              <button title={fullName} onClick={toggleScreen}>
                {large ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
          {!comic && !busy && brush === null && !zoom && !panel && (
            <div className="isle-agenda">
              <aside
                className="isle-tasks"
                aria-label={t('Task board', '任务板')}
                data-mini={!!s.compactBoard}
              >
                <div className="flex items-center justify-between">
                  <button
                    aria-expanded={!s.compactBoard}
                    title={
                      s.compactBoard
                        ? t('Task board', '任务板')
                        : t('Collapse tasks', '收起任务板')
                    }
                    onClick={() =>
                      save({ ...s, compactBoard: !s.compactBoard })
                    }
                  >
                    {(s.compactBoard ? '＋ ' : '− ') +
                      t('Task board', '任务板')}{' '}
                    <span>
                      {route.filter(([id]) => has(s, id)).length}/{route.length}
                    </span>
                  </button>
                  {!s.map && !s.compactBoard && (
                    <button
                      aria-label={t('Walk to the summit', '前往坡顶')}
                      title={t('Walk to the summit', '前往坡顶')}
                      onClick={() => climb((n) => n + 1)}
                    >
                      <Mountain size={17} />
                    </button>
                  )}
                </div>
                {!s.compactBoard && (
                  <>
                    <button
                      className="isle-next"
                      title={t('Track main story', '回到主线')}
                      onClick={() => guideTo('')}
                    >
                      <span>
                        {mission
                          ? t('Main story', '主线')
                          : t('Next step', '下一步')}
                      </span>{' '}
                      {mainJob.name} ›
                    </button>
                    <button
                      className="isle-errands"
                      onClick={() => {
                        changeFilter(5);
                        show('journal');
                      }}
                    >
                      {fieldNames(t)[season.season]}{' '}
                      <progress
                        value={depth}
                        max={12}
                        aria-label={t('Accumulation', '堆积进度')}
                      />
                      <span>
                        {t('Seasonal errands', '四季支线')}{' '}
                        {availableFields.length}
                      </span>
                    </button>
                    {urgent && (
                      <button
                        className="isle-next"
                        onClick={() => guideTo(urgent.id)}
                      >
                        <span>{spots[urgent.spot].name}</span> {urgent.name} ›
                      </button>
                    )}
                  </>
                )}
              </aside>
              {!s.guideGone && s.day <= 2 && (
                <aside className="isle-guide" data-mini={fold}>
                  <button
                    className="isle-bird"
                    aria-label={
                      fold
                        ? t('Show guide', '展开小助手')
                        : t('Take me there', '带我去')
                    }
                    onClick={() => (fold ? foldGuide(false) : go(walk + 1))}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      shapeRendering="crispEdges"
                      aria-hidden="true"
                    >
                      <path
                        fill="var(--ink)"
                        d="M2 7h3V4h3V2h6v2h2v4h3v3h-3v4h-3v2H6v-2H3v-2H1V9h1z"
                      />
                      <path
                        fill="var(--paper)"
                        d="M7 5h7v5h1v4h-3v2H7v-2H5v-4h2z"
                      />
                      <path
                        fill="var(--island-sea)"
                        d="M5 7V5h2V3h6v2H9v3h-2v4H3V7z"
                      />
                      <path fill="var(--ink)" d="M12 6h2v2h-2z" />
                      <path fill="var(--honey)" d="M15 9h4v1h-4z" />
                      <path
                        fill="var(--island-red)"
                        d="M5 10h10v2H5v2H2v-2h3z"
                      />
                    </svg>
                  </button>
                  {!fold && (
                    <>
                      <button
                        className="text-left"
                        onClick={() => go(walk + 1)}
                      >
                        <strong>{t('Pip', '小羽')}</strong>
                        <br />
                        {selected.seasonal
                          ? spots[goal].name + ' · ' + selected.name
                          : selected.id === 'bottle'
                            ? t(
                                'Follow the shore to the bottle. Tap me to go there.',
                                '南岸有只漂流瓶。点我，带你去看看！',
                              )
                            : (goal !== selected.spot
                                ? t('Go through here first', '先从这里出发')
                                : !has(s, 'house')
                                  ? t(
                                      'Gather the materials for your cabin. Next up',
                                      '先备齐小屋的材料。下一步',
                                    )
                                  : t(
                                      'Look for the seven beacons. Next up',
                                      '一起去找信标。下一步',
                                    )) +
                              ' → ' +
                              spots[goal].name +
                              ' · ' +
                              selected.name}
                      </button>
                      <button
                        className="self-start px-1"
                        title={t('Hide guide', '收起小助手')}
                        onClick={() => foldGuide(true)}
                      >
                        ×
                      </button>
                    </>
                  )}
                </aside>
              )}
            </div>
          )}
          {brush !== null && (
            <div className="isle-edit">
              <p role="status">
                {result ||
                  (brush < 0
                    ? t('Remove an ornament', '收回摆件')
                    : names(t)[brush] +
                      ' · ' +
                      t(
                        'Tap a clear spot to place it. Walk to reach other areas.',
                        '点击空地摆放。可用方向键移动。',
                      ))}
              </p>
              <div>
                <button
                  className={btn}
                  onClick={() => {
                    paint(null);
                    show('design');
                    report('');
                  }}
                >
                  {t('Choose another', '更换摆件')}
                </button>
                <button
                  className={btn}
                  disabled={!history.length}
                  onClick={() => {
                    save({ ...s, designs: history.at(-1) });
                    remember(history.slice(0, -1));
                    report('');
                  }}
                >
                  {t('Undo edit', '撤销操作')}
                </button>
                <button
                  className={main}
                  onClick={() => {
                    paint(null);
                    report('');
                  }}
                >
                  {t('Done decorating', '结束布置')}
                </button>
              </div>
            </div>
          )}
          {!panel && !busy && !comic && brush === null && (
            <div className="isle-dock">
              {!side && result && (
                <div key={result} className="isle-loot" role="status">
                  {reward && <Sprite id={reward} />}
                  {result}
                </div>
              )}
              <button
                className="objective"
                aria-label={goalName}
                title={goalName}
                onClick={() => {
                  close();
                  go((n) => n + 1);
                }}
              >
                <Navigation />
                <span>{guide}</span>
              </button>
              <button
                aria-label={t('Math trails', '数学探索')}
                title={t('Math trails', '数学探索')}
                onClick={() => {
                  changeFilter(3);
                  show('journal');
                }}
              >
                ∑
              </button>
              <button
                title={t('Bag', '背包')}
                aria-pressed={panel === 'bag'}
                onClick={() => {
                  close();
                  if (panel !== 'bag') show('bag');
                }}
              >
                <Backpack />
              </button>
              <button
                title={t('Journal', '日志')}
                aria-pressed={panel === 'journal'}
                onClick={() => {
                  close();
                  changeFilter(1);
                  if (panel !== 'journal') show('journal');
                }}
              >
                <BookOpen />
              </button>
            </div>
          )}
          {busy && (
            <div className="isle-progress">
              <i
                key={action?.id}
                style={{ animationDuration: duration(action) + 'ms' }}
              />
            </div>
          )}
        </div>
        {side && content}
        {!side && !comic && caption && (
          <button
            className="isle-caption"
            aria-live="polite"
            onClick={() => say('')}
          >
            {caption} ›
          </button>
        )}
      </div>
      {error && <p>{t('Save failed', '存档失败')}</p>}
    </div>
  );
}

function FieldSkill({ task, win }: { task: Job; win: () => void }) {
  const { t } = useLanguage();
  const [tick, move] = useState(0),
    [miss, report] = useState(false);
  const hunt = task.id === 'hunt',
    axe = task.id === 'chop';
  useEffect(() => {
    let f = 0;
    const speed = hunt ? 590 : axe ? 480 : 660;
    function frame(now: number) {
      move(50 + 45 * Math.sin(now / speed));
      f = requestAnimationFrame(frame);
    }
    f = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(f);
  }, [axe, hunt]);
  const x = tick * 2.4;
  return (
    <>
      <p>
        {hunt
          ? t(
              'Track the prey. Catch in the gold zone.',
              '瞄准足迹，在金色区按下捕获。',
            )
          : axe
            ? t('Swing inside the gold zone.', '对准金色区挥斧。')
            : t(
                'Reel in when the float enters gold.',
                '鱼漂进入金色区时收线。',
              )}
      </p>
      <svg
        viewBox="0 0 240 82"
        className="w-full rounded-xl"
        shapeRendering="crispEdges"
      >
        <rect
          width="240"
          height="82"
          fill={hunt || axe ? 'var(--island-pine)' : 'var(--island-sea)'}
        />
        {hunt || axe ? (
          <>
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                fill="var(--island-leaf)"
                d={`M${i * 22} ${(i % 3) * 8}l-14 36h28z`}
              />
            ))}
            <path fill="var(--island-leaf)" d="M0 52H240V82H0Z" />
          </>
        ) : (
          Array.from({ length: 28 }, (_, i) => (
            <rect
              key={i}
              x={(i * 47) % 240}
              y={(i * 17) % 80}
              width={3 + (i % 9)}
              height={1}
              fill="var(--island-foam)"
            />
          ))
        )}
        <rect
          x="74"
          width="92"
          height="82"
          fill="var(--island-gold)"
          opacity=".35"
        />
        <path
          d="M74 0V82M166 0V82"
          stroke="var(--island-gold)"
          strokeWidth="2"
        />
        {hunt ? (
          <g
            transform={`translate(${x},${51 - Math.abs(Math.sin(x / 12)) * 8})`}
            fill="var(--island-foam)"
          >
            <path d="M-11 0V-7H-7V-11H3V-22H6V-14H10V-22H13V-6H8V0Z" />
            <rect
              x="9"
              y="-11"
              width="2"
              height="2"
              fill="var(--island-pine)"
            />
          </g>
        ) : axe ? (
          <>
            <path d="M20 42h200v25H20z" fill="var(--island-bark)" />
            <path d="M23 47H218M33 57H180" stroke="var(--island-gold)" />
            <g transform={`translate(${x} 40)`}>
              <path
                d="M0 0L-14 -30"
                stroke="var(--island-bark)"
                strokeWidth="5"
              />
              <path
                d="M-8 -19L6 -28L13 -15L-4 -12Z"
                fill="var(--island-foam)"
              />
            </g>
          </>
        ) : (
          <>
            <path
              d={`M2 2Q${x} 10 ${x} 41`}
              fill="none"
              stroke="var(--island-foam)"
            />
            <rect
              x={x - 3}
              y="32"
              width="7"
              height="14"
              fill="var(--island-foam)"
            />
            <rect
              x={x - 3}
              y="32"
              width="7"
              height="7"
              fill="var(--island-red)"
            />
            <path
              transform={`translate(${x} 58)`}
              d="M-10 0L-4 -5H5L9 -1L15 -6V6L9 1L5 5H-4Z"
              fill="var(--island-gold)"
            />
          </>
        )}
      </svg>
      <button
        className={main + ' w-full'}
        onClick={() => (Math.abs(tick - 50) <= 19 ? win() : report(true))}
      >
        {hunt
          ? t('Catch', '捕获')
          : axe
            ? t('Swing', '挥斧')
            : t('Reel in', '收线')}
      </button>
      {miss && <p>{t('Missed, try again', '错过了，再试一次')}</p>}
    </>
  );
}

type Slot = {
  key: string;
  pool: number[];
  level: number;
  day: number;
  name: string;
  hero: string;
  lights: number;
  at: number;
};
// Saves made before the title screen kept no time; list them after dated ones.
function readSlots(): Slot[] {
  const saved = new Map<string, Slot>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const id = localStorage.key(i);
      if (!/^infinity-shore-v[34]-[0-9-]+$/.test(id)) continue;
      try {
        const file = JSON.parse(localStorage.getItem(id));
        const arr: number[] = file?.subjects?.length
          ? [...new Set<number>(file.subjects)].sort()
          : [+id.split('-')[3]];
        const difficulty = file.difficulty ?? 1;
        if (
          !Array.isArray(file.done) ||
          !file.bag ||
          !arr.every((x) => Number.isInteger(x) && x >= 0 && x < 6) ||
          ![0, 1, 2].includes(difficulty)
        )
          continue;
        const k = arr.join('-') + '-' + difficulty;
        if (!saved.has(k) || id.includes('-v4-'))
          saved.set(k, {
            key: k,
            pool: arr,
            level: difficulty,
            day: file.day,
            name: file.style?.name?.trim() || '',
            hero: file.style?.hero?.trim() || '',
            lights: chapters((e) => e).filter(([c]) => file.done.includes(c))
              .length,
            at: file.at || 0,
          });
      } catch {
        continue;
      }
    }
  } catch {
    /* storage disabled */
  }
  return [...saved.values()].sort((a, b) => b.at - a.at);
}

export function IslandStart() {
  const { t, language, setLanguage, locale } = useLanguage();
  const [pool, select] = useState<number[]>([0]),
    [level, choose] = useState(1),
    [playing, play] = useState(false),
    [step, goTo] = useState<'title' | 'subjects' | 'level' | 'saves'>('title');
  const config = pool.join('-') + '-' + level;
  const key = 'infinity-shore-v4-' + config;
  const slots = useMemo(() => (playing ? [] : readSlots()), [playing]);
  const active = slots.find((x) => x.key === config);
  const recent = slots[0];
  const total = chapters(t).length;
  const blurbs = [
    t('Functions, exponents, trigonometry', '函数、指数、三角'),
    t('Derivatives and integrals (AP AB)', '导数与积分（AP AB）'),
    t(
      'Series, vectors, parametric curves (AP BC)',
      '级数、向量、参数方程（AP BC）',
    ),
    t('Equations, sequences, quadratics', '方程、数列、二次函数'),
    t('Area, Pythagoras, perimeter', '面积、勾股定理、周长'),
    t('Mean, median, probability', '平均数、中位数、概率'),
  ];
  const tiers: [string, string][] = [
    [
      t(
        'Small numbers, and a hint opens with every question.',
        '数字较小，每道题自动打开提示。',
      ),
      '2·2³ = ?',
    ],
    [
      t(
        'The full range of numbers; open a hint when you need one.',
        '完整的数字范围，需要时再看提示。',
      ),
      '2·2⁷ = ?',
    ],
    [
      t(
        'Work out u first, then put it into a second formula.',
        '先算出 u，再代入第二个式子。',
      ),
      '2·2⁴ = u, 3u + 2 = ?',
    ],
  ];
  function open(slot: Slot) {
    select(slot.pool);
    choose(slot.level);
    play(true);
  }
  function summary(slot: Slot) {
    return (
      slot.pool.map((i) => subjects(t)[i]).join(' + ') +
      ' · ' +
      levels(t)[slot.level]
    );
  }
  function progress(slot: Slot) {
    return (
      t('Day', '第') +
      ' ' +
      slot.day +
      t('', ' 天') +
      ' · ' +
      t('Story', '主线') +
      ' ' +
      slot.lights +
      '/' +
      total
    );
  }
  if (playing)
    return (
      <main className="mx-auto max-w-6xl p-3 sm:px-6">
        <Island
          key={key}
          course={pool[0]}
          setup={pool}
          rank={level}
          slot={key}
          back={() => {
            goTo('title');
            play(false);
          }}
        />
      </main>
    );
  return (
    <section
      className="isle-game isle-cinema isle-title"
      aria-label={t('Infinity Island', '无穷岛')}
      data-step={step}
    >
      <div className="isle-title-bg" aria-hidden="true">
        <IslandCover live />
      </div>
      <div className="isle-title-top">
        <button
          onClick={() => setLanguage(language === 'zh' ? 'en' : 'zh')}
          lang={language === 'zh' ? 'en' : 'zh-CN'}
        >
          {language === 'zh' ? 'English' : '中文'}
        </button>
      </div>
      {step === 'title' ? (
        <div className="isle-title-menu">
          <p className="isle-kicker">Seven lights home</p>
          <h1>{t('Infinity Island', '无穷岛')}</h1>
          <p className="isle-hook">
            {t(
              'A bottle washes ashore. Build a cabin, light seven beacons and bring the keeper home.',
              '一只漂流瓶冲上岸。盖小屋、点亮七盏信标，接守塔人回家。',
            )}
          </p>
          <nav className="isle-menu">
            {recent && (
              <button className="main" onClick={() => open(recent)}>
                {t('Continue', '继续旅程')}
                <small>
                  {progress(recent)}
                  <br />
                  {summary(recent)}
                </small>
              </button>
            )}
            <button
              className={recent ? '' : 'main'}
              onClick={() => goTo('subjects')}
            >
              {t('New journey', '新的旅程')}
              <small>
                {t('Choose subjects and difficulty', '选科目和难度')}
              </small>
            </button>
            {slots.length > 1 && (
              <button className="ghost" onClick={() => goTo('saves')}>
                {t('All saves', '全部存档')}
                <small>{slots.length}</small>
              </button>
            )}
          </nav>
          <Link className="isle-leave" to="/">
            ← {t('Back to O2I', '返回 O2I 网站')}
          </Link>
        </div>
      ) : (
        <div className="isle-setup-wrap">
          <div className="isle-setup">
            <button
              className="isle-back"
              onClick={() => goTo(step === 'level' ? 'subjects' : 'title')}
            >
              ← {t('Back', '返回')}
            </button>
            {step === 'saves' ? (
              <>
                <h2>{t('All saves', '全部存档')}</h2>
                <div className="isle-saves">
                  {slots.map((slot) => (
                    <button key={slot.key} onClick={() => open(slot)}>
                      <strong>
                        {slot.name || t('Infinity Island', '无穷岛')}
                        {slot.hero && ' · ' + slot.hero}
                      </strong>
                      <span>{progress(slot)}</span>
                      <span>{summary(slot)}</span>
                      {slot.at > 0 && (
                        <small>
                          {t('Last played', '上次游玩')}{' '}
                          {new Date(slot.at).toLocaleDateString(locale)}
                        </small>
                      )}
                    </button>
                  ))}
                </div>
              </>
            ) : step === 'subjects' ? (
              <>
                <p className="isle-step">
                  {t('Step 1 of 2', '第 1 步，共 2 步')}
                </p>
                <h2>{t('What are you studying?', '你在学什么？')}</h2>
                <p>
                  {t(
                    'Pick one or more. Questions rotate through the subjects you choose.',
                    '可以多选，题目会在选中的科目之间轮换。',
                  )}
                </p>
                <div className="isle-cards">
                  {subjects(t).map((name, i) => (
                    <button
                      key={i}
                      aria-pressed={pool.includes(i)}
                      onClick={() =>
                        select(
                          pool.includes(i)
                            ? pool.length > 1
                              ? pool.filter((x) => x !== i)
                              : pool
                            : [...pool, i].sort(),
                        )
                      }
                    >
                      <strong>{name}</strong>
                      <span>{blurbs[i]}</span>
                    </button>
                  ))}
                </div>
                <button className="isle-confirm" onClick={() => goTo('level')}>
                  {t('Next: difficulty', '下一步：选难度')} →
                </button>
              </>
            ) : (
              <>
                <p className="isle-step">
                  {t('Step 2 of 2', '第 2 步，共 2 步')}
                </p>
                <h2>{t('How hard should it be?', '选择难度')}</h2>
                <div className="isle-cards" data-wide>
                  {levels(t).map((name, i) => (
                    <button
                      key={i}
                      aria-pressed={level === i}
                      onClick={() => choose(i)}
                    >
                      <strong>{name}</strong>
                      <span>{tiers[i][0]}</span>
                      <code>
                        {t('e.g. ', '例：')}
                        {tiers[i][1]}
                      </code>
                    </button>
                  ))}
                </div>
                <p className="isle-fine">
                  {pool.map((i) => subjects(t)[i]).join(' + ')} ·{' '}
                  {levels(t)[level]}
                  {t('. ', '。')}
                  {active
                    ? t(
                        'You already have a save with this mix; it will continue from where you left off.',
                        '这个组合已有存档，会从上次的进度继续。',
                      )
                    : t(
                        'Subjects and difficulty stay fixed for this save.',
                        '科目和难度会随这份存档固定。',
                      )}
                </p>
                <button className="isle-confirm" onClick={() => play(true)}>
                  {active
                    ? t('Continue this save', '继续这份存档') +
                      ' · ' +
                      progress(active)
                    : t('Start the journey', '开始旅程')}{' '}
                  →
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
