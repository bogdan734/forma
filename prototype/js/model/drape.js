// Как висит майка: от груди и лопаток вниз, впадины спины и талии перекрывает, к телу подогнана
const Drape = (() => {
  const A = 72, Y0 = .82, DY = .01, H = 68, TOP = 54, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, C = Array.from({ length: A }, (_, i) => [Math.sin(i / A * 2 * Math.PI), Math.cos(i / A * 2 * Math.PI)]);
  /** На каждой высоте в каждую сторону: как далеко от оси уходит ткань. B тело, on какие точки туловище. */
  function reach(B, on, zc, fall) {
    const s = new Float32Array(H * A).fill(-1); for (let i = 0; i < on.length; i++) { if (on[i] < .5) continue; const x = B[i * 3], z = B[i * 3 + 2] - zc, y = (B[i * 3 + 1] - Y0) / DY; for (let j = Math.max(0, Math.ceil(y - 1.4)); j <= Math.min(H - 1, y + 1.4); j++) for (let a = 0; a < A; a++) s[j * A + a] = Math.max(s[j * A + a], x * C[a][0] + z * C[a][1]) }
    for (let j = 1; j < H; j++) for (let a = 0; a < A; a++) if (s[j * A + a] < 0) s[j * A + a] = s[j * A - A + a]; for (let j = H - 2; j >= 0; j--) for (let a = 0; a < A; a++) if (s[j * A + a] < 0) s[j * A + a] = s[j * A + A + a];
    let r = s.slice(); for (let j = TOP - 1; j >= 0; j--) for (let a = 0; a < A; a++) r[j * A + a] = Math.max(r[j * A + a], r[j * A + A + a] - fall(C[a][0]) * DY);
    for (let k = 0; k < 4; k++) { const t = r; r = t.map((v, i) => { const j = i / A | 0, a = i % A, u = t[Math.min(H - 1, j + 1) * A + a], d = t[Math.max(0, j - 1) * A + a], e = t[j * A + (a + 1) % A], w = t[j * A + (a + A - 1) % A]; return Math.max(s[i], (v * 4 + u + d + e + w) / 8) }) } return r;
  }
  /** Радиус ткани в сторону th на высоте y: самая близкая из касательных. */
  function radius(r, th, y) { const f = clamp((y - Y0) / DY, 0, H - 1.001), j = f | 0, t = f - j, k0 = Math.round(th / (2 * Math.PI) * A); let m = 9; for (let k = k0 - 14; k <= k0 + 14; k++) { const a = (k % A + A) % A, c = Math.cos(th - k / A * 2 * Math.PI); m = Math.min(m, (r[j * A + a] * (1 - t) + r[j * A + A + a] * t) / c) } return m }
  return {
    /** S заготовка ткани, B тело под ней, area участок одежды, fall насколько быстро ткань сходится к телу, когда идёт вниз. Плечи и рукава не трогаем. Внизу просвет больше: там шорты. */
    hang(S, B, area, fall) {
      const m = area.ids.length, on = Float32Array.from(area.arm, v => v < .35 ? 1 : 0), w = Float32Array.from(area.arm, (v, i) => (1 - step(.02, .4, v)) * step(1.44, 1.34, B[i * 3 + 1])); let z0 = 9, z1 = -9; for (let i = 0; i < m; i++) if (on[i] && Math.abs(B[i * 3 + 1] - 1.25) < .04) { z0 = Math.min(z0, B[i * 3 + 2]); z1 = Math.max(z1, B[i * 3 + 2]) }
      const zc = (z0 + z1) / 2, r = reach(B, on, zc, fall); let T = S;
      for (let k = 0; k < 7; k++) { T = Mesh.smooth(T, area.near, 2); for (let i = 0; i < m; i++) { const o = i * 3; if (!w[i]) { for (let c = 0; c < 3; c++) T[o + c] = S[o + c]; continue } const x = T[o], z = T[o + 2] - zc, R = radius(r, Math.atan2(x, z), T[o + 1]) + .005 + .010 * step(1.10, 1.02, T[o + 1]), q = R / (Math.hypot(x, z) || 1); T[o] = S[o] * (1 - w[i]) + x * q * w[i]; T[o + 1] = S[o + 1] * (1 - w[i]) + T[o + 1] * w[i]; T[o + 2] = S[o + 2] * (1 - w[i]) + (zc + z * q) * w[i] } } return T;
    },
  };
})();
