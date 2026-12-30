// Виджет «Форма» для Scriptable 1.8 и новее. Адрес личный: по нему видна сводка дня и записываются вода и перекус
const HOME = 'ADDRESS', files = FileManager.local(), FILE = files.joinPath(files.cacheDirectory(), 'forma.json');
const BG = new Color('#0d0e10'), INK = new Color('#ffffff'), DIM = new Color('#a9acb3'), YEL = new Color('#ffd02e'), WELL = new Color('#2a2b2e'), ON = new Color('#11131a');
const size = config.widgetFamily ?? 'medium', small = size === 'small', big = !small && size !== 'medium', normal = Font.systemFont(13);
const SAY = { no_link: 'Адрес отменён. Скопируй виджет в приложении заново', no_profile: 'Заполни анкету в приложении' };
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), dec = n => String(Math.round(n * 10) / 10).replace('.', ','), litres = ml => dec(ml / 1000);
const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

/** Сводка с сервера. Если нажали кнопку, он сначала запишет. Без сети показываем прошлую, но только сегодняшнюю. */
async function load() {
  const press = args.widgetAction?.id, r = new Request(HOME + (press ? '/' + press : '')); r.method = press ? 'POST' : 'GET'; r.timeoutInterval = 15;
  try {
    const d = await r.loadJSON(); if (SAY[d.error]) return { fail: SAY[d.error] }; if (!d.day) throw new Error('нет сводки'); files.writeString(FILE, JSON.stringify(d)); return d;
  } catch { const old = files.fileExists(FILE) ? JSON.parse(files.readString(FILE)) : {}; return { ...(old.day === today ? old : {}), fail: press ? 'Не записалось: нет связи' : 'Без связи' } }
}

const text = (to, s, font, color = INK) => { const t = to.addText(s); t.font = font; t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = .7; return t };
/** Полоски [ширина, высота] в ряд. Закрашены слева направо ровно на долю пути к цели. */
function strips(w, h, list, part) {
  const c = new DrawContext(), end = w * Math.min(1, part); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true; let x = 0;
  for (const [pw, ph] of list) {
    for (const [len, color] of [[pw, WELL], [Math.min(pw, end - x), YEL]]) if (len > 0) { const p = new Path(), r = Math.min(3, len / 2); p.addRoundedRect(new Rect(x, (h - ph) / 2, len, ph), r, r); c.addPath(p); c.setFillColor(color); c.fillPath() }
    x += pw + 2;
  }
  return c.getImage();
}
const barbell = (w, h, part) => { const u = Math.round(w * .045), plates = [[u, h * .45], [u, h * .75], [u, h]]; return strips(w, h, [...plates, [w - 6 * u - 12, h * .24], ...plates.toReversed()], part) };

/** Плитка: две строки. С действием это кнопка: записывает сразу, приложение не открывается. */
function tile(row, a, b, id, main) {
  const box = row.addStack(), side = big ? 9 : 7; box.layoutVertically(); box.setPadding(6, side, 6, side); box.cornerRadius = 11; box.backgroundColor = main ? YEL : WELL;
  for (const [s, font, color] of [[a, Font.systemFont(12), main ? ON : DIM], [b, Font.semiboldSystemFont(small || big ? 13 : 14), main ? ON : INK]]) { const line = box.addStack(); text(line, s, font, color); line.addSpacer() }
  if (id) box.setAction(`${a} ${b}`, { id });
}
function undo(row) {
  const box = row.addStack(), pic = box.addImage(SFSymbol.named('arrow.uturn.backward').image); box.size = new Size(32, 38); box.cornerRadius = 11; box.backgroundColor = WELL; pic.imageSize = new Size(15, 15); pic.tintColor = INK; box.setAction('Отменить', { id: 'undo' });
}
/** Главное число: сколько осталось съесть, а у тех, кто спрятал калории, вода. */
function main(d) {
  if (!d.food) return { name: 'Вода', value: `${litres(d.water[0])} из ${litres(d.water[1])} л`, short: litres(d.water[0]), part: d.water[0] / d.water[1] };
  const [eaten, goal] = d.food, left = goal - eaten, n = num(left > 0 ? left : eaten); return { name: left > 0 ? 'Осталось' : 'Цель по еде есть', value: n + ' ккал', short: n, part: eaten / goal };
}
const GYM = { rest: ['Сегодня', 'отдых'], stop: ['Сегодня', 'отдых'], done: ['Зал', 'сделано'], lock: ['Силовая', 'ждёт врача'] };

