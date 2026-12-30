// Форма: цвета, рисунок ткани, цифры, порядок блоков на экране «Сегодня»
const KITS = [
  ['Чёрная с жёлтым', '#121316', '#ffd02e'], ['Чёрная с красным', '#121316', '#ff3d43'], ['Чёрная с синим', '#101318', '#5a94ff'], ['Чёрная с салатовым', '#111411', '#c8f23a'], ['Чёрная с белым', '#131417', '#f4f5f7'],
  ['Тёмно-синяя', '#10286b', '#ffd02e'], ['Бордовая', '#4a0d20', '#8fd0f5'], ['Тёмно-зелёная', '#0a3a2a', '#ffe27a'], ['Синяя', '#1545c4', '#ffd02e'], ['Белая', '#f4f5f7', '#c4122f'],
];
const PATS = { stripes: 'Полосы', pin: 'Тонкие', solid: 'Гладкая', hoops: 'Поперёк', sash: 'Лента', chevron: 'Шеврон', halves: 'Пополам', sleeves: 'Рукава', check: 'Клетка', fade: 'Переход' };
const FIELDS = { color: 'В цвет формы', black: 'Чёрный', white: 'Белый', auto: 'Как в телефоне' };
// Цифры: название, начертание для холста, доля высоты заглавной в кегле
const NUMS = {
  slim: ['Узкие', '900 @px "Sofia Sans Extra Condensed"', .67], wide: ['Широкие', '900 ultra-expanded @px "Roboto Flex"', .711],
  fast: ['Скорость', 'italic 900 @px "Exo 2"', .68], block: ['Блок', '900 @px "Tektur"', .71],
};
const BLOCKS = { coach: 'Тренер', gym: 'Тренировка', food: 'Еда', water: 'Вода', sleep: 'Сон', walk: 'Шаги', wins: 'Серия и рекорды' };
const KIT0 = { v: 2, c1: '#121316', c2: '#ffd02e', pat: 'stripes', tone: true, field: 'color', num: 'slim', name: '', blocks: Object.keys(BLOCKS), off: [], glass: 250 };
let kit = { ...KIT0 };
// Из базы и памяти браузера берём только знакомые значения: они попадают в разметку
function cleanKit(k) {
  const r = { ...KIT0 }, hex = /^#[0-9a-f]{6}$/i, known = (v, o) => Object.hasOwn(o, v), names = a => Array.isArray(a) ? [...new Set(a)].filter(b => known(b, BLOCKS)) : [];
  if (!k || typeof k !== 'object') return r;
  if (hex.test(k.c1)) r.c1 = k.c1; if (hex.test(k.c2)) r.c2 = k.c2;
  if (known(k.pat, PATS)) r.pat = k.pat; if (known(k.field, FIELDS)) r.field = k.field;
  if (typeof k.tone === 'boolean') r.tone = k.tone; if ([200, 250, 300, 500].includes(k.glass)) r.glass = k.glass;
  r.name = String(k.name ?? '').slice(0, 14); r.off = names(k.off); let blocks = names(k.blocks);
  // В первой версии тренер стоял последним, а цифры были «Блок». Если человек этого не менял, даём новый вид
  if (k.v === 2) { if (known(k.num, NUMS)) r.num = k.num } else { if (known(k.num, NUMS) && k.num !== 'block') r.num = k.num; if (blocks.join() === 'gym,food,water,sleep,coach') blocks = [] }
  r.blocks = [...new Set([...blocks, ...Object.keys(BLOCKS)])]; return r;
}
try { kit = cleanKit(JSON.parse(localStorage.getItem('forma-kit'))) } catch {}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
const inkOn = h => ['#ffffff', '#11131a'].find(c => con(h, c) >= 4.5) || '#000000';

