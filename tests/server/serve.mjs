// Приложение целиком на этом компьютере: страница из dist, настоящий код сервера, поддельные Телеграм и ИИ.
// node scripts/build.mjs && node tests/server/serve.mjs [порт] печатает адрес. /test/… это только для проверок: подпись человека и ответ ИИ
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initData, world } from './people.js';

const DIST = fileURLToPath(new URL('../../dist', import.meta.url)), w = world(), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const { default: worker } = await import('../../server/worker.js'), RULES = readFileSync(join(DIST, '_headers'), 'utf8').match(/^\/\*\n((?: {2}.+\n)+)/m)[1], HEAD = Object.fromEntries(RULES.trim().split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }));
const test = { 'init-data': u => initData(+u.get('id')), say: u => { const all = u.getAll('text'); w.say = all.length > 1 ? all : all[0]; w.fail = u.get('fail') === '1'; return 'ok' }, asked: () => JSON.stringify(w.asked), sent: () => JSON.stringify(w.sent), people: u => { w.env.PEOPLE = u.get('most'); return 'ok' }, start: async u => { await w.bot({ text: '/start' }, +u.get('id')); return 'ok' } };
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://' + req.headers.host), [, top, name] = u.pathname.split('/');
  if (top === 'test') return res.end(await test[name](u.searchParams));
  if (['api', 'health', 'widget', 'go', 'bot'].includes(top) && !extname(u.pathname)) {
    const parts = []; for await (const c of req) parts.push(c); const body = parts.length ? Buffer.concat(parts) : undefined, r = await worker.fetch(new Request(u, { method: req.method, headers: req.headers, body }), w.env, { waitUntil: p => w.jobs.push(p) });
    res.writeHead(r.status, Object.fromEntries(r.headers)); if (r.body) for await (const c of r.body) res.write(c); return res.end();
  }
  const path = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname; try { const f = readFileSync(join(DIST, path)); res.writeHead(200, { ...HEAD, 'content-type': TYPE[extname(path)] ?? 'text/plain' }); res.end(f) } catch { res.writeHead(404).end('нет такой страницы') }
}).listen(+process.argv[2] || 0, '127.0.0.1', function () { console.log(`http://localhost:${this.address().port}`) });
