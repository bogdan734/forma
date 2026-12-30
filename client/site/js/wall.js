// Стена упражнений: гаснет то, для чего нет снаряда
import { wall } from './data.js';

const box = document.querySelector('.wall'), list = box.querySelector('ul'), now = box.querySelector('.now'), COLS = 10, ROWS = 9;
const cells = wall.all.map(({ n }, i) => { const li = document.createElement('li'); li.style.backgroundPosition = `${i % COLS / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%`; li.dataset.n = n; li.style.setProperty('--i', i); return li }), total = document.createElement('li');
total.className = 'total'; list.append(...cells, total);
const kit = () => +box.querySelector(':checked').value, rest = () => { now.textContent = `Подходит ${wall.say[kit()]}` };
function show() { const k = kit(); cells.forEach((li, i) => li.classList.toggle('off', !(wall.all[i].fit >> k & 1))); total.textContent = parseInt(wall.say[k]); rest() }
box.addEventListener('change', show); list.addEventListener('pointerover', e => { if (e.target.dataset.n) now.textContent = e.target.dataset.n; else rest() }); list.addEventListener('pointerleave', rest); show();
// Лист с фигурами тяжёлый: берём его, когда до стены уже близко
new IntersectionObserver((e, me) => { if (e.at(-1).isIntersecting) { me.disconnect(); list.classList.add('lit') } }, { rootMargin: '80% 0px' }).observe(list);
