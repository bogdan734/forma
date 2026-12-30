"""Скачать 50 снимков тарелок (21 МБ) и сжать их так же, как приложение перед отправкой. Нужен Pillow."""
import io
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
KEEP = HERE.parent.parent / 'build' / 'food'
FROM = 'https://storage.googleapis.com/nutrition5k_dataset/nutrition5k_dataset/imagery/realsense_overhead/{}/rgb.png'


def fetch(dish):
    to = KEEP / f'{dish}.jpg'
    if not to.exists():
        raw = urllib.request.urlopen(FROM.format(dish), timeout=60).read()
        Image.open(io.BytesIO(raw)).convert('RGB').save(to, quality=82)


KEEP.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(8) as pool:
    list(pool.map(fetch, [d['id'] for d in json.loads((HERE / 'dishes.json').read_text())]))
