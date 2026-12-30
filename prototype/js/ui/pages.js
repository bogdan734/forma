// Конструктор формы и настройки
// ---------- Форма ----------
const kitHero = () => { const s = Rules.state(log(), today())?.s ?? 88; return { num: s, level: s, name: kit.name.trim() || wd(today()) } };
const swatch = (o, on, a, v, name, k = '') => `<button type="button" data-a="${a}" data-k="${k}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${name}" title="${name}"><canvas data-kit="${esc(JSON.stringify(o))}" width="176" height="176"></canvas>${k ? `<small>${name}</small>` : ''}</button>`;
function vKit() {
  return `<header class="hero pin">${heroBox('hero', kitHero())}<div class="top"><span></span>${btn('Готово', 'kitok', '', 'pill on')}</div></header><div class="w over"><section><h1>Твоя форма</h1><p class="dim">Цвета формы становятся цветами всего приложения.</p></section>
  <section>${head('Цвета', btn('Удиви меня', 'rnd', '', 'txt'))}<div class="sw" id="kitcol">${KITS.map(([n, c1, c2]) => swatch({ c1, c2 }, c1 === kit.c1 && c2 === kit.c2, 'setkit', c1 + ',' + c2, n)).join('')}</div><div class="grid"><label for="c1">Свой основной<input type="color" id="c1" data-kitf="c1" value="${kit.c1}"></label><label for="c2">Свой второй<input type="color" id="c2" data-kitf="c2" value="${kit.c2}"></label></div></section>
  <section>${head('Рисунок')}<div class="sw" id="kitpat">${Object.entries(PATS).map(([k, n]) => swatch({ pat: k, tone: false }, kit.pat === k, 'ks', k, n, 'pat')).join('')}</div>${chips('tone', { true: 'В тон ткани', false: 'Ярким цветом' }, kit.tone, 'ks')}</section>
  <section>${head('Цифры')}<div class="fonts">${Object.entries(NUMS).map(([k, [n]]) => `<button type="button" data-a="ks" data-k="num" data-v="${k}" class="f-${k} ${kit.num === k ? 'on' : ''}" aria-pressed="${kit.num === k}"><b>67</b><small>${n}</small></button>`).join('')}</div><label for="kname">Имя на спине. Если пусто, там день недели<input id="kname" data-kitf="name" maxlength="14" autocomplete="off" value="${esc(kit.name)}"></label></section>
  <section>${head('Фигура')}${figPick()}</section>
  <section>${head('Фон приложения')}${chips('field', FIELDS, kit.field, 'ks')}</section>
  <section>${head('Экран «Сегодня»')}<div class="rows">${kit.blocks.map((b, i) => { const on = !kit.off.includes(b); return `<div class="line"><button type="button" class="tg txt grow ${on ? 'on' : ''}" data-a="blk" data-v="${b}" aria-pressed="${on}"><i>${on ? ICON.ok : ''}</i>${BLOCKS[b]}</button><button type="button" class="ico" data-a="mv" data-v="${b}" data-s="-1" aria-label="${BLOCKS[b]}: выше" ${i ? '' : 'disabled'}>↑</button><button type="button" class="ico" data-a="mv" data-v="${b}" data-s="1" aria-label="${BLOCKS[b]}: ниже" ${i < kit.blocks.length - 1 ? '' : 'disabled'}>↓</button></div>` }).join('')}</div><div class="fld"><b>Один стакан воды</b>${chips('glass', { 200: '200 мл', 250: '250 мл', 300: '300 мл', 500: '500 мл' }, kit.glass, 'ks')}</div></section>
  <section><div class="two">${btn('Отменить', 'kitno')}${btn('Готово', 'kitok', '', 'go')}</div></section></div>`;
}
function saveKit(quiet) { applyKit(); if (prof) put('profile', { ...prof, kit: { ...kit } }, quiet); else if (!quiet) render(true) }

