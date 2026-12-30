// Линии тела по силуэту: модель в телефоне даёт пятно человека и суставы, а куда встать линиям, решает код
const test = require('node:test'), assert = require('node:assert/strict');
const { Outline, Shape } = require('./load.js');
const W = 300, H = 400, TOP = .1, TALL = .8, at = v => TOP + v * TALL;
// Человек из прямоугольников: [от, до, отрезки от середины кадра]. Высоты в долях роста, ширина в долях кадра
const LEGS = [[-.1, -.02], [.02, .1]], ARMS = [[-.2, -.15], [.15, .2]], REST = [[.52, .58, LEGS], [.58, .7, [[-.09, -.03], [.03, .09]]], [.7, .8, [[-.1, -.02], [.02, .1]]], [.8, 1, [[-.07, -.04], [.04, .07]]]];
const MAN = (joined = .26) => [[0, .13, [[-.05, .05]]], [.13, .17, [[-.035, .035]]], [.17, joined, [[-.2, .2]]], [joined, .45, [[-.11, .11], ...ARMS]], [.45, .5, [[-.12, .12], ...ARMS]], [.5, .52, [[-.12, .12]]], ...REST];
const J = { mo: [[.48, at(.1)], [.52, at(.1)]], sh: [[.34, at(.19)], [.66, at(.19)]], el: [[.325, at(.34)], [.675, at(.34)]], wr: [[.325, at(.46)], [.675, at(.46)]], fi: [[.325, at(.5)], [.675, at(.5)]], hip: [[.44, at(.5)], [.56, at(.5)]], kn: [[.44, at(.72)], [.56, at(.72)]], an: [[.445, at(.95)], [.555, at(.95)]] };
function mask(rows, top = TOP) {
  const d = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { const v = ((y + .5) / H - top) / TALL, r = rows.find(([a, b]) => v >= a && v < b); if (r) for (let x = 0; x < W; x++) if (r[2].some(([a, b]) => (x + .5) / W - .5 >= a && (x + .5) / W - .5 < b)) d[y * W + x] = 1 }
  return { w: W, h: H, d };
}
const near = (a, b, d = .0035) => assert.ok(Math.abs(a - b) <= d, `${a} вместо ${b}`), line = (r, k, a, b) => { assert.ok(r.lines[k], k + ' не нашлась'); near(r.lines[k][1], .5 + a); near(r.lines[k][2], .5 + b) };

test('макушка, пол и края тела стоят там, где кончается силуэт', () => {
  const r = Outline.lines(mask(MAN()), J, 'front'); near(r.top, .1); near(r.bot, .9);
  line(r, 'sh', -.2, .2); line(r, 'wa', -.11, .11); line(r, 'hi', -.12, .12); line(r, 'ch', -.11, .11); near(r.lines.wa[0], at(.39));
  line(r, 'ne', -.035, .035); line(r, 'ar', .15, .2); line(r, 'fo', .15, .2); line(r, 'th', .02, .1); line(r, 'ca', .02, .1); near(r.lines.ca[0], at(.75), .05 * TALL);
});
test('рука слилась с грудью: линия опускается под подмышку, но не ниже', () => { const r = Outline.lines(mask(MAN(.3)), J, 'front'); line(r, 'ch', -.11, .11); near(r.lines.ch[0], at(.3), .01) });
test('руки прижаты: туловище от рук не отделить, этих линий нет, остальные на месте', () => { const r = Outline.lines(mask(MAN(.52)), J, 'front'); assert.deepEqual(Object.keys(r.lines).sort(), ['ca', 'ne', 'sh', 'th']); line(r, 'sh', -.2, .2) });
test('ладонь лежит на бедре: запястье выше, но таз с ладонью не путаем', () => { const rows = MAN().map(r => r[0] === .45 ? [.45, .5, [[-.2, .2]]] : r[0] === .5 ? [.5, .58, [[-.2, .2]]] : r[0] === .52 ? [.52, .58, [[-.2, .2]]] : r); assert.equal(Outline.lines(mask(rows), J, 'front').lines.hi, undefined) });
test('фигура не вся в кадре: линий нет', () => { assert.equal(Outline.lines(mask(MAN(), -.05), J, 'front'), null); assert.equal(Outline.lines(mask(MAN(), .3), J, 'front'), null); assert.equal(Outline.lines({ w: W, h: H, d: new Float32Array(W * H) }, J, 'front'), null) });
test('пятно в стороне не сдвигает макушку', () => { const m = mask(MAN()); for (let y = 4; y < 9; y++) for (let x = 40; x < 60; x++) m.d[y * W + x] = 1; near(Outline.lines(m, J, 'front').top, .1) });
test('сбоку и со спины только свои линии', () => {
  const side = Outline.lines(mask([[0, .16, [[-.05, .05]]], [.16, .55, [[-.08, .07]]], [.55, 1, [[-.05, .05]]]]), { ...J, sh: [[.5, at(.19)], [.5, at(.19)]], hip: [[.5, at(.5)], [.5, at(.5)]], el: [[.5, at(.34)], [.5, at(.34)]], wr: [[.5, at(.46)], [.5, at(.46)]] }, 'side');
  assert.deepEqual(Object.keys(side.lines).sort(), Object.keys(Shape.LINES.side).sort()); line(side, 'wa', -.08, .07); assert.deepEqual(Object.keys(Outline.lines(mask(MAN()), J, 'back').lines).sort(), Object.keys(Shape.LINES.back).sort());
});
test('край между клетками берём по уверенности модели', () => { const d = new Float32Array(10); d.set([0, 0, .2, 1, 1, 1, .7, 0, 0, 0]); const [[a, b]] = Outline.row({ w: 10, h: 1, d }, .5); near(a, .2875, 1e-6); near(b, (6.5 + .2 / .7) / 10, 1e-6) });
