// Every generator is checked against a second calculation that does not share its formula:
// brute force where possible, otherwise floating-point geometry or raw data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, build } from '../js/problems/index.js';

const SEEDS = 500;
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const total = xs => xs.reduce((a, b) => a + b, 0);
const mean = xs => total(xs) / xs.length;
const median = xs => { const s = [...xs].sort((a, b) => a - b), n = s.length; return (s[(n - 1) >> 1] + s[n >> 1]) / 2; };
const variance = xs => mean(xs.map(x => (x - mean(xs)) ** 2));
const hcf = (a, b) => range(1, Math.min(a, b)).filter(d => a % d === 0 && b % d === 0).at(-1);
const rad = d => (d * Math.PI) / 180;
const only = xs => { const u = [...new Set(xs)]; assert.equal(u.length, 1, `expected one solution, got ${u}`); return u[0]; };

const fourWithProduct = n => {
  const ds = range(1, n).filter(d => n % d === 0), out = [];
  for (const a of ds) for (const b of ds) for (const c of ds) {
    const d = n / (a * b * c);
    if (a < b && b < c && Number.isInteger(d) && d > c) out.push(a + b + c + d);
  }
  return Math.max(...out);
};
const gcdEquation = (g, K) => only(range(1, K).filter(x => K % x === 0)
  .map(x => [x, K / x - x]).filter(([x, y]) => y > 0 && hcf(x, y) === g).map(([x, y]) => x + y));
const shifted = (k, c) => {
  const out = [], hi = c + k;
  for (let a = 1; a <= hi; a++) for (let b = a + 1; b <= hi; b++) for (let d = b + 1; d <= hi; d++)
    if ((a - k) * (b - k) * (d - k) === c) out.push(a + b + d);
  return only(out);
};
const largest = ({ mean: M, med, mode }) => {
  const S = 5 * M; let best = 0;
  for (let a = 1; a <= med; a++) for (let b = a; b <= med; b++) for (let d = med; d <= S; d++) {
    const e = S - a - b - med - d;
    if (e < d) break;
    const count = {};
    for (const x of [a, b, med, d, e]) count[x] = (count[x] ?? 0) + 1;
    const top = Math.max(...Object.values(count));
    const modes = Object.keys(count).filter(x => count[x] === top);
    if (top > 1 && modes.length === 1 && +modes[0] === mode) best = Math.max(best, e);
  }
  return best;
};

const CHECK = {
  'number-gcd': v => hcf(v.a, v.b),
  'number-exponent': v => Math.round(Math.log(v.x ** v.a * v.x ** v.b / v.x ** v.c) / Math.log(v.x)),
  'number-gcd-equation': v => gcdEquation(v.g, v.K),
  'number-divisors': v => range(1, v.n).filter(d => v.n % d === 0).length,
  'number-max-sum': v => fourWithProduct(v.n),
  'number-ratio-lcm': v => only(range(1, v.L).filter(k => {
    const a = k * v.p, b = k * v.q;
    return (a * b) / hcf(a, b) === v.L;
  }).map(k => k * (v.p + v.q))),
  'number-shifted-product': v => shifted(v.k, v.c),
  'number-cubes': v => {
    const root = Math.sqrt(v.s ** 2 - 4 * v.p);
    return ((v.s + root) / 2) ** 3 + ((v.s - root) / 2) ** 3;
  },
  'number-power-sum': v => {
    const [a, b, c] = v.xs;
    assert.deepEqual([a + b + c, a * b + b * c + c * a, a * b * c], [v.s, v.q, v.r]);
    return a ** 3 + b ** 3 + c ** 3;
  },
  'number-power-mod': v => Number(BigInt(v.a) ** BigInt(v.n) % BigInt(v.M)),
  'stats-mean': v => mean(v.xs),
  'stats-median': v => median(v.xs),
  'stats-stem-leaf': v => median(v.xs),
  'stats-frequency-mean': v => mean(v.vs.flatMap((x, i) => Array(v.fs[i]).fill(x))),
  'stats-new-value': v => only(range(-200, 400).filter(x => Math.abs(mean([...Array(v.n).fill(v.m1), x]) - v.m2) < 1e-9)),
  'stats-combined-mean': v => mean([...Array(v.n1).fill(v.m1), ...Array(v.n2).fill(v.m2)]),
  'stats-largest-value': largest,
  'stats-corrected-mean': v => {
    // any data set with this total will do: the wrong value, the removed value, and filler
    const fill = (v.n * v.m1 - v.bad - v.out) / (v.n - 2);
    return mean([v.good, ...Array(v.n - 2).fill(fill)]);
  },
  'stats-variance-scale': v => {
    const s = Math.sqrt(v.v);
    return variance([-s, s].map(x => v.a * x + v.b));
  },
  'stats-variance-sums': v => {
    const s = Math.sqrt(v.S / v.n - v.mean ** 2), xs = [v.mean - s, v.mean + s];
    assert.ok(Math.abs(mean(xs.map(x => x * x)) * v.n - v.S) < 1e-6);
    return variance(xs);
  },
  'trig-ratio': v => Math[v.f](Math.atan2(v.o, v.a)),
  'trig-special': v => Math[v.f](rad(v.x)),
  'trig-expression': v => v.a * Math.sin(rad(v.x)) ** 2 + v.b * Math.tan(rad(v.y)) ** 2 - v.c * Math.cos(rad(v.z)) ** 2,
  'trig-height': v => v.d * Math.tan(rad(v.x)),
  'trig-from-sin': v => Math.tan(Math.asin(v.o / v.h)),
  'trig-area': v => Math.abs(v.a * v.b * Math.sin(rad(v.x))) / 2,
  'trig-two-angles': v => {
    let lo = 0, hi = 10 * v.d; // bisect on the height
    for (let i = 0; i < 200; i++) {
      const h = (lo + hi) / 2;
      (h / Math.tan(rad(30)) - h / Math.tan(rad(60)) < v.d) ? (lo = h) : (hi = h);
    }
    return lo;
  },
  'trig-divide-cos': v => {
    const A = Math.atan2(v.p, v.q);
    return (v.a * Math.sin(A) + v.b * Math.cos(A)) / (v.c * Math.sin(A) - v.d * Math.cos(A));
  },
  'trig-product': v => { const A = Math.atan2(v.o, v.a); return Math.sin(A) * Math.cos(A); },
  'trig-sin-squares': v => total(range(1, 90 / v.k - 1).map(i => Math[v.f](rad(i * v.k)) ** 2)),
};