// ---------- Настройки и первая анкета ----------
const P0 = { sex: 'm', goal: 'gain', lvl: 'new', eq: 'g', main: 'gym', days: 3, mins: 60, wake: '07:00', act: 'mix' };
const GOALS = { lose: 'Уходит жир, мышцы остаются', keep: 'Подходов меньше, веса те же', gain: 'Больше подходов и белка', power: 'Тяжёлые веса, мало повторов', health: 'Сила, равновесие и ходьба' };
const LVL = { new: ['Меньше полугода', 'простые движения, по 2 подхода'], mid: ['От полугода', 'свободные веса, по 3 подхода'], pro: ['Больше двух лет', 'до 4–5 подходов в базе'] };
const GEAR = { pull: 'Турник', bench: 'Скамья', dip: 'Брусья', chair: 'Стул', table: 'Крепкий стол', pack: 'Рюкзак', slide: 'Скользкий пол', rope: 'Скакалка' };
const form = () => S.form ||= {};
const draftProf = () => ({ ...P0, ...prof, ...S.form });
/** «8, 12,5 и 16» → [8, 12.5, 16]. Запятая без пробела перед 5 это десятичная. */
const weightList = t => [...new Set(String(t).replace(/(\d+),(\d+)(?!\d)/g, (_, a, b) => a + (b === '5' || +a < 10 && (b === '25' || b === '75') ? '.' : ' ') + b).split(/[^\d.]+/).map(Number).filter(v => v > 0 && v <= 120))].sort((a, b) => a - b);

/** Снаряды места. В анкете меняют черновик, в окне места сразу профиль. */
function gearForm(pl) {
  const g = Plan.gear(draftProf(), pl), txt = (k, n, ph) => `<label for="g_${k}">${n}<input id="g_${k}" data-g="${pl}.${k}" autocomplete="off" value="${esc(S.in[`${pl}.${k}`] ?? g[k].map(n2).join(', '))}" placeholder="${ph}"></label>`;
  if (pl === 'gym') return `<div class="fld"><b>Самый лёгкий гриф в зале</b>${chips('barMin', { 20: '20 кг', 15: '15 кг', 10: '10 кг' }, g.barMin || 20, 'gset', 'pl-gym')}</div>`;
  return `<div class="gear" data-pl="${pl}">${txt('db', 'Гантели, кг. Перечисли веса', 'нет')}${g.db.length ? chips('dbn', { 2: 'По две каждого веса', 1: 'Только одна' }, g.dbn === 1 ? 1 : 2, 'gset') : ''}${txt('kb', 'Гири, кг', 'нет')}<div class="fld"><b>Резинки</b>${chips('band', { 1: 'Лёгкая', 2: 'Средняя', 3: 'Тугая' }, g.band, 'gset')}</div><div class="fld"><b>Что ещё есть</b>${chips('has', GEAR, Object.keys(GEAR).filter(k => g[k]), 'gset')}</div></div>`;
}
function setGear(pl, k, v) {
  const g = Plan.gear(draftProf(), pl); if (k === 'has') g[v] = g[v] ? 0 : 1; else if (k === 'band') g.band = g.band.includes(+v) ? g.band.filter(b => b !== +v) : [...g.band, +v].sort(); else if (k === 'dbn' || k === 'barMin') g[k] = +v; else { g[k] = weightList(v); if (k === 'db' && !g.dbn) g.dbn = 2 }
  const own = pl === 'gym' ? { ...draftProf().gear?.gym, barMin: g.barMin } : g, all = { ...draftProf().gear, [pl]: own }; if (S.set || !prof) form().gear = all; else put('profile', { ...prof, gear: all }, true);
}

