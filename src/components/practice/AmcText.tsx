import katex from 'katex';
import 'katex/dist/katex.min.css';
import { amcFigures } from '@/lib/amcFigures';
import { useLanguage } from '@/contexts/LanguageContext';

// Only the original TeX and local figure references are interpreted. Prose is plain React text.
export default function AmcText({ text }: { text: string }) {
  const { t } = useLanguage();
  const parts = text.split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\[diagram:[\w.-]+\])/g);
  return <span lang={/[一-龥]/.test(text) ? 'zh' : 'en'} className="block min-w-0 max-w-full whitespace-pre-wrap break-words leading-loose">
    {parts.map((part, i) => {
      if (i % 2 === 0) return part;
      if (part.startsWith('[diagram:')) {
        const file = part.slice(9,-1);
        return <img key={i} alt={t('Question figure', '题目配图')} src={amcFigures[file]}
          className="mx-auto my-3 block max-h-72 w-full max-w-lg rounded-xl bg-[hsl(var(--glass-white))] object-contain p-3" />;
      }
      const displayMode = part.startsWith('\\[');
      const html = katex.renderToString(part.slice(2,-2), { displayMode, trust: false, throwOnError: false, strict: false });
      return <span key={i} className={displayMode ? 'block max-w-full overflow-x-auto' : 'inline-block max-w-full overflow-x-auto align-middle'}
        dangerouslySetInnerHTML={{ __html: html }} />;
    })}
  </span>;
}
