import { Chat, Hear, Meal, Safe, mkLog, shift } from '../build/logic.mjs';
import { askData } from './ai.js';
import { summary, words } from './day.js';
import { FACT, setFact, undoFact } from './fact.js';
import { Refuse } from './refuse.js';
import { photoOf, telegram } from './telegram.js';

const CUP = 250, KEEP = 6;
const HELP = 'Напиши, что съел, выпил или сделал: «гречка 200 и два яйца», «вода 0,5 л», «жим 60 на 10, 3 подхода», «спал 7 часов, вешу 80». Можно прислать снимок еды. Я покажу, что понял, и запишу только после твоего нажатия.';
const row = (...b) => ({ inline_keyboard: [b] }), button = (text, callback_data) => ({ text, callback_data }), app = (env, text = 'Открыть Форму') => ({ text, web_app: { url: env.APP_URL + '/app/' } });
const OFFER = row(button('Записать', 'yes'), button('Не то', 'no'));
const can = a => Object.hasOwn(Chat.DOC, a.k) || FACT.includes(a.k), dateOf = day => new Date(day + 'T12:00:00Z').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** Бот одного человека. Ничего не записывает сам: сначала показывает, что понял, и ждёт нажатия. */
export class Bot {
  constructor(env, store, chat, day) { Object.assign(this, { env, store, chat, day }) }
  say(text, reply_markup) { return telegram(this.env, 'sendMessage', { chat_id: this.chat, text, reply_markup }) }
  /** Заменить сообщение. Если в нём уже это и написано, Телеграм отвечает отказом: это не ошибка. */
  swap(message_id, text, reply_markup) { return telegram(this.env, 'editMessageText', { chat_id: this.chat, message_id, text, reply_markup }).catch(e => { if (!/not modified/.test(e.message)) throw e }) }

  async start() {
    await this.store.note(me => ({ ...me, chat: this.chat }));
    await this.say(`Это «Форма»: тренер, который собирает тренировку под твоё утро, считает еду и воду.\n\n${HELP}\n\nПриложение для взрослых и врача не заменяет.`, row(app(this.env))); await this.pin();
  }

  /** Сводка дня закреплённым сообщением: работает как виджет на любом телефоне. */
  async pin() {
    const d = summary(await this.store.recent(), this.day); if (!d) return; const { pin } = await this.store.about(), text = this.board(d), { message_id } = await this.say(text, this.keys());
    await telegram(this.env, 'pinChatMessage', { chat_id: this.chat, message_id, disable_notification: true }); await this.store.note(me => ({ ...me, pin: { id: message_id, text } })); if (pin) await this.unpin(pin, 'Сводка теперь в новом сообщении.').catch(() => {});
  }
  async unpin(pin, text) { await this.swap(pin.id, text); await telegram(this.env, 'unpinChatMessage', { chat_id: this.chat, message_id: pin.id }) }
  board(d) { return `${dateOf(d.day)}\n${words(d)}` }
  keys() { return row(button(`+${CUP} мл воды`, 'water'), app(this.env, 'Открыть')) }
  /** Обновить сводку, если в ней что-то изменилось. */
  async refresh() {
    const { pin } = await this.store.about(); if (!pin) return; const d = summary(await this.store.recent(), this.day), text = d && this.board(d); if (!text || text === pin.text) return;
    const keep = v => this.store.note(me => me.pin?.id === pin.id ? { ...me, pin: v } : me);
    // Сообщение удалили или бота заблокировали: больше его не трогаем. Любой другой сбой временный, попробуем в следующий раз
    await this.swap(pin.id, text, this.keys()).then(() => keep({ ...pin, text }), e => { if (/not found|blocked|deactivated/.test(e.message)) return keep(undefined) });
  }

  async text(t) {
    const { profile, ...ev } = await this.store.recent(); if (!profile) return this.say('Сначала открой приложение и ответь на несколько вопросов о себе.', row(app(this.env)));
    const { ask } = await this.store.about(), r = Hear.read(mkLog(profile, ev), this.day, t, undefined, ask), acts = (r?.acts ?? []).filter(can), more = r?.acts.some(a => !can(a) && a.k !== 'tab') && !Safe.alarm(t); if (ask || r?.ask) await this.store.note(me => ({ ...me, ask: r?.ask })); if (!r) return this.say(`Не понял. ${HELP}`, row(app(this.env, 'Спросить тренера')));
    return acts.length ? this.offer(r.t + (more ? '\n\nОстальное можно сделать в приложении: напиши то же самое тренеру.' : ''), acts.map(a => ({ k: a.k, v: a.v, back: a.y ? 1 : 0 })), profile) : this.say(r.t + (more ? '\n\nСделать это можно в приложении: напиши то же самое тренеру.' : ''), row(app(this.env)));
  }

