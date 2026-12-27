// Infinity Island view lab: tune the projection, the buildings and the
// props live on the real game scene, compare with the reference photos,
// and export the numbers as JSON for the game to read.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  angleOf,
  DEFAULT_PARAMS,
  normalise,
  PRESETS,
  PROP_KINDS,
  type BuildingKey,
  type BuildingParams,
  type LabParams,
  type PropKind,
  type ViewParams,
} from '@/lib/islandProjection';
import {
  BUILD_META,
  isSprite,
  KIND_LABEL,
  PROP_LABEL,
  propMeta,
  VIEW_META,
  type Meta,
} from './meta';
import {
  LabScene,
  SEASON_LABEL,
  WORLD_LABEL,
  type SceneOpts,
  type World,
} from './scene';
import type { Season } from '@/components/islandSample/sampleWorld';
import {
  FARM_PLAN_LABEL,
  FARM_PLANS,
  KIT_DEFAULTS,
  KIT_KEYS,
  KIT_LABEL,
  type KitKey,
} from './art/kit';
import {
  SCHEMES as ART_SCHEMES,
  SCHEME_LABEL,
  withArt,
  type Scheme,
} from './art/params';
import { ART_META, KIT_GROUPS } from './art/meta';
import { Gallery } from './art/Gallery';

const AUTO = 'isleViewLab.autosave';
const SCHEMES = 'isleViewLab.schemes';
// Bumped for the art round, so the sample area opens first once.
const SCENE = 'isleViewLab.scene3';
type Tab = 'art' | 'view' | KitKey | BuildingKey | 'props' | 'refs' | 'schemes';
// Autosaves from before the second reference set still carry the old
// default (preset A): those move to the new default once.
const OLD_DEFAULT = '参考重建 A：侧坡屋顶（默认）';
function startParams(): LabParams {
  const saved = load<Partial<LabParams> | null>(AUTO, null);
  // Autosaves from before the art round (no `art`) open on the new default
  // once: the sample area at 2x. Saved schemes keep their own numbers.
  if (!saved || !saved.art || (!saved.cabin && saved.name === OLD_DEFAULT))
    return withArt(DEFAULT_PARAMS());
  return withArt(normalise(saved));
}
type RefItem = { file: string; label: string; url?: string };
type RefCat = { name: string; items: RefItem[] };
type RefMode = 'off' | 'side' | 'overlay';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const load = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

// ---- Derived controls ---------------------------------------------------------

function viewGet(v: ViewParams, k: string): number {
  return k === 'angle'
    ? angleOf(v)
    : (v as unknown as Record<string, number>)[k];
}
function viewSet(v: ViewParams, k: string, x: number): ViewParams {
  const n = { ...v };
  if (k === 'angle') {
    const t = Math.tan((Math.min(85, Math.max(5, x)) * Math.PI) / 180);
    if (v.angleLink === 1) n.ky = +(v.kz * t).toFixed(4);
    else n.kz = +(v.ky / t).toFixed(4);
  } else (n as unknown as Record<string, number>)[k] = x;
  return n;
}
const runOf = (b: BuildingParams) =>
  (b.ridgeAxis === 0 ? b.depth : b.width) * b.ridgePos;
function buildGet(b: BuildingParams, k: string): number | string {
  if (k === 'heightAll') return +(b.wallH + b.rise).toFixed(2);
  if (k === 'slope')
    return +((Math.atan2(b.rise, runOf(b)) * 180) / Math.PI).toFixed(2);
  return (b as unknown as Record<string, number | string>)[k];
}
function buildSet(
  b: BuildingParams,
  k: string,
  x: number | string,
  linked: boolean,
): BuildingParams {
  const n = { ...b } as BuildingParams;
  const r = n as unknown as Record<string, number | string>;
  if (k === 'heightAll') {
    const f = (x as number) / Math.max(1, b.wallH + b.rise);
    n.wallH = +(b.wallH * f).toFixed(2);
    n.rise = +(b.rise * f).toFixed(2);
  } else if (k === 'slope') {
    n.rise = +(runOf(b) * Math.tan(((x as number) * Math.PI) / 180)).toFixed(2);
  } else if (linked && k === 'width') {
    const f = (x as number) / b.width;
    n.width = x as number;
    n.depth = +(b.depth * f).toFixed(2);
    n.porchWidth = +(b.porchWidth * f).toFixed(2);
    n.annexW = +(b.annexW * f).toFixed(2);
  } else if (linked && k === 'wallH') {
    const f = (x as number) / b.wallH;
    n.wallH = x as number;
    n.rise = +(b.rise * f).toFixed(2);
    n.door = +(b.door * f).toFixed(3);
    n.window = +(b.window * f).toFixed(3);
  } else if (linked && k === 'depth') {
    const f = (x as number) / b.depth;
    n.depth = x as number;
    n.width = +(b.width * f).toFixed(2);
    n.porchWidth = +(b.porchWidth * f).toFixed(2);
  } else r[k] = x;
  return n;
}

// ---- Controls -------------------------------------------------------------------

function Control({
  m,
  value,
  onChange,
}: {
  m: Meta;
  value: number | string;
  onChange: (v: number | string) => void;
}) {
  const [open, setOpen] = useState(false);
  const tag = (
    <span className={`vl-tag vl-${m.kind}`} title={KIND_LABEL[m.kind]}>
      {KIND_LABEL[m.kind]}
    </span>
  );
  return (
    <div className="vl-row">
      <div className="vl-head">
        <button
          className="vl-label"
          onClick={() => setOpen(!open)}
          title="点开看说明"
        >
          {m.label}
        </button>
        {tag}
      </div>
      {m.options ? (
        <select
          value={String(value)}
          onChange={(e) => {
            const o = m.options!.find(([k]) => String(k) === e.target.value);
            if (o) onChange(o[0]);
          }}
        >
          {m.options.map(([k, l]) => (
            <option key={String(k)} value={String(k)}>
              {l}
            </option>
          ))}
        </select>
      ) : (
        <div className="vl-inputs">
          <input
            type="range"
            min={m.min}
            max={m.max}
            step={m.step}
            value={Number(value)}
            onChange={(e) => onChange(+e.target.value)}
          />
          <input
            type="number"
            min={m.min}
            max={m.max}
            step={m.step}
            value={+Number(value).toFixed(4)}
            onChange={(e) => {
              if (e.target.value !== '' && Number.isFinite(+e.target.value))
                onChange(+e.target.value);
            }}
          />
        </div>
      )}
      {open && m.note && <p className="vl-note">{m.note}</p>}
    </div>
  );
}

