import { useState } from 'react';
import { area, Chart, COLORS, curve, fmt, path } from './chart';
import { normCdf, normInv, normPdf, tCdf, tInv, tPdf } from './stats';
import { Choice, Slider, Stat, Toggle, Legend } from './ui';

type Tails = 'two' | 'right' | 'left';
const X: [number, number] = [-4.5, 4.5];

export function HypothesisTest() {
  const [dist, setDist] = useState<'z' | 't'>('z');
  const [df, setDf] = useState(10);
  const [obs, setObs] = useState(2.1);
  const [tails, setTails] = useState<Tails>('two');
  const [alpha, setAlpha] = useState(0.05);
  const [showReject, setShowReject] = useState(true);

  const pdf = (x: number) => (dist === 'z' ? normPdf(x) : tPdf(x, df));
  const cdf = (x: number) => (dist === 'z' ? normCdf(x) : tCdf(x, df));
  const inv = (p: number) => (dist === 'z' ? normInv(p) : tInv(p, df));

  const pValue = tails === 'two' ? 2 * (1 - cdf(Math.abs(obs))) : tails === 'right' ? 1 - cdf(obs) : cdf(obs);
  const crit = tails === 'two' ? inv(1 - alpha / 2) : inv(1 - alpha);
  // Regions as [lo, hi] intervals on the x axis
  const pRegions: [number, number][] = tails === 'two' ? [[X[0], -Math.abs(obs)], [Math.abs(obs), X[1]]] : tails === 'right' ? [[obs, X[1]]] : [[X[0], obs]];
  const rRegions: [number, number][] = tails === 'two' ? [[X[0], -crit], [crit, X[1]]] : tails === 'right' ? [[crit, X[1]]] : [[X[0], -crit]];
  const critLines = tails === 'two' ? [-crit, crit] : tails === 'right' ? [crit] : [-crit];
  const reject = pValue <= alpha;
  const sym = dist === 'z' ? 'z' : 't';

  return (
    <div>
      <div className="w-controls">
        <Choice label="Test statistic" value={dist} onChange={setDist} options={[{ value: 'z', label: 'z (normal)' }, { value: 't', label: 't' }]} />
        {dist === 't' && <Slider label="Degrees of freedom" value={df} min={1} max={60} onChange={setDf} />}
        <Choice label="Alternative" value={tails} onChange={setTails} options={[{ value: 'two', label: 'Two-sided ≠' }, { value: 'right', label: 'Right >' }, { value: 'left', label: 'Left <' }]} />
      </div>
      <div className="w-controls">
        <Slider label={`Observed ${sym}`} value={obs} min={-4} max={4} step={0.01} onChange={setObs} show={obs.toFixed(2)} />
        <Choice label="Significance level α" value={alpha} onChange={setAlpha} options={[0.1, 0.05, 0.01].map((a) => ({ value: a, label: String(a) }))} />
        <Toggle label="Show rejection region" checked={showReject} onChange={setShowReject} />
      </div>
      <Chart label={`Null distribution with p-value ${pValue.toFixed(4)} shaded`} height={250} xd={X} yd={[0, 0.43]} xLabel={`${sym} under H₀`} yLabel="density">
        {(f) => <g>
          {showReject && rRegions.map(([a, b], i) => <path key={`r${i}`} d={area(curve(pdf, Math.max(a, X[0]), Math.min(b, X[1]), 60), f)} fill={COLORS.bad} opacity={0.22} />)}
          {pRegions.map(([a, b], i) => <path key={`p${i}`} d={area(curve(pdf, a, b, 80), f)} fill={COLORS.accent} opacity={0.45} />)}
          <path d={path(curve(pdf, X[0], X[1], 240), f)} fill="none" stroke="#1d1f23" strokeWidth={1.8} />
          {showReject && critLines.map((c) => <line key={c} x1={f.x(c)} x2={f.x(c)} y1={f.y(0)} y2={f.y(0.36)} stroke={COLORS.bad} strokeDasharray="4 3" />)}
          <line x1={f.x(obs)} x2={f.x(obs)} y1={f.y(0)} y2={f.y(0.4)} stroke={COLORS.accent} strokeWidth={2} />
          <text x={f.x(obs)} y={f.y(0.405)} textAnchor="middle" className="w-tick strong">observed {fmt(obs)}</text>
        </g>}
      </Chart>
      <Legend items={[{ color: COLORS.accent, label: 'p-value area (as or more extreme than observed)' }, ...(showReject ? [{ color: COLORS.bad, label: `rejection region (area α = ${alpha})` }] : [])]} />
      <div className="w-controls">
        <Stat label="p-value" value={pValue < 0.0001 ? '< 0.0001' : pValue.toFixed(4)} tone="accent" />
        <Stat label="Critical value" value={critLines.map((c) => fmt(c, 3)).join(' / ')} />
        <Stat label="Decision at α" value={reject ? 'Reject H₀' : 'Fail to reject H₀'} />
      </div>
      <p className="small muted">The p-value is the probability, <em>assuming H₀ is true</em>, of a statistic at least as extreme as the one observed. It is not the probability that H₀ is true. {dist === 't' && 'With few degrees of freedom the t curve has fatter tails, so the same statistic gives a larger p-value.'}</p>
    </div>
  );
}
