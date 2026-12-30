# Линии тела на снимке: нарисованный человек → модель позы из client/pose → Outline → сантиметры. Правильные края знаем по самой фигуре.
# python3 tests/vision/body.py          восемь человек на пяти фонах, спереди и сбоку, меньше минуты
# python3 tests/vision/body.py 16       больше людей
import asyncio
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
args, sys.argv = sys.argv[1:], sys.argv[:1]
from pages import QUIET, Server, async_playwright, open_app  # noqa: E402

PAGES = 2
PEOPLE = [{'sex': 'm' if i % 2 else 'f', 'goal': 'keep', 'lvl': ['new', 'mid', 'pro'][i % 3], 'age': 22 + i * 3 % 45, 'cm': (160 if i % 2 == 0 else 176) + i * 5 % 14, 'kg': [52, 68, 60, 82, 74, 96, 90, 110][i % 8]} for i in range(int(args[0]) if args else 8)]
LOOK = '''async ({ who, seed, W, H }) => {
  await Fig.open(); let q = seed * 9301 + 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()); for (let i = 0; i < 9; i++) rnd();
  const S0 = Shape.of(mkLog(who, {}), today()), dials = Fit.dials(who.sex, S0.want, S0.base), X = Figure.person(who.sex, dials, who.sex === 'm' ? ['shorts', 'sock', 'hair'] : ['tights', 'top', 'sock', 'hair']), parts = Figure.parts(X, [Figure.posed(X, Moves.poses('map')[0])], {}, true), out = [];
  const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })] };
  for (const [side, az] of [['front', 0], ['side', 90]]) {
    const [t, tg] = canvas(); Gl.draw(parts, { cam: { az: az + gs() * 3, el: 0, dist: 14, look: [.05, .93, 0], fov: 8.9 }, w: W, h: H, ss: 1, body: .35, relief: .3 }); Gl.copy(tg, W, H, 1);
    // Правда: края самой нарисованной фигуры до того, как она встала на фон
    const [m, mg] = canvas(); mg.drawImage(t, 0, 0); const a = tg.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && x < W && a[(y * W + x) * 4 + 3] > 120, runs = y => { const r = []; let s = -1; for (let x = 0; x <= W; x++) { const o = on(x, y); if (o && s < 0) s = x; if (!o && s >= 0) { r.push([s, x]); s = -1 } } return r };
    let top = H, bot = 0; for (let y = 0; y < H; y++) if (runs(y).length) { top = Math.min(top, y); bot = Math.max(bot, y + 1) } const cx = runs(Math.round(top + .1 * (bot - top)))[0].reduce((p, v) => p + v / 2, 0);
    tg.globalCompositeOperation = 'multiply'; tg.fillStyle = ['#f1c9a5', '#d9a27c', '#b97a50', '#7a4a2c', '#ffe0c4', '#5a3520'][Math.floor(rnd() * 6)]; tg.fillRect(0, 0, W, H); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0);
    for (const bg of ['стена', 'похожий цвет', 'комната', 'обои', 'тёмная']) {
      const [c, g] = canvas(), hue = Math.floor(rnd() * 360), flat = (l, s = 12) => `hsl(${hue} ${s}% ${l}%)`, L = bg === 'тёмная' ? 14 : 78, gr = g.createLinearGradient(0, 0, W * (rnd() - .5), H); gr.addColorStop(0, bg === 'похожий цвет' ? '#d8b094' : flat(L + 5)); gr.addColorStop(1, bg === 'похожий цвет' ? '#bf9172' : flat(L - 6)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (bg === 'обои') { const st = 14 + rnd() * 24; for (let x = -st; x < W + st; x += st) { g.fillStyle = flat(66 + rnd() * 8, 25); g.fillRect(x, 0, st * .45, H) } }
      if (bg === 'комната') for (let i = 0; i < 34; i++) { g.fillStyle = `hsl(${rnd() * 360} ${rnd() * 45}% ${15 + rnd() * 75}%)`; const v = rnd() < .5; g.fillRect(rnd() * W, rnd() * H * .8, v ? 4 + rnd() * 60 : 40 + rnd() * 200, v ? 80 + rnd() * 400 : 6 + rnd() * 70) }
      g.fillStyle = bg === 'тёмная' ? '#1a1817' : '#8d8478'; g.fillRect(0, bot - (bot - top) * .05, W, H); g.filter = 'blur(.7px)'; g.drawImage(t, 0, 0); g.filter = 'none'; const im = g.getImageData(0, 0, W, H); for (let i = 0; i < im.data.length; i += 4) { const n = gs() * 4; for (let j = 0; j < 3; j++) im.data[i + j] += n } g.putImageData(im, 0, 0);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .72)), r = await POSE.body(blob), f = r && Outline.lines(r.mask, r.joints, side), done = f && Shape.place(f, side, W / H), cm = who.cm / (bot - top);
      if (!done) { out.push({ bg, side, k: 'фигура', lost: 1 }); continue } out.push({ bg, side, k: 'рост', cm: ((done.bot - done.top) * H - (bot - top)) * cm });
      for (const k in Shape.LINES[side]) {
        if (!done[k]) { out.push({ bg, side, k, lost: 1 }); continue } const [y, l, h] = f.lines[k], row = runs(Math.floor(y * H)), mine = k === 'sh' ? [row[0][0], row.at(-1)[1]] : row.reduce((p, v) => Math.abs(v[0] + v[1] - (l + h) * W) < Math.abs(p[0] + p[1] - (l + h) * W) ? v : p), w = mine[1] - mine[0];
        if (['ar', 'fo', 'th', 'ca'].includes(k) && mine[0] < cx && mine[1] > cx) continue; // рука прижата к телу: её настоящий край на картинке не виден
        out.push({ bg, side, k, cm: ((done[k][1] - done[k][0]) * W - w) * cm })
      }
    }
  }
  return out }'''


async def main():
    with Server() as host:
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=QUIET)
            pages = [await open_app(browser, host.url) for _ in range(PAGES)]
            parts = await asyncio.gather(*[look(page, k) for k, page in enumerate(pages)])
            await browser.close()
    got = [r for part in parts for r in part]
    rms = lambda a: (sum(v * v for v in a) / len(a)) ** .5  # noqa: E731
    for key in ('k', 'bg'):
        rows = defaultdict(list)
        for r in got:
            rows[(r['side'], r['k']) if key == 'k' else (r['bg'],)].append(r)
        for name, a in rows.items():
            ok = [r for r in a if 'lost' not in r]
            print(f"{' '.join(name):22} не нашёл {len(a) - len(ok):2} из {len(a):3}", f"ошибка ширины {rms([r['cm'] for r in ok]):.2f} см, в среднем {sum(r['cm'] for r in ok) / len(ok):+.2f}, 9 из 10 до {sorted(abs(r['cm']) for r in ok)[int(len(ok) * .9)]:.2f}" if ok else '')


async def look(page, k):
    return [r for i in range(k, len(PEOPLE), PAGES) for r in await page.evaluate(LOOK, {'who': PEOPLE[i], 'seed': i + 1, 'W': 750, 'H': 1000})]


asyncio.run(main())
