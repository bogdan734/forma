import { test } from 'node:test';
import { deepEqual, equal, ok } from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { TOKEN, initData, world } from './people.js';
import { botSecret } from '../../server/sign.js';

const PROF = { sex: 'm', goal: 'gain', lvl: 'mid', eq: 'g', days: 3, wake: '07:00', age: 25, cm: 180, kg: 80, goalKg: 0 };
const ready = async (o = {}) => { const w = world(); await w.ask('POST', '/api/sync', { since: 0, tz: 'Europe/Kyiv', put: { profile: { ...PROF, ...o } } }); return w }, docs = async w => Object.values((await w.json('POST', '/api/sync', { since: 0, put: {} })).docs).filter(Boolean), of = async (w, t) => (await docs(w)).filter(d => d.t === t);
const last = (w, method = 'sendMessage') => w.sent.filter(s => s.method === method).at(-1), keys = m => m.reply_markup.inline_keyboard.flat().map(b => b.text), tap = (w, data, m = last(w), text = m.text) => w.bot({ data, message: { message_id: w.sent.indexOf(m) + 1, text } });

test('чужой запрос без секрета Телеграма не проходит, а группы бот не читает', async () => {
  const w = await ready(); equal((await w.ask('POST', '/bot', { message: { text: '/start' } }, 0)).status, 401); await w.ask('POST', '/bot', { message: { text: 'вода 300', chat: { id: 5, type: 'group' }, from: { id: 1 } } }, 0, { 'x-telegram-bot-api-secret-token': 'x' }); equal(w.sent.length, 0);
});
test('первое сообщение: кнопка приложения, а сводка дня закреплена без звука', async () => {
  const w = await ready(); await w.bot({ text: '/start' }); equal(w.sent[0].reply_markup.inline_keyboard[0][0].web_app.url, 'https://forma.test/app/'); ok(/Осталось .* ккал/.test(last(w).text)); const pin = last(w, 'pinChatMessage'); equal(pin.disable_notification, true); equal(pin.message_id, w.sent.indexOf(last(w)) + 1);
  const empty = world(); await empty.bot({ text: '/start' }); equal(empty.sent.length, 1);
});
test('еда словами: сначала показывает, пишет только после нажатия, и это можно вернуть', async () => {
  const w = await ready(); await w.bot({ text: 'гречка 200 и 2 яйца' }); const m = last(w); ok(/Гречка.*200 г/.test(m.text) && /ккал/.test(m.text), m.text); deepEqual(keys(m), ['Записать', 'Не то']); equal((await of(w, 'f')).length, 0);
  await tap(w, 'yes', m); const [f] = await of(w, 'f'); equal(f.g, 310); await tap(w, 'yes', m); equal((await of(w, 'f')).length, 1); await tap(w, 'undo', m, m.text + '\n\nЗаписал.'); equal((await of(w, 'f')).length, 0); await tap(w, 'yes', m); equal((await of(w, 'f')).length, 1);
});
test('подходы, вода и «вчера» попадают в нужный день', async () => {
  const w = await ready(); await w.bot({ text: 'жим лёжа 60 на 10, 3 подхода' }); await tap(w, 'yes'); equal((await of(w, 's')).length, 3); await w.bot({ text: 'вода 0,5 л' }); await tap(w, 'yes'); equal((await of(w, 'h'))[0].ml, 500);
  await w.bot({ text: 'вчера съел борщ 300' }); await tap(w, 'yes'); const [f] = await of(w, 'f'), [h] = await of(w, 'h'); ok(f.day < h.day, f.day);
});
test('закреплённая сводка меняется от записи в приложении и от кнопки воды, а удалённую бот не трогает', async () => {
  const w = await ready(); await w.bot({ text: '/start' }); w.sent.length = 0; await w.ask('POST', '/api/sync', { since: 0, tz: 'Europe/Kyiv', put: { 'k-1': { t: 'k', id: 'k-1', day: '2020-01-01', at: 1, x: 'run', min: 5 } } }); equal(w.sent.length, 0);
  await w.bot({ data: 'water', message: { message_id: 2, text: '' } }); ok(/Вода 0,3 из/.test(last(w, 'editMessageText').text)); equal((await of(w, 'h'))[0].ml, 250);
  w.refuse = { editMessageText: 'Bad Request: message to edit not found' }; await w.bot({ data: 'water', message: { message_id: 2, text: '' } }); w.refuse = {}; w.sent.length = 0; await w.bot({ data: 'water', message: { message_id: 2, text: '' } }); equal(w.sent.filter(s => s.method === 'editMessageText').length, 0);
});
test('снимок еды: без согласия на ИИ не отправляем, с согласием показываем и ждём', async () => {
  const w = await ready(), photo = [{ file_id: 'a', width: 90, height: 60 }, { file_id: 'b', width: 1280, height: 900 }, { file_id: 'c', width: 2560, height: 1800 }]; await w.bot({ photo }); equal(w.asked.length, 0); ok(/разреши ИИ/.test(last(w).text));
  w.say = '```json\n{"items":[{"n":"Гречка варёная","g":200,"lo":150,"hi":250,"k":110,"p":4,"f":1,"c":21}],"ask":""}\n```'; await w.ask('POST', '/api/sync', { since: 0, put: { profile: { ...PROF, ai: '2026-12-26' } } }); await w.bot({ photo, caption: 'обед' });
  equal(last(w, 'getFile').file_id, 'b'); equal(w.asked[0].stream, false); ok(w.asked[0].messages[0].content[0].text.endsWith('Описание: обед')); ok(/200 г/.test(last(w).text)); await tap(w, 'yes'); equal((await of(w, 'f'))[0].g, 200); w.fail = true; await w.bot({ photo }); ok(/Не получилось/.test(last(w).text));
});
test('битый ответ о снимке бот переспрашивает один раз', async () => {
  const w = await ready({ ai: '2026-12-26' }), photo = [{ file_id: 'a', width: 90, height: 60 }], torn = '{"items":[{"n":"Рис","g":100},"name":"Чай"}]}'; w.say = [torn, '{"items":[{"n":"Гречка варёная","g":200}],"ask":""}']; await w.bot({ photo }); ok(/200 г/.test(last(w).text)); equal(w.asked.length, 2);
  w.say = [torn, torn]; await w.bot({ photo }); ok(/Не получилось/.test(last(w).text)); equal(w.asked.length, 4);
});
test('спрятанные калории бот не называет', async () => { const w = await ready({ hide: 1 }); await w.bot({ text: '/start' }); await w.bot({ text: 'гречка 200' }); ok(!w.sent.some(s => /ккал|\d белк/i.test(s.text ?? ''))) });
test('тревожные слова: отвечает правилами безопасности и ничего не предлагает записать', async () => { const w = await ready(); await w.bot({ text: 'болит в груди и трудно дышать' }); ok(/103|112/.test(last(w).text)); ok(!keys(last(w)).includes('Записать')) });
test('что бот сам не меняет, об этом говорит честно и ведёт в приложение', async () => {
  const w = await ready(); for (const t of ['грыжа поясницы', 'хочу больше спину', 'замени жим', 'не ем мясо', 'у меня 20 минут']) { await w.bot({ text: t }); ok(/Сделать это можно в приложении/.test(last(w).text), t + ': ' + last(w).text); deepEqual(keys(last(w)), ['Открыть Форму']) }
  await w.bot({ text: 'сколько надо спать' }); ok(/7–9 часов/.test(last(w).text) && !/Сделать это/.test(last(w).text)); await w.bot({ text: 'болит в груди' }); ok(!/Сделать это/.test(last(w).text)); equal((await docs(w)).length, 1);
});
test('сон, вес и шаги: одно число на день, а возврат отдаёт прежнее', async () => {
  const w = await ready(), my = async () => (await of(w, 'p'))[0]?.my, done = m => m.text + '\n\nЗаписал.'; await w.bot({ text: 'спал 7 часов, вешу 80,2, прошёл 9000 шагов' }); const m = last(w); ok(/7 ч/.test(m.text) && /80,2/.test(m.text) && /9\D?000/.test(m.text), m.text); ok(!/в приложении/.test(m.text)); await tap(w, 'yes', m); deepEqual(await my(), { sleep: 7, kg: 80.2, steps: 9000 });
  await w.bot({ text: 'прошёл 9500 шагов' }); const n = last(w); await Promise.all([tap(w, 'yes', n), tap(w, 'yes', n)]); equal((await my()).steps, 9500); await tap(w, 'undo', n, done(n)); equal((await my()).steps, 9000); await tap(w, 'undo', m, done(m)); deepEqual(await my(), {});
});
test('возврат не трогает число, которое после бота поменяли в приложении', async () => {
  const w = await ready(); await w.bot({ text: 'вешу 80,2' }); const m = last(w); await tap(w, 'yes', m); const [p] = await of(w, 'p'); await w.ask('POST', '/api/sync', { since: 0, put: { [p.id]: { ...p, my: { kg: 81 } } } }); await tap(w, 'undo', m, m.text + '\n\nЗаписал.'); equal((await of(w, 'p'))[0].my.kg, 81);
});
test('есть утренняя отметка: сон и вес правим в ней, остальное в ней не меняется', async () => {
  const w = await ready(); await w.bot({ text: 'вода 300' }); await tap(w, 'yes'); const [{ day }] = await of(w, 'h'), c = { t: 'c', id: 'c-' + day, day, at: 1, sleep: 5, en: 4, st: 2, pain: 'no', kg: 80 }; await w.ask('POST', '/api/sync', { since: 0, put: { [c.id]: c } });
  await w.bot({ text: 'спал 7 часов' }); const m = last(w); await tap(w, 'yes', m); deepEqual((await of(w, 'c'))[0], { ...c, sleep: 7 }); equal((await of(w, 'p')).length, 0); await tap(w, 'undo', m, m.text + '\n\nЗаписал.'); deepEqual((await of(w, 'c'))[0], c);
});
test('часть фразы бот записывает, про остальное честно говорит', async () => {
  const w = await ready(); await w.bot({ text: 'спал 5 часов, болит колено' }); ok(/Остальное можно сделать в приложении/.test(last(w).text), last(w).text); await tap(w, 'yes'); equal((await of(w, 'p'))[0].my.sleep, 5);
});
test('бот помнит, о чём спросил: «с каким весом?» → «60»', async () => {
  const w = await ready(); await w.bot({ text: 'сделал жим, 3 подхода по 10' }); ok(/с каким весом/.test(last(w).text)); await w.bot({ text: '60' }); await tap(w, 'yes'); const s = await of(w, 's'); equal(s.length, 3); equal(s[0].w, 60);
  await w.bot({ text: 'сегодня бегал' }); await w.bot({ text: 'вода 300' }); await w.bot({ text: '25' }); ok(/Не понял/.test(last(w).text));
});
test('непонятное: подсказка и дорога в приложение; старая кнопка не ломается', async () => { const w = await ready(); await w.bot({ text: 'абракадабра' }); ok(/Не понял/.test(last(w).text)); await tap(w, 'yes'); equal((await docs(w)).length, 1); equal(w.sent.at(-1).method, 'answerCallbackQuery') });
test('короткий адрес ведёт к боту', async () => { const w = await ready(), r = await w.ask('GET', '/go', undefined, 0); equal(r.status, 302); equal(r.headers.get('location'), 'https://t.me/forma_test_bot?startapp') });
test('первый заход по короткому адресу настраивает бота, следующие уже ничего не меняют', async () => {
  const w = world(), go = async () => { w.sent.length = 0; await w.ask('GET', '/go', undefined, 0); return w.sent.map(s => s.method) }, first = await go(), hook = w.sent.findLast(s => s.method === 'setWebhook'); w.hook = hook.url;
  equal(first.filter(m => m.startsWith('set')).at(-1), 'setWebhook'); ok(['setChatMenuButton', 'setMyCommands', 'setMyDescription', 'setMyShortDescription'].every(m => first.includes(m)));
  ok(hook.url.startsWith('https://forma.test/bot')); equal(hook.secret_token, botSecret(TOKEN)); ok(!JSON.stringify(w.sent).includes(TOKEN)); deepEqual(await go(), ['getWebhookInfo']);
});
test('ключ бота сменили: короткий адрес заново связывает бота с сервером', async () => {
  const w = world(), go = async () => { w.sent.length = 0; await w.ask('GET', '/go', undefined, 0); return w.sent.findLast(s => s.method === 'setWebhook') }; w.hook = (await go()).url; w.env.TELEGRAM_BOT_TOKEN = '123:NEW'; const again = await go();
  equal(again?.secret_token, botSecret('123:NEW')); ok(!again.url.includes('NEW') && !again.url.includes(again.secret_token.slice(0, 8)));
});
test('Телеграм отказал в мелочи: короткий адрес всё равно ведёт к боту, бот отвечает, а настройка повторится', async () => {
  const w = world(), was = console.error; w.refuse = { setMyProfilePhoto: 'Too Many Requests: retry after 30' }; console.error = () => {};
  try { equal((await w.ask('GET', '/go', undefined, 0)).headers.get('location'), 'https://t.me/forma_test_bot?startapp') } finally { console.error = was }
  const hooks = w.sent.filter(s => s.method === 'setWebhook'); equal(hooks.length, 1); equal(hooks[0].secret_token, botSecret(TOKEN));
  w.hook = hooks[0].url; w.refuse = {}; w.sent.length = 0; await w.ask('GET', '/go', undefined, 0); ok(w.sent.some(s => s.method === 'setMyProfilePhoto'));
});
test('картинку Телеграм получает файлом, и это JPG', async () => {
  const w = world(); await w.ask('GET', '/go', undefined, 0); const sent = w.sent.find(s => s.method === 'setMyProfilePhoto'), { type, photo } = JSON.parse(sent.photo), file = sent[photo.replace('attach://', '')];
  equal(type, 'static'); deepEqual([...new Uint8Array(await file.arrayBuffer())].slice(0, 3), [0xff, 0xd8, 0xff]);
});
test('пока бота нет, короткий адрес открывает приложение, а выдать себя за человека или за Телеграм нельзя', async () => {
  const w = world({ env: { TELEGRAM_BOT_TOKEN: undefined } }), r = await w.ask('GET', '/go', undefined, 0); equal(r.headers.get('location'), 'https://forma.test/app/');
  const was = console.error; console.error = () => {}; try {
    for (const token of ['', 'undefined']) {
      ok((await w.ask('POST', '/api/sync', { since: 0, put: { a: { v: 1 } } }, 0, { authorization: 'tma ' + initData(7, { token }) })).status >= 400);
      ok((await w.ask('POST', '/bot', { message: { text: '/start', chat: { id: 5, type: 'private' }, from: { id: 5 } } }, 0, { 'x-telegram-bot-api-secret-token': createHmac('sha256', token).update('forma webhook').digest('hex') })).status >= 400);
    }
  } finally { console.error = was } equal(w.sent.length, 0); equal(w.env.DB.db.prepare('SELECT count(*) AS n FROM people').get().n, 0);
});

