// Отрисовка, события, часы отдыха, запуск
const TABS = { day: 'Сегодня', gym: 'Тренировка', food: 'Еда', body: 'Прогресс', coach: 'Тренер' }, VIEW = { day: vDay, gym: vGym, food: vFood, body: vBody, coach: vCoach };
// Крупная фигура и текущее упражнение живут между перерисовками, иначе они бы мигали
const heroCv = cvs(1560, 1720);
function paintHero() { const b = $('#hero'); if (!b) return; b.append(heroCv); Shirt.draw(heroCv, b.dataset.shot, kit, JSON.parse(b.dataset.o)).catch(() => heroCv.classList.add('none')) }
let stage = null;
function keepStage() { const c = $('canvas[data-play]', app); if (!c) { stage = null; return } if (stage && stage.dataset.play === c.dataset.play && Player.on.has(stage)) c.replaceWith(stage); else stage = c }

function render(force) {
  if (!ready) return; const a = document.activeElement, win = $('#sheet'), inside = a && (app.contains(a) || win.contains(a));
  if (!force && inside && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { dirty = true; return } dirty = false;
  const key = inside && (a.id ? '#' + a.id : ['a', 'k', 'v', 's'].filter(x => a.dataset[x] != null).map(x => `[data-${x}="${CSS.escape(a.dataset[x])}"]`).join('')), sub = !prof || S.set || S.kit;
  app.innerHTML = !prof || S.set ? vSet() : S.kit ? vKit() : S.sum && log().list('done', S.day).length ? vSum() : VIEW[S.tab]();
  document.body.dataset.tab = sub ? '' : S.tab; const N = $('#nav'); N.hidden = sub; N.innerHTML = Object.entries(TABS).map(([k, v]) => `<button type="button" data-a="tab" data-v="${k}" class="${S.tab === k ? 'on' : ''}" ${S.tab === k ? 'aria-current="page"' : ''}>${ICON[k]}<span>${v}</span></button>`).join('');
  keepStage(); paintHero(); dress(app); paintSheet(); clock();
  if (key && force) (win.contains($(key, win)) ? win : app).querySelector(key)?.focus({ preventScroll: true });
}
addEventListener('focusout', () => setTimeout(() => dirty && render(), 150));

// ---------- Отдых между подходами и время упражнения ----------
let tick = 0;
function clock() {
  const on = !!prof && !S.set && !S.kit && !S.sum && Date.now() < S.rest + 6000, left = Math.ceil((S.rest - Date.now()) / 1000), el = $('#rest'); el.hidden = !on; document.body.classList.toggle('resting', on);
  if (on) { el.classList.toggle('over', left <= 0); $('#restl').textContent = left > 0 ? 'Отдых' : 'Можно следующий подход'; $('#restn').textContent = left > 0 ? clockText(left) : ''; el.style.setProperty('--p', clamp(1 - left / (S.restOf || 1), 0, 1)) }
  if (S.hold) { const i = $('.now [data-in^="r_"]'); if (i) i.value = Math.round((Date.now() - S.hold) / 1000) }
}
let rang = 0;
function ticking() { clearInterval(tick); tick = setInterval(() => { clock(); if (S.rest && S.rest !== rang && Date.now() >= S.rest) { rang = S.rest; navigator.vibrate?.([120, 60, 120]) } if (!S.hold && Date.now() > S.rest + 6500) clearInterval(tick) }, 250); clock() }
function rest(sec) { S.rest = Date.now() + sec * 1000; S.restOf = sec; ticking() }
let awake = null;
/** Не гасить экран во время тренировки, если телефон это умеет. */
function keepAwake() { if (!awake) awake = navigator.wakeLock?.request('screen').then(l => l.addEventListener('release', () => { awake = null })).catch(() => { awake = null }) }

// ---------- Общие действия ----------
const draft = () => S.ck ||= { ...blank(), ...log().ck(S.day) };
function setIn(k, v) { if (k === 'sleep' || k === 'kg') draft()[k] = v; else if (k === 'food' || k === 'chat') S[k] = v; else S.in[k] = v }
Object.assign(A, {
  close: () => sheet(null), tab: v => { S.about = v !== 'coach' ? null : S.tab === 'gym' ? board().cur?.x : S.tab === 'coach' ? S.about : null; S.tab = v; S.sum = false; S.set = false; S.kit = false; S.sheet = null; render(true); scrollTo(0, v === 'coach' ? document.body.scrollHeight : 0) },
  day: v => { const d = shift(S.day, +v); if (d <= today()) { Object.assign(S, { day: d, ck: null, open: false, in: {}, focus: null, sum: false, meal: null }); render(true) } },
  open: () => { S.ck = null; draft(); S.open = true; S.tab = 'day'; S.sum = false; render(true); $('#check')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) },
  step: (v, b) => { const k = b.dataset.k, i = document.getElementById(k); setIn(k, Math.max(0, Math.round((num(i.value) + +b.dataset.s) * 100) / 100)); if (Eye.now?.done) Eye.paint(); else render(true) },
  pick: (v, b) => { draft()[b.dataset.k] = b.dataset.k === 'pain' ? v : +v; render(true) },
  ck: () => { const d = draft(), kg = num(d.kg), sl = num(d.sleep), id = 'c-' + S.day; if (sl > 16) return toast('Проверь часы сна'); if (kg && (kg < 30 || kg > 300)) return toast('Проверь вес'); S.ck = null; S.open = false; put(id, { t: 'c', id, day: S.day, at: Date.now(), sleep: sl, en: d.en, st: d.st, pain: d.pain, kg: kg || null }); scrollTo({ top: 0, behavior: 'smooth' }) },
  steps: () => { S.in.steps = log().steps(S.day) || ''; sheet({ k: 'steps', title: 'Шаги за день' }) },
  savesteps: () => { const n = Math.round(num(S.in.steps)); if (n < 1 || n > 100000) return toast('Проверь число шагов'); S.sheet = null; const back = mine({ steps: n }, S.day); render(true); toast('Записано', back) },
  delck: () => { S.ck = null; S.open = false; del('c-' + S.day, 'Отметка удалена') }, del: v => { del(v); if (S.sheet) paintSheet() }, more: () => { S.rest = Math.max(S.rest, Date.now()) + 30000; S.restOf += 30; ticking() }, skip: () => { S.rest = 0; clock() },
});
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset.v, b) });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.sheet) sheet(null); if (e.key === 'Enter' && !e.shiftKey && ['chat', 'answer'].includes(e.target.id)) { e.preventDefault(); A[e.target.id === 'chat' ? 'ask' : 'answer']() } });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (d.in) setIn(d.in, t.value); if (d.p) { form()[d.p] = t.value; paintHero() } if (d.in === 'addfood') $('#hits').innerHTML = hits(t.value);
  if (d.it) { const i = S.meal.items[d.it]; if (d.f === 'n') i.n = t.value; else if (d.f === 'g') { S.meal.items[d.it] = Meal.setG(i, clamp(Math.round(num(t.value)), 0, 5000)); const k = $('#kk' + d.it); if (k) k.textContent = kc(Meal.of(S.meal.items[d.it]).k) } else i.fix[d.f] = t.value }
  if (d.g) { S.in[d.g] = t.value; setGear(...d.g.split('.'), t.value) }
  // Цвет и имя меняются на глазах, без перерисовки поля, в котором человек сейчас пишет
  if (d.kitf) { kit[d.kitf] = t.value; applyKit(); $('#hero').dataset.o = JSON.stringify(kitHero()); paintHero(); $$('canvas[data-kit]').forEach(c => Shirt.mini(c, { ...kit, ...JSON.parse(c.dataset.kit) })) }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (d.kitf) saveKit(true); if (d.g) { delete S.in[d.g]; setTimeout(() => { render(true) }) } if (d.f === 'g' || ['whole', 'o_w', 'o_r'].includes(d.in)) setTimeout(() => render(true));
  const f = t.files?.[0]; if (!f) return; t.value = ''; if (t.id === 'ph') Pics.shrink(f, 1100).then(p => askFood(S.food.trim(), p)).catch(() => toast('Не открыл этот снимок. Попробуй другой')); if (t.id === 'phb') shotBody(f).catch(() => toast('Не открыл этот снимок. Попробуй другой'));
});

