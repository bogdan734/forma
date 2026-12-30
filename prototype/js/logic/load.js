// Вес и повторы. Сила хранится по движению (присед, жим, тяга), поэтому зал, дом и поездка считаются от одного числа
const GYM = { bar: 1, mach: 1, bench: 1, db: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, ...Array.from({ length: 20 }, (_, i) => 12 + i * 2)], dbn: 2, kb: CFG.kettles, band: [1, 2, 3], pull: 1, dip: 1, chair: 1, table: 1, rope: 1 };
const Load = {
  /** Каким снарядом делать упражнение при таком наборе: код снаряда, '' если ничего не нужно, null если нечем. */
  tool(x, g) {
    const has = t => t === 'db' ? g.db?.length && g.dbn !== 1 : t === 'db1' ? g.db?.length : ['kb', 'band'].includes(t) ? g[t]?.length : t === 'bot' ? true : g[t];
    for (const v of EX[x].g.split(',')) { const parts = v ? v.split('+') : []; if (parts.every(has)) return parts.find(t => ['bar', 'mach', 'db', 'db1', 'kb', 'band', 'pack', 'bot'].includes(t) && !(t === 'band' && EX[x].g.includes('pull'))) || '' }
    return null;
  },
  /** Какие веса есть для упражнения, по возрастанию. own: вес из записей, который тоже считаем доступным. */
  opts(x, tool, g, own = 0) {
    const inc = EX[x].inc, seq = (a, b, s) => Array.from({ length: Math.floor((b - a) / s + .001) + 1 }, (_, i) => a + i * s);
    const o = tool === 'bar' ? seq(g.barMin || 20, 300, 2.5) : tool === 'mach' ? seq(inc || 5, 300, inc || 5) : tool === 'db' || tool === 'db1' ? g.db : tool === 'kb' ? g.kb : tool === 'band' ? g.band.map(b => CFG.bands[b]) : tool === 'pack' ? seq(2, 15, 1) : tool === 'bot' ? CFG.bottles : [];
    return [...new Set(own && o.length ? [...o, own] : o)].sort((a, b) => a - b);
  },
  total(x, w, kg) { const e = EX[x]; return e.bw * kg + w * Math.max(e.imp, w ? 1 : 0) },
  /** Для силы жир не считаем полностью. */
  lean(L, d) { const kg = Rules.weight(L, d), at = CFG.power.bmiLean * (L.prof.cm / 100) ** 2; return kg > at ? at + (kg - at) * CFG.power.bmiRest : kg },
  easy(L, s) { return s.e || Rules.state(L, s.day)?.mode === 'easy' },
  e1(L, s) { const e = EX[s.x], C = CFG.load; return Load.total(s.x, s.w, Rules.weight(L, s.day)) * (1 + Math.min(s.r + (s.q ?? 2), C.repsCap) / C.epley) / e.k },
  /** Сколько повторов получится с весом w, если оставить rir в запасе. */
  reps(L, x, w, d, rir, S = Load.strength(L, EX[x].r, d)) { const t = Load.total(x, w, Rules.weight(L, d)); return t > 0 ? CFG.load.epley * (S.v * EX[x].k / t - 1) - rir : 99 },
  /** Лучший вес из доступных под нужные повторы: считаем полный, берём долю share. */
  pick(L, x, d, { g, tool, lo, hi, rir, share = 1, S = Load.strength(L, EX[x].r, d) }) {
    const o = Load.opts(x, tool, g), at = w => Load.reps(L, x, w, d, rir, S), C = CFG.load; if (!o.length) return { w: 0, r: at(0) * C.first.own * share };
    // Долю берём от всего груза вместе с телом: в приседе своё тело тяжелее штанги, и доля только от штанги вышла бы опасной
    const full = (S.v * EX[x].k / (1 + (lo + rir) / C.epley) * C.first[S.from] * share - EX[x].bw * Rules.weight(L, d)) / Math.max(EX[x].imp, 1), w = o.filter(v => v <= full + .001).at(-1) ?? o[0]; return { w, r: at(w), top: w === o.at(-1) };
  },
  /** Ближайший вес снизу. Если шаг снаряда слишком крупный, берём ближайший, но не больше прежнего. */
  down(o, to, top) { const c = o.filter(w => w <= to + .001).at(-1); return c >= top * .75 ? c : o.filter(w => w <= top).reduce((a, b) => Math.abs(b - to) < Math.abs(a - to) ? b : a, top) },
  /** Что делать сегодня: вес, повторы и почему. */
  next(L, x, d, { mode = 'full', g = GYM, lo = EX[x].lo, hi = EX[x].hi, rir = 2, soft = false } = {}) {
    const e = EX[x], C = CFG.load, tool = Load.tool(x, g) ?? '', name = e.n, num = v => String(Math.round(v * 100) / 100).replace('.', ','), max = Math.max(hi, e.u ? hi : C.max);
    const all = L.before('s', d).filter(s => s.x === x), base = all.filter(s => !Load.easy(L, s)), src = base.length ? base : all, last = src.at(-1)?.day;
    if (!last) {
      if (e.u || !e.r) return { w: 0, r: e.u === 'm' ? Math.max(e.lo, 10) : e.lo, tool, first: true, probe: !e.u, why: e.u ? 'Первый раз: остановись, пока техника ровная' : 'Первый раз: остановись за 2–3 повтора до предела' };
      const S = Load.strength(L, e.r, d), p = Load.pick(L, x, d, { g, tool, lo, hi, rir, S, share: soft || mode === 'easy' ? C.soft : 1 }), r = clamp(Math.floor(p.r), 1, p.w && !p.top ? hi : max), from = Load.source(S, x, d);
      const spare = `${rir} ${rir > 4 ? 'повторов' : 'повтора'} в запасе`; return { w: p.w, r, tool, first: true, probe: true, from: S.from, why: `${from}. ${p.r > max ? 'Опускайся три секунды и оставь' : 'Должно остаться'} ${spare}` };
    }
    // Рабочий вес: самый тяжёлый из тех, что дались. Пока запас везде большой, вес ещё подбираем
    const a = src.filter(s => s.day === last), done = a.filter(s => s.r >= lo * C.part), top = done.length ? Math.max(...done.map(s => s.w)) : Math.min(...a.map(s => s.w)), probe = !e.u && src.every(s => (s.q ?? 2) >= 3), b = a.filter(s => s.w === top), o = Load.opts(x, tool, g, 0), away = gap(all.at(-1).day, d), rough = b.find(s => s.ok < s.r * C.clean), neat = rough && `Сначала чисто: ровных было ${rough.ok} из ${rough.r}`;
    if (!o.length || !top) {
      let r = Math.max(...a.map(s => s.r)), why = 'На один больше, чем в прошлый раз'; const up = e.u === 's' ? 5 : e.u === 'm' ? 2 : 1;
      if (away > 14) { r = Math.max(1, Math.floor(r * Load.gapShare(away))); why = 'Был перерыв: начинаем легче' }
      else if (mode === 'easy') { r = Math.max(1, r - 2 * up); why = 'Сегодня легче' }
      else if (rough) why = neat + ', повторов столько же'
      else if (r >= max) { r = max; why = 'Повторов уже достаточно: опускайся три секунды' } else { r += up; if (e.u) why = 'Чуть дольше, чем в прошлый раз' }
      return { w: 0, r: clamp(r, 1, max), tool, probe, why, last: { w: top, r: b[0].r, day: last } };
    }
    let w = top, r = clamp(Math.min(...b.map(s => s.r)) + 1, lo, hi), why = 'Как в прошлый раз, добавь повтор'; const least = Math.min(...b.map(s => s.r));
    if (b.length > 1 && b.every(s => s.r >= hi && s.q >= 1)) {
      const back = mode === 'full' && e.r && Load.returning(L, e.r, d), up = o.find(v => v >= top + e.inc * (back ? 2 : 1) - .001) ?? o.find(v => v > top), can = up && 1 + (least + Math.min(...b.map(s => s.q))) / C.epley, will = up && C.epley * (Load.total(x, top, Rules.weight(L, d)) * can / Load.total(x, up, Rules.weight(L, d)) - 1);
      if (mode !== 'full') { r = hi; why = 'Вес готов расти, но не сегодня' }
      else if (rough) { r = hi; why = neat + ', вес тот же' }
      else if (up && will >= lo * C.few) { w = up; r = clamp(Math.floor(will), Math.ceil(lo * C.few), lo); why = back ? `Возвращаешь прежнее: +${num(up - top)} кг` : `Прошлый раз получился с запасом: +${num(up - top)} кг` }
      else { r = Math.min(least + 1, max); why = up ? `Следующий вес, ${num(up)} кг, пока велик: добавляем повторы` : least >= hi + 4 ? 'Тяжелее снаряда нет: опускай три секунды' : 'Тяжелее снаряда нет: добавляем повторы' }
    } else if (b.filter(s => s.r < lo).length > 1) { w = Load.down(o, top * C.fail, top); r = lo; why = w < top ? 'Прошлый раз был тяжёлым: вес чуть ниже' : 'Прошлый раз был тяжёлым: вес тот же, не спеши' }
    if (away > 14) {
      // Движение могли тренировать другим упражнением, тогда сила почти не ушла
      const other = e.r && L.before('s', d).some(s => EX[s.x]?.r === e.r && s.x !== x && gap(s.day, d) <= 14), k = other ? C.kept : Load.gapShare(away); w = Load.down(o, top * k, top); r = lo;
      why = other ? `«${name}» давно не было, но движение ты тренировал: ${w < top ? 'чуть легче' : 'вес прежний'}` : `Был перерыв: начинаем ${w < top ? `на ${Math.round((1 - k) * 100)}% легче` : 'с прежним весом и меньшим числом повторов'}`;
    } else if (mode === 'easy') { w = Load.down(o, top * C.easy, top); r = lo; why = w < top ? 'Лёгкий день: минус 10%' : 'Лёгкий день: вес тот же, повторов меньше' }
    // Место другое, и такого веса здесь нет
    if (!o.some(v => Math.abs(v - w) < .001) && !(tool === 'bar' && w < o[0])) {
      const c = o.filter(v => v <= w).at(-1) ?? o[0], S = Load.strength(L, e.r, d), can = Load.reps(L, x, c, d, rir, S);
      r = clamp(Math.floor(can), 1, max); why = c < w ? `Здесь нет ${num(w)} кг: берём ${num(c)} и ${can > max ? 'опускаем три секунды' : 'делаем больше повторов'}` : `Самый лёгкий вес здесь ${num(c)} кг`; w = c;
    }
    return { w, r, tool, probe, why, last: { w: top, r: least, day: last } };
  },
  /** Совет на следующий подход по только что сделанному. e: упражнение из плана, last: последний подход. */
  live(L, e, last, g) {
    const x = EX[e.x], C = CFG.load, o = Load.opts(e.x, e.tool, g, last.w), hard = last.q === 0 || last.r < e.lo * C.part; if (x.u || !hard && (last.q < 3 || last.r < e.lo)) return null;
    // Пока вес подбираем, считаем его от силы в этом подходе, потом идём малыми шагами. «5 и больше» обычно значит ещё больше
    const by = e.probe && last.w ? Load.pick(L, e.x, last.day, { g, tool: e.tool, lo: e.lo, rir: e.rir, S: { v: Load.e1(L, { ...last, q: last.q > 3 ? last.q + C.open : last.q }), from: 'set' } }).w : last.w * (hard ? .95 : 1.05);
    if (hard) { const w = o.length ? Load.down(o, Math.min(by, last.w * .95), last.w) : 0; return w < last.w ? { w, r: e.lo, say: 'Было на пределе: следующий подход легче' } : { w: last.w, r: Math.max(1, last.r - 2), say: 'Было на пределе: сделай на пару повторов меньше' } }
    const w = o.find(v => v >= clamp(by, last.w + x.inc, Math.max(last.w * C.jump, last.w + x.inc)) - .001);
    return w && w <= last.w * 1.35 + 1 ? { w, r: e.lo, say: e.probe ? 'Подбираем вес: следующий подход тяжелее' : 'Запас большой: следующий подход тяжелее' } : { w: last.w, r: last.r + 2, say: 'Запас большой: добавь пару повторов' };
  },
};
