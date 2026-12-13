// อัตราส่วนตรีโกณมิติ (ม.3): the Grade 9 topic in the paper's experiment.
import { m, num, frac, surd, fr, rt, sup, deg, fn2, row } from '../math.js';

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37], [9, 40, 41]];
// sides are [n, r, d] for n√r/d
const SPECIAL = {
  sin: { 30: [1, 1, 2], 45: [1, 2, 2], 60: [1, 3, 2] },
  cos: { 30: [1, 3, 2], 45: [1, 2, 2], 60: [1, 1, 2] },
  tan: { 30: [1, 3, 3], 45: [1, 1, 1], 60: [1, 3, 1] },
};
const SQ = { // squares of the same values, as [numerator, denominator]
  sin: { 30: [1, 4], 60: [3, 4] }, cos: { 30: [3, 4], 60: [1, 4] }, tan: { 30: [1, 3], 60: [3, 1] },
};
const TABLE = { 25: [0.42, 0.91, 0.47], 35: [0.57, 0.82, 0.7], 40: [0.64, 0.77, 0.84], 50: [0.77, 0.64, 1.19], 55: [0.82, 0.57, 1.43] };

// Right triangle: A at lower left, B at the top, right angle at C (lower right).
// Drawn tall or wide to match which leg is longer, though not to scale.
const triangle = (opp, adj, hyp) => {
  const x = opp > adj ? 125 : 210, y = opp > adj ? 25 : 55;
  return `<svg class="fig" viewBox="0 0 260 200" role="img" aria-label="สามเหลี่ยมมุมฉาก ABC มีมุม C เป็นมุมฉาก ด้าน BC ยาว ${opp} ด้าน AC ยาว ${adj} ด้าน AB ยาว ${hyp}">` +
  `<path d="M30 165H${x}V${y}Z"/><path class="thin" d="M${x - 14} 165v-14h14"/>` +
  `<text x="14" y="171">A</text><text x="${x + 6}" y="${y + 5}">B</text><text x="${x + 6}" y="175">C</text>` +
  `<text x="${(30 + x) / 2}" y="188" text-anchor="middle">${adj}</text><text x="${x + 8}" y="${(165 + y) / 2 + 5}">${opp}</text>` +
  `<text x="${(30 + x) / 2 - 10}" y="${(165 + y) / 2 - 6}" text-anchor="end">${hyp}</text></svg>`;
};

const sides = ({ pick }, small = 7) => {
  const [a, b, h] = pick(TRIPLES.slice(0, small));
  return pick([[a, b, h], [b, a, h]]);
};

