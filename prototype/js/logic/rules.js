// Правила дня: готовность, калории, вода, сон, застой веса, что нельзя
const PAIN = { no: 'Нет', knee: 'Колени', back: 'Поясница', shoulder: 'Плечи', arm: 'Локти, запястья', other: 'Другая или сильная' };
const GOAL = { lose: 'Снизить вес', keep: 'Держать форму', gain: 'Набрать мышцы', power: 'Стать сильнее', health: 'Здоровье и бодрость' };
const MODE = { full: 'Работаем по плану', mid: 'Чуть легче', easy: 'Лёгкий день', stop: 'Сегодня отдых' };
const FLAG = { preg: 'Беременность или недавние роды', heart: 'Болезнь сердца', bp: 'Высокое давление', diab: 'Диабет', injury: 'Недавняя травма или операция' };
const Rules = {
  weight(L, d) { return L.kgs().filter(e => e.day <= d).at(-1)?.kg || L.prof.kg },
  /** Шагов в день за две недели. Сегодняшний неполный день не в счёт, меньше недели данных: не знаем. */
  walked(L, d) { const a = L.list('p').filter(e => e.steps > 0 && e.day < d && gap(e.day, d) <= CFG.walk.days).map(e => e.steps); return a.length >= CFG.walk.min ? Math.round(avg(a)) : null },
  /** Насколько человек подвижен вне тренировок: по шагам, а без них по анкете. */
  act(L, d) { const n = Rules.walked(L, d); return n === null ? L.prof.act : n < CFG.walk.sit ? 'sit' : n < CFG.walk.move ? 'mix' : 'move' },
  bmi(L, d) { return Rules.weight(L, d) / (L.prof.cm / 100) ** 2 },
  /** Цель с поправкой на безопасность: при низком весе и беременности вес не снижаем. */
  goal(L, d) { const g = L.prof.goal; return g === 'lose' && (Rules.bmi(L, d) < CFG.food.bmiLow || L.prof.flags?.includes('preg')) ? 'keep' : g },
  target(L, d) {
    const F = CFG.food, p = L.prof, kg = Rules.weight(L, d), h = p.cm / 100, bmi = kg / h / h, goal = Rules.goal(L, d), held = goal !== p.goal;
    const bmr = 10 * kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'm' ? 5 : -161), act = (p.days > 3 ? F.often : F.base) + (F.act[Rules.act(L, d)] || 0);
    const share = goal === 'gain' && p.lvl === 'pro' ? F.sharePro : goal === 'lose' && p.age >= 65 ? F.shareOld : F.share[goal];
    // Прошлая поправка от застоя не должна вернуть дефицит тому, кому его уже отменили
    const adj = held ? Math.max(0, p.adj || 0) : p.adj || 0, least = Math.max(bmr * F.floorBmr, F.floor[p.sex]), k = Math.round(Math.max(bmr * act * share + adj, least) / 10) * 10;
    const ref = bmi > F.bmiHigh ? F.bmiRef * h * h : kg, prot = Math.round(ref * F.protein[goal]), fat = Math.round(Math.max(ref * F.fatKg, k * F.fatShare / 9));
    return { k, p: prot, f: fat, c: Math.max(0, Math.round((k - prot * 4 - fat * 9) / 4)), held, floor: Math.round(least / 10) * 10 };
  },
  water(L, d) { return Math.round((CFG.food.water[L.prof.sex] + (L.list('done', d).length ? CFG.food.waterTrain : 0)) * 1000) },
  state(L, d) {
    const c = L.ck(d), R = CFG.ready; if (!c) return null; let s = R.start; const why = [], h = String(c.sleep).replace('.', ',');
    if (c.sleep < R.sleepNorm) { s -= (R.sleepNorm - c.sleep) * R.sleepLost; why.push(`Сон ${h} ч: ${c.sleep < 6 ? 'восстановление заметно просело' : 'чуть меньше нормы'}`) } else { s += R.sleepGood; why.push(`Сон ${h} ч: хорошо`) }
    s += (c.en - 3) * R.energy - (c.st - 3) * R.stress; if (c.en < 3) why.push('Мало энергии'); if (c.st > 3) why.push('Высокий стресс');
    const f = L.list('f', shift(d, -1)); if (!L.prof.hide && f.length > 1 && sum(f, 'k') < Rules.target(L, d).k * R.ateShare) { s -= R.ateLittle; why.push('Вчера записано мало еды: меньше 70% цели') }
    if (L.list('done', shift(d, -1)).length) { s -= R.trained; why.push('Вчера была тренировка') }
    if (c.pain !== 'no') why.push(c.pain === 'other' ? 'Есть боль: сегодня без тренировки' : `Боль, ${PAIN[c.pain].toLowerCase()}: упражнения на эту зону убраны`);
    s = Math.round(clamp(s, 15, 100)); return { s, why, mode: c.pain === 'other' ? 'stop' : s < R.mid ? 'easy' : s < R.full ? 'mid' : 'full' };
  },
  /** Неделя с низкой готовностью: подходов меньше, пока не отпустит. */
  tired(L, d) { const a = [0, 1, 2, 3, 4, 5, 6].map(k => Rules.state(L, shift(d, -k))?.s).filter(Boolean); return a.length >= CFG.ready.tiredDays && avg(a) < CFG.ready.tired },
  bed(L, d) {
    const [h, m] = (L.prof.wake || '07:00').split(':').map(Number), s = [0, 1, 2].map(k => L.slept(shift(d, -k))).filter(Boolean), low = s.length > 1 && avg(s) < 7, t = (h * 60 + m - 495 - (low ? 30 : 0) + 1440) % 1440;
    return [String(t / 60 | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), low];
  },
  stall(L, d) {
    const p = L.prof, g = Rules.goal(L, d), S = CFG.stall; if (!S.step[g] || g !== p.goal) return;
    const w = (a, b) => L.kgs().filter(e => e.day > shift(d, -a) && e.day <= shift(d, -b)).map(e => e.kg), x = w(7, 0), y = w(28, 21);
    if (x.length < S.min || y.length < S.min || p.adjAt && shift(p.adjAt, S.wait) > d) return;
    const dlt = avg(x) - avg(y); if (g === 'lose' ? dlt > S.still.lose : dlt < S.still.gain) return dlt;
  },
  /** Что нельзя сегодня. lock: тренировку не строим, пока не разрешил врач. */
  limits(L, d, place) {
    const p = L.prof, hit = new Set(p.hurt || []), tag = new Set(), fl = p.flags || [], pain = L.ck(d)?.pain, bmi = Rules.bmi(L, d), old = p.age >= CFG.age.old;
    if (pain && pain !== 'no') hit.add(pain);
    if (fl.includes('preg')) for (const t of ['supine', 'prone', 'jump', 'heavy', 'inv', 'power']) tag.add(t);
    if (fl.includes('heart') || fl.includes('bp')) for (const t of ['iso', 'heavy', 'inv']) tag.add(t);
    if (old || bmi >= 30) tag.add('jump'); if (old && p.lvl === 'new') { tag.add('heavy'); tag.add('inv') }
    if (place && place.t !== 'gym' && place.t !== 'out') tag.add('jump');
    return { hit, tag, soft: fl.length > 0, lock: fl.length > 0 && !p.okdoc, old };
  },
};
