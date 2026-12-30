const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict');
const { Load, EX, CFG, D, log, ck, rec, sets } = require('./load.js');
const N = (L, x, o) => Load.next(L, x, D, o), GYM = { bar: 1, mach: 1, bench: 1, db: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], pull: 1, chair: 1 };

test('вес растёт, когда все подходы сделаны до верха с запасом', () => { const n = N(log({}, sets('sq', 7, 60, 10)), 'sq'); eq(n.w, 65); ok(n.why.includes('+5')) });
test('без запаса или с одним подходом вес не растёт', () => { eq(N(log({}, sets('sq', 7, 60, 10, 0)), 'sq').w, 60); eq(N(log({}, sets('sq', 7, 60, 10, 2, 1)), 'sq').w, 60) });
test('не в полном режиме вес ждёт', () => { const n = N(log({}, sets('sq', 7, 60, 10)), 'sq', { mode: 'mid' }); eq(n.w, 60); eq(n.r, 10) });
test('середина диапазона: тот же вес, на повтор больше', () => { const n = N(log({}, sets('sq', 7, 60, 8)), 'sq'); eq(n.w, 60); eq(n.r, 9) });
test('два подхода ниже границы: минус 5%', () => { const n = N(log({}, sets('sq', 7, 60, 4)), 'sq'); eq(n.w, 55); eq(n.r, 6) });
test('перерывы: 14 дней без изменений, дальше −10, −20, −30%', () => { const w = a => N(log({}, sets('sq', a, 100, 8)), 'sq').w; eq(w(14), 100); eq(w(15), 90); eq(w(40), 80); eq(w(90), 70) });
test('движение тренировали другим упражнением: теряем 5%, а не 10%', () => { eq(N(log({}, sets('sq', 20, 100, 8), sets('bgs', 5, 0, 12)), 'sq').w, 95) });
test('лёгкий день: минус 10%, и он не становится базой', () => {
  eq(N(log({}, sets('sq', 7, 100, 8)), 'sq', { mode: 'easy' }).w, 90);
  eq(N(log({}, sets('sq', 7, 100, 8), sets('sq', 3, 90, 6, 3, 3, { e: 1 })), 'sq').w, 100);
  eq(N(log({}, sets('sq', 7, 100, 8), sets('sq', 3, 90, 6), ck(3, { sleep: 3 })), 'sq').w, 100);
});
test('маленькие гантели: −10% не превращает 4 кг в 2, а 2 в 0', () => { eq(N(log({}, sets('lr', 7, 4, 12)), 'lr', { mode: 'easy', g: GYM }).w, 4); eq(N(log({}, sets('lr', 7, 2, 12)), 'lr', { mode: 'easy', g: GYM }).w, 2) });
test('лёгкий гриф 15 кг не превращается в 20', () => { eq(N(log({ sex: 'f' }, sets('bp', 7, 15, 8)), 'bp').w, 15); eq(N(log({ sex: 'f' }, sets('bp', 7, 15, 10)), 'bp').r, 11); eq(N(log({ sex: 'f' }, sets('bp', 7, 15, 16)), 'bp').w, 20) });
test('первый вес считается и растёт с опытом, падает с возрастом', () => {
  const w = o => N(log(o), 'bp').w; ok(w({ lvl: 'new' }) >= 25 && w({ lvl: 'new' }) <= 45, w({ lvl: 'new' })); ok(w({ lvl: 'pro' }) > w({ lvl: 'mid' })); ok(w({ age: 70 }) < w({ age: 30 })); ok(w({ sex: 'f', kg: 60, lvl: 'new' }) <= 22.5);
  ok(N(log({ kg: 140 }), 'legp').w < N(log({ kg: 80 }), 'legp').w * 1.6);
});
test('первый вес даёт нужные повторы и запас', () => { for (const x of ['sq', 'bp', 'dbp', 'row', 'lat', 'ohp', 'rdl', 'legp', 'cur']) { const L = log({ lvl: 'mid' }), n = N(L, x); ok(n.w > 0 && n.r >= 1 && n.r <= EX[x].hi, x + ' ' + n.w + '×' + n.r); ok(Load.reps(L, x, n.w, D, 2) >= EX[x].lo - .01, x) } });
test('зал → дом → зал: сила одна, повторы понятные', () => {
  const L = log({}, sets('bp', 4, 60, 8)), pu = N(L, 'pu', { g: { chair: 1 } }); ok(pu.r >= 15 && pu.r <= 30, pu.r); ok(pu.why.includes('Жим лёжа')); eq(pu.w, 0);
  const back = N(log({}, sets('pu', 4, 0, 20)), 'bp'); ok(back.w >= 40 && back.w <= 75, back.w); ok(back.why.includes('Отжимания'));
  const S1 = Load.strength(L, 'push', D).v, S2 = Load.strength(log({}, sets('pu', 4, 0, pu.r)), 'push', D).v; ok(S2 <= S1 * 1.02 && S2 > S1 * .7, 'пересчёт не завышает силу: ' + S1 + ' → ' + S2);
});
test('дома гантели легче: больше повторов, а не ноль', () => { const n = N(log({}, sets('dbp', 4, 30, 8)), 'flp', { g: { db: [5, 10, 15] } }); eq(n.w, 15); ok(n.r > 12) ; const m = N(log({}, sets('cur', 4, 12, 12)), 'cur', { g: { db: [5, 8] } }); eq(m.w, 8); ok(m.r > 12 && m.why.includes('Здесь нет')) });
test('следующая гантель слишком тяжёлая: растут повторы', () => { const n = N(log({}, sets('lr', 3, 5, 20)), 'lr', { g: { db: [5, 10] } }); eq(n.w, 5); eq(n.r, 21); const m = N(log({}, sets('dbp', 3, 10, 18)), 'dbp', { g: { db: [10], bench: 1 } }); eq(m.w, 10); eq(m.r, 19); ok(m.why.includes('три секунды')) });
test('повторов выходит слишком много: советуем медленный темп, а не сотню повторов', () => {
  const strong = log({}, sets('legp', 3, 180, 10)), a = N(strong, 'bgs', { g: { chair: 1 } }); eq(a.r, 30); ok(a.why.includes('три секунды'), a.why); const b = N(log({}, sets('cur', 4, 30, 12)), 'cur', { g: { db: [5] } }); eq(b.r, 30); ok(b.why.includes('три секунды'), b.why);
  const c = N(log({}), 'bgs', { g: { chair: 1 } }); ok(c.r < 30 && !c.why.includes('три секунды'), c.why);
});
test('тест из анкеты важнее таблицы', () => { const v = (o, r) => Load.strength(log(o), r, D).v; ok(v({ cal: { push: 30 } }, 'push') > v({}, 'push')); ok(v({ cal: { push: 0 } }, 'push') < v({}, 'push')); ok(v({ cal: { push: 30 } }, 'row') > v({}, 'row')); eq(v({ cal: { push: 30 } }, 'squat') > v({}, 'squat'), true) });
test('своё тело и секунды: на шаг больше, после перерыва меньше', () => { eq(N(log({}, sets('pu', 3, 0, 12)), 'pu').r, 13); eq(N(log({}, sets('pl', 3, 0, 30)), 'pl').r, 35); eq(N(log({}, sets('pu', 30, 0, 20)), 'pu').r, 16); eq(N(log({}, sets('pu', 3, 0, 12)), 'pu', { mode: 'easy' }).r, 10) });
test('снаряды: каким из доступных делать', () => { eq(Load.tool('sq', {}), null); eq(Load.tool('gob', { kb: [16] }), 'kb'); eq(Load.tool('dbp', { db: [10], dbn: 1, bench: 1 }), null); eq(Load.tool('drow', { db: [10], dbn: 1, chair: 1 }), 'db1'); eq(Load.tool('srdl', {}), ''); eq(Load.tool('apull', { pull: 1, band: [2] }), ''); eq(Load.tool('pull', {}), null) });
test('подсчёт для всех упражнений не ломается ни у кого', () => {
  for (const o of [{}, { sex: 'f', kg: 48, cm: 155, lvl: 'new', age: 19 }, { kg: 150, cm: 175, age: 45, lvl: 'new' }, { sex: 'f', kg: 70, cm: 160, age: 78, lvl: 'new' }, { kg: 95, cm: 190, lvl: 'pro' }]) for (const x of Object.keys(EX)) { const n = N(log(o), x); ok(Number.isFinite(n.w) && Number.isFinite(n.r) && n.r >= 1 && n.r <= 60 && n.w >= 0, x + JSON.stringify(n)) }
});
test('совет по ходу тренировки: запас большой или на пределе', () => {
  const e = { x: 'bp', r: 8, lo: 6, hi: 10, tool: 'bar' }, v = o => Load.live(null, e, { w: 60, r: 8, q: 2, ...o }, GYM);
  eq(v({}), null); ok(v({ q: 3 }).w > 60); ok(v({ q: 0 }).w < 60); eq(Load.live(null, { x: 'pl', r: 30, lo: 20 }, { w: 0, r: 30, q: 3 }, GYM), null); const pu = Load.live(null, { x: 'pu', r: 12, lo: 8, tool: '' }, { w: 0, r: 12, q: 3 }, {}); eq(pu.r, 14);
});
