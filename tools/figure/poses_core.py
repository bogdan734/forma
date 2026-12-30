# Икры, корпус, кардио, баланс и разминка
from poses import *
from poses_upper import hang, bar, line, sit
pi = np.pi
def wave(t): return .5 - .5 * np.cos(2 * pi * t)

# ---------- Икры ----------
def toes(t, h=.10, x=.09, one=False):
    a = np.radians(L(-14, 36, t)); d, u = V(0, -np.sin(a), np.cos(a)), V(0, np.cos(a), np.sin(a)); B = V(0, h, .11); an = B - d * .105 + u * .088; p = man(pelvis=(0, an[1] + .878, an[2] - .005), pr=1, cr=-2, feet={s: an + X * s * x for s in S}, foot={s: (d, -u) for s in S})
    if one: p['pelvis'] = (.05, an[1] + .878, an[2] - .005); p['feet'][-1] = V(-.05, an[1] + .28, an[2] - .36); p['foot'][-1] = (V(0, -.8, -.6), V(0, .6, -.8)); p['knees'][-1] = V(0, -.2, 1)
    return p, Kit().block((0, h / 2, .19), (.24, h / 2, .13), .06)
@ex('calf', {'cal': 1}, cam=(118, 8), look=(0, 1.0, 0), win=2.3)
def _(t): return toes(t)
@ex('scalf', {'cal': 1}, cam=(118, 8), look=(0, 1.0, 0), win=2.3)
def _(t):
    p, k = toes(t, one=True); p['hands'][1] = V(.42, 1.12, .20); p['elbows'][1] = V(.5, -1, -.3); p['grip'][1] = Y; return p, k.cyl((.42, 0, .20), (.42, 1.9, .20), .026, DARK, .6)

# ---------- Корпус ----------
def fore(p, x=.18):
    q = p.pop('_sh'); return hold(p, mir(x, .036, q[2] + .245), elbows=mir(.05, -1, -.2), flat={s: (V(-s * .25, 0, 1), Y) for s in S})
@ex('pl', {'abs': 1, 'obl': .7, 'del': .3, 'qua': .3}, cam=(60, 12), look=(0, .34, -.12), win=2.1)
def _(t): return fore(line(.340, -.92, .172, sag=.115 * (1 - t))), None
@ex('spl', {'obl': 1, 'abs': .5, 'glu': .4}, cam=(52, 12), look=(0, .42, -.10), win=2.1)
def _(t):
    an, sh = V(0, .10, -.92), .505; a = np.arcsin((sh - .10) / 1.378); d = V(0, np.sin(a), np.cos(a)); B = np.stack([V(0, np.cos(a), -np.sin(a)), d, X], 1); P = an + d * .88 - V(0, .20 * (1 - t), 0); p = dict(pelvis=P, base=B, pr=0, cr=0, side=L(-9, 0, t), hr=0, feet={1: an + V(.02, .055, 0), -1: an + V(0, -.040, 0)}, foot={s: (X, -d) for s in S}, knees={s: X for s in S}, elbows=HANG['elbows'], hands=HANG['hands']); J = joints(p); e = J['sh-1']
    return hold(p, {1: J['P'] + B @ V(.150, .11, .03), -1: V(e[0] + .255, .036, e[2] + .02)}, elbows={1: V(.3, 1, .4), -1: V(0, -1, 0)}, grip={1: X}, flat={-1: (V(1, 0, 0), Y)}), None
@ex('bug', {'abs': 1, 'obl': .5}, cam=(64, 16), look=(0, .42, 0), win=2.2, loop=True, n=14)
def _(t):
    p = lying(.135); a = {1: wave(min(t * 2, 1)), -1: wave(max(t * 2 - 1, 0))}; J = joints(p); hd, ft, fo = {}, {}, {}
    for s in S:
        u = np.radians(L(0, 82, a[s])); hd[s] = J[f'sh{s}'] + V(0, np.cos(u), -np.sin(u)) * .60; o = a[-s]; hip = J[f'hip{s}']; ft[s] = hip + L((0, .435, .415), (0, .055, .862), o); q = np.radians(L(8, 78, o)); fo[s] = (V(0, 1, 0), V(0, 0, 1))
    return hold(p, hd, elbows=mir(1, 0, 0), grip={s: Z * 1 + Y * 0 for s in S}, feet=ft, foot=fo, knees=mir(0, 1, 0)), None
