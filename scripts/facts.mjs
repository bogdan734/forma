// Числа для сайта: node scripts/facts.mjs. Их считают те же правила, что и в приложении, руками здесь ничего не вписано
import { fileURLToPath } from 'node:url';
import L from '../tests/logic/load.js';

const { D, EX, EXS, Form, Joints, Load, MODE, Plan, Rules, SETS, ck, cnt, log, n2, sets, shift } = L;
const MAN = { days: 3, lvl: 'mid', kg: 80, cm: 181, age: 28 }, KEYS = Object.keys(EX);

/** Одна и та же тренировка после разного сна. */
function sleep() {
  const was = [21, 14, 7].flatMap(k => [sets('bp', k, 80, 8), sets('row', k, 70, 9), sets('sq', k, 95, 8)]);
  const days = Array.from({ length: 9 }, (_, i) => 4 + i / 2).map(h => { const l = log(MAN, ...was, [ck(0, { sleep: h, en: 3, st: 3 })]), p = Plan.day(l, D), { s, mode } = Rules.state(l, D); return { h, s, mode, n: p.ex.reduce((a, e) => a + e.sets, 0), w: p.ex.find(e => e.x === 'sq').w } }), top = days.at(-1);
  return days.map(({ h, s, mode, n, w }) => ({ h, s, say: `Готовность ${s}. ${MODE[mode]}: ${cnt(n, SETS)}${n < top.n ? ` вместо ${top.n}` : ''}${n < top.n && w === top.w ? '' : `, присед ${n2(w)} кг${w < top.w ? ` вместо ${n2(top.w)}` : ''}`}.` }));
}

/** Жим лёжа 80 на 8 до перерыва: с чего начать после него и как вернуться. */
function breaks() {
  return [3, 21, 30, 90, 365].map(gap => {
    const recs = [21, 14, 7, 0].map(k => sets('bp', gap + k, 80, 8)), path = []; let day = 0, r;
    // Дальше каждая тренировка удаётся с запасом
    do { const n = Load.next(log(MAN, ...recs), 'bp', shift(D, day)); r ??= n.r; path.push(n.w); recs.push(sets('bp', -day, n.w, EX.bp.hi)); day += 3 } while (path.at(-1) < 80);
    return { gap, w: path[0], r, path };
  });
}

/** Какие упражнения доступны: зал, дом с гантелями, дом с резинкой, дом без снарядов. */
function wall() {
  const home = Plan.gear({}, 'home'), db = Array.from({ length: 12 }, (_, i) => 2 + i * 2), kits = [Plan.gear({}, 'gym'), { ...home, db, dbn: 2 }, { ...home, band: [1, 2, 3] }, home];
  return { all: KEYS.map(x => ({ x, n: EX[x].n, fit: kits.reduce((a, g, i) => a + (Load.tool(x, g) !== null ? 1 << i : 0), 0) })), say: kits.map(g => cnt(KEYS.filter(x => Load.tool(x, g) !== null).length, EXS)) };
}

/** Четыре приседа перед камерой, третий неглубокий. Что сказал бы счётчик и когда. */
function camera() {
  const x = 'gob', F = Joints.of(x), plan = Form.plan(x, F), st = Form.start(plan), deep = [1, 1, .4, 1], beat = 2.6, lead = 1, said = []; let was = {};
  const at = u => { const q = u * (F.length - 1), i = Math.min(F.length - 2, Math.floor(q)), k = q - i; return Form.turned(Object.fromEntries(Object.keys(F[0]).map(j => [j, F[i][j].map((a, s) => a.map((v, n) => v + (F[i + 1][j][s][n] - v) * k))])), plan.view) };
  for (let t = 0; t < lead * 2 + deep.length * beat; t += 1 / 30) { const s = t - lead, i = Math.floor(s / beat), { n, ok, say } = Form.step(st, t, at(s < 0 || i >= deep.length ? 0 : deep[i] * (1 - Math.cos(2 * Math.PI * (s / beat - i))) / 2)); if (say && say !== was.say || n !== was.n) said.push({ t: +t.toFixed(2), n, ok, say }); was = { n, say } }
  const all = KEYS.map(x => Form.plan(x, Joints.of(x))).filter(Boolean); return { deep, beat, lead, said, sum: Form.sum(st), reps: all.filter(p => !p.hold).length, holds: all.filter(p => p.hold).length };
}

export const facts = () => ({ sleep: sleep(), breaks: breaks(), wall: wall(), camera: camera() });
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(facts()));
