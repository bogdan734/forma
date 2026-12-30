// Еда: снимок, слова или список. Граммы человек видит и правит до сохранения.
const vary = (lo, hi, k) => hi > k * 1.04 || lo < k * .96 ? `от ${kc(Math.round(lo / 10) * 10)} до ${kc(Math.round(hi / 10) * 10)} ккал` : '';

/** Разбор приёма: позиции, граммы, вес блюда, уточняющий вопрос. */
function vMeal() {
  const m = S.meal, t = Meal.total(m.items), hide = prof.hide, span = vary(t.lo, t.hi, t.k);
  return `<section class="meal">${m.pic ? `<img class="shot" src="${m.pic}" alt="Снимок еды">` : ''}${head(m.id ? 'Исправить' : 'Проверь порции', hide ? '' : `<p class="fig1"><b class="d lg">${kc(t.k)}</b> ккал</p>`)}
  ${hide ? '' : `<small>${span ? `Скорее всего ${span}. ` : ''}Белок ${t.p} г, жиры ${t.f} г, углеводы ${t.c} г${m.pic && t.hi > t.k * 1.5 ? '. Большую порцию по снимку чаще занижаю: поправь граммы или взвесь тарелку' : ''}</small>`}
  <div class="rows">${m.items.map((i, n) => { const v = Meal.of(i); return `<div class="dish"><div class="hd"><input data-it="${n}" data-f="n" id="n${n}" value="${esc(i.n)}" placeholder="Название" aria-label="Название">${icon('x', 'Убрать ' + i.n, 'rmit', n)}</div>${i.fix ? hide ? '' : `<div class="grid4">${[['k', 'Ккал'], ['p', 'Белок'], ['f', 'Жиры'], ['c', 'Углеводы']].map(([f, l]) => `<label for="${f}${n}">${l}<input id="${f}${n}" data-it="${n}" data-f="${f}" inputmode="decimal" autocomplete="off" value="${esc(i.fix[f] === '' ? '' : Math.round(num(i.fix[f])))}"></label>`).join('')}</div>` : `<div class="gram">${btn('−', 'gram', n, '', 'data-s="-1" aria-label="Меньше"')}<label><input id="g${n}" data-it="${n}" data-f="g" class="d" inputmode="numeric" autocomplete="off" value="${i.g}" aria-label="Граммы: ${esc(i.n)}"><small>г</small></label>${btn('+', 'gram', n, '', 'data-s="1" aria-label="Больше"')}${hide ? '' : `<span><b id="kk${n}">${kc(v.k)}</b><small> ккал</small></span>`}</div>`}</div>` }).join('')}</div>
  ${m.ask && sample ? `<div class="askmeal">${who}<p>${esc(m.ask)}</p><div class="ask"><input id="answer" data-in="answer" autocomplete="off" value="${esc(S.in.answer || '')}" placeholder="Ответь, и я уточню" aria-label="Ответ">${btn(ICON.send, 'answer', '', 'ico go', `aria-label="Уточнить" ${S.busy ? 'disabled' : ''}`)}</div></div>` : ''}
  <label for="addfood">Добавить продукт<input id="addfood" data-in="addfood" autocomplete="off" placeholder="Например, масло 10 г" value="${esc(S.in.addfood || '')}"></label><div class="hits" id="hits">${hits(S.in.addfood)}</div>
  ${m.items.some(i => !i.fix) && m.items.length > 1 ? `<label for="whole">Вес всего блюда известен, г<input id="whole" data-in="whole" inputmode="numeric" autocomplete="off" value="${esc(S.in.whole || '')}" placeholder="${t.g}"></label>${S.in.whole ? btn('Пересчитать по весу', 'whole', '', 'wide') : ''}` : ''}
  </section><div class="dock"><div class="two">${btn('Отмена', 'nof')}${btn(hide ? 'Сохранить' : `Сохранить ${kc(t.k)} ккал`, 'savef', '', 'go')}</div></div>`;
}
const hits = q => (q || '').trim().length > 1 ? Meal.find(q, 6).map(f => `<button type="button" class="chip" data-a="addit" data-v="${esc(f.n)}">${esc(f.n)}</button>`).join('') : '';

