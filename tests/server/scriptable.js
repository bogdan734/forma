// Поддельный Scriptable: знает только то, что есть в его справочнике (https://scriptable.app/docs/reference/), на остальное ругается
import { readFileSync } from 'node:fs';

const SCRIPT = readFileSync(new URL('../../client/widget.js', import.meta.url), 'utf8'), WEIGHT = { systemFont: 400, semiboldSystemFont: 600, boldSystemFont: 700, heavySystemFont: 800 };
const PROPS = {
  widget: ['backgroundColor', 'refreshAfterDate', 'spacing', 'url'], stack: ['backgroundColor', 'cornerRadius', 'spacing', 'size'], text: ['font', 'textColor', 'lineLimit', 'minimumScaleFactor'], image: ['imageSize', 'tintColor'],
  request: ['method', 'headers', 'body', 'timeoutInterval'], draw: ['size', 'opaque', 'respectScreenScale'],
};
const bad = s => { throw new Error(s) };
const strict = (kind, has) => new Proxy({ kind, kids: [], ...has }, {
  get: (o, k) => k in o || typeof k === 'symbol' || k === 'then' || PROPS[kind]?.includes(k) ? o[k] : bad(`${kind}: в справочнике нет ${k}`), set: (o, k, v) => { if (!PROPS[kind].includes(k)) bad(`${kind}: нельзя задать ${k}`); if (v === undefined || v === null) bad(`${kind}.${k}: пусто`); o[k] = v; return true },
});
class Color { constructor(hex) { if (!/^#[0-9a-f]{6}$/.test(hex)) bad('Цвет ' + hex); this.hex = hex } }
class Size { constructor(width, height) { if (!(width >= 0 && height >= 0)) bad('Размер'); Object.assign(this, { width, height }) } }
class Rect { constructor(x, y, width, height) { if (![x, y, width, height].every(Number.isFinite)) bad('Прямоугольник'); Object.assign(this, { x, y, width, height }) } }
class Path { addRoundedRect(r, w, h) { if (w * 2 > r.width || h * 2 > r.height) bad('Скругление больше половины стороны: iOS на этом падает'); this.rect = { ...r, r: w } } }
function draw() {
  const shapes = []; let path, color;
  return strict('draw', { addPath: p => { path = p }, setFillColor: c => { color = c }, fillPath: () => { shapes.push({ ...path.rect, color: color.hex }) }, getImage() { return { width: this.size.width, height: this.size.height, shapes } } });
}
function box(kind) {
  const add = k => { b.kids.push(k); return k }, put = (k, o) => add(strict(k, o)), b = strict(kind, {
    pad: [0, 0, 0, 0], column: kind === 'widget', center: false, addText: s => { if (typeof s !== 'string') bad('Текст не строка: ' + s); return put('text', { text: s }) }, addSpacer: n => { put('spacer', { n }) }, addStack: () => add(box('stack')), addImage: image => put('image', { image }),
    addProgress: (value, options) => { if (!(value >= 0 && value <= 100)) bad('Доля ' + value); const s = add(box('stack')); s.kids.push(strict('progress', { value, options })); return s }, setPadding: (...a) => { if (a.length !== 4 || a.some(n => typeof n !== 'number')) bad('Отступов должно быть четыре'); b.pad.splice(0, 4, ...a) },
    ...(kind === 'stack' ? { act: {}, setAction: (title, { id }) => { b.act.id = id; b.act.title = title }, layoutVertically: () => { b.dir.column = true }, centerAlignContent: () => { b.dir.center = true }, dir: {} } : { presentMedium: async () => { put('shown', {}) } }),
  }); return b;
}

/** Запустить виджет. net: что отвечает сервер на [способ, адрес], ошибка значит нет сети. disk: память телефона между запусками. */
export async function run({ family = 'small', press, net, disk = {} }) {
  const out = { asked: [], disk }, files = strict('files', { cacheDirectory: () => '/cache', joinPath: (a, b) => a + '/' + b, fileExists: p => p in disk, readString: p => disk[p], writeString: (p, s) => { disk[p] = s } });
  const g = {
    Color, Size, Rect, Path, DrawContext: draw, config: { widgetFamily: family, runsInWidget: family !== null }, args: { widgetAction: press ? { id: press } : null }, Font: Object.fromEntries(Object.entries(WEIGHT).map(([k, weight]) => [k, size => ({ size, weight })])), FileManager: { local: () => files }, SFSymbol: { named: name => ({ image: { symbol: name, width: 20, height: 20 } }) },
    ListWidget: function () { return box('widget') }, Request: function (url) { const r = strict('request', { method: 'GET', loadJSON: async () => { out.asked.push([r.method, url]); return net(r.method, url) } }); return r }, Script: { setWidget: w => { out.widget = w }, complete: () => { out.done = true } },
  };
  await new (async () => {}).constructor(...Object.keys(g), SCRIPT.replace('ADDRESS', 'https://forma.test/widget/abc'))(...Object.values(g));
  const found = []; (function walk(n) { found.push(n); n.kids.forEach(walk) })(out.widget ?? { kids: [] }); const all = kind => found.filter(n => n.kind === kind), plain = s => s.replaceAll('\u00a0', ' ');
  // Сколько закрашено: последний жёлтый край к ширине картинки
  const part = i => { const y = i.shapes.filter(s => s.color === '#ffd02e'), end = Math.max(0, ...y.map(s => s.x + s.width)); return Math.round(100 * end / i.width) };
  return { ...out, texts: all('text').map(t => plain(t.text)), buttons: all('stack').filter(s => s.act.id).map(s => s.act.id), bars: [...all('image').filter(i => i.image.shapes).map(i => part(i.image)), ...all('progress').map(p => Math.round(p.value))] };
}
