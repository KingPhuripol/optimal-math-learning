import { LEVELS, PRIOR } from './js/levels.js';
import { PLACEMENT, inPlacement, levelFor, newLearner, pickNext, record } from './js/engine.js';
import { TOPICS, build, template } from './js/problems/index.js';

const KEY = 'oml.v1';
const app = document.getElementById('app'), sea = document.getElementById('sea');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- saved progress: this browser only ----------
let store = load();
let saved = true; // false when the browser refuses storage (private mode, full disk)
function load() {
  try {
    const all = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const ok = s => s && Number.isFinite(s.theta) && Number.isInteger(s.n) && Array.isArray(s.history) &&
      Array.isArray(s.retry) && s.history.every(h => template(h.id) && h.level in PRIOR && Number.isInteger(h.seed)) &&
      (!s.current || (template(s.current.id) && Number.isInteger(s.current.seed)));
    return Object.fromEntries(Object.entries(all).filter(([k, s]) => k in TOPICS && ok(s)));
  } catch { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); saved = true; } catch { saved = false; }
}

// ---------- pieces ----------
// One band per level; the diver hangs at the ability estimate.
function drawSea(learner) {
  const at = learner ? Math.max(0.03, Math.min(0.97, (learner.theta + 2) / 5)) : 0.03;
  if (!sea.firstChild) {
    sea.innerHTML = LEVELS.map(l => `<div class="depth"><b>ระดับ ${l.level}</b><span>${l.name}</span></div>`).join('') +
      '<div class="rope"></div><div class="diver"></div><p class="vh"></p>';
  }
  sea.style.setProperty('--at', at);
  sea.querySelector('.vh').textContent = !learner ? 'ยังไม่ได้เริ่ม'
    : inPlacement(learner) ? 'กำลังวัดระดับ' : `ตอนนี้อยู่ระดับ ${levelFor(learner.theta)}`;
}
function show(html, learner, focus = 'h1') {
  app.innerHTML = html;
  drawSea(learner);
  window.scrollTo(0, 0);
  const el = app.querySelector(focus);
  if (el) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
}
const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));

// ---------- screens ----------
function home(focus) {
  show(`
    <h1>ฝึกคณิตให้พอดีกับเรา แล้วลงลึกขึ้นทีละระดับ</h1>
    <p class="lead">เริ่มจากวัดระดับ ${PLACEMENT} ข้อ จากนั้นระบบจะเลือกโจทย์ที่ไม่ง่ายไปและไม่ยากไป ถ้าตอบผิดจะบอกว่าน่าจะพลาดตรงไหน</p>
    <ul class="topics">${Object.entries(TOPICS).map(([k, t]) => {
      const s = store[k];
      const label = !s ? 'เริ่มวัดระดับ' : inPlacement(s) ? `วัดระดับต่อ (${s.n}/${PLACEMENT})` : `ฝึกต่อ ระดับ ${levelFor(s.theta)}`;
      return `<li><button data-topic="${k}"><b>${t.name}</b><span>${t.grade} ${t.note}</span><span class="go">${label}</span></button></li>`;
    }).join('')}</ul>
    <footer>
      <p>โจทย์และคำอธิบายตรวจโดยผู้พัฒนา ซึ่งเป็นผู้ช่วยสอน (TA) วิชาคณิตศาสตร์ ยังไม่เคยทดลองกับนักเรียน ความคืบหน้าเก็บไว้ในเบราว์เซอร์นี้เท่านั้น ไม่มีการส่งข้อมูลออกไป</p>
      <p>OML (Optimal Mathematics Learning) พัฒนาต่อจาก<a href="https://doi.org/10.58459/icce.2025.6091">งานวิจัย ICCE 2025</a> <a href="https://github.com/KingPhuripol/optimal-math-learning">ดูโค้ดบน GitHub</a></p>
    </footer>`, null, focus ? 'h1' : '#none');
  on('[data-topic]', el => question(el.dataset.topic));
}

