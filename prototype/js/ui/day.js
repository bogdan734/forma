// Экран «Сегодня»
const heroBox = (shot, o) => `<div class="fig" id="hero" data-shot="${shot}" data-o="${esc(JSON.stringify(o))}"></div>`;
const daySwitch = () => `<div class="when">${icon('prev', 'Предыдущий день', 'day', -1)}<span><b>${S.day === today() ? 'Сегодня' : wd(S.day)[0].toUpperCase() + wd(S.day).slice(1)}</b><small>${wd(S.day, 'date')}</small></span>${S.day < today() ? icon('next', 'Следующий день', 'day', 1) : ''}</div>`;
const metric = (v, l) => `<div><b class="d">${v}</b><small>${l}</small></div>`;

function dayTitle(s, due) {
  if (due.k === 'lock') return 'Сначала разрешение врача'; if (due.k === 'done') return 'Тренировка закрыта'; if (!s) return S.day === today() ? 'Как ты сегодня?' : 'День без отметки';
  return s.mode === 'stop' ? MODE.stop : due.k === 'rest' ? 'День отдыха' : MODE[s.mode];
}

/** Пустая отметка. Сон и вес берём с телефона, если он их прислал. */
const blank = () => ({ sleep: log().slept(S.day) ?? 7.5, en: 3, st: 2, pain: 'no', kg: log().phone(S.day)?.kg ?? '' });
/** Утренняя отметка: сон, силы, стресс, боль, вес. */
function vCheck() {
  const d = S.ck || log().ck(S.day) || blank(), sent = !log().ck(S.day) && log().slept(S.day);
  return `<div class="check" id="check">${stepper('sleep', d.sleep, .5, 'Сон, часов', 'часов сна', 'big')}${sent ? '<small class="mid">Сон посчитал телефон. Если ошибся, поправь.</small>' : ''}${five('en', d.en, 'Энергия', 'мало', 'много')}${five('st', d.st, 'Стресс', 'спокойно', 'сильно')}
  <div class="fld"><b>Что-нибудь болит?</b><small>Обычная усталость мышц не в счёт</small>${chips('pain', PAIN, d.pain)}</div>
  ${prof.hide ? '' : `<label for="kg">Вес, кг, если взвешивался<input id="kg" data-in="kg" inputmode="decimal" autocomplete="off" value="${esc(String(d.kg ?? '').replace('.', ','))}" placeholder="${n1(Rules.weight(log(), S.day))}"></label>`}
  <button type="button" class="go wide" data-a="ck">Собрать мой день</button>${log().ck(S.day) ? btn('Удалить отметку', 'delck', '', 'txt') : ''}</div>`;
}

