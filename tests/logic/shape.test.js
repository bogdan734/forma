// Модель под человека: размеры по фото, ленте или росту и весу, и подгонка трёхмерного тела под них
const test = require('node:test'), assert = require('node:assert/strict');
const { Shape, Fit, Mesh, Body, CFG, D, log, ck, rec } = require('./load.js');
const near = (a, b, e, m) => assert.ok(Math.abs(a / b - 1) <= e, `${m || ''} ${a} не около ${b}`), SEX = ['m', 'f'];
/** Размеры тела одной строкой: 'wa.w' → доля роста. */
const sizes = X => Object.fromEntries(Object.entries(Fit.sizes(X)).flatMap(([k, v]) => Object.entries(v).map(([a, n]) => [k + '.' + a, n])));
const body = (sex, q) => sizes(Mesh.shape(sex, q)), model = (o, ...r) => { const s = Shape.of(log(o, ...r), D); return { ...s, now: body(o.sex || 'm', Fit.dials(o.sex || 'm', s.want, s.base)) } };
/** Снимок, на котором линии стоят по размерам t. */
const photo = (t, o = {}, side) => { const asp = .5, h = .8, line = v => [.5 - v * h / asp / 2, .5 + v * h / asp / 2], put = (keys, a) => ({ top: .1, bot: .9, asp, ...Object.fromEntries(keys.filter(k => t[k + a]).map(k => [k, line(t[k + a])])) }); return rec('b', 0, { front: { ...put(Object.keys(Shape.LINES.front), '.w'), ...o }, ...(side && { side: put(Object.keys(Shape.LINES.side), '.d') }) }) };
const PEOPLE = [{ mus: .3, fat: .1 }, { mus: .9, fat: .3, sho: .6, taper: .3 }, { mus: .5, fat: .6, waist: .5 }, { mus: .4, fat: 1, belly: .5, hips: .4 }];

