import { useMemo, useRef, useState } from 'react';
import { getTables } from '../../lib/sqlEngine';
import { Bars, Chart, COLORS, curve, fmt, path } from './chart';
import { histogram, mean, mulberry32, normPdf, sd } from './stats';
import { Choice, Slider, Stat } from './ui';

type Pop = 'wait' | 'charges';

function population(kind: Pop): number[] {
  if (kind === 'charges') {
    const t = getTables().find((x) => x.name === 'encounters')!;
    const i = t.columns.findIndex((c) => c.name === 'total_charge');
    return t.rows.map((r) => Number(r[i])).filter((v) => Number.isFinite(v));
  }
  // Exponential-like ER wait times (minutes), mean ≈ 20: heavily right-skewed.
  const rng = mulberry32(7);
  return Array.from({ length: 4000 }, () => Math.round(-20 * Math.log(1 - rng()) * 10) / 10);
}

export function CltSimulator() {
  const [kind, setKind] = useState<Pop>('wait');
  const [n, setN] = useState(5);
  const [means, setMeans] = useState<number[]>([]);
  const [seed, setSeed] = useState(1);
  const rng = useRef(mulberry32(seed));

  const pop = useMemo(() => population(kind), [kind]);
  const mu = mean(pop), sigma = sd(pop, false);
  const pmin = Math.min(...pop), pmax = Math.max(...pop);
  const se = sigma / Math.sqrt(n);

  const reset = (s = seed) => { rng.current = mulberry32(s); setMeans([]); };
  const draw = (k: number) => {
    const out: number[] = [];
    for (let j = 0; j < k; j++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += pop[Math.floor(rng.current() * pop.length)];
      out.push(s / n);
    }
    setMeans((m) => [...m, ...out].slice(-20000));
  };

  const popHi = kind === 'charges' ? Math.min(pmax, mu + 5 * sigma) : pmax;
  const popHist = histogram(pop, pmin, popHi, 40);
  const mLo = Math.max(pmin, mu - 4.2 * se), mHi = Math.min(popHi, mu + 4.2 * se);
  const mHist = histogram(means, mLo, mHi, 30);
  const normalCurve = curve((x) => normPdf(x, mu, se) * means.length * mHist.width, mLo, mHi);
  const yMaxMeans = Math.max(1, ...mHist.counts, means.length ? normPdf(mu, mu, se) * means.length * mHist.width : 0);
  const unit = kind === 'charges' ? '$' : 'min';
  const show = (v: number) => (kind === 'charges' ? `$${fmt(v)}` : `${fmt(v, 1)} min`);

  return (
    <div>
      <div className="w-controls">
        <Choice label="Population" value={kind} onChange={(k) => { setKind(k); reset(); }} options={[{ value: 'wait', label: 'ER wait times (skewed)' }, { value: 'charges', label: 'Real: encounter total_charge' }]} />
        <Slider label="Sample size n" value={n} min={1} max={100} onChange={(v) => { setN(v); reset(); }} />
      </div>
      <div className="w-controls">
        <button className="btn" onClick={() => draw(1)}>Draw 1 sample</button>
        <button className="btn" onClick={() => draw(100)}>Draw 100</button>
        <button className="btn primary" onClick={() => draw(1000)}>Draw 1,000</button>
        <button className="btn ghost" onClick={() => { const s = seed + 1; setSeed(s); reset(s); }}>Clear & reseed</button>
      </div>
      <div className="w-grid2">
        <div>
          <div className="w-chart-title">Population ({pop.length.toLocaleString()} values{kind === 'charges' && popHi < pmax ? ', long tail cut off' : ''})</div>
          <Chart label="Histogram of the skewed population" height={200} xd={[pmin, popHi]} yd={[0, Math.max(...popHist.counts) * 1.08]} xLabel={unit === '$' ? 'charge ($)' : 'wait (min)'} yLabel="count">
            {(f) => <g><Bars f={f} h={popHist} fill={COLORS.light} /><line x1={f.x(mu)} x2={f.x(mu)} y1={f.t} y2={f.y(0)} stroke={COLORS.bad} strokeDasharray="4 3" /></g>}
          </Chart>
        </div>
        <div>
          <div className="w-chart-title">Means of {means.length.toLocaleString()} samples (each of n = {n})</div>
          <Chart label={`Histogram of ${means.length} sample means with normal approximation`} height={200} xd={[mLo, mHi]} yd={[0, yMaxMeans * 1.1]} xLabel="sample mean" yLabel="count">
            {(f) => <g>
              <Bars f={f} h={mHist} fill={COLORS.accent2} />
              {means.length > 0 && <path d={path(normalCurve, f)} fill="none" stroke={COLORS.bad} strokeWidth={2} />}
              {means.length === 0 && <text x={(f.l + f.w - f.r) / 2} y={f.h / 2 - 10} textAnchor="middle" className="w-tick">Draw samples to build this histogram</text>}
            </g>}
          </Chart>
        </div>
      </div>
      <div className="w-controls">
        <Stat label="Population mean μ" value={show(mu)} />
        <Stat label="Population SD σ" value={show(sigma)} />
        <Stat label="Theory: SE = σ/√n" value={show(se)} tone="accent" />
        <Stat label="Observed SD of the means" value={means.length > 1 ? show(sd(means)) : '–'} tone="accent" />
        <Stat label="Mean of the means" value={means.length ? show(mean(means)) : '–'} />
      </div>
      <p className="small muted">Red curve: the normal approximation N(μ, σ/√n) that the Central Limit Theorem predicts. Red dashed line on the left: μ.</p>
    </div>
  );
}
