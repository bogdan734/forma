// Форма на фигуре: крупно со спины, победа и маленькие образцы для выбора
const Shirt = {
  SHOT: { hero: { w: 780, h: 860, cam: { el: -3, dist: 5, look: [0, 1.4, 0], fov: 11 } }, win: { w: 780, h: 900, cam: { el: -7, dist: 5.6, look: [0, 1.62, 0], fov: 12.6 } } },
  LIGHT: { key: [-.75, 1.25, -.55], rim: [[1, .5, .3], [-1, .65, .55]], fill: [.6, .1, -1], body: .07 }, body: null, art: null, form: null,
  /** Крупная фигура со спины. shot: hero или win, o: номер, имя и уровень на спине. */
  async draw(cv, shot, k, o) {
    const w = Fig.who(), cloth = JSON.stringify([k.c1, k.c2, k.pat, k.tone, k.num, o, Gl.lost]), key = shot + w.key + cloth; if (cv._key === key) return; cv._key = key; await fonts(k);
    return Fig.job(() => {
      if (cv._key !== key) return; const v = Fig.look(w), id = shot + w.key + Gl.lost;
      if (this.body?.id !== id) { if (this.body?.lost === Gl.lost) Gl.drop(this.body.parts); const F = Figure.posed(v.kit, Moves.poses(shot)[0]); this.body = { id, lost: Gl.lost, relief: v.relief, parts: Figure.parts(v.kit, [F], {}, !Gl.slow) } }
      if (this.art?.id !== cloth) { if (this.art?.lost === Gl.lost) Gl.free(this.art.t); this.art = { id: cloth, lost: Gl.lost, c2: rgb(k.c2).map(v => v / 255), t: [weave(k, o), weave(k, {})].map(Gl.cloth) } }
      const { w: a, h: b } = this.SHOT[shot], s = clamp((cv.clientWidth || 460) * devicePixelRatio / a, 1, 1.6), W = Math.round(a * s), H = Math.round(b * s); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
      let az = 180, wait = false; const paint = rough => { if (this.body.lost !== Gl.lost) { cv._key = ''; return this.draw(cv, shot, k, o) } const ss = rough ? 1 : Fig.ss(W, H), g = cv.getContext('2d'); Gl.draw(this.body.parts, { ...this.LIGHT, cam: { ...this.SHOT[shot].cam, az }, w: W, h: H, ss, relief: this.body.relief, art: this.art.t, c2: this.art.c2, acc: this.art.c2 }); g.globalCompositeOperation = 'copy'; Gl.copy(g, W, H, ss) }; paint(); cv.classList.add('ok');
      // Пальцем можно посмотреть майку спереди, потом она поворачивается обратно
      cv.turn = (dx, end) => { if (end) return az === 180 || glide(cv, az, 180, 500, (v, last) => { az = v; paint(!last) }); cv._run = 0; az -= dx * .7; if (!wait) { wait = true; requestAnimationFrame(() => { wait = false; paint(true) }) } };
    });
  },
  /** Маленькая майка для выбора цвета и рисунка. */
  mini(cv, k) {
    const { sex } = Fig.who(); Fig.still(cv, 'kit' + JSON.stringify([sex, k.c1, k.c2, k.pat, k.tone]), () => {
      if (this.form?.id !== sex + Gl.lost) { const H = Figure.person(sex, CFG.figure.sport[sex], ['shirt']), all = Figure.parts(H, [Figure.posed(H, Moves.poses('hero')[0])], {}, !Gl.slow), old = this.form; if (old?.lost === Gl.lost) Gl.drop(old.parts); this.form = { id: sex + Gl.lost, lost: Gl.lost, parts: all.filter(p => p.kind === 4) }; Gl.drop(all.filter(p => p.kind !== 4)) }
      const t = Gl.cloth(weave(k, {}, .3)), c = cvs(176, 176); Gl.draw(this.form.parts, { ...this.LIGHT, cam: { az: 180, el: -3, dist: 5, look: [0, 1.225, 0], fov: 8.4 }, w: 176, h: 176, art: [t, t], c2: rgb(k.c2).map(v => v / 255) }); Gl.copy(c.getContext('2d'), 176, 176); Gl.free([t]); return c;
    });
  },
};
/** Дождаться шрифтов формы, но не дольше двух секунд: без сети рисуем запасным. */
const fonts = k => Promise.race([Promise.all([NUMS[k.num][1].replace('@', 40), '900 40px "Sofia Sans Extra Condensed"'].map(f => document.fonts.load(f, '0Я'))), new Promise(r => setTimeout(r, 2000))]).catch(() => {});
