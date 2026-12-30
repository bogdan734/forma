const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict'), same = require('node:assert/strict').deepEqual;
const { Wins, Meal, Body, FOODS, CFG, D, log, ck, rec, sets, shift } = require('./load.js');

test('рекорд: вес, повторы, а первый раз рекордом не считается', () => {
  eq(Wins.fresh(log({}, sets('bp', 0, 60, 8)), D).length, 0); const w = Wins.fresh(log({}, sets('bp', 5, 60, 8), sets('bp', 0, 62.5, 6)), D)[0]; eq(w.k, 'w'); eq(w.now, 62.5); eq(w.was, 60);
  const r = Wins.fresh(log({}, sets('bp', 5, 60, 8), sets('bp', 0, 60, 9)), D)[0]; eq(r.k, 'r'); eq(r.now, 9); eq(Wins.fresh(log({}, sets('bp', 5, 60, 8), sets('bp', 0, 55, 9)), D)[0].k, 'r'); eq(Wins.fresh(log({}, sets('bp', 5, 60, 9), sets('bp', 0, 55, 9)), D).length, 0); eq(Wins.fresh(log({}, sets('pu', 5, 0, 12), sets('pu', 0, 0, 15)), D)[0].now, 15);
});
test('серия недель: текущая не рвёт, поездка и болезнь замораживают', () => {
  const wk = (n, k = 2) => Array.from({ length: k }, (_, i) => rec('done', n * 7 + i + 1, { i: 0 })); const s = (o, ...r) => Wins.streak(log(o, ...r), D).n;
  eq(s({}), 0); eq(s({}, wk(0), wk(1), wk(2)), 3); eq(s({}, wk(0), wk(2)), 1); eq(s({ trip: { from: shift(D, -14), to: shift(D, -5) } }, rec('done', 1), rec('done', 2), wk(1)), 2);
});
test('итог тренировки: тоннаж, мышцы, сравнение с прошлой такой же', () => {
  const S = Wins.summary(log({}, sets('bp', 7, 60, 8), rec('done', 7, { i: 0 }), sets('bp', 0, 62.5, 8), rec('done', 0, { i: 0 })), D); eq(S.sets, 3); eq(S.tons, 1.5); eq(S.prev, 1.44); eq(S.fresh.length, 1); ok(S.muscles.che === 3); eq(S.groups.chest, 3); eq(Wins.tons([{ x: 'dbp', w: 20, r: 10 }]), .4);
});
test('награды считаются по записям', () => { const b = Wins.badges(log({}, rec('done', 1, { i: 0, pl: 'trip' }), sets('pu', 1, 0, 22)), D), g = n => b.find(x => x.name === n).got; ok(g('Первая тренировка') && g('20 отжиманий') && g('Тренировка в поездке') && !g('10 тренировок')) });

