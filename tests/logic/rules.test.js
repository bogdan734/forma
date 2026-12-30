const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict');
const { Rules, EX, FOODS, MUSCLE, CFG, D, log, ck, rec } = require('./load.js');
const fs = require('node:fs'), path = require('node:path');

test('готовность: каждая строка таблицы', () => {
  const s = (o, ...more) => Rules.state(log({}, ck(0, { en: 3, st: 3, ...o }), ...more), D).s;
  eq(s({ sleep: 8 }), 93); eq(s({ sleep: 7 }), 93); eq(s({ sleep: 6 }), 75); eq(s({ sleep: 8, en: 5 }), 100); eq(s({ sleep: 8, en: 1 }), 81); eq(s({ sleep: 8, st: 5 }), 83);
  eq(s({ sleep: 8 }, rec('done', 1)), 88); eq(s({ sleep: 8 }, rec('f', 1, { k: 300 }), rec('f', 1, { k: 300 })), 83); eq(s({ sleep: 8 }, rec('f', 1, { k: 300 })), 93); eq(s({ sleep: 0, en: 1, st: 5 }), 15);
});
test('режим дня и границы', () => {
  const m = o => Rules.state(log({}, ck(0, { en: 3, st: 3, ...o })), D).mode;
  eq(m({ sleep: 8 }), 'full'); eq(m({ sleep: 6 }), 'full'); eq(m({ sleep: 5.5 }), 'mid'); eq(m({ sleep: 4 }), 'easy'); eq(m({ sleep: 8, pain: 'other' }), 'stop'); eq(m({ sleep: 8, pain: 'knee' }), 'full');
});
test('калории: формула, цели и нижняя граница', () => {
  const k = o => Rules.target(log(o), D).k;
  const bmr = 10 * 80 + 6.25 * 180 - 125 + 5; eq(k({ goal: 'keep' }), Math.round(bmr * 1.45 / 10) * 10); eq(k({ goal: 'lose' }), Math.round(bmr * 1.45 * .85 / 10) * 10); eq(k({ goal: 'gain', days: 4 }), Math.round(bmr * 1.55 * 1.08 / 10) * 10);
  eq(k({ sex: 'f', age: 70, cm: 150, kg: 50, goal: 'lose', act: 'sit' }), 1300); ok(k({ goal: 'keep', act: 'move' }) > k({ goal: 'keep' }));
});
test('белок считается от нормального веса, если вес большой', () => { eq(Rules.target(log({ kg: 80 }), D).p, 144); eq(Rules.target(log({ kg: 120, cm: 180 }), D).p, Math.round(26 * 1.8 * 1.8 * 1.8)) });
test('низкий вес: дефицита нет даже после старой поправки', () => {
  const a = Rules.target(log({ goal: 'lose', kg: 65, adj: -100 }), D), b = Rules.target(log({ goal: 'keep', kg: 65 }), D); eq(a.k, b.k); eq(a.held, true);
  const w = Array.from({ length: 28 }, (_, i) => ck(i, { kg: 65 })); eq(Rules.stall(log({ goal: 'lose', kg: 65 }, w), D), undefined);
});
test('беременность: дефицита нет, тренировка закрыта до врача', () => { const L = log({ sex: 'f', goal: 'lose', kg: 90, flags: ['preg'] }); eq(Rules.target(L, D).held, true); eq(Rules.limits(L, D).lock, true); eq(Rules.limits(log({ flags: ['preg'], okdoc: true }), D).lock, false) });
test('застой веса виден и ждёт 21 день после поправки', () => {
  const w = Array.from({ length: 28 }, (_, i) => ck(i, { kg: 90 })); ok(Rules.stall(log({ goal: 'lose' }, w), D) !== undefined); eq(Rules.stall(log({ goal: 'lose', adjAt: '2026-12-20' }, w), D), undefined); eq(Rules.stall(log({ goal: 'keep' }, w), D), undefined);
});
test('сон: ложиться раньше, если три дня недосып', () => { eq(Rules.bed(log({}, ck(0)), D)[0], '22:45'); eq(Rules.bed(log({}, ck(0, { sleep: 6 }), ck(1, { sleep: 6 })), D)[0], '22:15') });
test('вода: по полу и дню тренировки', () => { eq(Rules.water(log({}), D), 2000); eq(Rules.water(log({ sex: 'f' }), D), 1600); eq(Rules.water(log({}, rec('done', 0)), D), 2500) });
test('тяжёлая неделя замечена', () => { eq(Rules.tired(log({}, [0, 1, 2, 3].map(i => ck(i, { sleep: 5, en: 2, st: 4 }))), D), true); eq(Rules.tired(log({}, [0, 1, 2, 3].map(i => ck(i))), D), false) });
test('база упражнений полная', () => {
  const muscles = Object.keys(MUSCLE);
  for (const [id, e] of Object.entries(EX)) {
    ok(e.n && e.why && e.err && e.cue.length, id); ok(e.lo < e.hi, id); ok(Object.keys(e.m).every(m => muscles.includes(m)), id); ok(e.hit.every(h => ['knee', 'back', 'shoulder', 'arm'].includes(h)), id);
    if (e.r) ok(CFG.power.m[e.r] && CFG.power.f[e.r] && e.k > 0, id);
  }
});
test('база еды: калории сходятся с белками, жирами и углеводами', () => {
  ok(FOODS.length > 250); for (const x of FOODS) { const a = 4 * x.p + 9 * x.f + 4 * x.c; ok(x.alco || Math.abs(a - x.k) <= Math.max(12, x.k * .1), x.n); ok(x.g > 0, x.n) }
});
