// Чат с тренером: переписка, карточки с тем, что он понял, и кнопки, которые это выполняют.
// Сам ИИ ничего не записывает и не меняет: только человек нажатием, и любое нажатие можно вернуть.
const ASKS = ['Съел 3 яйца и гречку 200', 'Хочу больше спину', 'Замени упражнение', 'Почему сегодня такой план?', 'Устал. Тренироваться или нет?'];

/** Карточка одного предложения. at: где она лежит в переписке, «сообщение.кнопка». */
function card(a, at) {
  const l = Chat.label(a.k, a.v); if (!l || prof.hide && (a.k === 'kg' || a.k === 'hide' && !a.ok)) return ''; const label = esc(prof.hide && a.k === 'food' ? 'Записать еду' : l) + (a.y ? ', вчера' : ''), go = (text, act = 'act', c = '') => btn(text, act, '', c, `data-i="${at}"`);
  if (a.ok) return `<p class="did">${ICON.ok}${Chat.done(label)}</p>`;
  if (a.k === 'food') { const m = Chat.meal(a.v), t = Meal.total(m); return `<div class="offer">${m.map(i => `<div class="line"><span>${esc(i.n)}<small>${i.g} г</small></span>${prof.hide ? '' : `<b class="d md">${kc(Meal.of(i).k)}</b>`}</div>`).join('')}${prof.hide ? '' : `<small>Всего ${kc(t.k)} ккал, белок ${t.p} г${a.y ? ', запись на вчера' : ''}</small>`}<div class="two">${go('Исправить', 'actfix')}${go('Записать', 'act', 'go')}</div></div>` }
  if (a.k === 'sets') { const g = Map.groupBy ? [...Map.groupBy(Chat.sets(a.v), s => s.x)] : Object.entries(Chat.sets(a.v).reduce((r, s) => ((r[s.x] ??= []).push(s), r), {})); return `<div class="offer">${g.map(([x, s]) => `<div class="line"><span>${EX[x].n}<small>${s.map(v => (v.w ? n1(v.w) + ' × ' : '') + v.r + (EX[x].u === 's' ? ' с' : '')).join(', ')}</small></span></div>`).join('')}${go(label, 'act', 'go wide')}</div>` }
  return go(label, 'act', 'chip');
}
const bubble = (m, i) => { const c = (m.acts || []).map((a, j) => card(a, `${i}.${j}`)); return `<div class="msg ${m.r === 'u' ? 'u' : 'a'}"><p>${esc(m.t)}</p>${c.length ? `<div class="acts">${c.join('')}</div>` : ''}${m.off ? '<small>Ответил без ИИ, по правилам</small>' : ''}</div>` };
const waiting = () => S.busy === 'chat' ? `${bubble({ r: 'u', t: S.now })}<p class="msg a" id="live">Думаю…</p>` : '';
/** Последний вопрос и ответ для главного экрана. */
const lastTalk = () => { const a = ev.chat?.log || [], k = Math.max(0, a.length - 2); return S.busy === 'chat' ? `<div class="talk">${waiting()}</div>` : a.length ? `<div class="talk">${a.slice(k).map((m, i) => bubble(m, k + i)).join('')}</div>` : '' };
const askBox = () => `<div class="ask">${images ? icon('cam', 'Снять еду', 'photo') : ''}<textarea id="chat" data-in="chat" rows="1" placeholder="Напиши тренеру" aria-label="Сообщение тренеру">${esc(S.chat)}</textarea>${btn(ICON.send, 'ask', '', 'ico go', `aria-label="Отправить" ${S.busy ? 'disabled' : ''}`)}</div>${sample ? '' : '<small>ИИ сейчас недоступен. Еду, воду, подходы, замены и упор пойму и без него.</small>'}`;

function vCoach() {
  const a = ev.chat?.log || [];
  return `<header class="plain"><div class="w"><h1>Тренер</h1><small>Видит твой план и записи за две недели. Может ошибаться и не заменяет врача.</small></div></header><div class="w"><section class="chat"><div class="msg a"><p>${esc(Coach.line(log(), today(), new Date().getHours()).t)}</p></div>${a.map(bubble).join('')}${waiting()}${a.length > 1 ? '' : `<div class="chips">${ASKS.map(q => btn(q, 'quick', q, 'chip')).join('')}</div>`}${a.length ? btn('Очистить переписку', 'clearchat', '', 'txt') : ''}</section></div><div class="dock">${askBox()}</div>`;
}

/** Поменять поля профиля. Возврат трогает только их: остальное за это время могло измениться. */
const change = o => { const was = Object.fromEntries(Object.keys(o).map(k => [k, prof[k]])); put('profile', { ...prof, ...o }, true); return () => put('profile', { ...prof, ...was }) };
const changeDay = o => { const id = 'w-' + S.day, was = ev[id]; S.focus = null; S.in = {}; dayPlan(o); return () => put(id, was || null) };
/** Поправить дневную отметку. Если её ещё нет, открыть с подставленным значением: сон и силы за человека не придумываем. */
function check(o, d = S.day) { const c = log().ck(d); if (c) { put(c.id, { ...c, ...o }, true); return () => put(c.id, c) } S.day = d; S.ck = null; Object.assign(draft(), o); S.open = true; S.tab = 'day'; S.sheet = null; render(true); $('#check')?.scrollIntoView({ block: 'center' }) }
/** Своё число за день: сон, вес или шаги. Лежит рядом с числом телефона и важнее его. */
function mine(o, d) { const id = 'p-' + d, was = ev[id]; put(id, { t: 'p', id, day: d, ...was, at: Date.now(), my: { ...was?.my, ...o } }, true); return () => put(id, was || null) }
/** Добавить записи в день d. Возврат убирает их все. */
const record = k => (v, d) => { const now = d === today() ? Date.now() : dateOf(d).getTime(), ids = Chat.DOC[k](v).map((o, i) => add({ ...o, day: d, at: now + i })); return () => ids.forEach(id => put(id, null)) };

