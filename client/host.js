// Место записей: телефон и наш сервер. Страница обращается к нему через window.host
const tg = window.Telegram?.WebApp?.initData ? window.Telegram.WebApp : null;

/** Кто открыл приложение: человек из Телеграма, человек по личной ссылке в браузере или гость без входа. */
const Me = (() => {
  const link = !tg && new URLSearchParams(location.hash.slice(1)).get('k');
  // Личная ссылка не должна остаться в адресе: им делятся и снимают экран
  if (link) { localStorage.setItem('forma-key', link); history.replaceState(null, '', location.pathname) }
  const key = tg ? null : localStorage.getItem('forma-key');
  return { id: String(tg?.initDataUnsafe.user.id ?? key?.slice(0, 10) ?? 'guest'), head: tg ? 'tma ' + tg.initData : key ? 'key ' + key : null };
})();

/** Память телефона. У каждого человека своя: в одном Телеграме бывает несколько аккаунтов. */
const Disk = {
  open() {
    return this.db ??= new Promise((ok, no) => {
      const r = indexedDB.open('forma-' + Me.id, 1); r.onerror = () => no(r.error); r.onsuccess = () => ok(r.result);
      r.onupgradeneeded = () => ['docs', 'out', 'photos', 'mail', 'meta'].forEach(s => r.result.createObjectStore(s));
    });
  },
  async run(mode, stores, work) { const t = (await this.open()).transaction(stores, mode); return new Promise((ok, no) => { const r = work(t); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error) }) },
  get(store, id) { return this.run('readonly', [store], t => t.objectStore(store).get(id)) },
  async all(store) { const [k, v] = await Promise.all(['getAllKeys', 'getAll'].map(f => this.run('readonly', [store], t => t.objectStore(store)[f]()))); return Object.fromEntries(k.map((id, i) => [id, v[i]])) },
  /** Всё сразу или ничего. rows: [куда, имя, что], undefined удаляет. */
  save(rows) { return this.run('readwrite', [...new Set(rows.map(r => r[0]))], t => { for (const [s, id, v] of rows) { const o = t.objectStore(s); if (v === undefined) o.delete(id); else o.put(v, id) } }) },
  async wipe() { (await this.open()).close(); delete this.db; await new Promise(ok => { const r = indexedDB.deleteDatabase('forma-' + Me.id); r.onsuccess = r.onerror = r.onblocked = ok }) },
};

const api = (method, path, body, o = {}) => fetch('/api/' + path, { method, headers: { authorization: Me.head }, body: typeof body === 'string' || !body ? body : JSON.stringify(body), ...o });

