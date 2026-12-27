// Farm menus: the seed stand by the field and the shipping bin by the
// farmhouse, plus the little item icons the toolbar and menus share.
import { useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  catalogue,
  FERTILIZERS,
  binValue,
  price,
  ship,
  give,
  farmName,
  type Farm,
} from '@/lib/islandFarm';
import { farmItem, tool, type Tool } from './islandCrops';

/** A farm item or tool drawn at 2x into a 24 px canvas. */
export function FarmSprite({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current,
      c = el.getContext('2d'),
      pal = getComputedStyle(el)
        .getPropertyValue('--island-colors')
        .trim()
        .split(/\s+/);
    c.clearRect(0, 0, 12, 12);
    const r = (x: number, y: number, w: number, h: number, n: number) => {
      c.fillStyle = pal[n];
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    if (id === 'hoe' || id === 'can' || id === 'scythe')
      tool(r, id as Tool, 1, 1);
    else farmItem(r, id, 1, 1);
  }, [id]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={12}
      height={12}
      className="isle-sprite isle-farm-sprite"
    />
  );
}

const SCARECROW_PRICE = 5;

export function SeedShop({
  farm,
  gold,
  season,
  buy,
}: {
  farm: Farm;
  gold: number;
  season: number;
  buy: (farm: Farm, cost: number) => void;
}) {
  const { t } = useLanguage();
  const seeds = catalogue(season);
  const row = (id: string, cost: number, note: string) => (
    <li key={id} className="isle-shop-row">
      <FarmSprite id={id} />
      <span>
        <b>{farmName(id, t)}</b>
        <small>{note}</small>
      </span>
      <span className="isle-price">{cost}</span>
      {[1, 5].map((n) => (
        <button
          key={n}
          className="isle-action"
          disabled={gold < cost * n}
          onClick={() => buy(give(farm, id, n), cost * n)}
        >
          ×{n}
        </button>
      ))}
    </li>
  );
  const seasonName = [
    t('spring', '春季'),
    t('summer', '夏季'),
    t('autumn', '秋季'),
    t('winter', '冬季'),
  ];
  return (
    <>
      <h2>{t('Seed stand', '种子摊')}</h2>
      <p className="isle-telemetry">
        {t('Coins', '金币')} · {gold}
      </p>
      {seeds.length ? (
        <ul className="isle-shop">
          {seeds.map((k) =>
            row(
              'seed:' + k.id,
              k.seed,
              t(
                k.stages.reduce((a, b) => a + b, 0) +
                  ' days' +
                  (k.regrow ? ', fruits again every ' + k.regrow : '') +
                  ' · sells for ' +
                  k.sell,
                k.stages.reduce((a, b) => a + b, 0) +
                  ' 天成熟' +
                  (k.regrow ? '，之后每 ' + k.regrow + ' 天再结果' : '') +
                  ' · 售价 ' +
                  k.sell,
              ),
            ),
          )}
        </ul>
      ) : (
        <p>
          {t(
            'Nothing grows outdoors in winter. Come back in spring.',
            '冬天露天种不了作物，春天再来吧。',
          )}
        </p>
      )}
      <h3>{t('Fertilizer and tools', '肥料和用品')}</h3>
      <ul className="isle-shop">
        {FERTILIZERS.map((f) =>
          row(
            'fert:' + f.id,
            f.price,
            f.quality
              ? t(
                  'Better chance of silver and gold crops',
                  '更容易收获银星、金星作物',
                )
              : f.speed
                ? t(
                    'Grows ' +
                      Math.round(f.speed * 100) +
                      '% faster; use before sowing',
                    '生长快 ' + Math.round(f.speed * 100) + '%，要在播种前施',
                  )
                : t(
                    'Soil may stay wet overnight',
                    '土壤有机会保持湿润到第二天',
                  ),
          ),
        )}
        {row(
          'scarecrow',
          SCARECROW_PRICE,
          t(
            'Keeps crows off crops within 8 tiles',
            '保护 8 格内的作物不被乌鸦吃',
          ),
        )}
      </ul>
      <p className="isle-telemetry">
        {t(
          'Sowing in ' +
            seasonName[season] +
            '. Crops wither when their season ends.',
          '现在是' + seasonName[season] + '。换季时不当季的作物会枯萎。',
        )}
      </p>
    </>
  );
}

export function ShippingBin({
  farm,
  put,
}: {
  farm: Farm;
  put: (farm: Farm) => void;
}) {
  const { t } = useLanguage();
  const goods = Object.entries(farm.items).filter(
    ([id, n]) => n > 0 && price(id) > 0,
  );
  const inBin = Object.entries(farm.bin).filter(([, n]) => n > 0);
  const all = goods.reduce((f, [id, n]) => ship(f, id, n), farm);
  return (
    <>
      <h2>{t('Shipping bin', '出货箱')}</h2>
      <p>
        {t(
          'Put crops in the bin; they are collected overnight and paid for in the morning.',
          '把作物放进出货箱，夜里会有人来收，第二天早上付钱。',
        )}
      </p>
      {goods.length ? (
        <>
          <ul className="isle-shop">
            {goods.map(([id, n]) => (
              <li key={id} className="isle-shop-row">
                <FarmSprite id={id} />
                <span>
                  <b>{farmName(id, t)}</b>
                  <small>×{n}</small>
                </span>
                <span className="isle-price">{price(id)}</span>
                <button
                  className="isle-action"
                  onClick={() => put(ship(farm, id, 1))}
                >
                  {t('Put 1', '放 1 个')}
                </button>
                <button
                  className="isle-action"
                  onClick={() => put(ship(farm, id, n))}
                >
                  {t('All', '全部')}
                </button>
              </li>
            ))}
          </ul>
          <button className="isle-action important" onClick={() => put(all)}>
            {t('Ship everything', '全部出货')} ·{' '}
            {binValue(all) - binValue(farm)}
          </button>
        </>
      ) : (
        <p className="isle-telemetry">
          {t('No crops to ship yet.', '还没有可出货的作物。')}
        </p>
      )}
      {inBin.length > 0 && (
        <p className="isle-telemetry">
          {t('In the bin', '箱子里')} ·{' '}
          {inBin.map(([id, n]) => farmName(id, t) + ' ×' + n).join('，')} ·{' '}
          {t('worth', '价值')} {binValue(farm)}
        </p>
      )}
    </>
  );
}
