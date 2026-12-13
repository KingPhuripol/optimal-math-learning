// The page tells a student "you probably did this". Here each named mistake is carried out
// again from the question's own numbers, and must lead to the number that was offered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, build } from '../js/problems/index.js';

const sum = xs => xs.reduce((a, b) => a + b, 0), mean = xs => sum(xs) / xs.length;
const sorted = xs => [...xs].sort((a, b) => a - b);
const upTo = n => Array.from({ length: n }, (_, i) => i + 1);
const divisors = n => upTo(n).filter(d => n % d === 0);
const hcf = (a, b) => divisors(a).filter(d => b % d === 0).at(-1);
const primes = n => { const out = []; for (let p = 2; n > 1; p++) while (n % p === 0) { out.push(p); n /= p; } return out; };
const powers = n => Object.values(Object.groupBy(primes(n), p => p)).map(g => g.length);
const rad = d => (d * Math.PI) / 180, sq = x => x * x;
const each = v => v.vs.flatMap((x, i) => Array(v.fs[i]).fill(x));
const answer = { // correct values needed to describe a mistake, by search
  gcdPair: v => divisors(v.K).map(x => [x, v.K / x - x]).find(([x, y]) => y > 0 && hcf(x, y) === v.g),
  shifted: v => { for (const a of upTo(v.c + v.k)) for (const b of upTo(v.c + v.k)) for (const d of upTo(v.c + v.k)) if (a < b && b < d && (a - v.k) * (b - v.k) * (d - v.k) === v.c) return [a, b, d]; },
  ratio: v => { const k = upTo(v.L).find(k => (k * v.p * k * v.q) / hcf(k * v.p, k * v.q) === v.L); return [k, k * v.p, k * v.q]; },
  five: v => { const fourth = v.med + 1; return [v.mode, v.mode, v.med, fourth, 5 * v.mean - 2 * v.mode - v.med - fourth]; },
};
const expr = (v, { x = v.x, y = v.y, z = v.z, sign = -1 } = {}) =>
  v.a * sq(Math.sin(rad(x))) + v.b * sq(Math.tan(rad(y))) + sign * v.c * sq(Math.cos(rad(z)));
const DATA = { 25: [0.42, 0.91, 0.47], 35: [0.57, 0.82, 0.7], 40: [0.64, 0.77, 0.84], 50: [0.77, 0.64, 1.19], 55: [0.82, 0.57, 1.43] };
const ratios = v => ({ sin: v.o / v.h, cos: v.a / v.h, tan: v.o / v.a });
const special = () => v => [30, 45, 60].filter(x => x !== v.x).map(x => Math[v.f](rad(x)));

