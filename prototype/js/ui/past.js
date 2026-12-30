// Прежние рабочие веса: лист на тренировке у нового упражнения и поля в анкете
const SINCE = { 0: 'Недавно', 30: 'Месяц назад', 91: '3 месяца', 183: 'Полгода', 365: 'Год', 730: '2 года и больше' }, LIFTS = { bp: 'Жим лёжа', sq: 'Присед', dl: 'Становая тяга', bohp: 'Жим стоя', brow: 'Тяга в наклоне', lat: 'Тяга сверху' };
const since = day => Object.keys(SINCE).reduce((a, b) => Math.abs(b - gap(day, today())) < Math.abs(a - gap(day, today())) ? b : a);
const withPast = (x, w, r, days) => ({ ...prof, past: { ...prof.past, [x]: [w, r, shift(today(), -days)] } });

SHEET.past = o => {
  const e = board().rows.find(v => v.x === o.x), own = !EX[o.x].inc, was = prof.past?.[o.x], w = own ? 0 : num(S.in.o_w ?? was?.[0] ?? e.w), r = Math.round(num(S.in.o_r ?? was?.[1] ?? 8)), n = S.in.o_n ?? (was ? since(was[2]) : '91'), ok = r && (own || w);
  const now = ok && Load.next(mkLog(withPast(o.x, w, r, n), ev), o.x, S.day, { mode: planOf().mode, g: planOf().place.g, lo: e.lo, hi: e.hi, rir: e.rir });
  return `<p class="dim">Сделаю скидку на перерыв, а точный вес найдём на первых подходах. Похожие упражнения пересчитаются тоже.</p><div class="log ${own ? 'one' : ''}">${own ? '' : stepper('o_w', S.in.o_w ?? w, EX[o.x].inc, 'Прежний вес, кг', e.tool === 'db' ? 'кг в руке' : 'кг')}${stepper('o_r', S.in.o_r ?? r, 1, 'Повторы', 'повторов')}</div>
  <div class="fld"><b>Когда это было</b>${chips('o_n', SINCE, n, 'inp')}</div>${now ? `<p class="lead">Сегодня начнём с ${now.w ? `${n2(now.w)} кг × ${now.r}` : `${now.r} повторов`}</p>` : ''}${btn('Сохранить', 'savepast', o.x, 'go wide')}`;
};
Object.assign(A, {
  past: v => { S.in.o_w = S.in.o_r = S.in.o_n = undefined; sheet({ k: 'past', title: EX[v].n + ': как было', x: v }) },
  savepast: v => {
    const w = EX[v].inc ? num($('#o_w').value) : 0, r = Math.round(num($('#o_r').value)), was = prof.past, days = $('#sheet [data-k=o_n].on').dataset.v; if (EX[v].inc && !w || w > 400 || !r || r > 100) return toast('Проверь вес и повторы');
    delete S.in['w_' + v]; delete S.in['r_' + v]; S.sheet = null; put('profile', withPast(v, w, r, days)); toast('Пересчитал стартовые веса', () => put('profile', { ...prof, past: was }));
  },
});

/** Поля анкеты: шесть базовых движений и всё, что человек уже назвал. */
function pastForm(p) {
  const past = p.past || {}, day = Object.values(past)[0]?.[2], val = (k, x, i) => esc(p[`${k}_${x}`] ?? (past[x]?.[i] ? n2(past[x][i]) : ''));
  return `<div class="fld"><b>Рабочие веса раньше</b><small>Если занимался и бросил. Стартовые веса посчитаю от них со скидкой на перерыв</small>${chips('off', SINCE, p.off ?? (day ? since(day) : ''), 'pf')}<div class="was">${Object.keys({ ...LIFTS, ...past }).filter(x => EX[x]).map(x => `<span>${LIFTS[x] || EX[x].n}</span>${EX[x].inc ? `<input id="p_w_${x}" data-p="w_${x}" inputmode="decimal" autocomplete="off" value="${val('w', x, 0)}" placeholder="кг" aria-label="${EX[x].n}: вес, кг">` : '<i></i>'}<input id="p_r_${x}" data-p="r_${x}" inputmode="numeric" autocomplete="off" value="${val('r', x, 1)}" placeholder="раз" aria-label="${EX[x].n}: повторы">`).join('')}</div></div>`;
}
/** Поля анкеты → prof.past. Пустой вес убирает упражнение. */
function takePast(p) {
  const past = {}; for (const x of Object.keys({ ...LIFTS, ...p.past })) {
    const old = p.past?.[x], w = p['w_' + x] === undefined ? old?.[0] : num(p['w_' + x]), r = Math.round(num(p['r_' + x] ?? old?.[1] ?? 8)) || 8; delete p['w_' + x]; delete p['r_' + x];
    if (EX[x]?.inc ? w > 0 && w <= 400 : r && old) past[x] = [w || 0, clamp(r, 1, 100), p.off === undefined ? old?.[2] ?? shift(today(), -91) : shift(today(), -p.off)];
  }
  delete p.off; p.past = past;
}