def four(**k): return {**dict(pelvis=(0, .510, -.25), base=rot(X, 90), pr=0, cr=0, hr=-16, feet=mir(.10, .095, -.66), foot={s: (V(0, -.30, -1), V(0, 1, -.30)) for s in S}, knees=mir(0, -1, 0), hands=mir(.175, .030, .275), elbows=mir(.5, 0, -1), flat={s: (Z, Y) for s in S}), **k}
@ex('bd', {'low': 1, 'glu': .8, 'abs': .5, 'del': .3}, cam=(60, 12), look=(0, .45, -.05), win=2.2, loop=True, n=14)
def _(t):
    p = four(pelvis=(0, .545, -.25), cr=-3); a = {1: wave(min(t * 2, 1)), -1: wave(max(t * 2 - 1, 0))}; J = joints(p)
    for s in S:
        p['hands'][s] = L(p['hands'][s], J[f'sh{s}'] + V(0, .06, .545), a[s]) + V(0, 0, 0); p['flat'][s] = (V(0, 0, 1), L(Y, V(-s, .2, 0), a[s])); o = a[-s]; hip = J[f'hip{s}']; p['feet'][s] = L(p['feet'][s], hip + V(0, .02, -.862), o) - V(0, .06 * np.sin(pi * o), 0); p['foot'][s] = (L((0, -.30, -1), (0, -1, -.25), o), L((0, 1, -.30), (0, .25, -1), o)); p['knees'][s] = V(0, -1, .001)
    return p, None
def crunchy(cr, hr, **k):
    p = bridge(0, z=0); p.update(cr=cr, hr=hr, **k); p.pop('flat'); J = joints(p); R = J['Rh']; return hold(p, {s: J['H'] + R @ V(s * .10, -.01, -.045) for s in S}, elbows={s: J['Rc'] @ V(s, .15, .25) for s in S}, grip={s: R @ V(0, 1, 0) for s in S}, aim={s: R @ V(-s * .8, .3, -.5) for s in S}), None
@ex('crn', {'abs': 1}, cam=(64, 14), look=(0, .42, -.10), win=2.0)
def _(t): return crunchy(L(2, 40, t), L(10, 48, t))
@ex('lgr', {'abs': 1, 'obl': .3}, cam=(64, 14), look=(0, .45, .05), win=2.1)
def _(t):
    p = lying(L(.138, .235, t), L(0, -.05, t), 0, pr=L(0, -34, t), hands=mir(.30, .030, -.02), elbows=mir(1, 0, 0), flat={s: (Z, Y) for s in S}); J = joints(p)
    for s in S: h = J[f'hip{s}']; p['feet'][s] = h + L((0, .22, .82), (0, .50, -.02), t); p['foot'][s] = (L((0, 1, -.1), (0, .6, -.8), t), L((0, .25, 1), (0, .8, .6), t))
    p['knees'] = {s: L((0, 1, .1), (0, .2, -1), t) for s in S}; return p, None
@ex('hlr', {'abs': 1, 'obl': .3, 'for': .3}, cam=(48, 5), look=(0, 1.24, 0), win=2.7)
def _(t):
    p = hang(1.150, t=0.); p.update(pr=L(0, -34, t), cr=L(-4, 4, t), hr=L(-6, 8, t), pelvis=(0, L(1.150, 1.175, t), L(-.04, .03, t))); J = joints(p)
    for s in S: h = J[f'hip{s}']; p['feet'][s] = h + L((-s * .01, -.862, .02), (-s * .02, .02, .47), t); p['foot'][s] = (L((0, -.5, 1), (0, -.15, 1), t), L((0, -1, -.5), (0, -1, -.15), t)); p['knees'][s] = L((0, 0, 1), (0, 1, .4), t)
    return p, bar()
