from pages import MOCK, PROFILE, click, open_page, person, run, text
import json

KIT = "localStorage.getItem('forma-kit')"


async def color(page, name):
    return await page.evaluate(f"document.documentElement.style.getPropertyValue('--{name}')")


async def team(page):
    return await page.evaluate("[...document.querySelectorAll('.rail button')].map(e => e.getAttribute('aria-label')).join('|')")


# Конструктор: всё меняется сразу, помнится после перезагрузки и отменяется
async def kit_builder(browser):
    page = await open_page(browser)
    await click(page, '[data-a=kit]', '[aria-label="Чёрная с красным"]')
    assert await color(page, 'c2') == '#ff3d43'
    await page.evaluate("""window.field = document.querySelector('#c2'); field.value = '#8a2be2';
        for (const e of ['input', 'change']) field.dispatchEvent(new Event(e, { bubbles: true }))""")
    assert await color(page, 'c2') == '#8a2be2' and await page.evaluate('field.isConnected')
    await page.fill('#kname', 'Олег')
    assert await page.evaluate("JSON.parse(document.querySelector('#hero').dataset.o).name") == 'Олег'
    await click(page, '[data-v=sash]', '[data-k=num][data-v=fast]', '[data-k=field][data-v=white]')
    assert await page.evaluate('getComputedStyle(document.body).backgroundColor') == 'rgb(255, 255, 255)'
    await click(page, '[data-a=blk][data-v=water]', *['[data-a=mv][data-v=sleep][data-s="-1"]'] * 4, '.over [data-a=kitok]')
    saved = await page.evaluate(KIT)
    await page.reload()
    await page.wait_for_selector('nav button')
    heads = await page.evaluate("[...document.querySelectorAll('#app section h2')].map(e => e.textContent)")
    assert heads[0] == 'Лечь в' and 'Вода' not in heads, heads
    assert await page.evaluate(KIT) == saved
    await click(page, '[data-a=kit]', *['[data-a=rnd]'] * 5)
    assert await page.evaluate(KIT) != saved
    await click(page, '[data-a=kitno]')
    assert await page.evaluate(KIT) == saved


# Какие бы два цвета человек ни взял, текст читается: 4,5 для текста, 3 для акцента, а залитая часть номера видна
async def any_colors_are_readable(browser):
    page = await open_page(browser)
    await click(page, '[data-a=kit]')
    bad = await page.evaluate("""async () => {
        const light = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
        const far = (a, b) => (Math.max(light(a), light(b)) + .05) / (Math.min(light(a), light(b)) + .05);
        const v = n => document.documentElement.style.getPropertyValue('--' + n), bad = []; let seed = 7;
        const level = name => { const [full, empty] = digits(kit); if (far(empty, full) < 1.35) bad.push([name, 'номер', empty, full]) };
        for (const b of [...document.querySelectorAll('[data-a=setkit]')].map(b => b.dataset.v)) { document.querySelector(`[data-v="${b}"]`).click(); level(b) }
        const hex = () => '#' + Array.from({ length: 6 }, () => '0123456789abcdef'[(seed = seed * 16807 % 2147483647) % 16]).join('');
        for (const field of ['color', 'white', 'black']) {
            document.querySelector(`[data-k=field][data-v=${field}]`).click();
            for (let i = 0; i < 70; i++) {
                for (const id of ['c1', 'c2']) { const e = document.getElementById(id); e.value = hex(); e.dispatchEvent(new Event('input', { bubbles: true })) }
                for (const [a, b, need] of [...['bg', 'well', 'line', 'nav'].map(x => ['dim', x, 4.5]), ['ink', 'bg', 4.5], ['ink', 'line', 4.5], ['on', 'acc', 4.5], ['tab', 'nav', 4.5], ['red', 'well', 4.5], ['acc', 'well', 3]])
                    if (far(v(a), v(b)) < need - .005) bad.push([field, v('c1'), v('c2'), a, b, far(v(a), v(b))]);
                level(v('c1') + ' ' + v('c2'));
            }
        }
        return bad }""")
    assert not bad, bad[:5]


