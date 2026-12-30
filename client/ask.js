// ИИ через наш сервер. Перед первым вопросом спрашиваем согласие: слова и снимки уходят с телефона
SHEET.agree = () => `<p>Чтобы ответить, тренер отправит твой вопрос, записи за последние дни и снимок, который ты приложишь, модели ИИ на серверах Cloudflare. Там их не хранят и не учат на них модели.</p><p class="dim">Имя и номер Телеграма не отправляю. Без ИИ работает всё, кроме разговора и оценки по фото. Передумать можно в настройках.</p><div class="two">${btn('Не сейчас', 'agree', '')}${btn('Согласен', 'agree', '1', 'go')}</div>`;
let agreed = null;
A.agree = v => agreed(!!v);
async function consent() {
  if (prof?.ai) return; const was = S.sheet, yes = await new Promise(ok => { agreed = ok; sheet({ k: 'agree', title: 'Спросить ИИ?', off: () => ok(false) }) }); if (S.sheet?.k === 'agree') sheet(was);
  if (!yes) throw Object.assign(new Error('Нет согласия'), { code: 'not_granted' }); put('profile', { ...prof, ai: today() }, true);
}

const dataUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob) });
/** Ответ идёт по словам: каждая строка data: это кусок текста. */
async function read(stream, onText) {
  const from = stream.getReader(), dec = new TextDecoder(); let rest = '', text = ''; for (;;) { const { done, value } = await from.read(); if (done) break; rest += dec.decode(value, { stream: true }); const lines = rest.split('\n'); rest = lines.pop(); for (const l of lines) { if (!l.startsWith('data:') || l.includes('[DONE]')) continue; const o = JSON.parse(l.slice(5)), t = o.choices?.[0]?.delta?.content ?? o.response ?? ''; if (t) { text += t; onText?.({ text }) } } } return text;
}
async function Ask(q, o = {}) {
  await consent(); const messages = typeof q === 'string' ? [{ role: 'user', content: q }] : q, images = await Promise.all((o.images || []).map(dataUrl)), r = await api('POST', 'ai', { messages, images });
  if (!r.ok) throw Object.assign(new Error('ai'), { code: r.status === 429 ? 'rate_limited' : String(r.status) }); const text = await read(r.body, o.onText); if (!text.trim()) throw new Error('пустой ответ'); return { text };
}
/** Ответ в виде данных: модель иногда оборачивает их в пояснения и кавычки, а раз на полсотни ошибается в скобках, тогда спрашиваем ещё раз. */
const dataOf = ({ text }) => JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
Ask.json = async (q, o) => { const first = await Ask(q, o); try { return dataOf(first) } catch { return dataOf(await Ask(q, o)) } };
Ask.limits = async () => ({ images: {} });
