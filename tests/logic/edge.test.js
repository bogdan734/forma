// Край тела на снимке: точка от ИИ переезжает на настоящую границу, а без явной границы остаётся на месте
const test = require('node:test'), assert = require('node:assert/strict');
const { Edge } = require('./load.js');
const W = 600, H = 800, M = { top: .05, bot: .95 }, LEFT = 220, RIGHT = 380;
/** Снимок: стена со светом и шумом, тело между LEFT и RIGHT, у левого края внутри тела тень темнее самого края. */
function shot({ wall = [205, 200, 192], skin = [214, 165, 135], shade = [90, 65, 55] } = {}) {
  const d = new Uint8ClampedArray(W * H * 4); let q = 7; const noise = () => { q = q * 16807 % 2147483647; return q / 2147483647 * 8 - 4 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = x >= LEFT && x < RIGHT ? x >= LEFT + 14 && x < LEFT + 24 ? shade : skin : wall; for (let i = 0; i < 3; i++) d[(y * W + x) * 4 + i] = c[i] - y / H * 14 + noise(); d[(y * W + x) * 4 + 3] = 255 }
  return { w: W, h: H, d };
}
const line = (l, r) => ({ wa: [.4, l / W, r / W], hi: [.5, l / W, r / W] }), px = (r, k) => [...r[k]].map(v => Math.round(v * W)), on = (r, k) => { const [a, b] = px(r, k); assert.ok(Math.abs(a - LEFT) <= 1 && Math.abs(b - RIGHT) <= 1, `${k} ${a} ${b}`) };

test('точка встаёт на край тела, а не на тень внутри него', () => { const r = Edge.fit(shot(), M, line(LEFT + 8, RIGHT - 9)); on(r, 'wa'); on(r, 'hi') });
test('снаружи от края тоже находит', () => on(Edge.fit(shot(), M, line(LEFT - 9, RIGHT + 9)), 'wa'));
test('края рядом нет или он слишком бледный: остаётся то, что поставил ИИ', () => {
  const deep = [LEFT + 60, RIGHT - 60], near = [LEFT + 8, RIGHT - 8]; assert.deepEqual(px(Edge.fit(shot(), M, line(...deep)), 'wa'), deep); assert.deepEqual(px(Edge.fit(shot({ skin: [205, 199, 190], shade: [205, 199, 190] }), M, line(...near)), 'hi'), near);
});
test('человек во всю ширину кадра: фона не видно, но край находится', () => on(Edge.fit(shot({ shade: [214, 165, 135] }), M, { ...line(LEFT + 8, RIGHT - 9), sh: [.2, .02, .98] }), 'wa'));
