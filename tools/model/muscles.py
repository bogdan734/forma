# Где на теле какая мышца. Для каждой вершины: сколько метров до края мышцы, внутри плюс
import numpy as np

def unit(v): return v / np.linalg.norm(v)
def poly(x, y, pts):
    """Расстояние до края многоугольника со знаком."""
    P = np.array(pts, float); Q = np.roll(P, -1, 0); best = np.full(len(x), 9.); inside = np.zeros(len(x), bool)
    for (ax, ay), (bx, by) in zip(P, Q):
        ex, ey = bx - ax, by - ay; t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); best = np.minimum(best, np.hypot(x - ax - t * ex, y - ay - t * ey))
        if ay != by: inside ^= ((ay > y) != (by > y)) & (x < ax + (y - ay) * ex / ey)
    return np.where(inside, best, -best)
def ramp(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def both(*d, k=.004): return -k * np.log(sum(np.exp(-np.clip(q, -.3, .3) / k) for q in d))  # пересечение со скруглёнными углами

def muscles(X, n, J, arm):
    """X: вершины мужской основы в метрах, рост 1,8. n: нормали. J: суставы левой стороны. arm: доля веса костей руки."""
    x, y, z = np.abs(X[:, 0]), X[:, 1], X[:, 2]; M = np.stack([x, y, z], 1); nz = n[:, 2]; front, back = (nz + .30) * .05, (.30 - nz) * .05; body = (.55 - arm) * .08; R = {}
    def limb(a, b, fwd):
        """Вдоль кости от 0 до 1 и угол вокруг: 0 вперёд, плюс наружу."""
        d = unit(b - a); f = unit(fwd - d * fwd.dot(d)); o = np.cross(d, f); o = o if o[0] > 0 or (abs(o[0]) < .3 and o[1] > 0) else -o; q = M - a; t = q @ d / np.linalg.norm(b - a); return t, np.degrees(np.arctan2(q @ o, q @ f))
    arc = lambda deg, r: np.radians(deg) * r
    R['che'] = both(poly(x, y, [(.008, 1.462), (.05, 1.478), (.12, 1.478), (.165, 1.462), (.196, 1.435), (.207, 1.395), (.190, 1.358), (.160, 1.318), (.125, 1.292), (.085, 1.280), (.045, 1.284), (.008, 1.305)]), front)
    R['abs'] = both(poly(x, y, [(-.02, 1.292), (.045, 1.268), (.064, 1.235), (.066, 1.15), (.060, 1.06), (.044, .985), (.018, .925), (-.02, .915)]), front)
    side = ramp(.10, -.03, z); R['obl'] = both(x - .073, y - (1.000 + .045 * side), 1.262 - .035 * side - y, z + .035, body)
    R['tra'] = np.maximum(both(poly(x, y, [(-.02, 1.615), (.028, 1.610), (.047, 1.565), (.072, 1.538), (.150, 1.510), (.182, 1.492), (.160, 1.474), (.112, 1.456), (.074, 1.425), (.054, 1.36), (.030, 1.26), (.004, 1.165), (-.02, 1.165)]), back, .045 - z), both(poly(x, y, [(.046, 1.575), (.078, 1.545), (.165, 1.520), (.165, 1.500), (.118, 1.497), (.075, 1.508), (.056, 1.535)]), front, .058 - z))
    R['lat'] = both(poly(x, y, [(.200, 1.375), (.192, 1.30), (.165, 1.235), (.145, 1.165), (.100, 1.095), (.056, 1.062), (.050, 1.13), (.058, 1.21), (.084, 1.290), (.120, 1.345), (.155, 1.380)]), (.45 - nz) * .05, (.80 - arm) * .08)
    R['low'] = both(poly(x, y, [(-.02, 1.150), (.004, 1.150), (.022, 1.225), (.044, 1.170), (.050, 1.050), (.066, 1.030), (.030, 1.000), (-.02, .975)]), back)
    R['glu'] = both(poly(x, y, [(.006, 1.000), (.050, 1.026), (.100, 1.046), (.150, 1.020), (.190, .960), (.200, .900), (.176, .858), (.130, .842), (.080, .836), (.030, .846), (.006, .866)]), (.38 - nz) * .06)
    t, a = limb(J['shoulder'], J['elbow'], np.array([0, .25, 1.])); w = 1 - ramp(.02, .55, t); r = .052; lim = both((t + .30) * .29, (.54 - t) * .29, x - .150)
    R['del'] = both(arc(90 + 7 + 27 * w - a, r), arc(a - (90 - 7 - 27 * w), r), lim); R['fde'] = both(arc(90 - 9 - 28 * w - a, r), arc(a - (90 - 13 - 92 * w), r), lim, x - .172 + .10 * (1.50 - y)); up = np.where(a < -90, a + 360, a); R['rde'] = both(arc(up - (90 + 9 + 28 * w), r), arc(90 + 13 + 95 * w - up, r), lim)
    R['bic'] = both(arc(56 - np.abs(a - 2), .046), (t - .30) * .29, (.93 - t) * .29, -np.maximum(R['fde'], R['che']) + .001); R['tri'] = both(arc(76 - np.abs(up - 196), .046), (t - .12) * .29, (.90 - t) * .29, -np.maximum(R['rde'], R['lat']) + .001)
    t, a = limb(J['elbow'], J['hand'], np.array([0, 0, 1.])); R['for'] = both((t + .02) * .27, (.66 - t) * .27, (arm - .5) * .2)
    t, a = limb(J['upper-leg'], J['knee'], np.array([0, 0, 1.])); med = -14 - 56 * ramp(.02, .60, t); r = .078
    R['qua'] = both(arc(98 - a, r), arc(a - med, r), (t - .055 - .10 * ramp(20, -30, a)) * .44, (.90 + .07 * ramp(-20, -55, a) - .05 * ramp(30, 80, a) - t) * .44); up = np.where(a < 0, a + 360, a)
    R['add'] = both(arc(med + 4 - a, r), arc(a + 128, r), (t - .01) * .44, (.60 - t) * .44, .872 - y + .8 * (x - .008)); R['ham'] = both(arc(66 - np.abs(up - 184), r), (.93 - t) * .44, .842 - y)
    t, a = limb(J['knee'], J['ankle'], np.array([0, 0, 1.])); up = np.where(a < 0, a + 360, a); R['cal'] = both(arc(100 - np.abs(up - 184), .055), (t - .02) * .42, (.52 + .09 * ramp(180, 230, up) - t) * .42)
    far = {'bic', 'tri', 'for', 'del', 'fde', 'rde', 'che', 'lat', 'tra'}; return {k: d if k in far else np.minimum(d, body) for k, d in R.items()}
