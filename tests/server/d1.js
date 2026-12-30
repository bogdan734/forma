// База D1 на встроенном SQLite: те же методы, что у Cloudflare, без интернета
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

const HOME = new URL('../../server/migrations/', import.meta.url);

export function d1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(HOME).sort()) db.exec(readFileSync(new URL(f, HOME), 'utf8'));
  const query = (sql, args = []) => ({
    bind: (...a) => query(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: db.prepare(sql).run(...args).changes } }),
    now: () => (/^\s*select|returning/i.test(sql) ? { results: db.prepare(sql).all(...args) } : (db.prepare(sql).run(...args), { results: [] })),
  });
  return {
    db, prepare: sql => query(sql),
    async batch(list) { db.exec('BEGIN'); try { const r = list.map(q => q.now()); db.exec('COMMIT'); return r } catch (e) { db.exec('ROLLBACK'); throw e } },
  };
}