test('двойное нажатие и повтор от Телеграма не записывают дважды', async () => {
  const w = await ready(); await w.bot({ text: 'гречка 200' }); const m = last(w); await Promise.all([tap(w, 'yes', m), tap(w, 'yes', m)]); equal((await of(w, 'f')).length, 1);
  const cup = { data: 'water', id: '77', message: { message_id: 9, text: '' } }; await w.bot(cup); await w.bot(cup); equal((await of(w, 'h')).length, 1); await w.bot({ ...cup, id: '78' }); equal((await of(w, 'h')).length, 2);
});
test('запись попадает в день сообщения, даже если нажать после полуночи', async t => {
  const w = await ready(); t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-26T21:50:00Z') }); await w.bot({ text: 'гречка 200' }); t.mock.timers.setTime(Date.parse('2026-12-26T22:10:00Z')); await tap(w, 'yes'); equal((await of(w, 'f'))[0].day, '2026-12-26');
});
test('шаги с телефона сами меняют закреплённую сводку', async () => {
  const w = await ready(); await w.bot({ text: '/start' }); const { link } = await w.json('POST', '/api/link/health'); w.sent.length = 0; await w.ask('POST', '/health/' + link, { steps: 8421 }, 0); ok(/Шаги 8.421/.test(last(w, 'editMessageText').text));
});
test('сбой Телеграма не отключает сводку, а запрет писать отключает', async () => {
  const w = await ready(), cup = id => w.bot({ data: 'water', id, message: { message_id: 2, text: '' } }), edits = () => w.sent.filter(s => s.method === 'editMessageText').length; await w.bot({ text: '/start' });
  w.refuse = { editMessageText: 'Too Many Requests: retry after 5' }; await cup('1'); w.refuse = {}; await cup('2'); ok(/Вода 0,5 из/.test(last(w, 'editMessageText').text)); w.refuse = { editMessageText: 'Forbidden: bot was blocked by the user' }; await cup('3'); const n = edits(); w.refuse = {}; await cup('4'); equal(edits(), n);
});
test('стёр всё: из переписки уходит и закреплённая сводка', async () => { const w = await ready(); await w.bot({ text: '/start' }); await w.ask('DELETE', '/api/me'); ok(!/ккал|Вода/.test(last(w, 'editMessageText').text)); equal(last(w, 'unpinChatMessage').message_id, last(w, 'pinChatMessage').message_id) });
test('закрепить сводку можно и из приложения, но сначала человек сам пишет боту', async () => { const w = await ready(); equal((await w.ask('POST', '/api/pin')).status, 409); await w.bot({ text: '/start' }); w.sent.length = 0; equal((await w.ask('POST', '/api/pin')).status, 204); equal(w.sent.filter(s => s.method === 'pinChatMessage').length, 1) });
