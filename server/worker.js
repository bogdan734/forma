import { ask, isPicture } from './ai.js';
import { Bot, onUpdate } from './bot.js';
import { summary, words } from './day.js';
import { fromHealth } from './phone.js';
import { Refuse, need } from './refuse.js';
import { botSecret, personOf, telegramId } from './sign.js';
import { Store } from './store.js';
import { buttons, press } from './tap.js';
import { setUp } from './telegram.js';
import { Vault } from './vault.js';
import { dayOf, isZone } from './zone.js';

const ID = /^[\w-]{1,64}$/, LINKS = ['health', 'widget', 'web'], DOC = 100_000, PUT = 500_000, MAIL = 2_000_000, AI_MAIL = 4_000_000;
// Сколько снимков храним у человека: b тело, f еда
const PHOTOS = { b: 90, f: 2000 };
/** Работа, ошибку которой некому показать: пишем в журнал только её вид. */
const quiet = job => job.catch(e => console.error('сбой без ответа', e?.name));
const json = v => Response.json(v, { headers: { 'cache-control': 'no-store' } }), done = () => new Response(null, { status: 204 });
const storeOf = (env, who) => new Store(env.DB, new Vault(env.STORAGE_KEY, who), who);

/** Кто спрашивает: подпись Телеграма или личная ссылка для браузера. */
async function person(req, env) {
  const [kind, key = ''] = (req.headers.get('authorization') ?? '').split(' ');
  const id = kind === 'tma' && telegramId(key, env.TELEGRAM_BOT_TOKEN, Date.now() / 1000), who = id ? personOf(id, env.STORAGE_KEY) : kind === 'key' ? await Store.owner(env.DB, key, 'web') : null;
  if (!who) throw new Refuse(401, 'sign_in'); const s = storeOf(env, who); if (!await s.fits(+env.PEOPLE)) throw new Refuse(403, 'full'); return s;
}

/** Слишком большое письмо отклоняем, не читая: на разбор ушло бы всё время процессора. */
const light = (req, most = MAIL) => { if (+req.headers.get('content-length') > most) throw new Refuse(413, 'too_big'); return req };
const body = async (req, most) => { light(req, most); try { return await req.json() } catch { throw new Refuse(400, 'bad_request') } };
const isDoc = v => v === null || typeof v === 'object' && !Array.isArray(v) && JSON.stringify(v).length <= DOC;


const API = {
  'POST sync': async (s, _, req, env, ctx) => {
    const { since, put, tz } = await body(req); need(Number.isSafeInteger(since) && since >= 0 && put && typeof put === 'object' && !Array.isArray(put) && Object.keys(put).length <= 200 && JSON.stringify(put).length <= PUT);
    // Телефон говорит, в каком он поясе: по сети этого не узнать, если включён VPN
    const me = await s.about(); if (isZone(tz) && me.tz !== tz) await s.note(me => ({ ...me, tz }));
    // Одна негодная запись не должна навсегда остановить остальные
    const bad = Object.keys(put).filter(id => !ID.test(id) || !isDoc(put[id])), good = Object.fromEntries(Object.entries(put).filter(([id]) => !bad.includes(id))), r = await s.sync(since, good);
    if (me.pin && Object.keys(good).length) ctx.waitUntil(quiet(new Bot(env, s, me.chat, dayOf(tz)).refresh())); return json({ ...r, bad });
  },
  'GET photo': async (s, id) => { const d = await s.photo(id); if (!d) throw new Refuse(404, 'no_photo'); return new Response(d, { headers: { 'cache-control': 'no-store' } }) },
  'PUT photo': async (s, id, req) => { const d = await light(req).text(); need(ID.test(id) && Object.hasOwn(PHOTOS, id[0]) && id[1] === '-' && isPicture(d)); if (await s.photos(id[0]) >= PHOTOS[id[0]]) throw new Refuse(507, 'too_many_photos'); await s.keep(id, d); return done() },
  'DELETE photo': async (s, id) => { await s.drop(id); return done() },
  'POST link': async (s, kind) => { if (!LINKS.includes(kind)) throw new Refuse(404, 'no_link'); return json({ link: await s.link(kind) }) },
  'DELETE link': async (s, kind) => { await s.unlink(kind); return done() },
  'GET phone': async s => { const p = (await s.about()).phone; return json({ linked: await s.linked('health'), at: p?.at ?? null, pieces: !!p?.pieces }) },
  'POST pin': async (s, _, req, env) => { const me = await s.about(); if (!me.chat) throw new Refuse(409, 'no_chat'); await new Bot(env, s, me.chat, dayOf(me.tz)).pin(); return done() },
  'POST ai': async (s, _, req, env) => new Response(await ask(env, s.who, await body(req, AI_MAIL)), { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } }),
  'DELETE me': async (s, _, req, env, ctx) => { const { chat, pin } = await s.about(); await s.erase(); if (pin) ctx.waitUntil(quiet(new Bot(env, s, chat).unpin(pin, 'Записи стёрты.'))); return done() },
};

