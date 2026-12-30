// Сетка тела: распаковка, регулировки под человека, сглаживание
const Mesh = (() => {
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), u16 = s => new Uint16Array(bytes(s).buffer), i16 = s => new Int16Array(bytes(s).buffer), N = 13524;
  let B = null, soft = null, plain = null;
  /** Соседи каждой вершины одним списком: с A[v] по A[v + 1]. */
  function around(n, quads) {
    const S = Array.from({ length: n }, () => []); for (let i = 0; i < quads.length; i += 4) for (let k = 0; k < 4; k++) { const a = quads[i + k], b = quads[i + (k + 1) % 4]; if (!S[a].includes(b)) S[a].push(b); if (!S[b].includes(a)) S[b].push(a) }
    const at = new Uint32Array(n + 1), to = []; S.forEach((s, v) => { at[v] = to.length; to.push(...s) }); at[n] = to.length; return { at, to: Uint16Array.from(to) };
  }
  return {
    N, around,
    open() {
      if (B) return B; const D = BODY, T = {}; for (const [k, [i, d]] of Object.entries(D.T)) T[k] = [u16(i), i16(d)];
      const quads = u16(D.quads); return B = { quads, near: around(N, quads), base: { m: i16(D.m), f: i16(D.f) }, T, wi: bytes(D.wi), ww: bytes(D.ww), J: Object.fromEntries(D.joints.map((n, i) => [n, N + i])), bones: Object.fromEntries(D.bones.map((n, i) => [n, i])), mus: Object.fromEntries(Object.entries(D.mus).map(([k, [i, d]]) => [k, [u16(i), new Int8Array(bytes(d).buffer)]])) };
    },
    /** Доля веса каждой вершины у костей, чьё имя подходит. */
    share(names) { const { bones, wi, ww } = this.open(), on = new Uint8Array(Object.keys(bones).length), r = new Float32Array(N); for (const n in bones) if (names.test(n)) on[bones[n]] = 1; for (let v = 0; v < N; v++) { for (let k = v * 4; k < v * 4 + 4; k++) if (on[wi[k]]) r[v] += ww[k] / 255 } return r },
    /** Где рельеф усиливать нельзя: голова, кисти, стопы и места с очень мелкой сеткой. */
    fine() { const s = this.share(/^(head|hand|f\d|foot|toes)/), { near: { at, to }, base: { m } } = this.open(); for (let v = 0; v < N; v++) { let e = 0; for (let i = at[v]; i < at[v + 1]; i++) e += Math.hypot(m[v * 3] - m[to[i] * 3], m[v * 3 + 1] - m[to[i] * 3 + 1], m[v * 3 + 2] - m[to[i] * 3 + 2]) / (at[v + 1] - at[v]); s[v] = clamp(Math.max(s[v] * 4, 2 - e / 14), 0, 1) } return s },
    /** Тело человека в исходной позе, метры, рост всегда 1,8. q.mus и q.fat от 0 до 1, relief от 0 до 1, остальное от −1 до 1. */
    shape(sex, { mus = .5, fat = .5, relief = 0, ...dials }) {
      const { base, T, near } = this.open(), X = Float32Array.from(base[sex], v => v / 2000), add = (key, k) => { if (k < 1e-4 || !T[key]) return; const [at, d] = T[key]; for (let j = 0; j < at.length; j++) for (let c = 0; c < 3; c++) X[at[j] * 3 + c] += d[j * 3 + c] * 1e-4 * k };
      const mix = v => ({ '-': Math.max(0, 1 - 2 * v), 0: 1 - Math.abs(2 * v - 1), '+': Math.max(0, 2 * v - 1) }), m = mix(mus), f = mix(fat); for (const a in m) for (const b in f) add(`${sex}.${a}${b}`, m[a] * f[b]);
      for (const [k, v] of Object.entries(dials)) add(k + (v < 0 ? '-' : '+'), Math.abs(v));
      let lo = 9, hi = -9; for (let i = 1; i < N * 3; i += 3) { lo = Math.min(lo, X[i]); hi = Math.max(hi, X[i]) } const s = 1.8 / (hi - lo); for (let i = 0; i < X.length; i++) X[i] = i % 3 === 1 ? (X[i] - lo) * s : X[i] * s;
      // Рельеф: всё, что выступает над сглаженным телом, выступает сильнее. 
      if (relief) { soft ||= this.fine(); const A = this.smooth(X.subarray(0, N * 3), near, 2), S = this.smooth(A, near, 8); for (let v = 0; v < N; v++) { const k = relief * .9 * (1 - soft[v]); for (let i = v * 3; i < v * 3 + 3; i++) X[i] += (A[i] - S[i]) * k } } return X;
    },
    /** Место каждой вершины на спортивной фигуре: по нему ложатся границы мышц. Последнее число: насколько вершина смотрит вперёд. */
    canon() { if (plain) return plain; const X = this.shape('m', { mus: 1, fat: .3, tone: 1, lats: .5, pecs: .4, biceps: .5, delt: .5, quad: .5, calfm: .5 }).slice(0, N * 3), n = this.normals(X, this.open().quads, N); return plain = [X, Int8Array.from({ length: N }, (_, v) => n[v * 3 + 2] * 127)] },
    /** Подсветка мышц: сила 0..1 по мышцам → на вершину сила и расстояние до края, по байту. */
    glow(hi) { const I = new Int8Array(N), F = new Int8Array(N).fill(-127), { mus } = this.open(); for (const [k, v] of Object.entries(hi)) { if (!(v > .02) || !mus[k]) continue; const [at, d] = mus[k]; for (let j = 0; j < at.length; j++) { const i = at[j]; if (d[j] > F[i]) { F[i] = d[j]; I[i] = Math.round(Math.min(1, v) * 127) } } } return [I, F] },
    /** Разбить каждую клетку на четыре. Возвращает новые клетки и пересчёт любых чисел на вершинах: round со скруглением, иначе ровно. */
    split(quads, n) {
      const key = new Map(), E = [], F = quads.length / 4, fe = new Uint32Array(quads.length), deg = new Uint8Array(n); for (let i = 0; i < quads.length; i++) { const f = i >> 2, a = quads[i], b = quads[(f << 2) + (i + 1 & 3)], k = a < b ? a * 65536 + b : b * 65536 + a; let e = key.get(k); if (e === undefined) { key.set(k, e = E.length); E.push([a, b, f, -1]) } else E[e][3] = f; fe[i] = e; deg[a]++ }
      const m = E.length, out = new Uint32Array(F * 16), edge = new Uint8Array(n); for (const [a, b, , g] of E) if (g < 0) edge[a] = edge[b] = 1; for (let f = 0; f < F; f++) for (let j = 0; j < 4; j++) out.set([quads[f * 4 + j], n + fe[f * 4 + j], n + m + f, n + fe[f * 4 + (j + 3 & 3)]], f * 16 + j * 4);
      return { quads: out, n: n + m + F, take(X, d, round) {
        const Y = new Float32Array((n + m + F) * d), S = new Float32Array(n * d); Y.set(X.subarray ? X.subarray(0, n * d) : X.slice(0, n * d));
        for (let f = 0; f < F; f++) for (let c = 0; c < d; c++) { let s = 0; for (let j = 0; j < 4; j++) s += X[quads[f * 4 + j] * d + c]; Y[(n + m + f) * d + c] = s / 4; if (round) for (let j = 0; j < 4; j++) S[quads[f * 4 + j] * d + c] += s / 4 }
        const R = round && new Float32Array(n * d), cnt = round && new Uint8Array(n); E.forEach(([a, b, f, g], e) => { for (let c = 0; c < d; c++) { const u = (X[a * d + c] + X[b * d + c]) / 2; Y[(n + e) * d + c] = round && g >= 0 ? (u * 2 + Y[(n + m + f) * d + c] + Y[(n + m + g) * d + c]) / 4 : u; if (round && (g < 0 || !edge[a])) R[a * d + c] += u; if (round && (g < 0 || !edge[b])) R[b * d + c] += u } if (round) { if (g < 0 || !edge[a]) cnt[a]++; if (g < 0 || !edge[b]) cnt[b]++ } });
        if (round) for (let v = 0; v < n; v++) { const k = deg[v]; if (!k) continue; for (let c = 0; c < d; c++) { const o = v * d + c, r = R[o] / (cnt[v] || 1); Y[o] = edge[v] ? X[o] / 2 + r / 2 : (S[o] / k + 2 * r + (k - 3) * X[o]) / k } } return Y;
      } };
    },
    /** Сгладить n раз. keep: доля исходной вершины там, где сглаживать нельзя. */
    smooth(X, near, n, k = .5, keep) {
      let a = Float32Array.from(X), b = new Float32Array(X.length); const { at, to } = near, V = at.length - 1;
      for (; n--; [a, b] = [b, a]) for (let v = 0; v < V; v++) { let x = 0, y = 0, z = 0; const e = at[v + 1], c = e - at[v]; for (let i = at[v]; i < e; i++) { const o = to[i] * 3; x += a[o]; y += a[o + 1]; z += a[o + 2] } const o = v * 3, w = c ? k * (keep ? 1 - keep[v] : 1) : 0, q = c ? w / c : 0; b[o] = a[o] * (1 - w) + x * q; b[o + 1] = a[o + 1] * (1 - w) + y * q; b[o + 2] = a[o + 2] * (1 - w) + z * q }
      return a;
    },
    normals(X, quads, n = X.length / 3) {
      const M = new Float32Array(n * 3); for (let i = 0; i < quads.length; i += 4) { const a = quads[i] * 3, b = quads[i + 1] * 3, c = quads[i + 2] * 3, d = quads[i + 3] * 3, ux = X[c] - X[a], uy = X[c + 1] - X[a + 1], uz = X[c + 2] - X[a + 2], vx = X[d] - X[b], vy = X[d + 1] - X[b + 1], vz = X[d + 2] - X[b + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const o of [a, b, c, d]) { M[o] += nx; M[o + 1] += ny; M[o + 2] += nz } }
      for (let o = 0; o < M.length; o += 3) { const l = 1 / (Math.hypot(M[o], M[o + 1], M[o + 2]) || 1); M[o] *= l; M[o + 1] *= l; M[o + 2] *= l } return M;
    },
  };
})();