@ex('plf', {'obl': 1, 'abs': .8, 'del': .3}, cam=(24, 7), look=(.25, .98, 0), win=2.3)
def _(t):
    p = low(.16, lean=(2, 10), z=-.12, w=.15); J = joints(p); c = J['C']; z = L(.16, .56, t); p = hold(p, {s: V(s * .012, c[1] - .02 - s * .035, c[2] + z) for s in S}, elbows=mir(.8, -.7, -.3), grip={s: Y for s in S}, aim={s: V(-s * .35, 0, 1) for s in S}); q = V(1.12, c[1] - .02, c[2] + .10); g = joints(p); m = (g['grip1'] + g['grip-1']) / 2; return p, Kit().band(m, q).leg(m - Y * .07, m + Y * .07, .015, .12).cyl((1.14, 0, q[2]), (1.14, 1.95, q[2]), .028, DARK, .6)
@ex('abd', {'glu': 1, 'obl': .3}, cam=(40, 12), look=(0, .36, -.10), win=2.1)
def _(t):
    d = Z; B = np.stack([Y, Z, X], 1); P = V(0, .165, -.10); p = dict(pelvis=P, base=B, pr=0, cr=0, side=4, hr=0, hroll=14, hands=HANG['hands'], elbows=HANG['elbows'], feet=HANG['hands']); an = V(0, .075, -.96); a = np.radians(L(4, 38, t)); p['feet'] = {-1: an, 1: P + V(0, .088, 0) + V(0, np.sin(a), -np.cos(a)) * .862}; p['foot'] = {-1: (X, -Z), 1: (X, V(0, np.sin(a), -np.cos(a)))}; p['knees'] = {s: X for s in S}; J = joints(p)
    return hold(p, {1: V(.30, .030, .30), -1: J['H'] + V(-.02, -.115, .13)}, elbows={1: V(.3, 1, .2), -1: V(.6, -.3, 1)}, flat={1: (V(.2, 0, 1), Y), -1: (V(-.4, 0, -.8), Y)}), None

# ---------- Кардио ----------
def gait(f, stride=.30, lift=.11, duty=.60, knee=1., y=.957, bob=.012, w=.075, kick=0.):
    ft, fo = {}, {}
    for s in S:
        q = (f + (0 if s == 1 else .5)) % 1
        if q < duty: r = q / duty; z = stride * (1 - 2 * r); up = max(0, (r - .62) / .38); a = np.radians(-14 * max(0, 1 - r * 6) + 40 * up ** 1.4); yy = .088 + .085 * np.sin(a) if a > 0 else .088 + .02 * max(0, 1 - r * 6)
        else: r = (q - duty) / (1 - duty); e = r * r * (3 - 2 * r); z = -stride + 2 * stride * e; yy = .088 + lift * np.sin(pi * r) + .055 * (1 - r) ** 2 + kick * np.sin(pi * min(1, r * 1.3)) ** 2; a = np.radians(L(40, -14, e) + kick * 90 * np.sin(pi * min(1, r * 1.4)))
        ft[s] = V(s * w, yy, z - .02); fo[s] = (V(s * .06, -np.sin(a), np.cos(a)), V(0, -np.cos(a), -np.sin(a)))
    return dict(feet=ft, foot=fo, knees=mir(.05, 0, 1), pelvis=(0, y + bob * np.cos(4 * pi * f + pi), 0))
def arms(f, amp=26, bend=12, x=.20):
    def g(J):
        h, e = {}, {}
        for s in S: a = np.radians(-s * amp * np.cos(2 * pi * f) + (4 if bend < 40 else -14)); sh = J[f'sh{s}']; el = sh + V(s * .035, -np.cos(a) * .30, np.sin(a) * .30); b = a + np.radians(bend); h[s] = el + V(-s * .03, -np.cos(b) * .335, np.sin(b) * .335); e[s] = V(s * .25, 0, -1)
        return dict(hands=h, elbows=e, grip={s: V(0, .3, 1) if bend < 40 else V(-s * .2, 1, .3) for s in S}, palm={s: V(-s, 0, 0) for s in S})
    return g
