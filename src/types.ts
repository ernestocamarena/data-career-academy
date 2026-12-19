// ---------- Content model ----------

export type ResourceKind = 'video' | 'reading' | 'practice' | 'docs';

export interface Resource {
  title: string;
  url: string;
  kind: ResourceKind;
  note?: string;
}

interface QuestionBase {
  id: string;
  prompt: string; // markdown
  explanation: string; // markdown, shown after answering
  concept: string; // short tag, used for weak-area analysis
  hint?: string;
}

export interface McqQuestion extends QuestionBase {
  type: 'mcq';
  choices: string[];
  answer: number;
}

export interface MultiQuestion extends QuestionBase {
  type: 'multi';
  choices: string[];
  answers: number[];
}

export interface NumericQuestion extends QuestionBase {
  type: 'numeric';
  answer: number;
  tolerance?: number;
}

export interface TextQuestion extends QuestionBase {
  type: 'text';
  accept: string[]; // compared case/space-insensitively
}

export interface SqlQuestion extends QuestionBase {
  type: 'sql';
  solution: string;
  starter?: string;
  orderMatters?: boolean;
}

export type Question = McqQuestion | MultiQuestion | NumericQuestion | TextQuestion | SqlQuestion;

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  objectives: string[];
  body: string; // markdown
  resources: Resource[];
  practice: Question[]; // hands-on, unlimited attempts, hints and solutions
  quiz: Question[]; // mastery check
  takeaways: string[];
  tips?: string[];
  reflection: string; // explain-it-back prompt
}

export interface Module {
  id: string;
  title: string;
  summary: string;
  lessons: Lesson[];
  /** Outline for modules not built yet */
  plannedLessons?: string[];
}

export type Phase = 'Foundations' | 'Analyst core' | 'Analyst+' | 'Data science' | 'Career';

export interface Track {
  id: string;
  title: string;
  short: string;
  phase: Phase;
  description: string;
  why: string;
  modules: Module[];
  certification?: string;
}

// ---------- Progress model ----------

export type Confidence = 1 | 2 | 3; // 1 guessing, 2 unsure, 3 sure

export interface LessonProgress {
  status: 'in_progress' | 'mastered';
  bestScore: number; // 0..1
  attempts: { ts: number; score: number }[];
  practiceDone: string[];
  reflection?: string;
  masteredAt?: number;
  testedOut?: boolean;
}

export interface Card {
  ef: number;
  interval: number; // days
  reps: number;
  due: number; // epoch ms
  lapses: number;
}

export interface AnswerLog {
  qid: string;
  lessonId: string;
  trackId: string;
  concept: string;
  correct: boolean;
  confidence?: Confidence;
  mode: 'quiz' | 'review' | 'practice';
  ts: number;
}

export interface Mistake {
  count: number;
  lastWrong: number;
  resolved: boolean;
  lastAnswer?: string;
}

export interface Progress {
  version: 1;
  startedAt: number;
  settings: { weeklyGoalHours: number };
  lessons: Record<string, LessonProgress>;
  cards: Record<string, Card>;
  answers: AnswerLog[];
  mistakes: Record<string, Mistake>;
  studyLog: Record<string, number>; // YYYY-MM-DD -> seconds
  lastLessonId?: string;
}
