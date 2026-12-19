import type { Lesson, Track } from '../types';
import { orientationLessons } from './tracks/orientation';
import { sqlLessons } from './tracks/sql';
import { sqlIntermediateLessons } from './tracks/sql-intermediate';
import { sqlWindowLessons } from './tracks/sql-window';
import { sqlInterviewLessons } from './tracks/sql-interview';
import { excelEssentialsLessons } from './tracks/excel-essentials';
import { excelAnalysisLessons } from './tracks/excel-analysis';

const planned = (id: string, title: string, summary: string, plannedLessons: string[]) => ({ id, title, summary, lessons: [], plannedLessons });

export const tracks: Track[] = [
  {
    id: 'orientation', title: 'Orientation', short: 'Start', phase: 'Foundations',
    description: 'The data career landscape, your target markets, and how to learn effectively here.',
    why: 'Aim your effort at what employers in Chicago, Austin and LA actually hire for.',
    modules: [{ id: 'orientation-m1', title: 'Getting started', summary: 'Roles, learning method, job postings.', lessons: orientationLessons }],
  },
  {
    id: 'ai', title: 'AI Literacy for Analysts', short: 'AI', phase: 'Foundations',
    description: 'How AI tools work, where they fail, and how to use them safely, so every later "AI in practice" lesson builds on solid ground.',
    why: '45% of data job postings mention AI, but employers want judgment (verifying output, protecting data), not buzzwords.',
    modules: [
      planned('ai-m1', 'AI fundamentals for analysts', 'Short and practical: fundamentals stay the core of this platform.', [
        'How LLMs work: tokens, next-token prediction, context windows, non-determinism',
        'Hallucination and the "jagged frontier": a verification habit for AI output',
        'Data privacy and responsible use: PHI/PII, HIPAA, approved tools, de-identified prompts',
        'Grounding and RAG: why AI connected to company data still makes mistakes',
        'Evaluating AI systems: offline evals vs A/B tests, bias, fairness and regulation overview',
      ]),
    ],
  },
  {
    id: 'sql', title: 'SQL', short: 'SQL', phase: 'Analyst core',
    description: 'Query real healthcare, finance and product databases, from SELECT through window functions and interview patterns.',
    why: 'The most-requested skill in analyst postings (roughly 55–75% across 2025–26 studies) and in nearly every interview loop.',
    modules: [
      { id: 'sql-m1', title: 'SQL foundations', summary: 'SELECT, filtering, sorting, aggregation, grouping, NULLs, CASE and JOINs.', lessons: sqlLessons },
      { id: 'sql-m2', title: 'Intermediate SQL', summary: 'Subqueries, CTEs, dates, strings, set operations and self joins.', lessons: sqlIntermediateLessons },
      { id: 'sql-m3', title: 'Window functions', summary: 'The most common "advanced" interview topic.', lessons: sqlWindowLessons },
      { id: 'sql-m4', title: 'Interview SQL', summary: 'Real interview question patterns in your three domains, ending with timed mock screens.', lessons: sqlInterviewLessons },
      planned('sql-m5', 'SQL on the job', 'What postings call "controls" and event data, plus working with AI.', [
        'Data-quality controls: reconciliation, row-count and total checks',
        'Event-level data: sessions and product analytics schemas',
        'AI in practice: AI-drafted SQL, trust but verify (find the planted bugs)',
      ]),
    ],
  },
  {
    id: 'excel', title: 'Excel', short: 'Excel', phase: 'Analyst core',
    description: 'Spreadsheet skills analysts use daily: formulas, lookups, pivot tables, cleaning and charts, done in real Excel with practice files.',
    why: '"Advanced Excel" (pivots, XLOOKUP, Power Query, dynamic arrays) is a core requirement, especially in finance and healthcare.',
    modules: [
      { id: 'excel-m1', title: 'Excel essentials', summary: 'Formulas, references, conditional logic, lookups, text and dates.', lessons: excelEssentialsLessons },
      { id: 'excel-m2', title: 'Analysis in Excel', summary: 'Tables, pivot tables, cleaning with Power Query, charts and a finance case study.', lessons: excelAnalysisLessons },
      planned('excel-m3', 'Advanced Excel', 'What employers mean by "advanced", aligned with the MO-201 Excel Expert objectives.', [
        'Dynamic arrays: FILTER, SORT, UNIQUE, SEQUENCE and spill ranges',
        'LET, LAMBDA and formula auditing',
        'What-if analysis: Goal Seek, Scenario Manager, data tables, Solver',
        'Data model and Power Pivot (bridge to Power BI)',
        'Financial functions: PMT, NPV, IRR, XNPV',
        'Data validation, protection and workbook hygiene',
        'Macros awareness: record and read a simple macro (optional)',
        'Case study: healthcare claims and readmissions workbook',
        'AI in practice: Copilot, Agent Mode and Python in Excel, and how to check them',
      ]),
    ],
  },
  {
    id: 'powerbi', title: 'Power BI (PL-300 prep)', short: 'Power BI', phase: 'Analyst core',
    certification: 'Microsoft PL-300: Power BI Data Analyst Associate (skills measured as of April 2026)',
    description: 'Hands-on labs in Power BI Desktop (Windows), mapped to the PL-300 skills outline, with practice exams.',
    why: 'Most analyst postings ask for a BI tool, and Power BI is the most common one in enterprise, healthcare and finance.',
    modules: [
      planned('pbi-m1', 'Prepare the data (PL-300, 25–30%)', 'Get, profile, clean, transform and load data with Power Query.', [
        'Power BI Desktop tour',
        'Connecting to data: credentials, privacy levels, Import vs DirectQuery vs Dual, parameters',
        'Profiling data quality: column statistics, nulls and errors',
        'Shaping tables: types, columns, pivot/unpivot, grouping',
        'Building fact and dimension tables (reference vs duplicate queries)',
        'Combining queries: merge, append, keys and load settings',
      ]),
      planned('pbi-m2', 'Model the data (PL-300, 25–30%)', 'Star schemas, relationships, DAX and performance.', [
        'Star schema design, date tables and role-playing dimensions',
        'Relationships: cardinality and cross-filter direction',
        'DAX basics: measures vs calculated columns vs calculated tables',
        'CALCULATE and filter context',
        'Time intelligence and semi-additive measures (balances)',
        'Calculation groups and visual calculations',
        'Performance Analyzer and DAX query view',
      ]),
      planned('pbi-m3', 'Visualize and analyze (PL-300, 25–30%)', 'Reports that answer questions and tell a story.', [
        'Building report visuals, themes and conditional formatting',
        'Interactivity: slicers, sync slicers, drill-through, bookmarks, tooltips, selection pane',
        'Usability: navigation, mobile layout and accessibility',
        'Finding patterns: grouping, binning, clustering, forecasting, outliers, AI visuals',
        'Paginated vs interactive reports, and Analyze in Excel',
        'AI in practice: Copilot narratives, report pages and model summaries (on the exam), and how to verify them',
      ]),
      planned('pbi-m4', 'Manage and secure (PL-300, 15–20%)', 'Power BI Service, distribution and governance.', [
        'Workspaces, roles and apps',
        'Subscriptions, alerts and endorsement',
        'Refresh and gateways',
        'Security: row-level security, item access and sensitivity labels',
      ]),
      planned('pbi-m5', 'PL-300 exam prep', 'Practice exams and strategy.', ['Exam format, case studies, strategy and free renewal', 'Practice exam 1', 'Practice exam 2', 'Final review of weak areas']),
    ],
  },
  {
    id: 'viz', title: 'Visualization & Storytelling', short: 'Viz', phase: 'Analyst core',
    description: 'Choosing the right chart, designing dashboards, presenting a recommendation, plus a Tableau crash course.',
    why: 'Communication and storytelling show up in nearly every posting, and Tableau is about as common as Power BI.',
    modules: [
      planned('viz-m1', 'Data storytelling', 'From analysis to action.', ['Choosing the right chart', 'Decluttering and emphasis', 'Dashboard design principles', 'Structuring a recommendation', 'Presenting to stakeholders']),
      planned('viz-m2', 'Tableau crash course', 'Transferable BI skills in a second tool (Tableau Public is free).', ['Tableau Public: connecting data and building views', 'Calculated fields and LOD basics', 'Building and publishing a dashboard']),
    ],
  },
  {
    id: 'stats', title: 'Statistics & Probability', short: 'Stats', phase: 'Analyst core',
    description: 'A refresher on your intro stats class, then the inference, regression and experimentation used on the job.',
    why: 'Expected for product roles, core for data science; A/B testing is a staple of product and DS interviews.',
    modules: [
      planned('stats-m1', 'Descriptive statistics', 'Summaries and distributions (review).', ['Center and spread', 'Distributions and skew', 'Percentiles and outliers', "Correlation (and why it isn't causation)"]),
      planned('stats-m2', 'Probability', 'The foundation of inference.', ['Probability rules', 'Conditional probability and Bayes', 'Binomial and normal distributions', 'Central limit theorem', 'Probability interview practice (expected value, combinatorics)']),
      planned('stats-m3', 'Inference', 'Drawing conclusions from samples.', ['Sampling and bias', 'Confidence intervals', 'Bootstrap and simulation-based inference', 'Hypothesis tests and p-values', 't-tests and chi-square tests', 'Statistical vs practical significance']),
      planned('stats-m4', 'Regression', 'Explaining relationships, and the bridge into ML.', ['Simple linear regression', 'Multiple regression: dummies, interactions, interpretation', 'Regression diagnostics: assumptions and multicollinearity']),
      planned('stats-m5', 'Experimentation (A/B testing)', 'How tech companies make decisions.', ['Designing an A/B test: metrics, guardrails, randomization unit', 'Sample size and power', 'Analyzing results (Python lab)', 'Experiment health checks: sample ratio mismatch, peeking, multiple testing', 'Advanced awareness: CUPED, ratio metrics, network effects']),
      planned('stats-m6', 'Causal thinking', 'When you cannot run an experiment (common in healthcare).', ['Confounding and observational data', "Difference-in-differences and natural experiments", "Simpson's paradox", 'AI in practice: when AI-generated "insights" mislead']),
    ],
  },
  {
    id: 'python', title: 'Python for Data', short: 'Python', phase: 'Analyst core',
    description: 'Python fundamentals, then pandas, visualization and statistics libraries, run right in your browser.',
    why: 'In roughly 40–55% of analyst postings, expected in product roles, and required for data science.',
    modules: [
      planned('py-m1', 'Python fundamentals', 'Refresh the core language.', ['Variables, types and operators', 'Lists, dicts and loops', 'Functions', 'Comprehensions and errors']),
      planned('py-m2', 'pandas', "The analyst's workhorse.", ['DataFrames and Series', 'Selecting and filtering', 'groupby and aggregation', 'Merging and reshaping', 'Cleaning: missing values, types, duplicates', 'Dates and time series', 'SQL from Python']),
      planned('py-m3', 'Analysis in Python', 'Plots, statistics and the take-home workflow.', ['Plotting with matplotlib', 'Statistical plots with seaborn', 'scipy.stats and statsmodels', 'Exploratory data analysis workflow', 'Working with APIs and JSON', 'Take-home project: an end-to-end notebook']),
      planned('py-m4', 'AI in practice', 'Coding with an assistant without losing the fundamentals.', ['Coding with an AI assistant: read, test, verify (debug an AI-written cleaning script)']),
    ],
  },
  {
    id: 'tools', title: 'Tools of the Trade', short: 'Tools', phase: 'Analyst+',
    description: 'Git and GitHub for your portfolio, and exposure to the modern data stack: cloud warehouses and dbt.',
    why: 'Git keeps your portfolio professional; warehouse and dbt exposure is a plus in about a quarter of postings.',
    modules: [
      planned('tools-m1', 'Git and GitHub', 'Start early so every project is versioned.', ['Git basics: commits, branches, history', 'GitHub portfolio repos and READMEs']),
      planned('tools-m2', 'Modern data stack', 'Exposure level: what it is and how analysts use it.', ['Cloud warehouses: BigQuery sandbox and Snowflake', 'dbt concepts: models, tests, documentation', 'Jupyter notebooks and reproducible analysis']),
    ],
  },
  {
    id: 'business', title: 'Business & Domain Analytics', short: 'Business', phase: 'Analyst+',
    description: 'Metrics, domain knowledge for healthcare, finance and product, AI in each industry, and case interviews.',
    why: 'Domain knowledge and business case questions separate candidates; they show up in most analyst interviews.',
    modules: [
      planned('biz-m1', 'Metrics and thinking', 'How businesses measure success.', ['KPIs and metric trees', 'Funnels and conversion', 'Cohorts and retention', 'Unit economics (CAC, LTV, churn)']),
      planned('biz-m2', 'Domain primers', 'Speak the language of your target industries.', [
        'Healthcare: claims, EHR/Epic data concepts, ICD-10/CPT, HEDIS and CMS Stars, HIPAA',
        'Finance: risk, fraud, P&L, data governance, controls and regulatory reporting',
        'Product: event data, engagement metrics, experimentation culture',
        'AI across healthcare, finance and product: real uses, evidence vs hype',
      ]),
      planned('biz-m3', 'Case interviews', 'Structured problem solving.', ['Framework for analytics cases', 'Metric-drop investigations', 'Designing metrics for an AI feature', 'Practice cases']),
    ],
  },
  {
    id: 'mathml', title: 'Math for ML (review)', short: 'Math', phase: 'Data science',
    description: 'A short refresher (about 3 hours) on what ML needs: linear algebra, the calculus you know applied to optimization, and likelihood.',
    why: 'Helps you understand and explain models; product data science interviews rarely test calculus directly.',
    modules: [
      planned('math-m1', 'Linear algebra', 'Vectors and matrices for data.', ['Vectors, dot products and distance', 'Matrices and data as matrices', 'Intuition for eigenvectors and PCA']),
      planned('math-m2', 'Calculus and likelihood', 'Applying calculus you already know.', ['Derivatives, partial derivatives and gradients', 'Gradient descent', 'Loss functions and likelihood']),
    ],
  },
  {
    id: 'ml', title: 'Machine Learning', short: 'ML', phase: 'Data science',
    description: 'Supervised and unsupervised learning with scikit-learn, benchmarked against Google\'s ML Crash Course, plus responsible ML for regulated industries.',
    why: 'The core of data scientist roles; healthcare and finance also need models that are fair, explainable and monitored.',
    modules: [
      planned('ml-m1', 'ML foundations', 'How learning from data works.', ["What ML is (and isn't)", 'Train/test split and cross-validation', 'Bias-variance, overfitting and regularization', 'Feature engineering: numerical and categorical data', 'Data leakage and scikit-learn pipelines']),
      planned('ml-m2', 'Supervised learning', 'Prediction.', ['Linear and logistic regression', 'Decision trees and random forests', 'Gradient boosting', 'Evaluation: precision/recall, ROC-AUC, calibration', 'Choosing a threshold for the business (fraud, readmissions)', 'Imbalanced data']),
      planned('ml-m3', 'Unsupervised learning', 'Finding structure.', ['Clustering (k-means)', 'Dimensionality reduction (PCA)', 'Anomaly detection (fraud)', 'Customer segmentation project']),
      planned('ml-m4', 'Modern and responsible ML', 'From notebook to impact in regulated industries.', ['Neural networks and embeddings (concepts)', 'How LLMs work and when classic ML is the better choice', 'Interpreting models: feature importance, SHAP, reason codes', 'Fairness: subgroup metrics and proxy bias', 'Models in production: monitoring, drift, model risk management', 'Time series forecasting', 'Communicating model results']),
    ],
  },
  {
    id: 'career', title: 'Career Launch', short: 'Career', phase: 'Career',
    description: 'Portfolio projects in your target domains, resume, LinkedIn and mock interviews.',
    why: 'This is what turns skills into offers.',
    modules: [
      planned('career-m1', 'Portfolio', 'One strong project per target industry.', ['Project 1: Hospital readmissions analysis (SQL + Power BI)', 'Project 2: Bank fraud and customer analysis (SQL + Excel)', 'Project 3: Product funnel and retention (SQL + Python)', 'Project 4: A/B test analysis (Python + stats)', 'Project 5: Churn prediction model (ML)', 'Publishing projects on GitHub (with an "AI use" note)']),
      planned('career-m2', 'Getting hired', 'Applications and interviews.', ['Analyst resume and LinkedIn', 'Entry-level, contract and internship paths (internships often require student status)', 'Behavioral interviews (STAR)', 'Talking about AI use in interviews', 'Technical interview strategy', 'Mock interview loops']),
    ],
  },
];

