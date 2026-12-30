import base64, json, re
from pages import FLAT, MOCK, PROFILE, RECORDS, click, open_page, person, records, run, text

# Любой снимок: проверяем путь картинки, а что на ней, решает заглушка ИИ
SHOT = "(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#c9c3ba'; g.fillRect(0, 0, 300, 400); g.fillStyle = '#555'; g.fillRect(100, 40, 100, 340); return c.toDataURL('image/jpeg') })()"
WHO = "(() => { const w = Fig.who(); return { src: w.src, waist: w.want['wa.w']?.[0], belly: w.want['wa.d']?.[0], rel: w.base.relief } })()"
# Плечи ИИ поставил мимо края тела, оно на снимке занимает треть посередине
FRONT = {'ok': True, 'top': .1, 'bot': .94, 'rel': 2, 'lines': {'sh': [.32, .68], 'wa': [.37, .63], 'hi': [.36, .64], 'ar': [.69, .77], 'th': [.1, .105], 'ne': None}}
SIDE = {'ok': True, 'top': .1, 'bot': .94, 'lines': {'ch': [.4, .6], 'wa': [.38, .62], 'hi': [.4, .6]}}
MEAL = {'items': [{'n': 'Гречка варёная', 'g': 200, 'lo': 150, 'hi': 260, 'k': 110, 'p': 4.2, 'f': 1.1, 'c': 21.3}, {'n': 'Куриная грудка <b>гриль</b>', 'g': 150, 'lo': 110, 'hi': 190, 'k': 165, 'p': 31, 'f': 3.6, 'c': 0}], 'ask': 'Масло было?'}


async def upload(page, field):
    data = await page.evaluate(SHOT)
    await page.set_input_files(field, {'name': 'shot.jpg', 'mimeType': 'image/jpeg', 'buffer': base64.b64decode(data.split(',')[1])})


async def body_shot(page, side, answer):
    await click(page, '[data-a=shoot]')
    await page.evaluate('s => { S.in.b_new = s }', side)
    await upload(page, '#phb')
    await page.wait_for_selector('#mark img[src]')
    await page.evaluate('a => { ai.json = a }', answer)
    await click(page, '[data-a=automarks]')


async def settled(page):
    await page.wait_for_selector('#stand canvas.ok')
    await page.wait_for_timeout(300)
    await page.evaluate('Fig.tail')
    await page.wait_for_function('performance.now() - (Stand.cv._t ??= performance.now()) > 1300')
    return await page.evaluate('(Stand.cv._t = undefined, Stand.cv.toDataURL())')


# Снимок → линии → фигура: размеры берутся с фото, модель на экране другая, невозможные линии не попадают в запись
async def body_from_photo(browser):
    page = await open_page(browser, flat=False)
    await click(page, 'nav [data-v=body]', '[data-v=look]')
    before = await settled(page)
    assert (await page.evaluate(WHO))['src'] == 'guess'
    await body_shot(page, 'front', FRONT)
    await page.wait_for_function("/талия/.test(document.querySelector('#marktxt').textContent)")
    shot = (await records(page, 'b'))[0]['front']
    assert shot['wa'] == [.37, .63] and shot['rel'] == 2 and 'th' not in shot and 'ne' not in shot, shot
    assert abs(shot['sh'][0] - 1 / 3) < .006 and abs(shot['sh'][1] - 2 / 3) < .006 and abs(shot['ysh'] - (.1 + .21 * .84)) < 1e-6, shot
    assert await page.evaluate('ai.images') == 1
    await click(page, '[data-a=markok]')
    who = await page.evaluate(WHO)
    assert who['src'] == 'photo' and abs(who['waist'] - .26 * .75 / .84) < 1e-6 and who['rel'] == 2 / 3, who
    after = await settled(page)
    assert after != before, 'фигура на экране не изменилась'
    await body_shot(page, 'side', SIDE)
    await page.wait_for_function("/живот/.test(document.querySelector('#marktxt').textContent)")
    await click(page, '[data-a=markok]')
    assert (await page.evaluate(WHO))['belly'] and await settled(page) != after
    assert len(await page.evaluate('Object.keys(P)')) == 2
    await click(page, '[data-a=delb]')
    assert (await page.evaluate(WHO))['src'] == 'guess' and not await records(page, 'b')
    await click(page, '#toast button')
    assert (await page.evaluate(WHO))['src'] == 'photo' and len(await page.evaluate('Object.keys(P)')) == 2


