// Сборка: node scripts/build.mjs
// dist/ это то, что видят люди: сайт и приложение. build/logic.mjs это те же правила для сервера, чтобы виджет и бот считали так же, как приложение.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { facts } from './facts.mjs';

const at = p => fileURLToPath(new URL('../' + p, import.meta.url)), text = p => readFileSync(at(p), 'utf8');
// Файл появляется сразу целиком: проверки собирают правила одновременно и читают их друг у друга
const save = (p, s) => { const file = at(p), draft = `${file}.${process.pid}`; mkdirSync(dirname(file), { recursive: true }); writeFileSync(draft, s); renameSync(draft, file) };
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 10);
const PAGE = text('prototype/index.html'), SCRIPTS = [...PAGE.matchAll(/<script src="(.+?)"><\/script>\n/g)].map(m => m[1]);
// Что сервер берёт из правил
const RULES = ['Chat', 'Coach', 'Hear', 'Meal', 'Plan', 'Rules', 'Safe', 'cnt', 'mkLog', 'pl', 'shift', 'sum'];
// Модель тела и движения большие, приложение берёт их само, когда нужна фигура
const HEAVY = ['js/model/body.js', 'js/model/moves-data.js'];

export function logic() {
  save('build/logic.mjs', SCRIPTS.filter(f => f.startsWith('js/logic/')).map(f => text('prototype/' + f)).join('\n') + `\nexport { ${RULES.join(', ')} };\n`);
}

export function site() {
  rmSync(at('dist'), { recursive: true, force: true }); cpSync(at('client/site'), at('dist'), { recursive: true });
  // Сайт считает и понимает слова теми же правилами, что и приложение
  save('dist/js/data.js', Object.entries({ ...facts(), squat: JSON.parse(text('client/squat.json')) }).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};\n`).join('')); save('dist/js/logic.mjs', text('build/logic.mjs'));
  // Страница лежит в prototype/. Перед запуском приложения встают наши файлы: записи, ИИ, Телеграм, телефон
  const own = ['host', 'ask', 'tg', 'phone', ...(existsSync(at('client/pose')) ? ['pose'] : [])].map(f => text(`client/${f}.js`)), last = SCRIPTS.at(-1);
  const js = [...SCRIPTS.slice(0, -1).map(f => text('prototype/' + f)), ...own, text('prototype/' + last)].join('\n');
  // В Телеграме отступы от краёв экрана приходят от него самого
  const css = text('prototype/css/app.css').replaceAll('env(safe-area-inset-bottom)', 'var(--low)').replaceAll('env(safe-area-inset-top)', 'var(--high)') + '\n' + text('client/app.css');
  const app = `app.${hash(js)}.js`, look = `app.${hash(css)}.css`; save('dist/app/' + app, js); save('dist/app/' + look, css);
  for (const f of HEAVY) { mkdirSync(dirname(at('dist/app/' + f)), { recursive: true }); cpSync(at('prototype/' + f), at('dist/app/' + f)) }
  let page = PAGE.replace('css/app.css', look).replace(/(<script src=".+?"><\/script>\n)+/, `<script src="${app}"></script>\n`)
    .replace('<link rel="stylesheet"', '<link rel="manifest" href="app.webmanifest">\n<link rel="icon" href="/icons/192.png">\n<link rel="apple-touch-icon" href="/icons/180.png">\n<script src="https://telegram.org/js/telegram-web-app.js"></script>\n<link rel="stylesheet"');
  save('dist/app/index.html', page); save('dist/app/app.webmanifest', text('client/app.webmanifest')); save('dist/app/widget.js', text('client/widget.js'));
  if (existsSync(at('client/pose'))) cpSync(at('client/pose'), at('dist/app/pose'), { recursive: true });
  const files = ['./', app, look, ...HEAVY]; save('dist/app/sw.js', text('client/sw.js').replace('[]', JSON.stringify(files)).replace("'0'", JSON.stringify(hash(files.map(f => f === './' ? page : readFileSync(at('dist/app/' + f))).join('')))));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { logic(); site(); console.log('dist:', readdirSync(at('dist')).join(', ')) }
