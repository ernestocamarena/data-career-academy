import { useState } from 'react';
import { COLORS } from './chart';
import { Choice, Legend, Slider, Stat } from './ui';

type Scenario = 'fraud' | 'health';
const SCEN = {
  fraud: { base: 1, sens: 95, spec: 95, who: 'transactions', cond: 'fraudulent', pos: 'flagged by the model', baseLabel: 'Fraud rate' },
  health: { base: 2, sens: 90, spec: 93, who: 'people screened', cond: 'have the disease', pos: 'test positive', baseLabel: 'Prevalence' },
};
const COLS = 40, ROWS = 25; // 1,000 squares

export function BayesBox() {
  const [sc, setSc] = useState<Scenario>('fraud');
  const [base, setBase] = useState(SCEN.fraud.base);
  const [sens, setSens] = useState(SCEN.fraud.sens);
  const [spec, setSpec] = useState(SCEN.fraud.spec);
  const s = SCEN[sc];
  const choose = (k: Scenario) => { setSc(k); setBase(SCEN[k].base); setSens(SCEN[k].sens); setSpec(SCEN[k].spec); };

  // Exact probabilities (Bayes' rule)
  const b = base / 100, se = sens / 100, sp = spec / 100;
  const ppv = (b * se) / (b * se + (1 - b) * (1 - sp));
  const npv = ((1 - b) * sp) / ((1 - b) * sp + b * (1 - se));
  // Natural frequencies out of 1,000
  const cond = Math.round(1000 * b), tp = Math.round(cond * se), fn = cond - tp;
  const neg = 1000 - cond, fp = Math.round(neg * (1 - sp)), tn = neg - fp;
  const cells = [...Array(tp).fill('tp'), ...Array(fn).fill('fn'), ...Array(fp).fill('fp'), ...Array(tn).fill('tn')] as ('tp' | 'fn' | 'fp' | 'tn')[];
  const color = { tp: COLORS.bad, fn: '#f0a99d', fp: COLORS.warn, tn: '#e4e7ee' };
  const size = 14, gap = 2;

  return (
    <div>
      <div className="w-controls">
        <Choice label="Example" value={sc} onChange={choose} options={[{ value: 'fraud', label: 'Fraud detection' }, { value: 'health', label: 'Healthcare screening' }]} />
      </div>
      <div className="w-controls">
        <Slider label={s.baseLabel + ' (base rate)'} value={base} min={0.1} max={50} step={0.1} onChange={setBase} show={`${base}%`} />
        <Slider label="Sensitivity (true positive rate)" value={sens} min={50} max={100} step={0.5} onChange={setSens} show={`${sens}%`} />
        <Slider label="Specificity (true negative rate)" value={spec} min={50} max={100} step={0.5} onChange={setSpec} show={`${spec}%`} />
      </div>
      <div className="w-chart-title">1,000 {s.who}, one square each</div>
      <div>
        <svg width={COLS * (size + gap)} height={ROWS * (size + gap)} viewBox={`0 0 ${COLS * (size + gap)} ${ROWS * (size + gap)}`} role="img" className="w-grid-svg"
          aria-label={`Of 1,000 ${s.who}: ${tp} true positives, ${fn} false negatives, ${fp} false positives, ${tn} true negatives`}>
          {cells.map((c, i) => <rect key={i} x={(i % COLS) * (size + gap)} y={Math.floor(i / COLS) * (size + gap)} width={size} height={size} rx={2} fill={color[c]} />)}
        </svg>
      </div>
      <Legend items={[
        { color: color.tp, label: `${s.cond}, ${s.pos}: ${tp} (true positive)` },
        { color: color.fn, label: `${s.cond}, missed: ${fn} (false negative)` },
        { color: color.fp, label: `not ${s.cond}, ${s.pos}: ${fp} (false positive)` },
        { color: color.tn, label: `not ${s.cond}, cleared: ${tn} (true negative)` },
      ]} />
      <div className="w-controls">
        <Stat label={`P(${s.cond} | ${s.pos}), i.e. precision / PPV`} value={`${(ppv * 100).toFixed(1)}%`} tone="accent" />
        <Stat label="Natural frequency" value={`${tp} of ${tp + fp} positives`} />
        <Stat label="P(not condition | negative), NPV" value={`${(npv * 100).toFixed(2)}%`} />
      </div>
      <p className="small muted">
        Bayes' rule: P(C | +) = P(+ | C)·P(C) / [P(+ | C)·P(C) + P(+ | not C)·P(not C)] = {se.toFixed(3)}·{b.toFixed(3)} / ({se.toFixed(3)}·{b.toFixed(3)} + {(1 - sp).toFixed(3)}·{(1 - b).toFixed(3)}).
        When the base rate is low, even an accurate test produces more false alarms than real cases. Raise the base rate and watch precision climb.
      </p>
    </div>
  );
}
