import { useEffect, useRef, useState } from 'react';
import type { IslandStyle } from '@/lib/island';
import { stamp, names } from '@/lib/islandDecor';
import { actor } from './islandPixels';
import { useLanguage } from '@/contexts/LanguageContext';
const colors = [12, 20, 11, 25, 23, 15];
function Icon({ id, style }: { id?: number; style?: IslandStyle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current,
      c = el.getContext('2d');
    const pal = getComputedStyle(el)
      .getPropertyValue('--island-colors')
      .trim()
      .split(/\s+/);
    const paint = (x: number, y: number, w: number, h: number, n: number) => {
      c.fillStyle = pal[n];
      c.fillRect(x, y, w, h);
    };
    c.clearRect(0, 0, 32, 32);
    if (style) {
      c.save();
      c.translate(16, 27);
      actor(paint, undefined, 0, 0, false, false, style);
      c.restore();
    } else stamp(paint, id, 16, 26, 3);
  }, [id, style]);
  return <canvas aria-hidden="true" width="32" height="32" ref={ref} />;
}
export function Wardrobe({
  style,
  save,
}: {
  style: IslandStyle;
  save: (v: IslandStyle) => void;
}) {
  const { t } = useLanguage();
  const swatches = [
    t('Golden', '金黄'),
    t('Ember', '橘红'),
    t('Marine', '海蓝'),
    t('Berry', '莓粉'),
    t('Iris', '鸢尾紫'),
    t('Ivory', '象牙白'),
  ];
  const options = [
    ['hat', t('Hat', '帽子'), 12],
    ['shirt', t('Jacket', '上衣'), 20],
    ['roof', t('Cabin roof', '屋顶'), 20],
    ['rug', t('Cabin rug', '地毯'), 20],
    ['pointer', t('Destination arrow', '指路箭头'), 12],
  ] as const;
  const modes = [
    [
      'speed',
      t('Walking speed', '步速'),
      [t('Stroll', '散步'), t('Brisk', '快走'), t('Sprint', '奔跑')],
    ],
    [
      'view',
      t('Camera', '镜头'),
      [t('Close view', '近景'), t('Standard', '标准'), t('Wide view', '远景')],
    ],
  ] as const;
  const ticks = [
    ['showName', t('Show name', '显示名字')],
    ['particles', t('Show particles', '飘雪与落叶')],
    ['follow', t('Follow me after rescue', '获救后让澄跟随')],
    ['hints', t('Nearby markers', '附近的互动标记')],
    ['zoomFx', t('Zoom during actions', '动作特写')],
  ] as const;
  return (
    <div className="isle-style">
      <div className="flex items-center gap-3">
        <Icon style={style} />
        <label>
          {t('Island name', '岛名')}
          <input
            className="block isle-action w-full"
            value={style.name || ''}
            maxLength={16}
            placeholder={t('Infinity Island', '无穷岛')}
            onChange={(e) => save({ ...style, name: e.target.value })}
          />
        </label>
      </div>
      <label className="flex justify-between items-center">
        {t('Character name', '角色名')}
        <input
          className="isle-action max-w-48"
          maxLength={10}
          value={style.hero || ''}
          placeholder={t('Kai', '岚')}
          onChange={(e) => save({ ...style, hero: e.target.value })}
        />
      </label>
      <label className="block">
        <input
          type="checkbox"
          checked={!!style.wearHat}
          onChange={(e) => save({ ...style, wearHat: e.target.checked })}
        />{' '}
        {t('Wear a hat', '戴帽子')}
      </label>
      {options.map(([key, label, d]) => (
        <div key={key} className="isle-chips">
          <span>{label}</span>
          {colors.map((n, i) => (
            <button
              key={n}
              className={'ink-' + n}
              aria-pressed={(style[key] ?? d) === n}
              title={label + ' · ' + swatches[i]}
              onClick={() =>
                save({
                  ...style,
                  [key]: n,
                  ...(key === 'hat' ? { wearHat: true } : {}),
                })
              }
            />
          ))}
        </div>
      ))}
      {modes.map(([key, label, labels]) => (
        <label key={key} className="flex items-center justify-between">
          {label}
          <select
            className="isle-action"
            value={style[key] ?? 1}
            onChange={(e) => save({ ...style, [key]: +e.target.value })}
          >
            {labels.map((name, i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ))}
      {ticks.map(([key, label]) => (
        <label className="block" key={key}>
          <input
            type="checkbox"
            checked={style[key] !== false}
            onChange={(e) => save({ ...style, [key]: e.target.checked })}
          />{' '}
          {label}
        </label>
      ))}
      <button
        className="underline"
        onClick={() =>
          save({
            name: style.name,
            hero: style.hero,
            quizWidth: style.quizWidth,
            quizHeight: style.quizHeight,
          })
        }
      >
        {t('Reset appearance', '恢复默认外观')}
      </button>
    </div>
  );
}
export function Catalog({
  choose,
  count,
}: {
  choose: (id: number) => void;
  count: number;
}) {
  const { t } = useLanguage(),
    [category, set] = useState(0);
  const groups = [
    t('Forest', '林地'),
    t('Tide pools', '潮间带'),
    t('Garden', '花园'),
    t('Camp', '营地'),
    t('Pasture', '牧场'),
    t('Minerals', '矿物'),
    t('Sailing', '航海'),
    t('Science', '科学'),
    t('Wildlife', '生灵'),
    t('Interior', '室内'),
  ];
  return (
    <>
      <h2>
        {t('Decorate', '布置')} · {count}/150
      </h2>
      <div className="flex flex-wrap gap-1">
        {groups.map((g, i) => (
          <button
            className={'isle-action ' + (category === i ? 'important' : '')}
            key={i}
            aria-pressed={category === i}
            onClick={() => set(i)}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="isle-catalog">
        {names(t).map(
          (name, i) =>
            Math.floor(i / 10) === category && (
              <button key={i} onClick={() => choose(i)}>
                <Icon id={i} />
                {name}
              </button>
            ),
        )}
      </div>
      <button className="isle-action" onClick={() => choose(-1)}>
        {t('Remove an ornament', '收回摆件')}
      </button>
      <small className="block">
        {t(
          'Decorations stay on this device. The limit is 150.',
          '摆件保存在此设备，最多放置 150 件。',
        )}
      </small>
    </>
  );
}
