// Камера на придуманном человеке: движение нашей фигуры с шумом, другим размахом, скоростью и ошибками
const test = require('node:test'), eq = require('node:assert/strict').equal, ok = require('node:assert/strict');
const { Form, Joints, EX, V3 } = require('./load.js');
const mid = (a, b) => [0, 1, 2].map(i => (a[i] + b[i]) / 2), AZ = { side: 80, diag: 45, front: 10 };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
const plan = x => Form.plan(x, Joints.of(x));
/** Кадр фигуры с дробным номером. */
const frame = (F, q) => { const i = Math.min(F.length - 2, Math.floor(q)), k = q - i; return Object.fromEntries(Object.keys(F[0]).map(n => [n, F[i][n].map((p, s) => [...[0, 1, 2].map(c => p[c] + (F[i + 1][n][s][c] - p[c]) * k), 1])])) };
const road = {};
/** Поза, где главный угол прошёл долю u своего пути: 0 начало движения, 1 конец. */
const pose = (x, u) => { const F = Joints.of(x), p = plan(x), N = 120, R = road[x] ??= Array.from({ length: N + 1 }, (_, i) => (Form.main(p, Form.look(Form.turned(frame(F, i / N * (F.length - 1)), p.view), p.flat)) - p.from) / (p.to - p.from)); const i = R.findIndex(v => v >= u - 1e-9); return frame(F, (i < 0 ? N : i) / N * (F.length - 1)) };
/** Как это видит камера: поворот, наклон телефона, шум, дальняя сторона видна хуже. */
function seen(P, { az, tilt = 10, noise = .012, spoil, u }) {
  const a = az * Math.PI / 180, b = tilt * Math.PI / 180, Q = spoil ? spoil(structuredClone(P), u) : P;
  return Object.fromEntries(Object.entries(Q).map(([n, two]) => [n, two.map((p, s) => { const x = p[0] * Math.cos(a) - p[2] * Math.sin(a), z = p[0] * Math.sin(a) + p[2] * Math.cos(a), y = p[1] * Math.cos(b) - z * Math.sin(b), w = p[1] * Math.sin(b) + z * Math.cos(b); const u = x + gauss() * noise, v = y + gauss() * noise; return [u, v, w + gauss() * noise * 2, Math.abs(Math.sin(a)) > .9 && s === (Math.sin(a) > 0 ? 1 : 0) ? .3 : .95, u, v] })]));
}
/** Подход: reps повторов по sec секунд с размахом amp. Возвращает итог счёта и всё, что тренер сказал. */
function run(x, { reps = 8, amp = 1, sec = 2.6, fps = 24, slow = () => 1, from = 0, stand = 1.5, end = 1, ...cam } = {}) {
  const pl = plan(x), st = Form.start(pl), said = []; let t = 0; cam.az ??= AZ[pl.view];
  const show = u => { const r = Form.step(st, t, seen(pose(x, from + (1 - 2 * from) * u), { ...cam, u })); if (r.say) said.push(r.say); t += 1 / fps };
  for (let k = 0; k < stand * fps; k++) show(0);
  for (let i = 0; i < reps; i++) { const T = sec * slow(i), a = typeof amp === 'function' ? amp(i) : amp; for (let k = 0; k < T * fps; k++) show(a * (1 - Math.cos(2 * Math.PI * k / T / fps)) / 2) }
  for (let k = 0; k < end * fps; k++) show(0); return { st, said, n: st.n, ok: st.ok, bad: st.reps.flatMap(r => r.bad) };
}
const WATCHED = Object.keys(EX).filter(x => plan(x) && !plan(x).hold);

