// The 5-level difficulty model, Table 1 of the ICCE 2025 paper.
// A problem declares the indicators; its level always comes from this rule.
export function levelOf({ concepts, quick, advanced = false }) {
  if (advanced) return 5;
  if (concepts.length < 1 || concepts.length > 3) throw new Error('levels 1-4 use 1 to 3 basic concepts');
  if (concepts.length === 1) return quick ? 1 : 2;
  return quick ? 3 : 4;
}

export const LEVELS = [
  { level: 1, name: 'แนวคิดเดียว คิดได้เร็ว' },
  { level: 2, name: 'แนวคิดเดียว ต้องคิดหลายขั้น' },
  { level: 3, name: 'รวม 2-3 แนวคิด คิดได้เร็ว' },
  { level: 4, name: 'รวม 2-3 แนวคิด ต้องคิดหลายขั้น' },
  { level: 5, name: 'ใช้แนวคิดขั้นสูง' },
];

// Starting difficulty of each level, in logits. Evenly spaced by assumption:
// replace with the output of tools/calibrate.mjs once real answers exist.
export const PRIOR = { 1: -2, 2: -1, 3: 0, 4: 1, 5: 2 };