/** Личный адрес: по нему телефон шлёт числа, а виджет читает сводку. */
async function byLink(env, kind, link) { const who = await Store.owner(env.DB, link ?? '', kind); if (!who) throw new Refuse(404, 'no_link'); return storeOf(env, who) }

/** Куда ведёт короткий адрес: к боту, а пока его нет, в приложение в браузере. Бота настраиваем следом: отказ Телеграма не должен закрыть человеку дорогу. */
function door(env, ctx) { if (!env.TELEGRAM_BOT_TOKEN) return `${env.APP_URL}/app/`; ctx.waitUntil(quiet(setUp(env))); return `https://t.me/${env.BOT}?startapp` }

async function route(req, env, ctx) {
  const [, top, name, id = ''] = new URL(req.url).pathname.split('/'), f = top === 'api' && API[`${req.method} ${name}`];
  if (top === 'health' && req.method === 'POST') { const s = await byLink(env, 'health', name), me = await s.about(), day = dayOf(me.tz); await fromHealth(s, await body(req), day, me.tz); if (me.pin) ctx.waitUntil(quiet(new Bot(env, s, me.chat, day).refresh())); return json({ ok: true }) }
  if (top === 'bot' && req.method === 'POST') {
    if (!env.TELEGRAM_BOT_TOKEN || req.headers.get('x-telegram-bot-api-secret-token') !== botSecret(env.TELEGRAM_BOT_TOKEN)) throw new Refuse(401, 'not_telegram');
    const u = await body(req), from = u.callback_query?.from ?? u.message?.from, chat = u.callback_query?.message?.chat ?? u.message?.chat; if (chat?.type !== 'private') return done();
    const s = storeOf(env, personOf(from.id, env.STORAGE_KEY)), me = await s.about(), bot = new Bot(env, s, chat.id, dayOf(me.tz));
    // Сначала работа, потом ответ: после ответа Cloudflare даёт всего 30 секунд, а снимок еды модель может разбирать дольше
    await quiet(await s.fits(+env.PEOPLE) ? onUpdate(bot, u) : bot.say('Пока мест больше нет: этот сервер рассчитан на небольшое число людей.')); return done();
  }
  if (top === 'go') return Response.redirect(door(env, ctx), 302);
  if (top === 'widget' && ['GET', 'POST'].includes(req.method)) {
    const s = await byLink(env, 'widget', name); if (req.method === 'GET' && id) { need(id === 'buttons'); return json(buttons(`${new URL(req.url).origin}/widget/${name}`)) }
    const me = await s.about(), day = dayOf(me.tz), tap = req.method === 'POST' ? await press(s, id, day) : me.tap, d = summary(await s.recent(), day); if (!d) throw new Refuse(404, 'no_profile');
    if (req.method === 'POST' && me.pin) ctx.waitUntil(quiet(new Bot(env, s, me.chat, day).refresh())); return json({ ...d, text: words(d), undo: tap?.day === day });
  }
  if (!f) throw new Refuse(404, 'not_found'); return f(await person(req, env), id, req, env, ctx);
}

export default {
  async fetch(req, env, ctx) {
    // Свой адрес сервер узнаёт из запроса, в настройках его нет
    try { return await route(req, { ...env, APP_URL: new URL(req.url).origin }, ctx) } catch (e) {
      if (e instanceof Refuse) return Response.json({ error: e.message }, { status: e.status });
      // Текст ошибки может содержать кусок записи о здоровье, поэтому в журнал идёт только её вид
      console.error('сбой', req.method, new URL(req.url).pathname.split('/').slice(1, 3).filter(p => /^[a-z]{1,8}$/.test(p)).join('/'), e?.name); return Response.json({ error: 'server' }, { status: 500 });
    }
  },
};