  async photo(sizes, caption = '') {
    const { profile } = await this.store.recent(); if (!profile?.ai) return this.say('Чтобы оценить еду по снимку, разреши ИИ: в приложении открой «Настройки», «Твои данные».', row(app(this.env)));
    await telegram(this.env, 'sendChatAction', { chat_id: this.chat, action: 'typing' }); let meal;
    try { meal = Meal.clean(await askData(this.env, this.store.who, { messages: [{ role: 'user', content: Meal.ASK + (caption && `\nОписание: ${caption.slice(0, 1500)}`) }], images: [await photoOf(this.env, sizes)] }), !/\d/.test(caption)) } catch (e) { return this.say(e instanceof Refuse && e.status === 429 ? 'На сегодня снимки кончились. Опиши еду словами, это считается без ограничений.' : 'Не получилось рассмотреть снимок. Опиши еду словами.') }
    return meal.items.length ? this.offer(profile.hide ? 'Похоже на это:' : 'Похоже на это. Большую порцию по снимку чаще занижаю, граммы можно поправить в приложении:', [{ k: 'food', v: Chat.pack(meal.items), back: 0 }], profile) : this.say('Не нашёл тут еды. Опиши словами.');
  }

  /** Показать понятое и подождать нажатия. Сами записи лежат у нас: в кнопку Телеграма помещается всего 64 байта. */
  async offer(t, acts, profile) {
    const lines = acts.map(a => a.k === 'food' ? Chat.meal(a.v).map(i => `${i.n}, ${i.g} г${profile.hide ? '' : `, ${Math.round(Meal.of(i).k)} ккал`}`).join('\n') : Chat.label(a.k, a.v)), { message_id } = await this.say([t, ...lines].join('\n'), OFFER);
    await this.store.note(me => ({ ...me, wait: Object.fromEntries([...Object.entries(me.wait ?? {}), [message_id, { acts, day: this.day, at: Date.now() }]].slice(-KEEP)) }));
  }

  async tap({ id, data, message: { message_id, text } }) {
    if (data === 'water') { await this.write([{ t: 'h', ml: CUP, day: this.day }], `q${id}`, Date.now()); return this.refresh() } const w = (await this.store.about()).wait?.[message_id]; if (!w) return this.swap(message_id, text, row(app(this.env)));
    const keep = change => this.store.note(me => ({ ...me, wait: { ...me.wait, [message_id]: change(me.wait[message_id] ?? w) } }));
    if (data === 'yes' && !w.ids) {
      const on = a => shift(w.day, -a.back), old = []; for (const a of w.acts.filter(a => FACT.includes(a.k))) old.push(await setFact(this.store, a.k, +a.v, on(a)));
      const ids = await this.write(w.acts.filter(a => !FACT.includes(a.k)).flatMap(a => Chat.DOC[a.k](a.v).map(o => ({ ...o, day: on(a) }))), w.at.toString(36) + message_id.toString(36), w.at);
      await keep(v => ({ ...v, ids, old: [...(v.old ?? []), ...old.filter(Boolean)] })); await this.swap(message_id, `${text}\n\nЗаписал.`, row(button('Вернуть', 'undo'), app(this.env, 'Поправить')));
    }
    if (data === 'undo' && w.ids) { await this.store.write(Object.fromEntries(w.ids.map(id => [id, null]))); for (const o of w.old) await undoFact(this.store, o); await keep(({ ids, old, ...v }) => v); await this.swap(message_id, text.replace(/\n\nЗаписал\.$/, ''), OFFER) }
    if (data === 'no') { await keep(() => undefined); await this.swap(message_id, `${text}\n\nНе записал. Напиши точнее или поправь в приложении.`, row(app(this.env))) } return this.refresh();
  }
  /** key: из какого нажатия запись. Имя зависит только от него, поэтому второе такое же нажатие не сделает вторую запись. */
  async write(docs, key, at) { const rows = docs.map((o, i) => ({ ...o, id: `${o.t}-${key}x${i}`, at: at + i })); await this.store.write(Object.fromEntries(rows.map(r => [r.id, r]))); return rows.map(r => r.id) }
}

/** Что прислал Телеграм: сообщение или нажатие. Отвечаем только в личной переписке. */
export async function onUpdate(bot, u) {
  const m = u.message, q = u.callback_query;
  if (q) { await bot.tap(q); return telegram(bot.env, 'answerCallbackQuery', { callback_query_id: q.id }) }
  if (m.photo) return bot.photo(m.photo, m.caption); if (!m.text) return bot.say(HELP);
  if (/^\/start\b/.test(m.text)) return bot.start(); if (/^\/day\b/.test(m.text)) return bot.pin(); if (/^\/privacy\b/.test(m.text)) return bot.say(`Что хранится и как это стереть: ${bot.env.APP_URL}/privacy/`); if (m.text.startsWith('/')) return bot.say(HELP);
  return bot.text(m.text.slice(0, 1000));
}
