import { Refuse, need } from './refuse.js';

const TEXT = 80_000, LATE = 40_000, PICTURE = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
export const isPicture = (s, most = 1_500_000) => typeof s === 'string' && s.length <= most && PICTURE.test(s);

/** Дневной предел у человека и общий на всех: бесплатных запросов у Cloudflare ограниченное число, сутки у него по Гринвичу. */
async function spend(env, who) {
  const day = new Date().toISOString().slice(0, 10), one = w => env.DB.prepare('INSERT INTO spent VALUES (?1, ?2, 1) ON CONFLICT DO UPDATE SET n = n + 1 RETURNING n').bind(day, w).first();
  // Сначала свой предел: кто его исчерпал, общий запас больше не тратит
  const all = (await one(who)).n <= +env.AI_DAY_PERSON && (await one('*')).n; if (all === 1) await env.DB.prepare('DELETE FROM spent WHERE day < ?1').bind(day).run();
  if (!all || all > +env.AI_DAY) throw new Refuse(429, 'rate_limited');
}

/** Не дождались ответа: лучше честно сказать об этом, чем молчать. */
const inTime = job => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(no, LATE, new Error('долго')) })]).finally(() => clearTimeout(t)) };

/** Снимки кладём к последнему сообщению, как просит формат OpenAI: его понимают и Cloudflare, и OpenRouter. */
const withPictures = (messages, images) => !images.length ? messages : messages.map((m, i) => i < messages.length - 1 ? m : { role: m.role, content: [{ type: 'text', text: m.content }, ...images.map(url => ({ type: 'image_url', image_url: { url } }))] });

/** Спросить модель. Ответ идёт по частям в формате OpenAI, его разбирает приложение. stream = false: сразу весь ответ. */
export async function ask(env, who, { messages, images = [] }, stream = true) {
  need(Array.isArray(messages) && messages.length && messages.length <= 12 && messages.every(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string') && messages.at(-1).role === 'user');
  need(messages.reduce((s, m) => s + m.content.length, 0) <= TEXT && Array.isArray(images) && images.length <= 2 && images.every(s => isPicture(s)));
  await spend(env, who);
  const q = { messages: withPictures(messages, images), stream, max_tokens: 1500, temperature: .3 };
  try { return await inTime(env.OPENROUTER_API_KEY ? openRouter(env, q) : env.AI.run(env.AI_MODEL, { ...q, chat_template_kwargs: { enable_thinking: false } })) } catch { throw new Refuse(502, 'ai_failed') }
}

/** Запасной путь: дешёвые модели OpenRouter. Только у тех, кто не хранит запросы и не учится на них. */
async function openRouter(env, q) {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST', headers: { authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ ...q, model: env.OPENROUTER_MODEL, provider: { data_collection: 'deny', zdr: true }, reasoning: { enabled: false } }),
  });
  if (!r.ok) throw new Error(`OpenRouter ${r.status}`); return q.stream ? r.body : r.json();
}

/** Спросить и получить данные. Раз на полсотни модель ошибается в скобках, тогда спрашиваем ещё раз. */
export async function askData(env, who, q) { const first = await ask(env, who, q, false); try { return dataOf(first) } catch { return dataOf(await ask(env, who, q, false)) } }

/** Ответ модели → данные: она иногда оборачивает их в пояснения. */
const dataOf = r => { const t = r.choices?.[0]?.message?.content ?? r.response ?? ''; return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)) };