# Два снимка сравниваем одной мерой: если сбоку снимали только один раз, обхват с шириной не путаем
async def photos_compared_fairly(browser):
    page = await open_page(browser)
    await page.evaluate('''url => { const f = { top: .1, bot: .94, asp: .75, sh: [.33, .67], wa: [.37, .63], hi: [.36, .64], ysh: .28, ywa: .43, yhi: .52 }, s = { ...f, sh: undefined, ch: [.4, .6], ych: .33 };
      M['b-1'] = { t: 'b', id: 'b-1', day: day(40), at: 1, front: { ...f, wa: [.36, .64] } }; M['b-2'] = { t: 'b', id: 'b-2', day: day(0), at: 2, front: f, side: s }; P['b-1-front'] = P['b-2-front'] = { d: url }; emit() }''', await page.evaluate(SHOT))
    await click(page, 'nav [data-v=body]', '[data-v=look]', '[data-a=compare]')
    await page.wait_for_selector('.pre')
    asked = await page.evaluate('ai.q')
    assert 'талия, ширина: 45 → 42 см' in asked and 'обхват' not in asked.split('Замеры по снимкам')[1] and await page.evaluate('ai.images') == 2, asked[-900:]


# Точку на снимке можно сдвинуть пальцем. Пока линии не проверены, фигура по ним не строится
async def lines_by_hand(browser):
    page = await open_page(browser)
    await click(page, 'nav [data-v=body]', '[data-v=look]')
    await body_shot(page, 'front', {'ok': False})
    await page.wait_for_selector('#toast:not([hidden])')
    assert 'Не вижу фигуру' in await text(page, '#toast') and (await records(page, 'b'))[0]['front']['g'] == 1
    assert (await page.evaluate(WHO))['src'] == 'guess'
    await page.wait_for_function('() => !S.busy')
    assert await page.evaluate("document.querySelector('#sheet .in').getAnimations().length") == 0, 'окно выезжает только при открытии'
    point = await page.locator('[data-drag=wa1]').bounding_box()
    x, y = point['x'] + point['width'] / 2, point['y'] + point['height'] / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 20, y + 4, steps=4)
    wide = await text(page, '#marktxt')
    await page.mouse.up()
    shot = (await records(page, 'b'))[0]['front']
    assert 'g' not in shot and shot['wa'][1] > shot['wa'][0] and re.search(r'талия \d+', wide), (shot, wide)
    assert (await page.evaluate(WHO))['src'] == 'photo'
    await click(page, '[data-k=m_set][data-v=more]', '[data-a=rel][data-v="3"]')
    assert (await page.evaluate(WHO))['rel'] == 1


# Еда по снимку: ничего не записано, пока человек не увидел граммы, поправил и сохранил
async def food_from_photo(browser):
    page = await open_page(browser)
    await click(page, 'nav [data-v=food]')
    await page.evaluate('a => { ai.json = a }', MEAL)
    await upload(page, '#ph')
    await page.wait_for_selector('#g0')
    was = len(await records(page, 'f'))
    assert '468' in await text(page) and 'Масло было?' in await text(page), await text(page)
    await page.fill('#g0', '100')
    await page.press('#g0', 'Tab')
    await page.wait_for_function("document.querySelector('[data-a=savef]').textContent.includes('358')")
    assert len(await records(page, 'f')) == was
    await click(page, '[data-a=savef]')
    await page.wait_for_function('t => Object.values(M).filter(e => e.t === "f").length > t', arg=was)
    meal = max(await records(page, 'f'), key=lambda e: e['at'])
    assert (meal['k'], meal['items'][0]['g'], meal['ph']) == (358, 100, meal['id']), meal
    assert await page.evaluate('id => P[id].d.startsWith("data:image/jpeg") && P[id].d.length < 40000', meal['id'])
    assert await page.locator('#app b b').count() == 0, 'разметка из ответа ИИ не выполняется'
    await click(page, f'[data-a=del][data-v="{meal["id"]}"]')
    assert len(await records(page, 'f')) == was
    await click(page, '#toast button')
    assert len(await records(page, 'f')) == was + 1


