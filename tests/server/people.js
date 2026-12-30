// Общее для проверок сервера: поддельный Телеграм, ИИ и база
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { d1 } from './d1.js';
import { logic } from '../../scripts/build.mjs';
import { botSecret } from '../../server/sign.js';

logic(); const { default: worker } = await import('../../server/worker.js');

export const TOKEN = '123:TEST', KEY = 'проверочный ключ длиннее тридцати двух знаков';

/** Подпись, как её делает Телеграм. */
export function initData(id, o = {}) {
  const f = { auth_date: String(Math.floor(Date.now() / 1000) - (o.age || 0)), query_id: 'q', user: JSON.stringify({ id, first_name: 'Т' }) }, h = (k, t) => createHmac('sha256', k).update(t).digest();
  const hash = h(h('WebAppData', o.token ?? TOKEN), Object.keys(f).sort().map(k => `${k}=${f[k]}`).join('\n')).toString('hex');
  return new URLSearchParams({ ...f, hash }).toString();
}

export function world(o = {}) {
  const w = { asked: [], sent: [], jobs: [], say: o.say ?? 'Хорошо.' }, sse = t => new Response([...t.match(/[\s\S]{1,7}/g).map(c => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`), 'data: [DONE]\n\n'].join('')).body;
  w.env = {
    DB: d1(), TELEGRAM_BOT_TOKEN: TOKEN, STORAGE_KEY: KEY, PEOPLE: '50', BOT: 'forma_test_bot', AI_MODEL: '@cf/test/model', AI_DAY: '150', AI_DAY_PERSON: '30',
    // Несколько ответов подряд задаём списком
    AI: { run: async (model, q) => { w.asked.push({ model, ...q }); if (w.fail) throw new Error('занято'); const say = Array.isArray(w.say) ? w.say.shift() : w.say; return q.stream ? sse(say) : { choices: [{ message: { content: say } }] } } },
    ASSETS: { fetch: async url => new Response(await readFile(new URL('../../client/site' + new URL(url).pathname, import.meta.url))) },
    ...o.env,
  };
  // Поддельный Телеграм: запоминает, что просил сервер. refuse: метод → чем отказывает
  globalThis.fetch = async (url, q) => {
    const [, method] = String(url).match(/api\.telegram\.org\/(?:file\/)?bot[^/]+\/(.+)$/) ?? (() => { throw new Error('Чужой адрес: ' + url) })(); if (!q) return new Response(Buffer.from('снимок')); w.sent.push({ method, ...(q.body instanceof FormData ? Object.fromEntries(q.body) : JSON.parse(q.body)) });
    return Response.json(w.refuse?.[method] ? { ok: false, description: w.refuse[method] } : { ok: true, result: { getWebhookInfo: { url: w.hook ?? '' }, getFile: { file_path: 'photos/1.jpg' }, sendMessage: { message_id: w.sent.length } }[method] ?? true });
  };
  const ctx = { waitUntil: p => w.jobs.push(p) };
  /** Запрос к серверу от человека id. */
  w.ask = async (method, path, body, id = 1, head = {}) => {
    const text = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), req = new Request('https://forma.test' + path, { method, headers: { ...(id ? { authorization: `tma ${initData(id)}` } : {}), ...(text ? { 'content-length': String(Buffer.byteLength(text)) } : {}), ...head }, body: text });
    const r = await worker.fetch(req, w.env, ctx); await Promise.all(w.jobs.splice(0)); return r;
  };
  /** Сообщение или нажатие, как их присылает Телеграм. */
  w.bot = (u, id = 1) => { const who = { id }, chat = { id, type: 'private' }, on = v => v && { ...v, from: who, ...(v.data ? { message: { chat, date: 1.79e9, ...v.message } } : { chat }) }; return w.ask('POST', '/bot', { update_id: 1, ...(u.data ? { callback_query: { id: crypto.randomUUID(), ...on(u) } } : { message: on(u) }) }, 0, { 'x-telegram-bot-api-secret-token': botSecret(TOKEN) }) };
  w.json = async (...a) => (await w.ask(...a)).json();
  return w;
}
