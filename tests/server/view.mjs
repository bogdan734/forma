// Рисует виджет iPhone в браузере. Размеры экранов настоящие, программа Scriptable поддельная: node tests/server/view.mjs > widget.html
import { run } from './scriptable.js';

const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const DAY = { day, line: 'Низ Б, 56 мин', gym: { k: 'go', name: 'Низ Б', min: 56, n: 6 }, water: [1400, 2700], food: [1441, 3000], protein: [91, 143], steps: 8421, sleep: 6.5, ready: 87, undo: true }, { food, protein, ...HIDE } = DAY;
const LONG = { ...DAY, line: 'Спина и задняя поверхность бедра, 104 мин', gym: { k: 'go', name: 'Спина и задняя поверхность бедра', min: 104 }, water: [12000, 3500], food: [12441, 13000], protein: [191, 243], steps: 38421 }, OFF = { ...DAY, fail: 1 };
// Своё длинное название тренировки в плитке кончается многоточием, остальное обрезать нельзя
const OWN = LONG.gym.name;
// Самый маленький, обычный и самый большой экран среди тех, где есть iOS 17
const PHONES = [{ small: [148, 148], medium: [321, 148], large: [321, 324] }, { small: [158, 158], medium: [338, 158], large: [338, 354] }, { small: [170, 170], medium: [364, 170], large: [364, 382] }], LOCK = { accessoryRectangular: [160, 72], accessoryCircular: [72, 72], accessoryInline: [230, 26] };

const wide = n => n.kind === 'stack' && !n.size && n.kids.some(k => n.dir.column ? wide(k) : wide(k) || k.kind === 'spacer' && k.n === undefined), px = (...a) => a.map(v => v + 'px').join(' '), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Правила SwiftUI на языке CSS: свободная распорка растягивает ряд, картинка сжимается под ширину, буквы уменьшаются не больше чем до 0,7. */
function html(n, column) {
  const grow = wide(n) ? column ? 'align-self:stretch;' : 'flex:1 1 0;' : 'flex:0 1 auto;';
  if (n.kind === 'spacer') return `<i style="flex:${n.n === undefined ? '1 1 0' : `0 0 ${n.n}px`}"></i>`;
  if (n.kind === 'text') return `<span ${n.lineLimit > 1 ? 'class="many" ' : ''}style="font-size:${n.font.size}px;font-weight:${n.font.weight};color:${n.textColor.hex}">${esc(n.text)}</span>`;
  if (n.kind === 'progress') return `<svg class="ring" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" stroke="${n.options.trackColor.hex}"/><circle cx="28" cy="28" r="25" pathLength="100" stroke-dasharray="${n.value} 100" stroke="${n.options.progressColor.hex}"/></svg>`;
  if (n.kind === 'image') { const { width, height, shapes, symbol } = n.image; return symbol ? `<b style="width:${n.imageSize.width}px;height:${n.imageSize.height}px">↶</b>` : `<svg viewBox="0 0 ${width} ${height}" style="width:min(100%,${width}px);flex:0 1 auto">${shapes.map(s => `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.r}" fill="${s.color}"/>`).join('')}</svg>` }
  return `<div class="s" style="${grow}flex-direction:${n.dir.column ? 'column' : 'row'};align-items:${n.dir.center || n.size ? 'center' : 'flex-start'};${n.size ? `flex:none;width:${n.size.width}px;height:${n.size.height}px;justify-content:center;` : ''}gap:${n.spacing ?? 0}px;padding:${px(...n.pad)};background:${n.backgroundColor?.hex ?? 'none'};border-radius:${n.cornerRadius ?? 0}px">${n.kids.map(k => html(k, n.dir.column)).join('')}</div>`;
}
async function shot(name, family, [w, h], d) {
  const disk = {}, net = () => { if (d === OFF) throw new Error('нет сети'); return d }; if (d === OFF) await run({ family, net: () => DAY, disk }); const { widget } = await run({ family, net, disk, press: d === OFF ? 'water' : undefined }), on = family.startsWith('accessory');
  return `<figure><div class="w${on ? ' lock' : ''}" title="${name}, ${family} ${w}×${h}" style="width:${w}px;height:${h}px;padding:${px(...widget.pad)}">${widget.kids.map(k => html(k, true)).join('')}</div></figure>`;
}
const row = async (name, d, sizes) => `<h2>${name}</h2><section>${(await Promise.all(Object.entries(sizes).map(([f, s]) => shot(name, f, s, d)))).join('')}</section>`;
const all = [await row('Обычный iPhone', DAY, PHONES[1]), await row('Экран блокировки', DAY, LOCK), await row('Без калорий', HIDE, PHONES[1]), await row('Длинные слова, маленький iPhone', LONG, PHONES[0]), await row('Нет сети', OFF, PHONES[1]), await row('Большой iPhone', DAY, PHONES[2]), await row('Адрес отменён', { error: 'no_link' }, PHONES[0])];
console.log(`<!DOCTYPE html><meta charset="utf-8"><title>Виджет</title><style>*{box-sizing:border-box;margin:0}body{font:13px -apple-system,sans-serif;background:#5b6270;color:#fff;padding:20px;width:960px}h2{font-size:14px;margin:18px 0 8px}section{display:flex;gap:16px;align-items:flex-start}
.w{display:flex;flex-direction:column;align-items:flex-start;background:#0d0e10;border-radius:22px;overflow:hidden;line-height:1.193}.lock{background:#39404d;border-radius:12px;justify-content:center}.s{display:flex;min-width:0;position:relative}span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;flex:0 1 auto;min-width:0}svg{display:block;min-width:0}.many{white-space:normal}.ring{position:absolute;inset:0;fill:none;stroke-width:5;transform:rotate(-90deg)}b{display:grid;place-items:center;font-size:17px;line-height:1}i{min-width:0;min-height:0}</style>${all.join('')}
<script>// Ширина букв с долями точки: scrollWidth округляет, и лишняя треть точки превращается в многоточие
const wide = t => { const r = document.createRange(); r.selectNodeContents(t); return r.getBoundingClientRect().width > t.getBoundingClientRect().width + .01 };
for (const t of document.querySelectorAll('span:not(.many)')) { const full = parseFloat(t.style.fontSize); let k = 1; while (wide(t) && k > .7) { k -= .02; t.style.fontSize = full * k + 'px' } if (wide(t) && t.textContent !== '${OWN}') t.dataset.cut = t.textContent }
window.BAD = [...document.querySelectorAll('.w')].flatMap(w => [w.scrollHeight > w.clientHeight + 1 && w.title + ': не влезает по высоте', w.scrollWidth > w.clientWidth + 1 && w.title + ': не влезает по ширине', ...[...w.querySelectorAll('[data-cut]')].map(t => w.title + ': обрезано «' + t.dataset.cut + '»')]).filter(Boolean)</script>`);