function vSet() {
  const p = draftProf(), first = !prof, inp = (k, l, ph = '') => `<label for="p_${k}">${l}<input id="p_${k}" data-p="${k}" inputmode="decimal" autocomplete="off" value="${esc(p[k] || '')}" placeholder="${ph}"></label>`, fl = p.flags || [], list = (k, o, a = 'pf') => `<div class="rows">${Object.entries(o).map(([v, [n, t]]) => `<button type="button" class="opt ${String(p[k]) === v ? 'on' : ''}" data-a="${a}" data-k="${k}" data-v="${v}" aria-pressed="${String(p[k]) === v}"><span><b>${n}</b><small>${t}</small></span>${String(p[k]) === v ? ICON.ok : ''}</button>`).join('')}</div>`;
  return `<header class="hero ${first ? '' : 'short'}">${heroBox('hero', { num: null, name: kit.name.trim() || 'Форма' })}${first ? '' : `<div class="top">${icon('prev', 'Назад', 'unset')}<span></span></div>`}<div class="cap"><h1>${first ? 'Соберём твою программу' : 'Настройки'}</h1><p>${first ? 'Пол, возраст, вес, опыт и снаряды меняют всё: упражнения, веса и отдых.' : 'План пересчитается сразу.'}</p></div></header>
  <div class="w">${first ? '' : `<section>${btn(ICON.kit + 'Твоя форма: цвета, цифры, экран', 'kit', '', 'wide')}</section>`}
  <section>${head('О тебе')}${chips('sex', { m: 'Мужчина', f: 'Женщина' }, p.sex, 'pf')}<div class="grid3">${inp('age', 'Возраст')}${inp('cm', 'Рост, см')}${inp('kg', 'Вес, кг')}</div></section>
  <section>${head('Цель')}${list('goal', Object.fromEntries(Object.keys(GOAL).map(k => [k, [GOAL[k], GOALS[k]]])))}</section>
  <section>${head('Сколько занимаешься')}${list('lvl', LVL)}</section>
  <section>${head('Где и как часто')}${chips('main', { gym: 'В зале', home: 'Дома', out: 'На улице' }, Plan.main(p), 'pf')}<div class="fld"><b>Дней в неделю</b>${chips('days', { 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }, p.days, 'pf')}</div><div class="fld"><b>Сколько минут есть на тренировку</b>${chips('mins', { 20: 20, 30: 30, 45: 45, 60: 60, 75: 75, 90: 90 }, p.mins || 60, 'pf')}</div>${gearForm(Plan.main(p))}${first ? '' : `<div class="two">${Object.keys(PLACE).filter(k => k !== Plan.main(p) && k !== 'gym').map(k => btn('Снаряды: ' + PLACE[k][0].toLowerCase(), 'gear', k)).join('')}</div>`}</section>
  <section>${head('Здоровье')}<div class="fld"><b>Что беречь</b><small>Упражнения на эту зону уберу совсем</small>${chips('hurt', Object.fromEntries(['knee', 'back', 'shoulder', 'arm'].map(k => [k, PAIN[k]])), p.hurt || [], 'pm')}</div><div class="fld"><b>Есть что-то из этого?</b>${chips('flags', FLAG, fl, 'pm')}</div>${fl.length ? `<div class="fld alert"><b>Врач разрешил силовые?</b><small>Без разрешения программу не строю</small>${chips('okdoc', { 1: 'Да', 0: 'Пока нет' }, p.okdoc ? 1 : 0, 'pf')}</div>` : ''}</section>
  <section><details ${first ? '' : 'open'}><summary><h2>Подробнее</h2><small>Акцент, еда, старт по силе</small>${ICON.more}</summary><div class="fld"><b>Акцент, до трёх</b>${chips('focus', Object.fromEntries(Object.entries(GROUP).map(([k, [n]]) => [k, n])), p.focus || [], 'pm')}</div><div class="fld"><b>Проверка силы</b><small>Сколько раз получится за подход. Стартовые веса станут точнее</small><div class="grid">${inp('push', 'Отжиманий', p.cal?.push ?? 'не знаю')}${inp('pull', 'Подтягиваний', p.cal?.pull ?? 'не знаю')}</div></div>${pastForm(p)}<div class="fld"><b>День вне тренировок</b>${chips('act', { sit: 'В основном сижу', mix: 'По-разному', move: 'Много на ногах' }, p.act || 'mix', 'pf')}</div><div class="fld"><b>Чего не ешь</b>${chips('no', Object.fromEntries(Object.entries(DIET).map(([k, [n]]) => [k, n])), p.no || [], 'pm')}</div><div class="grid">${p.hide ? '' : inp('goalKg', 'Целевой вес, кг', 'если есть')}<label for="p_wake">Когда встаёшь<input type="time" id="p_wake" data-p="wake" value="${esc(p.wake)}"></label></div><label for="p_note">Что ещё знать тренеру. Это увидит ИИ<textarea id="p_note" data-p="note" rows="2">${esc(p.note)}</textarea></label><div class="fld"><b>Калории и вес на экране</b><small>Если числа тревожат, их можно убрать совсем. Фото и замеры тела тоже уйдут с экрана</small>${chips('hide', { 0: 'Показывать', 1: 'Скрыть' }, p.hide ? 1 : 0, 'pf')}</div></details></section>
  ${first ? '' : MORE.map(f => f()).join('')}
  <section><p id="perr" class="warn" role="alert"></p>${btn(first ? 'Собрать программу' : 'Сохранить', 'prof', '', 'go wide')}<small>Для взрослых. При беременности, болезнях сердца, диабете, недавней травме или расстройстве пищевого поведения план нужно согласовать с врачом. Записи лежат в твоём личном разделе, другим их не видно.</small></section></div>`;
}
SHEET.gear = o => `<p class="dim">По этому списку подбираю упражнения и веса.</p>${gearForm(o.pl)}${btn('Готово', 'close', '', 'go wide')}`;

