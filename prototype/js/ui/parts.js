// Детали экранов: значки, кнопки, полосы, окно снизу
const svg = (d, o = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" ${o}>${d}</svg>`;
const ICON = {
  day: svg('<path d="M3.5 11.2L12 4l8.5 7.2M6 9.4V20h12V9.4"/><path d="M10 20v-5.5h4V20"/>'),
  gym: svg('<path d="M2 12h2.2M19.8 12H22M4.2 8.8v6.4M7.4 6v12M16.6 6v12M19.8 8.8v6.4M7.4 12h9.2"/>'),
  food: svg('<path d="M4.6 3v4.2a2.4 2.4 0 0 0 4.8 0V3M7 3v18M17 21V3c-1.7 0-3 2.7-3 6s1.3 5 3 5"/>'),
  body: svg('<circle cx="12" cy="4.6" r="2.1"/><path d="M5 8.6c2.2.8 4.5 1.2 7 1.2s4.8-.4 7-1.2M12 9.8v4.7M9.3 21l1.2-6.5h3l1.2 6.5"/>'),
  coach: svg('<path d="M20.5 11.5c0 4.1-3.8 7.5-8.5 7.5-1 0-2-.2-3-.5l-5 2 1.3-4C4.2 15.2 3.5 13.4 3.5 11.5 3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.5z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.6"/>'),
  kit: svg('<path d="M8.5 3.5c1.5 1.9 5.5 1.9 7 0L21 6.5l-2 4.3-2-.8v10.5H7V10l-2 .8L3 6.5z"/>'),
  set: svg('<path d="M4 7h9M19.5 7H20M4 17h.5M11 17h9"/><circle cx="16.2" cy="7" r="2.4"/><circle cx="7.8" cy="17" r="2.4"/>'),
  prev: svg('<path d="M14.5 5l-7 7 7 7"/>'), next: svg('<path d="M9.5 5l7 7-7 7"/>'), ok: svg('<path d="M5 12.5l4.5 4.5 10-10"/>', 'stroke-width="2.6"'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), more: svg('<path d="M6 9.5l6 6 6-6"/>'),
  swap: svg('<path d="M4 8.5h14M14.5 5l3.5 3.5-3.5 3.5M20 15.5H6M9.5 12L6 15.5 9.5 19"/>'), info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11.3v5M12 7.9v.01" stroke-width="2.2"/>'),
  cam: svg('<path d="M4 8.5h3.2L9 5.5h6l1.8 3H20a1 1 0 0 1 1 1V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>'),
  bell: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/>'), mute: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>'),
  pin: svg('<path d="M12 21c4.5-4.6 6.8-8 6.8-11A6.8 6.8 0 0 0 5.2 10c0 3 2.3 6.4 6.8 11z"/><circle cx="12" cy="10" r="2.5"/>'), time: svg('<circle cx="12" cy="12.5" r="8"/><path d="M12 8v4.7l3 1.8"/>'),
  send: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 'stroke-width="2.2"'), play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'), stop: svg('<path d="M7 7h10v10H7z" fill="currentColor"/>'),
  pen: svg('<path d="M4.5 19.5l1-4.2L16 4.8l3.2 3.2L8.7 18.5zM14 6.8l3.2 3.2"/>'), img: svg('<path d="M4 5.5h16v13H4zM4 15.5l4.5-4 4 3.5 3-2.5 4.5 4"/><circle cx="15.5" cy="9.3" r="1.3"/>'), list: svg('<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="2.2"/>'),
};
/** Кнопка. a: действие, v: значение. */
const btn = (text, a, v = '', cls = '', extra = '') => `<button type="button" class="${cls}" data-a="${a}" data-v="${esc(v)}" ${extra}>${text}</button>`;
const icon = (name, label, a, v = '', cls = '') => btn(ICON[name], a, v, 'ico ' + cls, `aria-label="${esc(label)}" title="${esc(label)}"`);
/** Выбор одного или нескольких. options: код → подпись. */
const chips = (k, options, value, a = 'pick', cls = '') => {
  const on = x => Array.isArray(value) ? value.map(String).includes(x) : String(value) === x;
  return `<div class="chips ${cls}" role="group">${Object.entries(options).map(([x, t]) => `<button type="button" class="chip ${on(x) ? 'on' : ''}" data-a="${a}" data-k="${k}" data-v="${x}" aria-pressed="${on(x)}">${t}</button>`).join('')}</div>`;
};
/** Число с кнопками «меньше» и «больше». */
const stepper = (k, v, s, label, unit, cls = '') => {
  const t = String(v).replace('.', ','), b = (sign, by, w) => `<button type="button" data-a="step" data-k="${k}" data-s="${by}" aria-label="${label}: ${w}">${sign}</button>`;
  return `<div class="stp ${cls}">${b('−', -s, 'меньше')}<span><input id="${k}" data-in="${k}" class="d" inputmode="decimal" autocomplete="off" value="${esc(t)}" placeholder="0" aria-label="${label}" style="--n:${clamp(t.length, 2, 6)}"><small>${unit}</small></span>${b('+', s, 'больше')}</div>`;
};
const five = (k, v, label, from, to) => `<div class="five"><div class="hd"><b>${label}</b><small>1 ${from}, 5 ${to}</small></div><div class="cells" role="group" aria-label="${label}">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="${i <= v ? 'on' : ''}" data-a="pick" data-k="${k}" data-v="${i}" aria-pressed="${i === +v}" aria-label="${label}: ${i} из 5">${i}</button>`).join('')}</div></div>`;
const bar = (part, cls = '') => `<div class="bar ${cls}"><i style="width:${clamp(part * 100, 0, 100)}%"></i></div>`;
const segs = (n, v) => `<div class="segs" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="--p:${clamp(v - i, 0, 1) * 100}%"></i>`).join('')}</div>`;
const head = (t, right = '') => `<div class="hd"><h2>${t}</h2>${right}</div>`;
const thumb = x => `<canvas class="th" data-x="${x}" width="176" height="176" aria-hidden="true"></canvas>`;
const who = `<div class="who"><i>${ICON.coach}</i><b>Тренер</b></div>`;

