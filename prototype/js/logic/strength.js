// Сила в движении на сегодня. Чем ближе источник к делу, тем он важнее: свои записи, веса до перерыва, тест из анкеты, таблица
Object.assign(Load, {
  gapShare(days) { return CFG.load.breaks.find(b => days <= b[0])[1] },
  /** Человек такого же пола, возраста, сложения и опыта. */
  table(L, r, d, lvl = L.prof.lvl) { const p = L.prof, P = CFG.power; return P[p.sex][r] * Load.lean(L, d) * P.lvl[lvl] * Math.max(P.ageMin, 1 - Math.max(0, p.age - P.ageFrom) * P.ageLoss) },
  /** Что осталось от подхода s за перерыв: часть веса снаряда, а без него часть повторов. Слабее человека, который не тренировался, перерыв не делает. */
  kept(L, r, d, s, days) { const k = Load.gapShare(days); return Math.max(Load.e1(L, { ...s, w: s.w * k, r: s.w ? s.r : s.r * k }), Math.min(Load.e1(L, s) * CFG.load.raw, Load.table(L, r, d, 'new'))) },
  /** Подходы этого движения: now после последнего долгого перерыва, old до него. */
  sets(L, r, d) {
    const all = L.before('s', d).filter(s => EX[s.x]?.r === r && s.r > 0 && Load.total(s.x, s.w, 1) > 0), days = [...new Set(all.map(s => s.day))], from = days[Math.max(0, days.findLastIndex((x, i) => i && gap(days[i - 1], x) > CFG.load.long))];
    return { now: all.filter(s => s.day >= from), old: all.filter(s => s.day < from) };
  },
  /** По своим записям: лучший подход последних тренировок. */
  own(L, r, d) {
    const C = CFG.load, all = Load.sets(L, r, d).now.filter(s => gap(s.day, d) <= C.memory), good = all.filter(s => !Load.easy(L, s)), src = good.length ? good : all; if (!src.length) return null;
    const days = [...new Set(src.map(s => s.day))].slice(-C.sessions), best = src.filter(s => days.includes(s.day)).map(s => ({ s, v: Load.e1(L, s) })).reduce((a, b) => b.v > a.v ? b : a);
    return { v: Load.kept(L, r, d, best.s, gap(all.at(-1).day, d)), from: 'log', by: best.s };
  },
  /** Веса, которые человек назвал сам: prof.past = { упражнение: [кг, повторы, когда это было] }. */
  before(L, r, d) { return Object.entries(L.prof.past || {}).filter(([x]) => EX[x]?.r === r).map(([x, [w, n, day]]) => ({ by: { x, w, r: n, day }, v: Load.e1(L, { x, w, r: n, day: d }) })) },
  /** Прикидка, пока в этом движении нет записей. */
  guess(L, r, d) {
    const C = CFG.load, was = Load.before(L, r, d).map(b => ({ ...b, v: Load.kept(L, r, d, { ...b.by, day: d }, gap(b.by.day, d)), from: 'past' })); if (was.length) return was.reduce((a, b) => b.v > a.v ? b : a);
    const p = L.prof, test = (n, x) => n === undefined || n === null || n === '' ? null : Load.total(x, 0, Rules.weight(L, d)) * (n > 0 ? 1 + Math.min(+n, C.repsCap) / C.epley : .85) / EX[x].k, push = test(p.cal?.push, 'pu'), pull = test(p.cal?.pull, 'pull');
    if (r === 'push' && push) return { v: push, from: 'test' }; if (r === 'vpull' && pull) return { v: pull, from: 'test' };
    // Остальные движения сдвигаем наполовину в сторону теста
    const known = [push && push / Load.table(L, 'push', d), pull && pull / Load.table(L, 'vpull', d)].filter(Boolean), f = known.length ? Math.sqrt(clamp(avg(known), .5, 2)) : 1;
    return { v: Load.table(L, r, d) * f, from: known.length ? 'test' : 'table' };
  },
  /** Насколько человек сильнее или слабее наших прикидок, судя по движениям с записями. Другим движениям достаётся половина поправки. */
  tuned(L, d) {
    const a = Object.keys(CFG.power.m).map(r => ({ o: Load.own(L, r, d), r })).filter(v => v.o).map(({ o, r }) => ({ q: o.by.q ?? 2, k: Math.log(o.v / Load.guess(L, r, d).v) }));
    // «Мог ещё три и больше» говорит только, что человек не слабее
    const k = a.filter(v => v.k > 0 || v.q < 3).map(v => v.k); return k.length ? Math.sqrt(clamp(Math.exp(avg(k)), .5, 2)) : 1;
  },
  strength(L, r, d) {
    const memo = L.power ??= {}; return memo[r + d] ??= Load.own(L, r, d) || (g => { const k = Load.tuned(L, d); return { ...g, v: g.v * k, tuned: Math.abs(k - 1) > .03 } })(Load.guess(L, r, d));
  },
  /** Раньше поднимал заметно больше: после перерыва вес возвращается быстрее, чем растёт новый. */
  returning(L, r, d) { return Math.max(0, ...Load.sets(L, r, d).old.map(s => Load.e1(L, s)), ...Load.before(L, r, d).map(b => b.v)) * CFG.load.near > Load.own(L, r, d).v },
  /** Первые тренировки после долгого перерыва: мышцы отвыкли, подходов меньше. */
  rusty(L, d) {
    const days = [...new Set([...Object.values(L.prof.past || {}).map(p => p[2]), ...L.before('s', d).map(s => s.day), d])].sort(), i = days.findLastIndex((x, k) => k && gap(days[k - 1], x) > CFG.load.long);
    return i > 0 && days.length - 1 - i < CFG.load.rusty;
  },
  /** Откуда взялся первый вес, словами. */
  source(S, x, d) {
    const by = S.by, plus = S.tuned ? ' и твоим первым подходам' : '', what = by && `${by.w ? ` ${n2(by.w)} кг` : ''} × ${by.r}`;
    if (S.from === 'log') return by.x === x ? '' : `Посчитано по «${EX[by.x].n}»${what}`;
    if (S.from === 'past') { const days = gap(by.day, d); return `Раньше ${by.x === x ? 'было' : `«${EX[by.x].n}»`}${what}${days > CFG.load.breaks[0][0] ? `, перерыв ${ago(days)}` : ''}` }
    return S.from === 'test' ? `Посчитано по твоему тесту${plus}` : `Посчитано по ${S.tuned ? 'полу, возрасту, весу' : 'полу, возрасту и весу'}${plus}`;
  },
});
