# Мини-приложение целиком: настоящий сервер и страница, поддельные Телеграм и ИИ. python3 tests/test_app.py [имя проверки]
import base64, io, json, re, subprocess, sys
from urllib.parse import quote
from urllib.request import Request, urlopen
from PIL import Image
from pages import PROFILE, ROOT, Server, built, click, errors, run, text

# Телеграм внутри страницы: подпись настоящая, остальное записывает, что его попросили. В адресе можно сказать, какой это Телеграм: ?platform=tdesktop&v=7.7
TG = '''(initData => { const q = new URLSearchParams(location.search), seen = window.seen = [], say = n => (...a) => { seen.push([n, ...a]) }; let back = null;
window.Telegram = { WebApp: { initData, initDataUnsafe: { user: JSON.parse(new URLSearchParams(initData).get('user')) }, platform: q.get('platform') ?? 'ios', isVersionAtLeast: v => +v <= +(q.get('v') ?? 99), ready: say('ready'), expand: say('expand'), requestFullscreen: say('full'), disableVerticalSwipes: say('swipes'), setHeaderColor: say('head'), setBackgroundColor: say('bg'), setBottomBarColor: say('bar'), openLink: say('open'), addToHomeScreen: say('home'),
  BackButton: { show: () => { seen.on = true }, hide: () => { seen.on = false }, onClick: f => { back = f } }, HapticFeedback: { notificationOccurred: say('buzz') } } }; window.goBack = () => back() })('%s')'''
FORM = {'#p_age': '30', '#p_cm': '180', '#p_kg': '80'}


class Host(Server):
    def say(self, *words, fail=0):
        self.get('/test/say?' + ''.join(f'text={quote(w)}&' for w in words or ['']) + f'fail={fail}')

    def asked(self):
        return json.loads(self.get('/test/asked'))

    async def phone(self, browser, who=1, context=None, path='/app/', worker='block'):
        context = context or await browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce', service_workers=worker, permissions=['clipboard-read', 'clipboard-write'])
        context.set_default_timeout(6000)
        await context.route(re.compile(r'^https://'), lambda r: r.abort())
        page = await context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        if who:
            await page.add_init_script(TG % self.get(f'/test/init-data?id={who}'))
        await page.goto(self.url + path)
        return page


async def fill_form(page):
    for field, value in FORM.items():
        await page.fill(field, value)
    await click(page, '[data-a=prof]')
    await page.wait_for_selector('nav button')


async def records(page, kind):
    return await page.evaluate('t => Object.values(Sync.docs).filter(e => e.t === t)', kind)


async def sent(page):
    await page.wait_for_function('() => !Object.keys(Sync.out).length && !Object.keys(Sync.mail).length')


# Поддельная библиотека позы: точка i стоит в (i, 2i, 3i). На видеокарте не заводится, как на старом телефоне.
# На снимке она видит человека из прямоугольников: туловище от 0,38 до 0,62 ширины, руки отдельно
LIBRARY = """const JOINTS = { 9: [.49, .18], 10: [.51, .18], 11: [.62, .26], 12: [.38, .26], 13: [.69, .39], 14: [.31, .39], 15: [.7, .47], 16: [.3, .47], 19: [.7, .5], 20: [.3, .5], 23: [.56, .52], 24: [.44, .52], 25: [.56, .7], 26: [.44, .7], 27: [.55, .86], 28: [.45, .86] };
const BODY = [[.1, .2, [[.45, .55]]], [.2, .24, [[.47, .53]]], [.24, .3, [[.33, .67]]], [.3, .46, [[.38, .62], [.28, .34], [.66, .72]]], [.46, .54, [[.36, .64], [.28, .32], [.68, .72]]], [.54, .9, [[.4, .48], [.52, .6]]]];
const photo = (w, h) => { const d = new Float32Array(w * h); for (const [a, b, rows] of BODY) for (let y = Math.round(a * h); y < Math.round(b * h); y++) for (const [l, r] of rows) d.fill(1, y * w + Math.round(l * w), y * w + Math.round(r * w)); return { width: w, height: h, getAsFloat32Array: () => d, close() {} } };
const at = (x, y, z) => Array.from({ length: 33 }, (_, i) => ({ x: x * i, y: y * i, z: z * i, visibility: .9 })); window.asked = []; window.times = [];
export const FilesetResolver = { forVisionTasks: async path => path };
export const PoseLandmarker = { createFromOptions: async (files, o) => { asked.push([files, o.baseOptions.modelAssetPath, o.baseOptions.delegate, o.runningMode, o.numPoses]);
  if (o.outputSegmentationMasks) return { detect: pic => window.nobody ? { landmarks: [], segmentationMasks: [] } : { landmarks: [Array.from({ length: 33 }, (_, i) => { const [x, y] = JOINTS[i] || [0, 0]; return { x, y } })], segmentationMasks: [photo(pic.width, pic.height)] }, close: () => { window.freed = (window.freed || 0) + 1 } };
  if (o.baseOptions.delegate === 'GPU') throw Error('нет видеокарты');
  return { detectForVideo: (v, ms) => { times.push(ms); return window.nobody ? { landmarks: [], worldLandmarks: [] } : { landmarks: [at(.01, .02, 0)], worldLandmarks: [at(1, 2, 3)] } } } } };"""


