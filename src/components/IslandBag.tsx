import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { has, type IslandSave, type Job } from '@/lib/island';
import { item } from './islandPixels';
export function Sprite({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current,
      c = el.getContext('2d'),
      pal = getComputedStyle(el)
        .getPropertyValue('--island-colors')
        .trim()
        .split(/\s+/);
    c.clearRect(0, 0, 16, 16);
    item(
      (x, y, w, h, n) => {
        c.fillStyle = pal[n];
        c.fillRect(x, y, w, h);
      },
      id,
      8,
      8,
    );
  }, [id]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={16}
      height={16}
      className="isle-sprite"
      data-item={id}
    />
  );
}
export default function IslandBag({
  s,
  items,
  jobs,
  story,
}: {
  s: IslandSave;
  items: Record<string, string>;
  jobs: Job[];
  story: Record<string, string>;
}) {
  const { t } = useLanguage();
  const [active, select] = useState(has(s, 'bottle') ? 'bottle' : '');
  const tools = jobs.filter(
    (j) =>
      ['axe', 'pick', 'rod', 'saw', 'hoe', 'can', 'hook'].includes(j.id) &&
      has(s, j.id),
  );
  const names = {
    ...items,
    ...Object.fromEntries(tools.map((j) => [j.id, j.name])),
  };
  const bag = { ...s.bag };
  if (has(s, 'bottle')) bag.bottle = 1;
  const slots = Object.keys(bag).filter((k) => bag[k] > 0);
  function grid(keys: string[]) {
    return (
      <div className="isle-slots">
        {keys.map((k) => (
          <button
            key={k}
            title={names[k]}
            aria-label={names[k]}
            aria-pressed={active === k}
            onClick={() => select(k)}
          >
            <Sprite id={k} />
            {bag[k] > 1 && <small>{bag[k]}</small>}
          </button>
        ))}
      </div>
    );
  }
  return (
    <>
      <h2>{t('Bag', '背包')}</h2>
      {!slots.length && <p>{t('No items yet', '背包还是空的')}</p>}
      {grid(slots)}
      {active && (
        <div className="isle-detail">
          <Sprite id={active} />
          <div>
            <b>{names[active]}</b>
            {active === 'bottle' && <p>{story.bottle}</p>}
          </div>
        </div>
      )}
      {tools.length > 0 && (
        <>
          <h3>{t('Tools', '工具')}</h3>
          {grid(tools.map((j) => j.id))}
        </>
      )}
      {['dog', 'cat', 'ren', 'goat'].map((k) => {
        const a = jobs.filter((j) => j.spot === k && has(s, j.id));
        return a.length ? (
          <div key={k}>
            {a.at(-1).name} {'♥'.repeat(a.length)}
          </div>
        ) : null;
      })}
    </>
  );
}