function vFood() {
  if (S.meal) return `<div class="w">${vMeal()}</div>`;
  const L = log(), d = S.day, t = Rules.target(L, d), f = L.list('f', d), k = sum(f, 'k'), pr = sum(f, 'p'), left = t.k - k, hide = prof.hide, seen = new Set(), rec = [...L.list('f')].reverse().filter(x => x.day !== d && !seen.has(x.n) && seen.add(x.n)).slice(0, 5), when = h => h < 11 ? 'Утро' : h < 16 ? 'День' : 'Вечер', groups = {};
  for (const x of f) (groups[when(new Date(x.at).getHours())] ??= []).push(x);
  const ideas = !hide && left > 150 && f.length ? Meal.ideas({ k: left, p: t.p - pr }, prof, +d.slice(8)) : [];
  return `<header class="plain"><div class="top">${daySwitch()}</div><div class="w"><h1>${hide ? 'Еда' : left > 0 ? `<b class="d hug">${kc(left)}</b> <span>ккал осталось</span>` : `<b class="d hug">${kc(k)}</b> <span>ккал, цель есть</span>`}</h1>${hide ? '<p class="dim">Калории скрыты. Записывай, что ел: этого хватит, чтобы увидеть режим.</p>' : `${bar(k / t.k)}<div class="mac">${[['Белок', pr, t.p], ['Жиры', sum(f, 'f'), t.f], ['Углеводы', sum(f, 'c'), t.c]].map(([n, a, b]) => `<div><span>${n}</span><b>${Math.round(a)}</b><small>из ${b} г</small>${bar(a / b, 'thin')}</div>`).join('')}</div><small>Цель на день ${kc(t.k)} ккал, примерная.${t.held ? ' При твоём весе худеть не советую, поэтому считаю на поддержание.' : ''}</small>`}</div></header>
  <div class="w"><section>${head('Что было в тарелке')}${images ? `<button type="button" class="snap" data-a="photo" ${S.busy ? 'disabled' : ''}>${ICON.cam}<span><b>${S.busy === 'food' ? 'Смотрю на тарелку…' : 'Сфотографировать'}</b><small>Узнаю продукты и прикину граммы</small></span></button>` : ''}
  <label for="food">Или напиши, можно голосом с клавиатуры<textarea id="food" data-in="food" rows="2" placeholder="Гречка 200, куриная грудка, огурец">${esc(S.food)}</textarea></label><div class="two">${btn('Из списка', 'man')}${btn(S.busy === 'food' ? 'Считаю…' : 'Посчитать', 'calc', '', 'go', S.busy ? 'disabled' : '')}</div>
  ${rec.length ? `<div class="fld"><b>Недавнее</b><div class="chips">${rec.map(x => btn(esc(mealName(x).length > 42 ? mealName(x).slice(0, 40) + '…' : mealName(x)), 'rep', x.id, 'chip')).join('')}</div></div>` : ''}</section>
  <section>${head('Записано', f.length && !hide ? `<small>${kc(k)} ккал</small>` : '')}${f.length ? Object.entries(groups).map(([g, a]) => `<h3>${g}</h3>${a.map(x => `<div class="line food">${x.ph ? `<img data-pic="${esc(x.ph)}" alt="">` : ''}<button type="button" class="txt grow" data-a="editf" data-v="${x.id}" aria-label="Исправить: ${esc(x.n)}"><b>${esc(mealName(x))}</b><small>${hm(x.at)}${hide ? '' : `, белок ${Math.round(x.p)} г`}</small></button>${hide ? '' : `<b class="d md">${kc(x.k)}</b>`}${icon('x', 'Удалить', 'del', x.id)}</div>`).join('')}`).join('') : '<p class="dim">Пока пусто. Начни с последнего приёма еды.</p>'}</section>
  ${ideas.length ? `<section>${head('Чем добрать')}${ideas.map(idea).join('')}<small>Из базы продуктов, без ИИ.</small></section>` : ''}</div>`;
}
const idea = v => `<div class="line"><span>${Meal.title(v.items)}${prof.hide ? '' : `<small>${kc(v.v.k)} ккал, белок ${v.v.p} г</small>`}</span>${btn('Съел', 'ate', v.items.map(i => i.n + '|' + i.g).join(';'), 'txt')}</div>`;
/** Длинный приём в списке: первые два продукта и сколько ещё. */
const mealName = x => x.items?.length > 3 ? `${x.items[0].n}, ${x.items[1].n.toLowerCase()} и ещё ${x.items.length - 2}` : x.n;
SHEET.eat = () => { const L = log(), d = S.day, t = Rules.target(L, d), k = t.k - sum(L.list('f', d), 'k'), p = t.p - sum(L.list('f', d), 'p'); return `<p class="dim">${prof.hide ? 'Что подойдёт сейчас.' : k > 100 ? `Осталось ${kc(k)} ккал${p > 10 ? ` и ${Math.round(p)} г белка` : ', белок закрыт'}.` : 'Цель на день закрыта. Если голоден, выбери лёгкое с белком.'}</p>${Meal.ideas({ k: Math.max(k, 250), p }, prof, +d.slice(8)).map(idea).join('')}${btn('Записать другое', 'tab', 'food', 'wide')}` };

