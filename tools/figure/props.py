# Снаряды и мебель из простых деталей
import numpy as np
from body import V, U, X, Y, Z

DARK, PAD, STEEL, RUB = .05, .028, .42, .022

class Prop:
    """Снаряд: набор деталей. Тон 0..1, блеск 0..1."""
    def __init__(s): s.L = []
    def box(s, c, h, tone=.03, gl=.2, r=.006, R=None): s.L.append((2, np.asarray(c, float), np.eye(3) if R is None else R, np.asarray(h, float), r, tone, gl)); return s
    def cyl(s, a, b, rad, tone=.03, gl=.2, r=.004, ring=False):
        a, b = np.asarray(a, float), np.asarray(b, float); z = U(b - a); x = U(np.cross(Y if abs(z[1]) < .9 else X, z)); s.L.append((3, (a + b) / 2, np.stack([x, np.cross(z, x), z], 1), V(rad, rad, np.linalg.norm(b - a) / 2), r, tone, gl)); return s
    def rod(s, a, b, r1, r2=None, tone=.03, gl=.2): s.L.append((1, np.asarray(a, float), np.asarray(b, float), r1, r1 if r2 is None else r2, tone, gl)); return s
    def ring(s, c, axis, rad, r, tone=.03, gl=.2): z = U(np.asarray(axis, float)); x = U(np.cross(Y if abs(z[1]) < .9 else X, z)); s.L.append((4, np.asarray(c, float), np.stack([x, np.cross(z, x), z], 1), V(rad, rad, rad), r, tone, gl)); return s

class Kit(Prop):
    def bar(s, c, axis=X, plates=(.225, .034), half=1.02):
        c = np.asarray(c, float); s.cyl(c - axis * half, c + axis * half, .0145, STEEL, .9, .003)
        for q in (1, -1):
            s.cyl(c + axis * q * .655, c + axis * q * .675, .030, .30, .8); r, w = plates; x = .68
            for k in range(2 if r > .2 else 1):
                s.cyl(c + axis * q * x, c + axis * q * (x + w), r, RUB, .35, .010); s.cyl(c + axis * q * (x - .001), c + axis * q * (x + w + .001), .052, .20, .8, .004); s.ring(c + axis * q * (x + w), axis, r * .8, .0045, .05, .3); x += w + .003
            s.cyl(c + axis * q * .675, c + axis * q * half, .0245, .40, .9, .003)
        return s
    def db(s, c, axis=X, r=.062, w=.062):
        c, axis = np.asarray(c, float), U(np.asarray(axis, float)); s.cyl(c - axis * .075, c + axis * .075, .0150, STEEL, .9, .002)
        for q in (1, -1): s.cyl(c + axis * q * .066, c + axis * q * (.066 + w), r, RUB, .5, .012); s.cyl(c + axis * q * (.066 + w - .002), c + axis * q * (.067 + w), r * .55, .12, .6, .001)
        return s
    def dbs(s, J, axis=None):
        for q in (1, -1): s.db(J[f'grip{q}'], J[f'g{q}'] if axis is None else axis)
        return s
    def kb(s, c, up=Y):
        c, up = np.asarray(c, float), U(np.asarray(up, float)); b = c - up * .155; s.cyl(b - up * .085, b - up * .075, .055, RUB, .4); s.rod(b, b + up * .002, .094, .094, RUB, .5); x = U(np.cross(up, Z if abs(up[2]) < .9 else X))
        for q in (1, -1): s.rod(b + x * q * .060 + up * .055, c + x * q * .050, .0150, .0140, DARK, .6)
        s.rod(c - x * .050, c + x * .050, .0150, .0150, DARK, .6); return s
    def pad(s, a, b, w=.15, t=.035, up=Y):
        """Мягкая плоскость от a до b, шириной 2w."""
        a, b = np.asarray(a, float), np.asarray(b, float); z = U(b - a); up = U(up - z * np.dot(up, z)); x = np.cross(up, z); s.box((a + b) / 2, (w, t, np.linalg.norm(b - a) / 2), PAD, .45, .018, np.stack([x, up, z], 1)); return s
    def leg(s, a, b, r=.020, tone=DARK): s.rod(a, b, r, r, tone, .5); return s
    def bench(s, z0, z1, y=.42, w=.14):
        s.pad((0, y - .035, z0), (0, y - .035, z1), w); m = .16
        for z in (z0 + m, z1 - m): s.leg((0, y - .08, z), (0, .05, z)); s.leg((-.20, .025, z), (.20, .025, z), .022)
        s.leg((0, .06, z0 + m), (0, .06, z1 - m), .018); return s
    def chair(s, z, y=.45, d=.21, w=.21, back=True, x=0, face=1):
        """Стул: сиденье с центром в z, спинка сзади (face: куда смотрит сидящий)."""
        s.box((x, y - .018, z), (w, .018, d), .10, .3, .012)
        for a in (1, -1):
            for b in (1, -1): s.leg((x + a * (w - .02), y - .03, z + b * (d - .02)), (x + a * (w - .005), .012, z + b * (d + .005)), .013, .16)
        if back:
            for a in (1, -1): s.leg((x + a * (w - .02), y, z - face * (d - .015)), (x + a * (w - .02), y + .42, z - face * (d + .04)), .013, .16)
            s.box((x, y + .33, z - face * (d + .03)), (w - .01, .085, .010), .10, .3, .009)
        return s
    def block(s, c, h, tone=.07): s.box(c, h, tone, .3, .012); return s
    def cable(s, a, b, r=.0042, tone=.42): s.rod(a, b, r, r, tone, .7); return s
    def band(s, a, b, r=.0085): s.rod(a, b, r, r, .34, .35); return s
    def tower(s, z, y, x=0, h=2.05):
        """Стойка блока: рама, плитки, ролик на высоте y."""
        q = 1 if z > 0 else -1; zz = z + q * .10
        for a in (1, -1): s.box((x + a * .13, h / 2, zz), (.022, h / 2, .028), DARK, .5, .008)
        s.box((x, h, zz), (.152, .022, .028), DARK, .5, .008); s.box((x, .03, zz), (.17, .03, .10), DARK, .5, .010)
        for k in range(9): s.box((x, .12 + k * .046, zz + q * .03), (.095, .019, .035), .035, .5, .004)
        s.cyl((x - .012, y, z + q * .03), (x + .012, y, z + q * .03), .045, .20, .7); s.box((x, y, zz), (.03, .06, .04), DARK, .5, .008); return s
    def pack(s, c, R):
        """Рюкзак: c центр, R оси тела."""
        c = np.asarray(c, float); s.box(c, (.150, .205, .075), .085, .25, .060, R); s.box(c + R @ V(0, -.055, -.080), (.110, .095, .028), .065, .25, .026, R); s.ring(c + R @ V(0, .205, .02), R[:, 2], .035, .008, .10, .3); return s
