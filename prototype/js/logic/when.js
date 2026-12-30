// Слова о времени → дни, минуты и даты. Фраза приходит уже причёсанной: строчные буквы, без запятых, числа цифрами.
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'ма[йя]', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'], WEEKDAY = ['понедельник', 'вторник', 'сред', 'четверг', 'пятниц', 'суббот', 'воскресень'];
const When = {
  LONG: { дн: 1, ден: 1, недел: 7, месяц: 30.4, год: 365, лет: 365 }, UNIT: '(дн|ден|недел|месяц|год(?!н)|лет(?![а-я]))',
  /** Длина после слова w: «на 10 дней», «через две недели», «за месяц». 0: длины нет. */
  span(t, w) { if (new RegExp(`(^| )${w} полгода`).test(t)) return 183; const m = t.match(new RegExp(`(?:^| )${w} (?:(\\S+) )?${When.UNIT}`)); return m ? Math.round((m[1] ? +m[1] || 0 : 1) * When.LONG[m[2]]) : 0 },
  /** «полгода не занимался», «бросил 3 месяца назад» → дни. */
  since(t) { if (/полгода/.test(t)) return 183; const m = t.match(new RegExp(`(?:(\\S+) )?${When.UNIT}`)); return m ? Math.round((+m[1] || 1) * When.LONG[m[2]]) : 0 },
  /** «полчаса», «1 час 20 минут» → минуты. «В 7 часов» это время на часах, его не считаем. */
  minutes(t) {
    if (/полчаса/.test(t)) return 30; const s = t.replace(/(^| )(в|к|до|с|после) \d+ час\S*/g, ' '), h = s.match(/(?:^| )(?:(\S+) )?(?:час(?:а|ов|ик)?|ч)(?= |$)/), m = s.match(/(\d+(?:\.\d+)?) ?мин|(?:^| )минут[ауе](?= |$)/), tail = s.match(/час (\d{1,2})$/);
    return (h ? (+h[1] || 1) * 60 : 0) + (m ? +(m[1] ?? 1) : 0) + (tail && !m ? +tail[1] : 0);
  },
  /** «спал с 23 до 7», «лёг в 11, встал в 7» → часы сна. 0: времени в словах нет. */
  NIGHT: /(?:^| )(?:с|лег[а-я]*(?: спать)? в|(?:за|у)снула? в) (\d{1,2})(?: ([0-5]\d))?(?: (?:ночи|вечера|утра|часов))?(?: .*?)? (?:до|встала? в|проснул[а-я]* в|подъем в) (\d{1,2})(?: ([0-5]\d))?(?= |$)/,
  night(t) {
    const m = t.match(When.NIGHT); if (!m) return 0;
    const [a, b] = [+m[1] + (m[2] || 0) / 60, +m[3] + (m[4] || 0) / 60], h = (b - a + 24) % 24; return h > 14 && a <= 12 ? h - 12 : h;
  },
  /** Ближайшее такое число, начиная с дня d. Пусто, если такого числа нет. */
  date(n, month, d) { const m = MONTHS.findIndex(s => new RegExp('^' + s).test(month)) + 1, s = `-${String(m).padStart(2, 0)}-${String(n).padStart(2, 0)}`, y = +d.slice(0, 4), v = (y + s >= d ? y : y + 1) + s; return m && n > 0 && n < 32 && shift(v, 0) === v ? v : '' },
  /** Поездка: «послезавтра на 10 дней», «со среды неделю», «с 5 по 12 января», «до воскресенья». Пусто, если конец не ясен. now: начало не названо, считать с этого дня. */
  trip(t, d, now) {
    const day = (words, from, far) => { const m = t.match(new RegExp(`(?:^| )(?:${words}) (${WEEKDAY.join('|')})`)); return m && shift(from, (WEEKDAY.indexOf(m[1]) - gap(monday(from), from) + 7 - far) % 7 + far) }, date = (words, from) => { const m = t.match(new RegExp(`(?:^| )(?:${words}) (\\d+) ([а-я]+)`)); return m && When.date(+m[1], m[2], from) };
    // «На выходные»: с сегодняшнего дня, если уже там, иначе с субботы
    if (/на выходн/.test(t)) { const sun = shift(monday(d), 6), sat = shift(sun, -1); return `${d < sat && !/уехал|(^| )я на/.test(t) ? sat : d}..${sun}` }
    const two = t.match(/(?:^| )со? (\d+)(?: ([а-я]{3,}))? (?:по|до) (\d+)(?: ([а-я]+))?/), ok = (a, b) => a && b && b >= a && gap(a, b) <= 120 ? `${a}..${b}` : '';
    if (two) { const a = When.date(+two[1], two[2] || two[4] || '', d); return ok(a, a && When.date(+two[3], two[4] || two[2] || '', a)) }
    const far = /послезавтра/.test(t) ? 2 : /завтра/.test(t) ? 1 : When.span(t, 'через'), from = far ? shift(d, far) : day('со?|во?', d, 1) || [...t.matchAll(/(?<!(?:^| )(?:до|по)) (\d+) ([а-я]{3,})/g)].map(m => When.date(+m[1], m[2], d)).find(Boolean), end = day('по|до', from || d, from ? 0 : 1) || date('по|до|вернусь|вернемся|обратно', from || d); if (end) return from ? ok(from, end) : end;
    const s = t.replace(/(^| )через (\S+ )?(дн|ден|недел|месяц)\S*/, ' '), m = s.match(/(?:^| )(?:(\S+) )?(дн(?:я|ей)|недел[юиь]|месяц[а-я]*)(?= |$)/), n = When.span(s, 'на') || (m ? (+m[1] || (/[юц]$/.test(m[2]) ? 1 : 0)) * When.LONG[Object.keys(When.LONG).find(k => m[2].startsWith(k))] : 0);
    const a = from || now; return a && n ? ok(a, shift(a, Math.round(n) - 1)) : '';
  },
};
