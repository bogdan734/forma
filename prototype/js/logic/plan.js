// Программа: что делать сегодня этому человеку в этом месте
const PLACE = {
  gym: ['Зал', GYM], home: ['Дом', { chair: 1, pack: 1, slide: 1 }], trip: ['Поездка', { chair: 1, pack: 1, slide: 1 }], out: ['Улица', { pull: 1, dip: 1, chair: 1, table: 1, out: 1 }],
};
// Место в тренировке. p: какие движения, near: те же мышцы другим движением, or: если больше нечем, not: не повторять упражнение другого места
const SLOT = {
  squat: { p: ['squat'], near: ['lunge'], or: ['glute', 'curl'], role: 'main', n: 'Присед' }, leg: { p: ['squat', 'lunge'], or: ['glute', 'hinge'], role: 'main', not: ['squat'], n: 'Ноги' }, lunge: { p: ['lunge'], near: ['squat'], or: ['glute'], role: 'acc', not: ['leg', 'squat'], n: 'Выпады' },
  hinge: { p: ['hinge'], near: ['glute'], far: 1.6, or: ['curl'], role: 'main', n: 'Наклон' }, glute: { p: ['glute'], near: ['hinge'], or: ['hip'], role: 'acc', not: ['hinge'], n: 'Ягодицы' }, ham: { p: ['curl'], near: ['hinge', 'glute'], role: 'acc', not: ['hinge'], n: 'Зад бедра' }, quad: { p: ['quad'], near: ['lunge', 'squat'], role: 'acc', not: ['squat', 'leg'], n: 'Перед бедра' },
  push: { p: ['push'], or: ['chest'], role: 'main', n: 'Жим' }, push2: { p: ['push'], or: ['chest', 'tri'], role: 'acc', not: ['push'], n: 'Второй жим' }, vpush: { p: ['vpush'], or: ['side'], role: 'main', n: 'Жим вверх' }, chest: { p: ['chest'], near: ['push'], role: 'acc', not: ['push', 'push2'], n: 'Грудь' },
  row: { p: ['row'], or: ['vpull', 'rear'], role: 'main', n: 'Тяга к себе' }, row2: { p: ['row'], or: ['vpull', 'rear'], role: 'acc', not: ['row'], n: 'Вторая тяга' }, vpull: { p: ['vpull'], or: ['row', 'rear'], role: 'main', n: 'Тяга сверху' },
  side: { p: ['side'], or: ['rear', 'vpush'], role: 'iso', n: 'Плечи' }, rear: { p: ['rear'], role: 'iso', n: 'Осанка' }, bi: { p: ['bi'], or: ['row'], role: 'iso', n: 'Бицепс' }, tri: { p: ['tri'], role: 'iso', n: 'Трицепс' }, calf: { p: ['calf'], role: 'iso', n: 'Икры' }, hip: { p: ['hip'], or: ['glute'], role: 'iso', n: 'Бок бедра' },
  core: { ids: ['hlr', 'pl', 'bug', 'lgr'], or: ['core'], role: 'core', n: 'Корпус' }, core2: { ids: ['plf', 'spl', 'car', 'bd'], or: ['core'], role: 'core', not: ['core'], n: 'Корпус' }, core3: { ids: ['lgr', 'crn', 'bug', 'pl'], or: ['core'], role: 'core', not: ['core'], n: 'Корпус' },
  bal: { p: ['balance'], role: 'core', n: 'Баланс' },
};
// Порядок в списке это важность: при нехватке времени последние уходят первыми
const SPLIT = {
  2: [['Всё тело А', ['squat', 'push', 'row', 'ham', 'core', 'side', 'bi']], ['Всё тело Б', ['hinge', 'vpull', 'push2', 'lunge', 'vpush', 'core2', 'tri']]],
  3: [['Всё тело А', ['squat', 'push', 'row', 'ham', 'core', 'calf', 'side']], ['Всё тело Б', ['hinge', 'vpull', 'push2', 'vpush', 'lunge', 'core2', 'bi']], ['Всё тело В', ['leg', 'push', 'row2', 'glute', 'core3', 'side', 'tri']]],
  4: [['Верх А', ['push', 'row', 'vpush', 'vpull', 'chest', 'bi', 'tri']], ['Низ А', ['squat', 'ham', 'lunge', 'core', 'calf', 'glute']], ['Верх Б', ['vpull', 'push2', 'row2', 'chest', 'side', 'tri', 'bi']], ['Низ Б', ['hinge', 'leg', 'glute', 'core2', 'calf', 'quad']]],
  5: [['Верх', ['push', 'row', 'vpush', 'vpull', 'bi', 'tri']], ['Низ', ['squat', 'ham', 'glute', 'core', 'calf']], ['Жимы', ['push2', 'vpush', 'chest', 'side', 'tri']], ['Тяги', ['vpull', 'row2', 'rear', 'bi', 'core2']], ['Ноги', ['hinge', 'leg', 'quad', 'calf', 'core3']]],
  6: [['Жимы А', ['push', 'vpush', 'chest', 'side', 'tri']], ['Тяги А', ['row', 'vpull', 'rear', 'bi', 'core']], ['Ноги А', ['squat', 'ham', 'glute', 'calf', 'core2']], ['Жимы Б', ['push2', 'vpush', 'chest', 'side', 'tri']], ['Тяги Б', ['vpull', 'row2', 'rear', 'bi', 'core3']], ['Ноги Б', ['hinge', 'leg', 'quad', 'calf', 'core']]],
};
const FOCUS = { chest: ['push2', 'chest'], back: ['row2', 'vpull'], shoulders: ['side', 'rear'], arms: ['bi', 'tri'], legs: ['quad', 'lunge'], glutes: ['glute', 'hip'], core: ['core2', 'core3'], calves: ['calf'] };
const groupOf = x => { const m = Object.entries(EX[x].m).sort((a, b) => b[1] - a[1])[0]?.[0]; return Object.keys(GROUP).find(g => GROUP[g][1].includes(m)) };

