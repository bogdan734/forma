// Подгонка тела под человека: мерим модель там же, где человека, и двигаем регулировки, пока размеры не совпадут
const Fit = (() => {
  const { sub, dot, unit, cross } = V3, A = 36, DIR = Array.from({ length: A }, (_, i) => [Math.sin(i / A * 2 * Math.PI), Math.cos(i / A * 2 * Math.PI)]), OX = [1, 0, 0], UP = [0, 1, 0], OZ = [0, 0, 1]; let sets = null;
  /** Рёбра туловища, шеи, левой руки и левой ноги. */
  function groups() {
    if (sets) return sets; const { near: { at, to } } = Mesh.open(), arm = Mesh.share(/^(delt|arm|fore|hand|f\d)/), pick = (names, ok = () => true) => { const s = Mesh.share(names), on = v => v < 13380 && s[v] > .5 && ok(v), r = []; for (let v = 0; v < 13380; v++) if (on(v)) for (let i = at[v]; i < at[v + 1]; i++) if (to[i] > v && on(to[i])) r.push(v * 3, to[i] * 3); return r };
    return sets = { body: pick(/^(pelvis|belly|waist|ribs|chest|clav|thigh)/, v => arm[v] < .3), neck: pick(/^(neck|head|chest)/), arm: pick(/^(delt|arm|fore)[12]?L$/), leg: pick(/^(thigh|shin).L$/) };
  }
  /** Срез плоскостью через o поперёк k: ширина вдоль a, глубина вдоль b и обхват натянутой лентой, то есть по касательным со всех сторон. */
  function cut(X, E, o, k, a, b) {
    const s = new Float32Array(A).fill(-9), off = i => (X[i] - o[0]) * k[0] + (X[i + 1] - o[1]) * k[1] + (X[i + 2] - o[2]) * k[2];
    for (let e = 0; e < E.length; e += 2) { const i = E[e], j = E[e + 1], u = off(i), v = off(j); if (u * v > 0 || u === v) continue; const t = u / (u - v), x = X[i] + (X[j] - X[i]) * t - o[0], y = X[i + 1] + (X[j + 1] - X[i + 1]) * t - o[1], z = X[i + 2] + (X[j + 2] - X[i + 2]) * t - o[2], p = x * a[0] + y * a[1] + z * a[2], q = x * b[0] + y * b[1] + z * b[2]; for (let n = 0; n < A; n++) s[n] = Math.max(s[n], p * DIR[n][0] + q * DIR[n][1]) }
    return { w: (s[A / 4] + s[A * 3 / 4]) / 1.8, d: (s[0] + s[A / 2]) / 1.8, g: s.reduce((x, y) => x + y, 0) * 2 * Math.PI / A / 1.8 };
  }
  const widest = a => a.reduce((x, y) => y.g > x.g ? y : x);
  /** Система линейных уравнений методом Гаусса, M симметричная и положительная. */
  function solve(M, v) { const n = v.length; for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) { const k = M[j][i] / M[i][i]; for (let c = i; c < n; c++) M[j][c] -= k * M[i][c]; v[j] -= k * v[i] } } for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) v[i] -= M[i][c] * v[c]; v[i] /= M[i][i] } return v }
  const LIMIT = 1.3;
  return {
    /** Размеры модели в долях роста: w ширина спереди, d глубина сбоку, g обхват. */
    sizes(X) {
      const G = groups(), r = Rig.rest(X), q = r[1], at = y => cut(X, G.body, [0, y, 0], UP, OX, OZ), nk = unit(sub(r.head, r.neck)), limb = (E, a, b, ts) => { const k = unit(sub(b, a)), f = unit(sub(OZ, V3.mul(k, k[2]))), side = cross(k, f); return widest(ts.map(t => cut(X, E, V3.mix(a, b, t), k, side, f))) };
      const n = unit([-q.ud[1], q.ud[0], 0]), out = n[0] < 0 ? V3.mul(n, -1) : n; let far = 0; for (const i of G.arm) { const p = [X[i] - q.sh[0], X[i + 1] - q.sh[1], X[i + 2] - q.sh[2]], t = dot(p, q.ud); if (t > 0 && t < .12) far = Math.max(far, dot(p, out)) }
      return {
        sh: { w: 2 * (r.sw + far) / 1.8 }, ne: cut(X, G.neck, V3.add(r.neck, V3.mul(nk, .030)), nk, OX, cross(OX, nk)), ch: at(r.C[1] - .012), wa: at(r.P[1] + .375 * (r.C[1] - r.P[1])), hi: widest([-.09, -.07, -.05, -.03].map(d => at(r.P[1] + d))),
        ar: limb(G.arm, q.sh, q.el, [.45, .55, .65]), fo: limb(G.arm, q.el, q.wr, [.14, .22, .30]), th: limb(G.leg, q.hip, q.kn, [.28]), ca: limb(G.leg, q.kn, q.an, [.22, .29, .36]),
      };
    },
    /** Регулировки, при которых модель получает размеры want. want: 'wa.w' → [доля роста, насколько верим]. base: мышцы и жир, их подгонка не трогает. */
    dials(sex, want, base) {
      const T = SENS[sex], names = Object.keys(T), keys = SENS.keys.filter(k => want[k]), at = keys.map(k => SENS.keys.indexOf(k)), slope = (n, i) => (q[n] > 0 ? T[n][0][i] : q[n] < 0 ? -T[n][1][i] : (T[n][0][i] - T[n][1][i]) / 2) / 1000, q = Object.fromEntries(names.map(n => [n, 0])); if (!keys.length) return { ...base };
      for (let step = 0; step < 5; step++) {
        const now = this.sizes(Mesh.shape(sex, { ...base, ...q })), miss = keys.map(k => { const [a, b] = k.split('.'); return Math.log(want[k][0] / now[a][b]) }), J = names.map(n => at.map(i => slope(n, i))), w = keys.map(k => want[k][1]);
        // Наименьшие квадраты: размеры ближе к нужным, а регулировки ближе к нулю
        const M = names.map((_, i) => names.map((_, j) => keys.reduce((s, _, k) => s + w[k] * J[i][k] * J[j][k], i === j ? .0012 : 0))), v = names.map((n, i) => keys.reduce((s, _, k) => s + w[k] * J[i][k] * miss[k], -.0012 * q[n])); solve(M, v).forEach((d, i) => { q[names[i]] = clamp(q[names[i]] + d, -LIMIT, LIMIT) });
      }
      return { ...base, ...q };
    },
  };
})();
