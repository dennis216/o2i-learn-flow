import { useLanguage } from '@/contexts/LanguageContext';

export default function PracticeLabel({ en, zh, heading = false }: { en: string; zh: string; heading?: boolean }) {
  const { language, t } = useLanguage();
  if (!heading || language !== 'zh') return <>{t(en, zh)}</>;
  return <span className="inline-flex flex-col items-start gap-0.5">
    <span lang="en">{en}</span>
    <span lang="zh" className="text-base font-normal text-muted-foreground">{zh}</span>
  </span>;
}
