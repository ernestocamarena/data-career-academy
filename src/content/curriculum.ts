import type { Lesson, Track } from '../types';
import { orientationLessons } from './tracks/orientation';
import { sqlLessons } from './tracks/sql';

const planned = (id: string, title: string, summary: string, plannedLessons: string[]) => ({ id, title, summary, lessons: [], plannedLessons });

export const tracks: Track[] = [
  {
    id: 'orientation', title: 'Orientation', short: 'Start', phase: 'Foundations',
    description: 'The data career landscape, your target markets, and how to learn effectively here.',
    why: 'Aim your effort at what employers in Chicago, Austin and LA actually hire for.',
    modules: [{ id: 'orientation-m1', title: 'Getting started', summary: 'Roles, learning method, job postings.', lessons: orientationLessons }],
  },
  {
    id: 'sql', title: 'SQL', short: 'SQL', phase: 'Analyst core',
    description: 'Query real healthcare, finance and product databases, from SELECT through window functions and interview patterns.',
    why: 'The most-tested skill in analyst interviews, and required in nearly every posting.',
    modules: [
      { id: 'sql-m1', title: 'SQL foundations', summary: 'SELECT, filtering, sorting, aggregation, grouping, NULLs, CASE and JOINs.', lessons: sqlLessons },
      planned('sql-m2', 'Intermediate SQL', 'Subqueries, CTEs, dates, strings, set operations.', ['Subqueries and EXISTS', 'CTEs (WITH) for readable queries', 'Working with dates', 'String functions and cleaning text', 'UNION and set operations', 'Self joins']),
      planned('sql-m3', 'Window functions', 'The most common "advanced" interview topic.', ['ROW_NUMBER, RANK, DENSE_RANK', 'Top-N per group', 'Running totals and moving averages', 'LAG / LEAD for period-over-period', 'Percent of total']),
      planned('sql-m4', 'Interview SQL', 'Real interview question patterns in your three domains.', ['Funnels and conversion', 'Retention and cohorts', 'Deduplication', 'Healthcare: readmissions and utilization', 'Finance: fraud and balances', 'Timed mock SQL screens']),
    ],
  },
  {
    id: 'excel', title: 'Excel', short: 'Excel', phase: 'Analyst core',
    description: 'Spreadsheet skills analysts use daily: formulas, lookups, pivot tables, cleaning and charts.',
    why: '"Advanced Excel" shows up in most analyst postings, especially in finance and healthcare.',
    modules: [
      planned('excel-m1', 'Excel essentials', 'Formulas, references and functions.', ['Cell references (relative/absolute)', 'IF, IFS, AND/OR', 'SUMIFS, COUNTIFS, AVERAGEIFS', 'XLOOKUP and INDEX/MATCH', 'Text and date functions']),
      planned('excel-m2', 'Analysis in Excel', 'Pivot tables, cleaning, charts, what-if analysis.', ['Tables and structured references', 'Pivot tables and pivot charts', 'Data cleaning and Power Query intro', 'Charts that communicate', 'Excel case study: finance monthly report']),
    ],
  },
  {
    id: 'stats', title: 'Statistics & Probability', short: 'Stats', phase: 'Analyst core',
    description: 'A refresher on your intro stats class, then the inference and experimentation used on the job.',
    why: 'Both roles rely on it, and A/B testing and significance come up in product and DS interviews.',
    modules: [
      planned('stats-m1', 'Descriptive statistics', 'Summaries and distributions (review).', ['Center and spread', 'Distributions and skew', 'Percentiles and outliers', 'Correlation (and why it isn\'t causation)']),
      planned('stats-m2', 'Probability', 'The foundation of inference.', ['Probability rules', 'Conditional probability and Bayes', 'Binomial and normal distributions', 'Central limit theorem']),
      planned('stats-m3', 'Inference', 'Drawing conclusions from samples.', ['Sampling and bias', 'Confidence intervals', 'Hypothesis tests and p-values', 't-tests, chi-square tests', 'Statistical vs practical significance']),
      planned('stats-m4', 'Experimentation (A/B testing)', 'How tech companies make decisions.', ['Designing an A/B test', 'Sample size and power', 'Analyzing results', 'Pitfalls: peeking, multiple testing, novelty effects']),
      planned('stats-m5', 'Regression', 'Bridging into machine learning.', ['Simple linear regression', 'Multiple regression and interpretation', 'Logistic regression intro']),
    ],
  },
  {
    id: 'python', title: 'Python for Data', short: 'Python', phase: 'Analyst core',
    description: 'Python fundamentals, then pandas, NumPy and visualization, run right in your browser.',
    why: 'Increasingly "preferred" for analysts and required for data scientists.',
    modules: [
      planned('py-m1', 'Python fundamentals', 'Refresh the core language.', ['Variables, types and operators', 'Lists, dicts and loops', 'Functions', 'Comprehensions and errors']),
      planned('py-m2', 'pandas', 'The analyst\'s workhorse.', ['DataFrames and Series', 'Selecting and filtering', 'groupby and aggregation', 'Merging and reshaping', 'Cleaning: missing values, types, duplicates', 'Dates and time series']),
      planned('py-m3', 'Visualization in Python', 'matplotlib and seaborn.', ['Plotting with matplotlib', 'Statistical plots with seaborn', 'Exploratory data analysis workflow']),
      planned('py-m4', 'Tools of the trade', 'What you need on the job.', ['Jupyter notebooks', 'Git and GitHub for analysts', 'Virtual environments and packages']),
    ],
  },
  {
    id: 'viz', title: 'Visualization & Storytelling', short: 'Viz', phase: 'Analyst core',
    description: 'Choosing the right chart, designing dashboards, and presenting a recommendation.',
    why: 'Turning numbers into decisions is what separates hireable analysts.',
    modules: [
      planned('viz-m1', 'Data storytelling', 'From analysis to action.', ['Choosing the right chart', 'Decluttering and emphasis', 'Dashboard design principles', 'Structuring a recommendation', 'Presenting to stakeholders']),
    ],
  },
  {
    id: 'powerbi', title: 'Power BI (PL-300 prep)', short: 'Power BI', phase: 'Analyst core',
    certification: 'Microsoft PL-300: Power BI Data Analyst Associate',
    description: 'Hands-on labs in Power BI Desktop (Windows), organized around the PL-300 exam areas, with practice exams.',
    why: 'The most common BI tool in enterprise, healthcare and finance postings. PL-300 is a recognized certification.',
    modules: [
      planned('pbi-m1', 'Prepare the data (PL-300)', 'Get, profile and clean data with Power Query.', ['Power BI Desktop tour', 'Connecting to data sources', 'Profiling data quality', 'Transforming with Power Query', 'Combining queries (merge/append)']),
      planned('pbi-m2', 'Model the data (PL-300)', 'Star schemas, relationships and DAX.', ['Star schema design', 'Relationships and cardinality', 'DAX basics: measures vs calculated columns', 'CALCULATE and filter context', 'Time intelligence', 'Performance optimization']),
      planned('pbi-m3', 'Visualize and analyze (PL-300)', 'Reports that answer questions.', ['Building report visuals', 'Interactivity: slicers, drill-through, bookmarks', 'Analytics features and AI visuals', 'Accessibility and design']),
      planned('pbi-m4', 'Deploy and maintain (PL-300)', 'Power BI Service.', ['Workspaces and apps', 'Refresh and gateways', 'Row-level security', 'Sharing and governance']),
      planned('pbi-m5', 'PL-300 exam prep', 'Practice exams and strategy.', ['Exam format and strategy', 'Practice exam 1', 'Practice exam 2', 'Final review of weak areas']),
    ],
  },
  {
    id: 'business', title: 'Business & Product Analytics', short: 'Business', phase: 'Analyst+',
    description: 'Metrics, funnels, cohorts and case interviews in healthcare, finance and product.',
    why: 'Case questions show up in most analyst and product-DS interviews.',
    modules: [
      planned('biz-m1', 'Metrics and thinking', 'How businesses measure success.', ['KPIs and metric trees', 'Funnels and conversion', 'Cohorts and retention', 'Unit economics (CAC, LTV, churn)']),
      planned('biz-m2', 'Domain primers', 'Speak the language of your target industries.', ['Healthcare analytics primer (claims, EHR, quality)', 'Finance analytics primer (risk, fraud, P&L)', 'Product analytics primer (engagement, growth)']),
      planned('biz-m3', 'Case interviews', 'Structured problem solving.', ['Framework for analytics cases', 'Metric-drop investigations', 'Practice cases']),
    ],
  },
  {
    id: 'mathml', title: 'Math for ML (review)', short: 'Math', phase: 'Data science',
    description: 'A refresher focused on what ML needs: linear algebra, the calculus you know applied to optimization, and probability.',
    why: 'Helps you understand and explain models, which DS interviews probe.',
    modules: [
      planned('math-m1', 'Linear algebra', 'Vectors and matrices for data.', ['Vectors, dot products and distance', 'Matrices and matrix multiplication', 'Data as matrices', 'Intuition for eigenvectors and PCA']),
      planned('math-m2', 'Calculus for optimization', 'Applying calculus you already know.', ['Derivatives review', 'Partial derivatives and gradients', 'Gradient descent']),
    ],
  },
  {
    id: 'ml', title: 'Machine Learning', short: 'ML', phase: 'Data science',
    description: 'Supervised and unsupervised learning with scikit-learn, evaluation and feature engineering.',
    why: 'The core of data scientist roles.',
    modules: [
      planned('ml-m1', 'ML foundations', 'How learning from data works.', ['What ML is (and isn\'t)', 'Train/test split and cross-validation', 'Bias-variance and overfitting', 'Feature engineering']),
      planned('ml-m2', 'Supervised learning', 'Prediction.', ['Linear and logistic regression', 'Decision trees and random forests', 'Gradient boosting', 'Evaluation: accuracy, precision/recall, ROC-AUC', 'Imbalanced data (fraud!)']),
      planned('ml-m3', 'Unsupervised learning', 'Finding structure.', ['Clustering (k-means)', 'Dimensionality reduction (PCA)', 'Customer segmentation project']),
      planned('ml-m4', 'Applied ML', 'From notebook to impact.', ['Interpreting models (feature importance, SHAP)', 'Time series forecasting', 'Communicating model results', 'Intro to LLMs/AI for analysts']),
    ],
  },
  {
    id: 'career', title: 'Career Launch', short: 'Career', phase: 'Career',
    description: 'Portfolio projects, resume, LinkedIn and mock interviews.',
    why: 'This is what turns skills into offers.',
    modules: [
      planned('career-m1', 'Portfolio', 'Projects in your target domains.', ['Project 1: Hospital readmissions analysis (SQL + Power BI)', 'Project 2: Bank fraud & customer analysis (SQL + Excel)', 'Project 3: Product funnel & retention (SQL + Python)', 'Project 4: A/B test analysis (Python + stats)', 'Project 5: Churn prediction model (ML)', 'Publishing projects on GitHub']),
      planned('career-m2', 'Getting hired', 'Applications and interviews.', ['Analyst resume and LinkedIn', 'Behavioral interviews (STAR)', 'Technical interview strategy', 'Mock interview loops']),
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
