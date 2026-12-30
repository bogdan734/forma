// Тело: замеры лентой, масштаб фото по росту, вывод о том, что меняется
const Body = {
  /** Процент жира по формуле ВМС США. Только лента: шея, талия, у женщин ещё бёдра. */
  fat(prof, m) {
    const lg = Math.log10, h = prof.cm, w = +m.waist, n = +m.neck, b = +m.hip; if (!w || !n || w <= n || prof.sex === 'f' && !b) return null;
    const v = prof.sex === 'm' ? 495 / (1.0324 - .19077 * lg(w - n) + .15456 * lg(h)) - 450 : 495 / (1.29579 - .35004 * lg(w + b - n) + .221 * lg(h)) - 450, [a, z] = prof.sex === 'm' ? [4, 45] : [10, 55];
    return v < a || v > z ? null : { v: Math.round(v), lo: Math.round(v - CFG.body.fatErr), hi: Math.round(v + CFG.body.fatErr) };
  },
  /** Сантиметров в единице высоты снимка. marks: макушка и пол, доли высоты. */
  scale(marks, cm) { const h = marks.bot - marks.top; return h > .2 ? cm / h : null },
  /** Ширина между двумя точками снимка, см. asp: ширина снимка к высоте. */
  width(line, marks, cm, asp) { const s = Body.scale(marks, cm); return s && line ? Math.abs(line[1] - line[0]) * asp * s : null },
  /** Обхват по ширине спереди и глубине сбоку: сечение близко к эллипсу. */
  girth(front, side) { if (!front || !side) return null; const a = front / 2, b = side / 2; return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) },
  /** Скорость веса, кг в неделю, по всем взвешиваниям за days. */
  trend(L, d, days = 28) {
    const a = L.kgs().filter(e => e.day <= d && gap(e.day, d) < days).map(e => [-gap(e.day, d), e.kg]); if (a.length < 4 || a.at(-1)[0] - a[0][0] < 10) return null;
    const mx = avg(a.map(v => v[0])), my = avg(a.map(v => v[1])); return 7 * a.reduce((s, v) => s + (v[0] - mx) * (v[1] - my), 0) / a.reduce((s, v) => s + (v[0] - mx) ** 2, 0);
  },
  /** На сколько процентов изменилась сила за days: среднее по движениям, где есть записи и тогда, и сейчас. */
  power(L, d, days = 28) {
    const best = (r, a, b) => { const s = L.list('s').filter(e => EX[e.x]?.r === r && e.r > 0 && e.day > shift(d, -a) && e.day <= shift(d, -b) && Load.total(e.x, e.w, 1) > 0 && !Load.easy(L, e)).map(e => Load.e1(L, e)); return s.length ? Math.max(...s) : null };
    const c = Object.keys(CFG.power.m).map(r => [best(r, 14, 0), best(r, days + 14, days - 7)]).filter(v => v[0] && v[1]).map(v => (v[0] / v[1] - 1) * 100); return c.length ? avg(c) : null;
  },
  waist(L, d, days = 28) { const a = L.list('m').filter(e => e.waist && e.day <= d); if (a.length < 2) return null; const now = a.at(-1), was = a.filter(e => gap(e.day, now.day) >= 10 && gap(e.day, d) <= days * 2.5)[0]; return was ? now.waist - was.waist : null },
  /** Что происходит с телом. k: код вывода, t: словами, next: что делать. */
  verdict(L, d) {
    const w = Body.trend(L, d), s = Body.power(L, d), c = Body.waist(L, d), kg = Rules.weight(L, d), goal = Rules.goal(L, d), pct = w === null ? null : w / kg * 100, B = CFG.body, up = s !== null && s > 2, down = s !== null && s < -5;
    const o = (k, t, next) => ({ k, t, next, w, s, c });
    // Числа скрыты: говорим только о силе
    if (L.prof.hide) return s === null ? o('none', 'Пока мало записей', 'Записывай подходы: через две недели появится вывод') : up ? o('strong', 'Сила растёт', 'Продолжай так же') : down ? o('weak', 'Сила просела', 'Проверь сон, отдых и перерывы') : o('ok', 'Держишься ровно', 'Продолжай так же');
    if (w === null && s === null && c === null) return o('none', 'Пока мало записей', 'Взвешивайся хотя бы раз в 3 дня и записывай подходы: через две недели появится вывод');
    if (pct !== null && pct < -B.loseFast) return o('fast', 'Вес уходит слишком быстро', 'Вместе с жиром уходят мышцы. Прибавь 150–200 ккал и держи белок');
    if (down && (pct === null || pct < -.1)) return o('weak', 'Сила падает вместе с весом', 'Проверь сон и белок. Если неделя была тяжёлой, сделай её легче');
    if (c !== null && c <= -B.waistNoise && (pct === null || pct > -.25)) return o('recomp', up ? 'Талия меньше, сила растёт: жир уходит, мышцы прибавляются' : 'Талия уменьшается при том же весе', 'Ничего не меняй, это лучший вариант');
    if (goal === 'gain') { if (pct !== null && pct > B.gainFast) return o('fat', 'Вес растёт быстрее, чем могут расти мышцы', 'Убавь около 150 ккал, иначе лишнее уйдёт в жир'); if (pct !== null && pct > .05) return o('grow', up ? 'Вес и сила растут вместе' : 'Вес растёт в нужном темпе', 'Продолжай так же'); if (up) return o('strong', 'Сила растёт, вес стоит', 'Для массы не хватает еды: добавь 150 ккал') }
    if (goal === 'lose') { if (pct !== null && pct < -.2) return o('lose', s === null || !down ? 'Вес уходит, сила на месте' : 'Вес уходит', 'Хороший темп, продолжай'); if (pct !== null) return o('still', 'Вес почти стоит', 'Если так три недели подряд, предложу снизить калории на 100') }
    if (up) return o('strong', 'Сила растёт', 'Продолжай так же'); if (down) return o('weak', 'Сила просела', 'Проверь сон, еду и перерывы'); return o('ok', 'Держишься ровно', 'Так и должно быть при поддержании');
  },
};