function home(d) {
  const w = new ListWidget(); w.backgroundColor = BG; w.setPadding(14, 16, 14, 16); w.refreshAfterDate = new Date(Date.now() + 15 * 60e3); w.url = HOME.replace(/\/widget\/.*/, '/go');
  if (!d.day) { text(w, 'Форма', Font.boldSystemFont(17)); text(w, d.fail, normal, DIM).lineLimit = 4; return w }
  const m = main(d), top = w.addStack(), left = top.addStack(), water = `${litres(d.water[0])} л`; top.centerAlignContent(); left.layoutVertically();
  text(left, d.fail ?? m.name, normal, d.fail ? YEL : DIM); text(left, m.value, Font.heavySystemFont(small ? 24 : big ? 36 : 28)); top.addSpacer(8); top.addSpacer();
  if (!small && !big) top.addImage(barbell(110, 34, m.part)); if (!small && d.undo) { top.addSpacer(10); undo(top) }
  w.addSpacer(); if (small || big) { w.addImage(barbell(small ? 140 : 340, small ? 26 : 44, m.part)); w.addSpacer() }
  const row = w.addStack(); row.spacing = small ? 5 : 7;
  if (big) { tile(row, 'мл', '+250', 'water', true); if (d.food) for (const k of [50, 200, 500]) tile(row, 'ккал', '+' + k, 'k' + k) } else {
    tile(row, small ? water : `Вода ${water}`, small ? '+250' : '+250 мл', 'water', true); if (d.food) tile(row, small ? 'Еда' : 'Еда, ккал', '+200', 'k200'); if (small && d.undo) undo(row); if (small) return w;
    if (d.protein) tile(row, 'Белок, г', `${d.protein[0]} из ${d.protein[1]}`); tile(row, ...(GYM[d.gym.k] ?? [d.gym.name, d.gym.min + ' мин'])); return w;
  }
  for (const [name, pair, value] of [['Белок', d.protein, d.protein && `${d.protein[0]} из ${d.protein[1]} г`], ['Вода', d.food && d.water, `${litres(d.water[0])} из ${litres(d.water[1])} л`]]) {
    if (!pair) continue; w.addSpacer(); const line = w.addStack(); text(line, name, Font.semiboldSystemFont(15)); line.addSpacer(); text(line, value, Font.systemFont(15), DIM); w.addSpacer(5); w.addImage(strips(340, 9, [[340, 9]], pair[0] / pair[1]));
  }
  w.addSpacer(); text(w, d.line, Font.semiboldSystemFont(15)); const more = [d.sleep && `Сон ${dec(d.sleep)} ч`, d.steps && `шаги ${num(d.steps)}`, d.ready && `готовность ${d.ready}`].filter(Boolean).join(', '); if (more) { w.addSpacer(3); text(w, more, normal, DIM) }
  return w;
}

/** Экран блокировки: система сама красит его в один цвет. */
function lock(d) {
  const w = new ListWidget(); if (!d.day) { text(w, 'Форма: ' + d.fail, normal).lineLimit = 3; return w } const m = main(d);
  if (size === 'accessoryCircular') { const ring = w.addProgress(Math.min(100, 100 * m.part), { style: 'circular', progressColor: INK, trackColor: WELL, thickness: 5 }); ring.size = new Size(56, 56); text(ring, m.short, Font.boldSystemFont(14)); return w }
  text(w, `${m.name} ${m.value}`, Font.semiboldSystemFont(14)); if (size === 'accessoryInline') return w;
  if (d.protein) text(w, `Белок ${d.protein[0]} из ${d.protein[1]} г`, normal); text(w, d.food ? `Вода ${litres(d.water[0])} из ${litres(d.water[1])} л` : d.line, normal); return w;
}

const made = (size.startsWith('accessory') ? lock : home)(await load()); if (config.runsInWidget) Script.setWidget(made); else await made.presentMedium(); Script.complete();
