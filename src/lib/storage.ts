import { useSyncExternalStore } from 'react';
import type { AnswerLog, Confidence, Progress } from '../types';
import { review, newCard } from './srs';

const KEY = 'dca-progress-v1';
const MAX_ANSWERS = 8000;

function fresh(): Progress {
  return {
    version: 1,
    startedAt: Date.now(),
    settings: { weeklyGoalHours: 10 },
    lessons: {},
    cards: {},
    answers: [],
    mistakes: {},
    studyLog: {},
  };
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const parsed = JSON.parse(raw) as Progress;
    return { ...fresh(), ...parsed, settings: { ...fresh().settings, ...parsed.settings } };
  } catch {
    return fresh();
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

function commit(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

export function getProgress(): Progress {
  return state;
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export function today(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---------- mutations ----------

export function touchLesson(lessonId: string) {
  const lp = state.lessons[lessonId];
  commit({
    ...state,
    lastLessonId: lessonId,
    lessons: lp
      ? state.lessons
      : { ...state.lessons, [lessonId]: { status: 'in_progress', bestScore: 0, attempts: [], practiceDone: [] } },
  });
}

export function markPracticeDone(lessonId: string, qid: string) {
  const lp = state.lessons[lessonId] ?? { status: 'in_progress', bestScore: 0, attempts: [], practiceDone: [] };
  if (lp.practiceDone.includes(qid)) return;
  commit({ ...state, lessons: { ...state.lessons, [lessonId]: { ...lp, practiceDone: [...lp.practiceDone, qid] } } });
}

export function saveReflection(lessonId: string, text: string) {
  const lp = state.lessons[lessonId] ?? { status: 'in_progress', bestScore: 0, attempts: [], practiceDone: [] };
  commit({ ...state, lessons: { ...state.lessons, [lessonId]: { ...lp, reflection: text } } });
}

export const MASTERY = 0.8;

export function recordQuizAttempt(lessonId: string, score: number, testedOut: boolean) {
  const lp = state.lessons[lessonId] ?? { status: 'in_progress', bestScore: 0, attempts: [], practiceDone: [] };
  const mastered = lp.status === 'mastered' || score >= MASTERY;
  commit({
    ...state,
    lessons: {
      ...state.lessons,
      [lessonId]: {
        ...lp,
        bestScore: Math.max(lp.bestScore, score),
        attempts: [...lp.attempts, { ts: Date.now(), score }],
        status: mastered ? 'mastered' : 'in_progress',
        masteredAt: lp.masteredAt ?? (score >= MASTERY ? Date.now() : undefined),
        testedOut: lp.testedOut || (testedOut && score >= MASTERY),
      },
    },
  });
}

/** Record one answer: logs it, updates the spaced-repetition card and the mistake journal. */
export function recordAnswer(a: Omit<AnswerLog, 'ts'>, userAnswer?: string) {
  const ts = Date.now();
  const answers = [...state.answers, { ...a, ts }].slice(-MAX_ANSWERS);
  let cards = state.cards;
  if (a.mode !== 'practice') {
    const prev = state.cards[a.qid] ?? newCard();
    cards = { ...cards, [a.qid]: review(prev, quality(a.correct, a.confidence), ts) };
  }
  const mistakes = { ...state.mistakes };
  const m = mistakes[a.qid];
  if (!a.correct && a.mode !== 'practice') {
    mistakes[a.qid] = { count: (m?.count ?? 0) + 1, lastWrong: ts, resolved: false, lastAnswer: userAnswer };
  } else if (a.correct && m && !m.resolved && a.mode !== 'practice') {
    mistakes[a.qid] = { ...m, resolved: true };
  }
  commit({ ...state, answers, cards, mistakes });
}

/** Map correctness + confidence to an SM-2 quality grade (0-5). */
function quality(correct: boolean, confidence?: Confidence): number {
  if (!correct) return confidence === 3 ? 0 : 1;
  if (confidence === 1) return 3; // right but guessed: see it again soon
  if (confidence === 2) return 4;
  return 5;
}

export function addStudySeconds(sec: number) {
  const k = today();
  commit({ ...state, studyLog: { ...state.studyLog, [k]: (state.studyLog[k] ?? 0) + sec } });
}

export function setWeeklyGoal(hours: number) {
  commit({ ...state, settings: { ...state.settings, weeklyGoalHours: hours } });
}

export function exportProgress(): string {
  return JSON.stringify(state, null, 2);
}

export function importProgress(json: string) {
  const parsed = JSON.parse(json) as Progress;
  if (parsed.version !== 1 || typeof parsed.lessons !== 'object') throw new Error('Not a Data Career Academy backup file.');
  commit({ ...fresh(), ...parsed });
}

export function resetProgress() {
  commit(fresh());
}
