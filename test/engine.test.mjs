import test from 'node:test';
import assert from 'node:assert/strict';
import { levelOf, PRIOR } from '../js/levels.js';
import { PLACEMENT, guessRate, levelFor, newLearner, nextTheta, pCorrect, pickNext, record } from '../js/engine.js';
import { rng } from '../js/math.js';
import { bank, normal, run } from '../tools/simulate.mjs';
import { calibrate, parse } from '../tools/calibrate.mjs';

const practise = (outcome, n, s = newLearner()) => {
  for (let i = 0; i < n; i++) s = record(s, pickNext(s, bank, () => 0), outcome);
  return s;
};

test('level rule follows Table 1', () => {
  const l = (n, quick, advanced) => levelOf({ concepts: Array(n).fill('x'), quick, advanced });
  assert.deepEqual([l(1, true), l(1, false), l(2, true), l(3, false), l(1, false, true)], [1, 2, 3, 4, 5]);
  assert.throws(() => l(4, true));
});

test('answers move ability the right way', () => {
  const up = nextTheta(0, 5, 0, 'right'), wrong = nextTheta(0, 5, 0, 'wrong'), skip = nextTheta(0, 5, 0, 'skip');
  assert.ok(up > 0 && wrong < 0 && skip < 0);
  // a lucky guess on a very hard problem says little
  assert.ok(nextTheta(-2, 5, 2, 'right') + 2 < nextTheta(-2, 5, -2, 'right') + 2);
  assert.ok(Math.abs(pCorrect(-9, 2) - 0.25) < 0.001);
});

test('strong learners reach level 5, weak learners stay at level 1, and both stay in range', () => {
  assert.equal(levelFor(practise('right', 30).theta), 5);
  assert.equal(levelFor(practise('skip', 30).theta), 1);
  assert.ok(Math.abs(practise('right', 500).theta) <= 4 && Math.abs(practise('wrong', 500).theta) <= 4);
});

test('a missed problem type returns three questions later, once', () => {
  let s = practise('right', PLACEMENT);
  const missed = pickNext(s, bank, () => 0);
  s = record(s, missed, 'wrong');
  for (let i = 0; i < 3; i++) {
    const t = pickNext(s, bank, () => 0);
    assert.notEqual(t.id, missed.id, `came back after ${i} questions`);
    s = record(s, t, 'right');
  }
  const back = pickNext(s, bank, () => 0);
  assert.deepEqual([back.id, back.retry], [missed.id, true]);
  for (const outcome of ['right', 'wrong']) {
    assert.ok(!record(s, back, outcome).retry.some(r => r.id === missed.id), `queued again after ${outcome}`);
  }
});

test('misses during placement are not queued', () => {
  assert.equal(practise('wrong', PLACEMENT).retry.length, 0);
});

test('learners who skip and learners who guess end at about the same estimate', () => {
  const r = rng(3), end = skips => {
    let sum = 0;
    for (let i = 0; i < 600; i++) {
      let s = newLearner();
      for (let n = 0; n < 38; n++) {
        const t = pickNext(s, bank, r), knows = r() < pCorrect(0, PRIOR[t.level], 0);
        s = record(s, t, knows ? 'right' : skips ? 'skip' : r() < 0.25 ? 'right' : 'wrong');
      }
      sum += s.theta;
    }
    return sum / 600;
  };
  const skip = end(true), guess = end(false);
  assert.ok(Math.abs(skip) < 0.2 && Math.abs(guess) < 0.2, `true 0, skip ${skip.toFixed(2)}, guess ${guess.toFixed(2)}`);
  assert.equal(guessRate([]), 0.25);
});

test('when ability grows, adapting fits better than placing once', () => {
  const { once, adaptive } = run({ learners: 400, growth: 1 });
  assert.ok(adaptive.fit > once.fit && adaptive.rmse < once.rmse);
});

test('calibration recovers hidden difficulties from simulated answers', () => {
  const r = rng(7), truth = Object.fromEntries(bank.map(t => [t.id, PRIOR[t.level] * 0.4 + normal(r) * 0.5]));
  const rows = [];
  for (let i = 0; i < 1500; i++) {
    const ability = normal(r), honest = i % 2, seen = {};
    let s = newLearner();
    for (let n = 0; n < 30; n++) {
      const t = pickNext(s, bank, r);
      // Each worked solution makes the next question of that type easier.
      const learned = 0.5 * Math.min(2, seen[t.id] ?? 0);
      seen[t.id] = (seen[t.id] ?? 0) + 1;
      const knows = r() < pCorrect(ability + learned, truth[t.id], 0);
      const outcome = knows ? 'right' : honest ? 'skip' : r() < 0.25 ? 'right' : 'wrong';
      rows.push({ learner: i, item: t.id, level: t.level, outcome });
      s = record(s, t, outcome);
    }
  }
  const est = calibrate(rows);
  const mean = f => est.reduce((a, x) => a + f(x), 0) / est.length;
  // Only differences between types can be recovered, so both sides are centred first.
  const rmse = f => Math.sqrt(mean(x => (f(x) - mean(f) - truth[x.item] + mean(y => truth[y.item])) ** 2));
  const after = rmse(x => x.b), before = rmse(x => x.prior);
  assert.ok(after < 0.35 && after < before / 2, `error ${before.toFixed(2)} -> ${after.toFixed(2)}`);
});

test('answer files are read strictly', () => {
  assert.equal(parse('topic,problem,level,outcome\na,x,2,right\na,x,2,wrong\nb,y,2,skip\n', 'f').length, 3);
  assert.throws(() => parse('topic,problem,level\na,x,2\n', 'f'), /outcome/);
  assert.throws(() => parse('topic,problem,level,outcome\na,x,9,right\n', 'f'), /line 2/);
});
