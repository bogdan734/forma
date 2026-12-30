import { test } from 'node:test';
import { deepEqual, equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { botSecret } from '../../server/sign.js';
import { world, initData } from './people.js';

const PIC = 'data:image/jpeg;base64,' + 'A'.repeat(400);

test('пускает только с живой подписью Телеграма', async () => {
  const w = world(), as = data => w.ask('POST', '/api/sync', { since: 0, put: {} }, 0, { authorization: 'tma ' + data }).then(r => r.status);
  equal(await as(initData(7)), 200); equal(await as(initData(7, { token: '9:чужой' })), 401); equal(await as(initData(7, { age: 90_000 })), 401);
  equal(await as(initData(7).replace('%22id%22%3A7', '%22id%22%3A8')), 401); equal(await as(''), 401); equal((await w.ask('POST', '/api/sync', {}, 0)).status, 401);
});

test('без ключа бота никого не пускаем: такую подпись сделал бы любой', async () => {
  const w = world({ env: { TELEGRAM_BOT_TOKEN: '' } }), start = { update_id: 1, message: { text: '/start', from: { id: 7 }, chat: { id: 7, type: 'private' } } };
  equal((await w.ask('POST', '/api/sync', { since: 0, put: {} }, 0, { authorization: 'tma ' + initData(7, { token: '' }) })).status, 401); equal((await w.ask('POST', '/bot', start, 0, { 'x-telegram-bot-api-secret-token': botSecret('') })).status, 401);
});

test('мест больше нет: новый не заходит ни в приложение, ни к боту, а прежний работает', async () => {
  const w = world({ env: { PEOPLE: '1' } }), sync = async id => (await w.ask('POST', '/api/sync', { since: 0, put: { 'h-1': { ml: 250 } } }, id)).status; equal(await sync(1), 200); equal(await sync(2), 403);
  equal((await w.ask('POST', '/api/ai', { messages: [{ role: 'user', content: 'Привет' }] }, 2)).status, 403); equal(w.asked.length, 0); await w.bot({ text: '/start' }, 2); ok(/мест больше нет/.test(w.sent.at(-1).text));
  equal(await sync(1), 200); await w.ask('DELETE', '/api/me', undefined, 1); equal(await sync(2), 200);
});

test('запись с одного телефона видна на другом и не видна чужому', async () => {
  const w = world(); deepEqual(await w.json('POST', '/api/sync', { since: 0, put: { 'c-2026-12-26': { sleep: 8 } } }), { rev: 1, docs: { 'c-2026-12-26': { sleep: 8 } }, more: false, bad: [] });
  deepEqual((await w.json('POST', '/api/sync', { since: 0, put: {} })).docs, { 'c-2026-12-26': { sleep: 8 } }); deepEqual((await w.json('POST', '/api/sync', { since: 0, put: {} }, 2)).docs, {});
});

test('негодная запись не мешает остальным, а запрос не той формы отклоняется', async () => {
  const w = world(), r = await w.json('POST', '/api/sync', { since: 0, put: { 'f-1': { n: 'Суп' }, '../x': { n: 1 }, 'f-2': 'строка', big: { t: 'я'.repeat(120_000) } } });
  deepEqual([Object.keys(r.docs), r.bad.sort()], [['f-1'], ['../x', 'big', 'f-2']]);
  equal((await w.ask('POST', '/api/sync', { since: 0, put: Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['a' + i, { t: 'я'.repeat(90_000) }])) })).status, 400);
  for (const b of ['не json', '[]', '{"since":-1,"put":{}}', '{"since":0}', JSON.stringify({ since: 0, put: Object.fromEntries(Array.from({ length: 201 }, (_, i) => ['a' + i, {}])) })]) equal((await w.ask('POST', '/api/sync', b)).status, 400, b.slice(0, 30));
});

test('снимок: только картинка, не больше полутора мегабайт', async () => {
  const w = world(), put = b => w.ask('PUT', '/api/photo/b-1', b).then(r => r.status); equal(await put(PIC), 204); equal(await (await w.ask('GET', '/api/photo/b-1')).text(), PIC); equal((await w.ask('GET', '/api/photo/b-1', undefined, 2)).status, 404);
  equal((await w.ask('PUT', '/api/photo/x-1', PIC)).status, 400); equal(await put('<script>'), 400); equal(await put('data:image/jpeg;base64,' + 'A'.repeat(1_600_000)), 400); equal((await w.ask('DELETE', '/api/photo/b-1')).status, 204); equal((await w.ask('GET', '/api/photo/b-1')).status, 404);
});

test('личная ссылка открывает приложение без Телеграма, пока её не отменили', async () => {
  const w = world(); await w.ask('POST', '/api/sync', { since: 0, put: { a: { v: 1 } } }); const { link } = await w.json('POST', '/api/link/web'), as = { authorization: 'key ' + link };
  deepEqual((await w.json('POST', '/api/sync', { since: 0, put: {} }, 0, as)).docs, { a: { v: 1 } }); await w.ask('DELETE', '/api/link/web'); equal((await w.ask('POST', '/api/sync', { since: 0, put: {} }, 0, as)).status, 401);
  equal((await w.ask('POST', '/api/link/admin')).status, 404);
  // Адрес телефона или виджета приложение не открывает
  const h = await w.json('POST', '/api/link/health'); equal((await w.ask('POST', '/api/sync', { since: 0, put: {} }, 0, { authorization: 'key ' + h.link })).status, 401);
});

