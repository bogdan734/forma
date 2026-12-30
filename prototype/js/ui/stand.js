// Твоя фигура в полный рост: поворачивается пальцем и меняется от замера к замеру
const Stand = {
  cv: cvs(720, 960), az: 25, at: 0, now: null, VIEW: { front: 0, side: 90, back: 180 }, CAM: { el: 2, dist: 13.6, look: [0, .905, 0], fov: 8.3 },
  /** Дни, между которыми можно двигаться: замеры и снимки, не больше восьми. Пока замер один, показываем сегодня. */
  days() { const a = prof.figure === 'sport' || prof.hide ? [] : Shape.days(log()).filter(d => d <= today()); return a.length < 2 ? [today()] : a.length < 9 ? a : Array.from({ length: 8 }, (_, i) => a[Math.round(i * (a.length - 1) / 7)]) },
  /** Где стоит ползунок. n: номер последнего дня. */
  place(n) { return this.now?.n - this.now?.skip === n + 1 ? clamp(this.at - this.now.skip, 0, n) : n },
  mount(box) {
    box.prepend(this.cv); const W = this.days().map(d => Fig.who(d)), key = W.map(w => w.key).join() + Gl.lost; if (this.cv._key === key) return; this.cv._key = key;
    Fig.job(() => {
      if (this.cv._key !== key) return; const V = W.map(w => Fig.look(w)), F = V.map(v => Figure.posed(v.bare, Moves.poses('map')[0])), end = { sex: W[0].sex, key: W.at(-1).key, F: F.at(-1), relief: V.at(-1).relief }, was = this.now;
      // Замер изменился: фигура плавно переходит из прежней в новую
      const from = was && was.end.sex === end.sex && was.end.key !== end.key ? was.end : null, all = from ? [from.F, ...F] : F; if (was?.lost === Gl.lost) Gl.drop(was.parts);
      this.now = { lost: Gl.lost, end, skip: from ? 1 : 0, n: all.length, relief: [...(from ? [from.relief] : []), ...V.map(v => v.relief)], parts: Figure.parts(V.at(-1).bare, all, {}, !Gl.slow) }; this.at = this.now.n - 1;
      const s = clamp((this.cv.clientWidth || 360) * devicePixelRatio / 720, .75, 1.5), w = Math.round(720 * s); if (this.cv.width !== w) { this.cv.width = w; this.cv.height = Math.round(960 * s) } if (from) glide(this.cv, 0, this.at, 1100, (v, last) => { this.at = v; this.paint(!last) }); else this.paint(); this.cv.classList.add('ok');
    }).catch(() => this.cv.classList.add('none'));
  },
  paint(rough) {
    const o = this.now; if (!o) return; if (o.lost !== Gl.lost) { this.cv._key = ''; const b = this.cv.parentNode; return b && this.mount(b) }
    const { width: w, height: h } = this.cv, g = this.cv.getContext('2d'), ss = rough ? 1 : Fig.ss(w, h), i = Math.min(Math.floor(this.at), o.n - 1), k = this.at - i, r = o.relief; Gl.draw(o.parts, { cam: { ...this.CAM, az: this.az }, w, h, ss, t: this.at, floor: true, body: .07, acc: Fig.acc(), relief: r[i] + ((r[i + 1] ?? r[i]) - r[i]) * k }); g.globalCompositeOperation = 'copy'; Gl.copy(g, w, h, ss);
  },
  soon() { if (this.wait) return; this.wait = true; requestAnimationFrame(() => { this.wait = false; this.paint(true) }) },
  view(v) { const to = this.VIEW[v], from = this.az - Math.round((this.az - to) / 360) * 360; glide(this.cv, from, to, 700, (a, last) => { this.az = a; this.paint(!last) }) },
  /** Место между первым и последним замером: 0…n−1. */
  time(v) { this.at = +v + (this.now?.skip || 0); this.soon() },
};
Stand.cv.turn = (dx, end) => { if (end) return Stand.paint(); Stand.cv._run = 0; Stand.az -= dx * .6; Stand.soon() };