# Переходник к настоящей модели позы. Сама модель здесь поддельная: проверяем, что просим и как читаем ответ
async def camera_model(browser):
    with Host() as host:
        page = await host.phone(browser)
        await page.context.route('**/app/pose/vision_bundle.mjs', lambda r: r.fulfill(content_type='text/javascript', body=LIBRARY))
        await fill_form(page)
        assert await page.evaluate("Eye.can('bsq')")
        got = await page.evaluate("(async () => { const m = await POSE.open(), v = { videoWidth: 640, videoHeight: 480 }, P = m.look(v, 50); m.look(v, 50); window.nobody = true; return { P, none: m.look(v, 40), asked, times } })()")
        assert got['asked'] == [['./pose/wasm', './pose/pose_landmarker_lite.task', d, 'VIDEO', 1] for d in ('GPU', 'CPU')], got['asked']
        assert got['none'] is None and got['times'] == sorted(set(got['times'])), got
        for name, ids in {'sh': (11, 12), 'el': (13, 14), 'wr': (15, 16), 'hip': (23, 24), 'kn': (25, 26), 'an': (27, 28)}.items():
            for i, point in zip(ids, got['P'][name]):
                assert all(abs(a - b) < 1e-9 for a, b in zip(point, [i, -2 * i, -3 * i, .9, .01 * i * 640 / 480, 1 - .02 * i])), (name, point)


# Края тела находит сам телефон: ИИ не спрашиваем, согласия не нужно, снимок никуда не уходит
async def body_lines_in_the_phone(browser):
    with Host() as host:
        page, sent = await host.phone(browser), []
        await page.context.route('**/app/pose/vision_bundle.mjs', lambda r: r.fulfill(content_type='text/javascript', body=LIBRARY))
        page.on('request', lambda r: sent.append(r.url))
        await fill_form(page)
        await click(page, 'nav [data-v=body]', '[data-v=look]', '[data-a=shoot]')
        await page.evaluate("S.in.b_new = 'front'")
        blank = await page.evaluate("(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; c.getContext('2d').fillRect(0, 0, 600, 800); return c.toDataURL('image/jpeg').split(',')[1] })()")
        await page.set_input_files('#phb', {'name': 'me.jpg', 'mimeType': 'image/jpeg', 'buffer': base64.b64decode(blank)})
        await page.wait_for_function("() => /талия/.test($('#marktxt')?.textContent)")
        got = await page.evaluate("Object.values(ev).find(e => e.t === 'b').front")
        assert not got.get('g') and abs(got['top'] - .1) < .003 and abs(got['bot'] - .9) < .003, got
        for k, l, r in (('sh', .33, .67), ('wa', .38, .62), ('hi', .36, .64), ('ch', .38, .62), ('ne', .47, .53)):
            assert abs(got[k][0] - l) < .02 and abs(got[k][1] - r) < .02, (k, got[k])
        assert not host.asked() and not [u for u in sent if '/api/ai' in u] and not await page.evaluate('prof.ai')
        assert await page.evaluate("freed") == 1, 'модель осталась в памяти'
        # Человека не видно: говорим об этом, прежние линии не трогаем
        await page.evaluate('window.nobody = true')
        await click(page, '#sheet [data-a=automarks]')
        await page.wait_for_function("() => /Не вижу фигуру/.test($('#toast').textContent)")
        assert await page.evaluate("Object.values(ev).find(e => e.t === 'b').front") == got


