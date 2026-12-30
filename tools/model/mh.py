# Чтение исходников MakeHuman (лицензия CC0): сетка, суставы, веса костей, регулировки
import json
from pathlib import Path
import numpy as np

SRC = Path(__file__).with_name('makehuman')
BODY = 13380  # первые вершины base.obj это тело, дальше вспомогательные формы

def mesh():
    """Вершины, четырёхугольники по группам. Дециметры, x влево от человека, y вверх, z вперёд."""
    v, g, cur = [], {}, ''
    for line in open(SRC / 'base.obj'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'g': cur = g.setdefault(p[1], [])
        elif p[0] == 'f': cur.append([int(x.split('/')[0]) - 1 for x in p[1:]])
    return np.array(v), {k: np.array(f) for k, f in g.items() if f}
def target(name, n):
    """Регулировка: сдвиг каждой вершины."""
    d = np.zeros((n, 3))
    for line in open(SRC / 'targets' / f'{name}.target'):
        if line[0] != '#' and line.strip(): i, *x = line.split(); d[int(i)] += [float(t) for t in x]
    return d
def weights(): return json.loads((SRC / 'default_weights.mhw').read_text())['weights']