# Чат: ИИ только предлагает. Запись появляется по нажатию и возвращается назад
async def chat_acts_on_tap(browser):
    page = await open_page(browser)

    async def say(words, reply):
        await page.evaluate('t => { ai.say = t }', reply)
        await page.fill('#chat', words)
        await click(page, '[data-a=ask]')
        await page.wait_for_function('() => !S.busy')

    await click(page, 'nav [data-v=coach]')
    food, water = len(await records(page, 'f')), len(await records(page, 'h'))
    await say('Перекусил творогом, не помню каким, и выпил стакан воды', 'Хороший перекус.\n[[food:Творог 5%;200;121;17;5;3]] [[water:250]] [[hack:1]]')
    assert len(await records(page, 'f')) == food and '[[' not in await text(page)
    await click(page, '.offer [data-a=act]')
    assert (await records(page, 'f'))[-1]['k'] == 242 and len(await records(page, 'h')) == water
    await click(page, '#toast button')
    assert len(await records(page, 'f')) == food
    await say('Хочу больше спину', 'Добавлю спине подходов.\n[[focus:back]]')
    assert not (await page.evaluate('M.profile')).get('focus')
    was = await page.evaluate("Plan.volume(log(), today()).back")
    await click(page, '.acts [data-a=act].chip >> nth=-1')
    assert (await page.evaluate('M.profile'))['focus'] == ['back'] and await page.evaluate("Plan.volume(log(), today()).back") > was
    # Тревожные признаки не ждут ИИ: отвечает правило, тренировку можно закрыть одной кнопкой
    asked = await page.evaluate('ai.asked')
    await say('давит в груди и не могу вдохнуть', 'Попробуй подышать.')
    assert 'Звони 103 или 112' in await text(page) and await page.evaluate('ai.asked') == asked
    await click(page, '.acts [data-a=act].chip >> nth=-1')
    assert await page.evaluate('Plan.day(log(), today()).mode') == 'stop'
    await click(page, '#toast button')
    # Голодание: тоже без ИИ и без цифр, а калории и вес можно сразу спрятать и вернуть
    await say('Хочу неделю ничего не есть', 'Вот план голодания.')
    assert 'психолог' in await text(page) and await page.evaluate('ai.asked') == asked
    await click(page, '.acts [data-a=act].chip >> nth=-1')
    assert (await page.evaluate('M.profile'))['hide'] == 1
    await click(page, '#toast button')
    assert not (await page.evaluate('M.profile')).get('hide')
    # ИИ молчит: через время отвечаем сами
    await page.evaluate('() => { ai.silent = 1; CFG.aiWait = 50 }')
    await say('расскажи про магний', '')
    assert 'Ответил без ИИ' in await text(page)
    await page.evaluate('() => { ai.silent = 0 }')
    # Лимит у ИИ: тренер понимает простое сам
    await page.evaluate("() => { ai.fail = 'rate_limited' }")
    await say('хочу упор на ягодицы, как посоветуешь', '')
    assert 'Ответил без ИИ' in await text(page)
    await click(page, '.acts [data-a=act] >> nth=-1')
    assert 'glutes' in (await page.evaluate('M.profile'))['focus']


# Занимался раньше: прежний вес меняет план сразу, лёгкий первый подход не идёт в счёт, а анкета помнит старые веса
async def old_weight_after_break(browser):
    fresh = person().replace(RECORDS, '')
    page = await open_page(browser, fresh)
    cur = 'board().cur'
    await click(page, 'nav [data-v=gym]')
    x, was = await page.evaluate(f'[{cur}.x, {cur}.w]')
    await click(page, '[data-a=past]')
    await page.fill('#o_w', '180')
    await click(page, '#sheet [data-k=o_n][data-v="183"]')
    promised = await text(page, '#sheet .lead')
    await click(page, '[data-a=savepast]')
    w = await page.evaluate(f'{cur}.w')
    assert w > was and str(w).replace('.', ',') in promised, (was, w, promised)
    assert (await page.evaluate('M.profile'))['past'][x][:2] == [180, 8] and 'Раньше было 180 кг' in await text(page)
    # Первый подход оказался лёгким: в счёт не идёт, следующий тяжелее
    sets = await page.evaluate(f'{cur}.sets')
    await click(page, '[data-a=log][data-q="5"]')
    assert await page.evaluate(f'{cur}.sets') == sets + 1 and await page.evaluate(f'setDraft({cur}, planOf()).w') > w
    await click(page, '[data-a=log][data-q="2"]')
    assert await page.evaluate(f'{cur}.sets') == sets + 1
    # Анкета: те же веса видны и правятся, пустое поле убирает вес
    await page.evaluate("A.set()")
    assert await page.input_value('#p_w_' + x) == '180'
    await page.fill('#p_w_' + x, '')
    await page.fill('#p_w_bp', '82,5')
    await page.fill('#p_r_bp', '6')
    await click(page, '[data-k=off][data-v="365"]', '[data-a=prof]')
    past = (await page.evaluate('M.profile'))['past']
    assert list(past) == ['bp'] and past['bp'][:2] == [82.5, 6] and past['bp'][2] < await page.evaluate('shift(today(), -300)')
    # Тренеру можно просто сказать
    await click(page, 'nav [data-v=coach]')
    await page.evaluate("() => { ai.fail = 'rate_limited' }")
    await page.fill('#chat', 'раньше приседал 120 на 5, три месяца не занимался')
    await click(page, '[data-a=ask]')
    await page.wait_for_function('() => !S.busy')
    await click(page, '.acts [data-a=act].chip >> nth=-1')
    assert (await page.evaluate('M.profile'))['past']['sq'][:2] == [120, 5]