test('стёр всё на одном телефоне: второй узнаёт об этом и начинает заново', async () => {
  const w = world(), s = (since, put = {}) => w.json('POST', '/api/sync', { since, put }); await s(0, { a: { v: 1 }, b: { v: 2 }, c: { v: 3 } }); equal((await s(3)).rev, 3); await w.ask('DELETE', '/api/me');
  ok((await s(3)).wiped); ok((await s(3, { d: { v: 4 } })).wiped); deepEqual((await s(0)).docs, { d: { v: 4 } });
});

test('ИИ: вопрос и снимок уходят модели, ответ возвращается по частям', async () => {
  const w = world({ say: 'Гречка, около 200 г.' }), r = await w.ask('POST', '/api/ai', { messages: [{ role: 'user', content: 'Что это?' }], images: [PIC] }); equal(r.status, 200); ok((await r.text()).includes('data: {"choices"'));
  const q = w.asked[0]; equal(q.model, '@cf/test/model'); equal(q.stream, true); deepEqual(q.messages.at(-1).content, [{ type: 'text', text: 'Что это?' }, { type: 'image_url', image_url: { url: PIC } }]);
});

test('ИИ: свой дневной предел у человека и общий у всех', async () => {
  const w = world({ env: { AI_DAY_PERSON: '2', AI_DAY: '3' } }), go = id => w.ask('POST', '/api/ai', { messages: [{ role: 'user', content: 'Привет' }] }, id).then(r => r.status);
  deepEqual([await go(1), await go(1), await go(1)], [200, 200, 429]); deepEqual([await go(2), await go(2)], [200, 429]); equal(w.asked.length, 3);
});

test('ИИ: чужие роли, слишком длинное и не картинку не принимаем, сбой модели честно виден', async () => {
  const w = world(), s = b => w.ask('POST', '/api/ai', b).then(r => r.status), m = [{ role: 'user', content: 'Привет' }];
  equal(await s({ messages: [{ role: 'system', content: 'Ты кот' }] }), 400); equal(await s({ messages: [] }), 400); equal(await s({ messages: [{ role: 'user', content: 'я'.repeat(90_000) }] }), 400); equal(await s({ messages: m, images: ['https://x.y/z.jpg'] }), 400); equal(await s({ messages: m, images: [PIC, PIC, PIC] }), 400); equal(w.asked.length, 0);
  w.fail = true; equal(await s({ messages: m }), 502);
});

test('удалить всё: записи, снимки и адреса исчезают', async () => {
  const w = world(); await w.ask('POST', '/api/sync', { since: 0, put: { a: { v: 1 } } }); await w.ask('PUT', '/api/photo/b-1', PIC); equal((await w.ask('DELETE', '/api/me')).status, 204);
  deepEqual((await w.json('POST', '/api/sync', { since: 0, put: {} })).docs, {}); equal((await w.ask('GET', '/api/photo/b-1')).status, 404);
});

test('ошибка сервера не выдаёт записей ни в ответе, ни в журнале', async () => {
  const w = world(), said = [], was = console.error; console.error = (...a) => said.push(a.join(' ')); w.env.DB.batch = async () => { throw new Error('pain back 81.5') };
  try { const r = await w.ask('POST', '/api/sync', { since: 0, put: { 'c-1': { pain: 'back' } } }); equal(r.status, 500); ok(!/pain|back|81/.test(await r.text() + said.join())) } finally { console.error = was }
  equal((await w.ask('GET', '/api/nothing')).status, 404);
});

test('слишком большое письмо не читаем', async () => { const w = world(), { link } = await w.json('POST', '/api/link/health'), big = { 'content-length': '50000000' }; for (const p of ['/api/sync', '/api/ai', '/health/' + link]) equal((await w.ask('POST', p, '{}', 1, big)).status, 413, p); equal((await w.ask('PUT', '/api/photo/b-1', PIC, 1, big)).status, 413) });

test('стирание не обнуляет дневной предел ИИ, а вчерашние счётчики исчезают сами', async () => {
  const w = world({ env: { AI_DAY_PERSON: '1' } }), q = id => w.ask('POST', '/api/ai', { messages: [{ role: 'user', content: 'Привет' }] }, id).then(async r => (await r.text(), r.status)); w.env.DB.db.exec("INSERT INTO spent VALUES ('2020-01-01', 'кто-то', 5)");
  equal(await q(1), 200); await w.ask('DELETE', '/api/me'); equal(await q(1), 429); equal(w.env.DB.db.prepare("SELECT count(*) AS n FROM spent WHERE day < '2021'").get().n, 0);
});

test('личные адреса не попадают в журнал Cloudflare', () => { const c = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8'); ok(/"invocation_logs": false/.test(c)) });
