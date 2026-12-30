// Трёхмерная фигура на экранах: чья она, очередь рисования, миниатюры и карта мышц
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
const pause = () => new Promise(r => setTimeout(r));
/** Плавно довести число от a до b. Новый вызов для того же холста отменяет прежний. */
function glide(cv, a, b, ms, fn) { const id = cv._run = (cv._run || 0) + 1, t0 = performance.now(), go = now => { if (cv._run !== id) return; const k = clamp((now - t0) / ms, 0, 1); fn(a + (b - a) * (1 - (1 - k) ** 3), k === 1); if (k < 1) requestAnimationFrame(go) }; Player.still.matches ? fn(b, true) : requestAnimationFrame(go) }

const Fig = {
  got: {}, tail: Promise.resolve(), memo: {}, looks: new Map(), stills: new Map(), eye: null,
  WEAR: { m: ['shorts', 'sock', 'hair'], f: ['tights', 'top', 'sock', 'hair'] },
  script(n) { return this.got[n] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/model/${n}.js`; s.onload = ok; s.onerror = () => { delete this.got[n]; s.remove(); no(new Error('Не загрузилось: ' + n)) }; document.head.append(s) }) },
  /** Сетка тела и движения весят 2 МБ, поэтому грузим их, когда экран уже показан. Без WebGL приложение работает без фигуры. */
  async open() { try { await Promise.all([this.script('body'), this.script('moves-data')]); if (!Gl.open()) throw new Error('Нет WebGL2') } catch (e) { document.body.classList.add('flat'); throw e } document.body.classList.remove('flat') },
  /** Работы с моделью идут по одной, чтобы экран между ними успевал отвечать. */
  job(fn) { const p = this.tail.then(pause).then(() => this.open()).then(fn); this.tail = p.catch(() => {}); return p },
  /** Чью фигуру рисуем: в анкете по черновику, дальше по записям на день day. */
  who(day = S.day) {
    const own = prof && !S.set, L = own ? log() : null, form = own ? L : JSON.stringify(S.form); if (this.memo.form !== form) this.memo = { form, days: {} }; if (this.memo.days[day]) return this.memo.days[day];
    const p = own ? prof : draftProf(), sex = p.sex === 'f' ? 'f' : 'm', sane = (v, a, b, or) => num(v) >= a && num(v) <= b ? num(v) : or, q = { ...p, sex, age: sane(p.age, 18, 100, 30), cm: sane(p.cm, 120, 230, sex === 'f' ? 166 : 178), kg: sane(p.kg, 30, 300, sex === 'f' ? 58 : 74) }, w = { sex, ...Shape.of(own ? L : mkLog(q, ev), day) }; return this.memo.days[day] = { ...w, key: JSON.stringify([sex, w.want, w.base]) };
  },
  /** Модель этого человека: регулировки тела, рельеф и сетки в одежде. */
  look(w) {
    let v = this.looks.get(w.key); this.looks.delete(w.key); if (!v) { const dials = Fit.dials(w.sex, w.want, w.base), wear = this.WEAR[w.sex]; v = { ...w, relief: w.base.relief * (w.sex === 'f' ? .6 : 1), get bare() { return this._b ||= Figure.person(w.sex, dials, wear) }, get kit() { return this._k ||= Figure.person(w.sex, dials, ['shorts', 'sock', 'hair', 'shirt']) } } }
    this.looks.set(w.key, v); if (this.looks.size > 10) this.looks.delete(this.looks.keys().next().value); return v;
  },
  /** Откуда взялась фигура. Само телосложение никак не называем. */
  from(w = this.who()) {
    const on = w.day && wd(w.day, 'date'), side = w.got?.includes('wa.d'); return { photo: `Размеры сняты с фото от ${on}.${side ? '' : ' Снимок сбоку сделает её точнее.'}`, tape: `Обхваты взяты с замеров от ${on}. С фото выйдет точнее.`, guess: 'Собрана по росту, весу и возрасту. С фото выйдет точнее.', sport: 'Одинаковая для всех, без подгонки.' }[w.src];
  },
  acc: () => rgb(glow()).map(v => v / 255),
  /** Неподвижная картинка: из памяти сразу, новая, когда холст окажется на экране. */
  still(c, key, draw) {
    const put = s => { c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); c.classList.add('ok') }; c._key = key; if (this.stills.has(key)) return put(this.stills.get(key));
    this.eye ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { this.eye.unobserve(e.target); e.target._draw() } }), { rootMargin: '160px' });
    c._draw = () => this.job(() => { if (!c.isConnected || c._key !== key) return; if (!this.stills.has(key)) { this.stills.set(key, draw()); if (this.stills.size > 150) this.stills.delete(this.stills.keys().next().value) } put(this.stills.get(key)) }).catch(() => c.classList.add('none')); this.eye.observe(c);
  },
  /** Заполнить холсты на экране: карта мышц и миниатюры упражнений. */
  paint(root) {
    const w = this.who(), k = w.key + glow(); $$('canvas.map', root).forEach(c => this.still(c, 'map' + c.dataset.m + k, () => this.map(w, JSON.parse(c.dataset.m)))); $$('canvas.th', root).forEach(c => { if (Object.hasOwn(EX, c.dataset.x)) this.still(c, c.dataset.x + ' ' + k, () => this.thumb(w, c.dataset.x)) });
  },
  // Какой момент движения показать на миниатюре: доля пути. Обычно это конец
  KEY: { dl: .1, wlk: 0, run: .1, rope: .1, mcl: 0, armc: .4 },
  thumb(w, x) {
    const v = this.look(w), m = MOVES[x], P = Moves.poses(x), at = Math.round((this.KEY[x] ?? (m.loop ? .25 : 1)) * (m.n - 1)); let J; for (let i = 0; i < at; i++) J = { J: Rig.pose(v.bare.r, P[i], J?.J) };
    const F = Figure.posed(v.bare, P[at], J), K = Moves.kit(x), parts = [...Figure.parts(v.bare, [F], m.hi), ...(K ? [Gl.part({ ...K, frames: [K.frames[at]] })] : [])], c = cvs(176, 176), cam = Moves.cam(m.cam), b = this.box(F.body[0], cam); Gl.draw(parts, { cam: this.cam(cam, b.look, this.half(b, 1)), w: 176, h: 176, floor: true, body: .06, acc: this.acc(), relief: v.relief }); Gl.copy(c.getContext('2d'), 176, 176); Gl.drop(parts); return c;
  },
  /** Оси камеры: вправо, вверх, вперёд. */
  axes({ az, el }) { const a = az * Math.PI / 180, e = el * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e); return [[ca, 0, -sa], [-sa * se, ce, -ca * se], [-sa * ce, -se, -ca * ce]] },
  /** Рамка вокруг точек, как их видит камера: середина и половины ширины и высоты в долях расстояния до неё. */
  box(X, cam) {
    const [r, u, f] = this.axes(cam), eye = V3.sub(cam.look, V3.mul(f, cam.dist)), b = [9, -9, 9, -9];
    for (let i = 0; i < X.length; i += 3) { const p = [X[i] - eye[0], X[i + 1] - eye[1], X[i + 2] - eye[2]], d = V3.dot(p, f), x = V3.dot(p, r) / d, y = V3.dot(p, u) / d; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y) }
    return { look: V3.add(cam.look, V3.add(V3.mul(r, (b[0] + b[1]) / 2 * cam.dist), V3.mul(u, (b[2] + b[3]) / 2 * cam.dist))), w: (b[1] - b[0]) / 2, h: (b[3] - b[2]) / 2 };
  },
  /** Половина высоты кадра, в который рамка влезает целиком. asp: ширина кадра к высоте. */
  half: (b, asp) => Math.max(b.h, b.w / asp) * 1.08, cam: (cam, look, half) => ({ ...cam, look, fov: Math.atan(half) * 360 / Math.PI }),
  /** Во сколько раз крупнее рисовать неподвижный кадр, чтобы края были гладкими. */
  ss: (w, h) => Gl.slow ? 1 : Math.min(2, Math.sqrt(5.5e6 / (w * h))),
  /** Карта мышц спереди и сзади. m: мышца → доля 0..1. */
  map(w, m) {
    const v = this.look(w), F = Figure.posed(v.bare, Moves.poses('map')[0]), parts = Figure.parts(v.bare, [F], Object.fromEntries(Object.entries(m).filter(q => q[1] > .02).map(([k, x]) => [k, .22 + .78 * Math.min(1, x)])), !Gl.slow), c = cvs(600, 560), g = c.getContext('2d');
    for (const s of [0, 1]) { Gl.draw(parts, { cam: { az: s * 180, el: 2, dist: 13.6, look: [0, .92, 0], fov: 7.9 }, w: 300, h: 560, body: .07, acc: this.acc(), relief: v.relief }); g.setTransform(1, 0, 0, 1, s * 300, 0); Gl.copy(g, 300, 560) } Gl.drop(parts); return c;
  },
};

// Повернуть фигуру пальцем. Холст, который это умеет, хранит у себя turn(сдвиг в точках, палец отпущен)
let spin = null;
document.addEventListener('pointerdown', e => { Player.poke(); if (e.target.closest('button, input, textarea, a')) return; const c = e.target.closest('canvas') || e.target.closest('.hero')?.querySelector('.fig canvas'); if (c?.turn) spin = { c, x: e.clientX } });
document.addEventListener('pointermove', e => { if (!spin) return; spin.c.turn(e.clientX - spin.x, false); spin.x = e.clientX });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { spin?.c.turn(0, true); spin = null });
