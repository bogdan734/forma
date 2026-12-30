// Вес после перерыва: те же числа даёт приложение
import { breaks } from './data.js';

const box = document.querySelector('.load'), [kg, times] = box.querySelectorAll('.rack b, .rack p span'), bars = box.querySelector('.bars'), back = box.querySelector('.back'), num = v => String(v).replace('.', ','), file = w => `/img/bar-${String(w).replace('.', '-')}.webp`, top = breaks[0].w, low = Math.min(...breaks.map(b => b.w));
const side = w => { const r = []; let rest = (w - 20) / 2; for (const k of [25, 20, 15, 10, 5, 2.5, 1.25]) while (rest >= k) { r.push(k); rest -= k } return r.map(num).join(', ') };
function show() {
  const { w, r, path } = breaks.find(b => b.gap === +box.querySelector(':checked').value); kg.textContent = num(w); times.textContent = `кг на ${r} раз`;
  let im = bars.querySelector(`[data-w="${w}"]`); if (!im) { im = Object.assign(new Image(1600, 1100), { src: file(w), alt: `Штанга на полу. На каждую сторону: ${side(w)} кг` }); im.dataset.w = w; bars.append(im) }
  im.decode().catch(() => {}).then(() => { if (kg.textContent === num(w)) for (const i of bars.children) i.classList.toggle('on', i === im) });
  back.hidden = path.length < 2; back.style.setProperty('--c', path.length); back.querySelector('ol').replaceChildren(...path.map((v, i) => { const li = document.createElement('li'); li.textContent = num(v); li.style.setProperty('--up', ((v - low) / (top - low)).toFixed(3)); li.style.setProperty('--i', i); return li }));
}
box.addEventListener('change', show); show();