function question(topic) {
  const s = (store[topic] ??= newLearner());
  if (!s.current) {
    const t = pickNext(s, TOPICS[topic].templates);
    const last = s.history.findLast(h => h.id === t.id), lastQ = last && build(t.id, last.seed).q;
    let seed;
    do seed = Math.floor(Math.random() * 2 ** 31); while (build(t.id, seed).q === lastQ);
    s.current = { id: t.id, retry: !!t.retry, seed, at: Date.now() };
    save();
  }
  const p = build(s.current.id, s.current.seed);
  const status = inPlacement(s) ? `วัดระดับ ข้อ ${s.n + 1} จาก ${PLACEMENT}`
    : `ข้อที่ ${s.n - PLACEMENT + 1} ระดับ ${p.level}${s.current.retry ? ' ลองแบบเดิมอีกครั้ง' : ''}`;
  show(`
    <div class="bar"><button class="link" data-home>เลือกหัวข้ออื่น</button><span class="status">${status}</span></div>
    <h1 class="vh">${TOPICS[topic].name} ${status}</h1>
    <div class="q">${p.q}</div>
    <div class="choices">${p.choices.map((c, i) => `<button data-i="${i}"><i>${i + 1}</i><span>${c.html}</span></button>`).join('')}</div>
    <button class="link skip" data-skip>ยังไม่รู้วิธีทำ ขอดูคำอธิบาย</button>
    <div id="note"></div>`, s);
  on('[data-home]', () => home(true));
  on('[data-i]', el => answer(topic, p, +el.dataset.i));
  on('[data-skip]', () => answer(topic, p, -1));
}

function answer(topic, p, i) {
  const s = store[topic], now = s.current;
  if (!now) return; // already answered
  const c = p.choices[i], outcome = !c ? 'skip' : c.right ? 'right' : 'wrong';
  const seconds = Math.min(3600, Math.round((Date.now() - now.at) / 1000));
  const next = record(s, { ...p, retry: now.retry }, outcome, { seed: now.seed, seconds, ...(c?.why && { why: c.why }) });
  store[topic] = next; // `current` is dropped: the question is closed
  save();

  app.querySelectorAll('[data-i]').forEach((b, k) => {
    b.disabled = true;
    const right = p.choices[k].right;
    if (right) b.classList.add('right');
    if (k === i) b.classList.add('picked');
    if (right || k === i) b.insertAdjacentHTML('beforeend', `<span class="mark">${right ? 'ถูก' : 'เราตอบ'}</span>`);
  });
  app.querySelector('[data-skip]').remove();
  const verdict = outcome === 'right' ? 'ถูกต้อง' : outcome === 'skip' ? 'ไม่เป็นไร ลองดูวิธีทำ' : `น่าจะพลาดตรงนี้: ${c.why}`;
  const placed = next.n === PLACEMENT;
  app.querySelector('#note').innerHTML = `
    <div class="note ${outcome === 'right' ? 'ok' : ''}">
      <p class="verdict">${verdict}</p>
      <p class="quiet">ใช้เรื่อง ${p.concepts.join(', ')}</p>
      <ol class="steps">${p.steps.map(x => `<li>${x}</li>`).join('')}</ol>
      ${saved ? '' : '<p>เบราว์เซอร์นี้ไม่ยอมให้บันทึก ความคืบหน้าจะหายเมื่อปิดหน้า</p>'}
      <div class="actions">
        <button class="main-btn" data-next>${placed ? 'ดูระดับของเรา' : 'ข้อต่อไป'}</button>
        ${inPlacement(next) || placed ? '' : '<button class="link" data-sum>ดูสรุป</button>'}
      </div>
    </div>`;
  drawSea(next);
  on('[data-next]', () => (placed ? summary(topic) : question(topic)));
  on('[data-sum]', () => summary(topic));
  const said = app.querySelector('.verdict');
  said.tabIndex = -1;
  said.focus({ preventScroll: true });
  app.querySelector('#note').scrollIntoView({ block: 'nearest' });
}

