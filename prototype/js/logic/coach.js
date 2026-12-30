// Тренер без ИИ: первая фраза дня и быстрые ответы. Числа берёт из правил, сам ничего не меняет.
const Coach = {
  /** Что тренер говорит первым. t: фраза, r: ответы [подпись, действие, значение]. */
  line(L, d, hour = 12) {
    const P = L.prof, c = L.ck(d), st = Rules.state(L, d), p = Plan.day(L, d), due = Plan.due(L, d), hi = hour < 5 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Привет' : 'Добрый вечер', name = String(P.name || '').trim(), hello = `${hi}${name ? ', ' + name : ''}. `;
    const start = ['Начать', 'tab', 'gym'], place = ['Я не здесь', 'place', ''], hurt = ['Болит', 'open', ''], time = ['Мало времени', 'time', ''], eat = ['Что съесть', 'eat', ''], walk = ['Записать прогулку', 'cardio', ''], o = (k, t, r) => ({ k, t: hello + t, r });
    if (due.k === 'lock') return o('lock', `Отмечено: ${P.flags.map(f => FLAG[f].toLowerCase()).join(', ')}. Силовую программу соберу, когда врач разрешит нагрузку. Спокойная прогулка обычно подходит, но спроси и о ней.`, [['Врач разрешил', 'okdoc', ''], walk, eat]);
    if (due.k === 'stop') return o('stop', 'Есть боль, поэтому сегодня без тренировки. Если она сильная, новая или не проходит, покажись врачу.', [['Уже не болит', 'open', ''], eat]);
    if (due.k === 'done') return { k: 'done', t: Coach.after(L, d), r: [['Итог', 'sum', ''], eat] };
    if (!c) return o('ask', L.slept(d) ? `Телефон насчитал ${String(L.slept(d)).replace('.', ',')} ч сна. Отметь силы и боль, и я подгоню под них сегодняшний день.` : 'Как спалось? Отметь сон и самочувствие, и я подгоню под них сегодняшний день.', [start, place, hurt]);
    if (due.k === 'rest') { const w = Plan.cardio(L, d); return o('rest', `Сегодня отдых. ${due.why}.${w.min ? ` Если хочется двигаться, ${w.min} ${pl(w.min, MIN)} спокойной ходьбы.` : ''}`, [['Всё равно позанимаюсь', 'tab', 'gym'], walk, eat]) }
    const s = Coach.today(L, d, p, st, due); return o('go', s, p.place.t === 'gym' ? [start, ['Я не в зале', 'place', ''], time, hurt] : [start, place, time, hurt]);
  },
  /** Главное про сегодняшнюю тренировку одной-двумя фразами. */
  today(L, d, p, st, due) {
    const h = String(L.ck(d).sleep).replace('.', ','), left = L.prof.trip?.to, up = p.ex.find(e => e.last && e.w > e.last.w), plan = `${p.name}: ${cnt(p.ex.length, EXS)}, около ${p.time} ${pl(p.time, ['минуты', 'минут', 'минут'])}`, a = [];
    if (p.place.why === 'trip') a.push(`Ты в поездке${left ? ` до ${+left.slice(8)}.${left.slice(5, 7)}` : ''}, поэтому сегодня всё без зала. ${plan}.`); else a.push(`${plan}.`);
    if (p.mode === 'easy') a.push(`Сил мало (сон ${h} ч), поэтому веса минус 10%.`); else if (p.mode === 'mid') a.push(`Готовность ${st.s}: веса прежние, рекорды подождут.`); else if (up) a.push(`${EX[up.x].n}: сегодня ${n1(up.w)} кг, прошлый раз закрыт с запасом.`);
    const all = L.list('done').length; if (!all) a.push('Первая тренировка, поэтому веса с запасом.'); else if (due.left > due.days) a.push('Всю неделю уже не закрыть, но сегодняшнюю сделаем.'); else if (due.must) a.push(`До конца недели ${cnt(due.days, DAYS)} и ${cnt(due.left, ['тренировка', 'тренировки', 'тренировок'])}: сегодня лучше не пропускать.`); else if (p.tired) a.push('Неделя тяжёлая, подходов будет меньше.');
    return a.slice(0, 3).join(' ');
  },
  after(L, d) {
    const s = Wins.summary(L, d), t = Rules.target(L, d), pr = t.p - sum(L.list('f', d), 'p'), r = s.fresh.length; return `Готово: ${cnt(s.sets, SETS)}${s.tons >= .1 ? `, ${n1(s.tons)} т` : ''}${r ? `, ${cnt(r, ['рекорд', 'рекорда', 'рекордов'])}` : ''}. ` + (L.prof.hide ? 'Теперь поесть и выспаться.' : pr > 15 ? `Теперь поесть: осталось ${Math.round(pr)} г белка.` : 'Белок закрыт, осталось выспаться.');
  },
};
