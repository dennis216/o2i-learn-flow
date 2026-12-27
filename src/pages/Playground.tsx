import { useSearchParams } from 'react-router-dom';
import PrecalculusModels from '@/components/PrecalculusModels';
import React, { useState, useEffect, Suspense } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, FlaskConical, ExternalLink } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import FilterChips from '@/components/FilterChips';
import { useLanguage } from '@/contexts/LanguageContext';

// Lazily load the GeoGebra viewer component using React.lazy.
const GeoGebraViewer = React.lazy(() => import('@/components/GeoGebraViewer'));

interface PlaygroundEntry {
  id: string;
  title: string;
  playground_url: string;
  group_label: string;   // e.g. "AP Calculus BC - Unit 9"
  sub_topic: string;     // e.g. "9.1-9.3: Parametric Equations & Motion"
}

function toGeoGebraEmbed(url: string): string {
  const match = url.match(/geogebra\.org\/m\/([A-Za-z0-9]+)/);
  if (match) return `https://www.geogebra.org/material/iframe/id/${match[1]}`;
  return url;
}

export default function Playground() {
  const [params, setParams] = useSearchParams();
  const preview = import.meta.env.DEV || ['brian.o2i-website.pages.dev', 'test-work.o2i-website.pages.dev'].includes(window.location.hostname);
  const [entries, setEntries] = useState<PlaygroundEntry[]>([]);
  const { language, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [selectedEntry, setSelectedEntry] = useState<PlaygroundEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const activeFilter = params.get('track') ?? 'all';

  useEffect(() => { fetchEntries(); }, []);

  const fetchEntries = async () => {
    try {
      // Fetch from playground_links table
      const { data: links, error: linksErr } = await supabase
        .from('playground_links')
        .select('*')
        .order('order_index', { ascending: true });

      if (linksErr) throw linksErr;

      // Fetch from course_videos that have playground_url
      const { data: videos, error: videosErr } = await supabase
        .from('course_videos')
        .select('id, title, playground_url, courses(title, subject)')
        .not('playground_url', 'is', null)
        .order('order_index', { ascending: true });

      if (videosErr) throw videosErr;

      const allEntries: PlaygroundEntry[] = [];
      const seenUrls = new Set<string>();

      // Add playground_links first
      (links || []).forEach((row) => {
        if (seenUrls.has(row.geogebra_url)) return;
        seenUrls.add(row.geogebra_url);
        allEntries.push({
          id: row.id,
          title: row.title,
          playground_url: row.geogebra_url,
          group_label: row.target_subject || 'General',
          sub_topic: row.description || '',
        });
      });

      // Add course_videos entries
      (videos || []).forEach((row) => {
        if (!row.playground_url || seenUrls.has(row.playground_url)) return;
        seenUrls.add(row.playground_url);
        allEntries.push({
          id: row.id,
          title: row.title,
          playground_url: row.playground_url,
          group_label: row.courses?.subject || 'General',
          sub_topic: row.courses?.title || '',
        });
      });

      setEntries(allEntries);
    } catch (error) {
      console.error('Error fetching playground entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const [localModel,setLocalModel] = useState<number|null>(null);
  const models = [t('Parabola','抛物线'),t('Exponential curve','指数曲线'),t('Sine wave','正弦波'),t('Vector scaling','向量伸缩')];
  const groups = [
    { value: 'all', label: t('All', '全部') },
    { value: 'precalculus', label: 'Precalculus' },
    { value: 'bc', label: 'Calculus BC' },
  ];
  function category(entry: PlaygroundEntry) {
    const label = entry.group_label;
    if (/pre[- ]?calc|预备微积分/i.test(label)) return 'precalculus';
    if (/\bBC\b|微积分\s*BC/i.test(label)) return 'bc';
    if (/\bAB\b|微积分\s*AB/i.test(label)) return 'ab';
    return 'other';
  }
  const visible = entries.filter(entry=>category(entry)!=='ab');
  const sections = preview
    ? [...groups.slice(1), {value:'other', label:t('Other models', '其他模型')}]
    : [...new Set(visible.map(e => e.group_label))].map(label => ({value:label, label}));
  const filters = preview ? groups : [groups[0], ...sections];
  const selected = filters.some(g => g.value === activeFilter) ? activeFilter : 'all';
  return (
    <div className={`mx-auto min-h-[70vh] max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 ${language === 'zh' ? 'break-keep [overflow-wrap:anywhere]' : ''}`}>
      <PageHeader icon={FlaskConical} tone="purple" title={t('Interactive models', '互动模型')} description={t('Explore a concept by moving a point or changing a value in GeoGebra.', '拖动图形、调整参数，看看数学规律如何变化。')} />

      {filters.length > 1 && <FilterChips className="mb-8" label={t('Interactive models', '互动模型')} value={selected}
        options={filters} onChange={value => setParams(value === 'all' ? {} : { track: value })} />}
      {sections.map(({value, label}) => {
        if (selected !== 'all' && selected !== value) return null;
        const items = visible.filter(e => (preview ? category(e) : e.group_label) === value);
        const builtIn = preview && value === 'precalculus';
        if (!items.length && !builtIn && (loading || selected === 'all')) return null;
        return <section key={value} className="mb-12">
          <h2 className="mb-5 text-2xl font-bold">{label}</h2>
          {!builtIn && !items.length && <p>{t('There are no models available yet.', '暂时还没有可用的互动模型。')}</p>}
          {(preview ? [''] : [...new Set(items.map(item => item.sub_topic))]).map(sub => <div className="mb-8" key={sub}>
            {sub && <h3 className="mb-3 font-semibold text-muted-foreground">{sub}</h3>}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {builtIn && models.map((title,index)=><PlaygroundCard key={index} title={title}
              onOpen={()=>{setSelectedEntry(null);setLocalModel(index);setModalOpen(true);}}
              preview={<PrecalculusModels model={index} preview/>}/>)}
            {items.filter(item => preview || item.sub_topic === sub).map(entry => <PlaygroundCard key={entry.id} entry={entry} onOpen={() => { setLocalModel(null); setSelectedEntry(entry); setModalOpen(true); }} />)}
            </div>
          </div>)}
        </section>;
      })}
      {!preview && !loading && !visible.length && <p>{t('There are no models available yet.', '暂时还没有可用的互动模型。')}</p>}
      {loading && selected !== 'precalculus' && <Loader2 className="h-8 w-8 animate-spin" />}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl w-[95vw] h-[90vh] max-h-[90dvh] flex flex-col p-0">
          <DialogHeader className="border-b p-4 pr-12 shrink-0">
            <DialogTitle>{localModel===null ? selectedEntry?.title : models[localModel]}</DialogTitle>
            {selectedEntry && <a href={toGeoGebraEmbed(selectedEntry.playground_url)} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 pt-1 text-sm font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary">{t('Open in new tab', '在新标签页打开')}<ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a>}
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            {localModel!==null && <PrecalculusModels key={localModel} model={localModel}/>}
            {selectedEntry && (
              <Suspense fallback={<div className="w-full h-full aspect-video bg-muted rounded-lg animate-pulse" />}>
                <GeoGebraViewer
                  embedUrl={toGeoGebraEmbed(selectedEntry.playground_url)}
                  title={selectedEntry.title}
                  className="w-full h-full"
                />
              </Suspense>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// The whole card opens the model; the preview underneath is not interactive.
function PlaygroundCard({ entry, title, preview, onOpen }: { entry?: PlaygroundEntry; title?:string; preview?: React.ReactNode; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group rounded-2xl p-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="aspect-video overflow-hidden rounded-xl bg-muted ring-1 ring-border transition-shadow group-hover:ring-primary/50">
        {/* GeoGebraViewer only loads the heavy GeoGebra script once the preview scrolls into view. */}
        {entry ? <Suspense fallback={<div className="aspect-video h-full w-full animate-pulse bg-muted" />}>
          <GeoGebraViewer embedUrl={toGeoGebraEmbed(entry.playground_url)} title={entry.title} className="pointer-events-none h-full w-full" />
        </Suspense> : preview}
      </div>
      <p className="px-1 pb-1 pt-3 font-semibold text-foreground group-hover:text-primary">{entry?.title ?? title}</p>
    </button>
  );
}
