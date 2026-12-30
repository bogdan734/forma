import { test } from 'node:test';
import { deepEqual, equal, ok } from 'node:assert/strict';
import { fromPhone, hours } from '../../server/phone.js';
import { world } from './people.js';

const D = '2026-12-26';
// Так шлёт HC Webhook с Android: https://github.com/mcnaveen/health-connect-webhook/blob/main/docs/webhook.md
const BRIDGE = {
  timestamp: '2026-12-26T09:00:00+02:00', app_version: '1.9.30', timezone: 'Europe/Kyiv',
  steps: [{ count: 8421, start_time: '2026-12-25T00:00:00+02:00', end_time: '2026-12-26T00:00:00+02:00' }, { count: 1200, start_time: '2026-12-26T00:00:00+02:00', end_time: '2026-12-26T09:00:00+02:00' }],
  sleep: [{ session_end_time: '2026-12-26T07:10:00+02:00', duration_seconds: 28800, stages: [{ stage: 'awake', duration_seconds: 1800 }, { stage: 'light', duration_seconds: 16200 }, { stage: 'deep', duration_seconds: 10800 }] }],
  weight: [{ kilograms: 80.9, time: '2026-12-26T07:20:00+02:00' }, { kilograms: 80.4, time: '2026-12-26T07:25:00+02:00' }],
  exercise: [{ type: 'EXERCISE_TYPE_RUNNING', start_time: '2026-12-25T18:00:00+02:00', end_time: '2026-12-25T18:32:00+02:00', duration_seconds: 1920 }, { type: 'yoga', start_time: '2026-12-25T20:00:00+02:00', end_time: '2026-12-25T20:30:00+02:00', duration_seconds: 1800 }],
  heart_rate: [{ bpm: 72, time: '2026-12-26T07:00:00+02:00' }],
};

