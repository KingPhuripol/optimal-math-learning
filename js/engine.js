// Learner model: an Elo-style ability estimate with a guessing floor.
import { PRIOR } from './levels.js';

export const GUESS = 0.25;        // four choices
export const PLACEMENT = 8;       // questions before practice starts
export const TARGET = 0.7;        // chance of success aimed for in practice
const PLACEMENT_TARGET = 0.683;   // where one answer tells the most, given the guessing floor
const RETRY_AFTER = 3;
const LIMIT = 4;

const sigmoid = x => 1 / (1 + Math.exp(-x));

export const pCorrect = (theta, b, guess = GUESS) => guess + (1 - guess) * sigmoid(theta - b);

export const newLearner = () => ({ theta: -0.5, n: 0, history: [], retry: [] });

export const levelFor = theta => [5, 4, 3, 2].find(l => theta >= PRIOR[l]) ?? 1;

export const inPlacement = s => s.n < PLACEMENT;

// A learner who says "I don't know" instead of guessing has fewer lucky right answers.
// Estimates how often this learner guesses when stuck (2 = weight of assuming always),
// and scales the floor by it. A guess is wrong three times out of four.
export function guessRate(history) {
  const count = o => history.filter(h => h.outcome === o).length;
  const guesses = count('wrong') / (1 - GUESS) + 2;
  return (GUESS * guesses) / (guesses + count('skip'));
}

// outcome: 'right' | 'wrong' | 'skip'. Wrong and skip both mean "did not know it".
export function nextTheta(theta, n, b, outcome, guess = GUESS) {
  const p = pCorrect(theta, b, guess);
  const y = outcome === 'right' ? 1 : 0;
  // Gradient of the log-likelihood: a right answer that could be a guess moves ability less.
  const weight = (p - guess) / (p * (1 - guess));
  const k = Math.max(0.35, 1.8 / (1 + 0.25 * n));
  return Math.max(-LIMIT, Math.min(LIMIT, theta + k * weight * (y - p)));
}

export function record(s, item, outcome, extra = {}) {
  const theta = nextTheta(s.theta, s.n, PRIOR[item.level], outcome, guessRate([...s.history, { outcome }]));
  const entry = { id: item.id, level: item.level, outcome, theta: +theta.toFixed(3), ...(item.retry && { retry: true }), ...extra };
  const retry = s.retry.filter(r => r.id !== item.id);
  // One retry per miss. Missing the retry too means it is too hard for now: let the level drop.
  // Placement misses are not queued: that is measuring, not practice.
  if (outcome !== 'right' && !item.retry && !inPlacement(s)) retry.push({ id: item.id, due: s.n + 1 + RETRY_AFTER });
  return { theta, n: s.n + 1, history: [...s.history, entry], retry };
}

// templates: [{ id, level }] of one topic. rand: () => [0, 1)
export function pickNext(s, templates, rand = Math.random) {
  if (!inPlacement(s)) {
    const due = s.retry.find(r => r.due <= s.n && templates.some(t => t.id === r.id));
    if (due) return { ...templates.find(t => t.id === due.id), retry: true };
  }
  const target = inPlacement(s) ? PLACEMENT_TARGET : TARGET;
  const guess = guessRate(s.history);
  const gap = t => Math.abs(pCorrect(s.theta, PRIOR[t.level], guess) - target);
  // A type waiting for its retry must not come back early as an ordinary question.
  const free = templates.filter(t => !s.retry.some(r => r.id === t.id));
  const from = free.length ? free : templates;
  const best = Math.min(...from.map(gap));
  const level = from.find(t => gap(t) === best).level;
  const last = s.history.at(-1)?.id;
  const seen = id => s.history.filter(h => h.id === id).length + (id === last ? 1000 : 0);
  const pool = from.filter(t => t.level === level);
  const least = Math.min(...pool.map(t => seen(t.id)));
  const fresh = pool.filter(t => seen(t.id) === least);
  return fresh[Math.floor(rand() * fresh.length)];
}
