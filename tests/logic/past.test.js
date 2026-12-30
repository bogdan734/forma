const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict');
const { Load, Plan, Chat, Hear, D, shift, log, rec, sets } = require('./load.js');
const N = (L, x, o) => Load.next(L, x, D, o), GYM = { bar: 1, mach: 1, bench: 1, db: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], pull: 1, chair: 1 };
const was = (x, w, r, ago) => ({ past: { [x]: [w, r, shift(D, -ago)] } });

test('старый вес со скидкой за перерыв, и видно почему', () => {
  const n = N(log(was('bp', 80, 8, 90)), 'bp'); ok(n.w >= 45 && n.w <= 60, n.w); ok(n.first); ok(n.why.includes('80 кг × 8') && n.why.includes('3 месяца'), n.why);
  ok(N(log(was('bp', 80, 8, 0)), 'bp').w >= 70, 'без перерыва почти прежний вес');
});
test('чем дольше перерыв, тем легче, но новичком он не делает', () => {
  const w = a => N(log(was('bp', 100, 8, a)), 'bp').w, a = [10, 25, 50, 150, 300, 900].map(w); ok(a.every((v, i) => !i || v < a[i - 1]), a.join());
  ok(N(log(was('bp', 45, 8, 900)), 'bp').w >= 30, 'мужчина 80 кг после двух лет без зала');
});
test('одна история, названная словами или записанная в журнале, даёт близкий старт', () => {
  for (const [x, w, r] of [['sq', 100, 8], ['dl', 140, 5], ['bp', 80, 8], ['lat', 65, 10], ['gob', 24, 12], ['pull', 0, 12], ['pu', 0, 30]]) for (const ago of [30, 90, 180, 360, 900]) {
    const k = w ? 'w' : 'r', said = N(log(was(x, w, r, ago)), x)[k], logged = N(log({}, sets(x, ago, w, r)), x)[k]; ok(said >= logged * .6 && said <= logged * 1.2, `${x} ${w}×${r}, ${ago} дней: по словам ${said}, по журналу ${logged}`);
  }
});
test('рассказ о больших весах не делает старт легче, чем молчание', () => {
  for (const [x, w, r, ago] of [['sq', 100, 8, 180], ['dl', 140, 5, 360], ['pull', 0, 12, 180], ['pu', 0, 40, 180]]) { const k = w ? 'w' : 'r', said = N(log(was(x, w, r, ago)), x)[k], silent = N(log({}), x)[k]; ok(said > silent, `${x}: рассказал ${said}, промолчал ${silent}`) }
});
test('старый жим считает и другие жимы, но не присед', () => {
  const a = log(was('bp', 120, 6, 60)), b = log({}); ok(N(a, 'dbp').w > N(b, 'dbp').w); ok(N(a, 'dbp').why.includes('Жим лёжа')); eq(N(a, 'sq').w, N(b, 'sq').w);
});
test('записи важнее старых весов', () => { eq(Load.strength(log(was('bp', 120, 6, 60), sets('bp', 3, 60, 8)), 'push', D).from, 'log') });
test('первые подходы уточняют движения, которых ещё не было', () => {
  const v = (...s) => Load.strength(log(was('bp', 80, 8, 90), ...s), 'push', D).v, base = v();
  ok(v(sets('sq', 2, 130, 8, 1)) > base * 1.05, 'присел больше, чем ждали'); ok(v(sets('sq', 2, 30, 8, 1)) < base * .95, 'присел меньше, чем ждали');
  eq(v(sets('sq', 2, 30, 8, 3)), base, 'лёгкий подход с большим запасом ничего не доказывает');
});
test('после перерыва прежний вес возвращается двойным шагом, потом обычным', () => {
  const up = (o, ...s) => N(log(o, ...s), 'bp').w; eq(up({}, sets('bp', 3, 60, 10)), 62.5); eq(up(was('bp', 100, 8, 120), sets('bp', 3, 60, 10)), 65); eq(up(was('bp', 62.5, 8, 120), sets('bp', 3, 60, 10)), 62.5);
  eq(up({}, sets('bp', 100, 100, 8), sets('bp', 3, 60, 10)), 65, 'прежний вес из записей');
  eq(up({}, sets('bp', 14, 100, 8), sets('bp', 3, 60, 10)), 62.5, 'без перерыва шаг обычный');
});
test('первый раз: следующий подход считаем от силы, а не на глаз', () => {
  const L = log({}), e = { x: 'bp', r: 8, lo: 6, hi: 10, rir: 2, tool: 'bar', probe: true }, v = (q, o) => Load.live(L, { ...e, ...o }, { x: 'bp', day: D, w: 60, r: 8, q }, GYM);
  ok(v(5).w > v(3).w && v(3).w > 60, v(5).w + ' ' + v(3).w); ok(v(5).w <= 60 * 1.3); eq(v(2), null); ok(v(0).w < 60); ok(Load.live(L, { ...e, probe: false }, { x: 'bp', day: D, w: 60, r: 8, q: 3 }, GYM).w <= 65);
});
test('первые тренировки после долгого перерыва: подходов меньше', () => {
  const n = L => Plan.day(L, D).ex.reduce((s, e) => s + e.sets, 0), o = { ...was('bp', 100, 8, 200), mins: 90 }, day = a => [sets('sq', a, 60, 8), rec('done', a, { i: 0 })];
  ok(n(log(o)) < n(log({ mins: 90 })), 'первая после перерыва'); ok(Load.rusty(log(o, ...day(3)), D)); ok(!Load.rusty(log(o, ...[12, 10, 8, 5].flatMap(day)), D)); ok(!Load.rusty(log({}), D)); ok(Load.rusty(log({}, ...day(60)), D));
});
test('чат: «раньше жал 80 на 8, полгода не занимался»', () => {
  const a = t => Hear.read(log({}), D, t)?.acts.map(a => a.k + ':' + a.v).join(); eq(a('раньше жал 80 на 8, полгода не занимался'), 'past:bp;80;8;183'); eq(a('до перерыва приседал 110 кг на 5, бросил 3 месяца назад'), 'past:sq;110;5;91'); eq(a('раньше подтягивался 15 раз, год не занимался'), 'past:pull;0;15;365');
  eq(a('раньше жал 80 на 8'), 'past:bp;80;8;0'); ok(a('жал 80 на 8').startsWith('sets:bp;80;8'));
  eq(Chat.label('past', 'bp;80;8;183'), 'Учесть: жим лёжа 80 кг × 8, перерыв 6 месяцев'); eq(Chat.label('past', 'bp;800;8;10'), ''); eq(Chat.label('past', 'нет;80;8;10'), '');
});
