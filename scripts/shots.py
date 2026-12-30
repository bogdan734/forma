# Картинки для сайта: python3 scripts/shots.py. Человек и записи придуманные
import asyncio, base64, io, json, subprocess, sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tests'))
from PIL import Image, ImageChops, ImageFilter
from playwright.async_api import async_playwright
from pages import MOCK, PAGE, QUIET

OUT = ROOT / 'client/site/img'
# Два месяца занятий: рабочие веса понемногу растут, вес тела тоже
DEMO = MOCK + '''
window.day = k => { const x = new Date(); x.setDate(x.getDate() - k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') };
(() => {
  const save = o => { M[o.id] = o }, at = (k, h) => { const x = new Date(); x.setDate(x.getDate() - k); x.setHours(h, 0, 0, 0); return x.getTime() }; let n = 0;
  save({ id: 'profile', sex: 'm', goal: 'gain', lvl: 'mid', eq: 'g', days: 4, wake: '07:00', age: 28, cm: 181, kg: 79.6, goalKg: 84, name: '', note: '' }); delete M.profile.id;
  for (let k = 60; k >= 0; k--) {
    save({ t: 'c', id: 'c-' + day(k), day: day(k), at: at(k, 7), sleep: [6.5, 8, 7, 8.2, 7.8][k % 5], en: k ? 4 : 3, st: 2, pain: 'no', kg: Math.round((79.6 - k * .035 + (k % 3 - 1) * .2) * 10) / 10 });
    save({ t: 'p', id: 'p-' + day(k), day: day(k), at: at(k, 20), steps: 7400 + (k * 977) % 5200 });
    if (k && k % 7 !== 1 && k % 7 !== 4 && k % 7 !== 6) { const i = (60 - k) % 4, up = Math.round((60 - k) / 14) * 2.5; for (const [x, w, r] of [[['bp', 72.5, 8], ['row', 65, 9]], [['sq', 90, 8], ['rdl', 80, 9]], [['ohp', 42.5, 8], ['pull', 0, 9]], [['dl', 110, 6], ['leg', 160, 11]]][i]) for (let s = 0; s < 4; s++) save({ t: 's', id: 's-' + n++, day: day(k), at: at(k, 18) + s, x, w: w ? w + up : 0, r, q: 2, e: 1 }); save({ t: 'done', id: 'done-' + n++, day: day(k), at: at(k, 19), i, pl: 'gym', min: 62 }) }
  }
  const eat = (h, items) => { const s = k => Math.round(items.reduce((a, i) => a + i[k] * i.g / 100, 0)); save({ t: 'f', id: 'f-' + n++, day: day(0), at: at(0, h), n: items.map(i => i.n).join(', '), k: s('k'), p: s('p'), f: s('f'), c: s('c'), g: items.reduce((a, i) => a + i.g, 0), items }) };
  eat(8, [{ n: 'Овсянка на молоке', g: 320, k: 102, p: 3.9, f: 3, c: 15 }, { n: 'Банан', g: 120, k: 89, p: 1.1, f: .3, c: 21 }, { n: 'Яйцо варёное', g: 110, k: 157, p: 12.7, f: 11.5, c: .7 }]);
  eat(13, [{ n: 'Куриное филе жареное', g: 190, k: 190, p: 29, f: 8, c: 0 }, { n: 'Рис варёный', g: 240, k: 130, p: 2.7, f: .3, c: 28 }, { n: 'Салат овощной с маслом', g: 180, k: 90, p: 1, f: 7, c: 5 }]);
  for (const h of [8, 11, 13, 15]) save({ t: 'h', id: 'h-' + n++, day: day(0), at: at(0, h), ml: 350 });
})();'''
# Экран: вкладка и время на часах, чтобы утром было утро, а на обеде обед
SCREENS = {'day': ('', 8), 'gym': ('gym', 18), 'food': ('food', 14), 'body': ('body', 20)}
# Готовность и вес на картинках те же, что считают правила: scripts/facts.mjs
FACTS = json.loads(subprocess.run(['node', 'scripts/facts.mjs'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
BOX = (.28, .48, .38, .25)  # где на снимке спины лежит номер: слева, сверху, ширина, высота. То же место стоит в home.css
FRAMES, TILE, COLS = 20, 200, 10


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=[*QUIET, '--use-angle=metal', '--enable-gpu'])

        async def opened(width, scale, hour=12):
            # Без движения фигура стоит в самой понятной точке упражнения
            page = await (await browser.new_context(viewport={'width': width, 'height': 844}, device_scale_factor=scale, reduced_motion='reduce')).new_page()
            await page.clock.set_fixed_time(datetime(2026, 12, 23, hour, 40))
            await page.add_init_script(DEMO)
            await page.goto(PAGE)
            await page.wait_for_selector('nav button')
            return page

        def save(name, im, quality=82):
            im.save(OUT / f'{name}.webp', quality=quality, method=6, alpha_quality=90)

        async def screen(name, tab, hour):
            page = await opened(390, 2, hour)
            if tab:
                await page.click(f'nav [data-v={tab}]')
            await page.wait_for_timeout(2500)
            save(name, picture(await page.screenshot()).convert('RGB'), 84)

        async def widget():
            # Рисует программа виджета, вокруг неё поддельный iPhone из проверок
            page = await browser.new_page(device_scale_factor=3)
            await page.set_content(subprocess.run(['node', 'tests/server/view.mjs'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
            await page.evaluate("document.body.style.background = 'none'")
            save('widget', picture(await page.locator('.w[title^="Большой iPhone, medium"]').screenshot(omit_background=True)), 90)

        async def studio():
            page = await opened(1000, 1)
            await page.evaluate('Fig.open()')
            for f in ('studio.js', 'scenes.js'):
                await page.add_script_tag(path=str(ROOT / 'scripts' / f))

            async def shoot(js, *a):
                return cut(await page.evaluate(f'async a => (await ({js})).toDataURL()', *a))
            save('back', await shoot('Scenes.back(false)'))
            save('back-dark', await shoot('Scenes.back(true)'))
            save('front-dark', await shoot('Scenes.front()'))
            save('press', await shoot('Scenes.press(a)', FACTS['sleep'][-1]['s']))
            for b in FACTS['breaks']:
                save(f"bar-{str(b['w']).replace('.', '-')}", await shoot('Scenes.bar(a)', b['w']))
            # Все номера одной полосой: сменить число можно без загрузки
            nums, strip = sorted({s['s'] for s in FACTS['sleep']}), None
            for i, n in enumerate(nums):
                im = await shoot('Scenes.number(a)', n)
                box = [round(v * (im.width, im.height)[k % 2]) for k, v in enumerate((BOX[0], BOX[1], BOX[0] + BOX[2], BOX[1] + BOX[3]))]
                assert inside(im, box), f'номер {n} не влез в рамку'
                strip = strip or Image.new('RGBA', (box[2] - box[0], (box[3] - box[1]) * len(nums)))
                strip.paste(im.crop(box), (0, i * (box[3] - box[1])))
            save('numbers', strip, 74)
            # Присед по кадрам: на странице его листает прокрутка
            dots = []
            for i in range(FRAMES):
                r = await page.evaluate('async ([u, w, h]) => { const r = await Scenes.squat(u, w, h); return { shot: r.shot.toDataURL(), dots: r.dots } }', [i / (FRAMES - 1), 1080, 1320])
                im = cut(r['shot'])
                dots.append(r['dots'])
                save(f'squat/l{i}', im, 72)
                save(f'squat/s{i}', im.resize((594, 726), Image.LANCZOS), 72)
            (ROOT / 'client/squat.json').write_text(json.dumps(dots, separators=(',', ':')) + '\n')
            # Все упражнения на одном листе
            ids = [e['x'] for e in FACTS['wall']['all']]
            soft = Image.new('L', (TILE, TILE))
            soft.paste(255, (8, 8, TILE - 8, TILE - 8))
            soft = soft.filter(ImageFilter.GaussianBlur(5))
            sheet = Image.new('RGBA', (COLS * TILE, -(-len(ids) // COLS) * TILE))
            for i, x in enumerate(ids):
                im = await shoot('Scenes.tile(a[0], a[1], a[2])', [x, 'mf'[i % 2], TILE])
                im.putalpha(ImageChops.multiply(im.getchannel('A'), soft))  # станки не обрываются на краю клетки
                sheet.paste(im, (i % COLS * TILE, i // COLS * TILE))
            save('wall', sheet, 78)
        await asyncio.gather(studio(), widget(), *[screen(n, *s) for n, s in SCREENS.items()])
        # Картинка, которую показывают Телеграм и другие, когда им присылают ссылку
        card = await browser.new_page(viewport={'width': 1200, 'height': 630})
        await card.goto((ROOT / 'client/card.html').as_uri())
        await card.wait_for_timeout(1200)
        await card.screenshot(path=str(OUT / 'og.png'))
        await browser.close()


def picture(png):
    return Image.open(io.BytesIO(png))


def cut(url):
    return picture(base64.b64decode(url.split(',')[1])).convert('RGBA')


def inside(im, box):
    a = im.getchannel('A')
    seen = [sum(c.histogram()[1:]) for c in (a, a.crop(box))]
    return seen[0] - seen[1] < 10


(OUT / 'squat').mkdir(parents=True, exist_ok=True)
asyncio.run(main())
