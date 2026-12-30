# Главная страница сайта: python3 tests/test_site.py [имя проверки]. Числа на ней сверяем с правилами приложения
import json, re, subprocess
from pages import PAGE, ROOT, Server, built, errors, person, run

FACTS = json.loads(subprocess.run(['node', 'scripts/facts.mjs'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
SHOW = "e => { e.scrollIntoView({ block: 'start', behavior: 'instant' }) }"


def num(v):
    return f'{v:g}'.replace('.', ',')


async def opened(browser, host, width=390, height=844, motion='reduce'):
    page = await (await browser.new_context(viewport={'width': width, 'height': height}, reduced_motion=motion)).new_page()
    page.set_default_timeout(6000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if host.url and m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    await page.route(re.compile(r'^https://'), lambda r: r.abort())
    await page.goto(host.url + '/')
    return page


# Числа, которые видны до загрузки скриптов, те же, что посчитают правила
async def numbers_in_the_page(browser):
    html = (ROOT / 'client/site/index.html').read_text()
    month, cam = FACTS['breaks'][2], FACTS['camera']
    for words in (FACTS['sleep'][7]['say'], f"<b>{num(month['w'])}</b> <span>кг на {month['r']} раз", f"В базе {len(FACTS['wall']['all'])} упражнений", f"Подходит {FACTS['wall']['say'][0]}", f"повторы в {cam['reps']} упражнениях"):
        assert words in html, words
    assert cam['holds'] == 3 and 'секунды ещё в трёх' in html
    assert not re.search('[—–]', html), 'длинное тире на странице'


# Ползунок сна: число на майке, часы и строка плана
async def sleep_and_the_plan(browser):
    with Server() as host:
        for w in (320, 360, 390, 768, 1440):
            narrow = await opened(browser, host, w)
            tall = await narrow.evaluate("days => { const i = document.querySelector('#sleep'); return days.map(d => { i.value = d.h; i.dispatchEvent(new Event('input')); return document.querySelector('.night').offsetHeight }) }", FACTS['sleep'])
            assert len(set(tall)) == 1, f'ползунок прыгает на ширине {w}: {tall}'
        page = await opened(browser, host)
        scores = sorted({d['s'] for d in FACTS['sleep']})
        for d in FACTS['sleep']:
            await page.evaluate("h => { const i = document.querySelector('#sleep'); i.value = h; i.dispatchEvent(new Event('input')) }", d['h'])
            seen = await page.evaluate("[document.querySelector('.hero').style.getPropertyValue('--n'), document.querySelector('output').textContent, document.querySelector('.night p').textContent]")
            assert seen == [str(scores.index(d['s'])), num(d['h']) + ' ч', d['say']], (d, seen)


# Перерыв: вес, повторы, путь назад и блины, как их раскладывает приложение
async def weight_after_a_break(browser):
    app = await browser.new_page()
    await app.add_init_script(person())
    await app.goto(PAGE)
    with Server() as host:
        page = await opened(browser, host, 1440, 900)
        for b in FACTS['breaks']:
            await page.check(f".load [value='{b['gap']}']", force=True)
            assert await page.evaluate("getComputedStyle(document.querySelector('.load :checked + span')).backgroundColor") == 'rgb(244, 245, 246)', 'выбранная кнопка под курсором'
            assert await page.inner_text('.rack b') == num(b['w'])
            assert await page.inner_text('.rack p span') == f"кг на {b['r']} раз"
            assert await page.evaluate("[...document.querySelectorAll('.back li')].map(l => l.textContent)") == [num(v) for v in b['path']]
            assert await page.is_visible('.back') == (len(b['path']) > 1)
            await page.wait_for_function("w => document.querySelector('.bars .on')?.dataset.w === w && document.querySelector('.bars .on').naturalWidth > 0", arg=f"{b['w']:g}")
            side = [re.findall(r'\d+(?:,\d+)?', re.split('кажд.. сторон.: ', t)[1].split('<')[0]) for t in (await page.get_attribute('.bars .on', 'alt'), await app.evaluate('w => plates(w, 20)', b['w']))]
            assert side[0] == side[1], side


# Стена: сколько упражнений горит, столько и подходит
async def wall_of_moves(browser):
    with Server() as host:
        page = await opened(browser, host, 1440, 900)
        assert await page.locator('.wall li').count() == len(FACTS['wall']['all']) + 1
        for k, words in enumerate(FACTS['wall']['say']):
            await page.check(f".wall [value='{k}']", force=True)
            assert await page.locator('.wall li:not(.off):not(.total)').count() == int(words.split()[0])
            assert await page.inner_text('.now') == 'Подходит ' + words
        await page.hover('.wall li >> nth=0')
        assert await page.inner_text('.now') == FACTS['wall']['all'][0]['n']


# Камера: прокрутка доводит до каждого повтора, счёт и подсказки взяты у счётчика приложения
async def squats_on_scroll(browser):
    cam, last = FACTS['camera'], FACTS['camera']['said'][-1]
    end, final = 2 * cam['lead'] + len(cam['deep']) * cam['beat'], f"Повторов {last['n']}, чистых {last['ok']}"
    with Server() as host:
        page = await opened(browser, host, motion='no-preference')
        to = "p => { const r = document.querySelector('.reel').getBoundingClientRect(); scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight), behavior: 'instant' }) }"
        for e in cam['said'][2:]:
            await page.evaluate(to, (e['t'] + .3) / end)
            await page.wait_for_function("([n, say]) => document.querySelector('.stage.live') && document.querySelector('.count').textContent === n && document.querySelector('.cue').textContent === say", arg=[str(e['n']), e['say'] if re.search(r'\D', e['say']) else ''])
        await page.evaluate(to, 1)
        await page.wait_for_function("t => document.querySelector('.cue').textContent === t", arg=final)
        still = await opened(browser, host)
        await still.eval_on_selector('.reel', SHOW)
        await still.wait_for_function("t => document.querySelector('.stage.live') && document.querySelector('.cue').textContent === t", arg=final)


# Чат на странице понимает слова теми же правилами и ничего никуда не шлёт
async def words_without_ai(browser):
    with Server() as host:
        page, sent = await opened(browser, host), []
        page.on('request', lambda r: sent.append(r.url))
        assert not await page.evaluate("performance.getEntriesByType('resource').some(e => e.name.endsWith('logic.mjs'))"), 'правила загрузились раньше, чем нужны'
        await page.eval_on_selector('.talk', SHOW)
        await page.wait_for_selector('.reply .go')
        assert await page.evaluate("[...document.querySelectorAll('.reply li b')].map(b => b.textContent)") == ['171', '178', '4', '21']
        assert await page.evaluate("[...document.querySelectorAll('.reply b')].every(b => b.scrollWidth <= b.clientWidth)"), 'калории вылезли за край'
        await page.fill('#phrase', 'гречка 200, куриная грудка и огурец')
        await page.click('text=Записать: 462 ккал')
        assert await page.inner_text('.reply .btn') == 'Записано: 462 ккал'
        for b in await page.locator('.tries button').all():
            await b.click()
            await page.wait_for_function("t => document.querySelector('#phrase').value === t && document.querySelector('.reply .go')", arg=await b.inner_text())
        await page.fill('#phrase', 'расскажи про фазы луны')
        assert 'В приложении ответит ИИ' in await page.inner_text('.reply')
        await page.fill('#phrase', '')
        assert 'Напиши' in await page.inner_text('.reply')
        assert not [u for u in sent if '/api' in u or not u.startswith(host.url)], sent


# Любой экран: ничего не вылезает вбок, главная кнопка видна сразу, надписи на кнопках в одну строку
async def fits_any_screen(browser):
    with Server() as host:
        for w, h in ((320, 568), (390, 664), (430, 932), (768, 1024), (1024, 768), (1440, 800), (1920, 1080)):
            page = await opened(browser, host, w, h)
            assert await page.evaluate('document.documentElement.scrollWidth') == w, w
            go = await page.locator('.hero .go').bounding_box()
            assert go['y'] + go['height'] <= h, (w, h, go)
            tight = await page.evaluate("[...document.querySelectorAll('.btn, .pick span, header nav')].filter(e => e.offsetParent && (e.scrollWidth > e.clientWidth || e.offsetHeight > 60)).map(e => e.textContent)")
            assert not tight, (w, tight)
            await page.context.close()


# Остальные страницы: та же шапка и шрифты, ничего не вылезает вбок, одна подпись на одно действие
async def other_pages(browser):
    with Server() as host:
        labels = {}
        for path in ('/', '/privacy/', '/404.html'):
            for w in (320, 390, 768, 1440):
                page = await opened(browser, host, w, 800)
                await page.goto(host.url + path)
                assert await page.evaluate('document.documentElement.scrollWidth') == w, (path, w)
                assert not re.search('[—–]', await page.inner_text('body')), path
                tight = await page.evaluate("[...document.querySelectorAll('.btn')].filter(e => e.offsetParent && (e.scrollWidth > e.clientWidth || e.offsetHeight > 60)).map(e => e.textContent)")
                assert not tight, (path, w, tight)
                await page.context.close()
            html = (ROOT / 'client/site' / {'/': 'index.html', '/privacy/': 'privacy/index.html'}.get(path, '404.html')).read_text()
            assert 'family=Golos+Text' in html and '<a class="btn go" href="/go">Открыть в Телеграме</a>\n</header>' in html, path
            for href, text in re.findall(r'<a class="btn[^"]*" href="([^"]+)">([^<]+)</a>', html):
                labels.setdefault(href, set()).add(text)
        assert all(len(v) == 1 for v in labels.values()), labels


# Вес первого экрана и всей страницы
async def light_enough(browser):
    with Server() as host:
        page = await opened(browser, host, motion='no-preference')
        await page.wait_for_load_state('networkidle')
        weigh = "performance.getEntriesByType('resource').filter(e => !e.name.startsWith('https:')).reduce((a, e) => a + e.encodedBodySize, 0) / 1024"
        first = await page.evaluate(weigh)
        for s in ('.cam', '.load', '.wall', '.chat', '.days', '.safe', '.last'):
            await page.eval_on_selector(s, SHOW)
            await page.wait_for_load_state('networkidle')
        whole = await page.evaluate(weigh)
        assert first < 450 and whole < 2600, (round(first), round(whole))


built()
run('сайт', [numbers_in_the_page, sleep_and_the_plan, weight_after_a_break, wall_of_moves, squats_on_scroll, words_without_ai, fits_any_screen, other_pages, light_enough])