// Each entry returns the number, or every number, that the mistake can lead to.
const MISTAKE = {
  'number-gcd': {
    'หารร่วมออกยังไม่หมด': v => divisors(v.a).filter(d => v.b % d === 0 && d < hcf(v.a, v.b)),
    'สลับ ห.ร.ม. กับ ค.ร.น.': v => upTo(v.a * v.b).find(n => n % v.a === 0 && n % v.b === 0),
    'ตอบตัวประกอบร่วมตัวแรกที่เจอ ซึ่งยังไม่ใช่ตัวที่มากที่สุด': v => divisors(v.a).filter(d => d > 1 && v.b % d === 0)[0],
    'ใช้ผลต่างของสองจำนวนแทน ห.ร.ม.': v => Math.max(v.a, v.b) - Math.min(v.a, v.b),
    'ตอบจำนวนที่น้อยกว่า โดยไม่ได้เช็กว่าหารอีกจำนวนลงตัวหรือไม่': v => sorted([v.a, v.b])[0],
  },
  'number-exponent': {
    'นำเลขชี้กำลังมาคูณกัน แทนที่จะบวก': v => v.a * v.b - v.c,
    'บวกเลขชี้กำลังของตัวหาร แทนที่จะลบ': v => sum([v.a, v.b, v.c]),
    'ลืมคิดตัวหาร': v => sum([v.a, v.b]),
    'สลับการบวกกับการลบเลขชี้กำลัง': v => v.a - v.b + v.c,
    'ลืมคิดกำลังตัวที่สอง': v => v.a - v.c,
    'ลืมคิดกำลังตัวแรก': v => v.b - v.c,
  },
  'number-gcd-equation': {
    'ลืมคูณ ห.ร.ม. กลับเข้าไป': v => sum(answer.gcdPair(v)) / v.g,
    'ตอบค่า x แทน x + y': v => answer.gcdPair(v)[0],
    'ตอบค่า y แทน x + y': v => answer.gcdPair(v)[1],
    'เลือกคู่จำนวนที่ตรงกับสมการ แต่ ห.ร.ม. ไม่ตรง': v => upTo(v.K).filter(x => v.K % x === 0 && v.K / x - x > 0 && hcf(x, v.K / x - x) !== v.g).map(x => x + (v.K / x - x)),
  },
  'number-divisors': {
    'คูณเลขชี้กำลังโดยไม่ได้บวกหนึ่งก่อน': v => powers(v.n).reduce((a, b) => a * b, 1),
    'นับจำนวนตัวประกอบเฉพาะ แทนที่จะนับตัวหารทั้งหมด': v => primes(v.n).length,
    'ลืมนับ 1 และตัวมันเอง': v => divisors(v.n).slice(1, -1).length,
    'นำจำนวนทางเลือกมาบวกกัน แทนที่จะคูณ': v => sum(powers(v.n).map(p => p + 1)),
    'ลืมนับตัวมันเอง': v => divisors(v.n).slice(0, -1).length,
    'นับตัวหารที่เป็นลบด้วย ทั้งที่โจทย์ถามจำนวนนับ': v => divisors(v.n).flatMap(d => [d, -d]).length,
    'นับ 1 และตัวมันเองซ้ำ': v => [1, v.n, ...divisors(v.n)].length,
  },
  'number-max-sum': {
    'ใช้ 1 ซ้ำ ทั้งที่ทั้งสี่จำนวนต้องต่างกัน': v => [sum([1, 1, 1, v.n]), sum([1, 1, 2, v.n / 2])],
    'ตอบเฉพาะจำนวนที่มากที่สุด แทนผลบวก': v => v.n / (1 * 2 * 3),
    'ลืมรวม 1 ในผลบวก': v => sum([2, 3, v.n / 6]),
  },
  'number-ratio-lcm': {
    'ตอบตัวคูณร่วม ยังไม่ได้หาสองจำนวน': v => answer.ratio(v)[0],
    'หาผลต่างแทนผลบวก': v => answer.ratio(v)[2] - answer.ratio(v)[1],
    'ตอบเฉพาะจำนวนที่มากกว่า': v => answer.ratio(v)[2],
    'ใช้ ค.ร.น. เป็นตัวคูณของอัตราส่วนโดยตรง': v => v.L * v.p + v.L * v.q,
    'รวมจำนวนที่น้อยกว่าซ้ำสองครั้ง': v => sum([answer.ratio(v)[1], answer.ratio(v)[1], answer.ratio(v)[2]]),
  },
  'number-shifted-product': {
    'ใช้ตัวประกอบซ้ำกัน ทั้งที่สามจำนวนต้องต่างกัน': v => sum([1, 1, v.c].map(f => f + v.k)),
    'ตอบผลบวกของตัวประกอบ ลืมบวกค่าที่ลบออกไปกลับเข้ามา': v => sum(answer.shifted(v).map(x => x - v.k)),
    'ไม่ได้คิดเครื่องหมายลบของตัวประกอบ': v => sum(answer.shifted(v).map(x => Math.abs(x - v.k) + v.k)),
    'บวกค่าที่ลบออกไปกลับเข้ามาไม่ครบทั้งสามจำนวน': v => { const [a, b, c] = answer.shifted(v); return a + b + (c - v.k); },
    'บวกค่าที่ลบออกไปกลับเข้ามาเกิน': v => { const [a, b, c] = answer.shifted(v); return a + b + c + v.k; },
  },
  'number-cubes': {
    'คิดว่ายกกำลังสามของผลบวกเท่ากับผลบวกของกำลังสาม': v => v.s ** 3,
    'ลืมคูณด้วย x + y ในพจน์กลาง': v => v.s ** 3 - 3 * v.p,
    'ลืมสัมประสิทธิ์ 3 ของพจน์กลาง': v => v.s ** 3 - v.p * v.s,
    'ใช้เครื่องหมายของพจน์กลางผิด': v => v.s ** 3 + 3 * v.p * v.s,
    'ลืมคูณด้วย x + y หลังแยกตัวประกอบ': v => (sq(v.s) - 2 * v.p) - v.p, // x² − xy + y²
    'ตอบผลบวกของกำลังสอง แทนผลบวกของกำลังสาม': v => sq(v.s) - 2 * v.p,
    'ยกกำลังสองของ x + y ในพจน์กลาง ทั้งที่มีเพียงกำลังหนึ่ง': v => v.s ** 3 - 3 * v.p * sq(v.s),
  },
  'number-power-sum': {
    'ลืมพจน์ 3abc': v => sum(v.xs.map(x => x ** 3)) - 3 * v.r,
    'คิดว่ายกกำลังสามของผลบวกเท่ากับผลบวกของกำลังสาม': v => sum(v.xs) ** 3,
    'ลืมสัมประสิทธิ์ 3 ของ abc': v => sum(v.xs.map(x => x ** 3)) - 2 * v.r,
    'ลืมคูณด้วย a + b + c ในพจน์กลาง': v => v.s ** 3 - 3 * v.q + 3 * v.r,
    'ใช้เครื่องหมายของ 3abc ผิด': v => sum(v.xs.map(x => x ** 3)) - 6 * v.r,
  },
  'number-power-mod': {
    'นับตำแหน่งในรอบคลาดไปหนึ่ง': v => [v.n - 1, v.n + 1].map(e => Number(BigInt(v.a) ** BigInt(e) % BigInt(v.M))),
    'คิดยกกำลังเป็นการคูณ': v => (v.a * v.n) % v.M,
    'ตอบเศษของเลขชี้กำลัง แทนเศษของกำลัง': v => v.n % upTo(v.M).find(e => v.a ** e % v.M === 1),
    'ตอบเศษของฐานก่อนยกกำลัง': v => v.a % v.M,
  },
  'stats-mean': {
    'หาผลรวมแล้ว แต่ยังไม่ได้หารด้วยจำนวนข้อมูล': v => sum(v.xs),
    'หารด้วยจำนวนข้อมูลที่นับขาดไปหนึ่ง': v => sum(v.xs) / (v.xs.length - 1),
    'ตอบมัธยฐานแทนค่าเฉลี่ยเลขคณิต': v => sorted(v.xs)[2],
    'ตอบพิสัยแทนค่าเฉลี่ยเลขคณิต': v => Math.max(...v.xs) - Math.min(...v.xs),
    'ตอบค่าที่มากที่สุดแทนค่าเฉลี่ยเลขคณิต': v => Math.max(...v.xs),
  },
  'stats-median': {
    'เลือกตัวกลางโดยไม่ได้เรียงข้อมูลก่อน': v => v.xs[3],
    'ตอบพิสัยแทนมัธยฐาน': v => Math.max(...v.xs) - Math.min(...v.xs),
    'นับตำแหน่งกึ่งกลางคลาดไป': v => [sorted(v.xs)[2], sorted(v.xs)[4]],
  },
  'stats-stem-leaf': {
    'มีข้อมูลเป็นจำนวนคู่ แต่ใช้ตัวกลางเพียงตัวเดียว': v => sorted(v.xs).slice(v.xs.length / 2 - 1, v.xs.length / 2 + 1),
    'ใช้กึ่งกลางของค่าต่ำสุดกับสูงสุดแทนมัธยฐาน': v => mean([Math.min(...v.xs), Math.max(...v.xs)]),
    'นับตำแหน่งกึ่งกลางคลาดไป': v => { const h = v.xs.length / 2; return [mean(sorted(v.xs).slice(h - 2, h)), mean(sorted(v.xs).slice(h, h + 2))]; },
  },
  'stats-frequency-mean': {
    'เฉลี่ยเฉพาะค่าคะแนน โดยไม่ได้คิดจำนวนคน': v => mean(v.vs),
    'หารด้วยจำนวนช่องในตาราง แทนจำนวนคน': v => sum(each(v)) / v.vs.length,
    'เฉลี่ยจำนวนคน แทนที่จะเฉลี่ยคะแนน': v => mean(v.fs),
    'ตอบฐานนิยมแทนค่าเฉลี่ยเลขคณิต': v => {
      const top = v.vs.filter(x => each(v).filter(y => y === x).length === Math.max(...v.fs));
      assert.equal(top.length, 1, 'more than one mode');
      return top;
    },
    'นับจำนวนคนขาดไปหนึ่ง': v => sum(each(v)) / (each(v).length - 1),
  },
  'stats-new-value': {
    'คิดว่าค่าที่เพิ่มเท่ากับค่าเฉลี่ยใหม่': v => v.m2,
    'เฉลี่ยค่าเดิมกับค่าใหม่เหมือนมีข้อมูลแค่สองจำนวน': v => [v.m2 + (v.m2 - v.m1)], // (m1 + x) / 2 = m2
    'ลืมนับข้อมูลที่เพิ่มเข้ามาเมื่อหาผลรวมใหม่': v => sum(Array(v.n).fill(v.m2)) - sum(Array(v.n).fill(v.m1)),
    'ตอบผลรวมใหม่ ยังไม่ได้ลบผลรวมเดิม': v => sum(Array(v.n + 1).fill(v.m2)),
    'ลบค่าเฉลี่ยเดิม แทนที่จะลบผลรวมเดิม': v => sum(Array(v.n + 1).fill(v.m2)) - v.m1,
    'คิดว่าค่าที่เพิ่มเท่ากับค่าเฉลี่ยเดิม': v => v.m1,
  },
  'stats-combined-mean': {
    'เฉลี่ยค่าเฉลี่ยตรง ๆ ทั้งที่จำนวนคนไม่เท่ากัน': v => mean([v.m1, v.m2]),
    'สลับจำนวนคนของสองห้อง': v => mean([...Array(v.n2).fill(v.m1), ...Array(v.n1).fill(v.m2)]),
    'ตอบค่าเฉลี่ยของห้องที่สูงกว่า': v => Math.max(v.m1, v.m2),
    'ตอบค่าเฉลี่ยของห้องที่ต่ำกว่า': v => Math.min(v.m1, v.m2),
  },
  'stats-largest-value': {
    'ใช้มัธยฐานซ้ำ ทำให้มีฐานนิยมสองค่า': v => 5 * v.mean - sum([v.mode, v.mode, v.med, v.med]),
    'ตอบผลบวกของสองจำนวนสุดท้าย': v => sum(answer.five(v).slice(3)),
    'ใช้ฐานนิยมเพียงครั้งเดียว ทั้งที่ต้องซ้ำอย่างน้อยสองครั้ง': v => 5 * v.mean - sum([1, v.mode, v.med, v.med + 1]),
    'เลือกจำนวนที่สี่มากเกินความจำเป็น': v => 5 * v.mean - sum([v.mode, v.mode, v.med, v.med + 2]),
    'ตอบจำนวนที่สี่ แทนจำนวนที่มากที่สุด': v => answer.five(v)[3],
    'ใช้ค่าเฉลี่ยเป็นจำนวนที่สี่': v => 5 * v.mean - sum([v.mode, v.mode, v.med, v.mean]),
  },
  'stats-corrected-mean': {
    'ตัดข้อมูลออกแล้ว แต่ยังหารด้วยจำนวนเดิม': v => (v.n * v.m1 + (v.good - v.bad) - v.out) / v.n,
    'ปรับค่าที่จดผิดกลับด้าน': v => (v.n * v.m1 + (v.bad - v.good) - v.out) / (v.n - 1),
    'ลืมแก้ค่าที่จดผิด': v => (v.n * v.m1 - v.out) / (v.n - 1),
    'แก้ค่าที่จดผิดแล้ว แต่ลืมตัดข้อมูลออก': v => v.m1 + (v.good - v.bad) / v.n,
    'ตอบค่าเฉลี่ยเดิมโดยไม่ได้แก้ไข': v => v.m1,
  },
  'stats-variance-scale': {
    'ลืมยกกำลังสองตัวคูณ': v => v.a * v.v,
    'นำค่าคงที่ที่บวกมาคิดด้วย ทั้งที่ไม่เปลี่ยนการกระจาย': v => sq(v.a) * v.v + v.b,
    'แทนความแปรปรวนลงในสมการโดยตรง': v => v.a * v.v + v.b,
    'คิดว่าการคูณไม่เปลี่ยนการกระจาย': v => v.v,
  },
  'stats-variance-sums': {
    'ลืมลบกำลังสองของค่าเฉลี่ย': v => v.S / v.n,
    'ลบค่าเฉลี่ยโดยไม่ได้ยกกำลังสอง': v => v.S / v.n - v.mean,
    'ยังไม่ได้หารด้วยจำนวนข้อมูล': v => v.S - v.n * sq(v.mean),
    'ลบกำลังสองของค่าเฉลี่ยก่อนหาร': v => (v.S - sq(v.mean)) / v.n,
    'ตอบส่วนเบี่ยงเบนมาตรฐานแทนความแปรปรวน': v => Math.sqrt(v.S / v.n - sq(v.mean)),
    'หารด้วยจำนวนข้อมูลซ้ำสองครั้ง': v => (v.S / v.n - sq(v.mean)) / v.n,
  },
  'trig-ratio': {
    'ใช้นิยามของ sin แทน': v => ratios(v).sin, 'ใช้นิยามของ cos แทน': v => ratios(v).cos, 'ใช้นิยามของ tan แทน': v => ratios(v).tan,
    'กลับเศษกับส่วน': v => 1 / ratios(v)[v.f],
  },
  'trig-special': {
    'ตอบค่าของ sin แทน': v => Math.sin(rad(v.x)), 'ตอบค่าของ cos แทน': v => Math.cos(rad(v.x)), 'ตอบค่าของ tan แทน': v => Math.tan(rad(v.x)),
    'สลับค่ากับมุมพิเศษอื่น': special(),
  },
  'trig-expression': {
    'สลับค่า sin ของ 30° กับ 60°': v => expr(v, { x: 90 - v.x }),
    'สลับค่า cos ของ 30° กับ 60°': v => expr(v, { z: 90 - v.z }),
    'สลับค่า tan ของ 30° กับ 60°': v => expr(v, { y: 90 - v.y }),
    'ใช้เครื่องหมายผิดในพจน์สุดท้าย': v => expr(v, { sign: 1 }),
  },
  'trig-height': {
    'ใช้ sin ทั้งที่โจทย์ไม่ได้ให้ด้านตรงข้ามมุมฉาก': v => v.d * DATA[v.x][0],
    'ใช้ cos ทั้งที่ต้องการด้านตรงข้ามมุม': v => v.d * DATA[v.x][1],
    'นำ tan ไปหารระยะทาง แทนที่จะคูณ': v => v.d / DATA[v.x][2],
    'คิดว่าความสูงเท่ากับระยะห่าง ซึ่งจริงเฉพาะมุม 45°': v => v.d * Math.tan(rad(45)),
  },
  'trig-from-sin': {
    'ตอบค่า cos แทน tan': v => Math.cos(Math.asin(v.o / v.h)),
    'กลับเศษกับส่วน': v => 1 / Math.tan(Math.asin(v.o / v.h)),
    'หาด้านที่เหลือโดยลบความยาวตรง ๆ แทนที่จะใช้พีทาโกรัส': v => v.o / (v.h - v.o),
    'กลับเศษกับส่วนของ sin': v => v.h / v.o,
  },
  'trig-area': {
    'ใช้ cos หาความสูงแทน sin': v => (v.a * (v.b * Math.cos(rad(v.x)))) / 2,
    'ใช้ tan หาความสูงแทน sin': v => (v.a * (v.b * Math.tan(rad(v.x)))) / 2,
    'ลืมคูณครึ่งหนึ่งในสูตรพื้นที่': v => v.a * (v.b * Math.sin(rad(v.x))),
    'ใช้ด้านเอียงเป็นความสูงโดยตรง': v => (v.a * v.b) / 2,
    'คูณครึ่งหนึ่งซ้ำสองครั้ง': v => (v.a * (v.b * Math.sin(rad(v.x)))) / 2 / 2,
  },
  'trig-two-angles': {
    'คิดว่าระยะที่เดินคือระยะที่เหลือถึงตึก': v => v.d * Math.tan(rad(60)),
    'คิดว่าระยะที่เดินคือระยะทั้งหมดถึงตึก': v => v.d * Math.tan(rad(30)),
    // triangle with angles 30° and 60° over a base of length d + x
    'ตอบระยะที่เหลือถึงตึก แทนความสูง': v => v.d * Math.cos(rad(60)),
    'ตอบระยะจากจุดแรกถึงตึก แทนความสูง': v => v.d + v.d * Math.cos(rad(60)),
  },
  'trig-divide-cos': {
    'สลับค่า sin กับ cos': v => { const t = v.q / v.p; return (v.a * t + v.b) / (v.c * t - v.d); },
    'ใช้เครื่องหมายในตัวส่วนผิด': v => { const t = v.p / v.q; return (v.a * t + v.b) / (v.c * t + v.d); },
    'ตัด sin A และ cos A ทิ้งทั้งที่มีค่าไม่เท่ากัน': v => (v.a + v.b) / (v.c - v.d),
    'แทน tan A ด้วยตัวเศษเพียงอย่างเดียว': v => (v.a * v.p + v.b) / (v.c * v.p - v.d),
  },
  'trig-product': {
    'ลืมหารด้วย 2 หลังจากย้ายข้าง': v => sq((v.o + v.a) / v.h) - 1,
    'ลืมลบ sin²A + cos²A ซึ่งเท่ากับ 1': v => sq((v.o + v.a) / v.h) / 2,
    'ยกกำลังสองแล้วคิดว่าได้ผลคูณทันที': v => sq((v.o + v.a) / v.h),
    'บวก 1 แทนที่จะลบ 1': v => (sq((v.o + v.a) / v.h) + 1) / 2,
    'หารด้วย 2 เกินไปหนึ่งครั้ง': v => (sq((v.o + v.a) / v.h) - 1) / 2 / 2,
    'ลืมยกกำลังสองของค่าที่โจทย์ให้': v => ((v.o + v.a) / v.h - 1) / 2,
  },
  'trig-sin-squares': (() => {
    const terms = v => upTo(89).filter(x => x % v.k === 0).length;
    return {
      'ลืมว่าสองพจน์รวมกันจึงได้ 1': v => terms(v),
      'นับจำนวนพจน์เกินไปหนึ่ง': v => (terms(v) + 1) / 2,
      'นับจำนวนพจน์ขาดไปหนึ่ง': v => (terms(v) - 1) / 2,
      'หารจำนวนคู่ด้วย 2 ซ้ำอีกครั้ง': v => terms(v) / 2 / 2,
    };
  })(),
};

