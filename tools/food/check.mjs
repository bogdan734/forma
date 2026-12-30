// Насколько модель ошибается в еде по снимку: 50 тарелок с известным весом, просьба и разбор ответа те же, что в приложении.
// Сначала python3 tools/food/pictures.py, потом node tools/food/check.mjs [модель]. Нужен вход в Cloudflare, уходит около 1200 нейронов из бесплатных 10 000 в день.
// Ответы остаются в build/food: следующий запуск считает по ним и модель не спрашивает. Чтобы спросить заново, удали файл с ответами
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { Meal } from '../../build/logic.mjs';

const here = p => new URL(p, import.meta.url), KEEP = here('../../build/food/'), HOST = 'http://127.0.0.1:8799/';
const model = process.argv[2] || '@cf/google/gemma-4-26b-a4b-it', answers = new URL(`answers-${model.split('/').pop()}.json`, KEEP), dishes = JSON.parse(await readFile(here('dishes.json')));

/** Один вопрос. Ответ идёт кусками, в последнем лежит расход. */
async function look(dish) {
  const url = 'data:image/jpeg;base64,' + (await readFile(new URL(dish.id + '.jpg', KEEP))).toString('base64');
  const r = await fetch(`${HOST}?model=${encodeURIComponent(model)}`, { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: Meal.ASK }], images: [url] }) }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  let text = '', used = {}; for (const l of (await r.text()).split('\n')) { if (!l.startsWith('data:') || l.includes('[DONE]')) continue; const o = JSON.parse(l.slice(5)); text += o.choices?.[0]?.delta?.content ?? o.response ?? ''; used = o.usage || used }
  let raw = null; try { raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) } catch {} return { id: dish.id, raw, neurons: used.neurons, ...(raw ? {} : { text }) };
}

async function askAll() {
  const server = spawn('npm', ['run', '-s', 'wrangler', '--', 'dev', '-c', 'tools/food/wrangler.jsonc', '--port', new URL(HOST).port, '--ip', '127.0.0.1'], { cwd: here('../../'), stdio: ['ignore', 'ignore', 'inherit'], detached: true }), stop = () => { try { process.kill(-server.pid) } catch {} };
  process.on('exit', stop); for (let i = 0; !(await fetch(HOST).catch(() => 0)); i++) { if (i > 60) throw new Error('wrangler не запустился'); await new Promise(ok => setTimeout(ok, 500)) }
  const out = [], queue = [...dishes]; await Promise.all(Array.from({ length: 8 }, async () => { for (let d; d = queue.shift();) out.push(await look(d)) }));
  stop(); await writeFile(answers, JSON.stringify(out, null, 1)); return out;
}

const all = JSON.parse(await readFile(answers, 'utf8').catch(() => 'null')) ?? await askAll(), at = Object.fromEntries(all.map(a => [a.id, a.raw]));
const rows = dishes.map(d => ({ d, t: Meal.total(Meal.clean(at[d.id], true).items) })).filter(r => r.t.k), mean = f => rows.reduce((s, r) => s + f(r), 0) / rows.length, pc = x => Math.round(x * 100) + '%';
const miss = q => pc(mean(r => Math.abs(r.t[q] - r.d[q]) / r.d[q])), whole = q => pc(mean(r => r.t[q]) / mean(r => r.d[q])), cost = all.reduce((s, a) => s + (a.neurons || 0), 0);
console.log(`${model}: понятных ответов ${rows.length} из ${dishes.length}
Средний промах на тарелке: вес ${miss('g')}, калории ${miss('k')}
Все тарелки вместе, от настоящих: вес ${whole('g')}, калории ${whole('k')}
Настоящие калории внутри вилки: ${pc(mean(r => r.d.k >= r.t.lo && r.d.k <= r.t.hi))}
Нейронов на снимок: ${Math.round(cost / all.length)}`);
