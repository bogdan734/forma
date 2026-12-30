// Линии тела по силуэту. Модель в телефоне отделяет человека от фона и находит суставы, а где стоять линиям, решает этот код.
// Обычное место линии: высота в долях роста от макушки, края в долях роста от середины тела
const USUAL = {
  front: { sh: [.21, -.135, .135], wa: [.39, -.085, .085], hi: [.5, -.1, .1], ne: [.15, -.033, .033], ch: [.275, -.095, .095], ar: [.3, .095, .148], fo: [.42, .13, .176], th: [.56, .01, .1], ca: [.79, .03, .094] },
  side: { ch: [.275, -.065, .065], wa: [.39, -.06, .06], hi: [.51, -.068, .068] }, back: { sh: [.21, -.135, .135], wa: [.39, -.085, .085], hi: [.5, -.1, .1] },
};
const Outline = {
  /** Отрезки человека на высоте y: [левый край, правый край] в долях ширины. m: { w, h, d }, d это уверенность модели от 0 до 1. Край между клетками считаем по ней же. */
  row({ w, h, d }, y) {
    const at = clamp(Math.floor(y * h), 0, h - 1) * w, x = []; let was = 0;
    for (let i = 0; i <= w; i++) { const v = i < w ? d[at + i] : 0; if (v >= .5 !== was >= .5) x.push(clamp((i - .5 + (.5 - was) / (v - was)) / w, 0, 1)); was = v }
    return x.flatMap((a, i) => i % 2 ? [] : [[a, x[i + 1]]]);
  },
  /** Где проходит кость на высоте y: ломаная через суставы. Выше и ниже неё null. */
  bone(p, y) { for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i]; if ((y - b) * (y - d) <= 0) return b === d ? a : a + (c - a) * (y - b) / (d - b) } return null },
  /** Макушка, пол и линии: код → [высота, левый край, правый край], всё в долях снимка. J: пары суставов. Чего не видно отдельно от рук, того нет. null: человек не весь в кадре. */
  lines(m, J, side) {
    const mid = p => [0, 1].map(i => (p[0][i] + p[1][i]) / 2), trunk = ['mo', 'sh', 'hip', 'kn'].map(k => mid(J[k])), has = r => Outline.row(m, (r + .5) / m.h).some(([a, b]) => b - a > .01);
    let t = Math.round((trunk[1][1] + trunk[2][1]) / 2 * m.h), b = t; if (t < 1 || t >= m.h || !has(t)) return null; while (t && has(t - 1)) t--; while (b < m.h - 1 && has(b + 1)) b++; if (!t || b === m.h - 1) return null;
    const top = t / m.h, bot = (b + 1) / m.h, tall = bot - top, step = 1 / m.h, usual = USUAL[side], at = k => top + usual[k][0] * tall;
    // Модель видит костяшки, а пальцы ниже: ладонь на бедре не должна стать тазом
    const arms = [1, 0].map(i => [J.sh, J.el, J.wr, J.fi].map(p => p[i]).concat([[0, 1].map(k => J.fi[i][k] + 1.2 * (J.fi[i][k] - J.wr[i][k]))])), legs = [1, 0].map(i => [J.hip, J.kn, J.an].map(p => p[i]));
    /** Отрезок вокруг кости p, в котором нет костей not: иначе рука слилась с телом или нога с ногой. */
    const on = (y, p, not) => { const inside = (q, r) => { const x = Outline.bone(q, y); return x !== null && r[0] <= x && x <= r[1] }, r = Outline.row(m, y).find(r => inside(p, r)); return r && !not.some(q => inside(q, r)) ? [y, ...r] : null };
    const seek = (y, down, up, f) => { for (let v = 0; v <= Math.max(down, up) * tall; v += step) { const r = v <= down * tall && f(y + v) || v <= up * tall && f(y - v); if (r) return r } return null };
    const most = (from, to, f, k = 1) => { let r = null; for (let y = from; y <= to; y += step) { const v = f(y); if (v && (!r || k * (v[2] - v[1] - r[2] + r[1]) > 0)) r = v } return r };
    const body = (k, down, up) => seek(at(k), down, up, y => on(y, trunk, side === 'side' ? [] : arms)), limb = f => f(0) || f(1), arm = i => y => on(y, arms[i], [trunk]), leg = i => y => on(y, legs[i], [legs[1 - i]]);
    const all = {
      sh: () => on(at('sh'), trunk, []), ch: () => body('ch', .06, 0), wa: () => body('wa', .03, .03), hi: () => body('hi', .03, .03), ne: () => most(trunk[0][1], trunk[1][1], y => on(y, trunk, []), -1),
      ar: () => limb(i => seek(at('ar'), .04, 0, arm(i))), fo: () => limb(i => most(arms[i][1][1] + .02 * tall, (arms[i][1][1] + arms[i][2][1]) / 2, arm(i))),
      th: () => limb(i => seek(at('th'), .08, 0, leg(i))), ca: () => limb(i => most(legs[i][1][1] + .03 * tall, legs[i][2][1] - .05 * tall, leg(i))),
    };
    return { top, bot, lines: Object.fromEntries(Object.keys(usual).map(k => [k, all[k]()]).filter(([, v]) => v)) };
  },
};