# Подсказка для ИИ не отстаёт от кода: описаны все кнопки, а названия еды из нашей базы
# Поддельная модель позы: показывает движение нашей фигуры, время идёт быстрее настоящего
POSE = """window.POSE = { open: async () => ({ look: () => {
  const { x, p } = Eye.now, F = Joints.of(x), t = EYE.t += 1 / 20, u = t < 1 ? 0 : Math.min(EYE.amp[Math.min(EYE.amp.length - 1, Math.floor((t - 1) / 2))], 1) * (1 - Math.cos(Math.PI * (t - 1))) / 2, i = t > 1 + EYE.amp.length * 2 ? 0 : u * (F.length - 1);
  return Form.turned(F[Math.round(i)], p.view) } }) }; window.EYE = { t: 0, amp: [1, 1, .3, .3, 1] };"""


async def phone_numbers(browser):
    page = await open_page(browser, person() + "delete M['c-' + day(0)]; for (let k = 0; k < 10; k++) M['p-' + day(k)] = { t: 'p', id: 'p-' + day(k), day: day(k), at: 1, steps: 6000 + k * 100, kg: k ? null : 80.4, sl: { '07:10': 6.4 } };")
    screen = await text(page, '#app')
    assert '6 000' in screen.replace('\u00a0', ' ') and 'Сон посчитал телефон' in screen, screen
    assert await page.input_value('#sleep') == '6,4' and await page.input_value('#kg') == '80,4'
    await click(page, 'button[data-a=ck]')
    assert (await records(page, 'c'))[-1]['sleep'] == 6.4
    # Своё число важнее телефона, и его можно вернуть
    await click(page, 'button[data-a=steps]')
    await page.fill('#nsteps', '9100')
    await click(page, 'button[data-a=savesteps]')
    assert await page.evaluate("[M['p-' + day(0)].my.steps, M['p-' + day(0)].steps, log().steps(day(0)), M['p-' + day(0)].kg]") == [9100, 6000, 9100, 80.4]
    # Плашка не закрывает то, что под ней: нажатие проходит насквозь, работает только «Вернуть»
    assert await page.evaluate("[$('#toast span'), $('#toast button')].map(e => { const r = e.getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('#toast') })") == [False, True]
    await click(page, '#toast button')
    assert await page.evaluate("log().steps(day(0))") == 6000
    await click(page, 'nav [data-v=body]')
    await page.context.close()


# Вместо звука список: что приложение попыталось сказать или пропищать
SOUND = """window.SOUND = []; window.AudioContext = class { resume() { SOUND.push('вкл') } }; window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t } };
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'ru-RU' }], cancel() {}, speak: u => { if (u.text) SOUND.push(u.text) } } });"""