# Анкета и вода с одного телефона видны на другом. Второй человек в том же Телеграме их не видит
async def two_phones(browser):
    with Host() as host:
        a = await host.phone(browser)
        await fill_form(a)
        await click(a, '[data-a=water]')
        await sent(a)
        b = await host.phone(browser)
        await b.wait_for_selector('nav button')
        assert [w['ml'] for w in await records(b, 'h')] == [250]
        await click(b, '[data-a=water]')
        await sent(b)
        await a.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        await a.wait_for_function("() => log().list('h').length === 2")
        other = await host.phone(browser, 2, a.context)
        await other.wait_for_selector('#p_age')
        assert await records(other, 'h') == []


# Нет сети: запись остаётся на телефоне, переживает перезапуск и уходит, когда сеть появилась
async def without_network(browser):
    with Host() as host:
        page = await host.phone(browser, worker='allow')
        await fill_form(page)
        await sent(page)
        await page.evaluate('navigator.serviceWorker.ready.then(() => 1)')
        await page.context.set_offline(True)
        await click(page, '[data-a=water]')
        await page.wait_for_function("() => /Нет связи/.test($('#note').textContent)")
        await page.reload()
        await page.wait_for_selector('nav button')
        assert len(await records(page, 'h')) == 1 and len(await page.evaluate('Object.keys(Sync.out)')) == 1
        await click(page, 'nav [data-v=food]')
        await page.fill('#food', 'гречка 200')
        await click(page, '[data-a=calc]', '[data-a=savef]')
        await page.context.set_offline(False)
        await sent(page)
        await page.wait_for_function("() => !$('#note').textContent")
        second = await host.phone(browser)
        await second.wait_for_selector('nav button')
        assert len(await records(second, 'h')) == 1 and (await records(second, 'f'))[0]['g'] == 200


