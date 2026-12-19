import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

export default function PrecalculusModels({model,preview=false}:{model:number;preview?:boolean}) {
  const { t } = useLanguage();
  const [a, setA] = useState(model===1 || model===3 ? 2 : 1);
  const [b, setB] = useState(model>=2 ? 1 : 0);
  const [x, setX] = useState(1);
  const [reference,setReference] = useState(true);
  const [zoom,setZoom] = useState(1);
  const labels = [t('Parabola', '抛物线'), t('Exponential curve', '指数曲线'), t('Sine wave', '正弦波'), t('Vector scaling', '向量伸缩')];
  const descriptions = [
    t('Move h and watch the vertex shift along the x-axis.', '调整 h，观察顶点在横轴上的移动。'),
    t('Try bases below and above 1. Which curves decrease?', '把底数调到 1 的两侧，哪一侧的曲线递减？'),
    t('Increase the frequency and count the cycles.', '增大频率，数一数图中有几个周期。'),
    t('Change the sign of k to reverse the vector.', '改变 k 的正负号，观察向量方向。'),
  ];
  const vector = model === 3;
  function reset(i: number) {
    setZoom(1); setA(i === 1 || i === 3 ? 2 : 1); setB(i >= 2 ? 1 : 0); setX(1);
  }
  const f = (v: number) => [a*(v-b)**2, a**v+b, a*Math.sin(b*v), b*v][model];
  const px = vector ? a*x : x;
  const py = f(x);
  const scale = 30*zoom;
  const referenceY = (v: number) => [v*v,2**v,Math.sin(v),v][model];
  const curve = (fn: (v:number)=>number) => Array.from({length:521},(_,i) => (i-260)+','+(-scale*fn((i-260)/scale))).join(' ');
  const distance = Math.hypot(a,b);
  const fact = [
    a ? t('Vertex','顶点')+' ('+b+', 0)' : 'y = 0',
    a===1 ? 'y = '+(1+b) : t('Horizontal asymptote','水平渐近线')+'  y = '+b,
    t('Amplitude','振幅')+' '+Math.abs(a)+(a ? ' · '+t('Period','周期')+' '+(2*Math.PI/b).toFixed(2) : ''),
    t('Length','长度')+' '+(Math.abs(x)*distance).toFixed(2),
  ][model];
  function drag(svg: SVGSVGElement,clientX:number,clientY:number) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
    const value = vector ? (distance ? (a*p.x-b*p.y)/(scale*distance**2) : 0) : p.x/scale;
    const bound = vector ? 2 : 6;
    setX(Math.max(-bound,Math.min(bound,Math.round(value*4)/4)));
  }
  const formulas = ['y = a(x − h)²', 'y = aˣ + h', 'y = a sin(ωx)', 'v = k(a, b)'];
  function slider(label: string, value: number, change: (n: number) => void, min: number, max: number, step = 0.25) {
    return <label className="block"><span className="flex justify-between font-medium">{label}<span>{value}</span></span>
      <input type="range" className="h-9 w-full accent-primary" min={min} max={max} step={step} value={value} onChange={e => change(Number(e.target.value))} />
    </label>;
  }
  const graph = (<svg className="w-full cursor-crosshair touch-none rounded-xl border bg-background"
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag(e.currentTarget,e.clientX,e.clientY);}}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e.currentTarget,e.clientX,e.clientY);}} viewBox="-260 -200 520 400" role="img" aria-label={labels[model]}>
          {Array.from({length:17},(_,i) => (i-8)*30).map(v => <g key={v} className={v ? 'text-border' : 'text-muted-foreground'} stroke="currentColor">
            <path d={`M${v} -200V200 M-260 ${v}H260`} />
          </g>)}
          {[-6,-4,-2,2,4,6].map(n => <g key={n} fill="currentColor" fontSize="14" className="text-muted-foreground">
            <text x={30*n} y="17" textAnchor="middle">{n/zoom}</text><text x="-6" y={-30*n-3} textAnchor="end">{n/zoom}</text>
          </g>)}
          <g fill="none" stroke="currentColor" className="text-muted-foreground" strokeDasharray="6 5" strokeWidth="1.5">
            {reference && (vector ? <path d={`M0 0L${scale*a} ${-scale*b}`} /> : <polyline points={curve(referenceY)} />)}
            <path d={`M0 ${-py*scale}H${px*scale}V0`} className="text-primary" opacity="0.65" />
            {model===1 && a!==1 && <path d={`M-260 ${-scale*b}H260`} />}
          </g>
          {model===0 && a!==0 && <circle cx={scale*b} cy={0} r="6" stroke="currentColor" className="fill-background text-primary" strokeWidth="2"/>}
          <g className="text-primary" stroke="currentColor" fill="none" strokeWidth="3">
            {vector ? <g transform={`rotate(${Math.atan2(-py,px)*180/Math.PI})`}>
              <path d={`M0 0H${scale*Math.hypot(px,py)}`} />
              {Math.hypot(px,py)>0.4 && <path transform={`translate(${scale*Math.hypot(px,py)} 0)`} d="M-13 -7L0 0L-13 7"/>}
            </g> : <polyline points={curve(f)} />}
            <circle cx={px*scale} cy={-py*scale} r="5" fill="currentColor" />
          </g>
        </svg>);
  if (preview) return <div aria-hidden="true" className="pointer-events-none flex h-full items-center justify-center overflow-hidden bg-background [&>svg]:h-full [&>svg]:border-0">{graph}</div>;
  return <section className="mx-auto max-w-5xl space-y-5">
    <div className="grid items-center gap-6 rounded-2xl border bg-card p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <strong className="text-primary">{fact}</strong>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={zoom<=0.5} aria-label={t('Zoom out','缩小')} onClick={()=>setZoom(zoom/2)}>−</Button>
            <span className="tabular-nums">{zoom}×</span>
            <Button size="sm" variant="outline" disabled={zoom>=2} aria-label={t('Zoom in','放大')} onClick={()=>setZoom(zoom*2)}>+</Button>
          </div>
        </div>
        {graph}
        <p className="mt-3 text-center tabular-nums">({px.toFixed(2)}, {py.toFixed(2)}) {(Math.abs(py)*scale>200 || Math.abs(px)*scale>260) && t('Point outside view', '点在视野外')}</p>
      </div>
      <div className="space-y-3">
        <h3 className="text-xl font-semibold">{formulas[model]}</h3>
        <p className="text-sm text-muted-foreground">{descriptions[model]}</p>
        {slider('a',a,setA,model === 1 ? 0.25 : -3,3)}
        {slider(vector ? 'b' : model === 2 ? 'ω' : 'h',b,setB,model === 2 ? 0.25 : -3,3)}
        {slider(vector ? 'k' : 'x',x,setX,vector ? -2 : -6,vector ? 2 : 6)}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={reference} onChange={e=>setReference(e.target.checked)} />
          {t('Compare with','对照')} {['y = x²','y = 2ˣ','y = sin(x)','k = 1'][model]}</label>
        <p className="text-sm text-muted-foreground">{t('Drag on the graph to move the point.','在图上拖动即可移动观察点。')}</p>
        <Button variant="outline" onClick={() => reset(model)}>{t('Reset graph', '重置图像')}</Button>
      </div>
    </div>
    <Link className="inline-block text-primary underline" to="/practice?track=precalculus">{t('Practice by topic', '按知识点练习')} →</Link>
  </section>;
}
