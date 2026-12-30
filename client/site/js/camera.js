// Подход перед камерой: прокрутка ведёт спортсмена через четыре приседа, счёт и подсказки взяты у настоящего счётчика
import { camera, squat } from './data.js';

const reel = document.querySelector('.reel'), stage = reel.firstElementChild, [count, canvas, cue] = stage.querySelectorAll('.count, canvas, .cue'), ctx = canvas.getContext('2d'), { deep, beat, lead, said } = camera, last = said.at(-1);
const LINES = [['sh', 'el'], ['el', 'wr'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'an']], END = lead * 2 + deep.length * beat, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, frames = [];
/** Глубина приседа в секунду t: 0 стоит, 1 внизу. */
const depth = t => { const s = t - lead, i = Math.floor(s / beat); return s < 0 || i >= deep.length ? 0 : deep[i] * (1 - Math.cos(2 * Math.PI * (s / beat - i))) / 2 };

function draw(t) {
  const q = depth(t) * (squat.length - 1), im = frames[Math.round(q)], now = said.findLast(e => e.t <= t) ?? said[0], hint = /\D/.test(now.say) ? now.say : '', { width: w, height: h } = canvas;
  if (im) {
    stage.classList.add('live'); ctx.clearRect(0, 0, w, h); ctx.drawImage(im, 0, 0, w, h); const i = Math.min(squat.length - 2, Math.floor(q)), dot = (k, s) => [0, 1].map(c => (squat[i][k][s][c] + (squat[i + 1][k][s][c] - squat[i][k][s][c]) * (q - i)) * (c ? h : w)), line = (a, b) => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke() };
    ctx.lineCap = 'round'; ctx.lineWidth = h * .0042; ctx.strokeStyle = 'rgb(255 255 255 / .92)'; for (const s of [0, 1]) for (const [a, b] of LINES) line(dot(a, s), dot(b, s)); for (const k of ['sh', 'hip']) line(dot(k, 0), dot(k, 1));
    ctx.fillStyle = '#ffd02e'; for (const k in squat[0]) for (const s of [0, 1]) { ctx.beginPath(); ctx.arc(...dot(k, s), h * .0075, 0, 7); ctx.fill() }
  }
  const n = now.n || ''; if (count.textContent !== String(n)) { count.textContent = n; count.getAnimations().forEach(a => a.cancel()); if (!calm) count.animate([{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }) }
  cue.textContent = t > last.t + .8 ? `Повторов ${last.n}, чистых ${last.ok}` : hint;
}

async function load() {
  const size = stage.clientHeight * Math.min(2, devicePixelRatio) > 900 ? 'l' : 's'; [canvas.width, canvas.height] = size === 'l' ? [1080, 1320] : [594, 726];
  await Promise.all(squat.map(async (_, i) => { frames[i] = await createImageBitmap(await (await fetch(`/img/squat/${size}${i}.webp`)).blob()) })); if (calm) draw(lead + (deep.length - .5) * beat); if (calm) cue.textContent = `Повторов ${last.n}, чистых ${last.ok}`;
}
new IntersectionObserver((e, me) => { if (e.at(-1).isIntersecting) { me.disconnect(); load() } }, { rootMargin: '30% 0px' }).observe(reel);

if (calm) reel.classList.add('calm'); else {
  let on = false, t = 0; const step = () => { if (!on) return; const r = reel.getBoundingClientRect(), to = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * END; t = Math.abs(to - t) < .004 ? to : t + (to - t) * .16; draw(t); requestAnimationFrame(step) };
  new IntersectionObserver(e => { const was = on; on = e.at(-1).isIntersecting; if (on && !was) step() }).observe(reel);
}
