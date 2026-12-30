// Общее для экранов: состояние, записи, мелкие помощники
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const dm = s => +s.slice(8) + '.' + s.slice(5, 7);
const wd = (s, f = 'long') => dateOf(s).toLocaleDateString('ru-RU', f === 'date' ? { day: 'numeric', month: 'long' } : { weekday: f });
const hm = at => new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const clockText = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

let db = null, sample = null, images = false, base = '', ev = {}, prof = null, ready = false, journal = null, plans = {}, dirty = false;
let S = { tab: 'day', day: today(), open: false, set: false, kit: false, sum: false, focus: null, rest: 0, restOf: 0, hold: 0, in: {}, ck: null, form: null, sheet: null, meal: null, food: '', chat: '', busy: '', part: 'all', rise: true };
// Действия кнопок: data-a → функция. Каждый экран добавляет свои
const A = {};
// Журнал и план дня считаем один раз на каждое изменение записей
const log = () => journal ??= mkLog(prof, ev);
const planOf = (d = S.day) => { log(); return plans[d] ??= Plan.day(journal, d) };
const fresh = () => { journal = null; plans = {} };

let toastTimer = 0;
function toast(text, undo) {
  const t = $('#toast'), b = t.lastElementChild; t.hidden = false; t.firstElementChild.textContent = text; b.hidden = !undo; b.onclick = () => { t.hidden = true; undo?.() };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, undo ? 6000 : 3500);
}

const pending = {}; let queue = Promise.resolve();
/** Записать или удалить документ. Пока база не ответила, правда у нас, а не у неё. */
function put(id, doc, quiet) {
  doc = doc && JSON.parse(JSON.stringify(doc)); pending[id] = doc;
  if (id === 'profile') { prof = doc; wear(doc) } else if (doc) ev[id] = doc; else delete ev[id]; fresh();
  if (db) queue = queue.then(() => doc ? db.doc(`${base}/${id}`).set(doc) : db.doc(`${base}/${id}`).delete()).then(() => { if (pending[id] === doc) delete pending[id] }).catch(() => toast('Не сохранилось: нет связи. Повторю, когда она появится'));
  if (!quiet) render(true);
}
addEventListener('online', () => Object.keys(pending).forEach(id => put(id, pending[id], true)));
const add = o => { const id = o.t + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); put(id, { day: S.day, at: Date.now(), ...o, id }); return id };
const del = (id, text = 'Удалено') => { const o = ev[id]; if (!o) return; put(id, null); toast(text, () => put(id, o)) };
/** Настройки одного дня: место, минуты, замены. */
const dayPlan = o => { const id = 'w-' + S.day; put(id, { t: 'w', id, day: S.day, at: Date.now(), ...ev[id], ...o }) };

/** Снимки лежат отдельно от записей и грузятся, только когда нужны на экране. */
const Pics = {
  mem: new Map(), ok: s => typeof s === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(s), path: id => `${base}/lists/photos/${id}`,
  async get(id) {
    if (this.mem.has(id)) return this.mem.get(id); if (!db) return null;
    const p = db.doc(this.path(id)).get().then(s => { const d = s.exists ? s.data().d : null; return this.ok(d) ? d : null }).catch(() => { this.mem.delete(id); return null }); this.mem.set(id, p); return p;
  },
  save(id, d) { this.mem.set(id, d); if (db) return db.doc(this.path(id)).set({ d, day: S.day }).catch(() => toast('Снимок не сохранился: нет связи')) },
  del(id) { this.mem.delete(id); if (db) db.doc(this.path(id)).delete().catch(() => {}) },
  /** Уменьшить фото до side точек по длинной стороне и вернуть data-строку. */
  async shrink(file, side, q = .82) {
    const u = URL.createObjectURL(file); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, side / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return { d: c.toDataURL('image/jpeg', q), asp: c.width / c.height, w: c.width, h: c.height } } finally { URL.revokeObjectURL(u) }
  },
  async pixels(blob) { const i = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data } },
  blob(d) { const [, b] = d.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: d.slice(5, d.indexOf(';')) }) },
};
