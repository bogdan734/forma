// Числа с телефона: шаги, сон и вес приходят сами, но слово человека важнее
const { test } = require('node:test'), { equal, deepEqual, ok } = require('node:assert/strict');
const { log, rec, ck, shift, D, Rules, Body, Coach, Hear, Chat } = require('./load.js');
const ph = (ago, o) => ({ ...rec('p', ago, o), id: 'p-' + shift(D, -ago) }), walk = (n, steps) => Array.from({ length: n }, (_, i) => ph(i + 1, { steps }));

test('вес с телефона считается весом, если человек не ввёл свой', () => {
  equal(Rules.weight(log({}, ph(1, { kg: 82.4 })), D), 82.4); equal(Rules.weight(log({}, ph(1, { kg: 82.4 }), ck(1, { kg: 81 })), D), 81); equal(Rules.weight(log({}, ph(1, { kg: 82.4 }), ck(3, { kg: 81 })), D), 82.4);
});
test('застой и вывод о весе видят взвешивания с телефона', () => {
  const same = Array.from({ length: 28 }, (_, i) => ph(i, { kg: 90 })); ok(Rules.stall(log({ goal: 'lose', kg: 90 }, same), D) !== undefined);
  const falls = Array.from({ length: 28 }, (_, i) => ph(i, { kg: 88 + i * .1 })); equal(Rules.stall(log({ goal: 'lose', kg: 90 }, falls), D), undefined);
});
test('сон складывается из ночи и дневного сна, отметка человека важнее', () => {
  const L = log({}, ph(0, { sl: { '07:10': 6.5, '15:00': .8 } })); equal(L.slept(D), 7.3); equal(log({}, ph(0, { sl: { '07:10': 6.5 } }), ck(0, { sleep: 5 })).slept(D), 5); equal(log({}).slept(D), undefined);
});
test('своё число важнее числа с телефона, а утренняя отметка важнее всех', () => {
  const L = log({}, ph(0, { steps: 4000, kg: 82, sl: { '07:10': 6.5 }, my: { steps: 9000, kg: 80.2, sleep: 8 } })); deepEqual([L.steps(D), L.slept(D), Rules.weight(L, D)], [9000, 8, 80.2]);
  const C = log({}, ph(0, { my: { kg: 80.2, sleep: 8 } }), ck(0, { sleep: 5, kg: 79 })); deepEqual([C.slept(D), Rules.weight(C, D)], [5, 79]);
});
test('короткие ночи с телефона тоже зовут спать раньше', () => { const a = [0, 1, 2].map(k => ph(k, { sl: { '07:00': 5.5 } })); ok(Rules.bed(log({}, a), D)[1]); ok(!Rules.bed(log({}), D)[1]) });
test('без утренней отметки готовность не выдумываем, даже если сон известен', () => equal(Rules.state(log({}, ph(0, { sl: { '07:00': 8 } })), D), null));
test('активность считаем по шагам, когда их набралось на неделю, иначе по анкете', () => {
  equal(Rules.act(log({ act: 'mix' }, walk(6, 14000)), D), 'mix'); equal(Rules.act(log({ act: 'sit' }, walk(10, 12000)), D), 'move'); equal(Rules.act(log({ act: 'move' }, walk(10, 3000)), D), 'sit'); equal(Rules.act(log({ act: 'move' }, walk(10, 7000)), D), 'mix');
  // Сегодняшний неполный день в среднее не идёт
  equal(Rules.act(log({ act: 'sit' }, walk(10, 12000), ph(0, { steps: 40 })), D), 'move');
  ok(Rules.target(log({ act: 'sit' }, walk(10, 12000)), D).k > Rules.target(log({ act: 'sit' }), D).k);
});
test('ночь с телефона видна тренеру: он спрашивает только про силы и боль', () => { const t = Coach.line(log({}, ph(0, { sl: { '07:00': 6.4 } })), D, 9).t; ok(/6,4/.test(t) && !/Как спалось/.test(t), t) });
test('шаги можно просто написать тренеру', () => {
  const read = t => Hear.read(log({}), D, t)?.acts?.[0]; for (const [t, v] of [['прошёл 8000 шагов', '8000'], ['сегодня 12 тысяч шагов', '12000'], ['8,5 тыс шагов', '8500'], ['10 340 шагов', '10340'], ['7к шагов', '7000']]) deepEqual([read(t)?.k, read(t)?.v], ['steps', v], t);
  ok(read('в двух шагах от зала')?.k !== 'steps'); equal(Chat.label('steps', '200000'), '');
});
