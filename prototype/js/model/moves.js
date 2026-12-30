// Движения: позы скелета и снаряды по кадрам из moves-data.js
const Moves = (() => {
  const { add, sub, mul, cross, unit, len } = V3, SIDE = ['hand', 'elbow', 'scap', 'grip', 'palm', 'aim', 'fwd', 'nrm', 'foot', 'knee', 'toe', 'sole'], BODY_ = [3, 4, 4, 4, ...Array(24).fill(3)], SIZE = { 1: 8, 2: 11, 3: 8, 4: 8 };
  const CURL = { map: .42, hero: .55 }; // пальцы: 1 кулак, 0 прямая ладонь. В упражнениях кулак держит снаряд
  const mat = ([x, y, z, w]) => { const s = 2 / (x * x + y * y + z * z + w * w); return [1 - s * (y * y + z * z), s * (x * y - z * w), s * (x * z + y * w), s * (x * y + z * w), 1 - s * (x * x + z * z), s * (y * z - x * w), s * (x * z - y * w), s * (y * z + x * w), 1 - s * (x * x + y * y)] };
  /** Дорожки чисел: '0' нет, '1' одна на всё движение, '2' своя в каждом кадре. Возвращает чтение дорожки k в кадре i. */
  function tracks(b64, how, size, n) { const d = new Int16Array(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer), at = []; let p = 0; [...how].forEach((h, k) => { at.push(p); p += +h && size[k] * (h === '2' ? n : 1) }); return (k, i) => how[k] === '0' ? null : Array.from(d.subarray(at[k] + (how[k] === '2' ? i * size[k] : 0), at[k] + (how[k] === '2' ? i * size[k] : 0) + size[k]), v => v / 1e4) }
  function poses(x) {
    const m = MOVES[x], get = tracks(m.d, m.how, BODY_, m.n);
    return Array.from({ length: m.n }, (_, i) => { const p = { curl: CURL[x], P: get(0, i), Rp: mat(get(1, i)), Rc: mat(get(2, i)), Rh: mat(get(3, i)) }; [1, -1].forEach((s, j) => { const q = Object.fromEntries(SIDE.map((k, a) => [k, get(4 + j * 12 + a, i)])); p[s] = { ...q, flat: q.fwd && [q.fwd, q.nrm] } }); return p });
  }
  const frame = z => { const x = unit(cross(Math.abs(z[1]) < .9 ? [0, 1, 0] : [1, 0, 0], z)); return [x, cross(z, x)] }, C = Math.SQRT1_2;
  /** Тело вращения вокруг отрезка: профиль из точек [радиус, вдоль, нормаль наружу, нормаль вдоль]. */
  function lathe(o, z, N, prof) { const [x, y] = frame(z), P = [], M = []; for (const [r, h, nr, nz] of prof) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, d = add(mul(x, Math.cos(a)), mul(y, Math.sin(a))); P.push(...add(add(o, mul(z, h)), mul(d, r))); M.push(...add(mul(d, nr), mul(z, nz))) } return [P, M] }
  const wrap = (N, m, close) => { const q = []; for (let j = 0; j < (close ? m : m - 1); j++) for (let i = 0; i < N; i++) q.push(j * N + i, j * N + (i + 1) % N, (j + 1) % m * N + (i + 1) % N, (j + 1) % m * N + i); return q };
  const DRAW = {
    1(v) { const a = v.slice(0, 3), b = v.slice(3, 6), [r1, r2] = v.slice(6), L = len(sub(b, a)), z = L > 1e-5 ? mul(sub(b, a), 1 / L) : [0, 1, 0], N = Math.max(r1, r2) < .008 ? 6 : Math.max(r1, r2) > .05 ? 28 : 12, cap = [-90, -60, -30, 0].map(d => d * Math.PI / 180); return [...lathe(a, z, N, [...cap.map(f => [r1 * Math.cos(f), r1 * Math.sin(f), Math.cos(f), Math.sin(f)]), ...cap.map(f => -f).reverse().map(f => [r2 * Math.cos(f), L + r2 * Math.sin(f), Math.cos(f), Math.sin(f)])]), () => wrap(N, 8)] },
    2(v) {
      const c = v.slice(0, 3), R = mat(v.slice(3, 7)), h = v.slice(7, 10), r = Math.max(.001, Math.min(v[10], ...h)), P = [], M = [], ax = h.map(q => [-q, -q + .586 * r, -q + r, q - r, q - .586 * r, q]);
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) for (const a of ax[(k + 1) % 3]) for (const b of ax[(k + 2) % 3]) { const p = [0, 0, 0]; p[k] = s * h[k]; p[(k + 1) % 3] = a; p[(k + 2) % 3] = b; const q = p.map((u, i) => clamp(u, -(h[i] - r), h[i] - r)), n = unit(sub(p, q)); P.push(...add(c, M3.on(R, add(q, mul(n, r))))); M.push(...M3.on(R, n)) }
      return [P, M, () => { const q = []; for (let f = 0; f < 6; f++) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const o = f * 36 + i * 6 + j; q.push(o, o + 6, o + 7, o + 1) } return q }];
    },
    3(v) { const a = v.slice(0, 3), b = v.slice(3, 6), rad = v[6], L = len(sub(b, a)), r = Math.max(.0008, Math.min(v[7], L / 2, rad / 2)), N = rad > .1 ? 56 : rad > .03 ? 28 : 14, k = r * (1 - C); return [...lathe(a, unit(sub(b, a)), N, [[0, 0, 0, -1], [rad - r, 0, 0, -1], [rad - k, k, C, -C], [rad, r, 1, 0], [rad, L - r, 1, 0], [rad - k, L - k, C, C], [rad - r, L, 0, 1], [0, L, 0, 1]]), () => wrap(N, 8)] },
    4(v) { const c = v.slice(0, 3), [rad, r] = v.slice(6), N = 40; return [...lathe(c, unit(v.slice(3, 6)), N, Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * Math.PI; return [rad + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)] })), () => wrap(N, 8, true)] },
  };
  /** Снаряды одной сеткой: вершины по кадрам, тон и блеск каждой детали. */
  function kit(x) {
    const m = MOVES[x]; if (!m.kit) return null; const get = tracks(m.kd, m.khow, m.kit.map(k => SIZE[k[0]]), m.n), quads = [], st = []; let frames = [];
    for (let i = 0; i < m.n; i++) { const P = [], M = []; m.kit.forEach(([t, tone, gloss], k) => { const [p, n, q] = DRAW[t](get(k, i)); if (!i) { const o = P.length / 3; quads.push(...q().map(v => v + o)); for (let j = 0; j < p.length / 3; j++) st.push(0, 127, Math.sqrt(tone) * 127, gloss * 127) } for (const v of p) P.push(v); for (const v of n) M.push(v) }); frames.push([Float32Array.from(P), Float32Array.from(M)]) }
    return { frames, st: Int8Array.from(st), quads: Uint32Array.from(quads), kind: 3 };
  }
  return { poses, kit, has: x => Object.hasOwn(MOVES, x), cam([az, el, x, y, z, win]) { return { az, el, look: [x, y, z], fov: 16, dist: win / 2 / Math.tan(8 * Math.PI / 180) } } };
})();