test('фото спереди и сбоку: модель получает размеры этого тела', () => {
  for (const sex of SEX) for (const q of PEOPLE) { const t = body(sex, q), r = model({ sex }, photo(t, {}, true)); assert.equal(r.src, 'photo'); for (const k of ['sh.w', 'ch.w', 'wa.w', 'hi.w', 'wa.d', 'ch.d']) near(r.now[k], t[k], .025, `${sex} ${JSON.stringify(q)} ${k}:`); near(r.now['wa.g'], t['wa.g'], .03, 'обхват талии') }
});
test('хватает трёх линий: плечи, талия и таз', () => { const t = body('m', PEOPLE[1]), three = Object.fromEntries(['sh.w', 'wa.w', 'hi.w'].map(k => [k, t[k]])), r = model({}, photo(three)); for (const k in three) near(r.now[k], t[k], .03, k) });
test('лента: обхваты модели такие же, как у человека', () => { const r = model({ cm: 180 }, rec('m', 0, { waist: 92, hip: 104, chest: 106, arm: 37, thigh: 60, neck: 40 })); for (const [k, v] of Object.entries({ 'wa.g': 92, 'hi.g': 104, 'ch.g': 106, 'ar.g': 37, 'th.g': 60, 'ne.g': 40 })) near(r.now[k], v / 180, .03, k); assert.equal(r.src, 'tape') });
test('фото и лента вместе, а устаревшее не берём', () => {
  const t = body('m', PEOPLE[1]), src = (...r) => { const s = Shape.of(log({}, ...r), D); return [s.src, !!s.want['wa.w'], s.want['wa.g']?.[1] === 1].join() }, old = { ...photo(t), day: '2026-10-01', id: 'old' };
  assert.equal(src(ck(0)), 'guess,false,false'); assert.equal(src(rec('m', 2, { waist: 84 })), 'tape,false,true'); assert.equal(src(rec('m', 2, { waist: 84 }), photo(t)), 'photo,true,true'); assert.equal(src(old, rec('m', 2, { waist: 84 })), 'tape,false,true', 'снимок старше ленты на два с лишним месяца'); assert.equal(src(rec('m', 80, { waist: 84 }), photo(t)), 'photo,true,false');
});
test('по росту и весу: худой, средний и крупный получают разные фигуры', () => {
  for (const [sex, cm, kgs] of [['m', 180, [60, 80, 112]], ['f', 166, [50, 66, 98]]]) { const [a, b, c] = kgs.map(kg => model({ sex, cm, kg })); assert.equal(a.src, 'guess'); for (const k of ['wa.g', 'hi.g', 'ar.g', 'ch.g']) assert.ok(a.now[k] < b.now[k] && b.now[k] < c.now[k], sex + k); assert.ok(a.base.fat < b.base.fat && b.base.fat < c.base.fat); assert.ok(a.base.relief > c.base.relief) }
});
test('при одном весе опытный суше, рельефнее и шире в плечах', () => { const a = model({ kg: 92, lvl: 'new' }), b = model({ kg: 92, lvl: 'pro' }); assert.ok(b.base.fat < a.base.fat && b.base.mus > a.base.mus && b.base.relief > a.base.relief && b.now['sh.w'] > a.now['sh.w'] && b.now['wa.g'] < a.now['wa.g']) });
test('рельеф со снимка важнее расчёта', () => { const t = body('m', PEOPLE[1]); assert.equal(Shape.of(log({ kg: 110 }, photo(t, { rel: 3 })), D).base.relief, 1); assert.equal(Shape.of(log({ kg: 65 }, photo(t, { rel: 0 })), D).base.relief, 0) });
test('крайний вес не ломает тело', () => { for (const sex of SEX) for (const kg of [35, 260]) { const s = Shape.of(log({ sex, kg }), D), q = Fit.dials(sex, s.want, s.base), X = Mesh.shape(sex, q); for (const [k, v] of Object.entries(q)) assert.ok(Number.isFinite(v) && Math.abs(v) <= 1.3, k + v); assert.ok(X.every(Number.isFinite)); const t = sizes(X); assert.ok(t['wa.w'] > .09 && t['wa.w'] < .36, t['wa.w']) } });
test('плохие метки на фото не портят фигуру', () => {
  const t = body('m', PEOPLE[0]), src = o => Shape.of(log({}, photo(t, o)), D); assert.equal(src({ wa: null, sh: [.9, .1] }).src, 'guess'); assert.equal(src({ g: 1 }).src, 'guess', 'линии ещё не поставлены'); assert.equal(Shape.of(log({}, rec('b', 0, { back: { top: .1, bot: .9, asp: .5 } })), D).src, 'guess');
  const r = src({ ar: [.1, .9], ca: [.5, .5] }); assert.equal(r.src, 'photo'); assert.ok(!r.want['ar.w'] && !r.want['ca.w'] && r.want['ar.g'], 'невозможная линия не мешает остальным');
});
test('талия ушла на 6 см: модель стала уже, плечи прежние', () => { const w = c => model({}, rec('m', 0, { waist: c })), a = w(96), b = w(90); near(a.now['wa.g'] - b.now['wa.g'], 6 / 180, .15); near(a.now['sh.w'], b.now['sh.w'], .01) });
test('спортивная фигура по желанию и там, где числа скрыты', () => { for (const o of [{ figure: 'sport' }, { hide: 1 }]) for (const sex of SEX) { const r = Shape.of(log({ sex, kg: 130, ...o }, rec('m', 0, { waist: 120 })), D); assert.equal(r.src, 'sport'); assert.deepEqual({ ...r.want }, {}); assert.equal(r.base, CFG.figure.sport[sex]) } });
test('дни замеров по порядку, снимки без линий не считаются', () => { const t = body('m', PEOPLE[0]), b = { ...photo(t), day: '2026-11-20', id: 'b1' }; assert.deepEqual([...Shape.days(log({}, rec('m', 3, { waist: 90 }), b, rec('m', 60, { waist: 95 }), rec('m', 10, { neck: 40 }), photo(t, { g: 1 })))], ['2026-10-27', '2026-11-20', '2026-12-23']) });
test('размеры на модели и на человеке меряются одинаково', () => { const t = body('m', { mus: .5, fat: .5 }); near(Body.girth(t['wa.w'], t['wa.d']), t['wa.g'], .06, 'обхват по ширине и глубине'); near(t['wa.w'] * CFG.figure.round, t['wa.g'], .08, 'обхват только по ширине') });