// ---- Reference viewer -------------------------------------------------------

function RefViewer({
  url,
  scale,
  setScale,
  measuring,
  onMeasured,
}: {
  url: string;
  scale: number;
  setScale: (s: number) => void;
  measuring: boolean;
  onMeasured: (h: number) => void;
}) {
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const [pts, setPts] = useState<number[]>([]);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(
    null,
  );
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setPts([]), [url, measuring]);
  return (
    <div
      ref={box}
      className="vl-refview"
      onWheel={(e) => {
        const r = box.current!.getBoundingClientRect();
        const mx = e.clientX - r.left,
          my = e.clientY - r.top;
        const f = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        const ns = Math.min(40, Math.max(0.05, scale * f));
        setPan({
          x: mx - ((mx - pan.x) * ns) / scale,
          y: my - ((my - pan.y) * ns) / scale,
        });
        setScale(ns);
      }}
      onPointerDown={(e) => {
        const r = box.current!.getBoundingClientRect();
        if (measuring) {
          const iy = (e.clientY - r.top - pan.y) / scale;
          const next = [...pts, iy];
          setPts(next);
          if (next.length === 2) onMeasured(Math.abs(next[1] - next[0]));
          return;
        }
        drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
      }}
      onPointerUp={() => (drag.current = null)}
      style={{ cursor: measuring ? 'crosshair' : 'grab' }}
    >
      <img
        src={url}
        alt=""
        draggable={false}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          imageRendering: scale >= 1 ? 'pixelated' : 'auto',
        }}
      />
      {pts.map((y, i) => (
        <div key={i} className="vl-mline" style={{ top: pan.y + y * scale }} />
      ))}
      {measuring && (
        <div className="vl-hint">测量：先点参考图人物的头顶，再点脚底</div>
      )}
    </div>
  );
}

// ---- Main ---------------------------------------------------------------------

// On-screen joystick for touch screens (hidden where there is a mouse).
// Pushing it past the outer ring runs.
function TouchStick({
  onMove,
}: {
  onMove: (x: number, y: number, run: boolean) => void;
}) {
  const [knob, setKnob] = useState<[number, number] | null>(null);
  const R = 46;
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2),
      y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    onMove(x / R, y / R, d > R * 1.15);
    if (d > R) {
      x *= R / d;
      y *= R / d;
    }
    setKnob([x, y]);
  };
  const end = () => {
    setKnob(null);
    onMove(0, 0, false);
  };
  return (
    <div
      className="vl-stick"
      aria-label="移动摇杆"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => knob && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span
        style={{
          transform: `translate(${knob ? knob[0] : 0}px, ${knob ? knob[1] : 0}px)`,
        }}
      />
    </div>
  );
}

