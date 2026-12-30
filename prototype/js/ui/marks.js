// Линии на снимке тела: ставит телефон по силуэту, ИИ или сам человек. По ним код считает размеры, и под них подгоняется модель
const mainOf = side => side === 'side' ? Object.keys(Shape.LINES.side) : Shape.MAIN, RELIEF = { auto: 'По расчёту', 0: 'Не виден', 1: 'Чуть', 2: 'Заметен', 3: 'Чёткий' };
/** Где лежит линия: [высота, левый край, правый край] в долях снимка. Пока её не трогали, стоит на обычном месте. */
const lineAt = (m, side, k) => { if (m[k]) return [m['y' + k], ...m[k]]; const [y, a, b] = USUAL[side][k], h = m.bot - m.top, mid = m.wa ? (m.wa[0] + m.wa[1]) / 2 : .5; return [m.top + y * h, mid + a * h / m.asp, mid + b * h / m.asp] };
/** Главные линии встают на снимок, даже если человек поправил только одну. */
const fixed = (m, side) => { const r = { ...m, g: undefined }; for (const k of mainOf(side)) if (!r[k]) { const [y, a, b] = lineAt(m, side, k); r[k] = [a, b]; r['y' + k] = y } return r };
const markText = (m, side) => {
  if (m.g) return 'Линии пока стоят примерно'; const set = Object.entries(Shape.LINES[side]).filter(([k]) => m[k]), ok = set.filter(([k]) => Shape.seen(m, side, k)), bad = set.filter(([k]) => !Shape.seen(m, side, k)), low = (a, f) => a.map(([k, n], i) => (i ? n.toLowerCase() : n) + f(k)).join(', ');
  return [ok.length && low(ok, k => ' ' + Math.round(Body.width(m[k], m, prof.cm, m.asp))) + ' см', bad.length && 'Проверь точки: ' + low(bad, () => '').toLowerCase()].filter(Boolean).join('. ');
};
/** Края тела телефон находит сам, и снимок никуда не уходит. Там, где модели в телефоне нет, спрашиваем ИИ. */
async function findLines(blob, side, asp) {
  if (!window.POSE) return AI.marks(blob, side, asp); const r = await POSE.body(blob).catch(() => { throw Object.assign(new Error('нет модели'), { code: 'no_model' }) }), f = r && Outline.lines(r.mask, r.joints, side); return f && Shape.place(f, side, asp);
}
const putPhoto = (o, m) => put(o.id, { ...ev[o.id], [o.side]: m });