const PART = {
  coach: ({ L, d, need }) => { const c = Coach.line(L, d, d === today() ? new Date().getHours() : 12); return `<section class="coach">${who}<p class="lead">${esc(c.t)}</p>${need ? vCheck() : `<div class="chips">${c.r.map(([t, a, v]) => btn(t, a, v, a === 'tab' && v === 'gym' ? 'chip on' : 'chip')).join('')}</div>`}${lastTalk()}${askBox()}</section>` },
  gym: ({ L, d, p, due }) => {
    const c = Plan.cardio(L, d), walk = c.min ? `<div class="line"><span>${EX[c.x].n}, ${cnt(c.min, MIN)}<small>За неделю ${c.done} из ${c.week} минут</small></span>${btn('Записать', 'cardio', '', 'txt')}</div>` : '';
    if (due.k === 'lock' || due.k === 'stop') return `<section><h2>Без силовой</h2><p>${due.k === 'stop' ? 'Прогулка, если она не усиливает боль.' : 'Пока подойдёт спокойная ходьба, если врач не против.'}</p>${walk}</section>`;
    const meta = `${p.place.n}, ${cnt(p.time, MIN)}, ${cnt(p.ex.length, EXS)}`, s = due.k === 'done' && Wins.summary(L, d);
    return `<section><div><h2>${p.name}</h2><small>${due.k === 'rest' ? 'Следующая тренировка. ' : ''}${s ? `${cnt(s.sets, SETS)}, ${cnt(s.min, MIN)}` : meta}</small></div><div class="strip">${p.ex.map(e => `<button type="button" data-a="goto" data-v="${e.sl}">${thumb(e.x)}<b>${EX[e.x].n}</b><small>${e.sets} × ${loadText(e).replace(/ повтор\S*/, '')}</small></button>`).join('')}</div>${s ? btn('Итог тренировки', 'sum', '', 'wide') : btn(due.k === 'rest' ? 'Открыть' : L.list('s', d).length ? 'Продолжить' : 'Начать', 'tab', 'gym', due.k === 'rest' ? 'wide' : 'go wide')}${walk}</section>`;
  },
  food: ({ L, d }) => {
    const f = L.list('f', d), t = Rules.target(L, d), k = sum(f, 'k'), left = t.k - k, pr = sum(f, 'p'), add2 = `<div class="two">${images ? btn(ICON.cam + 'Снять', 'photo') : ''}${btn(ICON.pen + 'Написать', 'tab', 'food')}</div>`;
    if (prof.hide) return `<section>${head('Еда', `<small>${f.length ? cnt(f.length, ['приём', 'приёма', 'приёмов']) : 'пока пусто'}</small>`)}${add2}</section>`;
    return `<section>${head('Еда', `<small>${left > 0 ? 'осталось из ' + kc(t.k) : 'цель на день есть'}</small>`)}<p class="fig1"><b class="d xl">${kc(left > 0 ? left : k)}</b> ккал</p>${bar(k / t.k)}<div class="mac">${[['Белок', pr, t.p], ['Жиры', sum(f, 'f'), t.f], ['Углеводы', sum(f, 'c'), t.c]].map(([n, a, b]) => `<div><span>${n}</span><b>${Math.round(a)}</b><small>из ${b} г</small>${bar(a / b, 'thin')}</div>`).join('')}</div>${add2}</section>`;
  },
  water: ({ L, d }) => { const h = sum(L.list('h', d), 'ml'), need = Rules.water(L, d); return `<section>${head('Вода', `<span class="row">${h ? btn('Убрать', 'unwater', '', 'txt') : ''}<button type="button" data-a="water" aria-label="Добавить ${kit.glass} мл воды">+${kit.glass} мл</button></span>`)}<p class="fig1"><b class="d lg">${n2(h / 1000)}</b> из ${n2(need / 1000)} л</p>${segs(Math.round(need / 250), h / 250)}</section>` },
  sleep: ({ L, d }) => { const b = Rules.bed(L, d); return `<section>${head('Лечь в', `<b class="d lg">${b[0]}</b>`)}<small>${b[1] ? 'Последние ночи короткие, поэтому на полчаса раньше' : 'Чтобы поспать 8 часов до подъёма в ' + esc(prof.wake || '07:00')}</small></section>` },
  walk: ({ L, d }) => {
    const n = L.steps(d), a = Rules.walked(L, d); return `<section>${head('Шаги', btn(n ? 'Исправить' : 'Вписать', 'steps', '', 'txt'))}${n ? `<p class="fig1"><b class="d lg">${kc(n)}</b> из ${kc(CFG.steps)}</p>${bar(n / CFG.steps)}` : ''}<small>${a ? `В среднем ${kc(a)} в день${prof.hide ? '' : ', от этого зависят калории'}.` : `По шагам за неделю точнее считается ${prof.hide ? 'план' : 'норма калорий'}.`}</small>${n || a || !SHEET.phone ? '' : btn('Получать с телефона', 'phone', '', 'wide')}</section>`;
  },
  wins: ({ L, d }) => {
    const st = Wins.streak(L, d), r = Wins.all(L, d).slice(0, 2), wk = Array.from({ length: 8 }, (_, i) => { const w = shift(monday(d), (i - 7) * 7); return L.list('done').filter(e => e.day >= w && e.day < shift(w, 7)).length }), max = Math.max(+prof.days || 3, ...wk);
    return `<section>${head(st.n > 1 ? cnt(st.n, ['неделя', 'недели', 'недель']) + ' подряд' : 'Серия недель', btn('Все рекорды', 'part', 'power', 'txt'))}<div class="weeks" role="img" aria-label="Тренировок по неделям: ${wk.join(', ')}">${wk.map((n, i) => `<i class="${n >= st.need ? 'y' : ''} ${i === 7 ? 'now' : ''}" style="--h:${n / max}"></i>`).join('')}</div><small>${st.now >= st.need ? 'Эта неделя уже в серии.' : `Неделя засчитается с ${cnt(st.need, ['тренировки', 'тренировок', 'тренировок'])}, сейчас ${st.now}.`}</small>${r.map(v => `<div class="line"><span>${EX[v.x].n}<small>${dm(v.day)}, было ${v.k === 'w' ? n1(v.was) + ' кг' : v.was}</small></span><b class="d md">${v.k === 'w' ? n1(v.now) + '<small> кг</small>' : v.now + '<small> повт.</small>'}</b></div>`).join('')}</section>`;
  },
};

SHEET.steps = () => `<label for="nsteps">Сколько шагов<input id="nsteps" data-in="steps" inputmode="numeric" autocomplete="off" value="${esc(S.in.steps)}" placeholder="7000"></label>${btn('Записать', 'savesteps', '', 'go wide')}`;

function vDay() {
  const L = log(), d = S.day, c = L.ck(d), s = Rules.state(L, d), due = Plan.due(L, d), need = !c && d === today() || S.open, x = { L, d, p: planOf(), due, need }, st = Wins.streak(L, d);
  const on = kit.blocks.filter(b => !kit.off.includes(b));
  return `<header class="hero">${heroBox('hero', { num: s ? s.s : null, name: kit.name.trim() || wd(d), level: s ? s.s : 100 })}<div class="top">${daySwitch()}<div class="row">${icon('kit', 'Твоя форма: цвета и экран', 'kit')}${icon('set', 'Настройки', 'set')}</div></div>
  <div class="cap"><div class="hd"><h1>${dayTitle(s, due)}</h1>${s && !need ? icon('pen', 'Изменить отметку', 'open') : ''}</div>${s ? `<div class="mets">${metric(s.s + '<small> из 100</small>', 'готовность')}${metric(n1(c.sleep), (c.sleep % 1 ? 'часа' : pl(c.sleep, ['час', 'часа', 'часов'])) + ' сна')}${st.n ? metric(st.n, pl(st.n, ['неделя', 'недели', 'недель']) + ' подряд') : ''}</div>${need ? '' : `<small>${s.why.join('. ')}.</small>`}` : ''}</div></header>
  <div class="w">${s?.mode === 'stop' ? '<section class="alert"><h2>Сначала разберись с болью</h2><p>Если она сильная, новая или не проходит, покажись врачу. При боли в груди, одышке в покое или обмороке звони 103 или 112.</p></section>' : ''}${need && !on.includes('coach') ? `<section>${vCheck()}</section>` : ''}${on.map(b => PART[b](x)).join('')}</div>`;
}