// ---------- Запуск ----------
const cover = (h, p) => `<header class="hero">${heroBox('hero', { num: null, name: 'Форма' })}<div class="cap"><h1>${h}</h1><p>${p}</p></div></header>`;
async function boot() {
  applyKit(); app.innerHTML = cover('Форма', 'Загружаю твои записи…'); paintHero();
  const lim = p => Promise.race([p, new Promise(r => setTimeout(() => r(null), 12000))]), use = n => window.host?.use ? window.host.use(n).catch(() => null) : Promise.resolve(null);
  use('sample').then(async s => { sample = s; if (s) try { images = !!(await s.limits()).images } catch {} render() });
  const [d, u] = await Promise.all([lim(use('db')), lim(use('user'))]); let id = null; try { id = u && await lim(u.id()) } catch {}
  if (!d || !id) { ready = true; $('#note').textContent = 'Хранилище недоступно: можно посмотреть, но записи пропадут после закрытия. Открой страницу, войдя в свой аккаунт.'; return render() }
  db = d; base = 'data/users/' + id;
  const wait = setTimeout(() => { if (!ready) { app.innerHTML = cover('Не загрузилось', 'Записи на месте, но связи с хранилищем нет. Проверь интернет и открой страницу снова.'); paintHero() } }, 12000);
  db.collection(base).onSnapshot(s => {
    if (!ready && s.metadata?.fromCache) return; const m = {}; let p = null;
    s.docs.forEach(x => { if (x.id === 'profile') p = { ...x.data() }; else m[x.id] = { ...x.data() } });
    for (const k in pending) if (k === 'profile') p = pending[k]; else if (pending[k]) m[k] = pending[k]; else delete m[k];
    const same = ready && JSON.stringify([m, p]) === JSON.stringify([ev, prof]); ev = m; prof = p; fresh(); wear(p);
    clearTimeout(wait); $('#note').textContent = ''; if (!ready || !same) { ready = true; render() }
  }, () => { $('#note').textContent = 'Нет связи с хранилищем. Новые записи могут не сохраниться.' });
}
let was = today(); setInterval(() => { const t = today(); if (t !== was) { if (S.day === was) { Object.assign(S, { day: t, ck: null, in: {}, focus: null, sum: false }); render() } was = t } }, 30000);
const hot = window.host?.hot, restore = d => { if (d?.S) S = { ...S, ...d.S, busy: '', sheet: null }; hot?.snapshot?.(() => ({ S: { ...S, meal: null } })); boot() };
hot?.ready ? hot.ready(restore) : restore(hot?.data);