def walk(f, lean=3, amp=20, bend=16, **k): p = man(**{**gait(f, **k), 'pr': lean, 'cr': lean - 3, 'pyaw': 5 * np.cos(2 * pi * f), 'turn': -9 * np.cos(2 * pi * f)}); p.update(arms(f, amp, bend)(joints(p))); return p
@ex('wlk', {'cal': .7, 'qua': .5, 'glu': .5, 'ham': .5}, cam=(62, 6), look=(0, .95, 0), win=2.1, loop=True, n=14)
def _(t): return walk(t), None
@ex('car', {'for': 1, 'tra': .8, 'abs': .6, 'glu': .3}, cam=(44, 6), look=(0, .95, 0), win=2.1, loop=True, n=14)
def _(t):
    p = walk(t, 1, stride=.22, lift=.08); J = joints(p); p = hold(p, {s: J[f'sh{s}'] + V(s * .10, -.622, .02) for s in S}, grip={s: Z for s in S}, elbows=mir(.4, 0, -1)); return p, Kit().dbs(joints(p), Z)
@ex('run', {'cal': .8, 'qua': .7, 'glu': .7, 'ham': .7}, cam=(66, 6), look=(0, .98, 0), win=2.2, loop=True, n=14)
def _(t): p = walk(t, 9, amp=36, bend=92, stride=.34, lift=.20, duty=.36, y=.985, bob=.030, kick=.16); return p, None
@ex('bike', {'qua': 1, 'glu': .6, 'cal': .5, 'ham': .4}, cam=(62, 8), look=(0, .85, .12), win=2.1, loop=True, n=14)
def _(t):
    P = V(0, 1.03, -.22); c = V(0, .36, .12); ft, k = {}, Kit()
    for s in S: a = -2 * pi * t + (0 if s == 1 else pi); q = c + V(s * .10, np.cos(a) * .165, np.sin(-a) * .165); ft[s] = q + V(0, .098, -.055); k.box(q, (.045, .010, .05), .12, .5, .006).leg(q - V(s * .035, 0, 0), c + V(s * .055, 0, 0), .012, STEEL)
    p = man(pelvis=P, pr=26, cr=30, hr=6, feet=ft, foot={s: (V(0, -.12, 1), V(0, -1, -.12)) for s in S}, knees=mir(.05, .4, 1), hands=mir(.20, 1.17, .42), elbows=mir(.5, -1, -.4), grip={s: V(-s * .35, 0, 1) for s in S}); w = V(0, .40, .56)
    k.cyl(w - X * .035, w + X * .035, .255, DARK, .5, .012).cyl(w - X * .037, w + X * .037, .20, .10, .6, .004).cyl(c - X * .04, c + X * .04, .10, DARK, .5).pad((0, P[1] - .135, -.36), (0, P[1] - .135, -.06), .085, .030).leg((0, P[1] - .17, -.24), (0, .45, -.10), .026).leg((0, .45, -.10), c, .034).leg((0, .45, -.10), (0, .06, -.42), .030).leg(c, w, .030).leg(w, (0, .06, .72), .030).leg(w, (0, 1.14, .42), .028).leg((-.20, 1.17, .42), (.20, 1.17, .42), .018, DARK).leg((-.25, .03, -.42), (.25, .03, -.42), .026).leg((-.25, .03, .72), (.25, .03, .72), .026).box((0, 1.30, .47), (.09, .06, .012), .12, .6, .010, rot(X, -25)); return p, k