export default [
  {
    id: 'trig-ratio', concepts: ['นิยามอัตราส่วนตรีโกณมิติ'], quick: true,
    make(t) {
      const [o, a, h] = sides(t, 5), f = t.pick(['sin', 'cos', 'tan']);
      const all = {
        sin: [frac(o, h), 'ใช้นิยามของ sin แทน'], cos: [frac(a, h), 'ใช้นิยามของ cos แทน'], tan: [frac(o, a), 'ใช้นิยามของ tan แทน'],
      };
      const flip = { sin: frac(h, o), cos: frac(h, a), tan: frac(a, o) };
      const words = { sin: 'ด้านตรงข้ามมุม ÷ ด้านตรงข้ามมุมฉาก', cos: 'ด้านประชิดมุม ÷ ด้านตรงข้ามมุมฉาก', tan: 'ด้านตรงข้ามมุม ÷ ด้านประชิดมุม' };
      return {
        vars: { o, a, h, f },
        q: `จากรูป ${m(f, 'A')} เท่ากับเท่าไร${triangle(o, a, h)}`,
        a: all[f][0],
        wrong: [...Object.keys(all).filter(k => k !== f).map(k => all[k]), [flip[f], 'กลับเศษกับส่วน']],
        steps: [
          `มองจากมุม ${m('A')}: ด้านตรงข้ามมุมยาว ${m(o)} ด้านประชิดมุมยาว ${m(a)} ด้านตรงข้ามมุมฉากยาว ${m(h)}`,
          `${m(f, 'A')} = ${words[f]} = ${all[f][0].html}`,
        ],
      };
    },
  },
  {
    id: 'trig-special', concepts: ['ค่าของมุม 30°, 45°, 60°'], quick: true,
    make({ pick }) {
      const f = pick(['sin', 'cos', 'tan']), x = pick([30, 45, 60]);
      const v = (g, y) => surd(...SPECIAL[g][y]);
      return {
        vars: { f, x },
        q: `${m(f, deg(x))} มีค่าเท่ากับเท่าไร`,
        a: v(f, x),
        wrong: [
          ...['sin', 'cos', 'tan'].filter(g => g !== f).map(g => [v(g, x), `ตอบค่าของ ${g} แทน`]),
          ...[30, 45, 60].filter(y => y !== x).map(y => [v(f, y), 'สลับค่ากับมุมพิเศษอื่น']),
        ],
        steps: [
          x === 45
            ? `ใช้สามเหลี่ยมมุมฉากหน้าจั่ว ด้านยาว ${m(1)}, ${m(1)} และ ${m(rt(2))}`
            : `ใช้ครึ่งหนึ่งของสามเหลี่ยมด้านเท่า ด้านตรงข้ามมุม ${m(deg(30))} ยาว ${m(1)} ด้านตรงข้ามมุม ${m(deg(60))} ยาว ${m(rt(3))} และด้านตรงข้ามมุมฉากยาว ${m(2)}`,
          `${m(f, deg(x), '=')} ${v(f, x).html}`,
        ],
      };
    },
  },
  {
    id: 'trig-expression', concepts: ['ค่าของมุม 30°, 45°, 60°'], quick: false,
    make({ pick }) {
      const a = pick([4, 8, 12, 16]), b = pick([3, 6, 9]), c = pick([4, 8, 12]);
      const x = pick([30, 60]), y = pick([30, 60]), z = pick([30, 60]);
      const t = (k, [p, q]) => (k * p) / q, other = d => 90 - d;
      const A = t(a, SQ.sin[x]), B = t(b, SQ.tan[y]), C = t(c, SQ.cos[z]);
      return {
        vars: { a, b, c, x, y, z },
        q: `จงหาค่าของ ${m(a, fn2('sin', x), '+', b, fn2('tan', y), '−', c, fn2('cos', z))}`,
        a: num(A + B - C),
        wrong: [
          [num(t(a, SQ.sin[other(x)]) + B - C), 'สลับค่า sin ของ 30° กับ 60°'],
          [num(A + B - t(c, SQ.cos[other(z)])), 'สลับค่า cos ของ 30° กับ 60°'],
          [num(A + t(b, SQ.tan[other(y)]) - C), 'สลับค่า tan ของ 30° กับ 60°'],
          [num(A + B + C), 'ใช้เครื่องหมายผิดในพจน์สุดท้าย'],
        ],
        steps: [
          `หาค่ากำลังสองทีละตัว: ${m(fn2('sin', x), '=', fr(...SQ.sin[x]))}, ${m(fn2('tan', y), '=', SQ.tan[y][1] === 1 ? 3 : fr(1, 3))}, ${m(fn2('cos', z), '=', fr(...SQ.cos[z]))}`,
          `คูณสัมประสิทธิ์: ${m(A, '+', B, '−', C)}`,
          `ได้ ${m(A + B - C)}`,
        ],
      };
    },
  },
  {
    id: 'trig-height', concepts: ['การหาความยาวด้านด้วย tan'], quick: false,
    make({ pick, int }) {
      const x = pick(Object.keys(TABLE)), [s, c, t] = TABLE[x], d = 5 * int(4, 16);
      const r = v => +v.toFixed(2);
      return {
        vars: { d, x: +x },
        q: `ยืนห่างจากฐานเสาธง ${m(d)} เมตร มองยอดเสาที่มุมเงย ${m(deg(x))} เสาธงสูงจากระดับสายตาประมาณกี่เมตร` +
          `<p class="given">กำหนดให้ ${m('sin', deg(x), '≈', s)}, ${m('cos', deg(x), '≈', c)}, ${m('tan', deg(x), '≈', t)}</p>`,
        a: num(r(d * t), 'เมตร'),
        wrong: [
          [num(r(d * s), 'เมตร'), 'ใช้ sin ทั้งที่โจทย์ไม่ได้ให้ด้านตรงข้ามมุมฉาก'],
          [num(r(d * c), 'เมตร'), 'ใช้ cos ทั้งที่ต้องการด้านตรงข้ามมุม'],
          [num(r(d / t), 'เมตร'), 'นำ tan ไปหารระยะทาง แทนที่จะคูณ'],
          [num(d, 'เมตร'), 'คิดว่าความสูงเท่ากับระยะห่าง ซึ่งจริงเฉพาะมุม 45°'],
        ],
        steps: [
          `ความสูงอยู่ตรงข้ามมุม ${m(deg(x))} ส่วนระยะ ${m(d)} เมตรอยู่ประชิดมุม จึงใช้ ${m('tan')}`,
          `${m('tan', deg(x))} = ความสูง ÷ ${m(d)}`,
          `ความสูง ${m('≈', d, '×', t, '=', r(d * t))} เมตร`,
        ],
      };
    },
  },
  {
    id: 'trig-from-sin', concepts: ['นิยามอัตราส่วนตรีโกณมิติ', 'ทฤษฎีบทพีทาโกรัส'], quick: true,
    make(t) {
      const [o, a, h] = sides(t);
      return {
        vars: { o, h },
        q: `มุม ${m('A')} เป็นมุมแหลม และ ${m('sin', 'A', '=', fr(o, h))} แล้ว ${m('tan', 'A')} เท่ากับเท่าไร`,
        a: frac(o, a),
        wrong: [
          [frac(a, h), 'ตอบค่า cos แทน tan'],
          [frac(a, o), 'กลับเศษกับส่วน'],
          [frac(o, h - o), 'หาด้านที่เหลือโดยลบความยาวตรง ๆ แทนที่จะใช้พีทาโกรัส'],
          [frac(h, o), 'กลับเศษกับส่วนของ sin'],
        ],
        steps: [
          `ให้ด้านตรงข้ามมุม ${m('A')} ยาว ${m(o)} และด้านตรงข้ามมุมฉากยาว ${m(h)}`,
          `ด้านประชิดมุม: ${m(rt(row(sup(h, 2), '−', sup(o, 2))), '=', a)}`,
          `${m('tan', 'A', '=')} ${frac(o, a).html}`,
        ],
      };
    },
  },
  {
    id: 'trig-area', concepts: ['การหาความสูงด้วย sin', 'พื้นที่สามเหลี่ยม'], quick: true,
    make({ int, pick }) {
      const a = 2 * int(2, 8), b = 2 * int(2, 8), x = pick([30, 60]), k = a * b;
      const s = x === 30 ? 1 : 3, c = x === 30 ? 3 : 1;
      const u = v => ({ ...v, html: `${v.html} ตารางหน่วย` });
      return {
        vars: { a, b, x },
        q: `สามเหลี่ยมมีด้านสองด้านยาว ${m(a)} และ ${m(b)} หน่วย ทำมุมกัน ${m(deg(x))} พื้นที่ของสามเหลี่ยมเท่ากับเท่าไร`,
        a: u(surd(k, s, 4)),
        wrong: [
          [u(surd(k, c, 4)), 'ใช้ cos หาความสูงแทน sin'],
          [u(surd(k, s, 2)), 'ลืมคูณครึ่งหนึ่งในสูตรพื้นที่'],
          [u(surd(k, 1, 2)), 'ใช้ด้านเอียงเป็นความสูงโดยตรง'],
          [u(surd(k, 3, x === 30 ? 6 : 2)), 'ใช้ tan หาความสูงแทน sin'],
          [u(surd(k, s, 8)), 'คูณครึ่งหนึ่งซ้ำสองครั้ง'],
        ],
        steps: [
          `ให้ด้านยาว ${m(a)} เป็นฐาน ความสูงคือ ${m(b, '×', 'sin', deg(x))}`,
          `พื้นที่ ${m('=', fr(1, 2), '×', a, '×', b, '×', 'sin', deg(x))}`,
          `ได้ ${u(surd(k, s, 4)).html}`,
        ],
      };
    },
  },
  {
    id: 'trig-two-angles', concepts: ['มุมเงย', 'ระบบสมการ'], quick: false,
    make({ int }) {
      const d = 4 * int(3, 20), u = v => ({ ...v, html: `${v.html} เมตร` });
      return {
        vars: { d },
        q: `มองยอดตึกเป็นมุมเงย ${m(deg(30))} เมื่อเดินเข้าหาตึก ${m(d)} เมตร มุมเงยเปลี่ยนเป็น ${m(deg(60))} ยอดตึกสูงจากระดับสายตาเท่ากับเท่าไร`,
        a: u(surd(d, 3, 2)),
        wrong: [
          [u(surd(d, 3)), 'คิดว่าระยะที่เดินคือระยะที่เหลือถึงตึก'],
          [u(surd(d, 3, 3)), 'คิดว่าระยะที่เดินคือระยะทั้งหมดถึงตึก'],
          [u(surd(d, 1, 2)), 'ตอบระยะที่เหลือถึงตึก แทนความสูง'],
          [u(surd(3 * d, 1, 2)), 'ตอบระยะจากจุดแรกถึงตึก แทนความสูง'],
        ],
        steps: [
          `ให้ความสูงเป็น ${m('h')} และระยะจากจุดที่สองถึงตึกเป็น ${m('x')}`,
          `จากจุดที่สอง: ${m('h', '=', 'x', rt(3))} จากจุดแรก: ${m('h', '=', fr(row('x', '+', d), rt(3)))}`,
          `จับเท่ากัน: ${m(3, 'x', '=', 'x', '+', d)} ได้ ${m('x', '=', d / 2)}`,
          `${m('h', '=')} ${u(surd(d, 3, 2)).html}`,
        ],
      };
    },
  },
  {
    id: 'trig-divide-cos', concepts: ['ความสัมพันธ์ของ sin, cos, tan', 'เศษส่วนพหุนาม'], quick: false,
    make({ int }) {
      let p, q, a, b, c, d;
      do { [p, q, a, b, c, d] = [int(1, 5), int(2, 5), int(2, 6), int(1, 5), int(2, 6), int(1, 5)]; }
      while (p === q || c * p <= d * q || c * q === d * p || c === d || a * d === b * c);
      return {
        vars: { p, q, a, b, c, d },
        q: `มุม ${m('A')} เป็นมุมแหลม และ ${m('tan', 'A', '=', frac(p, q).html.slice(6, -7))} จงหาค่าของ ${m(fr(row(a, 'sin', 'A', '+', b, 'cos', 'A'), row(c, 'sin', 'A', '−', d, 'cos', 'A')))}`,
        a: frac(a * p + b * q, c * p - d * q),
        wrong: [
          [frac(a * q + b * p, c * q - d * p), 'สลับค่า sin กับ cos'],
          [frac(a * p + b * q, c * p + d * q), 'ใช้เครื่องหมายในตัวส่วนผิด'],
          [frac(a + b, c - d), 'ตัด sin A และ cos A ทิ้งทั้งที่มีค่าไม่เท่ากัน'],
          [frac(a * p + b, c * p - d), 'แทน tan A ด้วยตัวเศษเพียงอย่างเดียว'],
        ],
        steps: [
          `หารทั้งเศษและส่วนด้วย ${m('cos', 'A')} จะเหลือเฉพาะ ${m('tan', 'A')}`,
          m(fr(row(a, 'tan', 'A', '+', b), row(c, 'tan', 'A', '−', d))),
          `แทนค่า ${m('tan', 'A')} แล้วคูณทั้งเศษและส่วนด้วยตัวส่วนของ ${m('tan', 'A')} ได้ ${frac(a * p + b * q, c * p - d * q).html}`,
        ],
      };
    },
  },
  {
    id: 'trig-product', concepts: ['เอกลักษณ์ตรีโกณมิติ'], quick: false, advanced: true,
    make(t) {
      const [o, a, h] = sides(t), s = o + a, H = h * h;
      return {
        vars: { o, a, h },
        q: `ถ้า ${m('sin', 'A', '+', 'cos', 'A', '=', fr(s, h))} แล้ว ${m('sin', 'A', '×', 'cos', 'A')} เท่ากับเท่าไร`,
        a: frac(o * a, H),
        wrong: [
          [frac(2 * o * a, H), 'ลืมหารด้วย 2 หลังจากย้ายข้าง'],
          [frac(s * s, 2 * H), 'ลืมลบ sin²A + cos²A ซึ่งเท่ากับ 1'],
          [frac(s * s, H), 'ยกกำลังสองแล้วคิดว่าได้ผลคูณทันที'],
          [frac(s * s + H, 2 * H), 'บวก 1 แทนที่จะลบ 1'],
          [frac(o * a, 2 * H), 'หารด้วย 2 เกินไปหนึ่งครั้ง'],
          [frac(s - h, 2 * h), 'ลืมยกกำลังสองของค่าที่โจทย์ให้'],
        ],
        steps: [
          `ยกกำลังสองทั้งสองข้าง: ${m(sup(row('(', 'sin', 'A', '+', 'cos', 'A', ')'), 2), '=', fr(s * s, H))}`,
          `กระจายแล้วใช้ ${m('<msup><mi>sin</mi><mn>2</mn></msup>', 'A', '+', '<msup><mi>cos</mi><mn>2</mn></msup>', 'A', '=', 1)} ได้ ${m(1, '+', 2, 'sin', 'A', 'cos', 'A', '=', fr(s * s, H))}`,
          `${m('sin', 'A', 'cos', 'A', '=', fr(1, 2), '(', fr(s * s, H), '−', 1, ')', '=')} ${frac(o * a, H).html}`,
        ],
      };
    },
  },
  {
    id: 'trig-sin-squares', concepts: ['เอกลักษณ์ตรีโกณมิติ', 'ผลบวกแบบจับคู่'], quick: false, advanced: true,
    make({ pick }) {
      const f = pick(['sin', 'cos']), g = f === 'sin' ? 'cos' : 'sin';
      const k = pick([2, 3, 5, 6, 9, 10, 15]), terms = 90 / k - 1;
      return {
        vars: { f, k },
        q: `จงหาค่าของ ${m(fn2(f, k))} ${m('+', fn2(f, 2 * k))} ${m('+', fn2(f, 3 * k))} ${m('+', '…')} ${m('+', fn2(f, 90 - k))}`,
        a: num(terms / 2),
        wrong: [
          [num(terms), 'ลืมว่าสองพจน์รวมกันจึงได้ 1'],
          [num((terms + 1) / 2), 'นับจำนวนพจน์เกินไปหนึ่ง'],
          [num((terms - 1) / 2), 'นับจำนวนพจน์ขาดไปหนึ่ง'],
          [num(terms / 4), 'หารจำนวนคู่ด้วย 2 ซ้ำอีกครั้ง'],
        ],
        steps: [
          `${m(f, '(', deg(90), '−', 'x', ')', '=', g, 'x')} ดังนั้นพจน์แรกกับพจน์สุดท้ายรวมกันได้ ${m(1)} และคู่ถัดเข้ามาก็เช่นกัน`,
          `จำนวนพจน์ทั้งหมดคือ ${m(90, '÷', k, '−', 1, '=', terms)}`,
          terms % 2
            ? `จับคู่ได้ ${m((terms - 1) / 2)} คู่ เหลือ ${m(fn2(f, 45), '=', fr(1, 2))} รวมเป็น ${m(terms / 2)}`
            : `จับคู่ได้พอดี ${m(terms / 2)} คู่ ผลบวกจึงเท่ากับ ${m(terms / 2)}`,
        ],
      };
    },
  },
];
