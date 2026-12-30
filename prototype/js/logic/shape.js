// Какой должна быть модель: размеры человека по фото, ленте или росту и весу, а ещё мышцы, жир и рельеф.
// Это только картинка. Ни подходы, ни калории от неё не зависят, вслух телосложение не называем.
const Shape = {
  /** Линии на снимках: что и где меряем. */
  LINES: { front: { sh: 'Плечи', wa: 'Талия', hi: 'Таз', ne: 'Шея', ch: 'Грудь', ar: 'Рука', fo: 'Предплечье', th: 'Бедро', ca: 'Голень' }, side: { ch: 'Грудь', wa: 'Живот', hi: 'Таз' }, back: { sh: 'Плечи', wa: 'Талия', hi: 'Таз' } }, MAIN: ['sh', 'wa', 'hi'],
  TAPE: { waist: 'wa.g', neck: 'ne.g', hip: 'hi.g', chest: 'ch.g', arm: 'ar.g', thigh: 'th.g' },
  /** Длина линии на снимке в долях роста. */
  part: (l, f) => Array.isArray(l) && l[1] > l[0] && f.bot > f.top ? (l[1] - l[0]) * f.asp / (f.bot - f.top) : 0,
  /** То же для линии k снимка side, но 0, если таких размеров у людей не бывает: линия стоит не там. */
  seen(f, side, k) { const v = Shape.part(f[k], f), [lo, hi] = CFG.figure.sane[k + (side === 'side' ? '.d' : '.w')]; return v > lo && v < hi ? v : 0 },
  /** Линии → разметка снимка, без размеров, которых у людей не бывает. lines: код → [высота, левый край, правый край]. */
  place({ top, bot, lines }, side, asp) {
    const m = { top, bot }; for (const k in lines) { const [y, ...x] = lines[k]; if (Shape.seen({ ...m, asp, [k]: x }, side, k)) { m[k] = x; m['y' + k] = y } } return m;
  },
  /** Размеры по снимкам одного дня. Без плеч, талии и таза спереди снимку не верим; g значит, что линии ещё не ставили. */
  photo(b) {
    const r = {}, take = (f, side) => { if (f && !f.g) for (const k in Shape.LINES[side]) { const v = Shape.seen(f, side, k); if (v) r[k + (side === 'side' ? '.d' : '.w')] = v } };
    take(b.front, 'front'); if (!Shape.MAIN.every(k => r[k + '.w'])) return null; take(b.side, 'side'); return r;
  },
  /** Чего не мерили, прикидываем по росту, весу, полу, возрасту и опыту. */
  guess(L, d) {
    const P = L.prof, F = CFG.figure, b = clamp(Rules.weight(L, d) / (P.cm / 100) ** 2, 15, 50) - 25, age = F.age * (clamp(P.age, 18, 75) - 45), t = F.lvl[P.lvl] || 0;
    return Object.fromEntries(Object.entries(F.guess[P.sex]).map(([k, [a, c]]) => [k, a + c * b + (k === 'wa.g' ? age : 0) + (F.fit[k.slice(0, 2)] || 0) * t]));
  },
  /** Процент жира для вида модели. Точнее всего лента с шеей, потом талия к росту, потом только рост и вес. */
  fat(L, d, want, tape) {
    const P = L.prof, exact = tape && Body.fat(P, tape); if (exact) return exact.v; const f = P.sex === 'f' ? 1 : 0, waist = want['wa.g'] || (want['wa.d'] ? Body.girth(want['wa.w'], want['wa.d']) : want['wa.w'] * CFG.figure.round), bmi = Rules.weight(L, d) / (P.cm / 100) ** 2, byMass = 1.2 * bmi + .23 * P.age - (f ? 5.4 : 16.2), byWaist = waist ? 64 - 20 / waist + 12 * f : byMass;
    return clamp((byMass + byWaist) / 2 - (CFG.figure.lvl[P.lvl] || 0), 5, 55);
  },
  /** Какие снимки и замеры брать на день d. Если одно старше другого больше чем на photoDays, берём только свежее. */
  sources(L, d) {
    const days = CFG.figure.photoDays; let b = L.list('b').filter(e => e.day <= d && Shape.photo(e)).at(-1), m = L.list('m').filter(e => e.day <= d && e.waist).at(-1); if (b && m) { if (gap(b.day, m.day) > days) b = null; else if (gap(m.day, b.day) > days) m = null } return { b, m };
  },
  /** want: размер → [доля роста, вес], base: мышцы, жир и рельеф, src: откуда взято, day: день замера. */
  of(L, d) {
    const P = L.prof, F = CFG.figure; if (P.figure === 'sport' || P.hide) return { src: 'sport', want: {}, base: F.sport[P.sex] };
    const { b, m } = Shape.sources(L, d), got = { ...(b && Shape.photo(b)) }, line = (T, v) => { const i = T.findIndex(p => v < p[0]); if (i < 1) return i ? T.at(-1)[1] : T[0][1]; const [p, q] = [T[i - 1], T[i]]; return p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0]) }; if (m) for (const [k, n] of Object.entries(Shape.TAPE)) if (m[k]) got[n] = m[k] / P.cm;
    const want = Object.fromEntries(Object.entries(got).map(([k, v]) => [k, [v, F.trust[k] || 1]])); for (const [k, v] of Object.entries(Shape.guess(L, d))) if (!Object.keys(got).some(n => n.slice(0, 2) === k.slice(0, 2))) want[k] = [v, F.guessTrust];
    const fat = Shape.fat(L, d, got, m), lean = Rules.weight(L, d) * (1 - fat / 100) / (P.cm / 100) ** 2, mus = Math.min(line(F.mus[P.sex], lean), F.musMax[P.lvl] || .75), soft = line(F.fat[P.sex], fat), seen = b?.front.rel, relief = seen >= 0 ? seen / 3 : line(F.relief[P.sex], fat) * (.5 + mus / 2);
    return { src: b ? 'photo' : m ? 'tape' : 'guess', day: (b || m)?.day, got: Object.keys(got), want, base: { mus, fat: soft, relief, face: clamp((soft - .45) * 1.2, -.5, .9), chin: Math.max(0, soft - .75) * 2.5, tone: relief, pecs: relief * .4, lats: relief * .4, delt: relief * .4, biceps: relief * .4, quad: relief * .4, calfm: relief * .4 } };
  },
  /** Дни, когда человек мерился или снимался: по ним видно, как менялась фигура. */
  days: L => [...new Set([...L.list('b').filter(Shape.photo), ...L.list('m').filter(e => e.waist)].map(e => e.day))].sort(),
};