const Plan = {
  /** Набор снарядов в месте. Старая анкета с одним полем eq тоже читается. */
  gear(prof, pl) {
    if (pl === 'gym') return { ...GYM, ...(prof.gear?.gym?.barMin ? { barMin: +prof.gear.gym.barMin } : {}) };
    const own = prof.gear?.[pl], g = own ? { ...(pl === 'out' ? PLACE.out[1] : {}), ...own } : { ...PLACE[pl][1] }; if (!own && prof.eq === 'd' && pl === 'home') { g.db = GYM.db.filter(v => v % 2 === 0 && v <= 24); g.dbn = 2 }
    const nums = a => Array.isArray(a) ? a.map(Number).filter(v => v > 0).sort((x, y) => x - y) : []; for (const k of ['db', 'kb', 'band']) g[k] = nums(g[k]); return g;
  },
  main: prof => PLACE[prof.main] ? prof.main : prof.eq === 'd' || prof.eq === 'b' ? 'home' : 'gym',
  onTrip: (prof, d) => !!(prof.trip?.from && prof.trip.from <= d && (!prof.trip.to || d <= prof.trip.to)),
  /** Где человек сегодня: выбор на день, потом поездка, потом обычное место. */
  place(L, d) { const w = L.plan(d).pl, t = PLACE[w] ? w : Plan.onTrip(L.prof, d) ? 'trip' : Plan.main(L.prof); return { t, n: PLACE[t][0], g: Plan.gear(L.prof, t), why: PLACE[w] ? 'day' : t === 'trip' ? 'trip' : 'main' } },
  split: prof => SPLIT[clamp(+prof.days || 3, 2, 6)],
  mins(L, d, t) { const p = L.prof; return clamp(+(L.plan(d).mins || (t !== Plan.main(p) && p.gear?.[t]?.mins) || p.mins || CFG.time.mins), 15, 120) },
  ok(x, lim) { const e = EX[x]; return !e.hit.some(h => lim.hit.has(h)) && !e.tag.some(t => lim.tag.has(t)) },
  /** Диапазон повторов: базовый у упражнения, цель и возраст его сдвигают. */
  range(x, prof, tool, role) {
    const e = EX[x]; if (e.u) return [e.lo, e.hi]; if (prof.age >= CFG.age.old || prof.goal === 'health') return [Math.max(e.lo, 8), Math.max(e.hi, 12)];
    return prof.goal === 'power' && role === 'main' && (tool === 'bar' || tool === 'mach') ? [3, 6] : [e.lo, e.hi];
  },
  rir(prof, lim) { return lim.soft ? CFG.rir.soft : lim.old ? CFG.rir.old : CFG.rir[prof.lvl] },
  /** Насколько упражнение подходит человеку сегодня. */
  score(L, x, d, { sl, g, lim, mode, bmi }) {
    const e = EX[x], P = L.prof, C = CFG.pick, role = SLOT[sl].role === 'main' ? 'main' : 'acc', tool = Load.tool(x, g), [lo, hi] = Plan.range(x, P, tool, SLOT[sl].role), n = Load.next(L, x, d, { mode, g, lo, hi, rir: Plan.rir(P, lim), soft: lim.soft });
    const hold = e.u || !e.r, fit = hold ? C.hold[role === 'main' ? 'main' : 'other'] : C.reps.find(v => n.r <= v[0])[1];
    let s = fit * C.fit + e.e * C.best - C.skill[P.lvl][e.sk - 1]; const used = L.before('s', d).filter(v => v.x === x && gap(v.day, d) <= 120);
    if (used.length) { const stale = role === 'acc' && gap(used[0].day, d) > C.staleDays; s += stale ? -C.stale : C.keep[role] }
    if ((lim.old || bmi >= CFG.bmiHeavy) && e.tag.includes('easy')) s += C.easy; if ((lim.old || bmi >= CFG.bmiHeavy || P.lvl === 'new') && e.tag.includes('bal')) s -= P.lvl === 'new' && !lim.old ? C.bal : C.easy;
    if (P.focus?.includes(groupOf(x))) s += C.focus; if (tool === 'pack' || tool === 'bot') s -= C.fuss; if (P.goal === 'power' && e.tag.includes('heavy')) s += C.heavy;
    return { x, s, n, tool, lo, hi };
  },
  /** Кандидаты на место, лучшие первыми. */
  cands(L, d, sl, c) {
    const S = SLOT[sl], avoid = L.prof.avoid || [], all = f => Object.keys(EX).filter(x => f(x) && !avoid.includes(x) && Plan.ok(x, c.lim) && Load.tool(x, c.g) !== null);
    const rank = (ids, less = 0) => ids.map(x => { const v = Plan.score(L, x, d, { ...c, sl }); return { ...v, s: v.s - less } }), of = p => all(x => EX[x].p === p), sort = a => a.sort((a, b) => b.s - a.s);
    const out = sort([...rank(S.ids ? all(x => S.ids.includes(x)) : S.p.flatMap(of)), ...rank((S.near || []).flatMap(of), S.far || CFG.pick.near)]);
    for (const p of S.or || []) { if (out.some(v => v.n.r >= 3)) break; const more = sort(rank(of(p).filter(x => !out.some(v => v.x === x)))), ok = v => v.n.r >= 3; out.splice(0, out.length, ...more.filter(ok), ...out, ...more.filter(v => !ok(v))) }
    return out;
  },
  sec(e) { const t = CFG.time, x = EX[e.x], one = x.u === 's' ? e.r : t.set; return e.sets * (one * (x.side ? t.side : 1) + e.rest) + t.move },
  time(ex, warm) { return warm + ex.reduce((s, e) => s + Plan.sec(e), 0) / 60 },
  day(L, d) {
    const p = L.prof, T = Plan.split(p), done = L.list('done', d)[0], last = L.before('done', d).at(-1), i = done ? done.i % T.length : last ? (last.i + 1) % T.length : 0;
    const place = Plan.place(L, d), lim = Rules.limits(L, d, place), st = Rules.state(L, d), tired = Rules.tired(L, d), mode = st?.mode || 'full', mins = Plan.mins(L, d, place.t), out = { i, name: T[i][0], place, mode, tired, done, mins, lim, ex: [], warm: [], pairs: false };
    if (lim.lock || mode === 'stop') return { ...out, time: 0 };
    const c = { g: place.g, lim, mode, bmi: Rules.bmi(L, d) }, swap = L.plan(d).m || {}, focus = (p.focus || []).filter(f => FOCUS[f]).slice(0, CFG.focusMax), base = T[i][1], memo = {}, cands = sl => memo[sl] ??= Plan.cands(L, d, sl, c);
    // Фокус поднимает свои упражнения сразу за базовыми, если они подходят этому дню
    const near = { push2: ['push', 'vpush'], chest: ['push', 'push2', 'vpush'], row2: ['row', 'vpull'], vpull: ['row'], side: ['vpush', 'push', 'push2'], rear: ['row', 'row2', 'vpull'], bi: ['row', 'vpull', 'push'], tri: ['push', 'vpush', 'push2', 'row'], quad: ['squat', 'leg', 'hinge'], lunge: ['squat', 'leg', 'hinge'], glute: ['squat', 'hinge', 'leg'], hip: ['squat', 'hinge', 'leg'], core2: ['core', 'core3'], core3: ['core', 'core2'], calf: ['squat', 'hinge', 'leg'] };
    // Лишнее упражнение только там, где на эту группу ничего своего нет, и не чаще, чем позволяет опыт
    const lacks = (f, b) => !FOCUS[f].some(s => b.includes(s)) && FOCUS[f].find(s => near[s]?.some(q => b.includes(q))), extra = focus.filter(f => lacks(f, base) && T.slice(0, i).filter(t => lacks(f, t[1])).length < CFG.focusDays[p.lvl]).map(f => lacks(f, base)), boost = focus.flatMap(f => FOCUS[f]), slots = [...new Set([...base.slice(0, 3), ...(lim.old ? ['bal'] : []), ...focus.flatMap(f => FOCUS[f]).filter(s => base.includes(s)), ...extra, ...base.slice(3)])], used = [];
    const N = CFG.sets[p.lvl], rusty = out.rusty = Load.rusty(L, d), less = (mode === 'mid' || mode === 'easy' || tired || rusty ? 1 : 0) + (lim.soft ? 1 : 0), small = ['keep', 'health'].includes(p.goal) || lim.old ? 1 : 0;
    const spare = ['row', 'vpull', 'squat', 'hinge', 'glute', 'ham', 'core', 'core2', 'calf', 'rear'];
    for (const sl of [...slots, ...spare]) {
      // Если боль или снаряды опустошили день, добираем до четырёх упражнений из других дней
      if (out.ex.length >= CFG.exMax[p.lvl] || out.ex.some(e => e.sl === sl) || !slots.includes(sl) && out.ex.length >= 4) continue; if (!slots.includes(sl)) out.filled = true;
      const S = SLOT[sl], all = cands(sl).filter(v => !used.includes(v.x)), twin = (S.not || []).filter(k => !base.includes(k)).map(k => cands(k)[0]?.x), list = [...all.filter(v => !twin.includes(v.x)), ...all.filter(v => twin.includes(v.x))]; if (!list.length) continue;
      const w = swap[sl], v = typeof w === 'string' ? all.find(q => q.x === w) || list[0] : list[(w || 0) % list.length]; if (v.n.r < 3 && !w && !EX[v.x].u && EX[v.x].r) continue;
      const role = S.role, g = groupOf(v.x), sets = Math.max(2, (role === 'main' ? N.main : N.acc) - less - (small && role !== 'main' ? 1 : 0) + (boost.includes(sl) && !extra.includes(sl) && !less ? 1 : 0)); used.push(v.x);
      const rest = role === 'main' ? (p.goal === 'power' ? CFG.rest.power : CFG.rest.main) : CFG.rest[role]; out.ex.push({ sl, x: v.x, ...v.n, lo: v.lo, hi: v.hi, rir: Plan.rir(p, lim), sets: Math.min(sets, CFG.setsMax), rest, role, group: g, more: list.length > 1, alt: all.map(q => q.x).filter(q => q !== v.x).slice(0, 8) });
    }
    out.warmMin = Math.min(lim.old ? CFG.time.warmOld : CFG.time.warm, Math.round(mins * .16)); Plan.fit(out, mins, less, p.lvl !== 'new');
    // Порядок: тяжёлое, потом вспомогательное, корпус в конце. Баланс сразу после разминки, пока силы есть
    const order = e => e.sl === 'bal' ? -1 : ['main', 'acc', 'iso', 'core'].indexOf(e.role); if (!out.pairs) out.ex.sort((a, b) => order(a) - order(b)); else out.ex.sort((a, b) => a.pair - b.pair);
    // Записанное сегодня остаётся на экране, даже если план с тех пор поменялся
    for (const x of new Set(L.list('s', d).map(s => s.x))) if (EX[x] && !out.ex.some(e => e.x === x)) out.ex.push({ sl: 'x-' + x, x, ...Load.next(L, x, d, { mode, g: place.g }), lo: EX[x].lo, hi: EX[x].hi, rir: Plan.rir(p, lim), sets: 0, rest: CFG.rest.acc, role: 'acc', group: groupOf(x), extra: true, alt: [] });
    out.time = Math.round(Plan.time(out.ex, out.warmMin)); out.warm = Plan.warm(out, lim); return out;
  },
  /** Влезть в отведённые минуты: сначала пары, потом меньше подходов, потом меньше упражнений. Лишнее время отдаём базовым. */
  fit(o, mins, less, more) {
    const t = () => Plan.time(o.ex, o.warmMin), over = () => t() > mins + CFG.time.slack, tail = () => o.ex.at(-1), acc = () => o.ex.filter(e => e.role !== 'main');
    while (over() && o.ex.length > 6) o.ex.pop();
    if (over()) for (const e of acc()) if (over() && e.sets > 2) e.sets--;
    while (over() && o.ex.length > 5) o.ex.pop();
    if (over()) {
      // Пары из разных групп: пока одна работает, другая отдыхает
      o.pairs = true; const free = [...o.ex]; o.ex = []; let n = 0;
      while (free.length) { const a = free.shift(), k = free.findIndex(b => b.group !== a.group && !(a.tool === 'bar' && b.tool === 'bar') && !(a.tool === 'mach' && b.tool === 'mach')), b = k >= 0 ? free.splice(k, 1)[0] : null; n++; for (const e of [a, b]) if (e) { e.pair = n; if (b) { e.rest = CFG.rest.pair; e.two = true } o.ex.push(e) } }
    }
    while (over() && o.ex.length > 4) o.ex.pop();
    for (const e of [...o.ex].reverse()) while (over() && e.sets > 2) e.sets--;
    while (over() && o.ex.length > 3) o.ex.pop();
    if (over()) for (const e of o.ex) e.rest = Math.min(e.rest, 30);
    if (o.pairs) for (const e of o.ex) if (e.two && o.ex.filter(v => v.pair === e.pair).length < 2) { e.two = false; e.rest = Math.max(e.rest, CFG.rest.core) }
    if (!less && more) for (const e of o.ex) { if (e.role !== 'main' || e.sets >= 4) continue; e.sets++; if (t() > mins - 4) e.sets-- }
  },
  /** Разминка под сегодняшние движения и подводящие подходы к первой штанге. */
  warm(o, lim) {
    const w = ['ccw', 'wgs', 'armc', 'hipf'].filter(x => Plan.ok(x, lim)).slice(0, o.mins < 25 ? 1 : 3).map(x => ({ x, r: EX[x].lo })), m = o.ex.find(e => e.role === 'main' && e.w >= 30 && (e.tool === 'bar' || e.tool === 'mach'));
    if (m) for (const [k, r] of [[.5, 8], [.75, 4]]) { const v = Load.opts(m.x, m.tool, o.place.g).filter(q => q <= m.w * k + .01).at(-1); if (v && v < m.w && !w.some(q => q.w === v)) w.push({ x: m.x, w: v, r }) }
    return w;
  },
  /** Тренироваться ли сегодня. */
  due(L, d) {
    const st = Rules.state(L, d), wk = monday(d), n = L.list('done').filter(e => e.day >= wk && e.day <= d).length, need = +L.prof.days || 3, left = Math.max(0, need - n), days = 7 - gap(wk, d), was = k => L.list('done', shift(d, -k)).length > 0, o = { n, need, left, days };
    if (L.list('done', d).length) return { ...o, k: 'done' }; if (Rules.limits(L, d).lock) return { ...o, k: 'lock' }; if (st?.mode === 'stop') return { ...o, k: 'stop' };
    if (!left) return { ...o, k: 'rest', why: 'План на неделю выполнен' }; const free = left < days;
    if (free && need <= 3 && was(1)) return { ...o, k: 'rest', why: 'Вчера работало всё тело, мышцам нужен день' }; if (free && need <= 5 && was(1) && was(2) && was(3)) return { ...o, k: 'rest', why: 'Три дня подряд уже есть' };
    return { ...o, k: 'go', must: !free };
  },
  cardio(L, d, place = Plan.place(L, d)) {
    const p = L.prof, C = CFG.cardio, lim = Rules.limits(L, d, place), wk = monday(d), done = sum(L.list('k').filter(e => e.day >= wk && e.day <= d), 'min'), week = C.week[p.goal], left = Math.max(0, week - done), days = 7 - gap(wk, d), max = 208 - .7 * p.age;
    // Пока врач не разрешил нагрузку или что-то болит, остаётся ходьба. С болезнью, но с разрешением: ещё ровный велотренажёр
    const only = lim.lock || Rules.state(L, d)?.mode === 'stop' ? ['wlk'] : lim.soft ? ['wlk', 'bike'] : ['wlk', 'bike', 'run', 'rowe', 'rope', 'mcl'], can = only.filter(x => Load.tool(x, x === 'run' ? { ...place.g, out: 1 } : place.g) !== null && Plan.ok(x, lim)), habit = L.before('k', d).at(-1)?.x, x = can.includes(habit) ? habit : 'wlk';
    return { x, can, min: left ? clamp(Math.ceil(left / days / 5) * 5, C.day[0], C.day[1]) : 0, left, done, week, zone: lim.soft ? null : C.zone.map(k => Math.round(max * k)) };
  },
  /** Подходы на группу за неделю по плану: 1 за главную мышцу, половина за помощников. */
  volume(L, d) {
    // Прогоняем все дни программы от завтрашнего числа: сегодняшняя усталость и нехватка времени на неделю не влияют
    const T = Plan.split(L.prof), r = {}, next = shift(d, 1);
    T.forEach((_, k) => { const fake = mkLog(L.prof, { ...L.ev, x: { t: 'done', id: 'x', day: d, at: 9e15, i: (k + T.length - 1) % T.length } }); for (const e of Plan.day(fake, next).ex) for (const [g, [, ms]] of Object.entries(GROUP)) { const v = Math.max(...ms.map(m => EX[e.x].m[m] || 0)); r[g] = (r[g] || 0) + e.sets * (v >= .9 ? 1 : v >= .4 ? .5 : 0) } });
    return r;
  },
  need(prof, g) { const V = CFG.volume; return Math.round(V[prof.lvl] * V.by[prof.goal] * (prof.age >= CFG.age.old ? V.old : 1) * (prof.focus?.includes(g) ? V.focus : 1) * (['arms', 'calves', 'core', 'shoulders'].includes(g) ? V.small : 1)) },
};
