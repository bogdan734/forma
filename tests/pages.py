# Общее для проверок в браузере: заглушки базы и ИИ, записи человека, помощники
import asyncio, json, os, subprocess, sys, time, traceback
from urllib.request import urlopen
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'prototype/index.html').as_uri()
# M: записи человека, P: снимки, ai: что ответит ИИ. Значения из базы заморожены, как в настоящей
MOCK = '''
const M = {}, P = {}, subs = [], ai = { say: 'Хорошо.', json: null, fail: null, asked: 0 };
const place = p => p.includes('/lists/photos/') ? P : M, key = p => p.split('/').pop(), copy = v => JSON.parse(JSON.stringify(v));
const emit = () => subs.forEach(f => f({ metadata: { fromCache: false }, docs: Object.entries(M).map(([id, v]) => ({ id, exists: true, data: () => Object.freeze(copy(v)) })) }));
const db = { collection: () => ({ onSnapshot: f => { subs.push(f); setTimeout(emit, 20) } }), doc: p => ({
  set: async v => { if (window.offline) throw new Error('нет сети'); place(p)[key(p)] = copy(v); if (place(p) === M) emit() }, delete: async () => { if (window.offline) throw new Error('нет сети'); delete place(p)[key(p)]; if (place(p) === M) emit() },
  get: async () => ({ exists: key(p) in place(p), data: () => Object.freeze(copy(place(p)[key(p)])) }) }) };
const answer = async o => { ai.asked++; if (ai.silent) await new Promise(() => {}); if (ai.fail) throw Object.assign(new Error('отказ'), { code: ai.fail }); o?.onText?.({ text: ai.say.slice(0, 9), delta: '' }); return { text: ai.say } };
const sample = async (q, o) => { ai.q = q; ai.images = o?.images?.length || 0; return answer(o) }; sample.json = async (q, o) => { await answer(); ai.q = q; ai.images = o?.images?.length || 0; return copy(ai.json) }; sample.limits = async () => ({ images: {} });
window.host = { use: async n => ({ db, user: { id: async () => 'u1' }, sample })[n] }; Object.assign(window, { M, P, ai, emit });
'''
PROFILE = {'sex': 'm', 'goal': 'gain', 'lvl': 'mid', 'eq': 'g', 'days': 3, 'wake': '07:00', 'age': 25, 'cm': 180, 'kg': 78, 'goalKg': 0, 'note': ''}
# Человек уже пользуется приложением: сегодня плохо спал, неделю назад закрыл тренировку
RECORDS = '''
window.day = k => { const x = new Date(); x.setDate(x.getDate() - k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') };
(() => {
  const save = o => { M[o.id] = o };
  for (let k = 13; k >= 0; k--) save({ t: 'c', id: 'c-' + day(k), day: day(k), at: 1, sleep: k ? 8 : 5.5, en: k ? 4 : 3, st: k ? 2 : 4, pain: 'no', kg: 78 + k % 3 / 10 });
  for (const x of ['sq', 'bp', 'row']) for (let i = 0; i < 3; i++) save({ t: 's', id: 's-' + x + i, day: day(7), at: i, x, w: 60, r: 10, q: 2 });
  save({ t: 'done', id: 'done-1', day: day(7), at: 9, i: 2 });
  save({ t: 'f', id: 'f-1', day: day(1), at: 1, n: 'Гречка с курицей', k: 610, p: 48, f: 12, c: 74 });
})();'''
# Без видеокарты: так быстрее, а ещё видно, что приложение работает и без трёхмерной фигуры
FLAT = '''{ const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : get.call(this, t, ...a) } }'''
errors = []
# Проверки идут без звука: ни речи, ни сигналов
QUIET = ['--mute-audio', '--disable-speech-synthesis-api', '--disable-speech-api', *(['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] if sys.platform == 'darwin' else [])]



def built():
    # Общий запуск собирает один раз сам, иначе сборки мешают друг другу
    if 'FORMA_BUILT' not in os.environ:
        subprocess.run(['node', 'scripts/build.mjs'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)


class Server:
    """Свой сервер на каждую проверку: записи одной не мешают другой."""
    def __enter__(self):
        self.job = subprocess.Popen(['node', '--no-warnings', 'tests/server/serve.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
        self.url = self.job.stdout.readline().strip()
        return self

    # Страница может ещё догружать картинку. После остановки сервера это уже не её ошибка
    def __exit__(self, *_):
        self.url = None
        self.job.terminate()

    def get(self, path):
        return urlopen(self.url + path).read().decode()



async def open_app(browser, url):
    page = await (await browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')).new_page()
    await page.goto(url + '/app/')
    for field, value in {'#p_age': '30', '#p_cm': '180', '#p_kg': '80'}.items():
        await page.fill(field, value)
    await page.click('[data-a=prof]')
    await page.wait_for_selector('nav button')
    return page


def person(**more):
    return MOCK + RECORDS + 'M.profile=' + json.dumps({**PROFILE, **more}) + ';'


async def open_page(browser, init=None, width=390, flat=True, nav=True):
    context = await browser.new_context(viewport={'width': width, 'height': 844}, reduced_motion='reduce')
    context.set_default_timeout(6000)
    page = await context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.add_init_script((FLAT if flat else '') + (init or person()))
    await page.goto(PAGE, wait_until='load')
    await page.wait_for_selector('nav button' if nav else '#p_age')
    return page


async def click(page, *selectors):
    for selector in selectors:
        await page.click(selector)


async def text(page, selector='#app'):
    return await page.inner_text(selector)


async def records(page, kind):
    return await page.evaluate('t => Object.values(M).filter(e => e.t === t)', kind)


# Все проверки файла идут вместе, но не больше шести страниц сразу. Можно назвать нужные: python tests/test_screens.py lines_by_hand
def run(done, checks):
    names = sys.argv[1:]
    checks = [c for c in checks if not names or (c[0] if isinstance(c, tuple) else c).__name__ in names]

    async def main():
        gate, took = asyncio.Semaphore(6), []
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=QUIET)

            async def one(check, *args):
                async with gate:
                    start = time.time()
                    try:
                        await check(browser, *args)
                        took.append((time.time() - start, check.__name__))
                    except Exception as e:
                        e.add_note(f'Проверка: {check.__name__} {args or ""}')
                        raise

            results = await asyncio.gather(*[one(*c) if isinstance(c, tuple) else one(c) for c in checks], return_exceptions=True)
            await browser.close()
        bad = [r for r in results if r]
        for e in bad:
            line = [f for f in traceback.extract_tb(e.__traceback__) if '/tests/test_' in f.filename][-1]
            print(*e.__notes__, f'строка {line.lineno}: {line.line}', str(e)[:900], sep='\n  ')
        assert not bad, f'не прошло: {len(bad)} из {len(results)}'
        assert not errors, errors
        print(f'OK: {done}, проверок {len(results)}. Дольше всех:', ', '.join(f'{name} {s:.0f} с' for s, name in sorted(took, reverse=True)[:4]))
    asyncio.run(main())
