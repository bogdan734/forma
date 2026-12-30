import { Plan, Rules, mkLog, shift, sum } from '../build/logic.mjs';

const REST = { rest: 'Сегодня отдых', done: 'Тренировка закрыта', stop: 'Сегодня без тренировки', lock: 'Силовая ждёт разрешения врача' };
const space = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), litres = n => String(Math.round(n / 100) / 10).replace('.', ',');

/** Сводка дня для виджета и закреплённого сообщения. Кто спрятал калории, тот не увидит их и здесь. null: анкеты ещё нет. */
export function summary(docs, day) {
  const { profile, ...ev } = docs; if (!profile) return null;
  const L = mkLog(profile, ev), t = Rules.target(L, day), all = (k, f) => Math.round(sum(L.list(k, day), f)), gym = { k: Plan.due(L, day).k };
  if (gym.k === 'go') { const p = Plan.day(L, day); Object.assign(gym, { name: p.name, min: p.time, n: p.ex.length }) }
  return {
    day, gym, line: REST[gym.k] ?? `${gym.name}, ${gym.min} мин`, water: [all('h', 'ml'), Rules.water(L, day)], ...(profile.hide ? {} : { food: [all('f', 'k'), t.k], protein: [all('f', 'p'), t.p] }),
    steps: L.steps(day) ?? null, sleep: L.slept(day) ?? null, ready: Rules.state(L, day)?.s ?? null,
  };
}

/** Та же сводка словами: для закреплённого сообщения и простых виджетов. */
export const words = s => [
  s.line, s.food && (s.food[0] < s.food[1] ? `Осталось ${space(s.food[1] - s.food[0])} из ${space(s.food[1])} ккал` : `Цель по еде есть: ${space(s.food[0])} ккал`), s.protein && `Белок ${s.protein[0]} из ${s.protein[1]} г`,
  `Вода ${litres(s.water[0])} из ${litres(s.water[1])} л`, s.steps && `Шаги ${space(s.steps)}`,
].filter(Boolean).join('\n');

// Первый расчёт в новом процессе вчетверо дольше следующих. Делаем его при запуске на выдуманных записях: на запуск Cloudflare даёт секунду, а на запрос всего 10 мс
const D = '2026-01-12', old = [2, 4, 7].flatMap(k => { const day = shift(D, -k), o = (t, id, v) => ({ t, id, day, at: 1, ...v }); return [o('c', 'c-' + day, { sleep: 7, en: 3, st: 2, pain: 'no', kg: 80 }), o('done', 'd' + k, { i: k % 3, pl: 'gym' }), o('f', 'f' + k, { k: 600, p: 30, f: 20, c: 70 }), ...['sq', 'bp', 'row'].map(x => o('s', x + k, { x, w: 60, r: 8, q: 2 }))] });
summary({ profile: { sex: 'm', goal: 'gain', lvl: 'mid', eq: 'g', days: 3, wake: '07:00', age: 30, cm: 180, kg: 80 }, ...Object.fromEntries(old.map(r => [r.id, r])) }, D);