// Из двух цветов формы получаются все цвета экрана. Контраст текста не ниже 4,5, акцента не ниже 3.
function tones(k) {
  const pref = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const f = k.field === 'auto' ? (pref === 'dark' ? 'black' : 'white') : k.field;
  const bg = f === 'white' ? '#ffffff' : f === 'black' ? mix('#08090b', k.c1, .06) : lum(k.c1) < .03 ? mix(k.c1, '#000000', .3) : k.c1, ink = inkOn(bg), deep = lum(bg) < .03, pale = lum(bg) > .6;
  // Панели светлее фона на тёмной форме. На средних тонах текст бы потерялся, там они уходят в другую сторону
  const [a, b] = deep ? [.07, .15] : pale ? [.05, .12] : [.13, .24], to = con(ink, mix(bg, ink, b)) >= 4.5 ? ink : ink === '#ffffff' ? '#000000' : '#ffffff', well = mix(bg, to, a), line = mix(bg, to, b);
  const acc = (f === 'white' ? [k.c1, k.c2, ink] : [k.c2, k.c1, ink]).find(c => con(c, well) >= 3 && con(c, bg) >= 3), nav = f === 'white' ? '#ffffff' : mix(bg, ink === '#ffffff' ? '#000000' : '#ffffff', deep ? .25 : .2);
  let t = .38; while (t > 0 && [bg, well, line, nav].some(c => con(mix(ink, well, t), c) < 4.5)) t -= .02;
  return { bg, ink, dim: mix(ink, well, Math.max(t, 0)), well, line, acc, on: inkOn(acc), nav, tab: con(acc, nav) >= 4.5 ? acc : ink, red: ['#ff8b90', '#c81e2b', ink].find(c => con(c, well) >= 4.5) };
}
/** Надеть форму из профиля. Пока открыт конструктор, правда в нём. */
const wear = p => { if (p?.kit && !S.kit) { kit = cleanKit(p.kit); applyKit() } };
function applyKit() {
  const t = tones(kit), r = document.documentElement;
  for (const [k, v] of Object.entries({ c1: kit.c1, c2: kit.c2, ...t })) r.style.setProperty('--' + k, v);
  r.dataset.num = kit.num; r.style.colorScheme = lum(t.bg) < .3 ? 'dark' : 'light';
  $('meta[name=theme-color]').content = t.bg;
  try { localStorage.setItem('forma-kit', JSON.stringify(kit)) } catch {}
}
/** Цвет рабочих мышц на тёмной фигуре: второй цвет формы, если он не слишком тёмный. */
const glow = () => [kit.c2, kit.c1].find(c => lum(c) > .12) || '#ffd02e';
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyKit(); render(true) });
new MutationObserver(applyKit).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// Рисунок ткани в развёртке 1200 × 1400: середина спины на 600, рукава дальше 240 и 960. Вокруг припуск: плечи и бока выходят за развёртку
const CLOTH = { x: 200, y: 300, w: 1600, h: 1800 }, rows = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const PRINT = {
  stripes: g => rows(13, i => g.fillRect(i * 150 - 338, -300, 76, 1800)), pin: g => rows(27, i => g.fillRect(i * 60 - 184, -300, 8, 1800)), solid: () => {}, hoops: g => rows(9, i => g.fillRect(-200, i * 220 - 230, 1600, 110)),
  sash: g => { g.beginPath(); for (const p of [[-70, -170], [130, -170], [1200, 1160], [1200, 1440]]) g.lineTo(...p); g.fill() }, chevron: g => { g.beginPath(); for (const p of [[-200, 0], [600, 720], [1400, 0], [1400, 240], [600, 960], [-200, 240]]) g.lineTo(...p); g.fill() },
  halves: g => g.fillRect(600, -300, 800, 1800), sleeves: g => { g.fillRect(-200, -300, 430, 1800); g.fillRect(970, -300, 430, 1800) }, check: g => rows(132, i => { const x = i % 11, y = i / 11 | 0; if ((x + y) % 2) g.fillRect(x * 150 - 225, y * 150 - 300, 150, 150) }),
  fade: (g, c) => { const l = g.createLinearGradient(0, 120, 0, 1150); l.addColorStop(0, c + '00'); l.addColorStop(1, c); g.fillStyle = l; g.fillRect(-200, -300, 1600, 1800) },
};
/** Цвета номера: залитая часть и пустая. Второй цвет формы, если он виден на ткани. */
const digits = k => { const c = con(k.c2, k.c1) >= 2.2 ? k.c2 : inkOn(k.c1); return [c, mix(k.c1, c, .16)] };
/** Ткань с рисунком, именем и номером. num: число или null, если номера ещё нет. level: до какой доли цифры залиты. */
function weave(k, { num, name = '', level = 100 } = {}, q = 1) {
  const c = document.createElement('canvas'); c.width = CLOTH.w * q; c.height = CLOTH.h * q; const g = c.getContext('2d'), ink = inkOn(k.c1), dark = lum(k.c1) < .03; g.scale(q, q); g.translate(CLOTH.x, CLOTH.y);
  g.fillStyle = k.c1; g.fillRect(-CLOTH.x, -CLOTH.y, CLOTH.w, CLOTH.h); const pc = k.tone ? mix(k.c1, ink, dark ? .085 : .13) : k.c2; g.fillStyle = pc; PRINT[k.pat](g, pc);
  const [nc, empty] = digits(k); g.textAlign = 'center'; g.lineJoin = 'round'; const under = !k.tone && k.pat !== 'solid';
  if (name) { g.font = '900 132px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; const w = Math.min(560, g.measureText(name.toUpperCase()).width); if (under) { g.strokeStyle = k.c1; g.lineWidth = 26; g.strokeText(name.toUpperCase(), 600, 372, w) } g.fillStyle = ink; g.fillText(name.toUpperCase(), 600, 372, w) }
  if (num !== undefined) {
    const [, f, cap] = NUMS[k.num], t = String(num ?? '00'); let size = 460 / cap; g.font = f.replace('@', size) + ', "Arial Narrow", sans-serif'; const w = g.measureText(t).width; if (w > 610) { size *= 610 / w; g.font = f.replace('@', size) + ', "Arial Narrow", sans-serif' }
    const h = size * cap, y = 440 + h; if (under) { g.strokeStyle = k.c1; g.lineWidth = 46; g.strokeText(t, 600, y) }
    g.lineWidth = 9; g.strokeStyle = nc; g.setLineDash(num === null ? [26, 18] : []); g.strokeText(t, 600, y); g.setLineDash([]); g.fillStyle = empty; g.fillText(t, 600, y);
    if (num !== null) { g.save(); g.beginPath(); g.rect(0, y - h * level / 100, 1200, h * 2); g.clip(); g.fillStyle = nc; g.fillText(t, 600, y); g.restore() }
  }
  return c;
}
