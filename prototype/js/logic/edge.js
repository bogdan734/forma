// Край тела на снимке. ИИ показывает место примерно, а точка встаёт туда, где рядом фон сменяется телом
const Edge = {
  SLOPES: [-1, -.6, -.3, 0, .3, .6, 1],
  /** Уточнить края линий. px: { w, h, d } с пикселями RGBA, m: макушка и пол, lines: код → [высота, левый край, правый край], всё в долях снимка. */
  fit(px, m, lines) {
    const { w, h } = px, F = CFG.figure.edge, all = Object.values(lines); if (!all.length) return {};
    const tall = (m.bot - m.top) * h, mid = avg(all.map(l => (l[1] + l[2]) / 2)) * w, half = Math.max(...all.map(l => Math.max(mid - l[1] * w, l[2] * w - mid))) + F.away * tall, cell = Math.max(4, Math.round(tall / 80));
    return Object.fromEntries(Object.entries(lines).map(([k, [y, ...x]]) => {
      const back = [...Edge.back(px, y * h, 0, mid - half, cell), ...Edge.back(px, y * h, mid + half, w, cell)];
      return [k, x.map((v, i) => (Edge.near(px, v * w, y * h, F.reach * tall, i ? 1 : -1, back) ?? v * w) / w)];
    }));
  },
  /** Цвета фона у строки y между столбцами a и b, где человека уже нет: средние по клеткам. */
  back({ w, h, d }, y, a, b, cell) {
    const out = [];
    for (let r = -2; r <= 2; r++) for (let x = Math.max(0, Math.round(a)); x + cell <= Math.min(w, b); x += cell) {
      const s = [0, 0, 0]; let n = 0; for (let i = 0; i < cell; i += 2) for (let j = 0; j < cell; j += 2, n++) { const at = (clamp(Math.round(y) + r * cell + i, 0, h - 1) * w + x + j) * 4; for (let c = 0; c < 3; c++) s[c] += d[at + c] }
      out.push(s.map(v => v / n));
    }
    return out;
  },
  /** Край не дальше r от x вдоль строки y. side: -1 левый, 1 правый. null: явного края рядом нет. */
  near({ w, h, d }, x, y, r, side, back) {
    const F = CFG.figure.edge, q = Math.max(2, Math.round(r / 5)), R = Math.max(2, Math.round(r / 4)), rows = []; let top = { v: 0, x: null };
    // Суммы цвета по строке: средний цвет слева и справа от точки считается одним вычитанием
    for (let dy = -R; dy <= R; dy++) { const s = new Float32Array((w + 1) * 3), at = clamp(Math.round(y) + dy, 0, h - 1) * w * 4; for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) s[(i + 1) * 3 + c] = s[i * 3 + c] + d[at + i * 4 + c]; rows.push(s) }
    const like = v => Math.exp(-Math.min(...back.map(b => (v[0] - b[0]) ** 2 + (v[1] - b[1]) ** 2 + (v[2] - b[2]) ** 2)) / F.same ** 2);
    for (let c = Math.ceil(x - r); c <= x + r; c++) for (const k of Edge.SLOPES) {
      const L = [0, 0, 0], P = [0, 0, 0]; let n = 0;
      rows.forEach((s, i) => { const at = Math.round(c + k * (i - R)); if (at < q || at + q > w) return; n++; for (let j = 0; j < 3; j++) { L[j] += (s[at * 3 + j] - s[(at - q) * 3 + j]) / q; P[j] += (s[(at + q) * 3 + j] - s[at * 3 + j]) / q } });
      if (n <= R) continue; const l = L.map(v => v / n), p = P.map(v => v / n), step = Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]); if (step < F.min) continue;
      // Снаружи должен быть цвет фона, изнутри нет: так тень на теле и дверь за спиной не сойдут за край
      const [out, inn] = side < 0 ? [l, p] : [p, l], v = step * Math.exp(-(((c - x) / (r * F.near)) ** 2) / 2) * (1 - F.trust + F.trust * like(out)) * (1 - F.trust * like(inn)); if (v > top.v) top = { v, x: c };
    }
    return top.x;
  },
};
