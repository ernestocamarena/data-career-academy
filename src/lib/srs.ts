import type { Card } from '../types';

const DAY = 24 * 60 * 60 * 1000;

export function newCard(): Card {
  return { ef: 2.5, interval: 0, reps: 0, due: Date.now(), lapses: 0 };
}

/**
 * SM-2 spaced repetition. quality: 0-5 (>=3 counts as recalled).
 * Failed items come back the next day; successful ones at 1, 3, then interval * ease days.
 */
export function review(card: Card, quality: number, now = Date.now()): Card {
  // A correct answer before the card is due (e.g. retaking a quiz the same day) is not a spaced
  // review: keep the schedule instead of stretching the interval. Wrong answers still reset it.
  if (quality >= 3 && card.reps > 0 && now < card.due) return card;
  let { ef, interval, reps, lapses } = card;
  if (quality < 3) {
    reps = 0;
    interval = 1;
    lapses += 1;
  } else {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.round(interval * ef);
  }
  ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  // due at 4am local of the target day, so a whole day's reviews appear together
  const d = new Date(now + interval * DAY);
  d.setHours(4, 0, 0, 0);
  return { ef, interval, reps, lapses, due: d.getTime() };
}

export function isDue(card: Card, now = Date.now()): boolean {
  return card.due <= now;
}
