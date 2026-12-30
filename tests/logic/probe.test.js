// Подбор веса на придуманных людях: настоящая сила известна только проверке, приложение видит повторы и запас
const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict');
const { Load, EX, CFG, D, shift, log, sets } = require('./load.js');
const G = { bar: 1, mach: 1, bench: 1, db: Array.from({ length: 30 }, (_, i) => 2 + i * 2) };
/** Несколько тренировок подряд. factor: во сколько раз человек сильнее таблицы. Возвращает лучший вес каждого дня и нужный. */
function live(x, factor, days = 3, prof = {}) {
  const e = EX[x], tool = Load.tool(x, G), truth = Load.table(log({}), e.r, D) * factor, ideal = Load.pick(log({}), x, D, { g: G, tool, lo: e.lo, rir: 2, S: { v: truth, from: 'set' } }).w, all = [], out = [];
  for (let k = 0; k < days; k++) {
    const day = shift(D, k * 4), L = () => log(prof, all), n = Load.next(L(), x, day, { g: G }); let { w, r } = n;
    for (let i = 0, need = 3, easy = 0; i < need; i++) {
      const can = Math.max(0, Math.floor(CFG.load.epley * (truth * e.k / Load.total(x, w, 80) - 1))), did = Math.min(r, can), left = can - did, q = left >= 5 && n.probe ? 5 : Math.min(3, left);
      all.push({ t: 's', id: 's' + all.length, day, at: all.length, x, w, r: Math.max(1, did), q }); if (q > 3 && easy < 2) { easy++; need++ }
      const tip = Load.live(L(), { x, r: n.r, lo: e.lo, hi: e.hi, rir: 2, tool, probe: n.probe }, all.at(-1), G); if (tip) ({ w, r } = tip);
    }
    out.push(Math.max(...all.filter(s => s.day === day && s.r >= e.lo * .75).map(s => s.w), 0));
  }
  return { out, ideal, first: all[0] };
}

test('вес находится за две тренировки до 15%, за три до 10%, и у слабых, и у сильных', () => {
  for (const x of ['bp', 'sq', 'dbp', 'lat', 'rdl']) for (const f of [.7, .85, 1, 1.3, 1.6, 1.9]) {
    // Процент от всего груза вместе с телом. Ближе шага снаряда не подобрать
    const { out, ideal, first } = live(x, f), near = (w, part) => Math.abs(w - ideal) <= EX[x].inc || Math.abs(Load.total(x, w, 80) / Load.total(x, ideal, 80) - 1) < part; ok(near(out[1], .15) && near(out[2], .1), `${x} ×${f}: ${out.join(' ')}, нужный ${ideal}, начали с ${first.w}`);
  }
});
test('после полугода перерыва первый подход посилен, даже если ушло 30% силы, а к третьей тренировке вес найден', () => {
  for (const x of ['bp', 'sq', 'dbp', 'lat', 'rdl', 'dl']) for (const was of [1.2, 1.6, 2]) for (const kept of [.7, .85, 1]) {
    const e = EX[x], old = Load.pick(log({}), x, D, { g: G, tool: Load.tool(x, G), lo: 8, rir: 2, S: { v: Load.table(log({}), e.r, D) * was, from: 'set' } }).w;
    const { out, ideal, first } = live(x, was * kept, 3, { past: { [x]: [old, 8, shift(D, -180)] } }), say = `${x}: было ${old}, осталось ${kept}, начали с ${first.w}×${first.r}, потом ${out.join(' ')}, нужный ${ideal}`;
    ok(first.r >= e.lo, say); ok(Math.abs(out[2] - ideal) <= e.inc || Math.abs(Load.total(x, out[2], 80) / Load.total(x, ideal, 80) - 1) < .12, say);
  }
});
test('первый подход посилен и тому, кто заметно слабее таблицы', () => { for (const x of ['bp', 'sq', 'dbp', 'lat', 'rdl', 'bohp']) ok(live(x, .8).first.r >= EX[x].lo, x + ' ' + JSON.stringify(live(x, .8).first)) });
test('вес, который не дался, назавтра не предлагаем', () => { const n = Load.next(log({}, sets('bp', 3, 60, 2, 0, 1), sets('bp', 3, 50, 7, 1, 2)), 'bp', D, {}); eq(n.w, 50); eq(Load.next(log({}, sets('bp', 3, 40, 10, 2, 2), sets('bp', 3, 60, 5, 1, 1)), 'bp', D, {}).w, 60) });
test('пока все подходы лёгкие, подбор продолжается и на следующей тренировке', () => { const n = (...s) => Load.next(log({}, ...s), 'bp', D, {}).probe; ok(n()); ok(n(sets('bp', 3, 60, 8, 3))); ok(!n(sets('bp', 3, 60, 8, 3), sets('bp', 3, 65, 8, 1, 1))) });
test('камера видела кривые повторы: вес и повторы стоят на месте, после чистых растут', () => {
  const day = (ok, x, w) => Load.next(log({}, ...sets(x, 3, w, 12, 2, 3, { ok })), x, D, { lo: 8, hi: 12 }), was = day(undefined, 'bp', 60); ok(was.w > 60); eq(day(11, 'bp', 60).w, was.w); eq(day(6, 'bp', 60).w, 60); ok(day(6, 'bp', 60).why.includes('ровных было 6 из 12'));
  eq(day(6, 'pu', 0).r, 12); eq(day(12, 'pu', 0).r, 13);
});
