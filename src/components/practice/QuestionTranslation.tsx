import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import MarkdownWithMath from '@/components/MarkdownWithMath';
import { Button } from '@/components/ui/button';

type LocalTranslator = { translate: (text: string) => Promise<string>; destroy: () => void };
type Engine = { create: (options: { sourceLanguage: string; targetLanguage: string }) => Promise<LocalTranslator> };

// Keep account questions on this device. Preserve math and Markdown image URLs.
export default function QuestionTranslation({ stem, options, guide }: { stem: string; guide?: string; options: { key: string; text: string }[] }) {
  const { language, t } = useLanguage();
  const [translation, setTranslation] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (language !== 'zh') return null;
  const engine = (window as Window & { Translator?: Engine }).Translator;
  async function translate() {
    if (failed && guide) { setFailed(false); return; }
    if (translation) { setTranslation(''); return; }
    if (!engine) { setFailed(true); return; }
    setBusy(true);
    setFailed(false);
    let translator: LocalTranslator | undefined;
    try {
      translator = await engine.create({ sourceLanguage: 'en', targetLanguage: 'zh' });
      const result: string[] = [];
      for (const line of [stem, ...options.map(o => o.text)]) {
        const tokens: string[] = [];
        const masked = line.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$|!\[[^\]]*\]\([^)]+\)/g, token => {
          tokens.push(token);
          return '[[M' + tokens.length + ']]';
        });
        let text = /[A-Za-z]{2}/.test(masked) ? await translator.translate(masked) : masked;
        tokens.forEach((token, i) => {
          const id = '[[M' + (i+1) + ']]';
          if (!text.includes(id)) throw new Error('Math placeholder lost');
          text = text.replace(id, () => token);
        });
        result.push(text);
      }
      setTranslation(result.map((text,i) => i ? options[i-1].key + '. ' + text : text).join('\n\n'));
    } catch { setFailed(true); }
    finally { translator?.destroy(); setBusy(false); }
  }
  return <div className="space-y-2">
    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={translate}>
      {busy ? t('Preparing translation…', '正在准备翻译…') : (translation || (failed && guide)) ? t('Show English', '切回英文') : t('Translate', '显示中文翻译')}
    </Button>
    {failed && <p role="status">{guide || t('Local translation is unavailable in this browser.', '当前浏览器无法使用本地翻译。')}</p>}
    {translation && <MarkdownWithMath content={translation} strictMath className="overflow-x-auto" />}
  </div>;
}
