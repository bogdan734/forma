import { test } from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync } from 'node:fs';

const CODE = readFileSync(new URL('../../client/sw.js', import.meta.url), 'utf8');
/** Служебный файл приложения с поддельной сетью и памятью. ask(адрес) отвечает так, как получила бы страница. */
const start = () => {
  const on = {}, store = {}, net = { up: true, status: 200 }, cache = name => { const c = store[name] ??= new Map(); return { match: async r => c.get(r.url), put: async (r, v) => { c.set(r.url, v) }, addAll: async () => {} } };
  vm.runInNewContext(CODE, { addEventListener: (k, f) => { on[k] = f }, location: { origin: 'https://forma.test' }, URL, caches: { open: async n => cache(n), match: async r => Object.values(store).map(c => c.get(r.url)).find(Boolean) }, fetch: async r => { if (!net.up) throw new TypeError('нет сети'); const v = { ok: net.status === 200, status: net.status, type: 'basic', url: r.url, clone: () => v }; return v } });
  return { net, ask: async path => { let reply; on.fetch({ request: { url: 'https://forma.test' + path, method: 'GET', mode: 'cors' }, respondWith: p => { reply = p } }); return reply } };
};

test('модель позы скачивается один раз и дальше работает без сети', async () => {
  const { net, ask } = start(); assert.equal((await ask('/app/pose/pose_landmarker_lite.task')).status, 200); net.up = false; assert.equal((await ask('/app/pose/pose_landmarker_lite.task')).status, 200); await assert.rejects(ask('/app/pose/wasm/vision_wasm_internal.wasm'));
});
test('ошибка сервера вместо модели не запоминается', async () => { const { net, ask } = start(); net.status = 404; assert.equal((await ask('/app/pose/a')).status, 404); net.status = 200; assert.equal((await ask('/app/pose/a')).status, 200) });