test('берётся смотреть за основными движениями и честно отказывается от остальных', () => { for (const x of ['sq', 'bsq', 'gob', 'blun', 'rdl', 'dl', 'pu', 'kpu', 'bohp', 'lr', 'brow', 'pull', 'cur', 'hlr', 'pl', 'spl', 'wsit']) ok(plan(x), x); for (const x of ['legp', 'hth', 'calf', 'bug', 'wlk', 'ccw', 'curlL', 'bp', 'br', 'pike']) eq(plan(x), null, x); ok(WATCHED.length >= 45, WATCHED.length) });
// Шум 2 см в каждом кадре и 12 кадров в секунду это плохой телефон в темноте: там допускаем ошибку в один повтор
test('восемь чистых повторов это восемь при разной скорости и частоте кадров', () => {
  for (const x of WATCHED) for (const o of [{}, { noise: .02, fps: 12 }, { sec: 1.6, fps: 30 }, { sec: 4.5, amp: .93 }]) { const r = run(x, o); ok(Math.abs(r.n - 8) <= (o.noise ? 1 : 0), `${x} ${JSON.stringify(o)}: насчитал ${r.n}`); ok(r.ok >= (o.noise ? 5 : 7), `${x} ${JSON.stringify(o)}: чистых ${r.ok}, ${r.bad}`) }
});
test('начать можно с любого конца: становая с пола или стоя, жим сидя снизу или с прямых рук', () => { for (const x of ['chp', 'ohp', 'dl', 'step']) eq(run(x, { from: 1 }).n, 8, x) });
test('неполный размах: повтор считаем, но говорим, что не так', () => {
  const r = run('bsq', { amp: i => i < 4 ? 1 : .55 }); eq(r.n, 8); ok(r.ok <= 5 && r.bad.includes('less')); ok(r.said.some(s => s.includes('ниже')), r.said.join()); ok(r.said.filter(s => s.includes('ниже')).length <= 2, 'не повторяет одно и то же каждый раз');
  for (const x of ['pu', 'pull', 'cur', 'rdl']) ok(run(x, { amp: .5 }).bad.filter(b => b === 'less').length >= 7, x);
});
test('топтание на месте, вдох и поправка грифа повторами не считаются', () => { eq(run('bsq', { reps: 10, amp: .22 }).n, 0); eq(run('cur', { reps: 6, amp: .25 }).n, 0) });
test('колени внутрь видны спереди, наклон виден сбоку', () => {
  const knees = (P, u) => { const c = (P.kn[0][0] + P.kn[1][0]) / 2; P.kn = P.kn.map(p => [p[0] - (p[0] - c) * .7 * u, p[1], p[2], 1]); return P }, bow = k => (P, u) => { const h = mid(P.hip[0], P.hip[1]), a = k * u * Math.PI / 180; for (const n of ['sh', 'el', 'wr']) P[n] = P[n].map(p => { const y = p[1] - h[1], z = p[2] - h[2]; return [p[0], h[1] + y * Math.cos(a) - z * Math.sin(a), h[2] + y * Math.sin(a) + z * Math.cos(a), 1] }); return P };
  const a = run('bsq', { az: 10, spoil: knees }); eq(a.n, 8); ok(a.bad.includes('knees'), a.bad.join()); ok(!run('bsq', { az: 10 }).bad.includes('knees'));
  const b = run('bsq', { az: 80, spoil: bow(38) }); eq(b.n, 8); ok(b.bad.includes('lean'), b.bad.join()); const c = run('cur', { az: 60, spoil: bow(-28) }); ok(c.bad.includes('swing'), c.bad.join());
});
test('отжимания и планка: таз провис или торчит вверх', () => {
  const hip = d => P => { P.hip = P.hip.map(p => [p[0], p[1] + d, p[2], 1]); return P }; ok(run('pu', { spoil: hip(-.17) }).bad.includes('sag')); ok(run('pu', { spoil: hip(.2) }).bad.includes('pike')); ok(!run('pu').bad.some(b => b === 'sag' || b === 'pike'));
  const st = Form.start(plan('pl')), hold = (sec, spoil) => { for (let k = 0; k < sec * 20; k++) { hold.t = (hold.t || 0) + .05; const r = Form.step(st, hold.t, seen(pose('pl', 0), { az: 80, spoil })); if (r.say) hold.said = [...(hold.said || []), r.say] } }; hold(10); const good = st.n; ok(good >= 8 && good <= 10, good); hold(5, hip(-.2)); ok(st.n <= good + 2, 'провисшая планка время не добавляет: ' + st.n); ok(hold.said.some(s => s.includes('таз') || s.includes('Таз')), String(hold.said));
});
test('колени согнулись в румынской тяге: это уже присед', () => { const r = run('rdl', { spoil: (P, u) => { P.kn = P.kn.map(p => [p[0], p[1], p[2] + .3 * u, 1]); return P } }); ok(r.bad.includes('bend'), r.bad.join()) });
test('кого не видно, тому говорит отойти, а счёт не теряет', () => {
  const pl = plan('bsq'), st = Form.start(pl), P = seen(pose('bsq', 0), { az: 45 }), cut = structuredClone(P); for (const s of [0, 1]) cut.an[s][3] = cut.kn[s][3] = .1; let say = ''; for (let k = 0; k < 40; k++) say = Form.step(st, k / 20, cut).say || say; ok(say.includes('ног'), say); eq(Form.step(st, 3, null).lost, 'body');
  const r = run('bsq', { reps: 4 }); const n = r.st.n; for (let k = 0; k < 30; k++) Form.step(r.st, 60 + k / 20, null); eq(r.st.n, n);
});
test('последние повторы стали медленнее: запас мал, скорость та же: запас большой', () => { ok(Form.spare(run('sq', { slow: i => i > 5 ? 2.1 : 1 }).st) <= 1); eq(Form.spare(run('sq').st), 3); eq(Form.spare(run('sq', { reps: 2 }).st), null) });
test('встал из упора и пошёл к телефону: лишних повторов нет, вернулся в упор: счёт продолжается', () => {
  const { st } = run('pu', { reps: 5 }), show = (P, sec) => { for (let k = 0; k < sec * 24; k++) Form.step(st, st.t + 1 / 24, seen(P(k / 24), { az: 80 })) }; eq(st.n, 5); show(t => pose('bsq', Math.max(0, Math.sin(t * 5)) * .5), 4); eq(st.n, 5); eq(st.go, false);
  show(() => pose('pu', 0), 1.2); eq(st.go, true); show(t => pose('pu', (1 - Math.cos(t * 2.4)) / 2), 2.7); eq(st.n, 6);
});
test('говорит, куда поставить телефон и как встать', () => { const t = x => Form.place(plan(x)).join('. '); ok(t('pu').includes('на полу') && t('pu').includes('боком'), t('pu')); ok(t('bsq').includes('на высоте пояса') && t('bsq').includes('вполоборота')); ok(t('bgs').includes('рабочей стороной')); ok(t('pull').includes('лицом')); for (const x of ['cur', 'ham', 'bcur', 'brow', 'chp']) ok(t(x).includes('боком'), x) });
test('итог подхода: самая частая ошибка и сколько раз', () => { const { st } = run('bsq', { amp: i => i < 5 ? 1 : .55 }); eq(Form.sum(st), 'Садись ниже, бёдра до уровня колен: 3 раза'); eq(Form.sum(run('bsq').st), '') });