test('еда: поиск понимает падежи и синонимы', () => { const f = q => Meal.find(q)[0]?.n; eq(f('гречка'), 'Гречка варёная'); eq(f('гречки'), 'Гречка варёная'); eq(f('курица'), 'Куриная грудка варёная'); eq(f('банан'), 'Банан'); eq(f('бананы'), 'Банан'); ok(f('творог').startsWith('Творог')); eq(f('борща'), 'Борщ'); eq(f('кофе черный'), 'Кофе чёрный'); eq(Meal.find('хрюндель').length, 0) });
test('еда: разбор фразы на граммы и штуки', () => {
  const p = t => Array.from(Meal.parse(t).items, i => i.n + ' ' + i.g); same(p('гречка 200, курица 150'), ['Гречка варёная 200', 'Куриная грудка варёная 150']); same(p('2 яйца и банан'), ['Яйцо варёное 110', 'Банан 120']); same(p('2 жареных яйца и отварной рис 200'), ['Яичница 110', 'Рис белый варёный 200']); same(p('стакан кефира'), ['Кефир 1% 250']); same(p('200 г гречки с курицей'), ['Гречка варёная 200', 'Куриная грудка варёная 150']);
  same(p('творог 5% 180г'), ['Творог 5% 180']); same(p('полтора банана'), ['Банан 180']); same(p('1,5 кг арбуза'), ['Арбуз 1500']); same(Array.from(Meal.parse('хрюндель 100, рис 100').rest), ['хрюндель 100']); same(p('ст. л. меда'), ['Мёд 15']); same(p('3 куска пиццы'), ['Пицца 330']); same(p('кофе с молоком'), ['Кофе чёрный 200', 'Молоко 2,5% 40']); same(p('макароны с сыром 300'), ['Макароны с сыром 300']);
});
test('еда от ИИ: код умножает, мусор отсекает, вилку держит', () => {
  const c = Meal.clean({ items: [{ n: 'Рагу странное', g: 200, lo: 150, hi: 260, k: 100, p: 5, f: 5, c: 9 }, { n: 'Врёт', g: 100, k: 900, p: 10, f: 5, c: 10 }, { n: 'Без чисел', g: 100 }, null, 'строка', { n: 'Гречка', g: 150, k: 999, p: 1, f: 1, c: 1 }], ask: 'Сколько масла?' }), t = Meal.total(c.items);
  eq(c.items.length, 3); eq(Math.round(Meal.of(c.items[0]).k), 200); eq(c.items[1].per.k, 125); eq(c.items[2].src, 'base'); eq(Math.round(Meal.of(c.items[2]).k), 165); eq(c.ask, 'Сколько масла?'); ok(t.lo < t.k && t.k < t.hi); eq(Meal.clean('мусор').items.length, 0); eq(Meal.clean({ items: [{ n: 'x', g: -5, k: 1e9 }] }).items[0].fix.k, 5000);
});
test('еда со снимка: вилка не уже той, в которую попали четыре из пяти взвешенных тарелок', () => {
  const raw = { items: [{ n: 'Рагу странное', g: 100, lo: 90, hi: 110, k: 100, p: 5, f: 5, c: 9 }] }, span = byEye => { const [i] = Meal.clean(raw, byEye).items; return [i.lo, i.hi].join() }; eq(span(), '90,110'); eq(span(true), '60,200');
});
test('еда: ИИ добавил «свежий» или сказал «отварной», а продукт всё равно из базы', () => {
  for (const [n, k] of [['Огурец, свежий', 14], ['Яичница, жареная', 195], ['Яйцо жареное', 195], ['Гречка отварная', 110], ['Рис белый, отварной', 130]]) { const [i] = Meal.clean({ items: [{ n, g: 100, k: 6, p: 1, f: 1, c: 1 }] }).items; eq([n, i.src, i.per.k].join(), [n, 'base', k].join()) }
  eq(Meal.clean({ items: [{ n: 'Кофе с молоком', g: 200, k: 20, p: 1, f: 1, c: 2 }] }).items[0].src, 'ai');
});
test('еда: старый список с итогами читается', () => { const c = Meal.clean([{ n: 'Гречка с курицей', k: 520, p: 42, f: 12, c: 60 }]); eq(Meal.total(c.items).k, 520); eq(c.items[0].g, 0) });
test('еда: строки на экране сходятся с итогом', () => { for (const items of [Meal.parse('два яйца, овсянка и кофе с молоком').items, ...FOODS.map((f, i) => FOODS.slice(i, i + 4).map(x => Meal.item(x, 37)))]) eq(Meal.total(items).k, items.reduce((s, i) => s + Math.round(Meal.of(i).k), 0), Meal.title(items)) });
test('еда: калории, вписанные рукой, складываются, а не склеиваются', () => {
  const [rice] = Meal.parse('рис 100').items, own = (k, p = '12,5') => ({ n: 'Суп', g: 0, lo: 0, hi: 0, fix: { k, p, f: '', c: '20' } }), t = Meal.total([rice, own('300')]); eq(rice.per.k, 130); eq(t.k, 430); eq(t.lo, 430); eq(t.p, 15); eq(t.c, 48);
  eq(Meal.total([rice, own(''), rice]).k, 260); eq(Meal.total([own('300,4')]).k, 300);
});
test('еда: вес блюда известен, вилка сужается', () => { const a = Meal.parse('рис 100, курица 100').items, b = Meal.toTotal(a, 400); eq(b[0].g + b[1].g, 400); eq(Meal.total(b).k, 560); ok(Meal.total(b).hi / Meal.total(b).k < 1.1) });
test('еда: много осталось, предлагает тарелку из белка, гарнира и овощей', () => {
  const a = Meal.ideas({ k: 1200, p: 45 }, {}); eq(a.length, 3); for (const v of a) { ok(v.items.length === 3, Meal.title(v.items)); ok(v.v.p >= 25 && v.v.p <= 70, v.v.p); ok(v.v.k >= 350 && v.v.k <= 800, v.v.k) } eq(new Set(a.map(v => v.items[0].n)).size, 3);
});
test('еда: белок закрыт, но это всё ещё нормальная еда, а не пицца', () => { for (const k of [150, 300, 700, 1500]) for (const v of Meal.ideas({ k, p: 0 }, {})) { ok(!/пицц|ребр|хинкал|шаурм|торт|чипс|конфет/i.test(Meal.title(v.items)), Meal.title(v.items)); ok(v.v.k <= Math.max(k * 1.05, 260), v.v.k) } });
test('еда: осталось мало, предлагает перекус, сначала белковый', () => { const a = Meal.ideas({ k: 220, p: 30 }, {}); ok(a.every(v => v.items.length === 1 && v.v.k <= 231), JSON.stringify(a.map(v => v.v))); ok(a[0].v.p >= 14, a[0].v.p) });
test('еда: не даёт того, что человек не ест', () => { for (const [no, re] of [[['meat', 'fish'], /кури|индей|говя|лосос|хек|треск|тунец|кревет/i], [['milk'], /творог|йогурт|кефир|скир|омлет|протеин/i], [['meat', 'fish', 'milk', 'egg'], /кури|лосос|творог|яйц|омлет/i]]) for (const k of [200, 1200]) { const a = Meal.ideas({ k, p: 40 }, { no }); ok(a.length, no + k); ok(!re.test(a.map(v => Meal.title(v.items)).join()), a.map(v => Meal.title(v.items)).join('; ')) } });
test('еда: каждый день другие тарелки', () => { const t = n => Meal.title(Meal.ideas({ k: 1200, p: 45 }, {}, n)[0].items); ok(t(1) !== t(2)) });