@ex('rowe', {'qua': .8, 'lat': .8, 'glu': .6, 'tra': .5, 'bic': .4}, cam=(64, 9), look=(0, .62, .12), win=2.3)
def _(t):
    g = min(1, t * 1.25); r = max(0, (t - .35) / .65); z = L(-.05, -.42, g); P = V(0, .46, z); p = dict(pelvis=P, pr=L(28, -18, t), cr=L(34, -20, t), hr=L(6, -6, t), feet=mir(.09, .30, .43), foot={s: (V(0, .72, .69), V(0, -.69, .72)) for s in S}, knees=mir(.08, 1, .2), **HANG); J = joints(p); h = {s: L(V(s * .11, .74, .50), J['C'] + J['Rc'] @ V(s * .11, -.08, .150), r) for s in S}
    if r < .02: h = {s: J[f'sh{s}'] + U(V(s * .11, .72, 1.0) - J[f'sh{s}']) * .628 for s in S}
    p = hold(p, h, elbows=mir(.4, -.7, -1), grip={s: X for s in S}); J = joints(p); m = (J['grip1'] + J['grip-1']) / 2; k = Kit().leg(J['grip-1'] - X * .05, J['grip1'] + X * .05, .015, .16).cable(m, (0, .58, .82)).box((0, .30, 0), (.030, .022, .78), STEEL, .7, .008).pad((0, .345, z - .13), (0, .345, z + .13), .13, .022).leg((-.22, .03, -.72), (.22, .03, -.72), .024).leg((0, .29, -.72), (0, .04, -.72), .026)
    k.cyl((-.05, .45, .92), (.05, .45, .92), .25, DARK, .5, .014).cyl((-.052, .45, .92), (.052, .45, .92), .19, .10, .5, .004).leg((-.24, .03, .92), (.24, .03, .92), .026).leg((0, .22, .92), (0, .04, .92), .03).box((0, .285, .50), (.17, .13, .012), DARK, .5, .008, rot(X, 44)); return p, k
@ex('mcl', {'abs': 1, 'qua': .5, 'del': .4}, cam=(62, 12), look=(0, .45, -.10), win=2.2, loop=True, n=12)
def _(t):
    a = line(.575, -.92); z = a['_sh'][2]; p = line(.575, -.92); p.pop('_sh'); p['pelvis'] = V(*p['pelvis']) + V(0, .05, 0); p = hold(p, mir(.225, .028, z + .015), elbows=mir(.5, 0, -1), flat={s: (Z, Y) for s in S}); J = joints(p)
    for s in S:
        o = wave((t + (0 if s == 1 else .5)) % 1) ** 1.2; p['feet'][s] = L(p['feet'][s], J[f'hip{s}'] + V(0, -.36, .06), o) + V(0, .03 * np.sin(pi * o), 0); p['foot'][s] = (L((0, -1, 0), (0, -.85, .5), o), L((0, 0, -1), (0, -.5, -.85), o)); p['knees'][s] = L((0, -1, .1), (0, -.3, 1), min(1, o * 1.5))
    return p, None
@ex('rope', {'cal': 1, 'qua': .4, 'for': .3}, cam=(40, 5), look=(0, 1.02, 0), win=2.5, loop=True, n=12)
def _(t):
    h = .085 * max(0, np.cos(2 * pi * t)); a = np.radians(28 * (h / .085)); p = man(pelvis=(0, .945 + h, 0), pr=3, cr=0, feet=mir(.07, .10 + h * 1.02, .0), foot={s: (V(0, -np.sin(a), np.cos(a)), V(0, -np.cos(a), -np.sin(a))) for s in S}, hands=mir(.40, 1.0 + h * .5, .13), elbows=mir(.25, -.4, -1), grip={s: V(s, -.15, .25) for s in S}); J = joints(p); k = Kit(); e = {s: J[f'grip{s}'] + U(V(s, -.15, .25)) * .10 for s in S}; ph = 2 * pi * t; pts = []
    for s in S: k.leg(J[f'grip{s}'] - U(V(s, -.15, .25)) * .05, e[s], .012, .30)
    for j in range(15): u = j / 14; m = L(e[-1], e[1], u); r = np.sin(pi * u) ** .62; pts.append(m + V(0, -np.cos(ph), np.sin(-ph)) * r * (.985 if np.cos(ph) > 0 else 1.0 + .06 * -np.cos(ph)))
    for q0, q1 in zip(pts, pts[1:]): k.leg(q0, q1, .0055, .40)
    return p, k

