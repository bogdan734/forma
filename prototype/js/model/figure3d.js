// Фигура целиком: тело человека, одежда и поза → сетки для отрисовки
const Figure = (() => {
  const { N } = Mesh, SOFT = 8; let hold = null;
  /** Кисти, стопы и голову не сглаживаем: там суставы мелкие. */
  function still() { return hold ||= Mesh.share(/^(hand|f\d|foot|toes|head)/).map(s => clamp(s * 1.6, 0, 1)) }
  let under = null; /** Вершины, которые целиком закрыты обувью. */
  function foot() { return under ||= Uint8Array.from(Mesh.share(/^(foot|toes)/), s => s > .9 ? 1 : 0) }
  /** Оси вокруг каждой вершины сглаженной сетки: касательная, нормаль. */
  function frames(S) { const { quads, near } = Mesh.open(), n = Mesh.normals(S, quads, N), t = new Float32Array(N * 3); for (let v = 0; v < N; v++) { const o = v * 3, e = near.to[near.at[v]] * 3; let x = S[e] - S[o], y = S[e + 1] - S[o + 1], z = S[e + 2] - S[o + 2]; const d = x * n[o] + y * n[o + 1] + z * n[o + 2]; x -= n[o] * d; y -= n[o + 1] * d; z -= n[o + 2] * d; const l = 1 / (Math.hypot(x, y, z) || 1); t[o] = x * l; t[o + 1] = y * l; t[o + 2] = z * l } return { n, t } }
  const into = (S, F, v, x, y, z, D, i) => { const o = v * 3, j = i * 3, { n, t } = F, dx = x - S[o], dy = y - S[o + 1], dz = z - S[o + 2], bx = n[o + 1] * t[o + 2] - n[o + 2] * t[o + 1], by = n[o + 2] * t[o] - n[o] * t[o + 2], bz = n[o] * t[o + 1] - n[o + 1] * t[o]; D[j] = dx * t[o] + dy * t[o + 1] + dz * t[o + 2]; D[j + 1] = dx * n[o] + dy * n[o + 1] + dz * n[o + 2]; D[j + 2] = dx * bx + dy * by + dz * bz };
  const back = (S, F, v, D, i, Y, k) => { const o = v * 3, j = i * 3, { n, t } = F, a = D[j], b = D[j + 1], c = D[j + 2]; Y[k] = S[o] + a * t[o] + b * n[o] + c * (n[o + 1] * t[o + 2] - n[o + 2] * t[o + 1]); Y[k + 1] = S[o + 1] + a * t[o + 1] + b * n[o + 1] + c * (n[o + 2] * t[o] - n[o] * t[o + 2]); Y[k + 2] = S[o + 2] + a * t[o + 2] + b * n[o + 2] + c * (n[o] * t[o + 1] - n[o + 1] * t[o]) };
  return {
    /** Человек: форма тела и всё, что на нём надето. */
    person(sex, dials, wear) {
      const { quads, near } = Mesh.open(), all = Mesh.shape(sex, dials), X = all.subarray(0, N * 3), r = Rig.rest(all), n = Mesh.normals(X, quads, N), S = Mesh.smooth(X, near, SOFT, .5, still()), F = frames(S), D = new Float32Array(N * 3); for (let v = 0; v < N; v++) into(S, F, v, X[v * 3], X[v * 3 + 1], X[v * 3 + 2], D, v);
      const hidden = foot().slice(), layers = wear.map(name => { const A = Wear.area(name, sex), C = Wear.make(name, sex, X), L = new Float32Array(C.length); A.ids.forEach((v, i) => { into(S, F, v, C[i * 3], C[i * 3 + 1], C[i * 3 + 2], L, i); if (A.cut[i] > .016) hidden[v] = 1 }); return { name, A, C, D: L } }), show = []; for (let i = 0; i < quads.length; i += 4) if (!(hidden[quads[i]] && hidden[quads[i + 1]] && hidden[quads[i + 2]] && hidden[quads[i + 3]])) show.push(quads[i], quads[i + 1], quads[i + 2], quads[i + 3]);
      const H = { sex, X, r, D, layers, fine: {}, quads: Uint16Array.from(show), rigid: [Wear.shoe(X, r[1], 1), Wear.shoe(X, r[-1], -1), ...(sex === 'f' ? [Wear.bun(r)] : [])] };
      const j = layers.findIndex(l => l.name === 'shirt'); if (j >= 0) { const F = this.posed(H, Moves.poses('hero')[0]), [C] = F.wear[j], b = F.J.chest, c = V3.add(M3.on(b, r.C), [b[9], b[10], b[11]]), T = M3.T(Moves.poses('hero')[0].Rc); layers[j].art = new Float32Array(C.length); for (let i = 0; i < C.length; i += 3) layers[j].art.set(M3.on(T, [C[i] - c[0], C[i + 1] - c[1], C[i + 2] - c[2]]), i) }
      return H;
    },
    /** Тело и одежда в одной позе. */
    posed(H, p, was) {
      const { quads, near } = Mesh.open(), J = Rig.pose(H.r, p, was?.J), Y = Rig.skin(H.X, J.B), S = Mesh.smooth(Y, near, SOFT, .5, still()), F = frames(S), Z = new Float32Array(N * 3); for (let v = 0; v < N; v++) back(S, F, v, H.D, v, Z, v * 3);
      const rigid = H.rigid.map(({ P, tip, quads: Q, bones: [a, b] }) => { const { bones } = Mesh.open(), A = bones[a] * 12, B = bones[b] * 12, C = new Float32Array(P.length), M = J.B; for (let i = 0; i < P.length / 3; i++) for (let c = 0; c < 3; c++) { const g = b => M[b + c * 3] * P[i * 3] + M[b + c * 3 + 1] * P[i * 3 + 1] + M[b + c * 3 + 2] * P[i * 3 + 2] + M[b + 9 + c]; C[i * 3 + c] = g(A) * (1 - tip[i]) + (tip[i] ? g(B) * tip[i] : 0) } return [C, Mesh.normals(C, Q)] });
      return { J, rigid, body: [Z, Mesh.normals(Z, quads, N)], wear: H.layers.map(l => { const C = new Float32Array(l.D.length); l.A.ids.forEach((v, i) => back(S, F, v, l.D, i, C, i * 3)); return [C, Mesh.normals(C, l.A.quads)] }) };
    },
    /** Сетки для видеокарты по всем кадрам движения. hi: мышца → сила подсветки 0..1. fine: вчетверо мельче, для крупного плана. */
    parts(H, frames_, hi = {}, fine = false) {
      const [I, E] = Mesh.glow(hi), [place, front] = Mesh.canon(), st = new Int8Array(N * 4); for (let v = 0; v < N; v++) { st[v * 4] = I[v]; st[v * 4 + 1] = 127; st[v * 4 + 2] = front[v]; st[v * 4 + 3] = E[v] }
      const part = (key, P, st, rs, quads, kind, edge = 0) => { if (!fine) return Gl.part({ frames: P, st, rs, quads, kind, edge }); const T = H.fine[key] ||= Mesh.split(quads, P[0][0].length / 3); return Gl.part({ frames: P.map(([p]) => { const q = T.take(p, 3, true); return [q, Mesh.normals(q, T.quads)] }), st: Int8Array.from(T.take(st, 4)), rs: T.take(rs, 3), quads: T.quads, kind, edge }) };
      return [part('body', frames_.map(f => f.body), st, place, H.quads, 0), ...H.layers.map((l, k) => {
        const m = l.A.ids.length, s = new Int8Array(m * 4), rs = new Float32Array(m * 3);
        l.A.ids.forEach((v, i) => { s[i * 4] = I[v] * .8; s[i * 4 + 1] = 127; s[i * 4 + 3] = E[v]; if (l.art) { const [x, y, z] = l.art.subarray(i * 3, i * 3 + 3), d = z - .012; rs[i * 3] = (800 - Math.atan2(x, .16 + Math.abs(d)) * 559) / 1600; rs[i * 3 + 1] = (300 + (.235 - y) * 2150) / 1800; s[i * 4 + 2] = clamp(d / .05, -1, 1) * 127 } else for (let c = 0; c < 2; c++) rs[i * 3 + c] = l.C[i * 3 + c] - H.r.C[c]; rs[i * 3 + 2] = l.A.cut[i] });
        return part(l.name, frames_.map(f => f.wear[k]), s, rs, l.A.quads, Wear.KIND[l.name].kind, 1);
      }), ...H.rigid.map((q, k) => Gl.part({ frames: frames_.map(f => f.rigid[k]), st: Int8Array.from(q.st), rs: q.P, quads: Uint16Array.from(q.quads), kind: q.kind }))];
    },
  };
})();
