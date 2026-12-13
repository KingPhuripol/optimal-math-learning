import number from './number.js';
import stats from './stats.js';
import trig from './trig.js';
import { levelOf } from '../levels.js';
import { rng, tools, same } from '../math.js';

const load = (topic, list) => list.map(t => ({ ...t, topic, level: levelOf(t) }));

export const TOPICS = {
  number: { name: 'จำนวนและพีชคณิต', grade: 'ม.1-3', note: 'ห.ร.ม. ตัวประกอบ เลขยกกำลัง พหุนาม', templates: load('number', number) },
  stats: { name: 'สถิติ', grade: 'ม.2', note: 'ค่าเฉลี่ย มัธยฐาน ฐานนิยม แผนภาพต้น-ใบ', templates: load('stats', stats) },
  trig: { name: 'อัตราส่วนตรีโกณมิติ', grade: 'ม.3', note: 'sin cos tan มุมพิเศษ มุมเงย', templates: load('trig', trig) },
};

const byId = new Map(Object.values(TOPICS).flatMap(t => t.templates).map(t => [t.id, t]));
export const template = id => byId.get(id);

// Three wrong choices, picked so that the answer's place in size order is as even as the
// available mistakes allow. Otherwise "take the smallest" would beat doing the maths.
function pickWrong(wrong, answer, { int, shuffle }) {
  const below = shuffle(wrong.filter(w => w.val < answer)), above = shuffle(wrong.filter(w => w.val > answer));
  const n = int(Math.max(0, 3 - above.length), Math.min(3, below.length));
  return [...below.slice(0, n), ...above.slice(0, 3 - n)];
}

// Same id and seed, same problem. Draws again until three distinct wrong choices exist.
export function build(id, seed) {
  const t = byId.get(id), r = rng(seed), tool = tools(r);
  for (let tries = 0; tries < 200; tries++) {
    const p = t.make(tool);
    const wrong = [];
    for (const [c, why] of p.wrong) {
      if (Number.isFinite(c.val) && !same(c.val, p.a.val) && !wrong.some(w => same(w.val, c.val))) wrong.push({ ...c, why });
    }
    if (!Number.isFinite(p.a.val) || wrong.length < 3) continue;
    const choices = tool.shuffle([{ ...p.a, right: true }, ...pickWrong(wrong, p.a.val, tool)]);
    return { id, seed, topic: t.topic, level: t.level, concepts: t.concepts, vars: p.vars, q: p.q, steps: p.steps, choices };
  }
  throw new Error(`${id}: no valid problem for seed ${seed}`);
}
