import { randomBytes } from 'node:crypto';
import { hashOf } from './sign.js';

// На бесплатном плане Cloudflare даёт запросу 10 мс процессора, а вскрывать записи по одной долго. Отсюда и размер части, и свёрток последних записей
const PAGE = 150, FEW = 20, MANY = 60, OWNED = ['people', 'docs', 'photos', 'links', 'packs'], BUSY = 'Записи меняются слишком часто';
// Еды и воды больше всего, поэтому без отдельной строки давние тренировки, вес и сон из последних записей выпали бы
const ANY = 250, LAST = { done: 20, c: 40, p: 40, s: 120, f: 40, h: 40, k: 20, w: 10 };
/** Из вскрытых записей выбрать то же, что выбирает #far. Они идут по порядку: последними те, что менялись позже. */
const last = docs => { const ids = Object.keys(docs), keep = new Set(['profile', ...ids.slice(-ANY), ...Object.entries(LAST).flatMap(([t, n]) => ids.filter(id => id.startsWith(t + '-')).sort().slice(-n))]); return Object.fromEntries(ids.filter(id => keep.has(id)).map(id => [id, docs[id]])) };

/** Записи одного человека. Всё, что лежит в базе, зашифровано; открытым остаётся только имя записи и её номер. */
export class Store {
  constructor(db, vault, who) { Object.assign(this, { db, vault, who }) }

