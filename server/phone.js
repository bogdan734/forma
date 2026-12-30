import { isZone } from './zone.js';

// Что телефон знает о человеке. Берём только то, чем пользуется программа: шаги, сон, вес и кардио
const MOVE = [[/\b(run|jog)/, 'run'], [/\b(walk|hik)/, 'wlk'], [/\b(bik|bicyc|cycl)/, 'bike'], [/\brow/, 'rowe'], [/\brope/, 'rope']], DAY = /^\d{4}-\d\d-\d\d$/;
const round = v => Math.round(v * 10) / 10, list = v => Array.isArray(v) ? v.filter(e => e && typeof e === 'object') : [];
/** «8 421», «80,25 кг» → число. */
const number = v => { const n = parseFloat(String(v ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0 };
const between = (v, a, b) => v >= a && v <= b, kind = e => { const s = String(e.name ?? e.type ?? '').toLowerCase().replace(/_/g, ' '); return MOVE.find(([re]) => re.test(s))?.[1] };

/** Сон из «Команд»: часы, минуты, секунды, «7:23:10» или «7 ч 23 мин» → часы. */
export function hours(v) {
  const t = String(v ?? '').trim(), clock = t.match(/^(\d+):(\d\d)/), h = t.match(/(\d+(?:[.,]\d+)?)\s*(?:ч|h)/i), m = t.match(/(\d+)\s*(?:м|m)/i), n = number(t);
  const s = clock ? +clock[1] + clock[2] / 60 : h || m ? (h ? number(h[1]) : 0) + (m ? m[1] / 60 : 0) : n <= 24 ? n : n <= 1440 ? n / 60 : n / 3600; return between(s, .5, 16) ? round(s) : null;
}

/** Сон из моста: пробуждения не считаем. */
const asleep = s => { const a = list(s.stages).filter(x => !/awake|out_of_bed|unknown/i.test(x.stage)).reduce((n, x) => n + number(x.duration_seconds), 0); return (a || number(s.duration_seconds)) / 3600 };
/** Часы и телефон присылают одно и то же дважды. Из кусков, которые накладываются по времени, остаётся самый длинный. from и to в минутах. */
const longest = (a, from, to) => a.toSorted((x, y) => to(y) - from(y) - to(x) + from(x)).reduce((kept, x) => kept.some(y => from(x) < to(y) && from(y) < to(x)) ? kept : [...kept, x], []);
const nights = sl => { const end = ([t]) => t.slice(0, 2) * 60 + +t.slice(3), a = Object.entries(sl), timed = a.filter(([t]) => t !== 'all'); return Object.fromEntries(timed.length ? longest(timed, e => end(e) - e[1] * 60, end) : a) };
const start = r => r.at / 6e4, finish = r => start(r) + r.min, single = runs => longest(runs, start, finish);

/** Письмо телефона → дни и кардио. today: какой день у человека сейчас. pieces: шаги пришли кусками, а не за день. */
export function fromPhone(body, today, zone) {
  // Один мост пишет местное время со сдвигом, другой по Гринвичу и отдельно называет пояс телефона
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: isZone(body.timezone) ? body.timezone : zone ?? 'UTC', dateStyle: 'short', timeStyle: 'short' }), here = t => { const s = String(t ?? ''); return s.endsWith('Z') && Date.parse(s) ? local.format(Date.parse(s)) : s };
  const days = {}, runs = [], known = d => DAY.test(d ?? '') && d <= today, set = (d, o) => { if (known(d)) days[d] = { ...days[d], ...o } }, of = t => here(t).slice(0, 10), at = t => here(t).slice(11, 16), steps = (d, v) => { if (between(number(v), 1, 1e5)) set(d, { steps: Math.round(number(v)) }) }; let pieces = false;
  if (Array.isArray(body.daily_totals)) for (const t of list(body.daily_totals)) steps(t.date, t.steps);
  else if (Array.isArray(body.steps)) for (const s of list(body.steps)) {
    // Мост шлёт только новое. Если это не итог дня, а кусок, сумма вышла бы неверной
    if (at(s.start_time) === '00:00' && Date.parse(s.end_time) - Date.parse(s.start_time) >= 2 * 36e5) steps(of(s.start_time), s.count); else if (number(s.count)) pieces = true;
  } else steps(body.day ?? today, body.steps);
  if (Array.isArray(body.sleep)) for (const s of list(body.sleep)) { const h = asleep(s), d = of(s.session_end_time); if (between(h, .3, 16) && known(d)) set(d, { sl: nights({ ...days[d]?.sl, [at(s.session_end_time)]: round(h) }) }) }
  else if (hours(body.sleep)) set(body.day ?? today, { sl: { all: hours(body.sleep) } });
  for (const w of list(body.weight).sort((a, b) => a.time < b.time ? -1 : 1)) if (between(number(w.kilograms), 30, 300)) set(of(w.time), { kg: round(number(w.kilograms)) });
  if (between(number(body.kg), 30, 300)) set(body.day ?? today, { kg: round(number(body.kg)) });
  for (const e of list(body.exercise)) { const x = kind(e), min = Math.round(number(e.duration_seconds) / 60), d = of(e.start_time); if (x && between(min, 3, 600) && known(d)) runs.push({ id: `k-p${(d + at(e.start_time)).replace(/\D/g, '')}`, day: d, at: Date.parse(e.start_time), x, min }) }
  return { days, runs: single(runs), pieces };
}

/** Записать присланное. Что человек исправил или удалил, телефон не трогает. */
export async function fromHealth(store, body, today, zone) {
  const { days, runs, pieces } = fromPhone(body, today, zone), now = Date.now(), sent = runs.length ? Object.values(await store.recent()).filter(r => r.id?.startsWith('k-p')) : [];
  await store.edit([...Object.keys(days).map(d => 'p-' + d), ...runs.map(r => r.id)], was => {
    const put = {};
    for (const [d, o] of Object.entries(days)) { const id = 'p-' + d, old = was[id]; if (old === null) continue; put[id] = { t: 'p', id, day: d, ...old, ...o, sl: nights({ ...old?.sl, ...o.sl }), at: now } }
    for (const r of runs) if (was[r.id] === undefined && !sent.some(s => start(s) < finish(r) && start(r) < finish(s))) put[r.id] = { t: 'k', ...r };
    return put;
  });
  await store.note(me => ({ ...me, phone: { at: now, pieces } }));
}
