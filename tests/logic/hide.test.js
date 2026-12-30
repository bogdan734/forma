// Режим без калорий и веса: числа не должны просочиться ни в один текст
const test = require('node:test'), assert = require('node:assert/strict');
const { Rules, Body, About, Wins, Coach, Hear, D, log, ck, rec, sets, shift } = require('./load.js');
const month = Array.from({ length: 28 }, (_, k) => ck(k, { kg: 84 - k * .15 })), ate = [rec('f', 1, { n: 'Рис', k: 300, p: 5, f: 1, c: 60 }), rec('f', 1, { n: 'Суп', k: 200, p: 5, f: 1, c: 20 })];
const heavy = [12, 9, 5, 2].flatMap((a, i) => sets('bp', a, 60 + i * 2.5, 8)), L = log({ hide: 1, goalKg: 78 }, ...month, ...ate, ...heavy), open = log({ goalKg: 78 }, ...month, ...ate, ...heavy);

test('вывод: ни веса, ни калорий, ни просьбы взвеситься', () => {
  assert.match(JSON.stringify(Body.verdict(open, D)), /ккал|[Вв]ес/); for (const p of [L, log({ hide: 1 }), log({ hide: 1, goal: 'lose' }, ...month)]) { const v = Body.verdict(p, D); assert.doesNotMatch(v.t + v.next, /ккал|калор|[Вв]ес(?!ь)|[Вв]звес|[Жж]ир/); }
});
test('готовность: про съеденное вчера не говорит и балл за это не снимает', () => { assert.match(Rules.state(open, D).why.join(), /мало еды/); assert.doesNotMatch(Rules.state(L, D).why.join(), /ед[аы]|цели/); assert.ok(Rules.state(L, D).s > Rules.state(open, D).s) });
test('почему такая программа: вес тела не назван', () => { assert.match(JSON.stringify(About.plan(open, D)), /84 кг/); assert.doesNotMatch(JSON.stringify(About.plan(L, D)), /84 кг|жир/) });
test('награды: нет тех, где виден вес тела', () => { assert.ok(Wins.badges(open, D).some(b => b.need === 84)); assert.ok(!Wins.badges(L, D).some(b => /своего веса/.test(b.name))) });
test('тренер и ответы без ИИ: чисел нет', () => { for (const h of [8, 14, 21]) assert.doesNotMatch(Coach.line(L, D, h).t, /ккал|г белка|84/); for (const q of ['что мне съесть', 'сколько калорий в рисе', 'сегодня вешу 83']) assert.doesNotMatch(JSON.stringify(Hear.read(L, D, q) || ''), /ккал|\d+ г|83/) });
