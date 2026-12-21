import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  cue,
  enableIslandSound,
  onSound,
  setSound,
  soundSettings,
} from './islandAudio';

function useSound() {
  return useSyncExternalStore(onSound, soundSettings, soundSettings);
}

/** One-tap mute for the HUD and the title screen. */
export function SoundToggle({ className }: { className?: string }) {
  const { t } = useLanguage();
  const { muted } = useSound();
  const label = muted ? t('Sound off', '声音已关') : t('Sound on', '声音已开');
  return (
    <button
      className={className}
      title={label}
      aria-label={label}
      onClick={() => {
        enableIslandSound();
        setSound({ muted: !muted });
        if (muted) cue('pick');
      }}
    >
      {muted ? <VolumeX /> : <Volume2 />}
    </button>
  );
}

/** Separate music and effect volumes, kept for every save on this browser. */
export function SoundSliders() {
  const { t } = useLanguage();
  const sound = useSound();
  const rows = [
    ['music', t('Music', '音乐')],
    ['effects', t('Sound effects', '音效')],
    ['ambience', t('Nature sounds', '环境声')],
  ] as const;
  return (
    <fieldset className="isle-volume">
      <legend>{t('Sound', '声音')}</legend>
      {rows.map(([key, name]) => (
        <label key={key}>
          <span>{name}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(sound[key] * 100)}
            disabled={sound.muted}
            onChange={(e) => {
              enableIslandSound();
              setSound({ [key]: +e.target.value / 100 });
            }}
            onPointerUp={() => {
              if (key === 'effects') cue('pick');
            }}
          />
          <output>{Math.round(sound[key] * 100)}</output>
        </label>
      ))}
      <label>
        <input
          type="checkbox"
          checked={sound.muted}
          onChange={(e) => setSound({ muted: e.target.checked })}
        />{' '}
        {t('Mute everything', '全部静音')}
      </label>
    </fieldset>
  );
}
