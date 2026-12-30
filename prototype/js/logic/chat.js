// Что можно сделать из чата одной кнопкой. ИИ пишет код [[что:значение]], здесь его проверяют и дают подпись.
// Всё, чего нет в списке, выбрасываем. Калории, веса и объём потом считают правила, а не ИИ.
const CARDIO = ['wlk', 'run', 'bike', 'rowe', 'rope', 'mcl', ...Object.keys(ACTIVE)], low = s => s[0].toLowerCase() + s.slice(1);
const OWN = { home: 'Дома есть', trip: 'В поездке есть', out: 'На улице есть' }, THINGS = ['pull', 'dip', 'bench', 'chair', 'table', 'pack', 'rope'];
const within = (v, a, b) => v !== '' && +v >= a && +v <= b;
const PAST = { 'Записать воду': 'Вода', 'Записать вес': 'Вес', 'Записать шаги': 'Шаги', 'Записать': 'Записано', 'Отметить сон': 'Сон', 'Отметить': 'Отмечено', 'Сделать упор': 'Упор', 'Больше не предлагать': 'Больше не предлагаю', 'Не предлагать': 'Не предлагаю', 'Всегда беречь': 'Берегу', 'Перестроить': 'План перестроен', 'Уложиться в': 'План на', 'Убрать нагрузку': 'Нагрузка убрана', 'Закрыть тренировку': 'Тренировка закрыта', 'Закончить поездку': 'Поездка закончена', 'Снять отметку о боли': 'Отметка снята', 'Поменять цель': 'Цель', 'Спрятать калории и вес': 'Калории и вес спрятаны', 'Учесть': 'Учтено' };
const Chat = {
  /** Составные значения: части через «|», поля через «;». */
  rows: v => String(v).split('|').map(r => r.split(';').map(s => s.trim())),
  /** Еда из кода. Проверяем так же, как ответ ИИ на снимок. */
  meal: v => Meal.clean(Chat.rows(v).map(([n, g, k, p, f, c]) => ({ n, g, k, p, f, c }))).items,
  pack: items => items.map(i => [i.n.replace(/[;|[\]]/g, ' '), i.g, ...'kpfc'.split('').map(q => i.per[q])].join(';')).join('|'),
  /** Подходы из кода: запись на каждый. Пусто, если хоть одно число не похоже на правду. */
  sets(v) {
    const out = []; for (const [x, w, r, n = '1', q = '2'] of Chat.rows(v)) { if (!Object.hasOwn(EX, x) || EX[x].p === 'cardio' || !within(w, 0, 600) || !within(r, 1, 600) || !within(n, 1, 12)) return []; for (let i = 0; i < Math.round(n); i++) out.push({ x, w: EX[x].inc ? +w : 0, r: Math.round(r), q: clamp(Math.round(q) || 0, 0, 3) }) }
    return out.length <= 40 ? out : [];
  },
  /** «bp;80;8;183» → что поднимал раньше и сколько дней назад это было. null: такого не бывает. */
  past(v) { const [[x, w, r, n = '0']] = Chat.rows(v); return Object.hasOwn(EX, x) && EX[x].r && !EX[x].u && within(w, EX[x].inc ? 1 : 0, 400) && within(r, 1, 100) && within(n, 0, 7300) ? { x, w: EX[x].inc ? +w : 0, r: Math.round(r), n: Math.round(n) } : null },
  /** «2027-01-05» или «2026-12-28..2027-01-05» → { from, to }. Если поездка через Новый год, а год тот же, чиним сами: ИИ на этом ошибается. */
  dates(v) {
    const a = v.split('..'); if (a.length > 2 || !a.every(x => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x))) return {};
    const from = a.length > 1 ? a[0] : null; let to = a.at(-1); if (from && to < from) { to = +to.slice(0, 4) + 1 + to.slice(4); if (gap(from, to) > 120) return {} } return { from, to };
  },
  /** «trip;band=2» → снаряды во всех местах. В поездке есть только то, что взяли, дома и на улице новое добавляется к старому. null: такого не бывает. */
  gear(prof, v) {
    const [pl, ...rest] = v.split(';').map(s => s.trim()), add = { db: [], kb: [], band: [] }; if (!OWN[pl] || !rest.length) return null;
    for (const s of rest) {
      const [k, x = ''] = s.split('='), a = x.split(','); if (k in add && a.every(n => k === 'band' ? /^[123]$/.test(n) : within(n, .5, 100))) add[k] = a.map(Number); else if (THINGS.includes(k) && x === '1' || k === 'dbn' && /^[12]$/.test(x)) add[k] = +x; else return null;
    }
    const t = About.kit({ t: pl, g: add }); if (!t.startsWith('Есть ')) return null;
    const was = pl === 'trip' ? PLACE.trip[1] : Plan.gear(prof, pl), all = { ...was, ...add }; for (const k of ['db', 'kb', 'band']) all[k] = [...new Set([...(was[k] || []), ...add[k]])].sort((a, b) => a - b);
    return { all: { ...prof.gear, [pl]: all }, t: `${OWN[pl]}: ${t.replace(/^Есть |\.$/g, '')}` };
  },
  groups: v => v.split(',').map(s => s.trim()),
  ACT: {
    food: v => { const m = Chat.meal(v); return m.length && `Записать: ${kc(Meal.total(m).k)} ккал` }, water: v => within(v, 50, 3000) && `Записать воду: ${+v} мл`, sets: v => { const n = Chat.sets(v).length; return n && `Записать ${cnt(n, SETS)}` },
    past: v => { const p = Chat.past(v); return p && `Учесть: ${low(EX[p.x].n)}${p.w ? ` ${n2(p.w)} кг` : ''} × ${p.r}${p.n ? `, перерыв ${ago(p.n)}` : ''}` },
    cardio: v => { const [[x, m]] = Chat.rows(v); return CARDIO.includes(x) && within(m, 1, 600) && `Записать: ${low(moveName(x))}, ${cnt(Math.round(m), MIN)}` }, steps: v => within(v, 1, 100000) && `Записать шаги: ${kc(+v)}`, sleep: v => within(v, .5, 16) && `Отметить сон: ${n1(+v)} ч`, kg: v => within(v, 30, 300) && `Записать вес: ${n1(+v)} кг`,
    focus: v => { const g = Chat.groups(v); return v === 'none' ? 'Без упора, всё поровну' : g.length <= CFG.focusMax && g.every(k => Object.hasOwn(GROUP, k)) && `Сделать упор: ${g.map(k => GROUP[k][0].toLowerCase()).join(', ')}` },
    swap: v => { const [a, b] = v.split('>').map(s => s.trim()), ok = x => Object.hasOwn(EX, x); return ok(a) && (b === undefined ? `Заменить: ${low(EX[a].n)}` : ok(b) && `Вместо «${EX[a].n}» поставить «${EX[b].n}»`) },
    avoid: v => Object.hasOwn(EX, v) && `Больше не предлагать: ${low(EX[v].n)}`, show: v => Object.hasOwn(EX, v) && `Показать: ${low(EX[v].n)}`,
    place: v => ({ gym: 'Перестроить под зал', home: 'Перестроить под дом', trip: 'Перестроить под поездку', out: 'Перестроить под улицу' })[v], sheet: v => ({ trip: 'Указать даты поездки', gear: 'Указать мои снаряды', check: 'Отметить сон и боль', eat: 'Чем добрать день' })[v],
    trip: v => { if (v === 'off') return 'Закончить поездку'; const { from, to } = Chat.dates(v), s = x => `${+x.slice(8)}.${x.slice(5, 7)}`; return to && `Поездка ${from ? `с ${s(from)} ` : ''}до ${s(to)}` }, time: v => within(v, 15, 120) && `Уложиться в ${+v} ${pl(+v, ['минуту', 'минуты', 'минут'])}`, pain: v => v === 'other' ? 'Закрыть тренировку на сегодня' : v === 'no' ? 'Снять отметку о боли' : ['knee', 'back', 'shoulder', 'arm'].includes(v) && `Убрать нагрузку: ${PAIN[v].toLowerCase()}`,
    hurt: v => ['knee', 'back', 'shoulder', 'arm'].includes(v) && `Всегда беречь: ${PAIN[v].toLowerCase()}`, no: v => { const g = Chat.groups(v); return g.every(k => Object.hasOwn(DIET, k)) && `Не предлагать: ${g.map(k => DIET[k][0].toLowerCase()).join(', ')}` }, flag: v => Object.hasOwn(FLAG, v) && `Отметить: ${low(FLAG[v])}`, gear: v => Chat.gear({}, v)?.t, hide: v => v === '1' && 'Спрятать калории и вес', days: v => within(v, 2, 6) && `Тренировок в неделю: ${+v}`, goal: v => Object.hasOwn(GOAL, v) && `Поменять цель: ${low(GOAL[v])}`, tab: v => ({ gym: 'Открыть тренировку', food: 'Открыть еду', body: 'Открыть прогресс' })[v],
  },
  /** Записи, которые появятся от кнопки. Здесь только то, что просто добавляется в день. */
  DOC: {
    food: v => [Meal.doc(Chat.meal(v))], water: v => [{ t: 'h', ml: Math.round(v) }], sets: v => Chat.sets(v).map(s => ({ t: 's', ...s })),
    cardio: v => { const [[x, m]] = Chat.rows(v); return [{ t: 'k', x, min: Math.round(m) }] },
  },
  /** То же действие, но на вчера: если такое вообще можно записать задним числом. */
  late: a => ['food', 'water', 'sets', 'cardio', 'steps', 'kg'].includes(a.k) ? { ...a, l: a.l + ', вчера', y: 1 } : a,
  label: (k, v) => Object.hasOwn(Chat.ACT, k) && Chat.ACT[k](v) || '',
  /** Подпись кнопки, которую уже нажали: «Записать вес: 80 кг» → «Вес: 80 кг». */
  done: t => { const a = Object.keys(PAST).find(k => t.startsWith(k)); return (a ? PAST[a] + t.slice(a.length) : t).replace('» поставить «', '» теперь «') },
  /** Ответ ИИ → чистый текст и разрешённые кнопки. «/1» после кода значит вчера. */
  read(text) {
    // Короткая подводка между кодами («исправлю дату:») без кода не имеет смысла
    const acts = [], t = String(text ?? '').replace(/(\]\])[^[\]]{0,80}:\s*(?=\[\[)/g, '$1').replace(/\[\[\s*(\w+)(\/1)?\s*:\s*([^[\]]{1,900}?)\s*\]\]/g, (_, k, y, v) => {
      const l = Chat.label(k, v); if (!l) return ''; const i = acts.findIndex(a => a.k === k && (a.v === v || k === 'trip'));
      acts[i < 0 ? acts.length : i] = y ? Chat.late({ k, v, l }) : { k, v, l }; return '';
    });
    // Недописанный код в конце тоже прячем: ответ приходит по частям
    return { t: t.replace(/\[\[[^\]]*(\]\]|\]?$)/g, '').replace(/[ \t]+/g, ' ').replace(/ \n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), acts: acts.slice(0, 3) };
  },
  /** Что изменилось после кнопки, числами из правил. was и now: журнал до и после. */
  did(was, now, d, k) {
    const P = now.prof; if (k === 'days') return `Теперь ${cnt(+P.days, ['тренировка', 'тренировки', 'тренировок'])} в неделю: ${Plan.split(P).map(t => t[0].toLowerCase()).join(', ')}.`; if (k === 'goal') return `${About.plan(now, d)[0].join('. ')}`;
    const g = P.focus?.length ? P.focus : was.prof.focus || [], a = Plan.volume(was, d), b = Plan.volume(now, d); return `Перестроил программу. Подходов в неделю: ${g.map(x => `${GROUP[x][0].toLowerCase()} ${n1(b[x] || 0)}${b[x] !== a[x] ? ` вместо ${n1(a[x] || 0)}` : ''}`).join(', ')}.`;
  },
};
/** Ответ кода: слова и кнопки. Кнопку с невозможным значением выбрасываем. */
const say = (t, ...a) => ({ t, acts: a.map(([k, v]) => ({ k, v, l: Chat.label(k, v) })).filter(a => a.l) });