/** Записи на телефоне. out: что ещё не ушло на сервер, у каждой правки свой номер n. */
const Sync = {
  docs: {}, out: {}, mail: {}, rev: 0, n: 1, subs: [], fails: [],
  async load() { [this.docs, this.out, this.mail] = await Promise.all(['docs', 'out', 'mail'].map(s => Disk.all(s))); this.rev = await Disk.get('meta', 'rev') ?? 0; this.n = Math.max(0, ...Object.values(this.out).map(o => o.n)) + 1 },
  show() { const docs = Object.entries(this.docs).map(([id, v]) => ({ id, exists: true, data: () => structuredClone(v) })); this.subs.forEach(f => f({ metadata: { fromCache: false }, docs })) },
  /** Записать у себя и отправить, когда получится. */
  async set(id, v) {
    const o = { v, n: this.n++ }; if (v) this.docs[id] = v; else delete this.docs[id]; if (Me.head) this.out[id] = o;
    await Disk.save([['docs', id, v ?? undefined], ...(Me.head ? [['out', id, o]] : [])]); this.soon();
  },
  async photo(id, d) { if (Me.head) this.mail[id] = d ? 1 : 0; await Disk.save([['photos', id, d], ...(Me.head ? [['mail', id, this.mail[id]]] : [])]); this.soon() },
  soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.now(), 700) },
  /** Обменяться с сервером. Одновременно идёт только один обмен, следующий ждёт его конца. */
  now() { if (!Me.head) return Promise.resolve(); return this.job = (this.job ?? Promise.resolve()).then(() => this.swap()).then(() => this.state(''), e => this.state(this.why(e.code))) },
  why(code) {
    if (code === 401) return tg ? 'Вход устарел. Закрой приложение и открой снова: записи на телефоне, они не пропадут.' : 'Эта ссылка больше не действует. Сделай новую в Телеграме: «Настройки», «Открыть в браузере».';
    if (code !== 403) return 'Нет связи. Записи на телефоне, отправлю их, как только она появится.';
    // Мест нет, но на своём телефоне человек может вести записи и так
    if (!this.shown) { this.shown = true; this.show() } return 'На сервере больше нет мест. Записи останутся только на этом телефоне.';
  },
  async swap() {
    for (let more = true; more;) {
      // За раз отправляем понемногу, чтобы длинная очередь не застряла целиком
      const sent = []; let size = 0; for (const [id, o] of Object.entries(this.out)) { size += JSON.stringify(o.v).length; if (sent.length && size > 3e5 || sent.length >= 150) break; sent.push([id, o]) }
      const r = await api('POST', 'sync', { since: this.rev, put: Object.fromEntries(sent.map(([id, o]) => [id, o.v])), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); if (!r.ok) throw Object.assign(new Error('sync'), { code: r.status });
      const a = await r.json(); if (a.wiped) { await this.reset(); continue }
      const rows = [['meta', 'rev', a.rev]]; let changed = false;
      for (const [id, o] of sent) if (this.out[id]?.n === o.n) { delete this.out[id]; rows.push(['out', id]) }
      // Правка, которая ещё не ушла, важнее того, что прислал сервер
      for (const [id, v] of Object.entries(a.docs)) if (!this.out[id]) { changed ||= JSON.stringify(v) !== JSON.stringify(this.docs[id] ?? null); if (v) this.docs[id] = v; else delete this.docs[id]; rows.push(['docs', id, v ?? undefined]) }
      this.rev = a.rev; await Disk.save(rows).catch(() => {}); if (changed || !this.shown) { this.shown = true; this.show() }
      more = a.more || Object.keys(this.out).length > 0;
    }
    for (const [id, put] of Object.entries(this.mail)) {
      const d = put && await Disk.get('photos', id), r = d ? await api('PUT', 'photo/' + id, d) : await api('DELETE', 'photo/' + id); if (r.status >= 500 && r.status !== 507 || r.status === 401) throw Object.assign(new Error('photo'), { code: r.status });
      if (this.mail[id] === put) { delete this.mail[id]; await Disk.save([['mail', id]]) } if (r.status === 507) toast('На сервере кончилось место под снимки. Этот останется только на телефоне');
    }
  },
  async reset() { this.docs = {}; this.rev = 0; const t = ['docs', 'photos', 'meta']; await Disk.run('readwrite', t, x => { t.forEach(s => x.objectStore(s).clear()) }); for (const [id, o] of Object.entries(this.out)) if (o.v) this.docs[id] = o.v; this.shown = false },
  state(text) { $('#note').textContent = text; if (text && !this.shown) this.fails.forEach(f => f()) },
};

const Base = {
  collection: () => ({ onSnapshot: (f, fail) => { Sync.subs.push(f); Sync.fails.push(fail); if (Sync.shown) Sync.show() } }),
  doc: path => {
    const id = path.split('/').pop(), pic = path.includes('/lists/photos/');
    return pic ? {
      set: v => Sync.photo(id, v.d), delete: () => Sync.photo(id),
      get: async () => { let d = await Disk.get('photos', id); if (!d && Me.head && !(id in Sync.mail)) { const r = await api('GET', 'photo/' + id); if (r.ok) { d = await r.text(); await Disk.save([['photos', id, d]]) } } return { exists: !!d, data: () => ({ d }) } },
    } : { set: v => Sync.set(id, v), delete: () => Sync.set(id, null) };
  },
};

window.host = {
  use: async name => {
    if (name === 'user') return { id: async () => 'me' };
    if (name === 'sample') return Me.head ? Ask : null;
    // Записи с телефона показываем сразу, не дожидаясь сети. Если их ещё нет, ждём первого ответа сервера
    await Sync.load(); if (!Me.head || Object.keys(Sync.docs).length) Sync.shown = true; Sync.now(); return Base;
  },
};
document.addEventListener('visibilitychange', () => { if (Sync.subs.length) Sync.now() }); addEventListener('online', () => Sync.now()); setInterval(() => { if (!document.hidden && Sync.subs.length) Sync.now() }, 120_000);