const join = (was, more) => [...new Set([...(was || []), ...more])];
// Код из чата → действие. Возвращает «как было» или ничего, если только открыл экран
const DO = {
  ...Object.fromEntries(Object.keys(Chat.DOC).map(k => [k, record(k)])),
  steps: (v, d) => mine({ steps: Math.round(v) }, d),
  past: v => { const p = Chat.past(v); return change({ past: { ...prof.past, [p.x]: [p.w, p.r, shift(today(), -p.n)] } }) },
  sleep: v => check({ sleep: +v }), kg: (v, d) => log().ck(d) ? check({ kg: +v }, d) : mine({ kg: +v }, d), pain: v => check({ pain: v }),
  focus: v => change({ focus: v === 'none' ? [] : Chat.groups(v) }), days: v => change({ days: +v }), goal: v => change({ goal: v, adj: 0, adjAt: null }), avoid: v => change({ avoid: join(prof.avoid, [v]) }), trip: v => { if (v === 'off') return change({ trip: { ...prof.trip, to: shift(today(), -1) } }); const { from, to } = Chat.dates(v); return to < today() ? void toast('Эта дата уже прошла') : change({ trip: { from: from || today(), to } }) },
  gear: v => change({ gear: Chat.gear(prof, v).all }), no: v => change({ no: join(prof.no, Chat.groups(v)) }), hurt: v => change({ hurt: join(prof.hurt, [v]) }), flag: v => change({ flags: join(prof.flags, [v]), okdoc: null }), hide: () => change({ hide: 1 }), place: v => changeDay({ pl: v, m: {} }), time: v => changeDay({ mins: +v }),
  /** Менять можно только на то, что подходит месту и не бьёт по больной зоне. Иначе показываем список подходящего. */
  swap: v => { const [a, b] = v.split('>').map(s => s.trim()), e = planOf().ex.find(x => x.x === a); if (e && b && e.alt.includes(b)) return changeDay({ m: { ...ev['w-' + S.day]?.m, [e.sl]: b } }); if (!e) return void A.how(b || a); if (b) toast('Это сегодня не подходит. Вот что можно'); A.swap(e.sl) },
  show: v => void A.how(v), tab: v => void A.tab(v), sheet: v => void (v === 'trip' ? A.place() : v === 'check' ? A.open() : A[v]()),
};
const markAct = (at, ok, more = []) => { const [i, j] = at.split('.').map(Number), c = ev.chat; if (c?.log[i]?.acts?.[j]) put('chat', { ...c, log: [...c.log.map((m, q) => q === i ? { ...m, acts: m.acts.map((x, w) => w === j ? { ...x, ok } : x) } : m), ...more] }) };
const actOf = b => { const [i, j] = b.dataset.i.split('.').map(Number), a = ev.chat?.log[i]?.acts?.[j]; return a && !a.ok && Chat.label(a.k, a.v) ? a : null };
/** Сообщение в переписку. Держим последние сорок. */
const post = (...m) => put('chat', { t: 'chat', id: 'chat', day: today(), at: Date.now(), log: [...(ev.chat?.log || []), ...m.map(v => ({ at: Date.now(), ...v }))].slice(-40) });

Object.assign(A, {
  /** Понятные записи, тревожные признаки и голодание разбирает код: сразу и без ИИ. Остальное ИИ, а если его нет, снова код. */
  ask: () => {
    const t = S.chat.trim(), now = S.about; if (!t || S.busy) return; S.chat = ''; S.now = t; const r = Hear.read(log(), today(), t, now, ev.chat?.log.at(-1)?.ask), none = !sample || !navigator.onLine;
    const own = off => post({ r: 'u', t }, { r: 'a', ...(off && { off }), t: r?.t ?? 'Без ИИ понимаю не всё. Напиши, что съел или сделал, какое упражнение заменить, на какие мышцы сделать упор, где ты и сколько есть времени.', acts: r?.acts ?? [], ...(r?.ask && { ask: r.ask }) });
    if (none || Hear.whole(t, r)) { own(none ? 1 : 0); return toEnd() } run('chat', () => AI.ask(t, now, r).catch(e => { oops(e); own(1) })).then(toEnd);
  },
  quick: v => { S.chat = v; A.ask() }, clearchat: () => { const c = ev.chat; put('chat', null); toast('Переписка удалена', () => put('chat', c)) },
  act: (_, b) => {
    const at = b.dataset.i, a = actOf(b); if (!a) return; S.day = today(); const was = log(), back = DO[a.k](a.v, shift(today(), a.y ? -1 : 0)); if (!back) return;
    markAct(at, 1, ['focus', 'days', 'goal'].includes(a.k) ? [{ r: 'a', t: Chat.did(was, log(), today(), a.k), at: Date.now() }] : []); toast('Готово', () => { back(); markAct(at, 0) });
  },
  actfix: (_, b) => { const at = b.dataset.i, a = actOf(b); if (!a) return; S.day = shift(today(), a.y ? -1 : 0); S.tab = 'food'; S.meal = { items: Chat.meal(a.v), ask: '', text: '', at }; render(true); scrollTo(0, 0) },
  /** Открыть чат с уже названным упражнением. */
  tell: v => { S.chat = `${EX[v].n}: `; A.tab('coach'); S.about = v; const c = $('#chat'); c.focus(); c.setSelectionRange(c.value.length, c.value.length) },
});
const toEnd = () => { if (S.tab === 'coach') scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }) };