  /** Принять изменения с телефона и отдать всё, что новее since. put: имя → запись или null (удалить). wiped: человек стёр всё с другого телефона. */
  async sync(since, put) {
    const read = this.db.prepare('SELECT id, rev, data FROM docs WHERE who = ?1 AND rev > ?2 ORDER BY rev LIMIT ?3').bind(this.who, since, PAGE + 1);
    const [head, page] = (await this.db.batch([...this.#write(put), this.#head(), read])).slice(-2).map(r => r.results), rows = page.slice(0, PAGE); if ((head[0]?.rev ?? 0) < since) return { wiped: true };
    return { rev: rows.at(-1)?.rev ?? since, docs: Object.fromEntries(rows.map(r => [r.id, this.#open(r)])), more: page.length > PAGE };
  }

  /** Последние записи для сводки и бота: анкета, ANY любых и по нескольку каждого вида из LAST. По одной вскрываем только то, что новее свёртка. */
  async recent() {
    const [[pack], fresh] = (await this.db.batch([
      this.db.prepare('SELECT data FROM packs WHERE who = ?1').bind(this.who),
      this.db.prepare('SELECT id, rev, data FROM docs WHERE who = ?1 AND rev > coalesce((SELECT rev FROM packs WHERE who = ?1), 0) ORDER BY rev LIMIT ?2').bind(this.who, MANY + 1),
    ])).map(r => r.results);
    const docs = pack ? this.vault.open('pack', pack.data) : {};
    // Удалённую запись должна заменить более давняя, а её в свёртке нет
    if (fresh.length > MANY || fresh.some(r => r.data === null && docs[r.id])) return this.#far();
    for (const r of fresh) { delete docs[r.id]; if (r.data !== null) docs[r.id] = this.#open(r) }
    return fresh.length > FEW ? this.#wrap(fresh.at(-1).rev, last(docs)) : last(docs);
  }

  /** Просто записать или удалить, не глядя, что там было. */
  async write(put) { if (Object.keys(put).length) await this.db.batch(this.#write(put)) }

  /** Изменить записи по тому, что в них сейчас: удалённые приходят как null. Если между чтением и записью что-то пришло с телефона, читаем заново. */
  async edit(ids, change) {
    for (let i = 0; i < 5; i++) {
      const [head, rows] = (await this.db.batch([
        this.#head(),
        this.db.prepare('SELECT id, data FROM docs WHERE who = ?1 AND id IN (SELECT value FROM json_each(?2))').bind(this.who, JSON.stringify(ids)),
      ])).map(r => r.results);
      const put = await change(Object.fromEntries(rows.map(r => [r.id, this.#open(r)])));
      if (!Object.keys(put).length || (await this.db.batch(this.#write(put, head[0]?.rev ?? 0))).at(-1).results.length) return put;
    }
    throw new Error(BUSY);
  }

  async photo(id) { const r = await this.db.prepare('SELECT data FROM photos WHERE who = ?1 AND id = ?2').bind(this.who, id).first(); return r && this.vault.open(`photo ${id}`, r.data) }
  keep(id, d) { return this.db.prepare('INSERT INTO photos VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET data = excluded.data').bind(this.who, id, this.vault.seal(`photo ${id}`, d)).run() }
  /** Сколько снимков, чьё имя начинается с kind: b тело, f еда. */
  async photos(kind) { return (await this.db.prepare('SELECT count(*) AS n FROM photos WHERE who = ?1 AND id >= ?2 AND id < ?3').bind(this.who, kind + '-', kind + '.').first()).n }
  drop(id) { return this.db.prepare('DELETE FROM photos WHERE who = ?1 AND id = ?2').bind(this.who, id).run() }

  /** Есть ли ему место: он тут уже был, или людей меньше, чем most. */
  async fits(most) { return !!(await this.db.prepare('SELECT EXISTS (SELECT 1 FROM people WHERE who = ?1) OR (SELECT count(*) FROM people) < ?2 AS yes').bind(this.who, most).first()).yes }

  /** Служебное о человеке: часовой пояс, куда писать боту, что бот предложил записать. */
  async about() { return this.#me(await this.#aboutRow()) }
  /** Изменить служебное. Если соседний запрос успел записать своё, читаем заново и не затираем. */
  async note(change) {
    for (let i = 0; i < 5; i++) {
      const old = await this.#aboutRow(), put = this.db.prepare('INSERT INTO people VALUES (?1, 0, ?2) ON CONFLICT DO UPDATE SET data = excluded.data WHERE data IS ?3 RETURNING 1 AS yes');
      if (await put.bind(this.who, this.vault.seal('about', change(this.#me(old))), old).first()) return;
    }
    throw new Error(BUSY);
  }

  /** Новый личный адрес. Прежний того же вида перестаёт работать. */
  async link(kind) {
    const link = randomBytes(24).toString('base64url');
    await this.db.batch([this.#cut(kind), this.db.prepare('INSERT INTO links VALUES (?1, ?2, ?3)').bind(hashOf(link), this.who, kind)]); return link;
  }
  async linked(kind) { return !!await this.db.prepare('SELECT 1 AS yes FROM links WHERE who = ?1 AND kind = ?2').bind(this.who, kind).first() }
  unlink(kind) { return this.#cut(kind).run() }
  static async owner(db, link, kind) { return (await db.prepare('SELECT who FROM links WHERE hash = ?1 AND kind = ?2').bind(hashOf(link), kind).first())?.who ?? null }

  erase() { return this.db.batch(OWNED.map(t => this.db.prepare(`DELETE FROM ${t} WHERE who = ?1`).bind(this.who))) }

  /** Собрать последние записи с нуля и свернуть. */
  async #far() {
    const q = (more, ...a) => this.db.prepare('SELECT id, rev, data FROM docs WHERE who = ?1 AND data IS NOT NULL ' + more).bind(this.who, ...a);
    const [[head], ...got] = (await this.db.batch([this.#head(), q("AND id = 'profile'"), q('ORDER BY rev DESC LIMIT ?2', ANY), ...Object.entries(LAST).map(([t, n]) => q('AND id >= ?2 AND id < ?3 ORDER BY id DESC LIMIT ?4', t + '-', t + '.', n))])).map(r => r.results);
    const rows = [...new Map(got.flat().map(r => [r.id, r])).values()].sort((a, b) => a.rev - b.rev); return this.#wrap(head?.rev ?? 0, Object.fromEntries(rows.map(r => [r.id, this.#open(r)])));
  }
  /** Если за это время человек всё стёр, его номер меньше нашего: такой свёрток не сохраняем. */
  async #wrap(rev, docs) {
    await this.db.prepare('INSERT INTO packs SELECT ?1, ?2, ?3 WHERE (SELECT rev FROM people WHERE who = ?1) >= ?2 ON CONFLICT DO UPDATE SET rev = excluded.rev, data = excluded.data').bind(this.who, rev, this.vault.seal('pack', docs)).run(); return docs;
  }

  #head() { return this.db.prepare('SELECT rev FROM people WHERE who = ?1').bind(this.who) }
  async #aboutRow() { return (await this.db.prepare('SELECT data FROM people WHERE who = ?1').bind(this.who).first())?.data ?? null }
  #me(data) { return data ? this.vault.open('about', data) : {} }
  #open(r) { return r.data === null ? null : this.vault.open(`doc ${r.id}`, r.data) }
  #cut(kind) { return this.db.prepare('DELETE FROM links WHERE who = ?1 AND kind = ?2').bind(this.who, kind) }
  /** Каждой записи свой номер подряд. at: писать, только если номер человека всё ещё такой. */
  #write(put, at) {
    const rows = Object.entries(put).map(([id, v]) => [id, v && this.vault.seal(`doc ${id}`, v)]), only = at === undefined ? '' : ` AND rev = ${Number(at)}`; if (!rows.length) return [];
    return [
      this.db.prepare('INSERT INTO people VALUES (?1, 0, NULL) ON CONFLICT DO NOTHING').bind(this.who),
      this.db.prepare(`INSERT INTO docs SELECT p.who, j.value->>0, p.rev + j.key + 1, j.value->>1 FROM people p, json_each(?2) j WHERE p.who = ?1${only} ON CONFLICT DO UPDATE SET rev = excluded.rev, data = excluded.data`).bind(this.who, JSON.stringify(rows)),
      this.db.prepare(`UPDATE people SET rev = rev + ?2 WHERE who = ?1${only} RETURNING rev`).bind(this.who, rows.length),
    ];
  }
}
