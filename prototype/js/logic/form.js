// Счёт повторов и техника по точкам тела. Точки находит камера прямо в телефоне, эталон это движение нашей фигуры.
// Точки кадра: { sh, el, wr, hip, kn, an }, в каждой [слева, справа]. Точка: [x вправо, y вверх, z к камере, видимость 0–1, u вправо, v вверх]:
// первые три в метрах, u и v это место на картинке в долях её высоты
const Form = {
  JOINT: { knee: ['hip', 'kn', 'an'], hip: ['sh', 'hip', 'kn'], elbow: ['sh', 'el', 'wr'], arm: ['hip', 'sh', 'el'] }, STEP: .3, TURN: { side: 90, diag: 45, front: 0 },

  /** Как камера увидит кадр нашей фигуры, если встать как просим. */
  turned(P, view) { const a = Form.TURN[view] * Math.PI / 180; return Object.fromEntries(Object.entries(P).map(([k, q]) => [k, q.map(([x, y, z, v]) => [x, y, z, v, x * Math.cos(a) - z * Math.sin(a), y])])) },
  /** Как смотреть за упражнением x. F: кадры нашей фигуры. null: камера здесь не помощник. */
  plan(x, F) {
    const w = { rules: [], ...WATCH.group[EX[x].p], ...WATCH.own[x] }; if (!w.j || WATCH.skip.includes(x)) return null; const two = [F[0], F.at(-1)].map(P => Form.turned(P, 'side')), looks = two.map(P => Form.look(P)), gone = [0, 1].map(s => Math.abs(looks[1][w.j][s] - looks[0][w.j][s])), both = Math.min(...gone) > Math.max(...gone) * .6;
    // Блины сбоку закрывают колени и кисти, а вторую ногу закрывает первая: такое снимаем вполоборота. Глубина нужна только там, иначе верим картинке
    const view = WATCH.own[x]?.view || (w.view === 'side' && (!both || /^bar/.test(EX[x].g)) ? 'diag' : w.view), lies = looks[0].trunk[0] > 70, flat = view !== 'diag', ends = two.map(P => Form.look(Form.turned(P, view), flat));
    const p = { x, ...w, view, lies, flat, ends, both, sign: ['push', 'tri', 'vpush', 'side', 'row', 'vpull', 'bi'].includes(EX[x].p) ? ['elbow', 'arm'] : ['knee', 'hip'] };
    return { ...p, from: Form.main(p, ends[0]), to: Form.main(p, ends[1]), lean: ends[1].lean(ends[0].trunkway) };
  },
  /** Куда поставить телефон и как встать. */
  place: p => [`Телефон ${p.lies ? 'на полу' : 'на высоте пояса'}, в 2–3 метрах`, WATCH.stand[p.view] + (p.both ? '' : ', рабочей стороной ближе')],
  start: plan => ({ plan, n: 0, ok: 0, reps: [], go: false, buf: [], raw: [], told: {}, spoke: -9 }),

  /** Углы суставов, корпус и линия тела в одном кадре. flat: только по картинке, без глубины. Наклон корпуса всегда берём с картинки. */
  look(P, flat) {
    const deg = (a, b) => Math.acos(clamp(a.reduce((s, v, i) => s + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1), -1, 1)) * 180 / Math.PI, to = (a, b, how = flat) => how ? [b[4] - a[4], b[5] - a[5], 0] : [b[0] - a[0], b[1] - a[1], b[2] - a[2]], apart = k => Math.hypot(P[k][0][4] - P[k][1][4], P[k][0][5] - P[k][1][5]);
    const seenOf = k => P[k].some(q => q[3] >= .5) ? P[k].filter(q => q[3] >= .5) : P[k], mid = k => P[k][0].map((_, i) => avg(seenOf(k).map(q => q[i]))), sees = (s, ...k) => Math.min(...k.map(n => P[n][s][3])), way = to(mid('hip'), mid('sh'), true), out = { trunk: Array(2).fill(deg(way, [0, 1, 0])) }, seen = { trunk: [0, 1].map(s => sees(s, 'sh', 'hip')) };
    for (const [n, [a, b, c]] of Object.entries(Form.JOINT)) { out[n] = [0, 1].map(s => deg(to(P[b][s], P[a][s]), to(P[b][s], P[c][s]))); seen[n] = [0, 1].map(s => sees(s, a, b, c)) }
    // Линия тела на картинке: на сколько градусов таз выше (+) или ниже (−) прямой от плеч до стоп (в упоре с колен до колен)
    const line = end => { const s = sees(0, 'sh', 'hip', end) >= sees(1, 'sh', 'hip', end) ? 0 : 1, [a, b] = [P.sh[s], P[end][s]].map(q => [q[4] - P.hip[s][4], q[5] - P.hip[s][5]]), v = [b[0] - a[0], b[1] - a[1]]; return (180 - deg(a, b)) * (a[1] - v[1] * (a[0] * v[0] + a[1] * v[1]) / (v[0] ** 2 + v[1] ** 2 || 1) > 0 ? -1 : 1) };
    return { ...out, seen, line, feet: Math.max(P.an[0][3], P.an[1][3]), wide: apart('sh') / (Math.hypot(...way) || 1), gait: apart('kn') / (apart('an') || 1), trunkway: way, lean: from => deg(from, way) };
  },
  /** Угол сустава j по видимым сторонам. */
  mean: (m, j) => { const v = m[j].filter((_, s) => m.seen[j][s] >= .5); return avg(v.length ? v : m[j]) },
  /** Главный угол кадра: среднее двух сторон. Работает одна: сбоку это ближняя, вполоборота самая согнутая. */
  main(p, m) { const v = m.seen[p.j]; return p.both ? Form.mean(m, p.j) : p.view === 'side' ? m[p.j][v[1] > v[0] ? 1 : 0] : Math.min(...m[p.j].filter((_, s) => v[s] >= .5)) },
  /** Похожа ли поза на крайнюю позу нашей фигуры. Мелочи вроде рук в приседе не важны, рабочая сторона может быть любой. */
  like: (p, m, end) => Math.abs(m.trunk[0] - end.trunk[0]) < 35 && p.sign.every(j => m[j].some((a, s) => m.seen[j][s] >= .5 && end[j].some(b => Math.abs(a - b) < 45))),
  /** Чего не видно для этого упражнения. Дальняя от камеры сторона видна плохо, хватает ближней. */
  lost(p, m, P) {
    if (Math.max(...m.seen[p.j]) >= .5 && Math.max(...m.seen.trunk) >= .5 && (m.feet >= .5 || !p.rules.includes('line') && p.hold !== 'line')) return ''; const dark = k => Math.max(P[k][0][3], P[k][1][3]) < .5;
    return dark('an') || dark('kn') ? 'ног' : dark('wr') || dark('el') ? 'рук' : 'всего тела';
  },

  /** Новый кадр: t секунды, P точки или null. Возвращает, что показать и что сказать вслух. */
  step(st, t, P) {
    const p = st.plan, dt = Math.min(.2, t - (st.t ?? t)), m = P && Form.look(P, p.flat), lost = P ? Form.lost(p, m, P) : 'body', out = say => { if (say) st.spoke = t; return { n: Math.floor(st.n), ok: Math.floor(st.ok), s: st.s ?? 0, go: st.go, lost, say: say || '' } }; st.t = t;
    if (lost) { st.gone ??= t; if (t - st.gone < 1) return out(); Form.stop(st); return out(t - st.spoke > 5 && (lost === 'body' ? 'Не вижу тебя, встань в кадр целиком' : `Отойди дальше, не вижу ${lost}`)) } st.gone = null;
    if (p.hold) return out(Form.keep(st, t, dt, m));
    // Выброс убирает середина из трёх, дрожь убирает короткое среднее
    st.raw = [...st.raw.slice(-2), (Form.main(p, m) - p.from) / (p.to - p.from)]; const mid = [...st.raw].sort((a, b) => a - b)[st.raw.length >> 1]; st.f = st.f === undefined ? mid : st.f + (mid - st.f) * (1 - Math.exp(-dt / .07));
    if (!st.go) return out(Form.ready(st, t, m));
    // Встал из упора или отошёл от снаряда: ждём, пока вернётся в позу, счёт остаётся
    if (Math.min(...p.ends.map(e => e.trunk[0])) - 40 > m.trunk[0] || Math.max(...p.ends.map(e => e.trunk[0])) + 40 < m.trunk[0]) { st.off ??= t; if (t - st.off > .5) Form.stop(st); return out() } st.off = null;
    const s = st.s = ((st.flip ? 1 - st.f : st.f) - st.zero) / (1 - st.zero); st.buf.push({ t, s, m });
    if (!st.peak) { if (s >= st.top.s) st.top = { t, s }; else if (s < st.top.s - Form.STEP) { st.peak = st.top; st.turn = s } else if (s < st.low) { st.low = s; st.top = { t, s }; st.buf = st.buf.slice(-1) } if (!st.peak) return out() }
    // Повтор закончен, когда вернулся на две трети пути или уже пошёл на следующий
    st.turn = Math.min(st.turn, s); return out((s <= st.low + (st.peak.s - st.low) * .33 || s >= st.turn + Form.STEP) && Form.finish(st, t, s));
  },
  /** Ждём, пока человек замрёт в начальной позе. Начать можно с любого конца: жим лёжа со стоек, становая с пола. */
  ready(st, t, m) {
    st.buf = [...st.buf.filter(b => t - b.t <= .6), { t, s: st.f, m }]; const a = st.buf.map(b => b.s), at = avg(a), end = at > .5 ? 1 : 0; if (t - st.buf[0].t < .45 || Math.max(...a) - Math.min(...a) > .16 + 4 / Math.abs(st.plan.to - st.plan.from) || Math.abs(at - end) > .35 || !Form.like(st.plan, m, st.plan.ends[end])) return;
    st.go = true; st.flip = !!end; st.zero = clamp(Math.abs(at - end) * (st.flip ? at < 1 : at > 0 ? 1 : -1), -.2, .2); st.still = [0, 1, 2].map(i => avg(st.buf.map(b => b.m.trunkway[i]))); st.low = 0; st.top = { t, s: 0 }; st.buf = [];
    const v = st.plan.view; return v === 'side' && m.wide > .62 ? 'Повернись боком к телефону' : v === 'front' && m.wide < .3 ? 'Повернись лицом к телефону' : 'Начали';
  },
  stop(st) { st.go = false; st.peak = st.off = null; st.buf = [] },
  finish(st, t, s) {
    const p = st.plan, { peak, low, buf } = st, high = peak.s - low; st.peak = null; st.low = s; st.top = { t, s }; st.buf = buf.slice(-1); const move = buf.filter(b => b.s > low + high * .2); if (high < .4 || move.at(-1).t - move[0].t < .4) return; // Переступил, вдохнул или точка прыгнула
    const deep = buf.filter(b => b.s > low + high * .7).map(b => b.m), med = f => { const a = deep.map(f).sort((x, y) => x - y); return a[a.length >> 1] }, [far, near] = st.flip ? [p.back, p.less] : [p.less, p.back], bad = [];
    const out = Form.pass(buf.filter(b => b.t <= peak.t), low, high), home = Form.pass(buf.filter(b => b.t >= peak.t).reverse(), low, high), lift = Math.sign(p.to - p.from) === p.up !== st.flip; if (peak.s < p.need && far) bad.push('less'); if (low > .3 && near && st.n) bad.push('lock');
    const lean = buf.map(b => b.m.lean(st.still)), o = { p, wide: med(m => m.wide), gait: med(m => m.gait), knee: med(m => Math.max(...m.knee)), line: med(m => m.line(p.tip || 'an')), arm: med(m => Form.mean(m, 'arm')), lean: med(m => m.lean(st.still)), most: Math.max(0, ...lean.slice(2).map((v, i) => Math.min(v, lean[i], lean[i + 1]))), gap: med(m => Math.min(...m.seen[p.j]) < .5 ? 0 : Math.abs(m[p.j][0] - m[p.j][1])), down: lift ? home : out };
    for (const r of p.rules) { const b = Form.RULES[r](o); if (b) bad.push(b) }
    st.n++; if (!bad.length) st.ok++; st.reps.push({ bad, top: peak.s, lift: lift ? out : home });
    // Об одном и том же не чаще, чем раз в три повтора, иначе это шум, а не помощь
    const b = bad.find(k => !(st.n - st.told[k] < 3)); if (b) st.told[b] = st.n; return b ? Form.word(st, b) : String(st.n);
  },
  /** Секунды от 35 до 85% размаха: паузы в крайних точках не мешают. a: кадры от начала к концу движения. */
  pass(a, low, high) { const at = k => { const y = low + high * k, i = a.findIndex(b => b.s >= y); return i > 0 ? a[i - 1].t + (a[i].t - a[i - 1].t) * (y - a[i - 1].s) / (a[i].s - a[i - 1].s) : NaN }; return Math.abs(at(.85) - at(.35)) || 0 },
  RULES: {
    knees: o => o.wide > .45 && o.gait < .8 && 'knees', lean: o => o.wide < .65 && o.lean > o.p.lean + 20 && 'lean', swing: o => o.most > o.p.lean + 16 && 'swing', bend: o => o.knee < Math.max(...o.p.ends[1].knee) - 35 && 'bend', high: o => o.arm > 118 && 'high', even: o => !o.p.flat && o.gap > 38 && 'even', fast: o => o.down > 0 && o.down < .17 && 'fast', line: o => Math.abs(o.line) > 16 && (o.line < 0 ? 'sag' : 'pike'),
  },
  /** Планка и стульчик: время идёт, только пока поза держится. */
  keep(st, t, dt, m) {
    const p = st.plan, v = p.hold === 'line' ? m.line('an') : Form.mean(m, 'knee'); st.f = st.f === undefined ? v : st.f + (v - st.f) * (1 - Math.exp(-dt / .15)); const bad = Math.abs(m.trunk[0] - p.ends[0].trunk[0]) > 35 ? 'off' : p.hold === 'line' ? Form.RULES.line({ line: st.f }) : st.f > Form.mean(p.ends[0], 'knee') + 22 && 'low';
    if (bad) { st.since ??= t; return st.go && t - st.since > .7 && t - st.spoke > 4 && WATCH.say[bad] } st.since = null; const was = st.n, first = !st.go; st.go = true; st.n += dt; st.ok = st.n; return first ? 'Держи' : Math.floor(st.n / 10) > Math.floor(was / 10) && String(Math.floor(st.n));
  },
  word: (st, k) => k === 'less' ? st.flip ? st.plan.back : st.plan.less : k === 'lock' ? st.flip ? st.plan.less : st.plan.back : WATCH.say[k],
  /** Сколько повторов ещё оставалось: чем медленнее последний подъём против первых, тем ближе предел. null: повторов мало, не судим. */
  spare(st) { const a = st.reps.map(r => r.lift).filter(Boolean); if (a.length < 4) return null; const k = a.at(-1) / [...a.slice(0, 3)].sort((x, y) => x - y)[1]; return k > 1.8 ? 0 : k > 1.45 ? 1 : k > 1.25 ? 2 : 3 },
  /** Самая частая ошибка подхода словами. */
  sum(st) { const all = st.reps.flatMap(r => r.bad), n = k => all.filter(b => b === k).length, top = [...new Set(all)].sort((a, b) => n(b) - n(a))[0]; return top ? `${Form.word(st, top)}: ${cnt(n(top), ['раз', 'раза', 'раз'])}` : '' },
};