export default function ViewLab() {
  const [params, setParams] = useState<LabParams>(startParams);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const [opts, setOpts] = useState<SceneOpts>({
    paused: false,
    hideUi: false,
    debugCollision: false,
    debugAnchor: false,
    debugSort: false,
    occlusion: 1,
    loupe: null,
    loupeZoom: 3,
    world: 'sample',
    season: 'summer',
    ...load<Partial<SceneOpts>>(SCENE, {}),
  });
  useEffect(() => {
    try {
      localStorage.setItem(
        SCENE,
        JSON.stringify({ world: opts.world, season: opts.season }),
      );
    } catch {
      /* private mode: nothing to keep */
    }
  }, [opts.world, opts.season]);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const [loupeOn, setLoupeOn] = useState(false);
  const [tab, setTab] = useState<Tab>('art');
  const [gallery, setGallery] = useState(false);
  const [kind, setKind] = useState<PropKind>('barrel');
  const [linked, setLinked] = useState(false);
  const [panel, setPanel] = useState(true);
  const [schemes, setSchemes] = useState<Record<string, LabParams>>(() =>
    load(SCHEMES, {}),
  );
  const [current, setCurrent] = useState<string>(params.name);
  const [newName, setNewName] = useState('');
  const [saved, setSaved] = useState('');
  const [toast, setToast] = useState('');
  // Inside a claude.ai page, files are saved through the platform; locally,
  // an ordinary download. With neither, a dialog shows the file to copy.
  const dl = useRef<{
    save: (r: { filename: string; data: Blob | string }) => Promise<unknown>;
  } | null>(null);
  const hosted =
    typeof window !== 'undefined' &&
    !!(window as unknown as { claude?: { use?: unknown } }).claude?.use;
  const [dialog, setDialog] = useState<{
    title: string;
    text?: string;
    img?: string;
  } | null>(null);
  const [armed, setArmed] = useState('');
  const past = useRef<LabParams[]>([]);
  const future = useRef<LabParams[]>([]);
  const lastKey = useRef({ k: '', t: 0 });
  const [, bump] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<LabScene | null>(null);
  // References.
  const [cats, setCats] = useState<RefCat[]>([]);
  const [cat, setCat] = useState(0);
  const [ref, setRef] = useState<RefItem | null>(null);
  const [refMode, setRefMode] = useState<RefMode>('off');
  const [refOpacity, setRefOpacity] = useState(0.5);
  const [refScale, setRefScale] = useState(1);
  const [refOff, setRefOff] = useState({ x: 0, y: 0 });
  const [refHeight, setRefHeight] = useState(0);
  const [measuring, setMeasuring] = useState(false);
  const [dragRef, setDragRef] = useState(false);
  const refDrag = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
  } | null>(null);

  useEffect(() => {
    const c = (
      window as unknown as {
        claude?: { use?: (n: string) => Promise<unknown> };
      }
    ).claude;
    c?.use?.('downloads')
      .then((d) => (dl.current = d as typeof dl.current))
      .catch(() => {});
  }, []);
  const saveFile = (name: string, blob: Blob, text?: string) => {
    if (!hosted) {
      download(name, blob);
      return;
    }
    const show = () =>
      setDialog(
        text !== undefined
          ? { title: name, text }
          : {
              title: name + '（右键图片 → 图片另存为）',
              img: URL.createObjectURL(blob),
            },
      );
    if (!dl.current) {
      show();
      return;
    }
    dl.current.save({ filename: name, data: blob }).then(
      () => say('已保存：' + name),
      (e: { code?: string }) =>
        e?.code === 'declined' ? say('已取消保存') : show(),
    );
  };
  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(''), 2200);
  };

  // Every change goes through here: history, then autosave.
  const commit = useCallback((next: LabParams, key = '') => {
    const now = performance.now();
    const same =
      key && lastKey.current.k === key && now - lastKey.current.t < 700;
    lastKey.current = { k: key, t: now };
    if (!same) {
      past.current.push(paramsRef.current);
      if (past.current.length > 200) past.current.shift();
    }
    future.current = [];
    setParams(next);
    bump((n) => n + 1);
  }, []);
  const undo = useCallback(() => {
    const p = past.current.pop();
    if (!p) return;
    future.current.push(paramsRef.current);
    lastKey.current = { k: '', t: 0 };
    setParams(p);
    bump((n) => n + 1);
  }, []);
  const redo = useCallback(() => {
    const p = future.current.pop();
    if (!p) return;
    past.current.push(paramsRef.current);
    lastKey.current = { k: '', t: 0 };
    setParams(p);
    bump((n) => n + 1);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(AUTO, JSON.stringify(params));
        setSaved(new Date().toLocaleTimeString());
      } catch {
        setSaved('自动保存失败');
      }
    }, 300);
    return () => clearTimeout(t);
  }, [params]);

  useEffect(() => {
    const scene = new LabScene(
      canvasRef.current!,
      () => paramsRef.current,
      () => optsRef.current,
    );
    sceneRef.current = scene;
    const stop = scene.start();
    (window as unknown as { __viewlab: unknown }).__viewlab = {
      scene,
      get params() {
        return paramsRef.current;
      },
    };
    return stop;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing =
        /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) &&
        (t as HTMLInputElement).type !== 'range';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (typing) return;
        e.preventDefault();
        redo();
        return;
      }
      if (typing) return;
      if (e.key === ' ') {
        e.preventDefault();
        setOpts((o) => ({ ...o, paused: !o.paused }));
      } else if (e.key.toLowerCase() === 'h')
        setOpts((o) => ({ ...o, hideUi: !o.hideUi }));
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [undo, redo]);

  useEffect(() => {
    // Opened from disk (the single-file version) there is no library.
    (location.protocol === 'file:'
      ? Promise.reject(new Error('no library'))
      : fetch('./refs/manifest.json')
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: { cats: RefCat[] }) => {
        setCats(m.cats);
        const first = m.cats[0]?.items[0];
        if (first) setRef(first);
      })
      .catch(() =>
        setCats([
          {
            name: '上传的图片（这一版不含参考图库：参考图只留在本地）',
            items: [],
          },
        ]),
      );
  }, []);

  const refUrl = ref ? (ref.url ?? `./refs/${ref.file}`) : '';

  // ---- Param editing ----
  const setView = (k: string, x: number | string) =>
    commit(
      { ...params, view: viewSet(params.view, k, x as number) },
      'view.' + k,
    );
  const setBuild = (which: BuildingKey, k: string, x: number | string) =>
    commit(
      { ...params, [which]: buildSet(params[which], k, x, linked) },
      which + '.' + k,
    );
  const art = withArt(params).art;
  const kit = withArt(params).kit;
  const setArt = (k: string, x: number | string) =>
    commit({ ...params, art: { ...art, [k]: x } }, 'art.' + k);
  const setKit = (w: KitKey, k: string, x: number | string) =>
    commit(
      { ...params, kit: { ...kit, [w]: { ...kit[w], [k]: x } } },
      w + '.' + k,
    );
  const setProp = (k: PropKind, f: string, x: number | string) =>
    commit(
      {
        ...params,
        props: { ...params.props, [k]: { ...params.props[k], [f]: x } },
      },
      'prop.' + k + f,
    );

  // ---- Schemes ----
  const persist = (next: Record<string, LabParams>) => {
    setSchemes(next);
    localStorage.setItem(SCHEMES, JSON.stringify(next));
  };
  const loadParams = (p: LabParams, name: string) => {
    commit(withArt(normalise({ ...clone(p), name })));
    setCurrent(name);
    say('已载入：' + name);
  };
  const exportJson = () => {
    const text = JSON.stringify(
      { ...withArt(clone(params)), name: current },
      null,
      2,
    );
    saveFile(
      `island-view-${current.replace(/[\\/:*?"<>|\s]+/g, '_')}-${stamp()}.json`,
      new Blob([text], { type: 'application/json' }),
      text,
    );
  };
  const importJson = (f: File) =>
    f.text().then((t) => {
      try {
        const raw = JSON.parse(t);
        if (raw && raw.schemes && typeof raw.schemes === 'object') {
          const next = { ...schemes };
          for (const [k, v] of Object.entries(raw.schemes))
            next[k] = normalise(v);
          persist(next);
          say(`已导入 ${Object.keys(raw.schemes).length} 个方案`);
        } else {
          const p = normalise(raw);
          loadParams(p, p.name || f.name.replace(/\.json$/, ''));
        }
      } catch {
        say('这个文件不是有效的 JSON');
      }
    });
  const copyAll = () => {
    const text = JSON.stringify(
      { ...withArt(clone(params)), name: current },
      null,
      2,
    );
    const done = () => say('全部参数已复制');
    if (navigator.clipboard?.writeText)
      navigator.clipboard
        .writeText(text)
        .then(done, () => fallbackCopy(text, done));
    else fallbackCopy(text, done);
  };
  const fallbackCopy = (text: string, done: () => void) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    done();
  };

  // ---- Screenshots ----
  const shot = (annotate: boolean) => {
    const s = sceneRef.current;
    if (!s) return;
    const img = s.snapshot();
    if (!annotate) {
      img.toBlob((b) => b && saveFile(`island-view-${stamp()}.png`, b));
      return;
    }
    const lines: [string, string][] = [];
    const v = params.view;
    lines.push(['方案', current]);
    lines.push(['时间', new Date().toLocaleString()]);
    lines.push(['', '— 全局视角 —']);
    for (const m of VIEW_META) {
      const val = viewGet(v, m.key);
      const o = m.options?.find(([k]) => k === val);
      lines.push([m.label, o ? o[1] : String(+Number(val).toFixed(3))]);
    }
    for (const [w, t] of [
      ['house', '— 农舍 —'],
      ['stone', '— 小石屋 —'],
      ['cabin', '— 小木屋 —'],
    ] as const) {
      lines.push(['', t]);
      for (const m of BUILD_META) {
        const val = buildGet(params[w], m.key);
        const o = m.options?.find(([k]) => k === val);
        lines.push([
          m.label,
          o
            ? o[1]
            : typeof val === 'number'
              ? String(+val.toFixed(3))
              : String(val),
        ]);
      }
    }
    lines.push(['', '— 物件 —']);
    for (const k of PROP_KINDS) {
      const pp = params.props[k];
      lines.push([
        PROP_LABEL[k],
        propMeta(k)
          .map(
            (m) =>
              `${m.label.replace(/（.*）/, '')} ${+Number(pp[m.key as keyof typeof pp]).toFixed(2)}`,
          )
          .join(' · '),
      ]);
    }
    const dpr = window.devicePixelRatio || 1;
    const lh = 15 * dpr,
      colW = 400 * dpr;
    const rows = Math.max(20, Math.floor(img.height / lh) - 2);
    const cols = Math.ceil(lines.length / rows);
    const c = document.createElement('canvas');
    c.width = img.width + cols * colW;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1f2a24';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    g.font = `${11 * dpr}px system-ui, sans-serif`;
    lines.forEach(([a, b], i) => {
      const x = img.width + Math.floor(i / rows) * colW + 12 * dpr;
      const y = ((i % rows) + 1.5) * lh;
      g.fillStyle = a ? '#cfc6ad' : '#ffd27a';
      g.fillText(a, x, y);
      g.fillStyle = '#f4ecd6';
      const text = b.length > 52 ? b.slice(0, 52) + '…' : b;
      g.fillText(text, x + (a ? 176 * dpr : 0), y);
    });
    c.toBlob((b) => b && saveFile(`island-view-annotated-${stamp()}.png`, b));
  };

  const sameHeight = () => {
    const s = sceneRef.current;
    if (!s || !refHeight) {
      say('先在参考图上测量人物高度');
      return;
    }
    const h = s.charScreenHeight();
    setRefScale(+(h.css / refHeight).toFixed(4));
    say(
      `已按人物同高缩放：参考图人物 ${refHeight.toFixed(1)} 像素 → 游戏人物 ${h.css.toFixed(1)} 屏幕像素`,
    );
  };

  const v = params.view;
  const zoomNow = v.intZoom ? Math.round(v.zoom) : v.zoom;
  const tabs: [Tab, string][] = [
    ['art', '绘制方案'],
    ['view', '全局视角'],
    ...KIT_KEYS.map((k): [Tab, string] => [
      k,
      KIT_LABEL[k].replace(/（.*）/, ''),
    ]),
    ['house', '旧·农舍'],
    ['stone', '旧·小石屋'],
    ['cabin', '旧·小木屋'],
    ['props', '物件'],
    ['refs', '参考图'],
    ['schemes', '方案 / 导出'],
  ];
  const catItems = cats[cat]?.items ?? [];
  const kitPanel = (w: KitKey) => (
    <>
      <p className="vl-note">
        第二轮重新设计的建筑形体（体块、屋顶、侧翼都不同）。主方向是方案 B；切到
        A 看同一形体的真实光照画法。选「旧版」时这里的参数不起作用。
      </p>
      {w === 'farmhouse' && (
        <div className="vl-kinds">
          {(Object.keys(FARM_PLANS) as (keyof typeof FARM_PLANS)[]).map((k) => (
            <button
              key={k}
              className={kit.farmhouse.plan === k ? 'on' : ''}
              onClick={() =>
                commit({
                  ...params,
                  kit: { ...kit, farmhouse: clone(FARM_PLANS[k]) },
                })
              }
            >
              {FARM_PLAN_LABEL[k]}
            </button>
          ))}
        </div>
      )}
      {KIT_GROUPS.map(([g, metas]) => (
        <details
          key={g}
          className="vl-group"
          open={g === '屋顶' || g === '方向与尺寸'}
        >
          <summary>{g}</summary>
          {metas.map((m) => (
            <Control
              key={w + m.key}
              m={m}
              value={
                kit[w][m.key as keyof (typeof kit)[KitKey]] as number | string
              }
              onChange={(x) => setKit(w, m.key, x)}
            />
          ))}
        </details>
      ))}
      <button
        className="vl-btn"
        onClick={() =>
          commit({ ...params, kit: { ...kit, [w]: clone(KIT_DEFAULTS[w]) } })
        }
      >
        这栋建筑恢复默认
      </button>
    </>
  );
  const buildPanel = (w: BuildingKey) => (
    <>
      <label className="vl-check">
        <input
          type="checkbox"
          checked={linked}
          onChange={(e) => setLinked(e.target.checked)}
        />
        整体联动模式（改宽度时深度、门廊、小屋按比例变；改墙高时屋顶、门窗按比例变）
      </label>
      {BUILD_META.map((m) => (
        <Control
          key={m.key}
          m={m}
          value={buildGet(params[w], m.key)}
          onChange={(x) => setBuild(w, m.key, x)}
        />
      ))}
      <button
        className="vl-btn"
        onClick={() => commit({ ...params, [w]: clone(DEFAULT_PARAMS()[w]) })}
      >
        这栋建筑恢复默认
      </button>
    </>
  );

  const toolbar = useMemo(
    () =>
      [
        [
          opts.paused ? '继续' : '暂停',
          () => setOpts((o) => ({ ...o, paused: !o.paused })),
          opts.paused,
        ],
        [
          '隐藏界面',
          () => setOpts((o) => ({ ...o, hideUi: !o.hideUi })),
          opts.hideUi,
        ],
        [
          '碰撞区域',
          () => setOpts((o) => ({ ...o, debugCollision: !o.debugCollision })),
          opts.debugCollision,
        ],
        [
          '锚点',
          () => setOpts((o) => ({ ...o, debugAnchor: !o.debugAnchor })),
          opts.debugAnchor,
        ],
        [
          '深度排序',
          () => setOpts((o) => ({ ...o, debugSort: !o.debugSort })),
          opts.debugSort,
        ],
        [
          ['遮挡：关', '遮挡：轮廓', '遮挡：半透明'][opts.occlusion],
          () => setOpts((o) => ({ ...o, occlusion: (o.occlusion + 1) % 3 })),
          opts.occlusion > 0,
        ],
        ['局部放大', () => setLoupeOn((x) => !x), loupeOn],
      ] as [string, () => void, boolean][],
    [opts, loupeOn],
  );

  return (
    <div className="vl-root">
      <style>{CSS}</style>
      {panel && (
        <aside className="vl-panel">
          <header>
            <b>无穷岛 · 视角调试台</b>
            <span>{current}</span>
          </header>
          <nav className="vl-tabs">
            {tabs.map(([k, l]) => (
              <button
                key={k}
                className={tab === k ? 'on' : ''}
                onClick={() => setTab(k)}
              >
                {l}
              </button>
            ))}
          </nav>
          <div className="vl-legend">
            {(['real', 'struct', 'sim', 'show'] as const).map((k) => (
              <span key={k} className={`vl-tag vl-${k}`}>
                {KIND_LABEL[k]}
              </span>
            ))}
            <small>点参数名看说明</small>
          </div>
          <div className="vl-scroll">
            {tab === 'view' &&
              VIEW_META.map((m) => (
                <Control
                  key={m.key}
                  m={m}
                  value={viewGet(v, m.key)}
                  onChange={(x) => setView(m.key, x)}
                />
              ))}
            {tab === 'art' && (
              <>
                <div className="vl-kinds">
                  {ART_SCHEMES.map((k) => (
                    <button
                      key={k}
                      className={art.scheme === k ? 'on' : ''}
                      onClick={() => setArt('scheme', k)}
                    >
                      {SCHEME_LABEL[k]}
                    </button>
                  ))}
                </div>
                <button className="vl-btn" onClick={() => setGallery(true)}>
                  打开对比图库（每栋建筑、家具、桥、树 × 各方案 × 四个方向）
                </button>
                {ART_META.map((m) => (
                  <Control
                    key={m.key}
                    m={m}
                    value={art[m.key as keyof typeof art] as number | string}
                    onChange={(x) => setArt(m.key, x)}
                  />
                ))}
              </>
            )}
            {(KIT_KEYS as readonly string[]).includes(tab) &&
              kitPanel(tab as KitKey)}
            {tab === 'house' && buildPanel('house')}
            {tab === 'stone' && buildPanel('stone')}
            {tab === 'cabin' && buildPanel('cabin')}
            {tab === 'props' && (
              <>
                <div className="vl-kinds">
                  {PROP_KINDS.map((k) => (
                    <button
                      key={k}
                      className={kind === k ? 'on' : ''}
                      onClick={() => setKind(k)}
                    >
                      {PROP_LABEL[k]}
                    </button>
                  ))}
                </div>
                <p className="vl-note">
                  {isSprite(kind)
                    ? '这是手绘贴图（游戏原有的人物、宠物、同伴、树木和灌木），无法按角度重新投影，只能调大小、纵向比例和接地位置。'
                    : '这是参数化物件，结构按参数重新生成，并和建筑使用同一个投影。'}
                </p>
                {propMeta(kind).map((m) => (
                  <Control
                    key={kind + m.key}
                    m={m}
                    value={
                      params.props[kind][
                        m.key as keyof (typeof params.props)[PropKind]
                      ] as number
                    }
                    onChange={(x) => setProp(kind, m.key, x)}
                  />
                ))}
              </>
            )}
            {tab === 'refs' && (
              <div className="vl-refs">
                <div className="vl-seg">
                  {(
                    [
                      ['off', '不显示'],
                      ['side', '左右并排'],
                      ['overlay', '叠加对比'],
                    ] as [RefMode, string][]
                  ).map(([k, l]) => (
                    <button
                      key={k}
                      className={refMode === k ? 'on' : ''}
                      onClick={() => setRefMode(k)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <select value={cat} onChange={(e) => setCat(+e.target.value)}>
                  {cats.map((c, i) => (
                    <option key={c.name} value={i}>
                      {c.name}（{c.items.length}）
                    </option>
                  ))}
                </select>
                <label className="vl-btn vl-file">
                  上传参考图
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (!files.length) return;
                      const items = files.map((f) => ({
                        file: f.name,
                        label: f.name,
                        url: URL.createObjectURL(f),
                      }));
                      setCats((cs) => {
                        const i = cs.findIndex((c) => c.name === '上传的图片');
                        const next = [...cs];
                        if (i >= 0)
                          next[i] = {
                            ...next[i],
                            items: [...next[i].items, ...items],
                          };
                        else next.push({ name: '上传的图片', items });
                        setCat(i >= 0 ? i : next.length - 1);
                        return next;
                      });
                      setRef(items[0]);
                      if (refMode === 'off') setRefMode('side');
                    }}
                  />
                </label>
                <div className="vl-thumbs">
                  {catItems.map((it) => (
                    <button
                      key={it.file}
                      className={ref?.file === it.file ? 'on' : ''}
                      onClick={() => setRef(it)}
                      title={it.label}
                    >
                      <img
                        src={it.url ?? `./refs/${it.file}`}
                        alt={it.label}
                        loading="lazy"
                      />
                      <span>{it.label}</span>
                    </button>
                  ))}
                  {!catItems.length && (
                    <p className="vl-note">
                      这一类还没有图片。参考图库没有找到时，可以先上传。
                    </p>
                  )}
                </div>
                <Control
                  m={{
                    key: 'o',
                    label: '参考图透明度（叠加）',
                    min: 0,
                    max: 1,
                    step: 0.01,
                    kind: 'show',
                    note: '',
                  }}
                  value={refOpacity}
                  onChange={(x) => setRefOpacity(x as number)}
                />
                <Control
                  m={{
                    key: 's',
                    label: '参考图缩放',
                    min: 0.05,
                    max: 12,
                    step: 0.01,
                    kind: 'show',
                    note: '并排模式里也可以用滚轮缩放、拖动平移。',
                  }}
                  value={refScale}
                  onChange={(x) => setRefScale(x as number)}
                />
                <Control
                  m={{
                    key: 'x',
                    label: '叠加位置 X',
                    min: -1500,
                    max: 1500,
                    step: 1,
                    kind: 'show',
                    note: '',
                  }}
                  value={refOff.x}
                  onChange={(x) => setRefOff((o) => ({ ...o, x: x as number }))}
                />
                <Control
                  m={{
                    key: 'y',
                    label: '叠加位置 Y',
                    min: -1500,
                    max: 1500,
                    step: 1,
                    kind: 'show',
                    note: '',
                  }}
                  value={refOff.y}
                  onChange={(x) => setRefOff((o) => ({ ...o, y: x as number }))}
                />
                <div className="vl-btns">
                  <button
                    className={`vl-btn ${measuring ? 'on' : ''}`}
                    onClick={() => {
                      setMeasuring(!measuring);
                      if (refMode !== 'side') setRefMode('side');
                    }}
                  >
                    {measuring ? '取消测量' : '测量参考图人物高度'}
                  </button>
                  <button className="vl-btn" onClick={sameHeight}>
                    按人物同高缩放
                  </button>
                  <button
                    className={`vl-btn ${dragRef ? 'on' : ''}`}
                    onClick={() => setDragRef(!dragRef)}
                  >
                    {dragRef ? '结束拖动' : '拖动叠加图'}
                  </button>
                  <button
                    className="vl-btn"
                    onClick={() => {
                      setRefOff({ x: 0, y: 0 });
                      setRefScale(1);
                    }}
                  >
                    重置位置与缩放
                  </button>
                </div>
                <p className="vl-note">
                  参考图人物高度：
                  {refHeight
                    ? `${refHeight.toFixed(1)} 像素（原图）`
                    : '未测量'}
                  。 游戏人物：
                  {sceneRef.current
                    ? `${sceneRef.current.charScreenHeight().game} 游戏像素 × ${zoomNow} 倍`
                    : ''}
                  。 参考图只在这个调试工具里显示，不进入游戏资源。
                </p>
              </div>
            )}
            {tab === 'schemes' && (
              <div className="vl-schemes">
                <h4>预设（都可以继续自由调整）</h4>
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    className="vl-btn vl-wide"
                    onClick={() => loadParams(p, p.name)}
                  >
                    {p.name}
                  </button>
                ))}
                <h4>我的方案</h4>
                {Object.keys(schemes).length === 0 && (
                  <p className="vl-note">还没有保存的方案。</p>
                )}
                {Object.keys(schemes).map((n) => (
                  <div key={n} className="vl-scheme">
                    <button
                      className={`vl-btn vl-wide ${current === n ? 'on' : ''}`}
                      onClick={() => loadParams(schemes[n], n)}
                    >
                      {n}
                    </button>
                    <button
                      className="vl-btn"
                      title="改成下方输入框里的名字"
                      onClick={() => {
                        const nn = newName.trim();
                        if (!nn) {
                          say('先在下方“新方案名称”里输入新名字，再点改名');
                          return;
                        }
                        if (nn === n) return;
                        setNewName('');
                        const next: Record<string, LabParams> = {};
                        for (const [k, val] of Object.entries(schemes))
                          next[k === n ? nn : k] =
                            k === n ? { ...val, name: nn } : val;
                        persist(next);
                        if (current === n) setCurrent(nn);
                      }}
                    >
                      改名
                    </button>
                    <button
                      className="vl-btn"
                      onClick={() => {
                        if (armed !== n) {
                          setArmed(n);
                          setTimeout(() => setArmed(''), 3000);
                          return;
                        }
                        const next = { ...schemes };
                        delete next[n];
                        persist(next);
                        setArmed('');
                      }}
                    >
                      {armed === n ? '确认删除' : '删除'}
                    </button>
                  </div>
                ))}
                <div className="vl-inline">
                  <input
                    placeholder="新方案名称"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                  <button
                    className="vl-btn"
                    onClick={() => {
                      const n =
                        newName.trim() ||
                        `方案 ${Object.keys(schemes).length + 1}`;
                      persist({
                        ...schemes,
                        [n]: { ...clone(params), name: n },
                      });
                      setCurrent(n);
                      setNewName('');
                      say('已另存为：' + n);
                    }}
                  >
                    另存为新方案
                  </button>
                </div>
                <button
                  className="vl-btn vl-wide"
                  onClick={() => {
                    persist({
                      ...schemes,
                      [current]: { ...clone(params), name: current },
                    });
                    say('已保存到：' + current);
                  }}
                >
                  保存到当前方案（{current}）
                </button>
                <div className="vl-btns">
                  <button
                    className="vl-btn"
                    onClick={undo}
                    disabled={!past.current.length}
                  >
                    撤销（Ctrl+Z）
                  </button>
                  <button
                    className="vl-btn"
                    onClick={redo}
                    disabled={!future.current.length}
                  >
                    重做（Ctrl+Shift+Z）
                  </button>
                  <button
                    className="vl-btn"
                    onClick={() =>
                      loadParams(DEFAULT_PARAMS(), DEFAULT_PARAMS().name)
                    }
                  >
                    恢复默认参数
                  </button>
                </div>
                <h4>导入 / 导出</h4>
                <div className="vl-btns">
                  <button className="vl-btn" onClick={exportJson}>
                    导出当前参数 JSON
                  </button>
                  <label className="vl-btn vl-file">
                    导入 JSON
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) =>
                        e.target.files?.[0] && importJson(e.target.files[0])
                      }
                    />
                  </label>
                  <button className="vl-btn" onClick={copyAll}>
                    一键复制全部参数
                  </button>
                  <button
                    className="vl-btn"
                    onClick={() => {
                      const text = JSON.stringify({ schemes }, null, 2);
                      saveFile(
                        `island-view-all-schemes-${stamp()}.json`,
                        new Blob([text], { type: 'application/json' }),
                        text,
                      );
                    }}
                  >
                    导出全部方案
                  </button>
                </div>
                <h4>截图</h4>
                <div className="vl-btns">
                  <button className="vl-btn" onClick={() => shot(false)}>
                    导出当前游戏截图
                  </button>
                  <button className="vl-btn" onClick={() => shot(true)}>
                    导出带参数说明的截图
                  </button>
                </div>
                <p className="vl-note">
                  自动保存：{saved || '—'}
                  （保存在这个浏览器里，关掉网页再打开会恢复）。
                </p>
              </div>
            )}
          </div>
        </aside>
      )}
      <main className="vl-main">
        {!opts.hideUi && (
          <div className="vl-toolbar">
            <button className="vl-btn" onClick={() => setPanel(!panel)}>
              {panel ? '收起面板' : '展开面板'}
            </button>
            {toolbar.map(([l, f, on]) => (
              <button
                key={l}
                className={`vl-btn ${on ? 'on' : ''}`}
                onClick={f}
              >
                {l}
              </button>
            ))}
            {ART_SCHEMES.filter((k) => k !== 'C' || art.scheme === 'C').map(
              (k) => (
                <button
                  key={k}
                  className={`vl-btn ${art.scheme === k ? 'on' : ''}`}
                  title={SCHEME_LABEL[k]}
                  onClick={() => setArt('scheme', k as Scheme)}
                >
                  {k === 'old' ? '旧版' : '方案' + k}
                </button>
              ),
            )}
            {[2, 3, 4, 5].map((z) => (
              <button
                key={z}
                className={`vl-btn ${zoomNow === z ? 'on' : ''}`}
                onClick={() => setView('zoom', z)}
              >
                {z}×
              </button>
            ))}
            <button
              className="vl-btn"
              onClick={() => {
                const sc = sceneRef.current;
                if (!sc) return;
                const h = sc.homePos();
                sc.teleport(h.x, h.y, 'up');
              }}
            >
              回到农舍前
            </button>
            <select
              className="vl-sel"
              aria-label="测试场景"
              value={opts.world}
              onChange={(e) => {
                const world = e.target.value as World;
                optsRef.current = { ...optsRef.current, world };
                setOpts((o) => ({ ...o, world }));
                const sc = sceneRef.current;
                if (sc) {
                  const h = sc.homePos();
                  sc.teleport(h.x, h.y, 'up');
                }
              }}
            >
              {(Object.keys(WORLD_LABEL) as World[]).map((w) => (
                <option key={w} value={w}>
                  场景：{WORLD_LABEL[w]}
                </option>
              ))}
            </select>
            <select
              className="vl-sel"
              aria-label="季节"
              value={opts.season}
              onChange={(e) =>
                setOpts((o) => ({ ...o, season: e.target.value as Season }))
              }
            >
              {(Object.keys(SEASON_LABEL) as Season[]).map((k) => (
                <option key={k} value={k}>
                  季节：{SEASON_LABEL[k]}
                </option>
              ))}
            </select>
            <button className="vl-btn" onClick={undo}>
              撤销
            </button>
            <button className="vl-btn" onClick={redo}>
              重做
            </button>
            <button className="vl-btn" onClick={() => shot(false)}>
              截图
            </button>
            <button className="vl-btn" onClick={() => shot(true)}>
              带参数截图
            </button>
          </div>
        )}
        <div className="vl-stage">
          <div className="vl-game">
            <canvas
              ref={canvasRef}
              tabIndex={0}
              onPointerMove={(e) => {
                if (!loupeOn) return;
                const r = e.currentTarget.getBoundingClientRect();
                setOpts((o) => ({
                  ...o,
                  loupe: { x: e.clientX - r.left, y: e.clientY - r.top },
                }));
              }}
              onPointerLeave={() => setOpts((o) => ({ ...o, loupe: null }))}
              onPointerDown={(e) => e.currentTarget.focus()}
            />
            <TouchStick
              onMove={(x, y, run) => {
                const sc = sceneRef.current;
                if (sc) sc.stick = { x, y, run };
              }}
            />
            {refMode === 'overlay' && refUrl && (
              <img
                className="vl-overlay"
                src={refUrl}
                alt=""
                style={{
                  opacity: refOpacity,
                  transform: `translate(${refOff.x}px, ${refOff.y}px) scale(${refScale})`,
                  pointerEvents: dragRef ? 'auto' : 'none',
                  cursor: dragRef ? 'move' : 'default',
                }}
                draggable={false}
                onPointerDown={(e) => {
                  refDrag.current = {
                    x: e.clientX,
                    y: e.clientY,
                    ox: refOff.x,
                    oy: refOff.y,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const d = refDrag.current;
                  if (d)
                    setRefOff({
                      x: d.ox + e.clientX - d.x,
                      y: d.oy + e.clientY - d.y,
                    });
                }}
                onPointerUp={() => (refDrag.current = null)}
              />
            )}
          </div>
          {refMode === 'side' && refUrl && (
            <div className="vl-side">
              <div className="vl-sidebar">
                <span>{ref?.label}</span>
                <span>缩放 {refScale.toFixed(2)}×</span>
              </div>
              <RefViewer
                url={refUrl}
                scale={refScale}
                setScale={setRefScale}
                measuring={measuring}
                onMeasured={(h) => {
                  setRefHeight(h);
                  setMeasuring(false);
                  say(`参考图人物高度：${h.toFixed(1)} 像素`);
                }}
              />
            </div>
          )}
        </div>
        {toast && <div className="vl-toast">{toast}</div>}
        {dialog && (
          <div className="vl-dialog" onClick={() => setDialog(null)}>
            <div onClick={(e) => e.stopPropagation()}>
              <header>
                <b>{dialog.title}</b>
                <button className="vl-btn" onClick={() => setDialog(null)}>
                  关闭
                </button>
              </header>
              {dialog.text !== undefined && (
                <>
                  <textarea
                    readOnly
                    value={dialog.text}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    className="vl-btn"
                    onClick={() =>
                      navigator.clipboard?.writeText(dialog.text!).then(
                        () => say('已复制'),
                        () => say('请在文本框里全选后复制'),
                      )
                    }
                  >
                    复制
                  </button>
                </>
              )}
              {dialog.img && <img src={dialog.img} alt="" />}
            </div>
          </div>
        )}
      </main>
      {gallery && sceneRef.current && (
        <Gallery
          scene={sceneRef.current}
          zoom={zoomNow}
          onClose={() => setGallery(false)}
        />
      )}
    </div>
  );
}