async def camera_counts(browser):
    page = await open_page(browser, person() + POSE + SOUND + 'navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement("canvas"); c.width = 640; c.height = 480; const g = c.getContext("2d"); setInterval(() => { g.fillStyle = "#333"; g.fillRect(0, 0, 640, 480) }, 30); return c.captureStream(30) };')
    assert await page.evaluate("Eye.time = () => EYE.t; S.tab = 'gym'; board().rows.map(r => r.x).filter(Eye.can).length") >= 2
    assert not await page.evaluate("(() => { const p = window.POSE; delete window.POSE; const r = Eye.can('sq'); window.POSE = p; return r })()"), 'кнопка камеры без модели'
    x = await page.evaluate("(() => { const r = board().rows.find(r => ['squat', 'lunge', 'hinge'].includes(EX[r.x].p) && Eye.can(r.x)); S.focus = r.sl; render(true); return r.x })()")
    await click(page, f'button[data-a=eye][data-v={x}]')
    await page.wait_for_function("document.querySelector('#eye .cnt b')?.textContent === '5'", timeout=20000)
    # Сам по себе тренер молчит: звук включает только человек
    assert await page.evaluate('SOUND') == [], await page.evaluate('SOUND')
    await click(page, '#eye button[data-a=eyemute]')
    await page.evaluate("Voice.say('Садись ниже')")
    await click(page, '#eye button[data-a=eyemute]')
    await page.evaluate("Voice.say('Вставай до конца')")
    assert await page.evaluate('SOUND') == ['вкл', 'Садись ниже'], await page.evaluate('SOUND')
    await click(page, '#eye button[data-a=eyeend]')
    summary = await text(page, '#eye')
    assert 'Чистых 3 из 5' in summary and '2 раза' in summary, summary
    await click(page, '#eye button[data-k=eye_r][data-s="1"]', '#eye button[data-a=eyeok]')
    assert 'чистых 3 из 6' in await text(page, '.now'), await text(page, '.now')
    await click(page, f'.rir button[data-v={x}] >> nth=2')
    s = (await records(page, 's'))[-1]
    assert (s['x'], s['r'], s['ok']) == (x, 6, 3), s
    # Без модели кнопки нет, а при запрете камеры есть понятный выход
    assert await page.evaluate("(() => { const p = window.POSE; delete window.POSE; const no = Eye.can('bsq'); window.POSE = p; return no })()") is False
    await page.evaluate("navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('нет', 'NotAllowedError') }; Eye.open('bsq')")
    await page.wait_for_function("document.querySelector('#eye h1')?.textContent === 'Камера не работает'")
    assert 'Готовое видео' in await text(page, '#eye')
    await click(page, '#eye button[data-a=eyeoff]')
    assert await page.evaluate("document.querySelector('#eye').hidden")
    await page.context.close()


async def ai_knows_buttons_and_foods(browser):
    page = await open_page(browser)
    assert await page.evaluate("Object.keys(Chat.ACT).filter(k => !ACTS.includes('[[' + k + ':'))") == []
    assert await page.evaluate('FOODS.filter(f => !Meal.ASK.includes(f.n)).length') == 0


# Поездка: пока человек не дома, в плане нет ничего из зала, потом зал возвращается
async def trip_without_gym(browser):
    page = await open_page(browser)
    gear = "Plan.day(log(), today()).ex.map(e => e.tool || '')"
    await click(page, 'nav [data-v=gym]')
    assert 'bar' in await page.evaluate(gear)
    await click(page, '[data-a=place]')
    await page.fill('#tripto', await page.evaluate('day(-6)'))
    await click(page, '#sheet [data-a=trip]')
    away = await page.evaluate(gear)
    assert away and not {'bar', 'db', 'mac', 'cable'} & set(away), away
    assert 'Зал' not in await text(page, '.stage')
    await click(page, '[data-a=place]', '[data-a=home]')
    assert 'bar' in await page.evaluate(gear)
    # Из чата: даты и резинка с собой. В плане поездки появляются упражнения с резинкой
    await click(page, 'nav [data-v=coach]')
    await page.evaluate("() => { ai.say = `Хорошей поездки!\\n[[trip:${day(0)}..${day(-9)}]] [[gear:trip;band=2]]` }")
    await page.fill('#chat', 'улетаю на 10 дней, возьму резинку')
    await click(page, '[data-a=ask]')
    await page.wait_for_function('() => !S.busy')
    for _ in range(2):
        await page.locator('.acts [data-a=act].chip').first.click()
    assert 'band' in await page.evaluate(gear), await page.evaluate(gear)
    await page.evaluate("() => { const p = M.profile; p.trip = null; delete p.gear; emit() }")
    await click(page, 'nav [data-v=gym]')
    # Дома с двумя гантелями: веса только те, что есть
    await click(page, '[data-a=place]', '[data-a=setplace][data-v=home]', '[data-a=place]', '#sheet [data-a=gear]')
    await page.fill('#g_db', '8, 12,5')
    await page.press('#g_db', 'Tab')
    await page.wait_for_timeout(100)
    weights = await page.evaluate("Plan.day(log(), today()).ex.filter(e => e.tool === 'db').map(e => e.w)")
    assert weights and set(weights) <= {8, 12.5}, weights


