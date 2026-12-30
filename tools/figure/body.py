# Скелет: где суставы при заданной позе. Метры, x вправо от атлета, y вверх, z вперёд
import numpy as np

def V(*a): return np.array(a, float)
def U(v): n = np.linalg.norm(v); return v / n if n > 1e-9 else v
def rot(axis, deg):
    a = U(np.asarray(axis, float)); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
X, Y, Z = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)

def mix_rot(A, B, t):
    R = A.T @ B; c = np.clip((np.trace(R) - 1) / 2, -1, 1); ang = np.degrees(np.arccos(c))
    if ang < 1e-4: return A.copy()
    ax = V(R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1])
    return A @ rot(ax, ang * t)

def two_bone(a, c, l1, l2, pole):
    """Локоть между a и c; pole показывает, куда он смотрит."""
    d = c - a; L = np.linalg.norm(d); L2 = min(L, (l1 + l2) * .9985); u = U(d); c2 = a + u * L2
    x = (l1 * l1 - l2 * l2 + L2 * L2) / (2 * L2); h = np.sqrt(max(l1 * l1 - x * x, 1e-8)); p = U(pole - u * pole.dot(u))
    return a + u * x + p * h, c2

UPPER, FORE = .300, .265

def joints(p):
    """p: поза. pelvis (x,y,z), pr (наклон таза вперёд), cr (наклон груди вперёд), hr (наклон головы),
    side/turn (наклон вбок и поворот груди), feet, knees, hands, elbows: по стороне 1 (правая) и -1."""
    P = V(*p['pelvis']); base = p.get('base', np.eye(3))
    Rp = base @ rot(Y, p.get('pyaw', 0)) @ rot(Z, p.get('proll', 0)) @ rot(X, p.get('pr', 0))
    Rc = base @ rot(Y, p.get('pyaw', 0) + p.get('turn', 0)) @ rot(Z, p.get('side', 0)) @ rot(X, p.get('cr', 0)) @ rot(Y, p.get('twist', 0))
    Rh = base @ rot(Y, p.get('hyaw', 0)) @ rot(Z, p.get('hroll', 0)) @ rot(X, p.get('hr', 0))
    W = P + mix_rot(Rp, Rc, .2) @ V(0, .175, 0); C = W + mix_rot(Rp, Rc, .8) @ V(0, .195, 0)
    N = C + Rc @ V(0, .195, -.022); H = N + mix_rot(Rc, Rh, .5) @ V(0, .070, .008) + Rh @ V(0, .095, .012); J = dict(P=P, C=C, H=H, Rp=Rp, Rc=Rc, Rh=Rh)
    for s in (1, -1):
        hand = np.asarray(p['hands'][s], float); pole = np.asarray(p['elbows'][s], float); grip = p.get('grip', {}).get(s); aim = p.get('aim', {}).get(s)
        sh = C + Rc @ (V(s * .172, .128, -.010) + np.asarray(p.get('scap', {}).get(s, (0, 0, 0)), float)); up = max(0, U(hand - sh).dot(Rc @ Y)); sh = sh + Rc @ V(-s * .018 * up, .050 * up, 0); J[f'sh{s}'] = sh
        el, wr = two_bone(sh, hand, UPPER, FORE, pole)
        if grip is not None and p.get('flat', {}).get(s) is None:
            # Кисть держит снаряд: запястье отходит от хвата вдоль предплечья
            g = U(np.asarray(grip, float))
            for _ in range(8): fd = U(wr - el) if aim is None else U(np.asarray(aim, float)); el, wr = two_bone(sh, hand - U(fd - g * fd.dot(g)) * .072, UPPER, FORE, pole)
            aw = U(wr - el) if aim is None else U(np.asarray(aim, float)); J[f'g{s}'] = g; J[f'grip{s}'] = wr + U(aw - g * aw.dot(g)) * .072
        J[f'hip{s}'] = P + Rp @ V(s * .088, -.012, .002)
        toe, sole = p.get('foot', {}).get(s, (Z, -Y)); toe = U(np.asarray(toe, float)); sole = np.asarray(sole, float); J[f'foot{s}'] = (toe, U(sole - toe * sole.dot(toe)))
    return J
