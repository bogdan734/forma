// Чат: что ИИ и сам код могут предложить одной кнопкой и как понимаем человека без ИИ
const test = require('node:test'), assert = require('node:assert/strict');
const { Chat, Hear, Plan, EX, D, log, ck, rec, CFG, shift } = require('./load.js');
const one = t => Chat.read(t).acts[0], l = t => one(t)?.l, hear = (t, L = log({}, ck(0))) => Hear.read(L, D, t), codes = (t, L) => [...(hear(t, L)?.acts || [])].map(a => a.k + ':' + a.v);

test('еда из ответа ИИ: позиции с граммами, калории считает код', () => {
  const a = one('Записал бы так.\n[[food:Гречка варёная;200;110;4;1;21|Куриная грудка;150;165;31;3.6;0]]'), m = Chat.meal(a.v); assert.equal(m.length, 2); assert.equal(m[0].g, 200); assert.match(a.l, /ккал/);
  assert.equal(one('[[food:Непонятно]]'), undefined); assert.equal(one('[[food:;200;1;1;1;1]]'), undefined);
});
test('еда: дикие числа обрезаны, разметка не проходит в подпись', () => {
  const m = Chat.meal('Торт <b>;999999;5000;900;900;900'); assert.ok(m[0].g <= 3000 && m[0].per.k <= 900);
  assert.ok(!Chat.read('[[food:Суп]];1;2]]').t.includes('[['));
});
test('вода, сон, вес: только разумные значения', () => {
  assert.match(l('[[water:500]]'), /500 мл/); assert.equal(one('[[water:90000]]'), undefined); assert.match(l('[[sleep:6.5]]'), /6,5 ч/); assert.equal(one('[[sleep:40]]'), undefined); assert.match(l('[[kg:78.4]]'), /78,4 кг/); assert.equal(one('[[kg:7]]'), undefined);
});
test('подходы одной кнопкой, несколько весов подряд', () => {
  const a = one('[[sets:bp;60;8;2|bp;55;10;1|sq;80;5;5]]'), s = Chat.sets(a.v); assert.equal(s.length, 8); assert.equal(s[0].x + s[0].w + s[0].r, 'bp608'); assert.equal(s[0].q, 2); assert.match(a.l, /8 подходов/);
  assert.equal(one('[[sets:zzz;60;8;3]]'), undefined); assert.equal(one('[[sets:bp;6000;8;3]]'), undefined); assert.equal(one('[[sets:bp;60;8;300]]'), undefined);
});
test('кардио и поездка', () => { assert.match(l('[[cardio:run;30]]'), /бег.*30 минут/i); assert.equal(one('[[cardio:sq;30]]'), undefined); assert.match(l('[[trip:2027-01-05]]'), /5\.01/); assert.equal(one('[[trip:завтра]]'), undefined) });
test('упор: только группы мышц и не больше трёх', () => {
  assert.match(l('[[focus:back,glutes]]'), /спина.*ягодицы/i); assert.equal(one('[[focus:back,glutes,legs,chest]]'), undefined); assert.equal(one('[[focus:hair]]'), undefined); assert.match(l('[[focus:none]]'), /без упора/i);
});
test('замена и «не предлагать»', () => { assert.match(l('[[swap:sq>legp]]'), /присед.*жим ногами/i); assert.equal(one('[[swap:sq>zzz]]'), undefined); assert.match(l('[[avoid:sq]]'), /присед/i); assert.match(l('[[days:4]]'), /4/); assert.equal(one('[[days:9]]'), undefined); assert.match(l('[[goal:lose]]'), /снизить вес/i) });
test('вчерашняя запись помечена', () => { const a = one('[[food/1:Плов;300;190;7;8;24]]'); assert.equal(a.y, 1); assert.match(a.l, /вчера/i); assert.equal(one('[[focus/1:back]]').y, undefined) });

