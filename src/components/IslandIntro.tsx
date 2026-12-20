import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function IslandIntro({
  finish,
  captions,
  hero,
}: {
  hero: string;
  finish: () => void;
  captions: boolean;
}) {
  const { t } = useLanguage();
  const [panel, set] = useState(0);
  const [auto, play] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [loaded, ready] = useState(false);
  useEffect(() => {
    if (!loaded || !auto || panel === 2) return;
    const id = setTimeout(() => set(panel + 1), 4200);
    return () => clearTimeout(id);
  }, [auto, panel, loaded]);
  const lines = [
    [
      t('Midnight', '午夜'),
      t(
        'The lighthouse missed a beat. Then it went dark.',
        '灯塔漏闪了一次。接着，整片海岸都暗了。',
      ),
    ],
    [
      t('Before dawn', '破晓前'),
      t(
        'The tide carried one last message past the reef.',
        '礁石挡住了船，却没能挡住一只漂流瓶。',
      ),
    ],
    [
      t('South shore', '南岸'),
      t(
        '“Light the seven beacons. I’ll be waiting on the east reef.” — Ren',
        '「点亮七座信标。我在东礁等你。」——澄',
      ),
    ],
  ];
  return (
    <section
      className="isle-prologue"
      aria-label={t('Seven lights home', '七盏灯的归途')}
    >
      <div className="isle-issue">
        <div className="isle-strips" data-frame={panel}>
          <img
            src="/games/island-prologue.jpg"
            alt={t(
              'Lightning strikes the lighthouse. A courier finds a bottle in the surf.',
              '雷电击中灯塔，送信人在浪花中找到一只漂流瓶。',
            )}
            onLoad={() => ready(true)}
            onError={() => ready(true)}
          />
          <i />
          <i />
          {panel === 2 && <b>{hero}</b>}
        </div>
        <div className="isle-margins">
          <header>
            <span>01</span>
            <h1>{t('Seven lights home', '七盏灯的归途')}</h1>
          </header>
          <div className="isle-lines">
            {lines.map(([title, line], i) => (
              <button
                key={i}
                aria-pressed={i === panel}
                onClick={() => {
                  play(false);
                  set(i);
                }}
              >
                <strong>
                  0{i + 1} · {title}
                </strong>
                {captions && <span>{line}</span>}
              </button>
            ))}
          </div>
          <div className="isle-turn">
            {panel < 2 ? (
              <button onClick={() => play(!auto)}>
                {auto ? t('Pause', '暂停') : t('Play panels', '自动播放')}
              </button>
            ) : (
              <button
                onClick={() => {
                  set(0);
                  play(true);
                }}
              >
                {t('Replay prologue', '重看序章')}
              </button>
            )}
            {panel < 2 && (
              <button onClick={finish}>{t('Skip intro', '跳过序章')}</button>
            )}
            <button
              className="isle-action"
              onClick={() => (panel === 2 ? finish() : set(panel + 1))}
            >
              {panel === 2
                ? t('Begin journey', '开始旅程')
                : t('Next panel', '下一格')}{' '}
              →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
