import { useState } from 'react';
import { area, Chart, COLORS, curve, fmt, path } from './chart';
import { binomPmf, normCdf, normPdf, poissonPmf } from './stats';
import { Choice, NumField, Slider, Stat } from './ui';

type Dist = 'normal' | 'binomial' | 'poisson' | 'uniform';

const DEFAULT_RANGE: Record<Dist, [number, number]> = { normal: [-1.96, 1.96], binomial: [3, 7], poisson: [0, 2], uniform: [0.25, 0.75] };

export function DistributionExplorer() {
  const [dist, setDist] = useState<Dist>('normal');
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [n, setN] = useState(10);
  const [p, setP] = useState(0.5);
  const [lambda, setLambda] = useState(3);
  const [umin, setUmin] = useState(0);
  const [umax, setUmax] = useState(1);
  const [[a, b], setAB] = useState<[number, number]>(DEFAULT_RANGE.normal);

  const pick = (d: Dist) => { setDist(d); setAB(DEFAULT_RANGE[d]); };
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const discrete = dist === 'binomial' || dist === 'poisson';

  let pdf: (x: number) => number, cdf: (x: number) => number, m: number, v: number, xd: [number, number];
  let ks: number[] = [];
  if (dist === 'normal') {
    pdf = (x) => normPdf(x, mu, sigma); cdf = (x) => normCdf(x, mu, sigma);
    m = mu; v = sigma ** 2; xd = [mu - 4 * sigma, mu + 4 * sigma];
  } else if (dist === 'uniform') {
    const L = Math.min(umin, umax), H = Math.max(umin, umax) + (umin === umax ? 0.1 : 0);
    pdf = (x) => (x >= L && x <= H ? 1 / (H - L) : 0);
    cdf = (x) => Math.min(1, Math.max(0, (x - L) / (H - L)));
    m = (L + H) / 2; v = (H - L) ** 2 / 12; xd = [L - (H - L) * 0.3, H + (H - L) * 0.3];
  } else if (dist === 'binomial') {
    pdf = (k) => binomPmf(k, n, p); cdf = () => 0;
    m = n * p; v = n * p * (1 - p);
    ks = Array.from({ length: n + 1 }, (_, k) => k); xd = [-0.7, n + 0.7];
  } else {
    pdf = (k) => poissonPmf(k, lambda); cdf = () => 0;
    m = lambda; v = lambda;
    const kmax = Math.ceil(lambda + 4 * Math.sqrt(lambda) + 3);
    ks = Array.from({ length: kmax + 1 }, (_, k) => k); xd = [-0.7, kmax + 0.7];
  }

  const prob = discrete
    ? ks.filter((k) => k >= lo && k <= hi).reduce((s, k) => s + pdf(k), 0) + (dist === 'poisson' && hi > ks[ks.length - 1] ? 1 - ks.reduce((s, k) => s + pdf(k), 0) : 0)
    : cdf(hi) - cdf(lo);
  const pts = discrete ? [] : curve(pdf, xd[0], xd[1], 240);
  const ymax = discrete ? Math.max(...ks.map(pdf)) : dist === 'uniform' ? pdf(m) : Math.max(...pts.map((q) => q[1]));
  const shade = discrete ? [] : curve(pdf, Math.max(lo, xd[0]), Math.min(hi, xd[1]), 120);
  const kLabel = discrete ? 'k (whole numbers)' : 'x';

  return (
    <div>
      <div className="w-controls">
        <Choice label="Distribution" value={dist} onChange={pick} options={[{ value: 'normal', label: 'Normal' }, { value: 'binomial', label: 'Binomial' }, { value: 'poisson', label: 'Poisson' }, { value: 'uniform', label: 'Uniform' }]} />
      </div>
      <div className="w-controls">
        {dist === 'normal' && <>
          <Slider label="Mean μ" value={mu} min={-10} max={10} step={0.5} onChange={setMu} />
          <Slider label="Std dev σ" value={sigma} min={0.2} max={5} step={0.1} onChange={setSigma} />
        </>}
        {dist === 'binomial' && <>
          <Slider label="Trials n" value={n} min={1} max={60} onChange={setN} />
          <Slider label="Success probability p" value={p} min={0} max={1} step={0.01} onChange={setP} />
        </>}
        {dist === 'poisson' && <Slider label="Rate λ (events per interval)" value={lambda} min={0.5} max={30} step={0.5} onChange={setLambda} />}
        {dist === 'uniform' && <>
          <Slider label="Minimum" value={umin} min={-5} max={5} step={0.5} onChange={setUmin} />
          <Slider label="Maximum" value={umax} min={-5} max={5} step={0.5} onChange={setUmax} />
        </>}
      </div>
      <Chart label={`${dist} ${discrete ? 'probability mass' : 'density'} with P(${fmt(lo)} ≤ X ≤ ${fmt(hi)}) = ${prob.toFixed(4)} shaded`} xd={xd} yd={[0, ymax * 1.1 || 1]} xLabel={kLabel} yLabel={discrete ? 'P(X = k)' : 'density'}>
        {(f) => discrete ? (
          <g>{ks.map((k) => {
            const inside = k >= lo && k <= hi;
            const bw = Math.max(1, Math.min(28, (f.x(1) - f.x(0)) * 0.7));
            return <rect key={k} x={f.x(k) - bw / 2} width={bw} y={f.y(pdf(k))} height={f.y(0) - f.y(pdf(k))} fill={inside ? COLORS.accent : COLORS.light} />;
          })}</g>
        ) : (
          <g>
            <path d={area(shade, f)} fill={COLORS.accent} opacity={0.28} />
            <path d={path(pts, f)} fill="none" stroke={COLORS.accent} strokeWidth={2} />
            {[lo, hi].map((x, i) => x >= xd[0] && x <= xd[1] && <line key={i} x1={f.x(x)} x2={f.x(x)} y1={f.y(0)} y2={f.t} stroke={COLORS.accent} strokeDasharray="4 3" />)}
          </g>
        )}
      </Chart>
      <div className="w-controls">
        <NumField label="a (lower)" value={a} step={discrete ? 1 : 0.1} onChange={(x) => setAB([x, b])} />
        <NumField label="b (upper)" value={b} step={discrete ? 1 : 0.1} onChange={(x) => setAB([a, x])} />
        <Stat label={`P(${fmt(lo)} ≤ X ≤ ${fmt(hi)})`} value={prob.toFixed(4)} tone="accent" />
        <Stat label="Mean E[X]" value={fmt(m, 3)} />
        <Stat label="Variance" value={fmt(v, 3)} />
        <Stat label="Std dev" value={fmt(Math.sqrt(v), 3)} />
      </div>
      <p className="small muted">
        {discrete
          ? 'Discrete: probability sits on whole numbers, so P(a ≤ X ≤ b) adds up the bars from a to b (inclusive).'
          : 'Continuous: probability is the area under the curve, so P(X = one exact value) is 0 and only ranges have probability.'}
      </p>
    </div>
  );
}