# Перед первым вопросом ИИ человек видит, что уйдёт с телефона. Отказ уважаем, согласие спрашиваем один раз
async def ask_before_ai(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        await click(page, 'nav [data-v=coach]')
        host.say('Лучше выспись. [[water:300]]')

        async def ask(words):
            await page.fill('#chat', words)
            await click(page, '[data-a=ask]')
        # Понятную запись код разбирает сам: ни окна про ИИ, ни запроса
        await ask('Выпил пол-литра воды')
        assert await page.evaluate('$("#sheet").hidden') and host.asked() == []
        assert '500 мл' in await text(page) and 'Ответил без ИИ' not in await text(page)
        await page.locator('.acts [data-a=act]').last.click()
        assert (await records(page, 'h'))[0]['ml'] == 500
        await ask('Раньше жал 100 кг, год не занимался')
        assert 'сколько раз' in await text(page)
        await ask('5')
        assert '100 кг × 5' in await text(page) and host.asked() == []
        await ask('Что делать при усталости?')
        assert 'Cloudflare' in await text(page, '#sheet')
        await click(page, '#sheet .ico[data-a=close]')
        await page.wait_for_function('() => !S.busy')
        assert host.asked() == [] and 'Ответил без ИИ' in await text(page)
        await ask('Что делать при усталости?')
        await click(page, '#sheet [data-a=agree][data-v="1"]')
        await page.wait_for_function("() => $('#app').innerText.includes('Лучше выспись')")
        await ask('А пить сколько?')
        await page.wait_for_function('() => !S.busy')
        assert await page.evaluate('$("#sheet").hidden') and len(host.asked()) == 2
        assert host.asked()[1]['messages'][-1]['content'].endswith('А пить сколько?')
        await page.locator('.acts [data-a=act]').last.click()
        assert sorted(r['ml'] for r in await records(page, 'h')) == [300, 500]
        # Сбой ИИ: отвечаем сами и честно это говорим
        host.say(fail=1)
        await ask('Болит всё, что делать?')
        await page.wait_for_function('() => !S.busy')
        assert 'Ответил без ИИ' in await text(page)
        await click(page, 'nav [data-v=day]', '[data-a=set]', '[data-a=ai]')
        assert (await page.evaluate('prof.ai')) is None


# Снимок еды: уходит модели, битый ответ переспрашиваем, хороший можно поправить, в записи остаётся миниатюра, и она есть на втором телефоне
async def food_photo(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        host.say('{"items":[{"n":"Рис"},"name":1}]}', 'Вот ответ:\n```json\n{"items":[{"n":"Гречка варёная","g":200,"lo":150,"hi":250,"k":110,"p":4,"f":1,"c":21}],"ask":""}\n```')
        await click(page, 'nav [data-v=food]')
        await page.set_input_files('#ph', str(ROOT / 'screens/food.png'))
        await click(page, '#sheet [data-a=agree][data-v="1"]')
        await page.wait_for_selector('[data-a=savef]')
        assert [a['messages'][-1]['content'][1]['image_url']['url'][:23] for a in host.asked()] == ['data:image/jpeg;base64,'] * 2
        assert 'от 130 до 440 ккал' in await text(page, '.meal') and 'занижаю' in await text(page, '.meal')
        await click(page, '[data-a=savef]')
        await sent(page)
        second = await host.phone(browser)
        await click(second, 'nav [data-v=food]')
        await second.wait_for_function("() => $('img[data-pic]')?.src.startsWith('data:image/jpeg')")


# Телефон сам шлёт шаги и сон по личному адресу. Приложение видит их при открытии
async def numbers_from_phone(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        await sent(page)
        await click(page, '[data-a=phone]', '#sheet [data-a=link]')
        url = await text(page, '#sheet .link')
        assert url.startswith(host.url + '/health/')
        await click(page, '#sheet [data-a=os][data-v=and]')
        assert 'Life Dashboard' in await text(page, '#sheet')
        await click(page, '#sheet [data-a=os][data-v=ios]')
        assert 'Найти данные Здоровья' in await text(page, '#sheet')
        await page.evaluate("url => fetch(url, { method: 'POST', body: JSON.stringify({ steps: '8 421', sleep: '7:30:00' }) })", url)
        await click(page, '#sheet .ico[data-a=close]')
        await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        await page.wait_for_function("() => $('#app').innerText.includes('Сон посчитал телефон')")
        assert '8 421' in (await text(page)).replace('\u00a0', ' ')
        # Адрес второй раз не показываем, зато видно, когда телефон был на связи. После отключения он не принимает
        await click(page, '[data-a=set]', '[data-a=phone]')
        await page.wait_for_function("() => /прислал числа сегодня/.test($('#sheet').innerText)")
        assert await page.locator('#sheet .link').count() == 0
        await click(page, '#sheet [data-a=unlink]')
        await page.wait_for_function("() => /будут приходить сами/.test($('#sheet').innerText)")
        assert await page.evaluate("url => fetch(url, { method: 'POST', body: '{}' }).then(r => r.status)", url) == 404


# Мест на сервере больше нет: новый человек узнаёт об этом и пишет только у себя
async def no_place(browser):
    with Host() as host:
        await fill_form(first := await host.phone(browser))
        await sent(first)
        host.get('/test/people?most=1')
        page = await host.phone(browser, 2)
        await fill_form(page)
        await click(page, '[data-a=water]')
        await page.wait_for_function("() => /больше нет мест/.test($('#note').textContent)")
        await page.evaluate('queue')
        await page.reload()
        await page.wait_for_selector('nav button')
        assert len(await records(page, 'h')) == 1


# Личная ссылка открывает те же записи в браузере и сразу исчезает из адреса. Гость без входа пишет только у себя
async def in_the_browser(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        await sent(page)
        await click(page, '[data-a=set]', '[data-a=web]', '#sheet [data-a=link]')
        url = await text(page, '#sheet .link')
        desk = await host.phone(browser, None, path=url[len(host.url):])
        await desk.wait_for_selector('nav button')
        assert '#' not in desk.url and await desk.evaluate('prof.age') == 30
        await click(page, '#sheet [data-a=unlink]')
        await page.wait_for_function("() => /Отключено/.test(document.body.innerText)")
        await desk.reload()
        await desk.wait_for_function("() => /больше не действует/.test($('#note').textContent)")
        guest = await host.phone(browser, None)
        await fill_form(guest)
        await click(guest, '[data-a=water]')
        await guest.evaluate('queue')
        await guest.reload()
        await guest.wait_for_selector('nav button')
        assert len(await records(guest, 'h')) == 1 and await guest.evaluate('Me.head') is None
        await click(guest, '[data-a=set]')
        assert 'только в этом браузере' in await text(guest)


# Виджет: сводка в чате закрепляется, если человек уже писал боту. Скрипт для iPhone копируется уже с личным адресом
async def widgets(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        await sent(page)
        await click(page, '[data-a=set]', '[data-a=wid]', '#sheet [data-a=pin]')
        await page.wait_for_function("() => /Сначала нажми «Старт»/.test(document.body.innerText)")
        assert ['open', host.url + '/go'] in await page.evaluate('seen.map(c => [...c])')
        host.get('/test/start?id=1')
        before = len(json.loads(host.get('/test/sent')))
        await click(page, '#sheet [data-a=pin]')
        await page.wait_for_function("() => /Закрепил/.test(document.body.innerText)")
        assert 'pinChatMessage' in [m['method'] for m in json.loads(host.get('/test/sent'))[before:]]
        await click(page, '#sheet [data-a=os][data-v=ios]', '#sheet [data-a=link]', '#sheet [data-a=script]')
        await page.wait_for_function("() => navigator.clipboard.readText().then(t => t.includes('Scriptable'))")
        script = await page.evaluate('navigator.clipboard.readText()')
        url = re.search(r"HOME = '(.+?)'", script)[1]
        assert url.startswith(host.url + '/widget/') and json.loads(urlopen(url).read())['gym']['k'] == 'go'
        await click(page, '#sheet [data-a=os][data-v=and]')
        assert '$wg("адрес", json, .text)$' in await text(page, '#sheet')
        await click(page, '#sheet [data-a=copy][data-v$="/buttons"]')
        keys = json.loads(urlopen(await page.evaluate('navigator.clipboard.readText()')).read())['categories'][0]['shortcuts']
        assert json.loads(urlopen(Request(keys[0]['url'], method='POST')).read())['water'][0] == 250
        await click(page, '#sheet .ico[data-a=close]')
        await page.evaluate('Sync.now()')
        await page.wait_for_function("() => Object.values(Sync.docs).some(e => e?.t === 'h')")


# Виджет iPhone во всех размерах: ничего не вылезает за край и не обрезано
async def iphone_widget(browser):
    page = await browser.new_page(viewport={'width': 960, 'height': 900})
    await page.set_content(subprocess.run(['node', 'tests/server/view.mjs'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    assert await page.evaluate('BAD') == [], await page.evaluate('BAD')
    await page.screenshot(path=str(ROOT / 'screens/widget-iphone.png'), full_page=True)


# «Стереть всё» стирает сервер и телефон, а второй телефон узнаёт об этом сам
async def erase_everything(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        await sent(page)
        second = await host.phone(browser)
        await second.wait_for_selector('nav button')
        await click(page, '[data-a=set]', '[data-a=askerase]')
        await page.evaluate("$('#sheet [data-a=erase]').click()")
        await page.wait_for_selector('#p_age')
        await second.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        await second.wait_for_selector('#p_age')
        assert await second.evaluate('Object.keys(Sync.docs).length') == 0


# Сайт: ничего не вылезает за край, все картинки и ссылки живые
async def site_pages(browser):
    with Host() as host:
        for width in (320, 390, 1440):
            page = await browser.new_page(viewport={'width': width, 'height': 844})
            lost = []
            page.on('response', lambda r: lost.append(r.url) if r.status >= 400 else None)
            await page.route(re.compile(r'^https://'), lambda r: r.abort())
            for path in ('/', '/privacy/'):
                await page.goto(host.url + path)
                await page.evaluate("$$ = s => [...document.querySelectorAll(s)], Promise.all($$('img').map(i => { i.loading = 'eager'; return i.decode() })).then(() => 0)")
                assert await page.evaluate('document.documentElement.scrollWidth') == width, (width, path)
            assert not lost, lost
        links = await page.evaluate("fetch('/').then(r => r.text()).then(t => [...t.matchAll(/href=\"(\\/[a-z]*\\/?)\"/g)].map(m => m[1]))")
        assert {'/', '/go', '/app/', '/privacy/'} == set(links), links
        assert await page.evaluate("fetch('/нет-такой').then(r => r.status)") == 404


# Телеграм: цвет шапки как у приложения, жест вниз не закрывает его, «Назад» закрывает окна по одному
async def feels_like_telegram(browser):
    with Host() as host:
        page = await host.phone(browser)
        await fill_form(page)
        calls = await page.evaluate('seen.map(c => c.join(" "))')
        assert 'swipes' in calls and 'head ' + await page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()") in calls, calls
        await click(page, 'nav [data-v=gym]', '[data-a=place]')
        await page.wait_for_function('() => seen.on')
        await page.evaluate('goBack()')
        assert await page.evaluate('$("#sheet").hidden && S.tab') == 'gym'
        await page.evaluate('goBack()')
        assert await page.evaluate('S.tab') == 'day'
        await page.wait_for_function('() => !seen.on')


# На весь экран: сверху 59 точек занимают часы телефона, ещё 46 кнопки Телеграма, снизу 34 полоска телефона
EDGES = "Object.entries({ 'safe-area-inset-top': 59, 'content-safe-area-inset-top': 46, 'safe-area-inset-bottom': 34 }).forEach(([k, v]) => document.documentElement.style.setProperty('--tg-' + k, v + 'px'))"
HIGHEST = "q => Math.min(...[...document.querySelectorAll(q)].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect().top))"


async def whole_screen(browser):
    with Host() as host:
        for who, (telegram, asked) in enumerate({'platform=ios': 1, 'platform=android': 1, 'platform=tdesktop': 0, 'platform=ios&v=7.7': 0}.items(), 2):
            page = await host.phone(browser, who, path='/app/?' + telegram)
            assert await page.evaluate("seen.filter(c => c[0] === 'full').length") == asked, telegram
        page = await host.phone(browser)
        await page.evaluate(EDGES)

        async def clear(where, what='main :is(h1, h2, button, input)'):
            top = await page.evaluate(HIGHEST, what)
            assert top >= 105, f'{where}: {top} под кнопками Телеграма'
        await clear('анкета')
        await fill_form(page)
        for tab in ('day', 'gym', 'food', 'body', 'coach'):
            await click(page, f'nav [data-v={tab}]')
            await clear(tab)
        await click(page, 'nav [data-v=food]', '[data-a=man]')
        await clear('порции')
        await click(page, 'nav [data-v=gym]', '[data-a=why]')
        await clear('высокий лист', '#sheet .in')
        await click(page, '#sheet .ico[data-a=close]', 'nav [data-v=day]', '[data-a=kit]')
        await page.evaluate('scrollTo(0, 500)')
        await clear('фигура, которая едет следом', '.pin :is(.fig, button)')
        await click(page, '.pin [data-a=kitok]')
        await page.evaluate('scrollTo(0, 420)')
        strip = Image.open(io.BytesIO(await page.screenshot(clip={'x': 0, 'y': 0, 'width': 390, 'height': 59}))).convert('RGB')
        assert len(strip.getcolors(99999)) == 1, 'под часами телефона видна запись'


built()
run('приложение', [camera_model, body_lines_in_the_phone, two_phones, without_network, ask_before_ai, food_photo, numbers_from_phone, widgets, iphone_widget, no_place, in_the_browser, erase_everything, feels_like_telegram, whole_screen, site_pages])