test('процент жира по ленте и его границы', () => { const m = Body.fat({ sex: 'm', cm: 180 }, { waist: 85, neck: 38 }); ok(m.v >= 15 && m.v <= 18, m.v); eq(m.hi - m.lo, 8); const f = Body.fat({ sex: 'f', cm: 165 }, { waist: 72, neck: 32, hip: 98 }); ok(f.v >= 24 && f.v <= 29, f.v); eq(Body.fat({ sex: 'f', cm: 165 }, { waist: 72, neck: 32 }), null); eq(Body.fat({ sex: 'm', cm: 180 }, { waist: 30, neck: 38 }), null) });
test('фото: масштаб по росту, ширина и обхват', () => { const k = { top: .1, bot: .9 }; eq(Body.scale(k, 180), 225); eq(Math.round(Body.width([.4, .6], k, 180, .75)), 34); eq(Math.round(Body.girth(30, 30)), 94); const g = Body.girth(32, 22); ok(g > 84 && g < 87, g); eq(Body.scale({ top: .5, bot: .6 }, 180), null) });
test('вывод о теле: темп, рекомпозиция, сила', () => {
  const w = f => Array.from({ length: 10 }, (_, i) => ck(i * 3, { kg: f(i * 3) })), v = (o, ...r) => Body.verdict(log(o, ...r), D).k; eq(v({}), 'none'); eq(v({ goal: 'lose' }, w(t => 80 + t * .06)), 'lose'); eq(v({ goal: 'lose' }, w(t => 80 + t * .2)), 'fast'); eq(v({ goal: 'gain' }, w(t => 80 - t * .02)), 'grow'); eq(v({ goal: 'gain' }, w(t => 80 - t * .1)), 'fat');
  eq(v({ goal: 'keep' }, w(() => 80), rec('m', 28, { waist: 88 }), rec('m', 0, { waist: 85 })), 'recomp'); eq(v({ goal: 'keep' }, w(() => 80), sets('bp', 30, 60, 8), sets('bp', 2, 65, 8)), 'strong');
});
