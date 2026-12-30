// Упражнение в движении: 16 поз, видеокарта плавно переводит одну в другую
const Player = {
  on: new Map(), films: new Map(), raf: 0, last: 0, late: 0, ss: 2, touched: 0, LOOP: { run: .72, wlk: 1.15, bike: .95, rope: .55, mcl: .8, car: 1.2, armc: 1.8, bug: 3, bd: 3 }, still: matchMedia('(prefers-reduced-motion: reduce)'),
  show(cv, x) {
    const w = Fig.who(), k = x + w.key, was = this.on.get(cv); if (was?.k === k) { was.dirty = true; return this.wake() }
    const o = { x, k, w, az: was?.x === x ? was.az : 0, t0: 0, film: null, dirty: true }; this.on.set(cv, o); this.touched = performance.now(); cv.turn = dx => { o.az -= dx * .6; o.dirty = true; this.wake() };
    Fig.job(() => this.film(o)).then(f => { if (this.on.get(cv) !== o) return; o.film = f; this.wake() }).catch(() => cv.classList.add('none'));
  },
  /** Сетки упражнения по кадрам. Держим три последних: каждое занимает в видеокарте около 6 МБ. */
  async film({ x, k, w }) {
    let f = this.films.get(k); this.films.delete(k);
    if (f?.lost !== Gl.lost) {
      const v = Fig.look(w), m = MOVES[x], F = []; let t = performance.now(); for (const p of Moves.poses(x)) { F.push(Figure.posed(v.bare, p, F.at(-1))); if (performance.now() - t > 12) { await pause(); t = performance.now() } }
      const K = Moves.kit(x), few = (A, step) => Float32Array.from(A.flatMap(P => { const r = []; for (let i = 0; i < P.length; i += step * 3) r.push(P[i], P[i + 1], P[i + 2]); return r }));
      f = { body: few(F.map(q => q.body[0]), 12), all: few([...F.map(q => q.body[0]), ...(K ? K.frames.map(q => q[0]) : [])], 12), lost: Gl.lost, cam: Moves.cam(m.cam), loop: !!m.loop, n: m.n, relief: v.relief, parts: [...Figure.parts(v.bare, F, m.hi), ...(K ? [Gl.part(K)] : [])] };
    }
    this.films.set(k, f); while (this.films.size > 3) { const [q, old] = this.films.entries().next().value; this.films.delete(q); if (old.lost === Gl.lost) Gl.drop(old.parts) } return f;
  },
  wake() { if (!this.raf) this.raf = requestAnimationFrame(t => this.tick(t)) },
  /** Человек тронул экран: движение идёт ещё минуту, потом замирает и не тратит батарею. */
  poke() { this.touched = performance.now(); this.wake() },
  /** Время → номер кадра. Обычное упражнение идёт туда и обратно с паузами в крайних точках. */
  at(x, t, n = 16) { const l = this.LOOP[x]; if (l) return t / l % 1 * n; const T = 3.5, u = t % T, e = v => v * v * (3 - 2 * v); return (n - 1) * (u < .35 ? 0 : u < 1.75 ? e((u - .35) / 1.4) : u < 2.1 ? 1 : 1 - e((u - 2.1) / 1.4)) },
  /** Камера: весь снаряд в кадре, но не ценой мелкой фигуры. top: доля кадра сверху под кнопками, голова туда не заходит. */
  cam(f, az, asp, top) {
    const cam = { ...f.cam, az: f.cam.az + az }, me = Fig.box(f.body, cam), all = Fig.box(f.all, cam), a = Fig.half(me, asp), b = Fig.half(all, asp), [q, k] = b < a * 1.3 ? [all, b] : [me, a * 1.15], h = q.h * 1.04;
    const half = Math.max(k, h / (1 - top)), up = Math.max(0, h - half * (1 - 2 * top)); return Fig.cam(cam, V3.add(q.look, V3.mul(Fig.axes(cam)[1], up * cam.dist)), half);
  },
  frame(cv, o, t) {
    const f = o.film, k = Math.min(devicePixelRatio, 1000 / (cv.clientWidth || 360)), w = Math.round((cv.clientWidth || 360) * k), h = Math.round((cv.clientHeight || 360) * k), ss = Gl.slow ? 1 : this.ss, g = cv.getContext('2d'); if (Math.abs(cv.width - w) > 1 || Math.abs(cv.height - h) > 1) { cv.width = w; cv.height = h }
    if (o.at !== o.az + w / h) { o.at = o.az + w / h; o.cam = this.cam(f, o.az, w / h, cv.closest('.stage') ? 44 / cv.clientHeight : 0) } if (!Gl.draw(f.parts, { cam: o.cam, w, h, ss, t, loop: f.loop, floor: true, body: .06, acc: Fig.acc(), relief: f.relief })) return; g.globalCompositeOperation = 'copy'; Gl.copy(g, w, h, ss); cv.classList.add('ok');
  },
  tick(now) {
    this.raf = 0; const quiet = this.still.matches || Gl.slow, d = now - this.last; if (!quiet && d < 30) return this.wake(); this.last = now; let live = false;
    for (const [cv, o] of this.on) {
      if (!cv.isConnected) { this.on.delete(cv); continue } if (!o.film) continue; if (o.film.lost !== Gl.lost) { this.on.delete(cv); this.show(cv, o.x); continue }
      const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || S.sheet && !cv.closest('#sheet')) { live = true; continue } if (quiet) { if (o.dirty) this.frame(cv, o, 12); o.dirty = false; continue }
      o.t0 ||= now; this.frame(cv, o, this.at(o.x, (now - o.t0) / 1000, o.film.n)); live = true;
    }
    // Телефон не успевает: рисуем чуть грубее
    if (live && d < 500) { this.late = d > 48 ? this.late + 1 : Math.max(0, this.late - .3); if (this.late > 12 && this.ss > 1) { this.ss -= .25; this.late = 0 } }
    if (live && !quiet && !document.hidden && now - this.touched < 60000) this.wake();
  },
};
document.addEventListener('visibilitychange', () => Player.wake()); addEventListener('scroll', () => Player.poke(), { passive: true });
