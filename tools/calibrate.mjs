// Estimates the real difficulty of each problem type from downloaded answer files.
//   node tools/calibrate.mjs answers/*.csv
// One file is one learner. Every answer is followed by a worked solution, so a second meeting with
// a problem type is easier than the first. Later attempts therefore count as a separate item. They
// cannot be left out: the page chose each question from all earlier answers, and without them the
// estimates are biased however many learners there are.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { guessRate, pCorrect } from '../js/engine.js';
import { PRIOR } from '../js/levels.js';

const GRID = Array.from({ length: 41 }, (_, i) => -5 + i * 0.25);

// answers: [{ learner, item, level, outcome }] of one topic, in the order answered. Marginal maximum likelihood by EM: learners are
// averaged over an ability distribution instead of being estimated one by one, which would
// stretch the difficulty scale when each learner answers only a few dozen questions.
// Difficulties get a weak N(level prior, 1) prior so rarely seen items stay near their level.
export function calibrate(answers, rounds = 1000) {
  const items = {}, learners = {}, seen = new Set(), later = ' (later)';
  for (const { item, ...a } of answers) {
    const key = `${a.learner} ${item}`, x = { ...a, item: seen.has(key) ? item + later : item };
    seen.add(key);
    (items[x.item] ??= { b: PRIOR[x.level], prior: PRIOR[x.level], answers: 0 }).answers++;
    (learners[x.learner] ??= []).push(x);
  }
  // Learners who skip instead of guessing get a lower floor; rounded so the curves can be shared.
  const floor = Object.fromEntries(Object.entries(learners).map(([k, xs]) => [k, Math.round(guessRate(xs) * 40) / 40]));
  const floors = [...new Set(Object.values(floor))];
  let mu = 0, sd = 1;
  for (let round = 0; round < rounds; round++) {
    const tally = {}; // item -> per floor and grid point: expected right, wrong
    for (const i in items) tally[i] = floors.map(() => GRID.map(() => ({ right: 0, wrong: 0 })));
    const logp = {};
    for (const i in items) {
      logp[i] = floors.map(c => GRID.map(t => {
        const p = pCorrect(t, items[i].b, c);
        return { right: Math.log(p), wrong: Math.log(1 - p) };
      }));
    }
    let n = 0, m1 = 0, m2 = 0;
    for (const [k, answers] of Object.entries(learners)) {
      const f = floors.indexOf(floor[k]), kind = x => (x.outcome === 'right' ? 'right' : 'wrong');
      const ll = GRID.map((t, g) => answers.reduce((a, x) => a + logp[x.item][f][g][kind(x)], -((t - mu) ** 2) / (2 * sd * sd)));
      const top = Math.max(...ll), w = ll.map(l => Math.exp(l - top)), z = w.reduce((a, c) => a + c, 0);
      GRID.forEach((t, g) => {
        const q = w[g] / z;
        m1 += q * t; m2 += q * t * t;
        for (const x of answers) tally[x.item][f][g][kind(x)] += q;
      });
      n++;
    }
    mu = m1 / n;
    sd = Math.max(0.3, Math.sqrt(m2 / n - mu * mu));
    let moved = 0;
    for (const i in items) {
      const it = items[i];
      let d = it.prior - it.b, info = 1;
      floors.forEach((guess, f) => GRID.forEach((t, g) => {
        const { right, wrong } = tally[i][f][g];
        const p = pCorrect(t, it.b, guess), k = (p - guess) / (p * (1 - guess));
        d -= k * (right * (1 - p) - wrong * p);
        info += (right + wrong) * k * k * p * (1 - p);
      }));
      const step = Math.max(-1, Math.min(1, d / info));
      it.b += step;
      moved = Math.max(moved, Math.abs(step));
    }
    if (moved < 0.0005) break;
  }
  // Answers only show how hard the types are compared with each other, so the average is set to
  // the average of the assumed difficulties.
  const first = Object.entries(items).filter(([item]) => !item.endsWith(later)).map(([item, x]) => ({ item, ...x }));
  const shift = first.reduce((a, x) => a + x.b - x.prior, 0) / first.length;
  return first.map(x => ({ ...x, b: x.b - shift }));
}

export function parse(text, learner) {
  const [head, ...lines] = text.replace(/^﻿/, '').trim().split(/\r?\n/);
  const cols = head.split(','), at = name => {
    const i = cols.indexOf(name);
    if (i < 0) throw new Error(`${learner}: column "${name}" is missing`);
    return i;
  };
  const [topic, item, level, outcome] = ['topic', 'problem', 'level', 'outcome'].map(at);
  return lines.map((line, n) => {
    const c = line.split(',');
    const x = { learner, topic: c[topic], item: c[item], level: +c[level], outcome: c[outcome] };
    if (!(x.level in PRIOR) || !['right', 'wrong', 'skip'].includes(x.outcome)) throw new Error(`${learner}: cannot read line ${n + 2}`);
    return x;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('usage: node tools/calibrate.mjs answers/*.csv'); process.exit(1); }
  const topics = Object.values(Object.groupBy(files.flatMap(f => parse(readFileSync(f, 'utf8'), f)), x => x.topic));
  const result = topics.flatMap(rows => calibrate(rows).sort((x, y) => x.b - y.b));
  console.log('problem'.padEnd(26), 'assumed'.padStart(8), 'estimated'.padStart(10), 'learners'.padStart(9));
  for (const x of result) console.log(x.item.padEnd(26), x.prior.toFixed(2).padStart(8), x.b.toFixed(2).padStart(10), String(x.answers).padStart(9), x.answers < 100 ? '  too few' : '');
}
