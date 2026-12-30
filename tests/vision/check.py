# Счёт по камере на нарисованных людях: наша фигура → модель позы из client/pose → Form. Всё в настоящей странице приложения.
# python3 tests/vision/check.py                все упражнения, около минуты
# python3 tests/vision/check.py bsq cur        только названные
# python3 tests/vision/check.py +12            телефон стоит на 12 градусов в стороне
import asyncio
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
args, sys.argv = sys.argv[1:], sys.argv[:1]
from pages import QUIET, Server, async_playwright, open_app  # noqa: E402

SIDE, NAMES = sum(int(a) for a in args if a[0] in '+-'), [a for a in args if a[0] not in '+-']
# Три повтора по 2,4 с, 15 кадров в секунду. До них две секунды человек стоит: модель находит его, а Form ждёт начальную позу
LOOK = '''async ([x, side]) => {
  const p = Eye.plan(x), st = Form.start(p), f = await Player.film({ x, k: 'vision' + x, w: Fig.who() }), w = 480, h = 640, c = document.createElement('canvas'), g = c.getContext('2d'), top = [0, 0, 0]; c.width = c.videoWidth = w; c.height = c.videoHeight = h;
  const cam = Player.cam({ ...f, cam: { ...f.cam, az: { side: 80, diag: 45, front: 10 }[p.view] + side, el: 6 } }, 0, w / h, 0), model = window.finder ??= await POSE.open();
  for (let i = 0; i < 150; i++) {
    const t = i / 15 - 2, u = t < 0 || t > 7.2 ? 0 : (1 - Math.cos(2 * Math.PI * t / 2.4)) / 2; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#8d8a84'; g.fillRect(0, 0, w, h);
    Gl.draw(f.parts, { cam, w, h, ss: 2, t: u * (f.n - 1), loop: false, floor: true, body: .2, acc: Fig.acc(), relief: f.relief }); Gl.copy(g, w, h, 2); const { s } = Form.step(st, i / 15, model.look(c, performance.now())), k = Math.floor(t / 2.4); if (k in top) top[k] = Math.max(top[k], s); if (i % 8 === 7) await new Promise(r => setTimeout(r));
  }
  return { x, name: EX[x].n, n: st.n, ok: st.ok, say: Form.sum(st), top: top.sort((a, b) => a - b)[1] } }'''


async def main():
    with Server() as host:
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=QUIET)
            pages = [await open_app(browser, host.url) for _ in range(2)]
            names = NAMES or await pages[0].evaluate('Object.keys(EX).filter(x => Eye.plan(x) && !Eye.plan(x).hold)')
            parts = await asyncio.gather(*[count(page, names[k::2]) for k, page in enumerate(pages)])
            await browser.close()
    got = sorted((r for part in parts for r in part), key=lambda r: names.index(r['x']))
    for r in got:
        if (r['n'], r['ok']) != (3, 3) or abs(r['top'] - 1) > .15:
            print(f"{r['x']:6} {r['name']}: насчитал {r['n']} из 3, чистых {r['ok']}, дошёл до {r['top']:.2f} размаха. {r['say']}")
    print(f"Точный счёт: {sum(r['n'] == 3 for r in got)} из {len(got)}, без ложных замечаний: {sum(r['n'] == r['ok'] == 3 for r in got)}")


async def count(page, names):
    return [await page.evaluate(LOOK, [x, SIDE]) for x in names]


asyncio.run(main())
