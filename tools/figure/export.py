# Позы и снаряды из описаний на Python → prototype/js/model/moves-data.js. Запуск: python3 export.py
import base64, json
from pathlib import Path
from poses import BOOK, S, V, U, X, Y, Z, HANG, legs, joints, mir
import poses_core, poses_upper  # регистрируют свои упражнения в BOOK
import numpy as np

OUT = Path(__file__).resolve().parents[2] / 'prototype/js/model/moves-data.js'; K = 1e4
# Дорожки по порядку. Для каждой стороны свой набор
SIDE = ['hand', 'elbow', 'scap', 'grip', 'palm', 'aim', 'fwd', 'nrm', 'foot', 'knee', 'toe', 'sole']
def quat(R):
    w = np.sqrt(max(0, 1 + R[0, 0] + R[1, 1] + R[2, 2])) / 2
    if w > .3: q = [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]; return [*(np.array(q) / (4 * w)), w]
    i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; r = np.sqrt(1 + R[i, i] - R[j, j] - R[k, k]); q = [0, 0, 0, (R[k, j] - R[j, k]) / (2 * r)]; q[i] = r / 2; q[j] = (R[j, i] + R[i, j]) / (2 * r); q[k] = (R[k, i] + R[i, k]) / (2 * r); return q
def body(p):
    J = joints(p); T = [J['P'], quat(J['Rp']), quat(J['Rc']), quat(J['Rh'])]
    for s in S:
        f = p.get('flat', {}).get(s); g = lambda k: p.get(k, {}).get(s); toe, sole = J[f'foot{s}']; unset = g('grip') is not None and abs(np.dot(U(V(*g('grip'))), Z)) < .5 and g('palm') is not None and np.allclose(g('palm'), (-s, 0, 0))
        T += [g('hands'), U(V(*g('elbows'))), g('scap'), None if f is not None or g('grip') is None else U(V(*g('grip'))), None if f is not None or unset or g('palm') is None else U(V(*g('palm'))), None if f is not None or g('aim') is None else U(V(*g('aim'))), f and U(V(*f[0])), f and U(V(*f[1])), g('feet'), U(V(*g('knees'))), toe, sole]
    return T
def part(q):
    if q[0] == 1: return [*q[1], *q[2], q[3], q[4]]
    _, c, R, h, r, *_ = q
    if q[0] == 2: return [*c, *quat(R), *h, r]
    if q[0] == 3: return [*(c - R[:, 2] * h[2]), *(c + R[:, 2] * h[2]), h[0], r]
    return [*c, *R[:, 2], h[0], r]
def pack(frames):
    """Дорожка, которая не меняется, хранится один раз."""
    how, out = '', []
    for tr in zip(*frames):
        if any(v is None for v in tr): how += '0'; continue  # нет в каком-то кадре: скелет выберет сам
        a = np.array(tr, float); still = np.ptp(a, 0).max() < 2e-4; how += '1' if still else '2'; out.append((a[:1] if still else a).ravel())
    v = np.round(np.concatenate(out) * K); assert abs(v).max() < 32767; return how, base64.b64encode(v.astype('<i2').tobytes()).decode()
def move(e, n=16):
    B, Q, kit = [], [], None
    for i in range(n):
        p, k = e['f'](i / n if e['loop'] else i / max(1, n - 1)); B.append(body(p)); L = k.L if k else []; Q.append([part(q) for q in L]); kit = [[q[0], round(float(q[-2]), 3), round(float(q[-1]), 2)] for q in L]
    r = dict(n=n, cam=[*e['cam'], *e['look'], e['win']], hi=e['hi'], loop=int(e['loop'])); r['how'], r['d'] = pack(B)
    if kit: r['kit'] = kit; r['khow'], r['kd'] = pack(Q)
    return r
def pose(p): return dict(f=lambda t: (p, None), hi={}, loop=False, cam=(0, 0), look=(0, 0, 0), win=1)
def stand(**k): return {**dict(pelvis=(0, .968, 0), pr=2, cr=-3, hr=1), **HANG, **k}
# Позы для крупной фигуры: главный экран, итог тренировки, карта мышц
SHOT = {
    'hero': stand(pr=4, cr=1, hr=-3, hyaw=-14, hands=mir(.375, .87, .02), elbows=mir(.8, .1, -.9), grip={s: V(-s * .25, 0, 1) for s in S}, **legs(.13, 0, 14)),
    'win': stand(pr=0, cr=-7, hr=-10, hyaw=10, scap={s: V(0, .02, 0) for s in S}, hands=mir(.50, 2.02, .06), elbows=mir(1, -.2, -.3), grip={s: V(-s, .2, 0) for s in S}, palm={s: V(0, 0, 1) for s in S}, **legs(.15, 0, 14)),
    'map': stand(pr=3, cr=0, hr=-2, hands=mir(.385, .835, .055), elbows=mir(.7, 0, -1), grip={s: V(-s * .35, 0, 1) for s in S}, **legs(.14, 0, 12)),
}
if __name__ == '__main__':
    R = {x: move(e) for x, e in BOOK.items()} | {x: move(pose(p), 1) for x, p in SHOT.items()}
    OUT.write_text('// Собрано tools/figure/export.py: позы и снаряды, целые числа по 0,1 мм\nconst MOVES = ' + json.dumps(R, separators=(',', ':'), default=float) + ';\n'); print(len(R), OUT.stat().st_size // 1024, 'КБ')