# Числа скрыты: ни веса тела, ни калорий нет ни на одном экране и ни в одном окне
async def hidden_numbers(browser):
    page = await open_page(browser, person(hide=1))
    steps = ['nav [data-v=day]', '[data-a=open]', 'nav [data-v=gym]', '[data-a=why]', '#sheet .ico[data-a=close]', 'nav [data-v=food]', '[data-a=man]', '[data-a=nof]', 'nav [data-v=body]', '[data-v=power]', 'nav [data-v=coach]', 'nav [data-v=day]', '[data-a=set]', '[data-a=unset]', '[data-a=kit]']
    for step in steps:
        await click(page, step)
        seen = await text(page, 'body')
        found = re.search(r'.{0,40}(ккал|калори[ийя]\b(?! скрыты| и вес на экране)|\b78(,\d)? ?кг|жир[а-я]* \d).{0,20}', seen, re.I)
        assert not found, (step, found[0])


# Есть болезнь и нет разрешения врача: силовой нет нигде, только ходьба. До 18 лет профиль не создаётся
async def doctor_first(browser):
    page = await open_page(browser, person(flags=['heart']))
    assert 'Сначала разрешение врача' in await text(page)
    await click(page, 'nav [data-v=gym]')
    assert await page.locator('.rir').count() == 0 and 'врач' in await text(page)
    assert await page.evaluate("Plan.cardio(log(), today()).can.join()") == 'wlk'
    await click(page, '[data-a=okdoc]')
    assert await page.locator('.rir').count() == 1
    page = await open_page(browser, MOCK + "M.profile=null; delete M.profile;", nav=False)
    for field, value in (('age', '17'), ('cm', '180'), ('kg', '70')):
        await page.fill(f'#p_{field}', value)
    await click(page, '[data-a=prof]')
    assert 'взрослых' in await text(page, '#perr') and not await page.evaluate('M.profile')


# Любую запись можно исправить, удалить и вернуть
async def every_record_can_be_fixed(browser):
    page = await open_page(browser)

    async def gone_and_back(kind, *delete):
        was = json.dumps(await records(page, kind), sort_keys=True)
        await click(page, *delete)
        assert json.dumps(await records(page, kind), sort_keys=True) != was, kind
        await click(page, '#toast button')
        now = json.dumps(await records(page, kind), sort_keys=True)
        assert sorted(json.loads(now), key=lambda e: e['id']) == sorted(json.loads(was), key=lambda e: e['id']), kind

    await gone_and_back('c', '[data-a=open]', '[data-a=delck]')
    await click(page, '[data-a=open]', '[data-k=sleep][data-s="0.5"]', '[data-a=ck]')
    assert (await page.evaluate("M['c-' + day(0)]"))['sleep'] == 6
    await click(page, '[data-a=water]')
    await gone_and_back('h', '[data-a=unwater]')
    await click(page, 'nav [data-v=gym]', '.rir [data-q="2"]')
    await gone_and_back('s', '.sets [data-a=edit]', '[data-a=delset]')
    await click(page, '.sets [data-a=edit]', '#sheet [data-k=e_r][data-s="1"]', '[data-a=saveset]')
    await gone_and_back('s', '.sets [data-a=del]')
    await click(page, 'nav [data-v=body]', '[data-v=look]', '[data-a=tape]')
    await page.fill('#m_waist', '84')
    await click(page, '[data-a=savetape]', '[data-a=tapes]')
    await gone_and_back('m', '#sheet [data-a=del]')
    await click(page, '#sheet [data-a=tape]')
    await page.fill('#m_waist', '83')
    await click(page, '[data-a=savetape]')
    assert (await records(page, 'm'))[0]['waist'] == 83


# Связь пропала: запись видна сразу, а когда сеть вернётся, уходит в базу
async def without_network(browser):
    page = await open_page(browser)
    await page.evaluate('() => { window.offline = true }')
    await click(page, '[data-a=water]')
    await page.wait_for_selector('#toast:not([hidden])')
    assert '0,25 из' in await text(page) and 'нет связи' in await text(page, '#toast') and not await records(page, 'h')
    await page.evaluate("() => { window.offline = false; dispatchEvent(new Event('online')) }")
    await page.wait_for_function("Object.values(M).some(e => e.t === 'h')")
    assert '0,25 из' in await text(page)