SHEET.marks = o => {
  const m = ev[o.id]?.[o.side], finds = window.POSE || sample && images; if (!m) return ''; const more = o.side === 'front' && S.in.m_set === 'more', keys = Object.keys(Shape.LINES[o.side]).filter(k => more ? !Shape.MAIN.includes(k) : mainOf(o.side).includes(k)), edge = (k, n) => `<i class="ln" data-drag="${k}" style="top:${m[k] * 100}%"><span>${n}</span></i>`;
  return `<p class="dim">${more ? 'Эти линии по желанию. С ними точнее руки, шея и ноги модели. Сдвинь точки к краям, лишние не трогай.' : `Подвинь верхнюю линию к макушке, нижнюю к полу, а точки к краям тела. По росту ${prof.cm} см я посчитаю размеры.`}</p>${o.side === 'front' ? chips('m_set', { main: 'Главные', more: 'Точнее' }, more ? 'more' : 'main', 'inr') : ''}
  <div class="mark" id="mark" style="--asp:${m.asp}"><img data-pic="${o.id}-${o.side}" alt="">${more ? '' : edge('top', 'макушка') + edge('bot', 'пол')}${keys.map(k => { const [y, a, b] = lineAt(m, o.side, k).map(v => v * 100); return `<u data-u="${k}" class="${m[k] ? '' : 'soft'}" style="top:${y}%;left:${a}%;width:${b - a}%"><b>${Shape.LINES[o.side][k]}</b></u>${[a, b].map((x, i) => `<i class="pt" data-drag="${k}${i}" style="top:${y}%;left:${x}%"></i>`).join('')}` }).join('')}</div>
  <p class="mid" id="marktxt">${markText(m, o.side)}</p>${Body.scale(m, prof.cm) ? '' : '<small>Линии слишком близко друг к другу.</small>'}${more ? `<div class="fld"><b>Рельеф мышц на модели</b>${chips('rel', RELIEF, m.rel ?? 'auto', 'rel')}</div>` : ''}
  <div class="two">${finds ? btn(S.busy === 'marks' ? 'Ищу…' : window.POSE ? 'Найти края' : 'Поставить с ИИ', 'automarks', o.id + '|' + o.side, m.g ? 'go' : '', S.busy ? 'disabled' : '') : ''}${btn(m.g ? 'Линии верные' : 'Готово', 'markok', '', m.g && finds ? '' : 'go')}</div>`;
};
Object.assign(A, {
  marks: v => { const [id, side] = v.split('|'); S.in.m_set = 'main'; sheet({ k: 'marks', title: SIDE[side], id, side }) },
  markok: () => { const o = S.sheet, m = ev[o.id][o.side]; S.sheet = null; putPhoto(o, fixed(m, o.side)); if (o.side !== 'back' && prof.figure !== 'sport') scrollTo({ top: 0, behavior: 'smooth' }) },
  rel: v => { const o = S.sheet, m = ev[o.id][o.side]; putPhoto(o, { ...m, rel: v === 'auto' ? undefined : +v }) },
  automarks: v => run('marks', async () => { const [id, side] = v.split('|'), m = await findLines(Pics.blob(await Pics.get(`${id}-${side}`)), side, ev[id][side].asp); if (!m) return toast('Не вижу фигуру целиком. Поставь линии сам или сделай другой снимок'); putPhoto({ id, side }, { asp: ev[id][side].asp, ...m }); const lost = mainOf(side).filter(k => !m[k]).map(k => Shape.LINES[side][k].toLowerCase()); if (lost.length) toast(`Не отделил от рук: ${lost.join(', ')}. Поправь сам или отведи руки и сними ещё раз`) }),
});
/** Новый снимок тела: уменьшить, сохранить, открыть линии. */
async function shotBody(file) { const side = S.in.b_new, p = await Pics.shrink(file, 1000, .72), d = today(), b = log().list('b', d)[0] || { t: 'b', id: 'b-' + d, day: d, at: Date.now() }; await Pics.save(`${b.id}-${side}`, p.d); put(b.id, { ...b, [side]: { g: 1, top: .05, bot: .95, asp: p.asp } }); A.marks(b.id + '|' + side); if (window.POSE) await A.automarks(b.id + '|' + side) }

// Линии и точки двигаются пальцем
let dragging = null;
document.addEventListener('pointerdown', e => { const k = e.target.closest('[data-drag]'); if (k) { dragging = k.dataset.drag; e.preventDefault() } });
document.addEventListener('pointermove', e => {
  if (!dragging) return; const box = $('#mark'), r = box.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1), o = S.sheet; let m = ev[o.id][o.side];
  if (dragging === 'top') m = { ...m, top: Math.min(y, m.bot - .2) }; else if (dragging === 'bot') m = { ...m, bot: Math.max(y, m.top + .2) }; else { m = fixed(m, o.side); const k = dragging.slice(0, 2), i = +dragging[2], [, ...v] = lineAt(m, o.side, k); v[i] = i ? Math.max(x, v[0] + .02) : Math.min(x, v[1] - .02); m[k] = v; m['y' + k] = y }
  ev[o.id] = { ...ev[o.id], [o.side]: m }; $$('.ln', box).forEach(l => { l.style.top = m[l.dataset.drag] * 100 + '%' });
  $$('u', box).forEach(u => { const k = u.dataset.u, [t, a, b] = lineAt(m, o.side, k).map(v => v * 100); u.style.cssText = `top:${t}%;left:${a}%;width:${b - a}%`; u.className = m[k] ? '' : 'soft'; [a, b].forEach((x, i) => { $(`[data-drag=${k}${i}]`, box).style.cssText = `top:${t}%;left:${x}%` }) }); $('#marktxt').textContent = markText(m, o.side);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (!dragging) return; dragging = null; const o = S.sheet; if (o) put(o.id, ev[o.id], true) });
