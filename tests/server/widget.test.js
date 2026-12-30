import { test } from 'node:test';
import { deepEqual, equal, ok } from 'node:assert/strict';
import { world } from './people.js';
const { summary } = await import('../../server/day.js');

const day = k => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(Date.now() - k * 864e5), PROF = { sex: 'm', goal: 'gain', lvl: 'mid', eq: 'g', days: 3, wake: '07:00', age: 25, cm: 180, kg: 80, goalKg: 0 };
const put = (w, docs) => w.ask('POST', '/api/sync', { since: 0, tz: 'Asia/Tokyo', put: docs }), open = async (w, more = '') => w.ask('GET', `/widget/${(await w.json('POST', '/api/link/widget')).link}${more}`, undefined, 0);

test('виджет: остаток еды, вода и тренировка того дня, который сейчас у человека', async () => {
  const w = world(); await put(w, { profile: PROF, 'f-1': { t: 'f', id: 'f-1', day: day(0), at: 1, n: 'Суп', k: 600, p: 30, f: 10, c: 80 }, 'f-0': { t: 'f', id: 'f-0', day: day(1), at: 1, n: 'Вчера', k: 900, p: 1, f: 1, c: 1 }, 'h-1': { t: 'h', id: 'h-1', day: day(0), at: 1, ml: 500 } });
  const d = await (await open(w)).json(); equal(d.day, day(0)); equal(d.food[0], 600); ok(d.food[1] > 2000); deepEqual(d.water, [500, 2000]); equal(d.gym.k, 'go'); ok(d.gym.n > 3 && d.line.includes(' мин'));
  ok(d.text.includes('Вода 0,5 из 2 л') && d.text.includes('Осталось'), d.text); equal(d.undo, false);
});
test('спрятанные калории не видны и в виджете', async () => { const w = world(); await put(w, { profile: { ...PROF, hide: 1 }, 'f-1': { t: 'f', id: 'f-1', day: day(0), at: 1, n: 'Суп', k: 600, p: 30, f: 10, c: 80 } }); const d = await (await open(w)).json(); ok(!/ккал|белок|600/i.test(d.text)); ok(!d.food && !d.protein) });
test('боль и болезнь без разрешения врача: тренировку не зовём делать', async () => {
  const w = world(); await put(w, { profile: PROF, ['c-' + day(0)]: { t: 'c', id: 'c-' + day(0), day: day(0), at: 1, sleep: 8, en: 4, st: 2, pain: 'other' } }); equal((await (await open(w)).json()).gym.k, 'stop'); await put(w, { profile: { ...PROF, flags: ['heart'] } }); equal((await (await open(w)).json()).gym.k, 'lock');
});
test('адрес виджета только читает сводку, чужой и пустой не открываются', async () => { const w = world(); equal((await w.ask('GET', '/widget/чужой', undefined, 0)).status, 404); equal((await open(w)).status, 404); await put(w, { profile: PROF }); const { link } = await w.json('POST', '/api/link/widget'); equal((await w.ask('POST', '/health/' + link, { steps: 5000 }, 0)).status, 404) });
test('нажатие на виджете: вода и перекус записываются сразу, последнее отменяется, остальное по этому адресу нельзя', async () => {
  const w = world(); await put(w, { profile: PROF }); const { link } = await w.json('POST', '/api/link/widget'), tap = async what => { const r = await w.ask('POST', `/widget/${link}/${what}`, undefined, 0); return r.status === 200 ? r.json() : r.status }, all = async t => Object.values((await w.json('POST', '/api/sync', { since: 0, put: {} })).docs).filter(d => d?.t === t);
  equal((await tap('water')).water[0], 250); const d = await tap('k200'); equal(d.food[0], 200); equal(d.undo, true); equal((await all('f'))[0].day, day(0)); const back = await tap('undo'); equal(back.food[0], 0); equal(back.water[0], 250); equal(back.undo, false); equal((await tap('undo')).water[0], 250);
  for (const bad of ['erase', 'constructor', '']) equal(await tap(bad), 400, bad); equal((await w.ask('POST', '/widget/чужой/water', undefined, 0)).status, 404); equal((await all('h')).length, 1);
});

test('два месяца плотных записей: сводка та же, что по всем записям сразу', async () => {
  for (const [k, prof] of [{}, { goal: 'lose', sex: 'f', kg: 68, cm: 166, days: 4 }, { eq: 'h', lvl: 'new', days: 2 }].entries()) {
    const w = world(), docs = { profile: { ...PROF, ...prof } }, add = (t, d, o, i) => { const at = Date.parse(day(d) + 'T09:00:00Z') + i * 6e4, id = `${t}-${at.toString(36)}${i.toString(36).padStart(4, '0')}`; docs[id] = { t, id, day: day(d), at, ...o } };
    // Последние тридцать дней без тренировок, но с едой и водой: старые тренировки всё равно должны быть видны
    for (let d = 60; d >= 0; d--) { docs['c-' + day(d)] = { t: 'c', id: 'c-' + day(d), day: day(d), at: 1, sleep: 7, en: 4, st: 2, pain: 'no', kg: 80 - d / 40 }; docs['p-' + day(d)] = { t: 'p', id: 'p-' + day(d), day: day(d), at: 1, steps: 11000 }; for (let i = 0; i < 6; i++) add('f', d, { n: 'Еда', k: 400, p: 25, f: 12, c: 45 }, i); for (let i = 6; i < 16; i++) add('h', d, { ml: 200 }, i); if (d > 30 && d % 2) { for (let i = 16; i < 30; i++) add('s', d, { x: ['sq', 'bp', 'row'][i % 3], w: 60, r: 8, q: 2 }, i); add('done', d, { i: (d >> 1) % 3, pl: 'gym', min: 60 }, 31) } }
    const all = Object.entries(docs); for (let i = 0; i < all.length; i += 150) await put(w, Object.fromEntries(all.slice(i, i + 150))); const { text, undo, ...got } = await (await open(w)).json(); deepEqual(got, JSON.parse(JSON.stringify(summary(docs, day(0)))), k);
  }
});
test('кнопки для Android: программа берёт их по адресу, и каждая записывает', async () => {
  const w = world(); await put(w, { profile: PROF }); const { link } = await w.json('POST', '/api/link/widget'), get = async at => w.ask('GET', `/widget/${link}/${at}`, undefined, 0), file = await (await get('buttons')).json(), keys = file.categories[0].shortcuts;
  ok(file.version >= 90 && file.compatibilityVersion <= file.version); const ids = [file.categories[0].id, ...keys.map(k => k.id)]; ok(ids.every(v => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v))); equal(new Set(ids).size, 4);
  const now = async k => { equal(k.method, 'POST'); const u = new URL(k.url), r = await w.ask('POST', u.pathname, undefined, 0); equal(r.status, 200, k.name); const d = await r.json(); return [d.water[0], d.food[0]] };
  deepEqual(await now(keys[0]), [250, 0]); deepEqual(await now(keys[1]), [250, 200]); deepEqual(await now(keys[2]), [250, 0]); equal((await get('water')).status, 400);
});
