import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import FilterChips from '@/components/FilterChips';
import { Button } from '@/components/ui/button';

export default function PrecalculusModels() {
  const { t } = useLanguage();
  const [model, setModel] = useState(0);
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  const [x, setX] = useState(1);
  const labels = [t('Parabola', '抛物线'), t('Exponential curve', '指数曲线'), t('Sine wave', '正弦波'), t('Vector scaling', '向量伸缩')];
  const descriptions = [
    t('Move h and watch the vertex shift along the x-axis.', '调整 h，观察顶点在横轴上的移动。'),
    t('Try bases below and above 1. Which curves decrease?', '把底数调到 1 的两侧，哪一侧的曲线递减？'),
    t('Increase the frequency and count the cycles.', '增大频率，数一数图中有几个周期。'),
    t('Change the sign of k to reverse the vector.', '改变 k 的正负号，观察向量方向。'),
  ];
  const vector = model === 3;
  function reset(i: number) {
    setModel(i); setA(i === 1 || i === 3 ? 2 : 1); setB(i >= 2 ? 1 : 0); setX(1);
  }
  const f = (v: number) => [a*(v-b)**2, a**v+b, a*Math.sin(b*v), b*v][model];
  const px = vector ? a*x : x;
  const py = f(x);
  const formulas = ['y = a(x − h)²', 'y = aˣ + h', 'y = a sin(ωx)', 'v = k(a, b)'];
  function slider(label: string, value: number, change: (n: number) => void, min: number, max: number, step = 0.25) {
    return <label className="block"><span className="flex justify-between font-medium">{label}<span>{value}</span></span>
      <input type="range" className="h-9 w-full accent-primary" min={min} max={max} step={step} value={value} onChange={e => change(Number(e.target.value))} />
    </label>;
  }
  return <section className="mb-20 max-w-5xl space-y-5">
    <h2 className="text-2xl font-semibold">{t('Precalculus', '预备微积分')}</h2>
    <FilterChips label={t('Precalculus', '预备微积分')} value={model} onChange={reset} options={labels.map((label,value) => ({ label,value }))} />
    <div className="grid items-center gap-6 rounded-2xl border bg-card p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="min-w-0">
        <svg className="w-full rounded-xl bg-background" viewBox="-260 -200 520 400" role="img" aria-label={labels[model]}>
          {Array.from({length:17},(_,i) => (i-8)*30).map(v => <g key={v} className={v ? 'text-border' : 'text-muted-foreground'} stroke="currentColor">
            <path d={`M${v} -200V200 M-260 ${v}H260`} />
          </g>)}
          {[-6,-4,-2,2,4,6].map(n => <g key={n} fill="currentColor" fontSize="14" className="text-muted-foreground">
            <text x={30*n} y="17" textAnchor="middle">{n}</text><text x="-6" y={-30*n-3} textAnchor="end">{n}</text>
          </g>)}
          <g className="text-primary" stroke="currentColor" fill="none" strokeWidth="3">
            {vector ? <g transform={`rotate(${Math.atan2(-py,px)*180/Math.PI})`}>
              <path d={`M0 0H${30*Math.hypot(px,py)}`} />
              {Math.hypot(px,py)>0.4 && <path transform={`translate(${30*Math.hypot(px,py)} 0)`} d="M-13 -7L0 0L-13 7"/>}
            </g> : <polyline points={Array.from({length:521},(_,i) => `${i-260},${-30*f((i-260)/30)}`).join(' ')} />}
            <circle cx={px*30} cy={-py*30} r="5" fill="currentColor" />
          </g>
        </svg>
        <p className="mt-3 text-center tabular-nums">({px.toFixed(2)}, {py.toFixed(2)}) {Math.abs(py)>6.66 && t('Point outside view', '点在视野外')}</p>
      </div>
      <div className="space-y-3">
        <h3 className="text-xl font-semibold">{formulas[model]}</h3>
        <p className="text-sm text-muted-foreground">{descriptions[model]}</p>
        {slider('a',a,setA,model === 1 ? 0.25 : -3,3)}
        {slider(vector ? 'b' : model === 2 ? 'ω' : 'h',b,setB,model === 2 ? 0.25 : -3,3)}
        {slider(vector ? 'k' : 'x',x,setX,vector ? -2 : -6,vector ? 2 : 6)}
        <Button variant="outline" onClick={() => reset(model)}>{t('Reset graph', '重置图像')}</Button>
      </div>
    </div>
    <Link className="inline-block text-primary underline" to="/practice?track=precalculus">{t('Practice by topic', '按知识点练习')} →</Link>
  </section>;
}