// Read a choice back from its MathML, so what the student sees is tested, not only `val`.
function shown(html) {
  let s = html.match(/<math>(.*?)<\/math>/)[1];
  const inner = '((?:(?!<m|</m).)*)';
  for (let before = ''; s !== before;) {
    before = s;
    s = s.replace(new RegExp(`<mn>${inner}</mn>`, 'g'), ' $1 ')
      .replace(/<mo[^>]*>−<\/mo>/g, ' -1 ')
      .replace(new RegExp(`<msqrt>${inner}</msqrt>`, 'g'), (_, a) => ` ${Math.sqrt(+a)} `)
      .replace(new RegExp(`<mrow>${inner}</mrow>`, 'g'), (_, a) => ` ${a.trim().split(/\s+/).reduce((x, y) => x * y, 1)} `)
      .replace(/<mfrac>\s*(\S+)\s+(\S+)\s*<\/mfrac>/g, (_, a, b) => ` ${a / b} `);
  }
  return Number(s);
}

test('there are 2 templates at each of 5 levels in each of 3 topics', () => {
  for (const t of Object.values(TOPICS)) {
    assert.deepEqual(t.templates.map(x => x.level).sort(), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  }
});

for (const t of Object.values(TOPICS).flatMap(x => x.templates)) {
  test(`${t.id}: ${SEEDS} problems`, () => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const p = build(t.id, seed), at = `${t.id} seed ${seed}`;
      assert.equal(p.choices.length, 4, at);
      const right = p.choices.filter(c => c.right);
      assert.equal(right.length, 1, at);
      // trig-height uses a two-decimal table, as the question says
      const tol = t.id === 'trig-height' ? p.vars.d * 0.006 : 1e-6;
      const expected = CHECK[t.id](p.vars);
      assert.ok(Math.abs(right[0].val - expected) <= tol, `${at}: says ${right[0].val}, recomputed ${expected}`);
      assert.equal(new Set(p.choices.map(c => c.html)).size, 4, `${at}: two choices look the same`);
      for (const c of p.choices) {
        assert.ok(Math.abs(shown(c.html) - c.val) < 1e-4, `${at}: shows ${c.html} for ${c.val}`);
        assert.ok(c.right || c.why, at);
      }
      assert.ok(!/undefined|NaN|\[object/.test(p.q + p.steps.join('')), at);
      assert.deepEqual(build(t.id, seed), p, `${at}: not reproducible`);
    }
  });
}

test("the brute-force checkers above agree with the paper's Table 1 examples", () => {
  assert.equal(gcdEquation(6, 288), 48);
  assert.equal(fourWithProduct(60), 16);
  assert.equal(shifted(3, 4), 8);
});
