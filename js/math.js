// Small helpers shared by the problem generators. Every answer is { val, html }:
// val is compared, html is shown.

export function rng(seed) { // mulberry32: the same seed always rebuilds the same problem
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const tools = r => {
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const pick = xs => xs[int(0, xs.length - 1)];
  const shuffle = xs => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  return { int, pick, shuffle };
};

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a * b) / gcd(a, b);
export const sum = xs => xs.reduce((a, b) => a + b, 0);
export const asc = xs => [...xs].sort((a, b) => a - b);

// m('sin', 'A', '=', frac(3, 5)) -> inline MathML. Parts that are already markup pass through.
const token = p => {
  const s = String(p);
  if (s.startsWith('<')) return s;
  if (s === ',') return '<mo separator="true">,</mo>';
  if (/^[\d.]+$/.test(s)) return `<mn>${s}</mn>`;
  if (/^(sin|cos|tan)$/.test(s)) return `<mi>${s}</mi><mspace width="0.17em"/>`;
  if (/^[A-Za-z]$/.test(s)) return `<mi>${s}</mi>`;
  if (/^-[\d.]+$/.test(s)) return `<mrow><mo form="prefix">−</mo><mn>${s.slice(1)}</mn></mrow>`;
  return `<mo>${s.replace('<', '&lt;').replace('>', '&gt;')}</mo>`;
};
export const row = (...ps) => `<mrow>${ps.map(token).join('')}</mrow>`;
export const m = (...ps) => `<math>${row(...ps)}</math>`;
export const sup = (a, b) => `<msup>${token(a)}${token(b)}</msup>`;
export const fr = (a, b) => `<mfrac>${token(a)}${token(b)}</mfrac>`;
export const rt = a => `<msqrt>${token(a)}</msqrt>`;
export const deg = a => `<mn>${a}°</mn>`;
// sin²30° and friends
export const fn2 = (f, a) => `<msup><mi>${f}</mi><mn>2</mn></msup><mspace width="0.17em"/>${deg(a)}`;

export const num = (v, unit = '') => ({
  val: v,
  html: m(String(+v.toFixed(4))) + (unit && ` ${unit}`),
});

// n√r / d in lowest terms, with r square-free
export function surd(n, r = 1, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  for (let k = 2; k * k <= r; k++) while (r % (k * k) === 0) { r /= k * k; n *= k; }
  const g = gcd(n, d) || 1;
  n /= g; d /= g;
  const a = Math.abs(n);
  const top = r === 1 ? token(a) : a === 1 ? rt(r) : row(a, rt(r));
  const body = d === 1 ? top : fr(top, d);
  return { val: (n * Math.sqrt(r)) / d, html: m(...(n < 0 ? ['−', body] : [body])) };
}
export const frac = (n, d) => surd(n, 1, d);

export const same = (a, b) => Math.abs(a - b) < 1e-9;