const CSS = `
.vl-gallery { position: fixed; inset: 0; z-index: 50; background: #16201bf2; display: flex; flex-direction: column; }
.vl-gal-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 8px 12px; background: #1f2a24; border-bottom: 1px solid #3a4a40; }
.vl-gal-bar b { margin-right: 8px; color: #ffd27a; }
.vl-gallery > .vl-note { padding: 0 12px; }
.vl-gal-body { overflow: auto; padding: 4px 12px 24px; }
.vl-gal-body h4 { margin: 14px 0 6px; color: #ffd27a; font-weight: 600; }
.vl-gal-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
.vl-gal-row figure { margin: 0; }
.vl-gal-row canvas { display: block; image-rendering: pixelated; border: 1px solid #3a4a40; border-radius: 4px; max-width: 92vw; height: auto; }
.vl-gal-row figcaption { font-size: 12px; color: #cfc6ad; margin-top: 2px; }
.vl-group { border: 1px solid #34453b; border-radius: 6px; margin: 6px 0; padding: 2px 8px; }
.vl-group summary { cursor: pointer; color: #ffd27a; padding: 4px 0; }
html, body, #root { margin: 0; height: 100%; background: #16201b; }
.vl-root { display: flex; height: 100vh; font: 13px/1.45 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; color: #efe6cf; }
.vl-panel { width: 372px; flex: none; display: flex; flex-direction: column; background: #1f2b24; border-right: 2px solid #33463a; }
.vl-panel header { padding: 10px 12px 6px; display: flex; flex-direction: column; gap: 2px; }
.vl-panel header b { font-size: 15px; color: #ffd98a; }
.vl-panel header span { color: #b9b097; font-size: 12px; }
.vl-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 10px 6px; }
.vl-tabs button, .vl-kinds button, .vl-seg button { background: #2b3a31; color: #e9dfc4; border: 1px solid #3f5446; border-radius: 6px; padding: 4px 8px; cursor: pointer; font: inherit; }
.vl-tabs button.on, .vl-kinds button.on, .vl-seg button.on { background: #f0c96a; color: #2a2014; border-color: #f0c96a; }
.vl-legend { display: flex; gap: 6px; align-items: center; padding: 0 12px 6px; flex-wrap: wrap; }
.vl-legend small { color: #9d957f; }
.vl-scroll { overflow-y: auto; padding: 4px 12px 40px; flex: 1; }
.vl-row { padding: 6px 0; border-bottom: 1px solid #2c3a31; }
.vl-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.vl-label { background: none; border: 0; color: #f3ead2; font: inherit; padding: 0; cursor: help; text-align: left; }
.vl-tag { font-size: 11px; padding: 0 6px; border-radius: 9px; white-space: nowrap; }
.vl-real { background: #2f6f5b; color: #dcfff1; }
.vl-struct { background: #6b5a2c; color: #fff1c9; }
.vl-sim { background: #7a3f4d; color: #ffe1e7; }
.vl-show { background: #3b4a5c; color: #dfeaf7; }
.vl-inputs { display: flex; gap: 8px; align-items: center; margin-top: 3px; }
.vl-inputs input[type=range] { flex: 1; accent-color: #f0c96a; }
.vl-inputs input[type=number] { width: 74px; background: #121a15; color: #fff; border: 1px solid #44584b; border-radius: 4px; padding: 2px 4px; font: inherit; }
.vl-row select, .vl-refs select, .vl-inline input { width: 100%; margin-top: 3px; background: #121a15; color: #fff; border: 1px solid #44584b; border-radius: 4px; padding: 3px; font: inherit; }
.vl-note { color: #b8af96; font-size: 12px; margin: 4px 0; }
.vl-check { display: flex; gap: 6px; align-items: flex-start; font-size: 12px; color: #d8cfb5; padding: 4px 0 8px; }
.vl-kinds { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
.vl-sel { background: #2b3a31; color: #efe6cf; border: 1px solid #4a6152; border-radius: 6px; padding: 4px 6px; font: inherit; }
.vl-btn { background: #2b3a31; color: #efe6cf; border: 1px solid #4a6152; border-radius: 6px; padding: 4px 9px; cursor: pointer; font: inherit; }
.vl-btn:hover { border-color: #f0c96a; }
.vl-btn.on { background: #f0c96a; color: #2a2014; }
.vl-btn:disabled { opacity: .45; cursor: default; }
.vl-wide { width: 100%; text-align: left; margin: 2px 0; }
.vl-btns { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
.vl-file { position: relative; overflow: hidden; display: inline-block; }
.vl-file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.vl-schemes h4 { margin: 12px 0 4px; color: #ffd98a; font-size: 13px; }
.vl-scheme { display: flex; gap: 4px; align-items: center; }
.vl-inline { display: flex; gap: 6px; margin: 6px 0; }
.vl-seg { display: flex; gap: 4px; margin-bottom: 6px; }
.vl-thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; max-height: 300px; overflow-y: auto; margin: 6px 0; }
.vl-thumbs button { background: #121a15; border: 2px solid transparent; border-radius: 4px; padding: 2px; cursor: pointer; color: #cfc6ad; font-size: 10px; }
.vl-thumbs button.on { border-color: #f0c96a; }
.vl-thumbs img { width: 100%; height: 64px; object-fit: contain; display: block; }
.vl-thumbs span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vl-stick { display: none; position: absolute; left: 18px; bottom: 18px; width: 120px; height: 120px; border-radius: 50%; background: rgba(20,28,22,.35); border: 2px solid rgba(240,201,106,.55); touch-action: none; z-index: 3; }
.vl-stick span { position: absolute; left: 35px; top: 35px; width: 50px; height: 50px; border-radius: 50%; background: rgba(240,201,106,.8); pointer-events: none; }
@media (pointer: coarse) { .vl-stick { display: block; } }
@media (max-width: 760px) {
  .vl-root { flex-direction: column-reverse; height: auto; min-height: 100vh; }
  .vl-main { height: 62vh; flex: none; }
  .vl-panel { width: 100%; height: 38vh; min-height: 0; border-right: 0; border-top: 2px solid #33463a; }
  .vl-root:not(:has(.vl-panel)) .vl-main { height: 100vh; }
}
.vl-main { flex: 1; display: flex; flex-direction: column; min-width: 0; position: relative; }
.vl-toolbar { display: flex; flex-wrap: wrap; gap: 5px; padding: 6px 8px; background: #1b2620; border-bottom: 1px solid #33463a; }
.vl-stage { flex: 1; display: flex; min-height: 0; }
.vl-game { flex: 1; position: relative; overflow: hidden; min-width: 0; }
.vl-game canvas { width: 100%; height: 100%; display: block; image-rendering: pixelated; outline: none; }
.vl-overlay { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.vl-side { width: 46%; display: flex; flex-direction: column; border-left: 2px solid #33463a; background: #101611; }
.vl-sidebar { display: flex; justify-content: space-between; padding: 4px 8px; color: #cfc6ad; font-size: 12px; }
.vl-refview { flex: 1; position: relative; overflow: hidden; touch-action: none; }
.vl-refview img { position: absolute; left: 0; top: 0; user-select: none; }
.vl-mline { position: absolute; left: 0; right: 0; height: 0; border-top: 1px dashed #ff4f6d; pointer-events: none; }
.vl-hint { position: absolute; left: 8px; bottom: 8px; background: rgba(0,0,0,.7); padding: 4px 8px; border-radius: 4px; color: #ffd98a; }
.vl-dialog { position: fixed; inset: 0; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; z-index: 10; }
.vl-dialog > div { background: #1f2b24; border: 1px solid #f0c96a; border-radius: 10px; padding: 12px; width: min(92vw, 1100px); max-height: 90vh; display: flex; flex-direction: column; gap: 8px; }
.vl-dialog header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.vl-dialog textarea { width: 100%; height: 60vh; background: #101611; color: #efe6cf; border: 1px solid #44584b; font: 12px/1.4 monospace; }
.vl-dialog img { max-width: 100%; max-height: 75vh; object-fit: contain; image-rendering: pixelated; }
.vl-toast { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); background: rgba(20,28,24,.92); border: 1px solid #f0c96a; padding: 6px 14px; border-radius: 8px; color: #ffe9b3; }
`;