# ---------- Баланс и разминка ----------
@ex('bal', {'glu': .8, 'cal': .6, 'abs': .4}, cam=(38, 7), look=(.05, .95, 0), win=2.2)
def _(t):
    p = man(pelvis=(L(0, .055, t), .966, 0), pr=1, cr=-2, feet={1: V(.085, .088, 0), -1: L((-.10, .088, 0), (-.09, .56, .20), t) + V(0, .02 * np.sin(pi * t), .05 * np.sin(pi * t))}, foot={1: (Z, -Y), -1: (L(Z, (0, -.25, 1), t), L(-Y, (0, -1, -.25), t))}); return hold(p, {-1: V(-.42, L(.93, .93, t), .10), 1: L((.285, .845, .03), (.62, 1.22, .06), t)}, elbows=mir(.4, -.6, -1), grip={-1: Z, 1: L(Z, (.1, 0, 1), t)}, palm={1: V(0, -1, 0) if t > .5 else V(-1, 0, 0), -1: V(0, -1, 0)}), Kit().chair(.10, .45, x=-.44, face=-1)
@ex('ccw', {'low': .8, 'abs': .6, 'tra': .4}, cam=(62, 10), look=(0, .42, -.05), win=2.0)
def _(t):
    k = L(-1, 1, t); return four(pelvis=(0, L(.505, .565, t), -.25), pr=-20 * k, cr=24 * k, hr=L(-48, 40, t)), None
@ex('wgs', {'glu': .7, 'add': .6, 'obl': .6, 'tra': .4}, cam=(48, 10), look=(0, .60, .05), win=2.2)
def _(t):
    p = man(pelvis=(0, .50, -.10), base=np.eye(3), pr=62, cr=74, hr=L(50, 20, t), hyaw=L(0, 58, t), twist=L(0, 62, t), feet={-1: V(-.13, .088, .40), 1: V(.10, .172, -.90)}, foot={-1: (V(-.05, 0, 1), -Y), 1: (V(0, -1, .1), V(0, -.1, -1))}, knees={-1: V(-.25, .4, 1), 1: V(0, -1, .5)}); J = joints(p); a = np.radians(L(0, 178, t)); sh = J['sh1']; return hold(p, {-1: V(.0, .030, .46), 1: L(V(.22, .035, .45), sh + V(.10, .60, 0), t) + V(.34, .10, 0) * np.sin(pi * t)}, elbows={-1: V(-.3, 0, -1), 1: V(.4, 0, -1)}, flat={-1: (Z, Y), 1: (L(Z, Y, t), L(Y, (0, 0, 1), t))}), None
@ex('hipf', {'qua': .8, 'glu': .6}, cam=(64, 8), look=(0, .72, .05), win=2.0)
def _(t):
    p = man(pelvis=(0, L(.515, .485, t), L(-.10, .10, t)), pr=L(2, -10, t), cr=L(0, -8, t), hr=-2, feet={1: V(.11, .088, .42), -1: V(-.10, .100, -.62)}, foot={1: (Z, -Y), -1: (V(0, -.3, -1), V(0, 1, -.3))}, knees={1: V(.1, .3, 1), -1: V(0, -1, .6)}); return hips(p), Kit().block((-.10, .010, -.22), (.12, .010, .12), .10)
@ex('armc', {'del': 1, 'tra': .5}, cam=(50, 6), look=(0, 1.08, 0), win=2.5, loop=True, n=14)
def _(t):
    p = man(cr=-3); J = joints(p); a = 2 * pi * t; return hold(p, {s: J[f'sh{s}'] + V(s * (.12 + .07 * np.cos(a)), -np.cos(a) * .575, np.sin(a) * .56) for s in S}, elbows=mir(.5, 0, -1), flat={s: (V(s * .15, -np.cos(a), np.sin(a)), V(s, .1, 0)) for s in S}), None
