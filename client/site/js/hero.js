// Сон меняет готовность: число на майке, свет и план на день
import { sleep } from './data.js';

const hero = document.querySelector('.hero'), input = hero.querySelector('input'), [out, say] = hero.querySelectorAll('output, .night p'), scores = [...new Set(sleep.map(d => d.s))], [low, high] = [scores[0], scores.at(-1)];
function show() {
  const d = sleep[Math.round((input.value - sleep[0].h) / .5)]; hero.style.setProperty('--n', scores.indexOf(d.s)); hero.style.setProperty('--light', (.12 + .88 * (d.s - low) / (high - low)).toFixed(2));
  out.textContent = `${String(d.h).replace('.', ',')} ч`; say.textContent = input.ariaValueText = d.say;
}
input.addEventListener('input', () => { touched = true; show() });

// Свет загорается один раз: видно, что число и план зависят от сна
let touched = matchMedia('(prefers-reduced-motion: reduce)').matches; const goal = +input.value, start = performance.now() + 500;
if (!touched) { input.value = sleep[0].h; requestAnimationFrame(function step(now) { if (touched) return; const k = Math.min(1, Math.max(0, now - start) / 1500); input.value = sleep[0].h + (goal - sleep[0].h) * (1 - (1 - k) ** 3); show(); if (k < 1) requestAnimationFrame(step) }) }
show(); hero.classList.add('on');
