// Сцены для сайта: кого снимаем, в какой позе, каким светом. Снимает Studio, фигура и движения из приложения
const Scenes = (() => {
  const KIT = { ...KIT0 }, YELLOW = rgb(KIT.c2).map(v => v / 255), people = {}, BAR = 20;
  // Свет: место лампы [вправо, вверх, к камере] в метрах, размер, сила, число проходов
  const RIM = [{ at: [2.3, 1.1, -1.5], size: [.3, 2.4], power: 5, n: 72 }, { at: [-2.3, .9, -1.7], size: [.3, 2.4], power: 4, n: 72 }];
  const KEY = [{ at: [-1.5, 2.5, .3], size: [1.6, 1], power: 1.7, n: 96 }, { at: [.5, .9, 3], size: [2.4, 1.6], power: .42, n: 64 }];
  const HALL = [{ at: [-1.6, 2.4, 1.2], size: [1.4, 1.4], power: 1.5, n: 96 }, { at: [2.4, 1, -1.3], size: [.4, 2.4], power: 3.4, n: 64 }, { at: [-2.4, .8, -1.2], size: [.4, 2.4], power: 2.4, n: 64 }, { at: [.6, .3, 3], size: [3, 2.4], power: .22, n: 48 }, { at: [0, 3, 0], size: [2.4, 2.4], power: .5, n: 48 }];
  const BACK = { az: 200, el: 0, dist: 5, look: [0, 1.36, 0], fov: 11 }, HERO = [1240, 1400];
  const SQUAT = { az: 28, el: 5, dist: 7, look: [0, .86, 0], fov: 16.2 }, PRESS = { az: 196, el: -5, dist: 7, look: [0, 1.42, 0], fov: 17 }, BARBELL = { az: 66, el: 6, dist: 3.1, look: [.42, .22, 0], fov: 17 };
  const TABLE = [{ at: [-1.2, 1.9, .2], size: [1.6, .7], power: 1.6, n: 96 }, { at: [1.8, 1.2, .4], size: [.4, 1.8], power: 1.4, n: 64 }, { at: [-2.2, .5, -1], size: [.3, 1.8], power: 2.2, n: 64 }];

  function person(sex) { const d = CFG.figure.sport[sex]; return people[sex] ||= { relief: d.relief * .7, shirt: Figure.person(sex, d, ['shorts', 'sock', 'hair', 'shirt']), gym: Figure.person(sex, d, Fig.WEAR[sex]) } }
  const between = ([A, a], [B, b], k) => [A.map((v, i) => v + (B[i] - v) * k), a.map((v, i) => v + (b[i] - v) * k)];
  /** Сетки в упражнении x на доле пути u: тело, одежда, снаряд. И суставы, чтобы провести по ним линии. */
  function scene(H, x, u, hi = {}) {
    const P = Moves.poses(x), q = u * (P.length - 1), i = Math.max(0, Math.min(P.length - 2, Math.floor(q))), k = q - i, F = []; for (let j = 0, was; j <= Math.min(i + 1, P.length - 1); j++) F.push(was = Figure.posed(H, P[j], was));
    const two = F.slice(-2), K = MOVES[x].kit && Moves.kit(x), parts = Studio.raw(() => Figure.parts(H, two, hi, true)).map(p => ({ ...p, frames: [between(p.frames[0], p.frames.at(-1), k)] })); if (K) parts.push({ ...K, frames: [between(K.frames[i], K.frames[Math.min(i + 1, P.length - 1)], k)] });
    const at = (n, s) => V3.mix(two[0].J[n + s], two.at(-1).J[n + s], k); return { parts, joints: Object.fromEntries(['sh', 'el', 'wr', 'hip', 'kn', 'an'].map(n => [n, [1, -1].map(s => at(n, s))])) };
  }
  const print = async text => { await fonts(KIT); return [weave(KIT, text), weave(KIT, {})] };
  /** Точка сцены на снимке в долях его ширины и высоты. */
  function dot(cam, w, h, p) { const [r, u, f] = Fig.axes(cam), d = V3.sub(p, V3.sub(cam.look, V3.mul(f, cam.dist))), z = V3.dot(d, f), t = Math.tan(cam.fov * Math.PI / 360); return [.5 + V3.dot(d, r) / z / t / (w / h) / 2, .5 - V3.dot(d, u) / z / t / 2] }

  /** Тело вращения вдоль оси x: профиль [радиус, место], у каждой грани свой блеск. */
  function turned(profile, N = 144) {
    const P = [], M = [], quads = []; for (let k = 0; k + 1 < profile.length; k++) {
      const [[r0, x0], [r1, x1]] = profile.slice(k), l = Math.hypot(r1 - r0, x1 - x0) || 1, nr = (x1 - x0) / l, nx = -(r1 - r0) / l, o = P.length / 3;
      for (const [r, x] of [[r0, x0], [r1, x1]]) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push(x, r * c, r * s); M.push(nx, nr * c, nr * s) }
      for (let i = 0; i < N; i++) quads.push(o + i, o + (i + 1) % N, o + N + (i + 1) % N, o + N + i);
    }
    return { P, M, quads };
  }
  const solid = (profile, tone, gloss, acc = 0) => { const { P, M, quads } = turned(profile); return { frames: [[Float32Array.from(P), Float32Array.from(M)]], st: Int8Array.from({ length: P.length / 3 * 4 }, (_, i) => [acc * 127, 127, Math.sqrt(tone) * 127, gloss * 127][i % 4]), quads: Uint32Array.from(quads), kind: 3 } };
  const SIZE = { 25: [.225, .058], 20: [.225, .046], 15: [.2, .042], 10: [.165, .036], 5: [.13, .028], 2.5: [.105, .022], 1.25: [.08, .017] };
  /** Блины на одну сторону: от самых тяжёлых, как подсказывает приложение. */
  const load = w => { const r = []; let rest = (w - BAR) / 2; for (const k of [25, 20, 15, 10, 5, 2.5, 1.25]) while (rest >= k - .001) { r.push(k); rest -= k } return r };
  /** Лица блинов на одном листе 4 × 1: вес читается в кольце, которое не закрыл следующий блин. */
  function faces(plates) {
    const S = 1024, c = cvs(S * 4, S), g = c.getContext('2d'); g.fillStyle = '#17181b'; g.fillRect(0, 0, c.width, S); g.textAlign = 'center'; g.textBaseline = 'middle';
    plates.forEach((k, n) => {
      const R = SIZE[k][0], px = S / 2 / R, inner = plates[n + 1] ? SIZE[plates[n + 1]][0] : .042, mid = (inner + R - .012) / 2, tall = Math.min(.062, (R - inner) * .5); g.save(); g.translate(S * n + S / 2, S / 2);
      g.strokeStyle = '#3a3c41'; g.lineWidth = .0022 * px; for (const r of [R - .013]) { g.beginPath(); g.arc(0, 0, r * px, 0, 7); g.stroke() }
      g.fillStyle = '#f2f3f5'; g.font = `900 ${tall * px * 1.35}px "Sofia Sans Extra Condensed"`; for (const a of [0, Math.PI]) { g.save(); g.rotate(a); g.fillText(String(k).replace('.', ',') + ' КГ', 0, -mid * px); g.restore() } g.restore();
    }); return c;
  }
  function barbell(w) {
    const plates = load(w), parts = [solid([[.0145, 0], [.0145, .655]], .5, 1), solid([[.0145, .655], [.036, .655], [.039, .658], [.039, .682], [.036, .685], [.025, .685]], .5, .95), solid([[.025, .685], [.025, 1.092], [.022, 1.096], [0, 1.096]], .5, 1)]; let x = .687;
    plates.forEach((k, n) => {
      const [R, t] = SIZE[k], e = x + t, b = .004; parts.push(solid([[.026, x], [R - b, x], [R, x + b], [R, e - b], [R - b, e], [R - .010, e], [R - .012, e - .0025]], .012, .35), solid([[.040, e - .0025], [.040, e + .001], [.026, e + .001]], .5, .9));
      const { P, M, quads } = turned([[R - .012, e - .0025], [.040, e - .0025]]), rs = []; for (let i = 0; i < P.length; i += 3) rs.push((n + .5 - P[i + 2] / R / 2) / 4, .5 - P[i + 1] / R / 2, 1);
      parts.push({ frames: [[Float32Array.from(P), Float32Array.from(M)]], st: new Int8Array(P.length / 3 * 4), rs: Float32Array.from(rs), quads: Uint32Array.from(quads), kind: 6 }); x = e + .0012;
    });
    parts.push(solid([[.026, x], [.047, x], [.050, x + .003], [.050, x + .027], [.047, x + .030], [.026, x + .030]], .3, .5, 1));
    const far = parts.map(p => ({ ...p, frames: p.frames.map(f => f.map(q => q.map((v, i) => i % 3 === 1 ? v : -v))) })); return { parts: [...parts, ...far], top: SIZE[plates[0]][0], art: faces(plates) };
  }

  return {
    /** Спортсмен со спины. dark: только контровой свет, как в тёмном зале. */
    async back(dark) { const H = person('m'), { parts } = scene(H.shirt, 'hero', 0), [w, h] = HERO; return Studio.shoot(parts, { cam: BACK, w, h, lamps: dark ? RIM : [...KEY, ...RIM], art: await print(dark ? {} : { name: 'Сегодня' }), c2: YELLOW }) },
    /** Номер на майке отдельно: та же ткань и свет, вокруг пусто. */
    async number(n) {
      const H = person('m'), { parts } = scene(H.shirt, 'hero', 0), [w, h] = HERO, opt = { cam: BACK, w, h, lamps: [...KEY, ...RIM] }, black = { ...KIT, c1: '#000000', c2: '#ffffff', pat: 'solid' };
      const lit = Studio.shoot(parts, { ...opt, art: await print({ num: n, level: n }), c2: YELLOW }), cut = Studio.shoot(parts, { ...opt, flat: true, art: [weave(black, { num: n }), weave(black, {})], c2: [0, 0, 0], body: 0 });
      const g = lit.getContext('2d'), a = g.getImageData(0, 0, w, h), m = cut.getContext('2d').getImageData(0, 0, w, h).data; for (let i = 0; i < a.data.length; i += 4) a.data[i + 3] = m[i] < 40 ? 0 : m[i]; g.putImageData(a, 0, 0); return lit;
    },
    /** Спортсмен лицом, свет только сзади. */
    async front() { const H = person('m'), { parts } = scene(H.shirt, 'hero', 0); return Studio.shoot(parts, { cam: { ...BACK, az: 14, el: -2 }, w: 1100, h: 1340, lamps: RIM, art: await print({}), c2: YELLOW }) },
    /** Гоблет-присед на доле пути u и суставы на снимке: [слева, справа] в долях ширины и высоты. */
    async squat(u, w, h) { const H = person('m'), S = scene(H.shirt, 'gob', u); return { shot: Studio.shoot(S.parts, { cam: SQUAT, w, h, lamps: HALL, relief: H.relief, floor: .02, spread: .78, art: await print({}), c2: YELLOW }), dots: Object.fromEntries(Object.entries(S.joints).map(([k, q]) => [k, q.map(p => dot(SQUAT, w, h, p).map(v => +v.toFixed(4)))])) } },
    async press(num) { const H = person('m'), S = scene(H.shirt, 'bohp', 1); return Studio.shoot(S.parts, { cam: PRESS, w: 2000, h: 1300, lamps: [...KEY, ...RIM], relief: H.relief, floor: .02, art: await print({ num, level: num, name: 'Сегодня' }), c2: YELLOW }) },
    /** Штанга на полу с блинами под вес w. */
    async bar(w) { await fonts(KIT); const B = barbell(w), up = X => X.map((v, i) => i % 3 === 1 ? v + B.top : v); return Studio.shoot(B.parts.map(p => ({ ...p, frames: p.frames.map(([X, N]) => [up(X), N]) })), { cam: BARBELL, w: 1600, h: 1100, c: [.42, B.top, 0], R: 1.7, floor: .022, spread: .72, lamps: TABLE, art: [B.art, B.art] }) },
    /** Одна фигура для стены: самый понятный момент упражнения, рабочие мышцы светятся. */
    tile(x, sex, size) { const H = person(sex), m = MOVES[x], S = scene(H.gym, x, Fig.KEY[x] ?? (m.loop ? .25 : 1), m.hi), cam = Moves.cam(m.cam), b = Fig.box(S.parts[0].frames[0][0], cam); return Studio.shoot(S.parts, { cam: Fig.cam(cam, b.look, Fig.half(b, 1) * 1.06), w: size, h: size, lamps: HALL, relief: H.relief, acc: YELLOW, body: .07 }) },
  };
})();