test('Android: шаги за день, сон без пробуждений, последний вес, пробежка. Пульс не берём', () => {
  deepEqual(fromPhone(BRIDGE, D), { days: { '2026-12-25': { steps: 8421 }, [D]: { steps: 1200, sl: { '07:10': 7.5 }, kg: 80.4 } }, runs: [{ id: 'k-p202612251800', day: '2026-12-25', at: Date.parse('2026-12-25T18:00:00+02:00'), x: 'run', min: 32 }], pieces: false });
});
// Так шлёт Life Dashboard с Android и с iPhone: https://github.com/owen282000/life-dashboard-companion-app/blob/main/docs/webhook.md
const LIFE = {
  timestamp: '2026-12-26T07:15:02.481Z', timezone: 'Europe/Kyiv', app_version: '1.36.2', source: 'health_connect', sequence: 1842,
  daily_totals: [{ date: '2026-12-25', steps: 8421, distance_meters: 6210.4 }, { date: '2026-12-26', steps: 1204 }, { date: '2026-12-24', distance_meters: 10.0 }],
  steps: [{ count: 412, start_time: '2026-12-26T06:00:00Z', end_time: '2026-12-26T07:00:00Z', uuid: 'a', source: 'com.fitbit.FitbitMobile' }],
  sleep: [{ session_end_time: '2026-12-25T22:40:00Z', duration_seconds: 7200, stages: [] }, { session_end_time: '2026-12-26T05:10:00Z', duration_seconds: 21600, stages: [{ stage: 'awake_in_bed', duration_seconds: 1800 }, { stage: 'rem', duration_seconds: 19800 }] }],
  weight: [{ kilograms: 80.4, time: '2026-12-25T22:30:00Z' }],
  exercise: [{ type: '56', name: 'running', start_time: '2026-12-25T22:15:00Z', end_time: '2026-12-25T22:47:00Z', duration_seconds: 1920 }, { type: '13', name: 'calisthenics', title: 'crunches', start_time: '2026-12-25T16:00:00Z', duration_seconds: 1800 }],
};
test('Life Dashboard: шаги из итога за день, время по поясу телефона, а не по Гринвичу', () => {
  deepEqual(fromPhone(LIFE, D, 'Asia/Tokyo'), { days: { '2026-12-25': { steps: 8421 }, [D]: { steps: 1204, sl: { '00:40': 2, '07:10': 5.5 }, kg: 80.4 } }, runs: [{ id: 'k-p202612260015', day: D, at: Date.parse('2026-12-25T22:15:00Z'), x: 'run', min: 32 }], pieces: false });
  const { timezone, ...old } = LIFE; equal(fromPhone(old, D, 'Europe/Kyiv').runs[0].day, D); equal(fromPhone({ ...LIFE, timezone: 'Марс/База' }, D, 'Europe/Kyiv').runs[0].day, D);
  deepEqual(fromPhone({ ...old, exercise: [{ type: 'cycling', start_time: '2026-12-26T06:00:00Z', duration_seconds: 1800 }, { type: 'crunch', start_time: '2026-12-26T08:00:00Z', duration_seconds: 1800 }] }, D, 'UTC').runs.map(r => r.x), ['bike']);
});
test('часы и телефон прислали одно и то же: ночь и пробежка считаются один раз', async () => {
  const run = (at, min) => ({ type: '56', name: 'running', start_time: at, duration_seconds: min * 60 }), night = (at, h) => ({ session_end_time: at, duration_seconds: h * 3600, stages: [] });
  const one = fromPhone({ timezone: 'UTC', sleep: [night('2026-12-26T06:50:00Z', 7), night('2026-12-26T07:10:00Z', 7.5), night('2026-12-26T14:30:00Z', 1)], exercise: [run('2026-12-26T08:01:00Z', 30), run('2026-12-26T08:00:00Z', 33), run('2026-12-26T18:00:00Z', 20)] }, D);
  deepEqual(one.days[D].sl, { '07:10': 7.5, '14:30': 1 }); deepEqual(one.runs.map(r => [r.id, r.min]).sort(), [['k-p202612260800', 33], ['k-p202612261800', 20]]);
  const w = world(), l = await link(w), send = b => w.ask('POST', '/health/' + l, { timezone: 'UTC', ...b }, 0); await send({ sleep: [night('2026-12-26T06:50:00Z', 7)], exercise: [run('2026-12-26T08:01:00Z', 30)] }); await send({ sleep: [night('2026-12-26T07:10:00Z', 7.5)], exercise: [run('2026-12-26T08:00:00Z', 33), run('2026-12-26T18:00:00Z', 20)] });
  const d = await docs(w); deepEqual(d['p-2026-12-26'].sl, { '07:10': 7.5 }); deepEqual(Object.keys(d).filter(k => k[0] === 'k').sort(), ['k-p202612260801', 'k-p202612261800']);
});
test('пробное письмо: чисел нет, но приложение видит, что телефон на связи', async () => { const w = world(), l = await link(w); equal((await w.ask('POST', '/health/' + l, { test: true, message: 'ping', source: 'health_connect', timestamp: '2026-12-26T07:15:02Z' }, 0)).status, 200); ok((await w.json('GET', '/api/phone')).at); deepEqual(await docs(w), {}) });
test('шаги кусками не складываем в неверный день, а говорим, что поправить', () => {
  const r = fromPhone({ steps: [{ count: 300, start_time: '2026-12-26T10:00:00+02:00', end_time: '2026-12-26T10:15:00+02:00' }, { count: 200, start_time: '2026-12-26T00:00:00+02:00', end_time: '2026-12-26T00:15:00+02:00' }] }, D); deepEqual([r.days, r.pieces], [{}, true]);
});
test('iPhone: простые поля из «Команд», числа в любом виде', () => {
  deepEqual(fromPhone({ steps: '8 421', sleep: '7,4', kg: '80,25 кг' }, D).days, { [D]: { steps: 8421, sl: { all: 7.4 }, kg: 80.3 } }); deepEqual(fromPhone({ day: '2026-12-25', steps: 9000.6, sleep: '', kg: null }, D).days, { '2026-12-25': { steps: 9001 } });
  // «Команды» отдают сон по-разному: часы, минуты, секунды или «7:23:10»
  for (const [v, h] of [['7,4', 7.4], [443, 7.4], ['26580', 7.4], ['7:23:10', 7.4], ['7 ч 23 мин', 7.4], ['7h 23m', 7.4], ['', null], ['нет', null], [0, null], ['90 мин', 1.5]]) equal(hours(v), h, String(v));
});
test('невозможные числа и чужие дни отбрасываем', () => {
  deepEqual(fromPhone({ steps: 900000, sleep: 0, kg: 8 }, D).days, {}); deepEqual(fromPhone({ day: '2027-05-01', steps: 5000 }, D).days, {}); deepEqual(fromPhone({ day: 'вчера', steps: 5000 }, D).days, {}); deepEqual(fromPhone([], D).days, {}); deepEqual(fromPhone({ steps: [null, { count: 'x' }], sleep: [{}], weight: [{ kilograms: 'a' }], exercise: [{}] }, D).days, {});
});

