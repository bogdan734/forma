// Одежда и волосы: берём участок тела, разглаживаем, отодвигаем от кожи. Садится на любую фигуру
const Wear = (() => {
  const { add, sub, mul, dot, len } = V3, lerp = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
  const oval = (x, y, a, b) => (Math.hypot(x / a, y / b) - 1) * Math.min(a, b), limb = (p, q, a, d) => dot(sub(p, q[a]), q[d]);
  // Линия волос сбоку: [глубина, высота] от середины головы
  const HAIR = [[-.10, -.022], [-.05, -.020], [-.037, .020], [-.028, .050], [.006, .052], [.013, .016], [.026, .026], [.040, .076], [.060, .097], [.085, .109], [.105, .112]], line = (L, z) => { const i = L.findIndex(p => z < p[0]); if (i < 1) return L.at(i)[1]; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) };
  // cut: сколько метров от точки p исходной позы до кромки, внутри плюс. r: суставы, a: насколько точка принадлежит руке.
  // base: насколько сгладить само тело под тканью, taut: сколько раз натянуть ткань над впадинами, gap: просвет до кожи, loose: добавка к просвету, thin: ближе не прижимать
  const KIND = {
    shorts: { kind: 1, bones: /^(pelvis|belly|waist|thigh)/, base: 6, taut: 5, gap: .005, cut: (p, r) => Math.min(1.035 - p[1], .235 - limb(p, r[p[0] > 0 ? 1 : -1], 'hip', 'td')), loose: p => .004 + .013 * step(.95, .74, p[1]) },
    tights: { kind: 1, bones: /^(pelvis|belly|waist|thigh)/, base: 4, taut: 2, gap: .004, cut: (p, r) => Math.min(1.050 - p[1], .190 - limb(p, r[p[0] > 0 ? 1 : -1], 'hip', 'td')), loose: () => 0 },
    top: { kind: 1, bones: /^(chest|ribs|waist|clav|delt|arm1|neck)/, base: 10, taut: 5, gap: .004, hang: () => .9, loose: () => .001,
      cut(p, r) { const x = Math.abs(p[0]), y = p[1] - r.C[1], s = r[p[0] > 0 ? 1 : -1], q = sub(p, s.sh); return Math.min(y + .088, oval(x, Math.min(y - .180, 0), .066, p[2] - r.C[2] > 0 ? .108 : .108 + .032 * step(0, -.07, p[2] - r.C[2])), len(sub(q, mul(s.ud, clamp(dot(q, s.ud), 0, .5)))) - .080) } },
    shirt: { kind: 4, bones: /^(pelvis|belly|waist|ribs|chest|neck|clav|delt|arm|thigh1)/, base: 5, taut: 6, gap: .005, hang: sx => .15 + .07 * sx * sx, loose: (p, r) => { const s = r[p[0] > 0 ? 1 : -1]; return .001 + .006 * step(.06, .15, limb(p, s, 'sh', 'ud')) },
      // Ворот: спереди до ямки между ключицами, сзади под седьмым позвонком, сбоку на трапеции
      cut(p, r, a) { const x = p[0], z = p[2] - r.neck[2] - .004, R = Math.hypot(x, z), c = z / (R || 1), y = r.neck[1] - .0365 - .021 * c - .0205 * (2 * c * c - 1); return Math.min(p[1] - .905, R > .16 || p[1] < r.neck[1] - .15 ? 1 : lerp(R - .079, y - p[1], step(.35, .85, Math.abs(c))), a > .5 ? .150 - limb(p, r[x > 0 ? 1 : -1], 'sh', 'ud') : 1) } },
    sock: { kind: 2, bones: /^(foot|shin2)/, base: 2, taut: 0, gap: .003, loose: () => 0, cut: (p, r) => Math.min(.122 - p[1], .2) },
    // Волосы у кромки сходят на нет, вокруг уха вырез
    hair: { kind: 5, bones: /^(head|neck)/, base: 3, taut: 0, gap: .001, thin: .0008, loose(p, r) { return .005 * step(0, .035, this.cut(p, r)) }, cut(p, r) { const y = p[1] - r.head[1]; return Math.min((y - line(HAIR, p[2] - r.head[2])) * .7, Math.max(.079 - Math.abs(p[0]), y - .046)) } },
  };
  const ARM = /^(delt|arm|fore|hand|f\d)/, base = {}; // участок каждой вещи одинаков для всех фигур одного пола
  /** Запас до кромки вдоль самой ткани: делим на то, как быстро он растёт между соседями. Тогда кант футболки везде одной ширины. */
  const along = (cut, P, { at, to }) => {
    const grow = cut.map((c, i) => { let g = 0; for (let k = at[i]; k < at[i + 1]; k++) { const j = to[k]; if (Math.abs(cut[j]) < .5 && Math.abs(c) < .5) g = Math.max(g, Math.abs(cut[j] - c) / (len(sub(P[j], P[i])) + 1e-6)) } return clamp(g, .35, 1.4) });
    let g = grow; for (let n = 0; n < 3; n++) g = g.map((v, i) => { let s = v; for (let k = at[i]; k < at[i + 1]; k++) s += g[to[k]]; return s / (at[i + 1] - at[i] + 1) }); return cut.map((c, i) => c / g[i]);
  };
  function area(name, sex) {
    const k = name + sex; if (base[k]) return base[k]; const { quads } = Mesh.open(), W = KIND[name], X = Mesh.shape(sex, {}), r = Rig.rest(X), on = Mesh.share(W.bones), arm = Mesh.share(ARM), map = new Int32Array(Mesh.N).fill(-1), ids = [], cut = [], pt = v => [X[v * 3], X[v * 3 + 1], X[v * 3 + 2]], c = new Float32Array(Mesh.N); for (let v = 0; v < Mesh.N; v++) c[v] = on[v] > .5 && v < 13380 ? W.cut(pt(v), r, arm[v]) : -9;
    const q = []; for (let i = 0; i < quads.length; i += 4) { const a = quads.subarray(i, i + 4); if (a.every(v => c[v] > -.03) && a.some(v => c[v] > 0)) { for (const v of a) if (map[v] < 0) { map[v] = ids.length; ids.push(v); cut.push(c[v]) } q.push(...a.map(v => map[v])) } }
    const Q = Uint16Array.from(q), near = Mesh.around(ids.length, Q); return base[k] = { ids: Uint16Array.from(ids), quads: Q, cut: name === 'shirt' ? along(cut, ids.map(pt), near) : cut, near, arm: ids.map(v => arm[v]), loose: ids.map(v => W.loose(pt(v), r)) };
  }
  // Кроссовок: сечения от пятки к носку [вдоль стопы, сдвиг наружу, половина ширины, высота верха], метры от лодыжки и от пола
  const SHOE = [[-.0790, .004, .001, .046], [-.0775, .004, .013, .058], [-.073, .004, .023, .074], [-.064, .005, .0325, .090], [-.045, .005, .0385, .097], [-.015, .006, .0415, .092], [.015, .007, .0435, .096], [.040, .008, .046, .109], [.065, .009, .0485, .103], [.090, .009, .0515, .086], [.115, .008, .0540, .073], [.140, .006, .0545, .064], [.165, .003, .0525, .058], [.185, -.001, .0475, .053], [.199, -.005, .0405, .049], [.208, -.007, .0307, .045], [.214, -.008, .0200, .041], [.2172, -.009, .0105, .038], [.2180, -.009, .001, .036]];
  const RIM = [[0, 0], [.55, 0], [.86, 0], [.98, .005], [1, .014], [1, .026], [.955, .0275], [.965, .20], [.925, .50], [.78, .76], [.48, .94], [.16, 1]], M = RIM.length * 2 - 2; // первые семь точек сечения: подошва, в метрах; дальше верх, в долях высоты
  /** Кроссовок на ногу: сетка в исходной позе и доля носка для каждой вершины. */
  function shoe(X, q, s) {
    const { bones, wi } = Mesh.open(), f = bones[s > 0 ? 'footL' : 'footR'], t = bones[s > 0 ? 'toesL' : 'toesR']; let lo = 9, hi = -9; for (let v = 0; v < 13380; v++) if (wi[v * 4] === f || wi[v * 4] === t) { const z = X[v * 3 + 2]; lo = Math.min(lo, z); hi = Math.max(hi, z) } const k = (hi - lo + .017) / .296, P = [], tip = [], st = [];
    for (const [z, dx, w, h] of SHOE) { const zz = lo - .0085 + (z + .0785) * k, half = RIM.map(([x, y], i) => [x * w, i < 7 ? y : .0275 + (h - .0275) * y]); [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].forEach(([x, y], i) => { P.push(q.an[0] + s * (dx + x), y - .014, zz); tip.push(step(q.ball[2] - .02, q.ball[2] + .03, zz)); const sole = i < 6 || i > M - 6; st.push(sole ? 105 : 0, 127, sole ? 60 : 22, sole ? 30 : 50) }) }
    const quads = [], quad = (a, b, c, d) => s > 0 ? quads.push(a, b, c, d) : quads.push(a, d, c, b); for (let j = 0; j < SHOE.length - 1; j++) for (let i = 0; i < M; i++) quad(j * M + i, j * M + (i + 1) % M, (j + 1) * M + (i + 1) % M, (j + 1) * M + i);
    // Шнурки: шесть полосок поперёк подъёма
    for (const j of [7, 8, 9]) for (const u of [.15, .65]) { const o = P.length / 3, on = [8, 9, 10, 11, 12, 13, 14]; for (const i of on) for (const e of [-1, 1]) { const t = clamp(u + e * .11, 0, 1); for (let c = 0; c < 3; c++) P.push(P[(j * M + i) * 3 + c] * (1 - t) + P[((j + 1) * M + i) * 3 + c] * t + (c === 1 ? .0022 : 0)); tip.push(0); st.push(0, 127, 88, 40) } for (let i = 0; i < on.length - 1; i++) quad(o + i * 2, o + i * 2 + 2, o + i * 2 + 3, o + i * 2 + 1) }
    return { P: Float32Array.from(P), tip, st, quads, kind: 3, bones: ['foot', 'toes'].map(n => n + (s > 0 ? 'L' : 'R')) };
  }
  /** Пучок волос на затылке: шар, привязанный к голове. */
  function bun(r) { const P = [], st = [], quads = [], A = 14, B = 9, c = add(r.head, [0, .092, -.112]); for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++) { const f = (j / B - .5) * Math.PI, a = i / A * 2 * Math.PI; P.push(c[0] + .040 * Math.cos(f) * Math.cos(a), c[1] + .038 * Math.sin(f), c[2] + .036 * Math.cos(f) * Math.sin(a)); st.push(0, 127, 0, 0); if (j < B) quads.push(j * A + i, (j + 1) * A + i, (j + 1) * A + (i + 1) % A, j * A + (i + 1) % A) } return { P: Float32Array.from(P), tip: P.map(() => 0), st, quads, kind: 5, bones: ['head', 'head'] } }
  return {
    KIND, area, shoe, bun,
    /** Вещь на фигуре X в исходной позе. Ткань это плёнка: над выпуклым лежит на теле, впадины перекрывает. */
    make(name, sex, X) {
      const W = KIND[name], A = area(name, sex), thin = W.thin || .003, m = A.ids.length, B = new Float32Array(m * 3); A.ids.forEach((v, i) => { for (let c = 0; c < 3; c++) B[i * 3 + c] = X[v * 3 + c] });
      const O = Mesh.smooth(B, A.near, W.base), Q = Mesh.normals(Mesh.smooth(B, A.near, 16), A.quads), up = (T, o) => (T[o] - O[o]) * Q[o] + (T[o + 1] - O[o + 1]) * Q[o + 1] + (T[o + 2] - O[o + 2]) * Q[o + 2], low = Float32Array.from(A.loose, (v, i) => Math.max(W.gap + v, thin + .0005 + up(B, i * 3))), h = low.slice(), S = new Float32Array(m * 3), lay = () => { for (let i = 0; i < m * 3; i++) S[i] = O[i] + Q[i] * h[i / 3 | 0] }; lay();
      for (let k = 0; k < W.taut; k++) { const T = Mesh.smooth(S, A.near, 12); for (let i = 0; i < m; i++) h[i] = clamp(up(T, i * 3), low[i], .05); lay() }
      const C = Mesh.smooth(W.hang ? Drape.hang(S, B, A, W.hang) : S, A.near, 1), M = Mesh.normals(B, A.quads); // ткань нигде не уходит под кожу
      for (let i = 0; i < m * 3; i += 3) { const d = (C[i] - B[i]) * M[i] + (C[i + 1] - B[i + 1]) * M[i + 1] + (C[i + 2] - B[i + 2]) * M[i + 2]; if (d < thin) for (let c = 0; c < 3; c++) C[i + c] += M[i + c] * (thin - d) } return C;
    },
  };
})();