// ---------- lookups ----------

export interface LessonRef {
  lesson: Lesson;
  track: Track;
  moduleIndex: number;
  index: number; // index within track (built lessons only)
}

const lessonIndex = new Map<string, LessonRef>();
const questionIndex = new Map<string, { lessonId: string; trackId: string }>();
for (const track of tracks) {
  let i = 0;
  track.modules.forEach((m, mi) => {
    for (const lesson of m.lessons) {
      lessonIndex.set(lesson.id, { lesson, track, moduleIndex: mi, index: i++ });
      for (const q of [...lesson.quiz, ...lesson.practice]) questionIndex.set(q.id, { lessonId: lesson.id, trackId: track.id });
    }
  });
}

export function getLesson(id: string): LessonRef | undefined {
  return lessonIndex.get(id);
}

export function trackLessons(track: Track): Lesson[] {
  return track.modules.flatMap((m) => m.lessons);
}

/** Total lessons, counting planned ones; used for honest progress percentages. */
export function trackLessonTotal(track: Track): number {
  return track.modules.reduce((s, m) => s + m.lessons.length + (m.plannedLessons?.length ?? 0), 0);
}

export function findQuestion(qid: string) {
  const ref = questionIndex.get(qid);
  if (!ref) return undefined;
  const lesson = lessonIndex.get(ref.lessonId)!.lesson;
  const question = [...lesson.quiz, ...lesson.practice].find((q) => q.id === qid)!;
  return { ...ref, lesson, question };
}

export function getTrack(id: string) {
  return tracks.find((t) => t.id === id);
}
