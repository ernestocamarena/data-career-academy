import { tracks, trackLessons, trackLessonTotal, getLesson, findQuestion } from '../content/curriculum';
import type { Lesson, Progress, Track } from '../types';
import { isDue } from './srs';
import { today } from './storage';

const DAY = 86400000;

export function isMastered(p: Progress, lessonId: string) {
  return p.lessons[lessonId]?.status === 'mastered';
}

export function isUnlocked(p: Progress, lessonId: string): boolean {
  const ref = getLesson(lessonId);
  if (!ref) return false;
  if (ref.index === 0) return true;
  const prev = trackLessons(ref.track)[ref.index - 1];
  return isMastered(p, prev.id) || isMastered(p, lessonId);
}

/** Mastery of a track, 0..1, over ALL lessons including those not built yet. */
export function trackMastery(p: Progress, track: Track): number {
  const total = trackLessonTotal(track);
  if (!total) return 0;
  let s = 0;
  for (const l of trackLessons(track)) {
    const lp = p.lessons[l.id];
    if (!lp) continue;
    s += lp.status === 'mastered' ? 1 : lp.bestScore * 0.5;
  }
  return s / total;
}

export function builtMastery(p: Progress, track: Track) {
  const lessons = trackLessons(track);
  const mastered = lessons.filter((l) => isMastered(p, l.id)).length;
  return { mastered, built: lessons.length, total: trackLessonTotal(track) };
}

// Weights reflect 2025–26 posting research (see docs/curriculum-research.md).
const DA_WEIGHTS: Record<string, number> = { sql: 22, excel: 13, powerbi: 14, viz: 9, stats: 12, python: 10, business: 10, tools: 3, ai: 3, career: 4 };
const DS_WEIGHTS: Record<string, number> = { sql: 13, stats: 20, python: 20, mathml: 6, ml: 25, business: 5, viz: 3, tools: 4, ai: 4 };

function weighted(p: Progress, weights: Record<string, number>) {
  let s = 0;
  let w = 0;
  for (const t of tracks) {
    const wt = weights[t.id];
    if (!wt) continue;
    s += trackMastery(p, t) * wt;
    w += wt;
  }
  return w ? s / w : 0;
}

export function readiness(p: Progress) {
  return { analyst: weighted(p, DA_WEIGHTS), scientist: weighted(p, DS_WEIGHTS) };
}

export function dueCards(p: Progress, now = Date.now()): string[] {
  return Object.entries(p.cards)
    .filter(([qid, c]) => isDue(c, now) && findQuestion(qid))
    .map(([qid]) => qid);
}

/** Accuracy on review-mode answers in the last 30 days: how much you remember. */
export function retention(p: Progress, now = Date.now()) {
  const recent = p.answers.filter((a) => a.mode === 'review' && now - a.ts < 30 * DAY);
  if (recent.length < 5) return null;
  return { rate: recent.filter((a) => a.correct).length / recent.length, n: recent.length };
}

export function calibration(p: Progress) {
  const levels = [1, 2, 3] as const;
  return levels.map((c) => {
    const rows = p.answers.filter((a) => a.confidence === c && a.mode !== 'practice');
    return { confidence: c, n: rows.length, accuracy: rows.length ? rows.filter((a) => a.correct).length / rows.length : null };
  });
}

export function weekSeconds(p: Progress, now = new Date()) {
  // Monday-based week
  const d = new Date(now);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  let s = 0;
  const days: { date: string; seconds: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const k = today(d);
    days.push({ date: k, seconds: p.studyLog[k] ?? 0 });
    s += p.studyLog[k] ?? 0;
    d.setDate(d.getDate() + 1);
  }
  return { total: s, days };
}

export function totalSeconds(p: Progress) {
  return Object.values(p.studyLog).reduce((a, b) => a + b, 0);
}