Object.assign(A, {
  kit: () => { S.kitWas = JSON.stringify([kit, prof.figure]); S.set = false; S.form = null; S.kit = true; render(true); scrollTo(0, 0) }, kitok: () => { S.kit = false; render(true); scrollTo(0, 0) }, kitno: () => { const [k, figure] = JSON.parse(S.kitWas); kit = cleanKit(k); prof = { ...prof, figure: figure || undefined }; S.kit = false; saveKit(); scrollTo(0, 0) },
  setkit: v => { [kit.c1, kit.c2] = v.split(','); saveKit() }, ks: (v, b) => { const k = b.dataset.k; kit[k] = k === 'tone' ? v === 'true' : k === 'glass' ? +v : v; saveKit() },
  rnd: () => { const any = a => a[Math.floor(Math.random() * a.length)], [, c1, c2] = any(KITS.filter(k => k[1] !== kit.c1 || k[2] !== kit.c2)); Object.assign(kit, { c1, c2, pat: any(Object.keys(PATS).filter(p => p !== kit.pat)), num: any(Object.keys(NUMS)), tone: Math.random() < .5 }); saveKit() },
  blk: v => { kit.off = kit.off.includes(v) ? kit.off.filter(x => x !== v) : [...kit.off, v]; saveKit() }, mv: (v, b) => { const a = [...kit.blocks], i = a.indexOf(v), j = i + +b.dataset.s; [a[i], a[j]] = [a[j], a[i]]; kit.blocks = a; saveKit() },
  set: () => { S.sheet = null; S.set = true; S.form = null; S.in = {}; render(true); scrollTo(0, 0) }, unset: () => { S.set = false; S.form = null; render(true); scrollTo(0, 0) },
  pf: (v, b) => { const k = b.dataset.k, f = form(); f[k] = ['days', 'mins'].includes(k) ? +v : k === 'hide' ? +v : k === 'okdoc' ? (+v ? today() : null) : v; if (k === 'main') f.eq = undefined; render(true) },
  pm: (v, b) => { const k = b.dataset.k, a = draftProf()[k] || [], n = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; if (k === 'focus' && n.length > CFG.focusMax) return toast('Не больше трёх: иначе акцента не будет'); form()[k] = n; render(true) },
  gset: (v, b) => { const pl = b.closest('.gear')?.dataset.pl || 'gym'; setGear(pl, b.dataset.k, v); S.set || !prof ? render(true) : (render(true), paintSheet()) }, gear: v => { S.in = {}; const pl = v || planOf().place.t; sheet({ k: 'gear', title: 'Снаряды: ' + PLACE[pl][0].toLowerCase(), pl }) },
  prof: () => {
    const p = draftProf(); for (const k of ['age', 'cm', 'kg', 'days', 'goalKg']) p[k] = num(p[k]);
    const e = !p.age || p.age > 100 ? 'Укажи возраст' : p.age < CFG.age.min ? 'Приложение рассчитано на взрослых. До 18 план лучше составить с тренером и врачом' : p.cm < 120 || p.cm > 230 ? 'Проверь рост' : p.kg < 30 || p.kg > 300 ? 'Проверь вес' : p.goalKg && (p.goalKg > 300 || p.goalKg / (p.cm / 100) ** 2 < CFG.food.bmiMin) ? 'Такой целевой вес слишком низкий или ошибочный для твоего роста' : '';
    if (e) { const el = $('#perr'); el.textContent = e; el.scrollIntoView({ block: 'center' }); return } if (prof && prof.goal !== p.goal) { p.adj = 0; p.adjAt = null }
    const cal = { ...p.cal }; for (const k of ['push', 'pull']) if (S.form?.[k] !== undefined) { const v = String(S.form[k]).trim(); if (v === '') delete cal[k]; else cal[k] = clamp(Math.round(num(v)), 0, 200) } p.cal = cal; delete p.push; delete p.pull; takePast(p);
    p.main = Plan.main(p); p.wake = p.wake || '07:00'; p.note = String(p.note || '').slice(0, 600); if (!p.flags?.length) p.okdoc = null; S.set = false; S.form = null; S.in = {}; S.tab = 'day'; S.focus = null; put('profile', p); scrollTo(0, 0);
  },
});
