/**
 * Ids of the interactive widgets a lesson can embed via `Lesson.widgets`.
 * Kept React-free so the content checker (scripts/check-content.mts) can import it.
 */
export const WIDGET_IDS = [
  'distribution-explorer',
  'clt-simulator',
  'ci-coverage',
  'hypothesis-test',
  'ab-power',
  'bayes-box',
  'regression-playground',
  'correlation-vs-causation',
] as const;

export type WidgetId = (typeof WIDGET_IDS)[number];