for (const t of Object.values(TOPICS).flatMap(x => x.templates)) {
  test(`${t.id}: named mistakes lead to their numbers, and size does not give the answer away`, () => {
    const used = new Set(), rank = [0, 0, 0, 0], N = 1000;
    for (let seed = 0; seed < N; seed++) {
      const p = build(t.id, seed), right = p.choices.find(c => c.right).val;
      rank[p.choices.filter(c => c.val < right).length]++;
      for (const c of p.choices.filter(c => !c.right)) {
        const f = MISTAKE[t.id][c.why];
        assert.ok(f, `${t.id}: no second calculation for "${c.why}"`);
        used.add(c.why);
        const leads = [f(p.vars)].flat();
        // some choices are rounded to two decimals
        assert.ok(leads.some(x => Math.abs(x - c.val) < 0.00501), `${t.id} seed ${seed}: "${c.why}" gives ${leads}, page shows ${c.val}`);
        if (Number.isInteger(c.val) || t.topic === 'trig' && t.id !== 'trig-height') {
          assert.ok(leads.some(x => Math.abs(x - c.val) < 1e-6), `${t.id} seed ${seed}: "${c.why}" gives ${leads}, page shows ${c.val}`);
        }
      }
    }
    assert.deepEqual(Object.keys(MISTAKE[t.id]).filter(w => !used.has(w)), [], 'mistakes that are never offered');
    assert.ok(Math.max(...rank) < N * 0.7, `place of the answer in size order: ${rank}`);
  });
}

test('both angles of the area problem are asked', () => {
  const seen = new Set(Array.from({ length: 50 }, (_, s) => build('trig-area', s).vars.x));
  assert.deepEqual([...seen].sort(), [30, 60]);
});
