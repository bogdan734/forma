const test = require('node:test'), assert = require('node:assert/strict');
const { EX, MOVES, Moves } = require('./load');
const flat = v => typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : [];

test('у каждого упражнения есть движение: кадры, позы без пропусков и ракурс', () => {
  for (const x of Object.keys(EX)) {
    assert.ok(Moves.has(x), `нет движения: ${x} ${EX[x].n}`); const p = Moves.poses(x), n = flat(p.map(({ curl, ...q }) => q));
    assert.equal(p.length, MOVES[x].n, x); assert.ok(n.length > 60 && n.every(v => Number.isFinite(v) && Math.abs(v) < 5), x); assert.ok(flat(Moves.cam(MOVES[x].cam)).every(Number.isFinite), x);
  }
});
test('лишних движений нет, кроме трёх стоек: главный экран, итог, карта мышц', () => assert.deepEqual(Object.keys(MOVES).filter(x => !Object.hasOwn(EX, x)).sort(), ['hero', 'map', 'win']));
test('снаряд виден там, где он есть, и сетка у него целая', () => {
  for (const x of Object.keys(EX)) {
    const k = Moves.kit(x); if (/^(bar|db|kb|mach|cable)/.test(EX[x].g) && EX[x].p !== 'cardio') assert.ok(k, `снаряд не нарисован: ${x} ${EX[x].n}`); if (!k) continue;
    assert.equal(k.frames.length, MOVES[x].n, x); assert.equal(k.quads.length % 4, 0, x); assert.ok(k.quads.every(i => i * 4 < k.st.length), x);
  }
});