async def workout(browser):
    page = await open_page(browser)
    await click(page, 'nav [data-v=gym]')
    first, sets = await page.inner_text('.now h1'), await page.evaluate('board().cur.sets')
    await click(page, '.rir [data-q="2"]')
    assert await page.is_visible('#rest') and await page.inner_text('.now h1') == first
    await click(page, 'nav [data-v=food]')
    assert await page.is_visible('#rest'), 'часы отдыха видны на любой вкладке'
    await click(page, 'nav [data-v=gym]', *['.rir [data-q="2"]'] * (sets - 1))
    assert await page.inner_text('.now h1') != first, 'после последнего подхода открывается следующее упражнение'
    await click(page, '[data-a=skip]', '.rail button:nth-child(1)', '.sets [data-a=del] >> nth=0')
    assert not await page.is_visible('#rest') and await page.locator('.sets .line').count() == sets - 1
    await click(page, '#toast button')
    assert await page.locator('.sets .line').count() == sets
    await click(page, '[data-a=done]')
    summary = await text(page)
    assert 'Тренировка закрыта' in summary and f'{sets}\nподход' in summary, summary[:200]


async def pain(browser):
    page = await open_page(browser)
    await click(page, 'nav [data-v=gym]')
    assert 'рисед' in await team(page)
    await click(page, 'nav [data-v=day]', '[data-a=open]', '[data-v=knee]', '[data-a=ck]', 'nav [data-v=gym]')
    plan = await team(page)
    assert plan and not any(x in plan for x in ('рисед', 'ыпады', 'Жим ногами')), plan
    await click(page, 'nav [data-v=day]', '[data-a=open]', '[data-v=other]', '[data-a=ck]')
    assert await page.locator('.alert').count() == 1 and 'Сначала разберись с болью' in await text(page)
    await click(page, 'nav [data-v=gym]')
    assert await page.locator('.rail').count() == 0


# Форма хранится в профиле, настройки её не стирают, чужая разметка в имени не выполняется
async def kit_in_profile(browser):
    kit = {'c1': '#0a3a2a', 'c2': '#ffe27a', 'pat': 'constructor', 'num': 'slim', 'name': '<img src=x>', 'blocks': ['coach'], 'glass': 300}
    page = await open_page(browser, MOCK + 'M.profile=' + json.dumps({**PROFILE, 'kit': kit}) + ';')
    await page.wait_for_function("document.documentElement.dataset.num === 'slim'")
    assert await color(page, 'c1') == '#0a3a2a' and await page.locator('#app img').count() == 0
    await click(page, '[data-a=kit]', '[aria-label="Чёрная с синим"]', '.over [data-a=kitok]', '[data-a=set]')
    await page.fill('#p_age', '26')
    await click(page, '[data-a=prof]')
    profile = await page.evaluate('M.profile')
    assert (profile['age'], profile['goal'], profile['kit']['c1']) == (26, 'gain', '#101318'), profile


# Просмотр ничего не пишет в базу: записи остаются ровно такими, какими были
async def looking_changes_nothing(browser):
    page = await open_page(browser)
    before = await page.evaluate('JSON.stringify(M)')
    await click(page, 'nav [data-v=gym]', '.rail button:nth-child(2)', '[data-a=how]', '#sheet .ico[data-a=close]', '[data-a=why]', '#sheet .ico[data-a=close]', '[data-a=place]', '#sheet .ico[data-a=close]', 'nav [data-v=food]', 'nav [data-v=body]', '[data-v=look]', '[data-v=power]', 'nav [data-v=coach]', 'nav [data-v=day]', '[aria-label="Предыдущий день"]', '[aria-label="Следующий день"]', '[data-a=set]', '[data-a=unset]', '[data-a=kit]', '.over [data-a=kitok]')
    assert await page.evaluate('JSON.stringify(M)') == before


async def fits(browser, width, digits):
    page = await open_page(browser, person() + 'localStorage.setItem("forma-kit",' + json.dumps(json.dumps({'v': 2, 'num': digits})) + ')', width)
    for step in ('nav [data-v=day]', '[data-a=open]', 'nav [data-v=gym]', '[data-a=place]', '#sheet .ico[data-a=close]', '[data-a=why]', '#sheet .ico[data-a=close]', 'nav [data-v=food]', '[data-a=man]', 'nav [data-v=body]', '[data-v=look]', '[data-v=power]', 'nav [data-v=coach]', 'nav [data-v=day]', '[data-a=set]', '[data-a=kit]'):
        await click(page, step)
        assert await page.evaluate('document.documentElement.scrollWidth') <= width, (width, digits, step)


run('вид и форма', [any_colors_are_readable, kit_builder, workout, pain, kit_in_profile, looking_changes_nothing, *[(fits, w, d) for w in (360, 760) for d in ('block', 'fast', 'slim', 'wide')]])
