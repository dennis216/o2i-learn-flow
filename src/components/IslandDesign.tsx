import { YARD_LABEL } from './islandYard';
import { OCCLUSION_KEYS, occlusionPrefs, toStyle } from './islandOcclusion';
import { still, type Facing } from './islandWalker';
import { SoundSliders } from './IslandSound';
import { useEffect, useRef, useState } from 'react';
import type { IslandStyle } from '@/lib/island';
import { stamp, names } from '@/lib/islandDecor';
import { actor } from './islandPixels';
import { useLanguage } from '@/contexts/LanguageContext';
const colors = [12, 20, 11, 25, 23, 15];
function Icon({
  id,
  style,
  angle = 0,
}: {
  id?: number;
  style?: IslandStyle;
  angle?: number;
}) {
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
      const face: Facing = (['down', 'side', 'up', 'side'] as const)[angle];
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const animate = () => {
        const seconds = performance.now() / 1000;
        c.clearRect(0, 0, 32, 32);
        c.save();
        c.translate(16, 27);
        c.scale(angle === 3 ? -1 : 1, 1);
        actor(paint, undefined, 0, 0, false, false, style, {
          ...still,
          face,
          seconds,
          reduced,
          step: reduced
            ? -1
            : Math.floor(seconds * [7, 10, 14][style.speed ?? 1]) % 8,
        });
        c.restore();
      };
      animate();
      if (!reduced) {
        const timer = window.setInterval(animate, 65);
        return () => window.clearInterval(timer);
      }
    } else stamp(paint, id, 16, 26, 3);
  }, [id, style, angle]);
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
  const [angle, turn] = useState(0);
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
    ['necker', t('Scarf', '围巾'), 20],
    ['hair', t('Hair', '头发'), 12],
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
    ['route', t('Dotted walking path', '行走路线虚线')],
    ['smooth', t('Soft camera follow', '平滑跟随镜头')],
    ['pack', t('Wear satchel', '背上挎包')],
    ['idle', t('Idle gestures', '待机小动作')],
    ['tracks', t('Footprints', '脚印')],
    ['wildlife', t('Wild visitors', '野生小动物')],
    ['shadows', t('Cast shadows', '投影')],
    ['waves', t('Animated surf', '海浪动画')],
    ['lightCycle', t('Changing daylight', '日照变化')],
    ['showName', t('Show name', '显示名字')],
    ['particles', t('Show particles', '飘雪与落叶')],
    ['follow', t('Follow me after rescue', '获救后让澄跟随')],
    ['hints', t('Nearby markers', '附近的互动标记')],
    ['zoomFx', t('Zoom during actions', '动作特写')],
    ['kitHouses', t('New building art', '新版建筑画法（关闭 = 旧版）')],
  ] as const;
  const occ = occlusionPrefs(style);
  const setOcc = (v: Partial<typeof occ>) =>
    save({ ...style, ...toStyle({ ...occ, ...v }) });
  return (
    <div className="isle-style">
      <div className="flex items-center gap-3">
        <button
          className="isle-outfit"
          aria-label={t('Turn around', '转身预览')}
          title={t('Turn around', '转身预览')}
          onClick={() => turn((angle + 1) % 4)}
        >
          <Icon style={style} angle={angle} />↻
        </button>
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
          {(key === 'hair' || key === 'necker') && (
            <button
              title={t('Original color', '原色')}
              aria-pressed={style[key] === undefined}
              onClick={() => save({ ...style, [key]: undefined })}
            >
              ↺
            </button>
          )}
          {colors.map((n, i) => (
            <button
              key={n}
              className={'ink-' + n}
              aria-pressed={
                (style[key] ??
                  (key === 'hair' ? 0 : key === 'necker' ? 19 : d)) === n
              }
              title={label + ' · ' + swatches[i]}
              onClick={() =>
                save({
                  ...style,
                  [key]:
                    style[key] === n && (key === 'hair' || key === 'necker')
                      ? undefined
                      : n,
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
      {/* Art experiments and their fine controls are for the local dev
          build only; players get a single see-through switch. */}
      {!import.meta.env.DEV && (
        <label className="block">
          <input
            type="checkbox"
            checked={occ.on}
            onChange={(e) => setOcc({ on: e.target.checked })}
          />{' '}
          {t('See through buildings and trees', '透视遮挡角色的建筑和树')}
        </label>
      )}
      {import.meta.env.DEV && (
        <>
          <p className="isle-dev-note">
            {t('Dev build only: art experiments', '仅本地开发版可见：美术实验')}
          </p>
          <label className="flex items-center justify-between">
            {t('Yard art sample', '庭院美术样板')}
            <select
              className="isle-action"
              value={style.yardSample ?? 'off'}
              onChange={(e) =>
                save({
                  ...style,
                  yardSample: e.target.value as 'off' | 'A' | 'B' | 'C' | 'S',
                })
              }
            >
              <option value="off">
                {t('Off (current map)', '关闭（现有地图）')}
              </option>
              <option value="S">
                {t(
                  'S · Farm ground (round 6.2)',
                  'S · 农场地面样板（第6.2轮）',
                )}
              </option>
              {(['A', 'B', 'C'] as const).map((k) => (
                <option key={k} value={k}>
                  {k} · {t(YARD_LABEL[k][0], YARD_LABEL[k][1])}
                </option>
              ))}
            </select>
          </label>
          {style.yardSample === 'S' && (
            <>
              <label className="flex items-center justify-between">
                {t('Sample round', '样板版本')}
                <select
                  className="isle-action"
                  value={style.yardRev ?? '6.2'}
                  onChange={(e) =>
                    save({
                      ...style,
                      yardRev: e.target.value as '6.1' | '6.2',
                    })
                  }
                >
                  <option value="6.2">{t('Round 6.2', '第6.2轮')}</option>
                  <option value="6.1">
                    {t('Round 6.1 (kept)', '第6.1轮（保留对照）')}
                  </option>
                </select>
              </label>
              <label className="flex items-center justify-between">
                {t('Road layout', '道路布局')}
                <select
                  className="isle-action"
                  value={style.yardLayout ?? 'B'}
                  onChange={(e) =>
                    save({
                      ...style,
                      yardLayout: e.target.value as 'A' | 'B',
                    })
                  }
                >
                  <option value="A">
                    {t('A · Tidied roads', 'A · 原路线优化')}
                  </option>
                  <option value="B">
                    {t('B · Open yard', 'B · 开阔泥土庭院')}
                  </option>
                </select>
              </label>
              <label className="flex items-center justify-between">
                {t('Paving', '门前铺装')}
                <select
                  className="isle-action"
                  value={style.yardPaving ?? 'stone'}
                  onChange={(e) =>
                    save({
                      ...style,
                      yardPaving: e.target.value as
                        | 'stone'
                        | 'brick'
                        | 'gravel',
                    })
                  }
                >
                  <option value="stone">{t('Flagstones', '不规则石板')}</option>
                  <option value="brick">
                    {t('Square pavers', '方形石砖')}
                  </option>
                  <option value="gravel">
                    {t('Gravel path', '碎石泥土小径')}
                  </option>
                </select>
              </label>
              <label className="flex items-center justify-between">
                {t('Colour test (summer)', '色彩测试（夏季）')}
                <select
                  className="isle-action"
                  value={style.colorScheme ?? 'off'}
                  onChange={(e) =>
                    save({
                      ...style,
                      colorScheme: e.target.value as
                        | 'off'
                        | 'A'
                        | 'B'
                        | 'C'
                        | 'B2',
                    })
                  }
                >
                  <option value="off">{t('Off', '关闭（现有色彩）')}</option>
                  <option value="A">
                    {t('A · Current, refined', 'A · 当前色彩优化')}
                  </option>
                  <option value="B">
                    {t('B · Farm-game reference', 'B · 星露谷视觉原型')}
                  </option>
                  <option value="C">
                    {t('C · Natural warm', 'C · 自然暖色')}
                  </option>
                  <option value="B2">
                    {t('B2 · Reference, refined', 'B2 · 星露谷原型精修')}
                  </option>
                </select>
              </label>
            </>
          )}
          <fieldset className="isle-occlusion">
            <legend>
              {t('See-through (behind things)', '遮挡透视（点阵溶解）')}
            </legend>
            <label className="block">
              <input
                type="checkbox"
                checked={occ.on}
                onChange={(e) => setOcc({ on: e.target.checked })}
              />{' '}
              {t(
                'On (off = outline only, the old way)',
                '开启（关闭时只显示人物轮廓，即旧做法）',
              )}
            </label>
            <label className="flex items-center justify-between">
              {t('Mode', '模式')}
              <select
                className="isle-action"
                value={occ.mode}
                onChange={(e) =>
                  setOcc({
                    mode: e.target.value as
                      | 'dither'
                      | 'fade'
                      | 'dither-outline',
                  })
                }
              >
                <option value="dither">{t('Pixel dither', '点阵溶解')}</option>
                <option value="dither-outline">
                  {t('Dither + faint outline', '点阵溶解 + 轻微人物轮廓')}
                </option>
                <option value="fade">
                  {t('Plain local fade', '传统局部透明')}
                </option>
              </select>
            </label>
            {(
              [
                ['dot', t('Dot size', '点阵大小'), 1, 3, 1, ''],
                ['radius', t('Radius', '透明半径'), 6, 40, 1, 'px'],
                [
                  'max',
                  t('Most see-through', '最大透明程度'),
                  0.2,
                  1,
                  0.05,
                  '%',
                ],
                ['edge', t('Soft edge', '边缘过渡'), 0.1, 1, 0.05, '%'],
                ['speedIn', t('Fade in speed', '淡入速度'), 1, 20, 1, '/s'],
                ['speedOut', t('Fade out speed', '淡出速度'), 1, 20, 1, '/s'],
                ['tint', t('Behind shade', '后方暗化'), 0, 0.6, 0.05, '%'],
              ] as const
            ).map(([key, label, lo, hi, step, unit]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-2"
              >
                {label}
                <input
                  type="range"
                  min={lo}
                  max={hi}
                  step={step}
                  value={occ[key]}
                  onChange={(e) => setOcc({ [key]: +e.target.value })}
                />
                <span className="w-12 text-right">
                  {unit === '%'
                    ? Math.round(occ[key] * 100) + '%'
                    : occ[key] + unit}
                </span>
              </label>
            ))}
            <label className="block">
              <input
                type="checkbox"
                checked={occ.pets}
                onChange={(e) => setOcc({ pets: e.target.checked })}
              />{' '}
              {t('Also for companion and pet', '同伴与宠物也透视')}
            </label>
            <button
              className="isle-action"
              onClick={() => {
                const next: Record<string, unknown> = { ...style };
                for (const k of OCCLUSION_KEYS) delete next[k];
                save(next as typeof style);
              }}
            >
              {t('Reset', '恢复默认')}
            </button>
          </fieldset>
          <label className="flex items-center justify-between">
            {t('Farmhouse design', '农舍方案')}
            <select
              className="isle-action"
              value={style.houseScheme ?? 'A'}
              onChange={(e) =>
                save({
                  ...style,
                  houseScheme: e.target.value as 'A' | 'B' | 'C' | 'D' | 'kit',
                })
              }
            >
              <option value="A">
                {t('A · Cross gables', 'A · 交叉山墙小屋')}
              </option>
              <option value="B">
                {t('B · Gable-front cabin', 'B · 山墙朝前木屋')}
              </option>
              <option value="C">
                {t('C · Stone and timber', 'C · 石木四坡屋')}
              </option>
              <option value="D">
                {t('D · Broad eaves (round 5)', 'D · 宽檐农舍（第5轮）')}
              </option>
              <option value="kit">
                {t('Previous version', '上一版（对比用）')}
              </option>
            </select>
          </label>
        </>
      )}
      <SoundSliders />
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
            padWidth: style.padWidth,
            padHeight: style.padHeight,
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
