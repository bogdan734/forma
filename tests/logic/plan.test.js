const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict');
const { Plan, Load, EX, GROUP, CFG, D, log, ck, rec, sets, shift } = require('./load.js');
const day = (o, ...r) => Plan.day(log(o, ...r), D), ids = P => P.ex.map(e => e.x);
const GEAR = [null, { home: {} }, { home: { chair: 1, pack: 1 } }, { home: { band: [2], chair: 1 } }, { home: { db: [6], dbn: 1 } }, { home: { db: [4, 8, 12], dbn: 2, bench: 1, pull: 1 } }, { home: { kb: [16], pull: 1, dip: 1, chair: 1 } }];

test('порядок: следующая после последней законченной, по кругу', () => { const n = (i, days = 3) => day({ days }, rec('done', 2, { i })).i; eq(day({}).i, 0); eq(n(0), 1); eq(n(2), 0); eq(n(3, 4), 0); eq(day({ days: 3 }, rec('done', 0, { i: 1 })).i, 1) });
test('число дней меняет деление', () => { for (const [d, n] of [[2, 2], [3, 3], [4, 4], [5, 5], [6, 6]]) eq(Plan.split({ days: d }).length, n) });
test('подходы: новичок 2, с опытом 3, чуть легче и лёгкий на один меньше, но не меньше двух', () => {
  eq(day({ lvl: 'new' }).ex[0].sets, 2); ok(day({ mins: 45 }).ex[0].sets >= 3); const m = day({ lvl: 'mid' }, ck(0, { sleep: 5.5, en: 3, st: 3 })); eq(m.mode, 'mid'); eq(m.ex[0].sets, 2); const e = day({ lvl: 'new' }, ck(0, { sleep: 4, en: 3, st: 3 })); eq(e.mode, 'easy'); eq(e.ex[0].sets, 2);
});
test('боль «другая или сильная»: плана нет', () => { const P = day({}, ck(0, { pain: 'other' })); eq(P.mode, 'stop'); eq(P.ex.length, 0) });
test('болезни и беременность: без разрешения врача плана нет, с ним мягкий', () => {
  eq(day({ flags: ['heart'] }).ex.length, 0); const P = day({ flags: ['bp'], okdoc: true }); ok(P.ex.length >= 3); for (const e of P.ex) { ok(!EX[e.x].tag.some(t => ['iso', 'heavy', 'inv'].includes(t)), e.x); eq(e.rir, 4) }
  const G = day({ sex: 'f', flags: ['preg'], okdoc: true }); for (const e of G.ex) ok(!EX[e.x].tag.some(t => ['supine', 'prone', 'jump', 'inv'].includes(t)), e.x);
});
test('перебор: снаряды × боль × дни × цель × человек. Нет пустых дней, запретных и невозможных упражнений', () => {
  let n = 0; const who = [{ lvl: 'new' }, { sex: 'f', kg: 58, cm: 165, lvl: 'new' }, { age: 71, lvl: 'new', kg: 78 }, { kg: 135, lvl: 'new' }, { lvl: 'pro', kg: 88 }];
  for (const gear of GEAR) for (const main of gear ? ['home'] : ['gym', 'out', 'trip']) for (const pain of ['no', 'knee', 'back', 'shoulder', 'arm']) for (const days of [2, 3, 4, 6]) for (const w of who) for (const goal of ['lose', 'gain', 'power', 'health']) {
    const i = n % days, L = log({ ...w, goal, days, main, gear }, ck(0, { pain }), rec('done', 3, { i })), P = Plan.day(L, D), t = JSON.stringify({ gear, main, pain, days, w, goal, i, ex: ids(P) }); n++;
    ok(P.ex.length >= 3, 'мало: ' + t); eq(new Set(ids(P)).size, P.ex.length, 'повтор: ' + t);
    for (const e of P.ex) { ok(!EX[e.x].hit.includes(pain), 'боль: ' + e.x + t); ok(Load.tool(e.x, P.place.g) !== null, 'нечем: ' + e.x + t); ok(e.sets >= 2 && e.sets <= 5 && e.r >= 1 && e.r <= 60 && e.w >= 0, JSON.stringify(e)); if (main !== 'gym' && main !== 'out') ok(!EX[e.x].tag.includes('jump')) }
  }
  ok(n > 3000, n);
});
test('минуты: тренировка влезает в отведённое время', () => { for (const mins of [15, 20, 30, 45, 60, 75]) for (const main of ['gym', 'home']) for (const days of [3, 4]) for (const lvl of ['new', 'mid', 'pro']) { const P = day({ mins, main, days, lvl }); ok(P.time <= mins + 4, `${mins} ${main} ${days} ${lvl}: ${P.time}`); ok(P.ex.length >= 3) } });
test('мало времени: упражнения идут парами из разных групп', () => { const P = day({ mins: 20 }); eq(P.pairs, true); for (const e of P.ex.filter(v => v.two)) { const o = P.ex.find(v => v.pair === e.pair && v !== e); ok(o && o.group !== e.group) } });
test('место: день важнее поездки, поездка важнее обычного места', () => {
  const trip = { from: shift(D, -2), to: shift(D, 5) }, t = (o, ...r) => Plan.place(log(o, ...r), D).t; eq(t({}), 'gym'); eq(t({ trip }), 'trip'); eq(t({ trip }, rec('w', 0, { pl: 'gym' })), 'gym'); eq(t({ trip: { from: shift(D, 1), to: shift(D, 5) } }), 'gym'); eq(t({ trip: { from: shift(D, -9), to: shift(D, -1) } }), 'gym'); eq(t({ main: 'home' }), 'home');
});
test('поездка: та же очередь, но только то, что есть с собой', () => {
  const L = log({ trip: { from: shift(D, -1), to: shift(D, 9) }, gear: { trip: { chair: 1 } } }, rec('done', 2, { i: 0 }), sets('bp', 2, 60, 8)), P = Plan.day(L, D); eq(P.i, 1); eq(P.place.t, 'trip'); for (const e of P.ex) ok(['', 'bot'].includes(e.tool), e.x);
});
test('старая анкета с одним снарядом читается', () => { eq(Plan.place(log({ eq: 'g' }), D).t, 'gym'); const d = Plan.place(log({ eq: 'd' }), D); eq(d.t, 'home'); ok(d.g.db.length > 5); const b = Plan.place(log({ eq: 'b' }), D); eq(b.t, 'home'); eq(b.g.db.length, 0) });
test('60+: баланс есть, прыжков и тяжёлой штанги для новичка нет, запас 3', () => { const P = day({ age: 68, lvl: 'new' }); ok(ids(P).includes('bal')); for (const e of P.ex) { ok(!EX[e.x].tag.includes('jump') && !EX[e.x].tag.includes('heavy'), e.x); eq(e.rir, 3) } });
test('цель «сила»: в зале 3–6 повторов и длинный отдых', () => { const e = day({ goal: 'power', lvl: 'pro' }).ex[0]; eq(e.lo, 3); eq(e.hi, 6); eq(e.rest, 180) });
test('фокус добавляет работу на группу, но не вдвое', () => { for (const f of ['glutes', 'chest', 'arms', 'back']) { const a = Plan.volume(log({ mins: 75 }), D)[f], b = Plan.volume(log({ mins: 75, focus: [f] }), D)[f]; ok(b > a, `${f} ${a} ${b}`); ok(b <= a * 2.2, `${f} ${a} ${b}`) } });
test('недельный объём: большие группы получают не меньше 60% нужного', () => {
  for (const [lvl, days] of [['new', 3], ['mid', 3], ['mid', 4], ['pro', 5], ['pro', 6]]) for (const goal of ['gain', 'lose', 'keep']) { const L = log({ lvl, days, goal, mins: 75 }), v = Plan.volume(L, D); for (const g of ['chest', 'back', 'legs', 'glutes']) { ok(v[g] >= Plan.need(L.prof, g) * .6, `${lvl} ${days} ${goal} ${g}: ${v[g]} из ${Plan.need(L.prof, g)}`); ok(v[g] <= 32, `${lvl} ${days} ${g}: ${v[g]}`) } }
});
test('замена: можно выбрать упражнение на сегодня, «не предлагать» убирает навсегда', () => {
  const P = day({}), alt = P.ex[1].alt[0], Q = day({}, rec('w', 0, { m: { [P.ex[1].sl]: alt } })); eq(Q.ex[1].x, alt); ok(!ids(day({ avoid: [P.ex[0].x] })).includes(P.ex[0].x)); const N = day({}, rec('w', 0, { m: { [P.ex[1].sl]: 1 } })); ok(N.ex[1].x !== P.ex[1].x);
});
test('базовое держим, вспомогательное меняем раз в 8 недель', () => {
  const P = day({}), m = P.ex.find(e => e.role === 'main'), a = P.ex.find(e => e.role === 'acc'); const hist = x => [60, 53, 46, 39, 32, 25, 18, 11, 4].flatMap(k => sets(x, k, EX[x].r && EX[x].inc ? 40 : 0, 8));
  const Q = day({}, ...hist(m.x), ...hist(a.x), rec('done', 4, { i: 2 })); ok(ids(Q).includes(m.x), m.x + ids(Q)); ok(!ids(Q).includes(a.x), a.x + ids(Q));
});
test('записанное сегодня не пропадает, если план поменялся', () => { const P = day({}, rec('w', 0, { pl: 'trip' }), sets('bp', 0, 60, 8)); ok(P.ex.find(e => e.x === 'bp').extra) });
test('сегодня тренировка или отдых', () => {
  const k = (o, ...r) => Plan.due(log(o, ...r), D).k; eq(k({}), 'go'); eq(k({}, rec('done', 0)), 'done'); eq(k({}, rec('done', 1)), 'go'); eq(k({ days: 2 }, rec('done', 4), rec('done', 3)), 'rest'); eq(k({}, ck(0, { pain: 'other' })), 'stop'); eq(k({ flags: ['heart'] }), 'lock');
});
test('кардио: по цели, прыжки не дома, для 60+ без бега', () => { eq(Plan.cardio(log({ goal: 'lose' }), D).week, 180); ok(!Plan.cardio(log({ age: 70 }), D).can.includes('run')); const c = Plan.cardio(log({}, rec('k', 1, { x: 'bike', min: 100 })), D); eq(c.x, 'bike'); eq(c.done, 100) });
test('кардио при болезни: до разрешения врача и при боли только ходьба, после разрешения без бега, скакалки и рывков', () => {
  const can = (o, ...r) => [...Plan.cardio(log(o, ...r), D).can].join(); for (const f of ['heart', 'bp', 'preg', 'diab', 'injury']) { eq(can({ flags: [f] }), 'wlk', f); eq(can({ flags: [f], okdoc: D }), 'wlk,bike', f) } eq(can({}, ck(0, { pain: 'other' })), 'wlk'); ok(can({}).includes('run'));
});
test('разминка: подводящие подходы легче рабочего', () => { const P = day({}, sets('sq', 7, 80, 8), rec('done', 7, { i: 2 })), w = P.warm.filter(q => q.w); ok(w.length === 2 && w.every(q => q.w < 80) && w[0].w < w[1].w) });
test('недельный объём не зависит от того, закрыта ли тренировка вчера или сегодня', () => {
  const free = JSON.stringify(Plan.volume(log({}), D)); for (const ago of [0, 1, 2]) for (const i of [0, 1, 2]) eq(JSON.stringify(Plan.volume(log({}, rec('done', ago, { i })), D)), free, `${ago} дня назад, день ${i}`);
  eq(JSON.stringify(Plan.volume(log({}, ck(0, { sleep: 4, en: 1, st: 5 }), rec('w', 0, { mins: 20 })), D)), free, 'лёгкий и короткий день на неделю не влияют');
});