test('без ИИ: еда и напитки словами', () => {
  const a = hear('на завтрак съел 3 яйца и кофе с молоком').acts[0]; assert.equal(a.k, 'food'); assert.equal([...Chat.meal(a.v)].map(i => i.g).join(), '165,200,40');
  assert.deepEqual(codes('выпил пол литра воды'), ['water:500']); assert.deepEqual(codes('два стакана воды'), ['water:500']); assert.deepEqual(codes('выпил 300 мл воды'), ['water:300']);
});
test('без ИИ: вода вместе с едой не теряется', () => { const c = codes('съел гречку 200 и выпил стакан воды'); assert.ok(c.includes('water:250') && c.some(v => v.startsWith('food:'))) });
test('без ИИ: «хочу больше спину», «жопу», «убери упор»', () => {
  assert.deepEqual(codes('хочу больше спину'), ['focus:back']); assert.deepEqual(codes('хочу больше жопу'), ['focus:glutes']); assert.deepEqual(codes('Сделай упор на спину и ягодицы'), ['focus:back,glutes']); assert.deepEqual(codes('хочу накачать руки'), ['focus:arms']); assert.deepEqual(codes('убери упор', log({ focus: ['back'] }, ck(0))), ['focus:none']);
});
test('без ИИ: новый упор добавляется к старому, лишний вытесняет первый', () => { assert.deepEqual(codes('хочу ещё и грудь', log({ focus: ['back'] }, ck(0))), ['focus:back,chest']); assert.deepEqual(codes('хочу больше икры', log({ focus: ['back', 'legs', 'arms'] }, ck(0))), ['focus:legs,arms,calves']) });
test('без ИИ: «это упражнение мне не очень, замени»', () => {
  const L = log({}, ck(0)), p = Plan.day(L, D), x = p.ex.find(e => e.x === 'legp' || EX[e.x].p === 'squat').x, c = codes(`${EX[x].n} мне не очень, замени`, L); assert.ok(c.includes('swap:' + x) && c.includes('avoid:' + x), c.join());
  assert.ok(codes('это упражнение мне не нравится, замени', L).filter(v => v.startsWith('swap:')).length >= 3); assert.equal(Hear.read(L, D, 'это упражнение не очень, замени', p.ex[1].x).acts.map(a => a.k + a.v).join(), `swap${p.ex[1].x},avoid${p.ex[1].x}`);
});
test('без ИИ: подходы словами', () => { assert.deepEqual(codes('жим лёжа 60х8, 3 подхода'), ['sets:bp;60;8;3']); assert.deepEqual(codes('присед со штангой 80 кг 5х5'), ['sets:sq;80;5;5']); assert.deepEqual(codes('подтягивания 3х8'), ['sets:pull;0;8;3']) });
test('без ИИ: место, время, боль', () => {
  assert.deepEqual(codes('сегодня я дома'), ['place:home']); assert.deepEqual(codes('есть только 30 минут'), ['time:30']); assert.deepEqual(codes('я в отпуске'), ['place:trip']);
  const h = hear('болит колено'); assert.equal(h.acts.map(a => a.v).join(), 'knee'); assert.match(h.t, /врач/); assert.match(hear('болит грудь').t, /103/);
});
test('без ИИ: непонятное честно не понято', () => { assert.equal(hear('расскажи анекдот'), null); assert.equal(hear(''), null); assert.equal(hear('почему небо голубое?'), null) });
test('после кнопки код говорит, что изменилось в программе', () => {
  const L = log({ lvl: 'mid' }, ck(0)), P = L.prof, t = Chat.did(L, log({ lvl: 'mid', focus: ['glutes'] }, ck(0)), D, 'focus'); assert.match(t, /ягодицы.*\d.*\d/i); assert.equal(P.focus, undefined);
});
test('без ИИ: «поменяй приседания на жим ногами», «не хочу приседать»', () => { assert.deepEqual(codes('поменяй мне приседания на жим ногами'), ['swap:sq>legp']); assert.ok(codes('не хочу приседать').includes('swap:sq')); assert.deepEqual(codes('не хочу сегодня тренироваться'), ['time:20']) });
test('без ИИ: меньше одного, больше другого', () => assert.deepEqual(codes('хочу меньше ноги, больше руки', log({ focus: ['legs', 'back'] }, ck(0))), ['focus:back,arms']));
test('без ИИ: сон, вес, цель, усталость', () => {
  assert.deepEqual(codes('спал 6 часов'), ['sleep:6']); assert.deepEqual(codes('сегодня вешу 78,5'), ['kg:78.5']); assert.deepEqual(codes('хочу похудеть'), ['goal:lose']); assert.deepEqual([...Hear.read(log({ goal: 'keep' }, ck(0)), D, 'хочу набрать массу').acts].map(a => a.v), ['gain']); assert.deepEqual(codes('устал, нет сил'), ['time:20', 'sheet:check']); assert.deepEqual(codes('мало времени'), ['time:20', 'time:30']);
});
test('без ИИ: планка в секундах, «80 на 5», одно яблоко', () => { assert.deepEqual(codes('планка 60 секунд'), ['sets:pl;0;60;1']); assert.deepEqual(codes('жим лёжа 80 на 5'), ['sets:bp;80;5;1']); assert.match(codes('яблоко')[0], /^food:Яблоко/); assert.equal(hear('хочу куриную грудку')?.acts[0]?.k, undefined) });
test('без ИИ: сколько воды и что осталось съесть отвечают правила', () => {
  assert.match(hear('сколько мне пить воды?').t, /\d л/); const L = log({}, ck(0), rec('f', 0, { n: 'Рис', k: 500, p: 10, f: 2, c: 100 })); assert.match(hear('что съесть на ужин?', L).t, /ккал/); assert.ok(!/ккал|белк/.test(hear('что съесть на ужин?', log({ hide: 1 }, ck(0))).t)); assert.equal(hear('хочу похудеть', log({ hide: 1 }, ck(0))), null);
});
test('без ИИ: обычная крепатура это не травма', () => { const h = hear('ноги болят после тренировки'); assert.equal(h.acts.length, 0); assert.match(h.t, /усталость мышц/) });
test('без ИИ: калории продукта отвечает база, замена еды это не замена упражнения', () => { const h = hear('сколько калорий в банане'); assert.match(h.t, /Банан.*92 ккал.*100 г/); assert.equal(hear('хочу заменить молоко'), null); assert.ok(codes('замени').length >= 3) });
test('без ИИ: разные веса подряд, «отжался», километры вместо минут', () => {
  assert.deepEqual(codes('жим лёжа 60х8 60х8 55х10'), ['sets:bp;60;8;1|bp;60;8;1|bp;55;10;1']); assert.deepEqual(codes('отжался 20 раз'), ['sets:pu;0;20;1']); assert.match(hear('пробежал 5 км').t, /Минуты прикинул/); assert.deepEqual(codes('пробежал 5 км'), ['cardio:run;33']); assert.match(hear('проплыл 2 км').t, /Сколько минут/); assert.equal(hear('проплыл 2 км').acts.length, 0);
});
test('без ИИ: отпуск завтра не перестраивает сегодня', () => { assert.deepEqual(codes('завтра еду в отпуск'), ['sheet:trip']); assert.match(l('[[sheet:gear]]'), /снаряды/i); assert.equal(one('[[sheet:hack]]'), undefined) });
test('поездка из чата: одна дата или с какого по какое', () => { assert.match(l('[[trip:2026-12-28..2027-01-05]]'), /28\.12.*5\.01/); assert.equal(one('[[trip:2027-01-05..2026-12-28]]'), undefined) });
test('после нажатия подпись говорит, что уже сделано', () => {
  for (const [k, v, t] of [['water', '500', 'Вода: 500 мл'], ['kg', '80', 'Вес: 80 кг'], ['sleep', '7.5', 'Сон: 7,5 ч'], ['focus', 'back', 'Упор: спина'], ['time', '30', 'План на 30 минут'], ['place', 'home', 'План перестроен под дом'], ['days', '4', 'Тренировок в неделю: 4'], ['swap', 'sq>legp', 'Вместо «Присед со штангой» теперь «Жим ногами»']]) assert.equal(Chat.done(Chat.label(k, v)), t);
  assert.match(Chat.done(Chat.label('sets', 'bp;60;8;2')), /^Записано 2 подхода$/); assert.match(Chat.done(Chat.label('food', 'Плов;300;190;7;8;24')), /^Записано: \d+ ккал$/);
});
test('поездка без ИИ: даты считаем сами, резинки кладём в поездку', () => {
  const at = (a, n) => `trip:${shift(D, a)}..${shift(D, a + n - 1)}`; assert.deepEqual(codes('Послезавтра улетаю на море на 10 дней, зала там не будет, возьму только резинки'), [at(2, 10), 'gear:trip;band=2']);
  assert.deepEqual(codes('завтра уезжаю на неделю'), [at(1, 7)]); assert.deepEqual(codes('через неделю командировка на три дня'), [at(7, 3)]); assert.deepEqual(codes('скоро отпуск на две недели'), ['sheet:trip']);
});
test('поездка из ответа ИИ: год в дате возвращения чиним сами, одинаковые кнопки не повторяем', () => {
  const r = Chat.read('Хорошего отпуска!\n\n[[trip:2026-12-28..2026-01-06]]\n\nСтоп, исправлю дату: [[trip:2026-12-28..2027-01-06]] [[sheet:gear]]');
  assert.equal(r.t, 'Хорошего отпуска!'); assert.deepEqual([...r.acts].map(a => a.l), ['Поездка с 28.12 до 6.01', 'Указать мои снаряды']); assert.deepEqual({ ...Chat.dates('2026-12-28..2026-01-06') }, { from: '2026-12-28', to: '2027-01-06' });
  assert.equal(Chat.read('Сядь и отдышись. [[pain:knee]] Если колено опухло, покажи его врачу: это важно. [[sheet:check]]').t, 'Сядь и отдышись. Если колено опухло, покажи его врачу: это важно.');
});
test('снаряды из чата: в поездку только то, что беру, дома добавляются к старым', () => {
  assert.equal(l('[[gear:trip;band=2]]'), 'В поездке есть: резинка (средняя)'); assert.equal(l('[[gear:home;db=10;dbn=2;pull=1]]'), 'Дома есть: гантели 10 кг, турник'); assert.equal(l('[[gear:home;db=12;dbn=1]]'), 'Дома есть: одна гантель 12 кг');
  for (const v of ['gear:gym;band=2', 'gear:home', 'gear:home;db=0', 'gear:home;band=7', 'gear:home;db=900', 'gear:home;sauna=1', 'gear:home;pull=5', 'gear:home;dbn=2']) assert.equal(one(`[[${v}]]`), undefined, v);
  const was = { sex: 'm', days: 3, main: 'gym', gear: { trip: { db: [20], dbn: 2, chair: 1 }, home: { db: [5], dbn: 2, kb: [16], band: [], chair: 1 } } }, trip = Plan.gear({ ...was, gear: Chat.gear(was, 'trip;band=1,2').all }, 'trip'), home = Plan.gear({ ...was, gear: Chat.gear(was, 'home;db=10;pull=1').all }, 'home');
  assert.deepEqual([[...trip.band], [...trip.db], trip.chair], [[1, 2], [], 1]); assert.deepEqual([[...home.db], [...home.kb], home.pull, home.chair], [[5, 10], [16], 1, 1]);
});
test('«вчера» записывает на вчера, а раньше отправляет на нужный день', () => {
  const r = t => Hear.read(log({}), D, t); for (const [t, k] of [['вчера съел борщ 300', 'food'], ['выпил вчера 500 мл воды', 'water'], ['Вчера вечером пробежал 30 минут', 'cardio'], ['вчера жим 60 на 10', 'sets']]) { const [a] = r(t).acts; assert.deepEqual([a.k, a.y], [k, 1], t); assert.match(a.l, /вчера$/) }
  assert.equal(r('съел борщ 300').acts[0].y, undefined); assert.equal(r('позавчера съел борщ').acts.length, 0); assert.doesNotMatch(r('вчера вечером съел борщ 300').t, /Не узнал/);
});
