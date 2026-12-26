import { useState } from 'react';
import { cue } from './islandAudio';
import { useLanguage } from '@/contexts/LanguageContext';

export default function IslandIntro({
  finish,
  hero,
  progress = 0,
  bookmark,
}: {
  hero: string;
  progress?: number;
  bookmark?: (v: number) => void;
  finish: () => void;
}) {
  const { t } = useLanguage();
  const [step, advance] = useState(progress);
  const panels = [
    [0, 0, 50.2, 50],
    [50.2, 0, 49.8, 50],
    [0, 50, 33.15, 50],
    [33.15, 50, 30.8, 50],
    [63.95, 50, 36.05, 50],
  ];
  const lines = [
    t(
      'Seven lenses for the village. See the lighthouse?',
      '七枚透镜，送往灯塔村。看见塔了吗？',
    ),
    t(
      'Two flashes… Where’s the third? Hold on!',
      '只闪了两下……第三下呢？抓紧！',
    ),
    t(
      'The south shore! I can hear the village bell.',
      '是南岸！听，村里的钟还在响。',
    ),
    t('A bottle! The seal belongs to Ren!', '有个瓶子！是守塔人澄的印章！'),
    t(
      '“Stranded on East Reef. Light the seven beacons. Guide us home.”',
      '「我们困在东礁。请点亮七盏信标，带船队回家。」',
    ),
  ];
  const next = () => {
    if (step === 5) return finish();
    cue('page');
    advance(step + 1);
    bookmark?.(step + 1);
  };
  return (
    <section
      className="isle-prologue"
      aria-label={t('Seven lights home', '七盏灯的归途')}
    >
      <button
        className="isle-strip"
        onClick={next}
        aria-label={t('Color the next panel', '为下一格上色')}
      >
        {panels.map(([x, y, w, h], i) => (
          <span
            key={i}
            data-lit={step > i}
            data-current={Math.max(0, step - 1) === i}
            className="isle-cell"
          >
            <span
              className="isle-panel-art"
              style={{
                aspectRatio: (1.5 * w) / h,
                width: `max(100cqw, ${(150 * w) / h}cqh)`,
              }}
            >
              <img
                src="/games/island-ferry.png"
                alt=""
                style={{
                  width: 10000 / w + '%',
                  height: 10000 / h + '%',
                  left: (-100 * x) / w + '%',
                  top: (-100 * y) / h + '%',
                }}
              />
            </span>
            <span className="isle-bubble">
              {i === 0 && <b>{hero} · </b>}
              {lines[i]}
            </span>
          </span>
        ))}
      </button>
      <button className="isle-skip" onClick={finish}>
        {t('Skip prologue', '跳过序章')} »
      </button>
      <button className="isle-advance" onClick={next}>
        {step === 5 ? t('Go ashore', '登岛') : t('Next', '下一步')} →
      </button>
    </section>
  );
}
