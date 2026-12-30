// Собирает файлы логики в одно окружение без браузера, в том же порядке, что и страница
const fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../../prototype', f), 'utf8'), LOGIC = [...read('index.html').matchAll(/<script src="(js\/logic\/.+?)">/g)].map(m => m[1]), MODEL = ['body', 'mesh', 'rig', 'fit-data', 'fit', 'moves-data', 'moves', 'joints'].map(f => `js/model/${f}.js`);
const ctx = new Function(`${[...LOGIC, ...MODEL].map(read).join('\n')}
return { CFG, EX, FOODS, MUSCLE, GROUP, Rules, Load, Plan, Wins, Meal, DIET, MODE, SETS, EXS, n2, Body, Shape, Edge, Outline, USUAL, About, Coach, Chat, Safe, When, Hear, FAQ, inDigits, pl, cnt, num, n1, mkLog, shift, gap, monday, GOAL, PAIN, FLAG, Mesh, Rig, Fit, V3, M3, MOVES, Moves, Joints, WATCH, Form }`)();
const D = '2026-12-26';
const man = o => ({ sex: 'm', goal: 'gain', lvl: 'mid', eq: 'g', days: 3, wake: '07:00', age: 25, cm: 180, kg: 80, goalKg: 0, ...o });
let n = 0;
/** Журнал из записей: rec('s', 7, {...}) это подход 7 дней назад. */
const rec = (t, ago, o = {}) => { const day = ctx.shift(D, -ago), id = t === 'c' || t === 'w' ? t + '-' + day : t + n++; return { t, id, day, at: n, ...o } };
const log = (prof, ...recs) => ctx.mkLog(man(prof), Object.fromEntries(recs.flat().map(r => [r.id, r])));
const ck = (ago, o = {}) => rec('c', ago, { sleep: 8, en: 4, st: 2, pain: 'no', ...o });
const sets = (x, ago, w, r, q = 2, k = 3, o = {}) => Array.from({ length: k }, () => rec('s', ago, { x, w, r, q, ...o }));
module.exports = { ...ctx, D, man, rec, log, ck, sets };