export function weakConcepts(p: Progress, limit = 5) {
  const stats = new Map<string, { trackId: string; right: number; wrong: number; confidentWrong: number }>();
  const recent = p.answers.filter((a) => Date.now() - a.ts < 60 * DAY && a.mode !== 'practice');
  for (const a of recent) {
    const key = `${a.trackId}:${a.concept}`;
    const s = stats.get(key) ?? { trackId: a.trackId, right: 0, wrong: 0, confidentWrong: 0 };
    if (a.correct) s.right++;
    else {
      s.wrong++;
      if (a.confidence === 3) s.confidentWrong++;
    }
    stats.set(key, s);
  }
  return [...stats.entries()]
    .map(([key, s]) => ({ concept: key.split(':')[1], trackId: s.trackId, accuracy: s.right / (s.right + s.wrong), attempts: s.right + s.wrong, confidentWrong: s.confidentWrong }))
    .filter((x) => x.attempts >= 2 && x.accuracy < 0.8)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, limit);
}

export function nextLesson(p: Progress): { lesson: Lesson; track: Track } | null {
  if (p.lastLessonId) {
    const ref = getLesson(p.lastLessonId);
    if (ref && !isMastered(p, ref.lesson.id)) return { lesson: ref.lesson, track: ref.track };
    if (ref) {
      const next = trackLessons(ref.track).find((l) => !isMastered(p, l.id));
      if (next) return { lesson: next, track: ref.track };
    }
  }
  for (const t of tracks) {
    const l = trackLessons(t).find((x) => !isMastered(p, x.id));
    if (l) return { lesson: l, track: t };
  }
  return null;
}

/** Rule-based coaching tips derived from the learner's data. */
export function coachingTips(p: Progress): string[] {
  const tips: string[] = [];
  const due = dueCards(p).length;
  if (due > 0) tips.push(`You have **${due} review${due > 1 ? 's' : ''} due**. Start with those: spaced review is what moves knowledge into long-term memory.`);

  const cal = calibration(p);
  const sure = cal[2];
  if (sure.n >= 8 && sure.accuracy !== null && sure.accuracy < 0.85) {
    tips.push(`When you say you're **sure**, you're right ${Math.round(sure.accuracy * 100)}% of the time. Slow down on "easy" questions and check them against the schema or the definition.`);
  }
  const guess = cal[0];
  if (guess.n >= 8 && guess.accuracy !== null && guess.accuracy > 0.75) {
    tips.push(`You're right ${Math.round(guess.accuracy * 100)}% of the time when you mark "guessing". You know more than you think, so trust yourself a bit more.`);
  }

  const weak = weakConcepts(p, 2);
  for (const w of weak) {
    tips.push(`Weak spot: **${w.concept}** (${Math.round(w.accuracy * 100)}% recently). Redo that lesson's practice exercises, then check your Mistake journal.`);
  }

  const wk = weekSeconds(p);
  const goal = p.settings.weeklyGoalHours * 3600;
  const dow = (new Date().getDay() + 6) % 7; // 0 = Monday
  const expected = (goal * (dow + 1)) / 7;
  if (wk.total < expected * 0.6 && dow >= 2) {
    tips.push(`You're at **${(wk.total / 3600).toFixed(1)} h** this week, behind your ${p.settings.weeklyGoalHours} h pace. A short 30-minute review session still counts.`);
  }

  const unresolved = Object.values(p.mistakes).filter((m) => !m.resolved).length;
  if (unresolved >= 5) tips.push(`There are **${unresolved} open items** in your Mistake journal. Re-solving old mistakes is one of the most effective ways to study.`);

  const noReflection = Object.entries(p.lessons).filter(([, l]) => l.status === 'mastered' && !l.reflection).length;
  if (noReflection >= 2) tips.push(`${noReflection} mastered lessons have no "explain it back" note. Writing explanations exposes gaps that quizzes miss.`);

  if (tips.length === 0) {
    tips.push(Object.keys(p.lessons).length === 0 ? 'Start with **Orientation**, then jump into SQL. That is the highest-impact skill for analyst roles.' : "You're on track. Keep the rhythm: reviews first, then one new lesson.");
  }
  return tips;
}

export function weeklySummary(p: Progress) {
  const since = Date.now() - 7 * DAY;
  const answers = p.answers.filter((a) => a.ts >= since && a.mode !== 'practice');
  const mastered = Object.entries(p.lessons).filter(([, l]) => l.masteredAt && l.masteredAt >= since).map(([id]) => getLesson(id)?.lesson.title ?? id);
  return {
    answered: answers.length,
    accuracy: answers.length ? answers.filter((a) => a.correct).length / answers.length : null,
    mastered,
    hours: weekSeconds(p).total / 3600,
  };
}