# Видеокарта забрала память у страницы (на телефоне это обычно): фигура возвращается сама
async def figure_comes_back(browser):
    page = await open_page(browser, flat=False)
    await page.wait_for_selector('#hero canvas.ok')
    await page.evaluate("Gl.open().getExtension('WEBGL_lose_context').loseContext()")
    await page.wait_for_timeout(200)
    await click(page, 'nav [data-v=gym]')
    await page.wait_for_selector('canvas.act.ok')
    await page.wait_for_selector('.rail canvas.ok')
    await click(page, 'nav [data-v=body]', '[data-v=power]')
    await page.wait_for_selector('canvas.map.ok')
    assert not await page.evaluate("document.body.classList.contains('flat')")


# Записи первой беты (одно поле eq вместо мест, замены числом) открываются без потерь на всех экранах
async def old_records_still_open(browser):
    for eq, place in (('g', 'Зал'), ('d', 'Дом'), ('b', 'Дом')):
        old = {'sex': 'f', 'goal': 'lose', 'lvl': 'new', 'eq': eq, 'days': 3, 'wake': '07:00', 'age': 31, 'cm': 168, 'kg': 64, 'goalKg': 60, 'note': 'без арахиса', 'adj': -100, 'adjAt': None, 'kit': {'c1': '#7a1230', 'c2': '#8fd3ff', 'pat': 'hoops', 'tone': True, 'field': 'color', 'num': 'block', 'name': 'АНЯ', 'blocks': ['gym', 'food', 'water', 'sleep', 'coach'], 'off': [], 'glass': 300}}
        page = await open_page(browser, MOCK + RECORDS + f"M.profile = {json.dumps(old)}; M['w-' + day(0)] = {{ t: 'w', id: 'w-' + day(0), day: day(0), at: 1, m: {{ squat: 1, push: 2 }} }}; M['h-1'] = {{ t: 'h', id: 'h-1', day: day(0), at: 1, ml: 250 }};")
        seen = await text(page)
        assert '0,25 из' in seen
        await click(page, 'nav [data-v=gym]')
        seen += (gym := await text(page))
        assert place in gym and await page.evaluate('Plan.day(log(), today()).ex.length') >= 4, eq
        await click(page, 'nav [data-v=food]', '[data-a=day][data-v="-1"]')
        assert 'Гречка с курицей' in await text(page)
        for part in ('all', 'look', 'power'):
            await click(page, 'nav [data-v=body]', f'[data-v={part}]')
            seen += await text(page)
        await click(page, 'nav [data-v=coach]')
        seen += await text(page)
        assert not re.search('undefined|NaN|null', seen), re.search('.{30}(undefined|NaN|null).{0,30}', seen, re.S)
        assert (await records(page, 's'))[0]['x'] in await page.evaluate('Object.keys(EX)')


# Подписи графика веса не прячутся за точкой и друг за другом при любом разбросе веса
async def weight_chart_is_readable(browser):
    page = await open_page(browser)
    await click(page, 'nav [data-v=body]')
    for step in (0, .1, -.1, .4, -.4):
        for goal in ('null', 78, 78 + step * 13, 78 + step * 13 - 3):
            bad = await page.evaluate(f"""() => {{ prof.goalKg = {goal}; for (let k = 0; k < 14; k++) put('c-' + day(k), {{ ...M['c-' + day(k)], kg: +(78 + {step} * (13 - k)).toFixed(1) }}); render();
              const box = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, t = [...document.querySelectorAll('.chart text')], dot = box(document.querySelector('.chart .end'));
              return t.flatMap((a, i) => [...(hit(box(a), dot) ? [a.textContent + ' под точкой'] : []), ...t.slice(i + 1).filter(b => hit(box(a), box(b))).map(b => a.textContent + ' на ' + b.textContent)]) }}""")
            assert not bad, (step, goal, bad)


run('экраны', [body_from_photo, photos_compared_fairly, lines_by_hand, ai_knows_buttons_and_foods, food_from_photo, chat_acts_on_tap, old_weight_after_break, phone_numbers, camera_counts, trip_without_gym, hidden_numbers, doctor_first, every_record_can_be_fixed, without_network, old_records_still_open, weight_chart_is_readable, figure_comes_back])
