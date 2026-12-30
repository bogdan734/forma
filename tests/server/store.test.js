import { test } from 'node:test';
import { deepEqual, equal, ok, rejects, throws } from 'node:assert/strict';
import { d1 } from './d1.js';
import { Store } from '../../server/store.js';
import { Vault } from '../../server/vault.js';

const KEY = 'к'.repeat(40), make = (db = d1(), who = 'a') => new Store(db, new Vault(KEY, who), who);

test('отдаёт только то, что новее номера, который уже есть у телефона', async () => {
  const s = make(), one = await s.sync(0, { 'f-1': { n: 'Суп' }, 'f-2': { n: 'Каша' } });
  deepEqual([one.rev, one.docs, one.more], [2, { 'f-1': { n: 'Суп' }, 'f-2': { n: 'Каша' } }, false]);
  deepEqual(await s.sync(2, {}), { rev: 2, docs: {}, more: false });
  await s.sync(2, { 'f-1': { n: 'Борщ' } });
  deepEqual(await s.sync(2, {}), { rev: 3, docs: { 'f-1': { n: 'Борщ' } }, more: false });
});

test('удаление доходит до второго телефона, а запись можно вернуть', async () => {
  const s = make(); await s.sync(0, { a: { x: 1 } }); await s.sync(1, { a: null });
  deepEqual((await s.sync(1, {})).docs, { a: null }); await s.sync(2, { a: { x: 1 } }); deepEqual((await s.sync(2, {})).docs, { a: { x: 1 } });
});

test('тысяча записей приходит частями, ничего не теряется и не повторяется', async () => {
  const s = make(), all = {}; for (let i = 0; i < 1000; i++) all[`f-${i}`] = { i };
  for (let i = 0; i < 10; i++) await s.sync(0, Object.fromEntries(Object.entries(all).slice(i * 100, i * 100 + 100)));
  const got = {}; let rev = 0, n = 0, r; do { r = await s.sync(rev, {}); rev = r.rev; n++; for (const k in r.docs) { ok(!(k in got), k); got[k] = r.docs[k] } } while (r.more);
  deepEqual(got, all); ok(n > 1);
});

test('чужого не видно, а в базе нет ни одного читаемого слова', async () => {
  const db = d1(), a = make(db, 'a'), b = make(db, 'b'); await a.sync(0, { 'c-2026-12-26': { pain: 'back', kg: 81.5 } }); await a.keep('ph-1', 'data:image/jpeg;base64,AAAA'); await parts(a, many('h', 60)); await a.recent();
  deepEqual((await b.sync(0, {})).docs, {}); equal(await b.photo('ph-1'), null);
  // Ищем и в самих байтах: запись, которую только перекодировали, тоже читаемая
  const rows = ['docs', 'photos', 'packs'].flatMap(t => db.db.prepare('SELECT * FROM ' + t).all()), raw = JSON.stringify(rows) + rows.map(r => Buffer.from(r.data, 'base64').toString('latin1')).join(); ok(rows.length === 63 && !/pain|back|81\.5|image/.test(raw), raw);
  // Чужую строку, переставленную на своё место, расшифровать нельзя
  db.db.exec("UPDATE docs SET who = 'b'"); await rejects(b.sync(0, {}));
});

test('снимок сохраняется, читается и удаляется', async () => {
  const s = make(), d = 'data:image/jpeg;base64,' + 'A'.repeat(1000); await s.keep('b-1', d); equal(await s.photo('b-1'), d); await s.drop('b-1'); equal(await s.photo('b-1'), null);
});

test('удаление аккаунта стирает всё этого человека и не трогает остальных', async () => {
  const db = d1(), a = make(db, 'a'), b = make(db, 'b'); for (const s of [a, b]) { await s.sync(0, { x: { v: 1 } }); await s.keep('p', 'data:image/png;base64,AA'); await s.link('health'); await parts(s, many('h', 60)); await s.recent() }
  await a.erase(); for (const t of ['people', 'docs', 'photos', 'links', 'packs']) deepEqual(db.db.prepare(`SELECT DISTINCT who FROM ${t}`).all().map(r => r.who), ['b'], t);
});

test('личный адрес: новый отменяет старый, а в базе лежит только хеш', async () => {
  const db = d1(), s = make(db), one = await s.link('health'), two = await s.link('health');
  equal(await Store.owner(db, one, 'health'), null); equal(await Store.owner(db, two, 'health'), 'a'); equal(await Store.owner(db, two, 'widget'), null);
  ok(two.length >= 32); ok(!JSON.stringify(db.db.prepare('SELECT * FROM links').all()).includes(two)); await s.unlink('health'); equal(await Store.owner(db, two, 'health'), null);
});

