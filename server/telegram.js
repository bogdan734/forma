import { botSecret, hashOf } from './sign.js';

// Поменял кнопку, команды, описание или картинку: прибавь единицу, и при следующем заходе на /go бот настроится заново
const LOOK = 2;

/** Запрос к Телеграму: https://core.telegram.org/bots/api. Отказ («сообщение удалено», «бот заблокирован») это ошибка с его словами. */
export async function telegram(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, { method: 'POST', ...(body instanceof FormData ? { body } : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) }), a = await r.json();
  if (!a.ok) throw new Error(`Телеграм, ${method}: ${a.description}`); return a.result;
}

/** Снимок из переписки → data-строка. */
export async function photoOf(env, sizes) {
  // Телеграм хранит снимок в нескольких размерах: берём самый большой до 1280 точек
  const { file_id } = sizes.filter(p => Math.max(p.width, p.height) <= 1280).at(-1) ?? sizes[0], { file_path } = await telegram(env, 'getFile', { file_id });
  const r = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${file_path}`); if (!r.ok) throw new Error(`Телеграм, снимок: ${r.status}`); return 'data:image/jpeg;base64,' + Buffer.from(await r.arrayBuffer()).toString('base64');
}

/** Картинка бота. Телеграм берёт её только файлом и только в JPG. */
async function setFace(env) {
  const form = new FormData(); form.set('photo', JSON.stringify({ type: 'static', photo: 'attach://face' })); form.set('face', await (await env.ASSETS.fetch(env.APP_URL + '/icons/bot.jpg')).blob(), 'bot.jpg'); await telegram(env, 'setMyProfilePhoto', form);
}

/** Настроить бота. Делает сам сервер: ключ бота есть только у него. Связь с сервером ставим первой: без неё бот молчит, а в остальном Телеграм может и отказать. В конце пишем в её адрес, что всё готово и для какого ключа. */
export async function setUp(env) {
  const secret = botSecret(env.TELEGRAM_BOT_TOKEN), bot = (method, body) => telegram(env, method, body), url = look => `${env.APP_URL}/bot?look=${look}-${hashOf(secret).slice(0, 8)}`; if ((await bot('getWebhookInfo', {})).url === url(LOOK)) return;
  const listen = look => bot('setWebhook', { url: url(look), secret_token: secret, allowed_updates: ['message', 'callback_query'] }); await listen(0);
  await bot('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Открыть', web_app: { url: env.APP_URL + '/app/' } } });
  await bot('setMyCommands', { commands: [{ command: 'day', description: 'Закрепить сводку дня' }, { command: 'privacy', description: 'Что хранится и как это стереть' }, { command: 'start', description: 'Начать' }] });
  await bot('setMyDescription', { description: 'Тренировка под то, как ты сегодня спал. Рабочий вес, еда, вода и шаги в одном месте.\n\nДля взрослых. Врача не заменяет.' });
  await bot('setMyShortDescription', { short_description: 'Тренер: план на сегодня, рабочий вес, еда и вода.' });
  await setFace(env);
  await listen(LOOK);
}
