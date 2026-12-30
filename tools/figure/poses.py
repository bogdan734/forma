# Упражнения: поза от начала (t=0) к концу (t=1), снаряды, работающие мышцы, ракурс
from props import *
from body import joints, rot, V, U, X, Y, Z

S = (1, -1); BOOK = {}
def L(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def mir(x, y, z): return {s: V(s * x, y, z) for s in S}
def ex(id, hi, cam=(42, 8), look=(0, .98, 0), win=2.3, loop=False, n=9):
    def deco(f): BOOK[id] = dict(f=f, hi=hi, cam=cam, look=look, win=win, loop=loop, n=n); return f
    return deco

def flat(out=12): t = np.radians(out); return {s: (V(s * np.sin(t), 0, np.cos(t)), -Y) for s in S}
def legs(w=.115, z=0., out=12, y=.088): return dict(feet=mir(w, y, z), foot=flat(out), knees=mir(np.sin(np.radians(out)) * 1.2, 0, 1))
HANG = dict(hands=mir(.285, .845, .030), elbows=mir(.6, 0, -1), grip={s: Z for s in S}, palm={s: V(-s, 0, 0) for s in S})
def man(**k): return {**dict(pelvis=(0, .968, 0), pr=2, cr=-3, hr=1), **HANG, **legs(), **k}

def low(t, y=.505, z=-.215, lean=(4, 34), w=.155, out=22):
    """Присед: t это глубина."""
    q = legs(w, .02, out); q['knees'] = {s: V(s * .62, 0, 1) for s in S}; return man(pelvis=(0, L(.965, y, t), L(-.01, z, t)), pr=L(4, lean[1] + 4, t), cr=L(*lean, t), hr=L(2, 8, t), **q)
def hold(p, hands, **k): p.update(hands=hands, **k); return p
def fold(t, ang=68, back=-.29, y=.885, w=.11, out=8, knee=0.):
    """Наклон: таз назад, спина ровная."""
    return man(pelvis=(0, L(.966, y - knee, t), L(0, back, t)), pr=L(2, ang, t), cr=L(-3, ang - 2, t), hr=L(0, ang - 24, t), **legs(w, .0, out))
def under(p, x, z, drop=.622):
    """Прямые руки: кисть под плечом, но у ног."""
    J = joints(p); return {s: V(s * x, J[f'sh{s}'][1] - np.sqrt(max(drop ** 2 - (J[f'sh{s}'][2] - z) ** 2 - .06 ** 2, .01)), z) for s in S}
def lying(y=.142, z=0., tilt=0., **k):
    """На спине, голова в сторону -z."""
    return {**dict(pelvis=(0, y, z), base=rot(X, -90), pr=tilt, cr=tilt, hr=tilt + 6), **HANG, **legs(), **k}
def line(sh, za, ya=.172, ankle=None, sag=0.):
    """Планка: тело прямой линией от носков к плечам. sh: высота плеч, za: где стоят стопы."""
    D = 1.378; a = np.arcsin(np.clip((sh - ya) / D, -1, 1)); d = V(0, np.sin(a), np.cos(a)); an = V(0, ya, za); P = an + d * .880 - V(0, sag, 0); B = rot(X, 90 - np.degrees(a)); toe = U(V(0, -1, .0)); 
    return dict(pelvis=P, base=B, pr=0, cr=0, hr=-12, feet={s: an + X * s * .085 for s in S}, foot={s: (toe, U(V(0, 0, -1))) for s in S}, knees={s: V(0, -1, 0) for s in S}, elbows=mir(.55, .1, -1), hands=HANG['hands'], _sh=an + d * D)

# ---------- Присед и ноги ----------
Q = {'qua': 1, 'glu': .8, 'add': .4, 'low': .25}
def racked(p):
    J = joints(p); Rc = J['Rc']; c = J['C'] + Rc @ V(0, .185, -.130); return hold(p, {s: c + X * s * .30 for s in S}, elbows={s: Rc @ V(s * .35, -1, -.55) for s in S}, grip={s: X for s in S}, palm={s: Rc @ V(0, .3, 1) for s in S}), Kit().bar(c)
@ex('sq', Q, look=(0, .92, 0))
def _(t): return racked(low(t))
@ex('fsq', {'qua': 1, 'glu': .7, 'low': .3, 'abs': .3}, look=(0, .92, 0))
def _(t):
    p = low(t, lean=(2, 20), z=-.17); J = joints(p); Rc = J['Rc']; c = J['C'] + Rc @ V(0, .158, .098); return hold(p, {s: c + X * s * .235 + Rc @ V(0, .01, .01) for s in S}, elbows={s: Rc @ V(s * .1, .3, 1) for s in S}, grip={s: X for s in S}, aim={s: Rc @ V(0, .75, -.6) for s in S}), Kit().bar(c)
def goblet(p):
    J = joints(p); Rc = J['Rc']; c = J['C'] + Rc @ V(0, .045, .215); return hold(p, {s: c + Rc @ V(s * .030, .045, 0) for s in S}, elbows={s: V(s * .5, -1, .1) for s in S}, grip={s: Rc @ V(-s * .25, 1, 0) for s in S}, aim={s: Rc @ V(-s * .55, .6, .45) for s in S}), Kit().db(c, Rc[:, 1], .078, .062)
@ex('gob', Q, look=(0, .92, 0))
def _(t): return goblet(low(t, lean=(2, 22), z=-.18))
def reachy(p, y=.0):
    J = joints(p); return hold(p, {s: J[f'sh{s}'] + V(-s * .05, -.06 + y, .545) for s in S}, elbows=mir(.4, -1, 0), flat={s: (V(-s * .1, 0, 1), Y) for s in S})
@ex('bsq', Q, look=(0, .92, 0))
def _(t): return reachy(low(t, lean=(0, 30))), None
@ex('csq', {'qua': 1, 'glu': .8}, cam=(58, 8), look=(0, .92, -.05))
def _(t): return reachy(low(t, y=.565, z=-.33, lean=(2, 24), w=.13, out=14)), Kit().chair(-.36, .45)
@ex('bpsq', Q, cam=(62, 8), look=(0, .92, 0))
def _(t):
    p = low(t, lean=(4, 34)); J = joints(p); Rc = J['Rc']; return hold(p, {s: J['C'] + Rc @ V(s * .125, .055, .150) for s in S}, elbows={s: V(s * .45, -1, -.1) for s in S}, grip={s: Rc @ V(0, 1, 0) for s in S}), Kit().pack(J['C'] + Rc @ V(0, -.02, -.205), Rc)
@ex('wsit', {'qua': 1, 'glu': .4}, cam=(62, 8), look=(0, .92, 0))
def _(t):
    y = L(.93, .545, t); p = man(pelvis=(0, y, -.30), pr=0, cr=0, hr=0, **legs(.12, L(.10, .135, t), 6)); return hold(p, mir(.20, y + .02, -.02) if t > .99 else {s: L((s * .27, .86 + y - .93, -.24), (s * .15, .62, .02), t) for s in S}, elbows=mir(.7, 0, -1)), Kit().block((0, .84, -.468), (.36, .84, .02), .035)
@ex('legp', {'qua': 1, 'glu': .7, 'add': .35}, cam=(68, 10), look=(0, .72, .12), win=2.2)
def _(t):
    d = U(V(0, .60, .80)); n = V(0, .80, -.60); P = V(0, .40, -.30); r = L(.79, .43, t); a = P + d * r + n * L(-.02, .10, t); f = a + d * .092
    p = dict(pelvis=P, base=rot(X, -48), pr=0, cr=0, hr=14, feet={s: a + X * s * .13 for s in S}, foot={s: (n, d) for s in S}, knees={s: V(s * .35, 1, -.7) for s in S}, hands=mir(.27, .37, -.16), elbows=mir(1, 0, -.5), grip={s: Z for s in S})
    u = V(0, np.cos(np.radians(48)), -np.sin(np.radians(48))); b = V(0, np.sin(np.radians(48)), np.cos(np.radians(48))); k = Kit().pad(P - b * .185 - u * .06, P - b * .150 + u * .80, .19, .035, b).pad(P + V(0, -.150, -.10), P + V(0, -.090, .22), .19, .035, Y)
    k.box(f, (.27, .20, .018), DARK, .5, .010, np.stack([X, n, d], 1))
    for s in S: q = V(s * .33, .08, -.02); k.leg(q, q + d * 1.32, .022, .16); k.leg(V(s * .27, .30, -.24), V(s * .27, .42, -.08), .016, STEEL); k.leg(f + X * s * .25, q + d * (d @ (f - q)), .020, .16)
    k.leg((-.33, .03, -.45), (-.33, .03, .95), .024); k.leg((.33, .03, -.45), (.33, .03, .95), .024); k.leg((0, .04, -.40), P + V(0, -.16, -.05), .03); k.leg((-.33, .03, -.42), (.33, .03, -.42), .024)
    for s in S: k.leg(V(s * .33, .03, .93), V(s * .33, .84, .98), .022)
    return p, k
def seat(z=0., y=.60, back=0., w=.17):
    """Сиденье со спинкой для тренажёров. y: высота таза."""
    return Kit().pad((0, y - .150, z - .16), (0, y - .150, z + .28), w).pad((0, y - .02, z - .185), (0, y + .58, z - .185 - .58 * np.tan(np.radians(back))), w, .035, Z).leg((0, y - .19, z), (0, .04, z), .035).leg((-.24, .025, z - .16), (.24, .025, z - .16), .024).leg((0, .03, z - .2), (0, .03, z + .45), .028)
@ex('lext', {'qua': 1}, cam=(62, 8), look=(0, .80, .15), win=2.0)
def _(t):
    a = np.radians(L(84, 6, t)); k = V(0, .60, .435); d = V(0, -np.sin(a), np.cos(a)); f = V(0, np.cos(a), np.sin(a)); an = k + d * .425
    p = dict(pelvis=(0, .60, 0), pr=-4, cr=-6, hr=0, feet={s: an + X * s * .09 for s in S}, foot={s: (f, d) for s in S}, knees=mir(0, 1, .4), hands=mir(.24, .52, .04), elbows=mir(1, 0, -1), grip={s: Z for s in S}); q = an + f * .085 - d * .06
    s_ = seat(0, .60, 6).cyl(q - X * .20, q + X * .20, .045, PAD, .4, .02); s_.leg(V(.235, .56, .42), V(.235, 0, 0) + q, .018).leg(V(-.235, .56, .42), V(-.235, 0, 0) + q, .018)
    for s in S: s_.leg((s * .235, .56, .42), (s * .17, .45, .10), .018); s_.leg((s * .24, .52, -.04), (s * .24, .52, .12), .014, STEEL)
    return p, s_
@ex('curlL', {'ham': 1, 'cal': .3}, cam=(66, 12), look=(0, .70, -.15), win=2.1)
def _(t):
    a = np.radians(L(4, 112, t)); y = .64; k = V(0, y - .01, -.44); d = V(0, np.sin(a), -np.cos(a)); f = V(0, -np.cos(a), -np.sin(a)); an = k + d * .425
    p = dict(pelvis=(0, y, 0), base=rot(X, 90), pr=6, cr=2, hr=-14, feet={s: an + X * s * .09 for s in S}, foot={s: (f, d) for s in S}, knees={s: V(0, -1, -.3) for s in S}, hands=mir(.20, .50, .62), elbows=mir(1, -.2, .2), grip={s: Z for s in S}); q = an - f * .085 - d * .05
    s_ = Kit().pad((0, y - .145, -.42), (0, y - .145, .60), .17).cyl(q - X * .20, q + X * .20, .045, PAD, .4, .02).leg((0, y - .19, .40), (0, .04, .40), .035).leg((0, y - .19, -.2), (0, .04, -.2), .035).leg((-.24, .025, .40), (.24, .025, .40), .024).leg((-.24, .025, -.3), (.24, .025, -.3), .024).leg((0, .04, -.3), (0, .04, .4), .024)
    for s in S: s_.leg(V(s * .235, y - .03, -.43), V(s * .235, 0, 0) + q, .018); s_.leg((s * .235, y - .03, -.43), (s * .15, y - .19, -.25), .018); s_.leg((s * .20, .50, .54), (s * .20, .50, .70), .014, STEEL)
    return p, s_

# ---------- Выпады ----------
G1 = {'qua': 1, 'glu': 1, 'add': .3}
def lunge(t, back=-.74, front=.10, y=.60, box=0.):
    b = V(-.10, L(.088, .185, t) + .07 * np.sin(np.pi * t), L(0, back, t)); tilt = np.radians(L(0, 62, t)); 
    return man(pelvis=(0, L(.965, y, t), L(0, -.24, t)), pr=L(2, 6, t), cr=L(-2, 6, t), hr=1, feet={1: V(.10, .088, front * t), -1: b}, foot={1: (V(.05, 0, 1), -Y), -1: (V(-.03, -np.sin(tilt), np.cos(tilt)), V(0, -np.cos(tilt), -np.sin(tilt)))}, knees={1: V(.15, 0, 1), -1: V(-.12, -.2, 1)})
def hips(p):
    J = joints(p); R = J['Rp']; return hold(p, {s: J['P'] + R @ V(s * .168, .085, .030) for s in S}, elbows={s: V(s, .1, -.75) for s in S}, grip={s: R @ V(0, -.2, 1) for s in S}, aim={s: R @ V(-s * .75, -.35, .55) for s in S})
def carry(p, k=None, x=.275):
    J = joints(p); p = hold(p, {s: J[f'sh{s}'] + V(s * .085, -.622, .02) for s in S}); return p, (k or Kit()).dbs(joints(p))
@ex('blun', G1, cam=(60, 8), look=(0, .92, -.20))
def _(t): return hips(lunge(t)), None
@ex('lun', G1, cam=(60, 8), look=(0, .92, -.20))
def _(t): return carry(lunge(t))
def bulg(t):
    tilt = np.radians(100); return man(pelvis=(0, L(.93, .60, t), L(-.05, -.16, t)), pr=L(6, 14, t), cr=L(4, 14, t), hr=4, feet={1: V(.10, .088, .20), -1: V(-.10, .505, -.68)}, foot={1: (V(.05, 0, 1), -Y), -1: (V(0, -.25, -1), V(0, 1, -.2))}, knees={1: V(.15, 0, 1), -1: V(-.12, -1, .8)})
def rear(): return Kit().pad((-.38, .39, -.76), (.22, .39, -.76), .15, .03).leg((-.30, .37, -.76), (-.30, .02, -.76), .025).leg((.14, .37, -.76), (.14, .02, -.76), .025).leg((-.30, .025, -.92), (-.30, .025, -.60), .02).leg((.14, .025, -.92), (.14, .025, -.60), .02)
@ex('bgs', G1, cam=(60, 8), look=(0, .92, -.25))
def _(t): return hips(bulg(t)), rear()
@ex('dbgs', G1, cam=(60, 8), look=(0, .92, -.25))
def _(t): return carry(bulg(t), rear())
@ex('step', G1, cam=(60, 8), look=(0, 1.08, .10), win=2.5)
def _(t):
    h = .38; b = V(-.10, L(.088, .088 + h, min(1, t * 1.05)) + .10 * np.sin(np.pi * t), L(-.18, .30, t ** 1.3)); p = man(pelvis=(0, L(.93, .966 + h, t), L(-.10, .28, t)), pr=L(20, 2, t), cr=L(18, -2, t), hr=4, feet={1: V(.10, .088 + h, .30), -1: b}, foot=flat(5), knees=mir(.12, 0, 1))
    return hips(p), Kit().block((0, h / 2, .34), (.30, h / 2, .24), .06)
@ex('sls', {'qua': 1, 'glu': 1, 'abs': .3}, cam=(56, 8), look=(0, .92, .05))
def _(t):
    p = man(pelvis=(0, L(.965, .565, t), L(0, -.30, t)), pr=L(4, 30, t), cr=L(2, 28, t), hr=4, feet={1: V(.07, .088, .02), -1: L((-.11, .16, .22), (-.11, .40, .54), t)}, foot={1: (V(.05, 0, 1), -Y), -1: (L((0, .2, 1), (0, .8, .6), t), L((0, -1, .2), (0, -.6, .8), t))}, knees=mir(.12, .3, 1)); return reachy(p), Kit().chair(-.36, .45)

# ---------- Наклон и ягодицы ----------
H1 = {'ham': 1, 'glu': .9, 'low': .6}
def front(p, x, z, k=None, bar=True):
    h = under(p, x, z); p = hold(p, h, elbows=mir(.5, 0, -1), grip={s: X for s in S}, palm={s: V(0, 0, -1) for s in S}); k = k or Kit(); return p, (k.bar((0, h[1][1], z)) if bar else k.dbs(joints(p), X))
@ex('dl', {'glu': 1, 'ham': .9, 'low': .8, 'qua': .6, 'tra': .5, 'for': .4}, cam=(52, 8), look=(0, .92, -.05))
def _(t):
    u = 1 - t; y = L(.966, .615, u); a = L(-1, 58, u); p = man(pelvis=(0, y, L(0, -.36, u)), pr=a, cr=a - 2, hr=a * .6, **legs(.12, 0, 10)); J = joints(p); z = L(.075, .085, u); b = max(.225, J['sh1'][1] - .625); return hold(p, {s: V(s * .225, b, z) for s in S}, elbows=mir(.5, 0, -1), grip={s: X for s in S}, palm={s: V(0, 0, -1) for s in S}), Kit().bar((0, b, z))
@ex('rdl', H1, cam=(56, 8), look=(0, .92, -.05))
def _(t): return front(fold(t), .215, L(.095, .100, t))
@ex('drdl', H1, cam=(56, 8), look=(0, .92, -.05))
def _(t): return front(fold(t), .165, L(.125, .135, t), bar=False)
@ex('bprdl', H1, cam=(56, 8), look=(0, .92, -.05))
def _(t):
    p = fold(t); h = under(p, .055, L(.15, .17, t)); p = hold(p, h, elbows=mir(.5, 0, -1), grip={s: X for s in S}); return p, Kit().pack((0, h[1][1] - .235, h[1][2]), np.eye(3))
@ex('srdl', H1, cam=(62, 8), look=(0, .92, -.12))
def _(t):
    p = fold(t, 72, -.10, .93, .06, 4); a = np.radians(L(2, 74, t)); hip = V(-.088, L(.955, .92, t), L(0, -.12, t)); d = V(0, -np.cos(a), -np.sin(a)); p['feet'] = {1: V(.05, .088, 0), -1: hip + d * L(.855, .862, t) + V(0, .05 * np.sin(np.pi * t), 0)}; p['foot'] = {1: (V(0, 0, 1), -Y), -1: (V(0, -np.sin(a), np.cos(a)), d)}; p['knees'] = {1: V(.1, 0, 1), -1: V(0, -1, .6)}; h = under(p, .13, L(.10, .14, t)); return hold(p, h, grip={s: X for s in S}, elbows=mir(.5, 0, -1)), Kit().db(joints(hold(p, h))['grip-1'], X)
@ex('kbs', {'glu': 1, 'ham': .9, 'low': .5, 'fde': .3}, cam=(58, 8), look=(0, .92, .05))
def _(t):
    p = fold(1 - t, 62, -.27, .86, .17, 14); J = joints(p); m = (J['sh1'] + J['sh-1']) / 2; a = np.radians(L(-28, 84, t)); d = V(0, -np.cos(a), np.sin(a)); a0 = np.radians(62 * (1 - t)); c = m + d * .592; p = hold(p, {s: c + X * s * .035 for s in S}, elbows=mir(.6, -.6, -.4), grip={s: X for s in S}); return p, Kit().kb(c, -d)
def bridge(t, y=(.142, .405), z=.0):
    P = L(*y, t); dl = np.degrees(np.arcsin((P - .135) / .498)); s0 = -.498; Pz = s0 + .498 * np.cos(np.radians(dl)); return lying(P, Pz, -dl, hr=-dl * .1 + 4, **{**legs(.12, .36, 8), 'knees': mir(.15, 1, .2)}, hands=mir(.30, .030, -.02), elbows=mir(1, 0, 0), flat={s: (V(0, 0, 1), Y) for s in S})
@ex('br', {'glu': 1, 'ham': .5, 'low': .3}, cam=(66, 14), look=(0, .55, -.15), win=2.0)
def _(t): return bridge(t), None
@ex('sbr', {'glu': 1, 'ham': .7, 'low': .3}, cam=(66, 14), look=(0, .55, -.10), win=2.0)
def _(t):
    p = bridge(t, (.142, .385)); P = V(*p['pelvis']); a = np.radians(L(38, 30, t)); d = V(0, np.sin(a), np.cos(a)); p['feet'][-1] = P + V(-.088, 0, 0) + d * .862; p['foot'][-1] = (V(0, np.cos(a), -np.sin(a)), d); p['knees'][-1] = V(0, 1, 0); return p, None
@ex('hth', {'glu': 1, 'ham': .5, 'qua': .4}, cam=(62, 10), look=(0, .72, -.10), win=2.2)
def _(t):
    P = L(.255, .520, t); dl = L(-34, 2, t); piv = V(0, .52, -.42); r = .36; b = np.radians(dl); d = V(0, np.sin(b), -np.cos(b)) ; Pp = piv - V(0, -np.sin(b), -np.cos(b)) * r; Pp = V(0, .52 + r * np.sin(np.radians(dl)), -.42 + r * np.cos(np.radians(dl)))
    p = lying(Pp[1], Pp[2], -dl, hr=L(34, 22, t), **{**legs(.16, .42, 14), 'knees': mir(.2, 1, .3)}); J = joints(p); c = J['P'] + J['Rp'] @ V(0, .03, .150); k = Kit().bar(c); k.cyl(c - X * .19, c + X * .19, .040, PAD, .3, .02)
    k.pad((-.45, .385, -.52), (.45, .385, -.52), .16, .035).leg((-.36, .36, -.52), (-.36, .02, -.52), .025).leg((.36, .36, -.52), (.36, .02, -.52), .025).leg((-.36, .025, -.70), (-.36, .025, -.34), .02).leg((.36, .025, -.70), (.36, .025, -.34), .02)
    return hold(p, {s: c + X * s * .30 for s in S}, elbows=mir(1, 0, -.6), grip={s: X for s in S}), k
@ex('slc', {'ham': 1, 'glu': .7}, cam=(66, 14), look=(0, .50, .08), win=2.1)
def _(t):
    p = bridge(1, (.142, .33)); z = L(.36, .80, t); y = L(.33, .235, t); dl = np.degrees(np.arcsin((y - .135) / .498)); p.update(pelvis=V(0, y, -.498 + .498 * np.cos(np.radians(dl))), pr=-dl, cr=-dl); tl = np.radians(L(12, 58, t)); p['feet'] = mir(.10, L(.095, .10, t), z); p['foot'] = {s: (V(0, np.sin(tl), np.cos(tl)), V(0, -np.cos(tl), np.sin(tl))) for s in S}; return p, Kit().block((0, .006, z + .02), (.20, .006, .11), .16)
@ex('hyp', {'low': 1, 'glu': .8, 'ham': .7}, cam=(66, 8), look=(0, .85, .10), win=2.2)
def _(t):
    P = V(0, .92, .02); a = np.radians(42); d = V(0, -np.sin(a), -np.cos(a)); an = P + d * .872; ang = L(122, 48, t); p = dict(pelvis=P, pr=L(66, 50, t), cr=ang, hr=ang - 12, feet={s: an + X * s * .10 for s in S}, foot={s: (V(0, -np.cos(a) , np.sin(a)) * 1., d) for s in S}, knees={s: V(0, -1, 1) for s in S}, elbows=mir(1, -.3, .3)); J = joints({**p, 'hands': HANG['hands']}); p = hold(p, {s: J['C'] + J['Rc'] @ V(-s * .07, .06, .145) for s in S}, grip={s: J['Rc'] @ V(0, 1, 0) for s in S}, elbows={s: J['Rc'] @ V(s, -.9, .5) for s in S}); f = V(0, -np.cos(a), np.sin(a)); c = P + d * .16 + f * .135; k = Kit()
    k.box(c, (.17, .035, .14), PAD, .4, .02, np.stack([X, f, d], 1)); q = an - f * .08 - d * .05; k.cyl(q - X * .2, q + X * .2, .042, PAD, .4, .02); foot = an + d * .10; k.box(foot, (.2, .13, .012), DARK, .5, .008, np.stack([X, f, d], 1)); k.leg(foot, c + f * .05, .026); k.leg(c + f * .05, (0, .03, c[2] + .02), .028); k.leg((-.25, .025, c[2] + .02), (.25, .025, c[2] + .02), .024); k.leg((-.25, .025, foot[2]), (.25, .025, foot[2]), .024); k.leg((0, .03, foot[2]), foot, .026); k.leg((0, .03, foot[2]), (0, .03, c[2]), .024); return p, k
