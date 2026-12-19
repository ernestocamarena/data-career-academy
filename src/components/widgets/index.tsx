/** Registry of interactive widgets that lessons can embed with `widgets: ['id', ...]`. */
import type { FC } from 'react';
import { AbPower } from './AbPower';
import { BayesBox } from './BayesBox';
import { CiCoverage } from './CiCoverage';
import { CltSimulator } from './CltSimulator';
import { CorrelationCausation } from './CorrelationCausation';
import { DistributionExplorer } from './DistributionExplorer';
import { HypothesisTest } from './HypothesisTest';
import type { WidgetId } from './ids';
import { RegressionPlayground } from './RegressionPlayground';

export { WIDGET_IDS } from './ids';

export const WIDGETS: Record<WidgetId, { title: string; tryThis: string; Component: FC }> = {
  'distribution-explorer': { title: 'Distribution explorer', tryThis: 'Find P(−1 ≤ X ≤ 1) for a standard normal (about 68%), then switch to Binomial and see how n and p change the shape.', Component: DistributionExplorer },
  'clt-simulator': { title: 'Central Limit Theorem simulator', tryThis: 'With n = 1 draw 1,000 samples (skewed), then set n = 30 and draw again: the means look normal and their SD matches σ/√n.', Component: CltSimulator },
  'ci-coverage': { title: 'Confidence interval coverage', tryThis: 'Click "Add 1,000" a few times: coverage settles near the confidence level. Then switch to 80% and watch the intervals shrink and miss more.', Component: CiCoverage },
  'hypothesis-test': { title: 'Hypothesis test visualizer', tryThis: 'Set the observed statistic to 1.8 and compare the two-sided and one-sided p-values at α = 0.05.', Component: HypothesisTest },
  'ab-power': { title: 'A/B test sample size & power', tryThis: 'Halve the minimum detectable effect and see the required sample size roughly quadruple. Then turn on the peeking simulation.', Component: AbPower },
  'bayes-box': { title: 'Bayes box: base rates & false positives', tryThis: 'Keep 95% sensitivity and specificity but drop the base rate to 0.5%: most flagged cases are now false alarms.', Component: BayesBox },
  'regression-playground': { title: 'Regression playground', tryThis: 'Move your slope and height sliders to get your SSE as low as you can, then press "Snap to best fit". Finally add the outlier.', Component: RegressionPlayground },
  'correlation-vs-causation': { title: "Correlation vs causation (Simpson's paradox)", tryThis: 'Slide the confounder strength from 0 to 1 and watch the overall correlation flip sign while each age group stays negative.', Component: CorrelationCausation },
};

/** Renders one widget in a card; unknown ids render nothing. */
export function Widget({ id }: { id: string }) {
  const w = (WIDGETS as Record<string, (typeof WIDGETS)[WidgetId] | undefined>)[id];
  if (!w) return null;
  return (
    <section className="card widget" aria-label={w.title}>
      <div className="eyebrow">Interactive</div>
      <h2>{w.title}</h2>
      <p className="small w-try"><strong>Try this:</strong> {w.tryThis}</p>
      <w.Component />
    </section>
  );
}
