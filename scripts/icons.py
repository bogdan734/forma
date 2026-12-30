# Значки приложения и картинка бота из client/icon.svg: python3 scripts/icons.py
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
SVG = (ROOT / 'client/icon.svg').read_text()
OUT = ROOT / 'client/site/icons'
# имя: размер и какую долю занимает рисунок. Маску телефон обрезает по кругу, поэтому на ней буква меньше
ICONS = {'180': (180, 1), '192': (192, 1), '512': (512, 1), 'mask': (512, .82), 'bot': (640, .86)}


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, (size, part) in ICONS.items():
            page = await browser.new_page(viewport={'width': size, 'height': size})
            await page.set_content(f'<body style="margin:0;background:#0d0e10;display:grid;place-items:center;height:100vh"><div style="width:{part * 100}vw;height:{part * 100}vw">{SVG}</div>')
            await page.screenshot(path=str(OUT / f'{name}.png'))
        await browser.close()

asyncio.run(main())