/** Записать приём. Снимок уменьшен до миниатюры и лежит отдельно. */
const saveMeal = (items, pic, old, day = S.day) => { const id = old?.id || 'f-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); if (pic && !old) Pics.save(id, pic); put(id, { ...(old || { t: 'f', id, day, at: day === today() ? Date.now() : dateOf(day).getTime() }), ...Meal.doc(items), ...(pic && !old ? { ph: id } : {}) }); return id };
const askFood = (text, pic) => run('food', async () => { const r = await AI.food(text, pic && Pics.blob(pic.d)); if (!r.items.length) return toast('Не нашёл тут еды. Опиши словами'); S.meal = { ...r, pic: pic?.d, text }; S.food = '' });

Object.assign(A, {
  photo: () => { if (S.tab !== 'food') A.tab('food'); $('#ph').click() },
  calc: () => {
    const text = S.food.trim(); if (!text) return toast('Напиши, что было в тарелке'); const r = Meal.parse(text);
    // Всё узнали по базе: отвечаем сразу, без ИИ и без сети
    if (r.items.length && !r.rest.length || !sample && r.items.length) { S.meal = { items: r.items, ask: '', text }; S.food = ''; render(true); if (r.rest.length) toast('Не узнал: ' + r.rest.join(', ')); return } if (!sample) return toast('Не узнал. Выбери из списка или введи сам'); askFood(text);
  },
  man: () => { S.meal = { items: [], ask: '' }; S.in.addfood = ''; render(true); $('#addfood').focus() }, nof: () => { S.meal = null; S.in.addfood = S.in.whole = S.in.answer = ''; render(true) },
  addit: v => { const f = FOODS.find(x => x.n === v); S.meal.items.push(Meal.item(f, f.g)); S.in.addfood = ''; render(true) },
  rmit: v => { S.meal.items.splice(+v, 1); render(true) }, gram: (v, b) => { const i = S.meal.items[v], s = i.g < 50 ? 5 : i.g < 200 ? 10 : 25; S.meal.items[v] = Meal.setG(i, Math.max(1, Math.round((i.g + s * b.dataset.s) / s) * s)); render(true) },
  whole: () => { const g = num(S.in.whole); if (g < 10 || g > 5000) return toast('Проверь вес блюда'); S.meal.items = Meal.toTotal(S.meal.items, g); S.in.whole = ''; render(true) },
  answer: () => { const a = String(S.in.answer || '').trim(), m = S.meal; if (!a) return; S.in.answer = ''; askFood(`${m.text || Meal.title(m.items)}. Уточнение на вопрос «${m.ask}»: ${a}`, m.pic && { d: m.pic }) },
  savef: async () => {
    const m = S.meal, typed = String(S.in.addfood || '').trim(); if (typed) { const r = Meal.parse(typed); if (r.items.length) m.items.push(...r.items); else m.items.push({ n: typed, g: 0, lo: 0, hi: 0, fix: { k: '', p: '', f: '', c: '' }, src: 'own' }); S.in.addfood = ''; if (!r.items.length && !prof.hide) { render(true); return toast('Этого нет в базе: впиши калории с упаковки') } }
    const items = m.items.map(i => ({ ...i, n: String(i.n).trim(), ...(i.fix ? { fix: Object.fromEntries('kpfc'.split('').map(q => [q, num(i.fix[q])])) } : {}) })); if (!items.length) return toast('Добавь хотя бы один продукт'); if (items.some(i => !i.n || !prof.hide && i.fix && (i.fix.k <= 0 || i.fix.k > 9000))) return toast('Впиши название и калории');
    let pic = null; if (m.pic && !m.id) pic = (await Pics.shrink(Pics.blob(m.pic), 200, .7)).d; S.meal = null; S.in.whole = S.in.answer = ''; const old = m.id && ev[m.id]; saveMeal(items, pic, old); if (m.at) markAct(m.at, 1); toast(old ? 'Исправлено' : 'Записано', old ? () => put(old.id, old) : null);
  },
  editf: v => { const x = ev[v]; S.tab = 'food'; S.meal = { id: v, items: structuredClone(x.items || [{ n: x.n, g: 0, lo: 0, hi: 0, fix: { k: x.k, p: x.p, f: x.f, c: x.c }, src: 'own' }]), ask: '' }; render(true); scrollTo(0, 0) },
  rep: v => { const { n, k, p, f, c, g, items } = ev[v]; add({ t: 'f', n, k, p, f, c, g, items }); toast('Записано ещё раз') }, eat: () => sheet({ k: 'eat', title: 'Что съесть' }), ate: v => { S.sheet = null; const id = saveMeal(v.split(';').map(s => { const [n, g] = s.split('|'); return Meal.item(FOODS.find(x => x.n === n), +g) })); toast('Записано', () => put(id, null)) },
  water: () => add({ t: 'h', ml: kit.glass }), unwater: () => del(log().list('h', S.day).at(-1).id),
});
