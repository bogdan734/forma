// Рекорды, серия недель, итог тренировки, награды
const Wins = {
  /** Рекорды дня: больше вес, больше повторов на том же весе или выше расчётный максимум. По одному на упражнение. */
  fresh(L, d) {
    const now = L.list('s', d), out = [];
    for (const x of new Set(now.map(s => s.x))) {
      const was = L.before('s', d).filter(s => s.x === x), a = now.filter(s => s.x === x); if (!was.length || !EX[x]) continue;
      const w0 = Math.max(...was.map(s => s.w)), w1 = Math.max(...a.map(s => s.w)); if (w1 > w0 && w0 > 0) { out.push({ x, k: 'w', now: w1, was: w0, r: Math.max(...a.filter(s => s.w === w1).map(s => s.r)) }); continue }
      const r = a.map(s => ({ s, m: Math.max(0, ...was.filter(v => v.w >= s.w).map(v => v.r)) })).filter(v => v.m && v.s.r > v.m).sort((p, q) => q.s.w - p.s.w)[0]; if (r) out.push({ x, k: 'r', now: r.s.r, was: r.m, w: r.s.w });
    }
    return out;
  },
  all(L, d) { return [...new Set(L.list('s').filter(s => s.day <= d).map(s => s.day))].flatMap(day => Wins.fresh(L, day).map(r => ({ ...r, day }))).reverse() },
  /** Лучший подход в каждом упражнении с весом или в подтягиваниях и отжиманиях. */
  best(L, d) {
    const m = {}; for (const s of L.list('s')) if (s.day <= d && EX[s.x]?.r && s.r > 0) { const v = Load.e1(L, s); if (!m[s.x] || v > m[s.x].v) m[s.x] = { x: s.x, v, w: s.w, r: s.r, day: s.day } }
    return Object.values(m).map(b => ({ ...b, max: b.w && EX[b.x].imp === 1 ? Math.round((b.v * EX[b.x].k - EX[b.x].bw * Rules.weight(L, b.day)) / 2.5) * 2.5 : null })).sort((a, b) => a.day < b.day ? 1 : -1);
  },
  tons: a => a.reduce((s, v) => s + v.w * v.r * Math.max(EX[v.x]?.imp || 1, 1) * (EX[v.x]?.side ? 2 : 1), 0) / 1000,
  /** Сколько недель подряд есть хотя бы две тренировки. Поездка и болезнь серию не рвут. */
  streak(L, d) {
    const need = Math.min(+L.prof.days || 3, 2), n = w => L.list('done').filter(e => e.day >= w && e.day < shift(w, 7) && e.day <= d).length; let w = monday(d), k = n(w) >= need ? 1 : 0;
    for (let i = 0; i < 200; i++) { w = shift(w, -7); if (n(w) >= need) { k++; continue } const days = [0, 1, 2, 3, 4, 5, 6].map(j => shift(w, j)); if (days.filter(v => L.ck(v)?.pain === 'other').length > 1 || days.filter(v => Plan.onTrip(L.prof, v)).length > 3) continue; break }
    return { n: k, need, now: n(monday(d)) };
  },
  summary(L, d) {
    const a = L.list('s', d), done = L.list('done', d)[0], sets = {}, groups = {}; for (const s of a) { if (!EX[s.x]) continue; for (const [m, v] of Object.entries(EX[s.x].m)) sets[m] = (sets[m] || 0) + v; const g = groupOf(s.x); if (g) groups[g] = (groups[g] || 0) + 1 }
    const was = done && L.before('done', d).filter(e => e.i === done.i).at(-1), tons = Wins.tons(a), prev = was ? Wins.tons(L.list('s', was.day)) : 0, first = Math.min(...a.map(s => s.at)), last = Math.max(...a.map(s => s.at));
    return { sets: a.length, reps: sum(a.filter(s => !EX[s.x]?.u), 'r'), tons, prev, min: done?.min || (a.length ? Math.round((last - first) / 6e4) + 3 : 0), muscles: sets, groups, fresh: Wins.fresh(L, d), day: d, was: was?.day };
  },
  badges(L, d) {
    const n = L.list('done').filter(e => e.day <= d).length, s = L.list('s').filter(e => e.day <= d), st = Wins.streak(L, d).n, t = Wins.tons(s), kg = Rules.weight(L, d), top = x => Math.max(0, ...s.filter(e => e.x === x).map(e => e.w)), rep = x => Math.max(0, ...s.filter(e => e.x === x).map(e => e.r));
    const away = L.list('done').some(e => e.pl === 'trip' && e.day <= d), row = (a, ok) => { let k = 0; while (k < a && ok(shift(d, -k))) k++; return k };
    return [['Первая тренировка', n, 1], ['10 тренировок', n, 10], ['50 тренировок', n, 50], ['100 тренировок', n, 100], ['4 недели подряд', st, 4], ['12 недель подряд', st, 12], ['Поднято 10 тонн', t, 10], ['Поднято 100 тонн', t, 100], ['20 отжиманий', rep('pu'), 20], ['Первое подтягивание', Math.max(rep('pull'), rep('chin')), 1], ...(L.prof.hide ? [] : [['Жим своего веса', top('bp'), kg], ['Присед своего веса', top('sq'), kg]]), ['Тренировка в поездке', away ? 1 : 0, 1], ['Неделя сна от 7 часов', row(7, v => L.slept(v) >= 7), 7]].map(([name, v, need]) => ({ name, part: clamp(v / need, 0, 1), got: v >= need, v, need }));
  },
};
