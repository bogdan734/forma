// Камера в тренировке: считает повторы и подсказывает по технике. Точки тела находит модель в телефоне (window.POSE), видео никуда не уходит
// Звука нет, пока человек сам не включит его кнопкой: подсказки крупно на экране
const Voice = {
  on: false, ctx: null,
  /** Телефон разрешает звук только после касания, поэтому зовём из обработчика кнопки. */
  wake() { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance('')) },
  /** Вслух по-русски, а где телефон не умеет говорить, там сигнал: короткий высокий на повтор, два низких на замечание. */
  say(text) {
    if (!this.on) return; const ru = window.speechSynthesis?.getVoices().find(v => v.lang.startsWith('ru')), count = /^\d+$/.test(text);
    if (ru) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = ru; u.lang = 'ru-RU'; u.rate = 1.15; return speechSynthesis.speak(u) }
    for (const at of count ? [0] : [0, .18]) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime + at; o.frequency.value = count ? 880 : 300; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + .15) }
  },
};
const Eye = {
  BONES: [['sh', 'el'], ['el', 'wr'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'an']], PAUSE: 12, now: null, face: 'user', model: null,
  plan: x => Form.plan(x, Joints.of(x)), can: x => !!(window.POSE && Eye.plan(x)), time: () => performance.now() / 1000,

  async open(x, file) {
    const p = Eye.plan(x), me = Eye.now = { x, p, st: Form.start(p), n: 0, bad: 0, last: null, file }; if (Voice.on) Voice.wake(); keepAwake(); S.rest = 0; clock(); Eye.paint(); document.body.classList.add('lock');
    try { [Eye.model] = await Promise.all([Eye.model || POSE.open(), Eye.film(me)]) } catch (e) { if (Eye.now === me) { me.fail = e.name === 'NotAllowedError' ? 'Нет доступа к камере. Разреши его в настройках телефона или выбери готовое видео.' : 'Камера не открылась. Можно снять подход и выбрать готовое видео.'; Eye.paint() } return }
    if (Eye.now !== me) return; me.on = true; $('#eye .say').textContent = Form.place(p).join('. '); Voice.say(WATCH.stand[p.view]); Eye.loop(me);
  },
  /** Живая камера или готовое видео. */
  async film(me) {
    const v = $('#eye video'); if (me.file) { v.src = URL.createObjectURL(me.file); v.onended = () => Eye.end() } else { me.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: Eye.face, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false }); if (Eye.now !== me) return me.stream.getTracks().forEach(t => t.stop()); v.srcObject = me.stream }
    v.classList.toggle('mirror', !me.file && Eye.face === 'user'); await v.play();
  },
  loop(me) {
    if (Eye.now !== me || !me.on) return; const v = $('#eye video'), t = me.file ? v.currentTime : Eye.time(); if (v.readyState >= 2 && t !== me.t) { me.t = t; Eye.frame(me, t, Eye.model.look(v, performance.now())) }
    requestAnimationFrame(() => Eye.loop(me));
  },
  frame(me, t, P) {
    const r = Form.step(me.st, t, P), box = $('#eye'); if (r.n !== me.n) { me.n = r.n; me.last = t; $('.cnt b', box).textContent = r.n; $('.cnt small', box).textContent = me.p.hold ? 'секунд' : r.ok === r.n ? 'все чисто' : `чистых ${r.ok}` }
    if (r.say) { Voice.say(r.say); if (!/^\d+$/.test(r.say)) { $('.say', box).textContent = r.say; me.bad = Object.values(WATCH.say).includes(r.say) || [me.p.less, me.p.back].includes(r.say) ? t + 1.2 : 0 } else if (t > me.bad) $('.say', box).textContent = '' }
    box.classList.toggle('oops', t < me.bad); $('.lvl i', box).style.height = clamp(r.s, 0, 1) * 100 + '%'; Eye.bones(P);
    if (r.n && t - me.last > Eye.PAUSE) { Voice.say('Подход закончен'); Eye.end() }
  },
  /** Скелет поверх картинки. Кадр виден целиком, без обрезки: так понятно, попал ли в него весь человек. */
  bones(P) {
    const c = $('#eye canvas'), v = $('#eye video'), g = c.getContext('2d'), W = c.width = c.clientWidth, H = c.height = c.clientHeight, k = Math.min(W / v.videoWidth, H / v.videoHeight), h = v.videoHeight * k, x0 = (W - v.videoWidth * k) / 2, y0 = (H - h) / 2; if (!P) return;
    g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = getComputedStyle($('#eye')).getPropertyValue($('#eye').classList.contains('oops') ? '--red' : '--acc'); const at = q => [x0 + q[4] * h, y0 + (1 - q[5]) * h], line = (a, b) => { g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke() };
    for (const [a, b] of Eye.BONES) for (const s of [0, 1]) if (P[a][s][3] >= .5 && P[b][s][3] >= .5) line(P[a][s], P[b][s]); for (const k of ['sh', 'hip']) if (P[k][0][3] >= .5 && P[k][1][3] >= .5) line(...P[k]);
  },
  stop() { const me = Eye.now; if (!me) return; me.on = false; me.stream?.getTracks().forEach(t => t.stop()); const v = $('#eye video'); if (v) { v.onended = null; if (me.file) URL.revokeObjectURL(v.src) } },
  /** Подход закончен: показываем итог, число можно поправить. */
  end() { Eye.stop(); S.in.eye_r = undefined; Eye.now.done = true; Eye.paint() },
  close() { Eye.stop(); Eye.now = null; $('#eye').hidden = true; $('#eye').innerHTML = ''; document.body.classList.remove('lock') },
  paint() {
    const el = $('#eye'), { x, p, st, fail, done } = Eye.now, sec = !!p.hold; el.hidden = false; el.classList.remove('oops');
    const pick = `<label class="btn">${ICON.img}Готовое видео<input type="file" id="clip" accept="video/*" hidden></label>`;
    if (fail || done) { const n = Math.floor(st.n), q = Form.spare(st); return el.innerHTML = `<div class="top">${icon('x', 'Закрыть камеру', 'eyeoff')}<b>${EX[x].n}</b></div><div class="w pad">${fail ? `<h1>Камера не работает</h1><p>${fail}</p>${pick}` : !n ? `<h1>Ни одного повтора</h1><p>Встань так, чтобы в кадр попало всё тело. ${Form.place(p).join('. ')}.</p><div class="two">${pick}${btn('Ещё раз', 'eye', x, 'go')}</div>` : `<h1>Подход посчитан</h1>${stepper('eye_r', S.in.eye_r ?? n, sec ? 5 : 1, sec ? 'Секунды' : 'Повторы', sec ? 'секунд' : 'повторов', 'big')}<p class="mid">${sec ? '' : `Чистых ${Math.floor(st.ok)} из ${n}. `}${Form.sum(st) ? esc(Form.sum(st)) + '.' : ''}</p>${q == null ? '' : `<p class="mid dim">По скорости последних повторов ты мог ещё ${['ноль, это предел', 'один', 'два', 'три или больше'][q]}.</p>`}<div class="two">${btn('Ещё раз', 'eye', x)}${btn('Дальше', 'eyeok', x, 'go')}</div>`}</div>` }
    el.innerHTML = `<video playsinline muted></video><canvas></canvas><div class="top">${icon('x', 'Закрыть камеру', 'eyeoff')}<b>${EX[x].n}</b>${icon('swap', 'Другая камера', 'eyeflip')}${icon(Voice.on ? 'bell' : 'mute', 'Голос', 'eyemute')}</div><p class="say" role="status">Готовлю камеру…</p><i class="lvl"><i></i><s style="bottom:${Math.min(1, p.need || 0) * 100}%"></s></i><div class="cnt"><b class="d">0</b><small>${sec ? 'секунд' : 'повторов'}</small></div>${btn('Закончить подход', 'eyeend', '', 'go wide')}`;
  },
};
Object.assign(A, {
  eye: x => Eye.open(x), eyeoff: () => { Eye.close(); render(true) }, eyeend: () => Eye.end(), eyemute: (v, b) => { Voice.on = !Voice.on; if (Voice.on) Voice.wake(); else window.speechSynthesis?.cancel(); b.innerHTML = ICON[Voice.on ? 'bell' : 'mute']; toast(Voice.on ? 'Подсказки вслух включены' : 'Без звука') },
  eyeflip: () => { const me = Eye.now; if (me.file) return; Eye.face = Eye.face === 'user' ? 'environment' : 'user'; me.stream?.getTracks().forEach(t => t.stop()); Eye.film(me).catch(() => toast('Второй камеры нет')) },
  eyeok: x => { const { st, p } = Eye.now, r = S.in['r_' + x] = Math.round(num($('#eye_r').value)); S.seen = { x, r, ok: p.hold ? undefined : Math.min(Math.floor(st.ok), r), q: Form.spare(st), say: Form.sum(st) }; Eye.close(); render(true); $('.now')?.scrollIntoView({ block: 'center' }) },
});
document.addEventListener('change', e => { if (e.target.id === 'clip' && e.target.files[0]) { const x = Eye.now.x, f = e.target.files[0]; Eye.stop(); Eye.open(x, f) } });