function summary(topic) {
  const s = store[topic], level = levelFor(s.theta);
  const rows = LEVELS.map(l => {
    const h = s.history.filter(x => x.level === l.level);
    return [l.level, h.filter(x => x.outcome === 'right').length, h.length];
  }).filter(r => r[2]);
  const why = {};
  for (const h of s.history) if (h.why) why[h.why] = (why[h.why] ?? 0) + 1;
  const top = Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 5);
  show(`
    <div class="bar"><button class="link" data-home>เลือกหัวข้ออื่น</button></div>
    <h1>${TOPICS[topic].name}: ตอนนี้อยู่ระดับ ${level}</h1>
    <p class="lead">${LEVELS[level - 1].name} ${s.n <= PLACEMENT ? `นี่เป็นค่าเริ่มต้นจากไม่กี่ข้อ ยิ่งฝึกยิ่งแม่นขึ้น${level === 4 ? ' ระดับ 5 จะเปิดเมื่อฝึกต่อแล้วยังตอบถูก' : ''}` : `ตอบไปแล้ว ${s.n} ข้อ`}</p>
    <div class="actions"><button class="main-btn" data-go>${s.n === PLACEMENT ? 'เริ่มฝึก' : 'ฝึกต่อ'}</button></div>
    <h2>ผลแต่ละระดับ</h2>
    <table class="tally"><tr><th scope="col">ระดับของโจทย์</th><th scope="col">ตอบถูก</th><th scope="col">ทำทั้งหมด</th></tr>
      ${rows.map(r => `<tr><td>ระดับ ${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
    <h2>จุดที่ควรทบทวน</h2>
    ${top.length ? `<ul class="miss">${top.map(([w, n]) => `<li>${esc(w)} (${n} ครั้ง)</li>`).join('')}</ul>` : '<p>ยังไม่พบจุดที่พลาดซ้ำ</p>'}
    <h2>ข้อมูลของเรา</h2>
    <p class="quiet">ไฟล์รวมคำตอบทุกหัวข้อ ไม่มีชื่อผู้เรียน มีเพียงรหัสสุ่มในชื่อไฟล์ ส่งให้ครูหรือทีมวิจัยได้ถ้าต้องการ</p>
    <div class="actions"><button class="link" data-csv>ดาวน์โหลดคำตอบ (CSV)</button><button class="link" data-clear>ล้างความคืบหน้าหัวข้อนี้</button></div>`, s);
  on('[data-home]', () => home(true));
  on('[data-go]', () => question(topic));
  on('[data-csv]', download);
  on('[data-clear]', () => {
    if (!confirm(`ล้างความคืบหน้า "${TOPICS[topic].name}" ทั้งหมดหรือไม่ กู้คืนไม่ได้`)) return;
    delete store[topic]; save(); home(true);
  });
}

// One file per learner, all topics. The random code only keeps files from different learners apart.
function download() {
  let id = localStorage.getItem(`${KEY}.code`);
  if (!/^[0-9a-z]{8}$/.test(id)) {
    id = [...crypto.getRandomValues(new Uint8Array(8))].map(b => (b % 36).toString(36)).join('');
    localStorage.setItem(`${KEY}.code`, id);
  }
  const cols = ['n', 'topic', 'problem', 'level', 'outcome', 'retry', 'seed', 'seconds', 'ability'];
  const rows = Object.entries(store).flatMap(([topic, s]) =>
    s.history.map((h, i) => [i + 1, topic, h.id, h.level, h.outcome, h.retry ? 1 : 0, h.seed, h.seconds, h.theta]));
  const url = URL.createObjectURL(new Blob([[cols, ...rows].map(r => r.join(',')).join('\n') + '\n'], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: `oml-${id}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Another tab saved progress: take it, rather than overwrite it later
addEventListener('storage', e => { if (e.key === KEY) { store = load(); home(); } });

home();