test('сервер меняет запись по прочитанной и не затирает то, что пришло между чтением и записью', async () => {
  const s = make(); await s.sync(0, { p: { steps: 1 } });
  let first = true; const got = await s.edit(['p'], async now => { if (first) { first = false; await s.sync(1, { p: { steps: 5, sleep: 7 } }) } return { p: { ...now.p, kg: 80 } } });
  deepEqual(got.p, { steps: 5, sleep: 7, kg: 80 }); deepEqual((await s.sync(0, {})).docs.p, { steps: 5, sleep: 7, kg: 80 });
});

test('без ключа шифрования сервер не запускается', () => { throws(() => new Vault('', 'a')); throws(() => new Vault('коротко', 'a')) });

test('две заметки о человеке, сделанные одновременно, не затирают друг друга', async () => {
  const s = make(); await Promise.all([{ tz: 'Asia/Tokyo' }, { chat: 5 }, { pin: { id: 1 } }].map(o => s.note(me => ({ ...me, ...o })))); deepEqual(await s.about(), { tz: 'Asia/Tokyo', chat: 5, pin: { id: 1 } }); await s.note(me => ({ ...me, pin: undefined })); deepEqual(await s.about(), { tz: 'Asia/Tokyo', chat: 5 });
});

// Сколько записей какого вида нужно, знает сам Store. Здесь каждого вида заведомо больше
const many = (t, n, from = 0) => Object.fromEntries(Array.from({ length: n }, (_, k) => [`${t}-${String(from + k).padStart(5, '0')}`, { t, n: from + k }]));
const parts = async (s, docs) => { const all = Object.entries(docs); for (let i = 0; i < all.length; i += 150) await s.sync(0, Object.fromEntries(all.slice(i, i + 150))) };

test('последние записи: свежие любые и по нескольку нужных видов, даже если они давно', async () => {
  const s = make(); await parts(s, { profile: { a: 1 }, ...many('done', 30), 'done-00029': null, ...many('h', 400) }); const got = await s.recent(), of = t => Object.keys(got).filter(k => k.startsWith(t + '-'));
  deepEqual(got.profile, { a: 1 }); equal(of('h').length, 250); equal(of('done').at(-1), 'done-00028'); ok(of('done').length >= 20 && of('done').length < 30);
});

test('свёрток последних записей всегда равен самим записям: после новых, правок, удалений и возврата', async () => {
  const db = d1(), s = make(db); let seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n, kinds = ['h', 'f', 's', 'done', 'c', 'x'], long = async () => { db.db.exec('DELETE FROM packs'); return s.recent() };
  await parts(s, { profile: { v: 0 }, ...many('h', 300), ...many('s', 200), ...many('done', 40), ...many('x', 90) }); let seen = await s.recent();
  for (let step = 0; step < 60; step++) {
    const put = {}; for (let i = rnd(step % 9 ? 6 : 140); i >= 0; i--) { const t = kinds[rnd(6)], id = `${t}-${String(rnd(420)).padStart(5, '0')}`; put[id] = { t, step, i } }
    // Удаляем и то, что лежит в свёртке: на его место должна встать более давняя запись
    for (let i = rnd(3); i > 0; i--) put[Object.keys(seen)[rnd(Object.keys(seen).length)]] = null; if (!rnd(9)) put.profile = { v: step };
    await s.sync(0, put); const got = seen = await s.recent(), was = db.db.prepare('SELECT * FROM packs').all(); deepEqual(got, await long(), step); if (was.length && rnd(3)) { db.db.exec('DELETE FROM packs'); db.db.prepare('INSERT INTO packs VALUES (?, ?, ?)').run(was[0].who, was[0].rev, was[0].data) }
  }
});

test('из сотен записей вскрываются свёрток и только то, что изменилось после него', async () => {
  const s = make(); await parts(s, { profile: { a: 1 }, ...many('h', 400), ...many('s', 200) }); await s.recent(); let n = 0; const open = s.vault.open.bind(s.vault); s.vault.open = (...a) => { n++; return open(...a) };
  await s.recent(); equal(n, 1); n = 0; await s.sync(601, many('f', 3)); n = 0; const got = await s.recent(); equal(n, 4); deepEqual(got['f-00002'], { t: 'f', n: 2 });
});

test('стёрли всё, пока соседний запрос читал записи: свёрток после этого не появляется', async () => {
  const db = d1(), s = make(db); await parts(s, { profile: { a: 1 }, ...many('h', 40) }); const batch = db.batch; let first = true;
  db.batch = async list => { const r = await batch.call(db, list); if (first) { first = false; await s.erase(); await s.sync(0, { profile: { a: 2 } }) } return r }; await s.recent();
  deepEqual(db.db.prepare('SELECT * FROM packs').all(), []); deepEqual(await s.recent(), { profile: { a: 2 } });
});
