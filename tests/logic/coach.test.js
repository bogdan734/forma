const test = require('node:test'), assert = require('node:assert/strict');
const { Coach, Chat, About, Plan, EX, D, man, rec, log, ck, sets, shift } = require('./load.js');
const has = (t, ...w) => w.forEach(v => assert.ok(t.includes(v), `нет «${v}» в: ${t}`));

test('неделя для ИИ посчитана заранее: он её только объясняет', () => {
  const food = (ago, k) => rec('f', ago, { n: 'Рис', k, p: 50, f: 1, c: 60 }), w = About.week(log({ days: 3 }, ck(6, { sleep: 7, kg: 80 }), ck(3, { sleep: 8 }), ck(1, { sleep: 6, kg: 80.6 }), ck(8, { sleep: 3 }), sets('bp', 5, 60, 8), sets('sq', 5, 80, 8), sets('bp', 3, 60, 8), sets('bp', 7, 60, 8), food(4, 2000), food(4, 200), food(2, 1800), food(0, 300)), D);
  assert.deepEqual({ ...w, когда: [...w.когда] }, { тренировок: 2, когда: ['2026-12-21', '2026-12-23'], хотелВНеделю: 3, подходов: 9, сонВСреднем: 7, ночейЗаписано: 3, днейСЕдой: 2, ккалВСреднем: 2000, белокВСреднем: 75, весБыл: 80, весСтал: 80.6 });
  const shy = About.week(log({ hide: 1 }, ck(1, { kg: 80 }), ck(2, { kg: 81 }), food(2, 1800)), D); assert.ok(!Object.keys(shy).some(k => /ккал|белок|вес/.test(k)), Object.keys(shy).join()); assert.equal(About.week(log({}), D).сонВСреднем, undefined);
});
test('подходы для ИИ: одинаковые свёрнуты, разные перечислены', () => {
  const hold = Object.keys(EX).find(x => EX[x].u === 's'); assert.deepEqual([...About.sets([...sets('bp', 0, 62.5, 8), ...sets(hold, 0, 0, 45, 1, 2), ...sets('sq', 0, 80, 8, 2, 1), ...sets('sq', 0, 75, 10, 1, 1)])], ['Жим лёжа 3×8, 62.5 кг, запас 2', `${EX[hold].n} 2×45, запас 1`, 'Присед со штангой 80 кг×8, 75 кг×10, запас 2, 1']);
});
test('тренер: пока отметки нет, сначала спрашивает про сон', () => { const c = Coach.line(log({}), D, 9); assert.equal(c.k, 'ask'); has(c.t, 'Доброе утро', 'сон') });
test('тренер: зовёт тренироваться и называет план', () => { const c = Coach.line(log({ name: 'Олег' }, ck(0)), D, 19); assert.equal(c.k, 'go'); has(c.t, 'Добрый вечер, Олег', 'Всё тело А', 'минут'); assert.ok(c.r.some(r => r[1] === 'place') && c.r.some(r => r[1] === 'time')) });
test('тренер: после короткого сна говорит про минус 10%', () => has(Coach.line(log({}, ck(0, { sleep: 4.5, en: 2, st: 4 })), D).t, '4,5 ч', 'минус 10%'));
test('тренер: сильная боль и диагноз без врача закрывают тренировку', () => {
  assert.equal(Coach.line(log({}, ck(0, { pain: 'other' })), D).k, 'stop'); const c = Coach.line(log({ flags: ['heart'] }, ck(0)), D);
  assert.equal(c.k, 'lock'); has(c.t, 'болезнь сердца', 'врач'); assert.ok(!c.r.some(r => r[2] === 'gym'));
});
test('тренер: в поездке предупреждает, что зала нет', () => has(Coach.line(log({ trip: { from: D, to: shift(D, 6) } }, ck(0)), D).t, 'в поездке до 1.01', 'без зала'));
test('тренер: после тренировки подводит итог и напоминает про белок', () => { const c = Coach.line(log({}, ck(0), rec('s', 0, { x: 'sq', w: 60, r: 10, q: 2 }), rec('done', 0, { i: 0 })), D); assert.equal(c.k, 'done'); has(c.t, '1 подход', 'г белка') });
test('тренер: при скрытых числах про граммы не говорит', () => { const c = Coach.line(log({ hide: 1 }, ck(0), rec('s', 0, { x: 'sq', w: 60, r: 10, q: 2 }), rec('done', 0, { i: 0 })), D); assert.ok(!/белка|ккал/.test(c.t), c.t) });
test('кнопки из ответа ИИ: только разрешённые, остальное выброшено', () => {
  const r = Chat.read('Дома хватит рюкзака.\n[[place:home]] [[place:mars]] [[target:1200]] [[del:s-1]] [[swap:sq]] [[constructor:x]] [[time:20]] [[tab:gym]]');
  assert.equal(r.t, 'Дома хватит рюкзака.'); assert.equal(r.acts.map(a => a.k + ':' + a.v).join(), 'place:home,swap:sq,time:20'); assert.equal(Chat.read(null).t, '');
});
test('объяснение плана: цель, опыт, место, время, ограничения', () => {
  const L = log({ goal: 'gain', focus: ['chest'], hurt: ['knee'], main: 'home', gear: { home: { db: [12], dbn: 1, band: [2] } } }, ck(0)), a = About.plan(L, D), t = a.flat().join(' ');
  has(t, 'набрать мышцы', '25 лет', 'одна гантель 12 кг', 'резинка (средняя)', 'Акцент: грудь', 'Бережём: колени'); assert.ok(a.every(v => v.length === 2 && v[1]));
});
test('чего не хватает: без турника и резинки спине дома нечем работать', () => {
  const at = (pl, gear) => About.gear(Plan.place(log({ main: pl, gear: { [pl]: gear } }), D)).join(' ');
  has(at('home', {}), 'Турник', 'гантелей'); assert.equal(at('home', { pull: 1, db: [10, 20] }), ''); assert.equal(at('gym', {}), ''); has(at('trip', {}), 'резинку');
});
