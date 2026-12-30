// Суставы нашей фигуры по кадрам упражнения: эталон, с которым камера сверяет человека
const Joints = (() => {
  const films = {}; let base = null;
  /** Точки кадра для Form: [слева, справа], метры, лицом к камере. */
  const dots = j => Object.fromEntries(['sh', 'el', 'wr', 'hip', 'kn', 'an'].map(k => [k, [1, -1].map(s => [...j[k + s], 1])]));
  return { of: x => films[x] ??= Moves.poses(x).map(p => dots(Rig.pose(base ??= Rig.rest(Mesh.shape('m', {})), p))) };
})();
