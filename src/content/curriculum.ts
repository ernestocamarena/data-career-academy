import type { Lesson, Track } from '../types';
import { orientationLessons } from './tracks/orientation';
import { sqlLessons } from './tracks/sql';
import { sqlIntermediateLessons } from './tracks/sql-intermediate';
import { sqlWindowLessons } from './tracks/sql-window';
import { sqlInterviewLessons } from './tracks/sql-interview';
import { excelEssentialsLessons } from './tracks/excel-essentials';
import { excelAnalysisLessons } from './tracks/excel-analysis';
import { pbiPrepareLessons } from './tracks/powerbi-prepare';
import { pbiModelLessons } from './tracks/powerbi-model';
import { pbiVisualizeLessons } from './tracks/powerbi-visualize';
import { pbiManageLessons } from './tracks/powerbi-manage';
import { pbiExamLessons } from './tracks/powerbi-exam';
import { aiLiteracyLessons } from './tracks/ai-literacy';
import { sqlJobLessons } from './tracks/sql-on-the-job';
import { toolsGitLessons, toolsStackLessons } from './tracks/tools';
import { excelAdvancedLessons } from './tracks/excel-advanced';
import { vizStoryLessons, vizTableauLessons } from './tracks/viz';
import { bizMetricsLessons, bizCaseLessons } from './tracks/business-metrics';
import { bizDomainLessons } from './tracks/business-domains';
import { pyFundamentalsLessons } from './tracks/python-fundamentals';
import { pyPandasCoreLessons } from './tracks/python-pandas-core';
import { pyPandasMoreLessons } from './tracks/python-pandas-more';
import { pyAnalysisLessons } from './tracks/python-analysis';
import { pyProjectLessons } from './tracks/python-project';
import { pyAiLessons } from './tracks/python-ai';
import { statsDescriptiveLessons } from './tracks/stats-descriptive';
import { statsProbabilityLessons } from './tracks/stats-probability';
import { statsDistributionsLessons } from './tracks/stats-distributions';
import { statsInferenceLessons } from './tracks/stats-inference';
import { statsRegressionLessons } from './tracks/stats-regression';
import { statsAbLessons, statsCausalLessons } from './tracks/stats-experiments';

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
      { id: 'ai-m1', title: 'AI fundamentals for analysts', summary: 'Short and practical: fundamentals stay the core of this platform.', lessons: aiLiteracyLessons },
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
      { id: 'sql-m5', title: 'SQL on the job', summary: 'What postings call "controls" and event data, plus working with AI.', lessons: sqlJobLessons },
    ],
  },
  {
    id: 'excel', title: 'Excel', short: 'Excel', phase: 'Analyst core',
    description: 'Spreadsheet skills analysts use daily: formulas, lookups, pivot tables, cleaning and charts, done in real Excel with practice files.',
    why: '"Advanced Excel" (pivots, XLOOKUP, Power Query, dynamic arrays) is a core requirement, especially in finance and healthcare.',
    modules: [
      { id: 'excel-m1', title: 'Excel essentials', summary: 'Formulas, references, conditional logic, lookups, text and dates.', lessons: excelEssentialsLessons },
      { id: 'excel-m2', title: 'Analysis in Excel', summary: 'Tables, pivot tables, cleaning with Power Query, charts and a finance case study.', lessons: excelAnalysisLessons },
      { id: 'excel-m3', title: 'Advanced Excel', summary: 'What employers mean by "advanced", aligned with the MO-201 Excel Expert objectives.', lessons: excelAdvancedLessons },
    ],
  },
  {
    id: 'powerbi', title: 'Power BI (PL-300 prep)', short: 'Power BI', phase: 'Analyst core',
    certification: 'Microsoft PL-300: Power BI Data Analyst Associate (skills measured as of April 2026)',
    description: 'Hands-on labs in Power BI Desktop (Windows), mapped to the PL-300 skills outline, with practice exams.',
    why: 'Most analyst postings ask for a BI tool, and Power BI is the most common one in enterprise, healthcare and finance.',
    modules: [
      { id: 'pbi-m1', title: 'Prepare the data (PL-300, 25–30%)', summary: 'Get, profile, clean, transform and load data with Power Query.', lessons: pbiPrepareLessons },
      { id: 'pbi-m2', title: 'Model the data (PL-300, 25–30%)', summary: 'Star schemas, relationships, DAX and performance.', lessons: pbiModelLessons },
      { id: 'pbi-m3', title: 'Visualize and analyze (PL-300, 25–30%)', summary: 'Reports that answer questions and tell a story.', lessons: pbiVisualizeLessons },
      { id: 'pbi-m4', title: 'Manage and secure (PL-300, 15–20%)', summary: 'Power BI Service, distribution and governance.', lessons: pbiManageLessons },
      { id: 'pbi-m5', title: 'PL-300 exam prep', summary: 'Practice exams and strategy.', lessons: pbiExamLessons },
    ],
  },
  {
    id: 'viz', title: 'Visualization & Storytelling', short: 'Viz', phase: 'Analyst core',
    description: 'Choosing the right chart, designing dashboards, presenting a recommendation, plus a Tableau crash course.',
    why: 'Communication and storytelling show up in nearly every posting, and Tableau is about as common as Power BI.',
    modules: [
      { id: 'viz-m1', title: 'Data storytelling', summary: 'From analysis to action.', lessons: vizStoryLessons },
      { id: 'viz-m2', title: 'Tableau crash course', summary: 'Transferable BI skills in a second tool (Tableau Public is free).', lessons: vizTableauLessons },
    ],
  },
  {
    id: 'stats', title: 'Statistics & Probability', short: 'Stats', phase: 'Analyst core',
    description: 'A refresher on your intro stats class, then the inference, regression and experimentation used on the job.',
    why: 'Expected for product roles, core for data science; A/B testing is a staple of product and DS interviews.',
    modules: [
      { id: 'stats-m1', title: 'Descriptive statistics (refresher)', summary: 'Summarizing data: the review of your intro course, done on real data.', lessons: statsDescriptiveLessons },
      { id: 'stats-m2', title: 'Probability foundations', summary: 'The language of uncertainty.', lessons: statsProbabilityLessons },
      { id: 'stats-m3', title: 'Probability distributions', summary: 'The shapes data comes in.', lessons: statsDistributionsLessons },
      { id: 'stats-m4', title: 'Inference', summary: 'Drawing conclusions from samples.', lessons: statsInferenceLessons },
      { id: 'stats-m5', title: 'Correlation and regression', summary: 'Explaining relationships, and the bridge into ML.', lessons: statsRegressionLessons },
      { id: 'stats-m6', title: 'Experimentation (A/B testing)', summary: 'How tech companies make decisions.', lessons: statsAbLessons },
      { id: 'stats-m7', title: 'Causal thinking', summary: 'When you cannot run an experiment (common in healthcare).', lessons: statsCausalLessons },
    ],
  },
  {
    id: 'python', title: 'Python for Data', short: 'Python', phase: 'Analyst core',
    description: 'Python fundamentals, then pandas, visualization and statistics libraries, run right in your browser.',
    why: 'In roughly 40–55% of analyst postings, expected in product roles, and required for data science.',
    modules: [
      { id: 'py-m1', title: 'Python fundamentals', summary: 'The core language, with data-flavored exercises.', lessons: pyFundamentalsLessons },
      { id: 'py-m2', title: 'pandas', summary: "The analyst's workhorse: everything you do in SQL and Excel, in Python.", lessons: [...pyPandasCoreLessons, ...pyPandasMoreLessons] },
      { id: 'py-m3', title: 'Analysis in Python', summary: 'Plots, statistics and the take-home workflow.', lessons: [...pyAnalysisLessons, ...pyProjectLessons] },
      { id: 'py-m4', title: 'AI in practice', summary: 'Coding with an assistant without losing the fundamentals.', lessons: pyAiLessons },
    ],
  },
  {
    id: 'tools', title: 'Tools of the Trade', short: 'Tools', phase: 'Analyst+',
    description: 'Git and GitHub for your portfolio, and exposure to the modern data stack: cloud warehouses and dbt.',
    why: 'Git keeps your portfolio professional; warehouse and dbt exposure is a plus in about a quarter of postings.',
    modules: [
      { id: 'tools-m1', title: 'Git and GitHub', summary: 'Start early so every project is versioned.', lessons: toolsGitLessons },
      { id: 'tools-m2', title: 'Modern data stack', summary: 'Exposure level: what it is and how analysts use it.', lessons: toolsStackLessons },
    ],
  },
  {
    id: 'business', title: 'Business & Domain Analytics', short: 'Business', phase: 'Analyst+',
    description: 'Metrics, domain knowledge for healthcare, finance and product, AI in each industry, and case interviews.',
    why: 'Domain knowledge and business case questions separate candidates; they show up in most analyst interviews.',
    modules: [
      { id: 'biz-m1', title: 'Metrics and thinking', summary: 'How businesses measure success.', lessons: bizMetricsLessons },
      { id: 'biz-m2', title: 'Domain primers', summary: 'Speak the language of your target industries.', lessons: bizDomainLessons },
      { id: 'biz-m3', title: 'Case interviews', summary: 'Structured problem solving.', lessons: bizCaseLessons },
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
