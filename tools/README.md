# Откуда берётся фигура

Приложение рисует человека само, картинок в нём нет. Здесь лежат скрипты, которые собирают для этого данные. Менять их нужно, только если правишь тело или упражнение.

- `figure/`: упражнения. Поза от начала к концу, снаряды, работающие мышцы, ракурс. `python3 figure/export.py` собирает `prototype/js/model/moves-data.js`.
- `model/`: тело. `python3 model/pack.py` собирает `prototype/js/model/body.js`, потом `node model/sens.js` собирает `fit-data.js`: насколько каждая регулировка меняет каждый размер.
- `model/makehuman/`: исходная сетка тела и её регулировки из [MakeHuman](https://github.com/makehumancommunity/makehuman), коммит `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. Лицензия CC0: использовать можно в любом продукте, указывать автора не обязательно. Оставлены только файлы, которые читает сборка.

## Замер еды по снимку

`food/` проверяет, насколько модель ошибается в еде: 50 тарелок с известным весом, просьба и разбор ответа те же, что в приложении. Нужен вход в Cloudflare и Python с `Pillow`.

```bash
python3 tools/food/pictures.py
node scripts/build.mjs && node tools/food/check.mjs @cf/google/gemma-4-26b-a4b-it
```

Снимки и веса из [Nutrition5k](https://github.com/google-research-datasets/Nutrition5k), Google, лицензия CC BY 4.0. В `dishes.json` взяты 50 тарелок из проверочного списка, продукты легче грамма отброшены.

## Как проверить фигуру

Нужен Python с `numpy`. После любой правки запусти `python3 tests/run.py` и посмотри на упражнение глазами.
