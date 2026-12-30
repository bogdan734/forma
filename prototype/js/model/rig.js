// Скелет: поза упражнения → положение каждой кости → сетка тела в этой позе
const V3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), unit: a => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : a }, mix: (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t) };
// Поворот это девять чисел по строкам
const M3 = {
  I: [1, 0, 0, 0, 1, 0, 0, 0, 1], cols: (a, b, c) => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]], T: m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]], on: (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]],
  mul: (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]); return r },
  /** Поворот вокруг оси на угол в радианах. */
  rot: (k, t) => { const [x, y, z] = V3.unit(k), c = Math.cos(t), s = Math.sin(t), q = 1 - c; return [c + x * x * q, x * y * q - z * s, x * z * q + y * s, y * x * q + z * s, c + y * y * q, y * z * q - x * s, z * x * q - y * s, z * y * q + x * s, c + z * z * q] },
  /** Кратчайший поворот направления a в b. */
  turn(a, b) { a = V3.unit(a); b = V3.unit(b); const c = V3.dot(a, b), k = V3.cross(a, b), l = V3.len(k); return l < 1e-6 ? c > 0 ? M3.I : M3.rot(Math.abs(a[0]) < .9 ? V3.cross(a, [1, 0, 0]) : V3.cross(a, [0, 1, 0]), Math.PI) : M3.rot(k, Math.atan2(l, c)) },
  mix(a, b, t) { const r = M3.mul(M3.T(a), b), c = clamp((r[0] + r[4] + r[8] - 1) / 2, -1, 1), g = Math.acos(c); return g < 1e-4 ? a : M3.mul(a, M3.rot([r[7] - r[5], r[2] - r[6], r[3] - r[1]], g * t)) },
};
const Rig = (() => {
  const { add, sub, mul, dot, cross, len, unit, mix } = V3, S = [1, -1], side = s => s > 0 ? 'l' : 'r', LEN = { thigh: .445, shin: .425, arm: .300, fore: .265 }, off = (v, k) => sub(v, mul(k, dot(v, k)));
  /** Колено или локоть между a и c; pole показывает, куда он смотрит. */
  function bend(a, c, l1, l2, pole) { const d = sub(c, a), L = Math.min(len(d), (l1 + l2) * .9985), u = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - x * x, 1e-8)), p = unit(off(pole, u)); return [add(add(a, mul(u, x)), mul(p, h)), add(a, mul(u, L)), p] }
  const ang = (a, b, k) => Math.atan2(dot(cross(a, b), k), dot(a, b));
  /** Кость: точка o и оси R в покое → точка и оси в позе, вдоль второй оси растянуть в s раз. */
  const bone = (o0, R0, o1, R1, s = 1) => { const m = M3.mul(s === 1 ? R1 : [R1[0], R1[1] * s, R1[2], R1[3], R1[4] * s, R1[5], R1[6], R1[7] * s, R1[8]], M3.T(R0)); return [...m, ...sub(o1, M3.on(m, o0))] }, at = (b, v) => add(M3.on(b, v), [b[9], b[10], b[11]]);
  /** Суставы человека в исходной позе и оси его костей. */
  function rest(X) {
    const { J } = Mesh.open(), j = n => [...X.subarray(J[n] * 3, J[n] * 3 + 3)], r = { neck: j('neck'), head: j('head') }, hip = mix(j('l-upper-leg'), j('r-upper-leg'), .5), sh = mix(j('l-shoulder'), j('r-shoulder'), .5); r.P = add(hip, [0, .012, -.002]); r.C = sub(sh, [0, .128, -.010]); r.sw = (j('l-shoulder')[0] - j('r-shoulder')[0]) / 2; r.hw = (j('l-upper-leg')[0] - j('r-upper-leg')[0]) / 2;
    for (const s of S) {
      const n = side(s) + '-', q = r[s] = { cl: j(n + 'clavicle'), sh: j(n + 'shoulder'), el: j(n + 'elbow'), wr: j(n + 'hand'), hip: j(n + 'upper-leg'), kn: j(n + 'knee'), an: j(n + 'ankle'), ball: j(n + 'foot-1'), F: [1, 2, 3, 4, 5].map(k => [1, 2, 3, 4].map(i => j(`${n}finger-${k}-${i}`))) };
      q.ud = unit(sub(q.el, q.sh)); q.fd = unit(sub(q.wr, q.el)); const u = unit(sub(q.wr, q.sh)), p = unit(off(sub(q.el, q.sh), u)); q.f = unit(off(mul(p, -1), q.ud)); q.Ru = M3.cols(cross(q.ud, q.f), q.ud, q.f); q.ff = unit(off(q.f, q.fd)); q.Rf = M3.cols(cross(q.fd, q.ff), q.fd, q.ff);
      q.a = unit(sub(q.F[2][0], q.wr)); q.t = unit(off(sub(q.F[1][0], q.F[4][0]), q.a)); q.b = mul(cross(q.t, q.a), s); q.Rh = M3.cols(q.t, q.a, q.b); q.back = ang(q.ff, unit(off(q.b, q.fd)), q.fd);
      q.td = unit(sub(q.kn, q.hip)); q.sd = unit(sub(q.an, q.kn)); q.tf = unit(off([0, 0, 1], q.td)); q.Rt = M3.cols(cross(q.td, q.tf), q.td, q.tf); q.sf = unit(off([0, 0, 1], q.sd)); q.Rs = M3.cols(cross(q.sd, q.sf), q.sd, q.sf); for (const [k, a, b] of [['arm', 'sh', 'el'], ['fore', 'el', 'wr'], ['thigh', 'hip', 'kn'], ['shin', 'kn', 'an']]) q[k] = LEN[k] / len(sub(q[b], q[a]));
    }
    return r;
  }
  /** Кости в позе p, по 12 чисел на кость. was: прошлый кадр, чтобы кисть не перевернулась на ходу. */
  function pose(r, p, was) {
    const { bones } = Mesh.open(), B = new Float32Array(Object.keys(bones).length * 12), put = (n, b) => B.set(b, bones[n] * 12), I = M3.I, { P, Rp, Rc, Rh } = p, W = add(P, M3.on(M3.mix(Rp, Rc, .2), [0, .175, 0])), Rw = M3.mix(Rp, Rc, .8), C = add(W, M3.on(Rw, [0, .195, 0])), k = .37 / (r.C[1] - r.P[1]), out = { B, C };
    put('pelvis', bone(r.P, I, P, Rp)); for (const [n, u] of [['belly', .14], ['waist', .42], ['ribs', .74]]) put(n, bone(mix(r.P, r.C, u), I, u < .47 ? add(P, M3.on(M3.mix(Rp, Rc, .2), [0, .175 * u / .47, 0])) : add(W, M3.on(Rw, [0, .195 * (u - .47) / .53, 0])), M3.mix(Rp, Rc, u), k));
    const chest = bone(r.C, I, C, Rc), neck = bone(r.neck, I, at(chest, r.neck), M3.mix(Rc, Rh, .5)); put('chest', chest); put('neck', neck); put('head', out.head = bone(r.head, I, at(neck, r.head), Rh)); out.chest = chest;
    for (const s of S) {
      const q = r[s], g = p[s], n = s > 0 ? 'L' : 'R', H = g.hand; let sh = add(C, M3.on(Rc, add([s * r.sw, .128, -.010], g.scap || [0, 0, 0]))); const up = Math.max(0, dot(unit(sub(H, sh)), [Rc[1], Rc[4], Rc[7]])); sh = add(sh, M3.on(Rc, [-s * .018 * up, .050 * up, 0]));
      let [el, wr, pp] = bend(sh, H, LEN.arm, LEN.fore, g.elbow); if (g.grip) for (let i = 0; i < 8; i++) { const fd = unit(g.aim || sub(wr, el)); [el, wr, pp] = bend(sh, sub(H, mul(unit(off(fd, g.grip)), .072)), LEN.arm, LEN.fore, g.elbow) }
      const ud = unit(sub(el, sh)), fd = unit(sub(wr, el)), f = unit(off(mul(pp, -1), ud)), Ra = M3.mul(M3.cols(cross(ud, f), ud, f), M3.T(q.Ru)), ff = Math.abs(dot(f, fd)) < .98 ? unit(off(f, fd)) : unit(off(mul(ud, -1), fd)), Rf = M3.cols(cross(fd, ff), fd, ff);
      // Ключица тянется за плечом, дельта на полпути, верх руки скручен меньше низа
      const c1 = at(chest, q.cl), d0 = sub(q.sh, q.cl), d1 = sub(sh, c1), Rk = M3.mul(M3.turn(M3.on(Rc, d0), d1), Rc), u0 = unit(d0), v0 = unit(cross(u0, [0, 0, 1])), K0 = M3.cols(v0, u0, cross(v0, u0)); put('clav' + n, bone(q.cl, K0, c1, M3.mul(Rk, K0), len(d1) / len(d0)));
      const Rs = M3.mul(M3.turn(M3.on(Rk, q.ud), ud), Rk), tw = ang(M3.on(Rs, q.f), f, ud); put('delt' + n, bone(q.sh, I, sh, M3.mix(Rk, Rs, .5))); put('arm1' + n, bone(q.sh, q.Ru, sh, M3.mul(M3.mul(M3.rot(ud, tw * .45), Rs), q.Ru), q.arm)); put('arm2' + n, bone(q.sh, q.Ru, sh, M3.mul(Ra, q.Ru), q.arm));
      // Кисть: a вперёд от запястья, b тыльная сторона, t к большому пальцу
      let a, b; if (g.flat) { a = unit(g.flat[0]); b = unit(off(g.flat[1], a)) } else { a = unit(off(g.aim ? unit(g.aim) : fd, g.grip || cross(fd, ff))); b = cross(g.grip || cross(fd, ff), a); const own = M3.on(Rf, [Math.sin(q.back), 0, Math.cos(q.back)]); if (was?.['b' + s] ? dot(b, was['b' + s]) < 0 : g.palm ? dot(b, g.palm) > 0 : dot(b, own) < 0) b = mul(b, -1) } out['b' + s] = b;
      const t = mul(cross(a, b), s), Rn = M3.cols(t, a, b), hand = bone(q.wr, q.Rh, wr, Rn), th = ang(M3.on(Rf, [Math.sin(q.back), 0, Math.cos(q.back)]), unit(off(b, fd)), fd); put('hand' + n, hand); put('fore1' + n, bone(q.el, q.Rf, el, M3.mul(M3.rot(fd, th * .12), Rf), q.fore)); put('fore2' + n, bone(q.el, q.Rf, el, M3.mul(M3.rot(fd, th * .62), Rf), q.fore)); out['twist' + s] = th;
      const fist = g.flat ? 0 : p.curl ?? 1, k0 = cross(q.a, mul(q.b, -1)); q.F.forEach((F, i) => { let m = hand; for (let j = 0; j < 3; j++) { const dir = unit(sub(F[j + 1], F[j])), ax = i ? k0 : j ? unit(cross(dir, unit(add(mul(q.b, -1), mul(q.t, -.8))))) : unit(add(mul(q.a, .8), mul(k0, .5))), g_ = (i ? [58, 78, 42] : [34, 26, 38])[j] * fist * Math.PI / 180, R = M3.rot(ax, g_ * (i || !(s < 0) ? 1 : 1)), o = at(m, F[j]), mm = M3.mul([...m.slice(0, 9)], R); m = [...mm, ...sub(o, M3.on(mm, F[j]))]; put(`f${i + 1}${j + 1}${n}`, m) } });
      out['grip' + s] = add(wr, mul(a, .072)); out['sh' + s] = sh; out['el' + s] = el; out['wr' + s] = wr;
      // Нога: бедро, голень, стопа, носок
      const hip = add(P, M3.on(Rp, [s * r.hw, -.012, .002])), [kn, an, kp] = bend(hip, g.foot, LEN.thigh, LEN.shin, g.knee), td = unit(sub(kn, hip)), sd = unit(sub(an, kn)), tf = unit(off(kp, td)), Rt = M3.mul(M3.cols(cross(td, tf), td, tf), M3.T(q.Rt)), R0 = M3.mul(M3.turn(M3.on(Rp, q.td), td), Rp), w = ang(M3.on(R0, q.tf), tf, td), sf = Math.abs(dot(tf, sd)) < .98 ? unit(off(tf, sd)) : unit(off(mul(td, 1), sd)), Rz = M3.cols(cross(sd, sf), sd, sf);
      put('thigh1' + n, bone(q.hip, q.Rt, hip, M3.mul(M3.mul(M3.rot(td, w * .5), R0), q.Rt), q.thigh)); put('thigh2' + n, bone(q.hip, q.Rt, hip, M3.mul(Rt, q.Rt), q.thigh)); const toe = unit(g.toe), upf = mul(unit(off(g.sole, toe)), -1), ty = ang(sf, unit(off(toe, sd)), sd), tz = Math.abs(dot(toe, sd)) > .9 ? 0 : clamp(ty, -.7, .7);
      put('shin1' + n, bone(q.kn, q.Rs, kn, Rz, q.shin)); put('shin2' + n, bone(q.kn, q.Rs, kn, M3.mul(M3.rot(sd, tz * .5), Rz), q.shin)); const Rq = M3.cols(cross(upf, toe), upf, toe), foot = bone(q.an, I, an, Rq); put('foot' + n, foot);
      const tip = clamp(Math.asin(clamp(-toe[1], -1, 1)), 0, .95), ball = at(foot, q.ball), low = ball[1] < .10 ? tip : 0, Rb = M3.mul(M3.rot([Rq[0], Rq[3], Rq[6]], -low), Rq); put('toes' + n, bone(q.ball, I, ball, Rb)); out['kn' + s] = kn; out['an' + s] = an; out['hip' + s] = hip;
    }
    return out;
  }
  /** Сетка в позе: взвешенное движение костей, затем возврат объёма в суставах. */
  function skin(X, B) {
    const { wi, ww } = Mesh.open(), n = Mesh.N, Y = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) { const o = v * 3, x = X[o], y = X[o + 1], z = X[o + 2]; let a = 0, b = 0, c = 0; for (let k = v * 4; k < v * 4 + 4; k++) { const w = ww[k] / 255; if (!w) break; const m = wi[k] * 12; a += w * (B[m] * x + B[m + 1] * y + B[m + 2] * z + B[m + 9]); b += w * (B[m + 3] * x + B[m + 4] * y + B[m + 5] * z + B[m + 10]); c += w * (B[m + 6] * x + B[m + 7] * y + B[m + 8] * z + B[m + 11]) } Y[o] = a; Y[o + 1] = b; Y[o + 2] = c }
    return Y;
  }
  return { rest, pose, skin, LEN };
})();
