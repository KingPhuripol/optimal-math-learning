// Compares placing a learner once (2025 study) with updating after every answer (this version).
// Simulated learners only. It shows how the algorithm behaves, not how much students learn.
import { pathToFileURL } from 'node:url';
import { GUESS, PLACEMENT, newLearner, nextTheta, pCorrect, pickNext, record } from '../js/engine.js';
import { PRIOR } from '../js/levels.js';
import { rng } from '../js/math.js';

export const bank = [1, 2, 3, 4, 5].flatMap(level => ['a', 'b'].map(x => ({ id: `${level}${x}`, level })));
export const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const PRACTICE = 30;

// truth(level) is the real difficulty of a level; the engine only ever sees PRIOR.
export function run({ learners = 1000, growth = 0, truth = l => PRIOR[l], seed = 1 } = {}) {
  const r = rng(seed);
  const out = { once: { fit: 0, sq: 0 }, adaptive: { fit: 0, sq: 0 } };
  const fits = p => p >= 0.55 && p <= 0.85;
  for (let i = 0; i < learners; i++) {
    const start = normal(r) * 1.3 - 0.3;
    const ability = k => start + (growth * k) / PRACTICE;
    const answer = (k, level) => (r() < pCorrect(ability(k), truth(level), GUESS) ? 'right' : 'wrong');

    // Once: a 10-question test of random levels, then every question at the level it gave.
    // The paper does not give its placement rule, so this uses the same estimator as ours.
    let theta = newLearner().theta;
    for (let n = 0; n < 10; n++) {
      const level = 1 + Math.floor(r() * 5);
      theta = nextTheta(theta, n, PRIOR[level], answer(0, level));
    }
    const fixed = pickNext({ theta, n: 10, history: [], retry: [] }, bank, r).level;
    for (let k = 1; k <= PRACTICE; k++) out.once.fit += fits(pCorrect(ability(k), truth(fixed)));
    out.once.sq += (theta - ability(PRACTICE)) ** 2;

    let s = newLearner();
    for (let n = 0; n < PLACEMENT; n++) { const t = pickNext(s, bank, r); s = record(s, t, answer(0, t.level)); }
    for (let k = 1; k <= PRACTICE; k++) {
      const t = pickNext(s, bank, r);
      out.adaptive.fit += fits(pCorrect(ability(k), truth(t.level)));
      s = record(s, t, answer(k, t.level));
    }
    out.adaptive.sq += (s.theta - ability(PRACTICE)) ** 2;
  }
  for (const o of Object.values(out)) { o.fit /= learners * PRACTICE; o.rmse = Math.sqrt(o.sq / learners); delete o.sq; }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const flat = l => PRIOR[l] * 0.25;
  const cases = [
    ['Ability stays the same', {}],
    ['Ability grows by 1 logit', { growth: 1 }],
    ['Ability grows by 2 logits', { growth: 2 }],
    ['Levels barely differ in real difficulty', { truth: flat }],
  ];
  console.log('1,000 simulated learners, 30 practice questions each');
  console.log('fit = share of questions with a 55-85% chance of success; error = RMSE of final ability, logits\n');
  console.log('| Case | Fit, placed once | Fit, adaptive | Error, placed once | Error, adaptive |\n|---|---|---|---|---|');
  for (const [name, opt] of cases) {
    const { once, adaptive } = run(opt), pc = x => `${Math.round(x * 100)}%`;
    console.log(`| ${name} | ${pc(once.fit)} | ${pc(adaptive.fit)} | ${once.rmse.toFixed(2)} | ${adaptive.rmse.toFixed(2)} |`);
  }
}