/** Вес и повторы словами. */
const loadText = e => { const u = EX[e.x].u, t = u === 's' ? ' с' : u === 'm' ? ' мин' : ''; return e.w ? `${n1(e.w)} кг${e.tool === 'db' ? ' в руке' : ''} × ${e.r}` : `${e.r}${t || ' ' + pl(e.r, ['повтор', 'повтора', 'повторов'])}` };
/** Повторы по плану. Без веса сильному человеку верхней границы мало, тогда она поднимается до совета. */
const rangeText = e => `${e.lo === e.hi ? e.lo : e.lo + '–' + Math.max(e.hi, e.r)}${EX[e.x].u === 's' ? ' с' : EX[e.x].u === 'm' ? ' мин' : ''}`;
const muscleText = x => { const t = Object.entries(EX[x].m).filter(v => v[1] >= .5).sort((p, q) => q[1] - p[1]).slice(0, 3).map(v => MUSCLE[v[0]].toLowerCase()).join(', '); return t ? t[0].toUpperCase() + t.slice(1) : '' };

/** Какие блины повесить на каждую сторону. */
function plates(w, own) {
  let rest = (w - own) / 2, x = 96; const p = []; for (const k of [25, 20, 15, 10, 5, 2.5, 1.25]) while (rest >= k - .001) { p.push(k); rest -= k }
  const C = { 25: '#c9202c', 20: '#2558d8', 15: '#e9b91c', 10: '#1c8b4c', 5: '#e9ebee', 2.5: '#c9202c', 1.25: '#9aa1ad' }, H = { 25: 84, 20: 84, 15: 76, 10: 64, 5: 48, 2.5: 38, 1.25: 30 }, T = k => k >= 20 ? 14 : k >= 10 ? 11 : 8;
  const discs = p.map(k => { const h = H[k], t = T(k), r = `<rect x="${x}" y="${46 - h / 2}" width="${t}" height="${h}" rx="2.5" fill="${C[k]}"/><rect x="${x + t * .6}" y="${46 - h / 2}" width="${t * .4}" height="${h}" rx="2.5" fill="#000" opacity=".25"/>`; x += t + 1.5; return r }).join('');
  return `<div class="plates"><svg viewBox="0 0 240 92" role="img" aria-label="Штанга ${n1(w)} кг"><rect y="43" width="88" height="6" fill="#8a919e"/><rect x="84" y="36" width="8" height="20" rx="1.5" fill="#b9bfca"/><rect x="92" y="41" width="140" height="10" rx="2" fill="#a4abb7"/>${discs}</svg><small>Гриф ${n1(own)} кг. На каждую сторону: ${p.length ? p.map(n2).join(' + ') : 'без блинов'}</small></div>`;
}

const SHEET = {};
// Разделы настроек, которые добавляет площадка: в Телеграме это телефон, виджет и данные
const MORE = [];
/** Окно снизу. o: {k: вид, title, off: что сделать при закрытии, …}, null закрывает. Выезжает только при открытии, перерисовка его не двигает. */
function sheet(o) { const was = S.sheet, fresh = !was; S.sheet = o; was?.off?.(); paintSheet(); $('#sheet').classList.toggle('fresh', fresh && !!o); if (o) { $('#toast').hidden = true; $('#sheet .in').focus({ preventScroll: true }) } }
function paintSheet() {
  const el = $('#sheet'), o = S.sheet; el.classList.remove('fresh'); el.hidden = !o; document.body.classList.toggle('lock', !!o); if (!o) { el.innerHTML = ''; return }
  const y = $('.in', el)?.scrollTop || 0;
  el.innerHTML = `<div class="veil" data-a="close"></div><div class="in" role="dialog" aria-modal="true" aria-label="${esc(o.title)}" tabindex="-1"><div class="grip"><h2>${esc(o.title)}</h2>${icon('x', 'Закрыть', 'close')}</div>${SHEET[o.k](o)}</div>`;
  $('.in', el).scrollTop = y; dress(el);
}
/** После отрисовки: фигуры в движении, модель в полный рост, миниатюры, образцы формы, снимки из отдельного хранилища. */
function dress(root) {
  $$('canvas[data-play]', root).forEach(c => Player.show(c, c.dataset.play)); const st = $('#stand', root); if (st) Stand.mount(st); Fig.paint(root); $$('canvas[data-kit]', root).forEach(c => Shirt.mini(c, { ...kit, ...JSON.parse(c.dataset.kit) }));
  $$('img[data-pic]', root).forEach(i => Pics.get(i.dataset.pic).then(d => { if (d) i.src = d; else i.classList.add('none') }));
}
