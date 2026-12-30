// Разбор слов: правила приложения целиком, без ИИ. Файл большой, поэтому берём его, когда до чата дошли
const box = document.querySelector('.talk'), input = box.querySelector('textarea'), reply = box.querySelector('.reply'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, el = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const MAN = { sex: 'm', goal: 'gain', lvl: 'mid', eq: 'g', days: 3, wake: '07:00', age: 28, cm: 181, kg: 80 }; let R = null, typing = 0;

function show() {
  if (!R) return; const { Chat, Hear, Meal, mkLog } = R, words = input.value.trim(); if (!words) return reply.replaceChildren(el('p', 'Напиши что угодно: что на тарелке, какой был подход, что болит.'));
  const r = Hear.read(mkLog(MAN, {}), new Date().toLocaleDateString('sv'), words); if (!r) return reply.replaceChildren(el('p', 'Такого в правилах нет. В приложении ответит ИИ, если ты это разрешишь.'));
  const food = r.acts.filter(a => a.k === 'food').flatMap(a => Chat.meal(a.v)), acts = r.acts.map(a => Chat.label(a.k, a.v)).filter(Boolean), table = el('ul', ''), row = el('div', '', 'acts');
  table.append(...food.map(i => { const li = el('li', ''); li.append(el('span', i.n), el('span', `${i.g} г`), el('b', Math.round(Meal.of(i).k))); return li }));
  row.append(...acts.map((t, i) => { const b = el('button', t, i ? 'btn' : 'btn go'); b.type = 'button'; b.onclick = () => { b.textContent = Chat.done(t); b.disabled = true }; return b })); reply.replaceChildren(el('p', r.t), ...food.length ? [table] : [], ...acts.length ? [row] : []);
}
/** Фраза набирается сама, пока человек не начал писать. */
function type(text) { clearInterval(typing); if (calm) { input.value = text; return show() } let n = 0; input.value = ''; typing = setInterval(() => { input.value = text.slice(0, ++n); if (n >= text.length) { clearInterval(typing); show() } }, 32) }

input.addEventListener('input', () => { clearInterval(typing); show() }); input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur() } }); box.querySelector('.tries').addEventListener('click', e => { if (e.target.type === 'button') type(e.target.textContent) });
new IntersectionObserver(async (e, me) => { if (!e.at(-1).isIntersecting) return; me.disconnect(); R = await import('./logic.mjs'); show() }, { rootMargin: '60% 0px' }).observe(box);