const link = async (w, id = 1) => (await w.json('POST', '/api/link/health', undefined, id)).link, docs = async (w, id = 1) => (await w.json('POST', '/api/sync', { since: 0, put: {} }, id)).docs;
test('числа ложатся в общую базу, повтор ничего не удваивает', async () => {
  const w = world(), l = await link(w), send = b => w.ask('POST', '/health/' + l, b, 0); equal((await send(BRIDGE)).status, 200); await send(BRIDGE); const d = await docs(w);
  deepEqual(Object.keys(d).sort(), ['k-p202612251800', 'p-2026-12-25', 'p-2026-12-26']); equal(d['p-2026-12-26'].steps, 1200); deepEqual([d['k-p202612251800'].t, d['k-p202612251800'].x, d['k-p202612251800'].min], ['k', 'run', 32]);
  await send({ steps: [{ count: 5200, start_time: '2026-12-26T00:00:00+02:00', end_time: '2026-12-26T19:00:00+02:00' }] }); const e = (await docs(w))['p-2026-12-26']; deepEqual([e.steps, e.kg, e.sl], [5200, 80.4, { '07:10': 7.5 }]);
});
test('слово человека важнее: исправленные шаги и удалённую пробежку телефон не вернёт', async () => {
  const w = world(), l = await link(w), send = () => w.ask('POST', '/health/' + l, BRIDGE, 0); await send(); const was = (await docs(w))['p-2026-12-26'];
  await w.ask('POST', '/api/sync', { since: 0, put: { 'p-2026-12-26': { ...was, my: { steps: 9000 } }, 'k-p202612251800': null, 'p-2026-12-25': null } }); await send(); const d = await docs(w);
  equal(d['p-2026-12-26'].my.steps, 9000); equal(d['p-2026-12-26'].steps, 1200); equal(d['k-p202612251800'], null); equal(d['p-2026-12-25'], null);
});
test('чужой или отменённый адрес не принимает ничего, а приложение видит, когда телефон был на связи', async () => {
  const w = world(), l = await link(w); equal((await w.ask('POST', '/health/неверный', BRIDGE, 0)).status, 404); deepEqual(await w.json('GET', '/api/phone'), { linked: true, at: null, pieces: false });
  await w.ask('POST', '/health/' + l, { steps: [{ count: 300, start_time: '2026-12-26T10:00:00+02:00', end_time: '2026-12-26T10:15:00+02:00' }] }, 0); const s = await w.json('GET', '/api/phone'); ok(Date.now() - s.at < 5000 && s.pieces);
  await w.ask('DELETE', '/api/link/health'); equal((await w.ask('POST', '/health/' + l, BRIDGE, 0)).status, 404); equal((await w.json('GET', '/api/phone')).linked, false);
});
test('огромное письмо не принимаем', async () => { const w = world(), l = await link(w); equal((await w.ask('POST', '/health/' + l, { junk: 'я'.repeat(3_000_000) }, 0)).status, 413) });
