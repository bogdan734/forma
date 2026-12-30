# Верх тела: жимы, тяги, руки
from poses import *

P1 = {'che': 1, 'fde': .6, 'tri': .6}
def onbench(y=.42, inc=0., **k):
    """Лёжа на скамье. inc: угол спинки, градусы от горизонтали."""
    return {**dict(pelvis=(0, y + .142, 0), base=rot(X, -90 + inc), pr=0, cr=0, hr=4), **HANG, **legs(.27, .43, 16), 'knees': mir(.45, 1, .6), **k}
def press(p, lo, hi, t, wide, close=None, tuck=.55):
    """Жим от груди вверх от плеч: lo и hi это высота над плечами по нормали груди."""
    J = joints(p); Rc = J['Rc']; close = wide if close is None else close; hd = {}
    for s in S:
        a, b = J['C'] + Rc @ V(s * wide, .055, lo), J[f'sh{s}'] + Rc @ V(s * (close - .172), .0, hi); hd[s] = L(a, b, t) + Rc @ V(0, -.02, 0) * np.sin(np.pi * t)
    return hold(p, hd, elbows={s: Rc @ V(s, -tuck, -.65) for s in S}, grip={s: X for s in S}, aim={s: Rc @ V(0, 0, 1) for s in S}, palm={s: Rc @ V(0, -1, 0) for s in S}), hd
@ex('bp', P1, cam=(58, 14), look=(0, .78, -.05), win=2.3)
def _(t):
    p, h = press(onbench(), .155, .615, t, .33); return p, Kit().bench(-.86, .22).bar((0, h[1][1], h[1][2]))
@ex('dbp', P1, cam=(58, 14), look=(0, .78, -.05), win=2.2)
def _(t):
    p, h = press(onbench(), .150, .605, t, .37, .19); return p, Kit().bench(-.86, .22).dbs(joints(p))
@ex('idbp', {'che': 1, 'fde': .9, 'tri': .6}, cam=(56, 10), look=(0, .85, -.05), win=2.2)
def _(t):
    p, h = press(onbench(.44, 36), .150, .605, t, .37, .19); b = np.radians(36); u = V(0, np.sin(b), -np.cos(b)); n = V(0, np.cos(b), np.sin(b)); P = V(*p['pelvis']); k = Kit().pad(P - n * .150 - u * .05, P - n * .145 + u * .82, .14, .035, n).pad(P + V(0, -.175, -.08), P + V(0, -.155, .26), .14)
    return p, k.leg(P - n * .18 + u * .55, (0, .04, -.52), .026).leg((0, .37, .05), (0, .04, .12), .026).leg((0, .04, -.55), (0, .04, .18), .024).leg((-.24, .025, -.55), (.24, .025, -.55), .022).leg((-.2, .025, .18), (.2, .025, .18), .022).dbs(joints(p))
def sit(y=.60, z=0., lean=0., **k): return {**dict(pelvis=(0, y, z), pr=lean, cr=lean, hr=0), **HANG, **legs(.17, z + .44, 14), 'knees': mir(.35, 1, 1), **k}
@ex('chp', P1, cam=(56, 8), look=(0, .92, .10), win=2.1)
def _(t):
    p, h = press(sit(lean=-6), .150, .600, t, .33, .27, .25); J = joints(p); k = seat(0, .60, 7)
    for s in S: g = J[f'grip{s}']; e = V(s * .43, 1.70, .10); k.leg(e, V(s * .43, g[1] + .16, g[2] - .02), .022).leg(V(s * .43, g[1] + .16, g[2] - .02), V(s * .40, g[1], g[2]), .020).leg(V(s * .40, g[1], g[2]), g - X * s * .06, .015, STEEL).leg(e, (s * .43, 1.70, -.45), .024).leg((s * .43, 1.70, -.45), (s * .43, .03, -.45), .026)
    return p, k.leg((-.43, 1.70, -.45), (.43, 1.70, -.45), .024).leg((-.43, .03, -.45), (.43, .03, -.45), .024)
@ex('fly', {'che': 1, 'fde': .5}, cam=(24, 6), look=(0, 1.02, 0), win=2.4)
def _(t):
    p = man(pr=8, cr=8, hr=4, feet={1: V(.12, .088, .20), -1: V(-.12, .100, -.22)}); J = joints(p); a = np.radians(L(78, 6, t)); h = {s: J[f'sh{s}'] + V(s * (np.sin(a) * .58 - .10 * np.cos(a)), L(-.02, -.18, t), np.cos(a) * .55 + .03) for s in S}; p = hold(p, h, elbows=mir(.9, -.35, -.6), grip={s: Y for s in S}); J = joints(p); k = Kit()
    for s in S: q = V(s * 1.02, 1.72, -.18); k.cable(J[f'grip{s}'], q).cyl(q - Z * .012, q + Z * .012, .045, .20, .7).box((s * 1.08, 1.0, -.18), (.028, 1.0, .028), DARK, .5, .008).box((s * 1.08, .03, -.18), (.05, .03, .22), DARK, .5, .010)
    return p, k
def up(p, x, zh, y=.028, tuck=.8, out=0.):
    """Ладони на опоре под плечами."""
    q = p.pop('_sh'); return hold(p, mir(x, y, zh), elbows=mir(tuck, .35, -1), flat={s: (V(-s * out, 0, 1), Y) for s in S})
def pushup(t, x=.245, y0=.028, top=.575, bot=.205, ya=.172, za=-.92, tuck=.8, out=.15):
    a = line(y0 + top - .028, za, ya); p = line(L(y0 + top - .028, y0 + bot - .028, t), za, ya); return up(p, x, a['_sh'][2] + .015, y0, tuck, out)
@ex('pu', {'che': 1, 'tri': .7, 'fde': .6, 'abs': .3}, cam=(60, 13), look=(0, .45, -.10), win=2.2)
def _(t): return pushup(t), None
@ex('cpu', {'tri': 1, 'che': .7, 'fde': .6, 'abs': .3}, cam=(60, 13), look=(0, .45, -.10), win=2.2)
def _(t): return pushup(t, .125, tuck=.25, bot=.215, out=.3), None
@ex('ipu', P1, cam=(62, 8), look=(0, .72, -.12), win=2.2)
def _(t):
    p = pushup(t, .245, .76, .575, .215, .150, -.86); z = p['hands'][1][2]; return p, Kit().pad((-.55, .72, z + .02), (.55, .72, z + .02), .16, .022).leg((-.46, .70, z + .02), (-.46, .02, z + .02), .026).leg((.46, .70, z + .02), (.46, .02, z + .02), .026).leg((-.46, .025, z - .15), (-.46, .025, z + .19), .022).leg((.46, .025, z - .15), (.46, .025, z + .19), .022)
@ex('kpu', P1, cam=(60, 13), look=(0, .42, -.10), win=2.0)
def _(t):
    D = .945; h = L(.575, .205, t); h0 = .575; a0 = np.arcsin((h0 - .055) / D); a = np.arcsin((h - .055) / D); zk = -.52; d = V(0, np.sin(a), np.cos(a)); kn = V(0, .055, zk); P = kn + d * .447; p = dict(pelvis=P, base=rot(X, 90 - np.degrees(a)), pr=0, cr=0, hr=-12, feet={s: V(s * .06, .30, zk - .34) for s in S}, foot={s: (V(0, .55, -.8), V(0, .8, .55)) for s in S}, knees={s: V(0, -1, 0) for s in S}, elbows=mir(.55, .1, -1), hands=HANG['hands'], _sh=None); return up(p, .245, zk + np.cos(a0) * D + .015, .028, .8, .15), Kit().block((0, .008, zk), (.22, .008, .13), .10)
@ex('dpu', {'che': 1, 'fde': .8, 'tri': .7, 'abs': .3}, cam=(60, 11), look=(0, .55, -.10), win=2.3)
def _(t):
    p = pushup(t, .245, .028, .575, .205, .172 + .42, -.92); return p, Kit().bench(-1.22, -.72, .42, .22)
@ex('bppu', {'che': 1, 'tri': .7, 'fde': .6, 'abs': .3}, cam=(60, 13), look=(0, .45, -.10), win=2.2)
def _(t): p = pushup(t); J = joints(p); return p, Kit().pack(J['C'] + J['Rc'] @ V(0, -.02, -.205), J['Rc'])
@ex('flp', P1, cam=(60, 16), look=(0, .48, -.12), win=2.1)
def _(t):
    p, h = press({**bridge(0), 'hr': 6}, .175, .605, t, .36, .19); p.pop('flat', 0); return p, Kit().dbs(joints(p))
@ex('dips', {'tri': 1, 'che': .8, 'fde': .6}, cam=(48, 6), look=(0, 1.10, 0), win=2.4)
def _(t):
    y = L(1.405, 1.075, t); p = man(pelvis=(0, y, L(-.03, -.13, t)), pr=L(8, 20, t), cr=L(8, 30, t), hr=L(4, 14, t), hands=mir(.29, 1.225, .03), elbows=mir(.25, 0, -1), grip={s: Z for s in S}, aim={s: V(0, -1, 0) for s in S}, feet=mir(.07, y - .70, -.42), foot={s: (V(0, -.6, -.8), V(0, .8, -.6)) for s in S}, knees=mir(0, -.3, 1)); k = Kit()
    for s in S: k.cyl((s * .29, 1.225, -.42), (s * .29, 1.225, .42), .0185, .20, .7).leg((s * .29, 1.225, -.38), (s * .29, .03, -.44), .026).leg((s * .29, 1.225, .38), (s * .29, .03, .44), .026).leg((s * .29, .03, -.55), (s * .29, .03, .55), .026)
    return p, k.leg((-.29, .03, -.44), (.29, .03, -.44), .022)

# ---------- Жим вверх ----------
O1 = {'del': 1, 'fde': 1, 'tri': .7}
def overhead(p, t, wide, close, lo=.08, hi=.612, z=.07):
    J = joints(p); h = {s: L(J[f'sh{s}'] + V(s * (wide - .172), lo, z), J[f'sh{s}'] + V(s * (close - .172), hi, .01), t) + V(s * .03, 0, 0) * np.sin(np.pi * t) for s in S}; return hold(p, h, elbows=mir(.75, -1, .35), grip={s: X for s in S}, aim={s: Y for s in S}, palm={s: Z for s in S}), h
@ex('ohp', O1, cam=(34, 8), look=(0, 1.02, 0), win=2.4)
def _(t):
    p, h = overhead(sit(.60, lean=-4), t, .36, .20); return p, seat(0, .60, 4).dbs(joints(p))
@ex('bohp', {**O1, 'abs': .3}, cam=(40, 6), look=(0, 1.13, 0), win=2.6)
def _(t):
    p, h = overhead(man(pr=0, cr=-4, hr=-2, **legs(.15, 0, 12)), t, .27, .27, .02, .600, .115); return p, Kit().bar((0, h[1][1], h[1][2]))
@ex('bndp', O1, cam=(40, 6), look=(0, 1.08, 0), win=2.5)
def _(t):
    p, h = overhead(man(pr=0, cr=-3, **legs(.15, 0, 12)), t, .33, .22); J = joints(p); k = Kit()
    for s in S: k.band(J[f'grip{s}'], (s * .16, .02, .03)).leg(J[f'grip{s}'] - X * .055, J[f'grip{s}'] + X * .055, .016, .12)
    return p, k.band((-.16, .02, .03), (.16, .02, .03))
def piked(t, ya=.172, za=-.62):
    b = np.radians(L(58, 66, t)); sh = V(0, L(.585, .275, t), L(.30, .46, t)); d = V(0, -np.sin(b), np.cos(b)); P = sh - d * .498; return dict(pelvis=P, base=rot(X, 90 + np.degrees(b)), pr=0, cr=0, hr=L(6, -6, t), feet=mir(.10, ya, za), foot={s: (V(0, -1, .10), V(0, -.1, -1)) for s in S}, knees={s: V(0, .3, 1) for s in S}, hands=mir(.255, .028, .335), elbows=mir(.9, .4, -.6), flat={s: (V(-s * .2, 0, 1), Y) for s in S})
@ex('pike', O1, cam=(64, 8), look=(0, .62, -.05), win=2.0)
def _(t): return piked(t), None
@ex('epike', O1, cam=(64, 8), look=(0, .72, -.12), win=2.2)
def _(t): return piked(t, .172 + .42, -.60), Kit().bench(-.98, -.46, .42, .22)
@ex('lr', {'del': 1, 'tra': .3}, cam=(24, 6), look=(0, .98, 0), win=2.2)
def _(t):
    p = man(pr=4, cr=4); J = joints(p); a = np.radians(L(8, 84, t)); p = hold(p, {s: J[f'sh{s}'] + V(s * (np.sin(a) * .60 + .02), -np.cos(a) * .60, .10) for s in S}, elbows=mir(.2, .1, -1), palm={s: V(0, -1, 0) if t > .5 else V(-s, 0, 0) for s in S}); return p, Kit().dbs(joints(p), Z)

# ---------- Тяги ----------
B1 = {'lat': 1, 'tra': .8, 'rde': .6, 'bic': .5}
def pull(p, a, b, t, el=(.55, -.35, -1), grip=None):
    """Тяга: кисти из a в b (в осях мира, по стороне)."""
    return hold(p, {s: L(a(s), b(s), t) for s in S}, elbows=mir(*el), grip=grip or {s: X for s in S})
def scap(p, t, f=.045, b=-.045): p['scap'] = {s: V(-s * .012 * t, 0, L(f, b, t)) for s in S}; return p
@ex('row', B1, cam=(118, 10), look=(0, .72, .35), win=2.3)
def _(t):
    P = V(0, .52, -.10); p = scap(dict(pelvis=P, pr=L(14, -2, t), cr=L(18, -5, t), hr=0, feet=mir(.12, .42, .70), foot={s: (V(0, .93, -.36), V(0, .36, .93)) for s in S}, knees=mir(.15, 1, .2), **HANG), t); J = joints(p); c = J['C']; y = .80; p = pull(p, lambda s: J[f'sh{s}'] * V(.42, 0, 1) + V(0, L(1.0, y, 1.) + .10, .565), lambda s: V(s * .085, y, c[2] + .155), t, (.35, -.7, -1), {s: Y for s in S}); J = joints(p); g = (J['grip1'] + J['grip-1']) / 2; k = Kit().pad((0, P[1] - .150, P[2] - .20), (0, P[1] - .150, .30), .16).leg((0, P[1] - .19, -.10), (0, .04, -.10), .035).leg((0, .04, -.25), (0, .04, 1.05), .030).leg((-.24, .025, -.2), (.24, .025, -.2), .022)
    for s in S: k.leg(J[f'grip{s}'] - Y * .055, J[f'grip{s}'] + Y * .055, .014, STEEL).leg(J[f'grip{s}'] - Y * .055, g + V(0, 0, .12), .008, STEEL).leg(J[f'grip{s}'] + Y * .055, g + V(0, 0, .12), .008, STEEL)
    k.box((0, .43, .80), (.24, .13, .015), DARK, .5, .008, rot(X, -22)); k.leg((0, .43, .81), (0, .05, .90), .03); return p, k.cable(g + V(0, 0, .12), (0, .72, 1.06)).tower(1.06, .72, h=1.5)
@ex('brow', B1, cam=(58, 8), look=(0, .85, .05), win=2.3)
def _(t):
    p = scap(fold(1, 62, -.27, .87, .13, 12), t); p['cr'] = L(62, 58, t); J = joints(p); c = J['C'] + J['Rc'] @ V(0, -.17, .135); a = under(p, .26, .13); p = pull(p, lambda s: a[s], lambda s: c + X * s * .26, t, (.45, .35, -1)); return p, Kit().bar(joints(p)['grip1'] * V(0, 1, 1))
@ex('drow', {**B1, 'low': .2}, cam=(40, 10), look=(0, .72, .10), win=2.2)
def _(t):
    p = fold(1, 74, -.34, .84, .14, 10); p['turn'] = 0; p['cr'] = 76; p['pr'] = 74; p['scap'] = {1: V(0, 0, L(.04, -.05, t)), -1: V(0, 0, 0)}; J = joints(p); a = J['sh1'] + V(.02, -.60, -.04); b = J['C'] + J['Rc'] @ V(.235, -.20, .03); p = hold(p, {1: L(a, b, t), -1: V(-.20, .452, J['sh-1'][2] + .02)}, elbows={1: V(.25, .5, -1), -1: V(-.3, 0, -1)}, grip={1: Z}, flat={-1: (V(0, 0, 1), Y)}); J = joints(p); return p, shift_bench(p, J)
def shift_bench(p, J):
    k = Kit(); x = -.20; z = J['sh-1'][2]; k.pad((x, .385, z - .20), (x, .385, z + .62), .14)
    for q in (z - .06, z + .48): k.leg((x, .34, q), (x, .05, q)).leg((x - .18, .025, q), (x + .18, .025, q), .022)
    return k.db(J['grip1'], Z)
@ex('crow', B1, cam=(56, 10), look=(0, .80, .05), win=2.2)
def _(t):
    b = np.radians(38); u = V(0, np.sin(b), np.cos(b)); n = V(0, np.cos(b), -np.sin(b)); P = V(0, .70, -.18); p = scap(dict(pelvis=P, base=rot(X, 52), pr=0, cr=0, hr=-10, feet=mir(.17, .170, -.80), foot={s: (V(0, -1, .25), V(0, -.25, -1)) for s in S}, knees=mir(.3, -.6, .6), **HANG), t); J = joints(p); p = pull(p, lambda s: J[f'sh{s}'] + V(s * .02, -.60, .02), lambda s: J['C'] + J['Rc'] @ V(s * .26, -.19, .02), t, (.4, .5, -1), {s: Z for s in S}); q = P - n * .165; k = Kit().pad(q + u * .05, q + u * .62, .13, .035, n)
    return p, k.leg(q + u * .45 - n * .03, (0, .04, .42), .026).leg(q + u * .12 - n * .03, (0, .04, -.05), .026).leg((0, .04, -.10), (0, .04, .46), .024).leg((-.24, .025, .44), (.24, .025, .44), .022).leg((-.24, .025, -.08), (.24, .025, -.08), .022).dbs(joints(p), Z)
@ex('irow', {**B1, 'glu': .3}, cam=(58, 10), look=(0, .68, -.10), win=2.3)
def _(t):
    yb = 1.02; h = L(yb - .60, yb - .20, t); ya = .125; za = .98; D = 1.40; a = np.arcsin((h - ya) / D); a0 = np.arcsin((yb - .60 - ya) / D); d = V(0, np.sin(a), -np.cos(a)); an = V(0, ya, za); P = an + d * .88; zb = za - np.cos(a0) * D + .02
    p = scap(dict(pelvis=P, base=rot(X, -90 + np.degrees(a)), pr=0, cr=0, hr=8, feet=mir(.09, ya, za), foot={s: (V(0, .92, .38), V(0, -.38, .92)) for s in S}, knees=mir(0, 1, 0), **HANG), t); p = hold(p, mir(.27, yb, zb), elbows=mir(.6, -.6, .6), grip={s: X for s in S}); k = Kit().cyl((-.78, yb, zb), (.78, yb, zb), .0165, STEEL, .9, .003)
    for s in S: k.box((s * .74, .78, zb - .035), (.028, .78, .028), DARK, .5, .008).box((s * .74, .03, zb), (.035, .03, .30), DARK, .5, .010)
    return p, k.box((0, 1.56, zb - .035), (.768, .028, .028), DARK, .5, .008)
@ex('bdrow', B1, cam=(58, 8), look=(0, .92, .25), win=2.3)
def _(t):
    p = scap(low(.28, z=-.20, lean=(2, 14)), t); J = joints(p); c = J['C']; p = pull(p, lambda s: V(s * .12, 1.16, c[2] + .60), lambda s: V(s * .20, c[1] - .13, c[2] + .11), t, (.35, -.7, -1), {s: Y for s in S}); J = joints(p); k = Kit(); q = V(0, 1.12, 1.14)
    for s in S: k.band(J[f'grip{s}'], q + X * s * .02).leg(J[f'grip{s}'] - Y * .055, J[f'grip{s}'] + Y * .055, .015, .12)
    return p, k.cyl((0, 0, 1.17), (0, 2.0, 1.17), .030, DARK, .6)
@ex('bprow', B1, cam=(56, 8), look=(0, .80, .05), win=2.2)
def _(t):
    p = scap(fold(1, 62, -.27, .87, .13, 12), t); J = joints(p); a = under(p, .10, .20); c = J['C'] + J['Rc'] @ V(0, -.17, .170); p = pull(p, lambda s: a[s], lambda s: c + X * s * .10, t, (.45, .35, -1)); g = joints(p); m = (g['grip1'] + g['grip-1']) / 2; return p, Kit().pack(m - Y * .235, np.eye(3))
@ex('fp', {'rde': 1, 'tra': .8, 'del': .4}, cam=(134, 8), look=(0, 1.08, .25), win=2.4)
def _(t):
    p = scap(man(pr=0, cr=-3, feet={1: V(.12, .088, .12), -1: V(-.12, .100, -.20)}), t); J = joints(p); p = pull(p, lambda s: J[f'sh{s}'] * V(.30, 1, 1) + V(0, .10, .585), lambda s: J['H'] + V(s * .20, -.02, .075), t, (1, .25, -.4), {s: V(s * .5, .8, 0) for s in S}); J = joints(p); q = V(0, 1.72, 1.02); m = L((J['grip1'] + J['grip-1']) / 2, q, .28); k = Kit().cable(m, q).tower(1.02, 1.72)
    for s in S: k.leg(J[f'grip{s}'] - X * s * .01, m, .010, .20)
    return p, k
@ex('rfly', {'rde': 1, 'tra': .7, 'del': .4}, cam=(28, 10), look=(0, .85, .10), win=2.2)
def _(t):
    p = fold(1, 68, -.29, .87, .12, 10); J = joints(p); a = np.radians(L(6, 82, t)); p = hold(p, {s: J[f'sh{s}'] + V(s * np.sin(a) * .58, -np.cos(a) * .58, .05) for s in S}, elbows=mir(.2, .6, -1)); return p, Kit().dbs(joints(p), Z)
@ex('prr', {'tra': 1, 'rde': .9, 'low': .6}, cam=(56, 15), look=(0, .30, .10), win=2.3)
def _(t):
    p = dict(pelvis=(0, .125, -.10), base=rot(X, 90), pr=0, cr=L(0, -13, t), hr=L(-6, -18, t), feet=mir(.10, .100, -.96), foot={s: (V(0, -.45, -1), V(0, 1, -.45)) for s in S}, knees={s: V(0, -1, 0) for s in S}, elbows=mir(1, .1, -.2)); J = joints({**p, 'hands': HANG['hands']}); return hold(p, {s: J[f'sh{s}'] + V(s * .30, L(-.095, .17, t), .47) for s in S}, flat={s: (V(s * .5, .1, 1), V(-s, .1, .5)) for s in S}), None
def hang(y, bar=2.30, x=.30, t=0., knee=.42):
    """Вис на перекладине: y высота таза."""
    return man(pelvis=(0, y, -.04), pr=L(0, 8, t), cr=L(-4, -16, t), hr=L(-6, -16, t), hands=mir(x, bar, 0), elbows=mir(.8, -1, -.3), grip={s: X for s in S}, aim={s: Y for s in S}, feet=mir(.07, y - .80, -.30), foot={s: (V(0, -.75, -.65), V(0, .65, -.75)) for s in S}, knees=mir(0, -.3, 1))
def bar(y=2.30, w=.70, leg=True): 
    k = Kit().cyl((-w, y, 0), (w, y, 0), .0165, STEEL, .9, .003)
    for s in S: k.box((s * w, y / 2 + .03, -.03), (.026, y / 2 + .03, .026), DARK, .5, .008).box((s * w, .03, 0), (.035, .03, .30), DARK, .5, .010)
    return k
def pullup(t, x=.30): return scap(hang(L(1.150, 1.625, t), x=x, t=t), t, .0, -.03)
@ex('pull', {'lat': 1, 'tra': .6, 'bic': .6, 'rde': .4}, cam=(146, 4), look=(0, 1.24, 0), win=2.7)
def _(t): return pullup(t), bar()
@ex('chin', {'lat': 1, 'bic': .9, 'tra': .4}, cam=(38, 4), look=(0, 1.24, 0), win=2.7)
def _(t): p = pullup(t, .18); p['elbows'] = mir(.25, -1, .7); p['palm'] = {s: V(0, 0, -1) for s in S}; return p, bar()
@ex('apull', {'lat': 1, 'tra': .6, 'bic': .6}, cam=(146, 4), look=(0, 1.24, 0), win=2.7)
def _(t):
    p = pullup(t); y = p['pelvis'][1]; p['feet'] = mir(.05, y - .845, .02); p['foot'] = {s: (V(0, -.15, 1), V(0, -1, -.15)) for s in S}; k = bar(); q = V(0, y - .95, .06)
    for s in S: k.band(V(s * .03, 2.28, 0), q + X * s * .10)
    return p, k.band(q - X * .10, q + X * .10)
@ex('lat', {'lat': 1, 'bic': .5, 'tra': .5, 'rde': .4}, cam=(140, 6), look=(0, 1.10, .10), win=2.5)
def _(t):
    p = scap(sit(.60, 0, L(0, -14, t)), t, .0, -.03); J = joints(p); p = pull(p, lambda s: J[f'sh{s}'] + V(s * .14, .600, .10), lambda s: J['C'] + J['Rc'] @ V(s * .33, .165, .175), t, (.7, -1, -.25)); p['aim'] = {s: L((s * .15, 1, .1), (s * .1, 1, .25), t) for s in S}; g = joints(p)['grip1']; c = V(0, g[1], g[2]); q = V(0, 2.10, .22); k = Kit().cyl(c - X * .50, c + X * .50, .0145, STEEL, .9, .003).cable(c, q).pad((0, .45, -.16), (0, .45, .26), .17).leg((0, .41, 0), (0, .04, 0), .035)
    k.cyl((-.22, .745, .30), (.22, .745, .30), .050, PAD, .4, .02).leg((0, .745, .30), (0, .45, .42), .022).leg((0, .04, -.1), (0, .04, .75), .03).box((0, 1.08, .72), (.030, 1.08, .030), DARK, .5, .008).leg((0, 2.13, .72), (0, 2.13, .20), .026).cyl(q - X * .012, q + X * .012, .045, .20, .7)
    for j in range(9): k.box((0, .12 + j * .046, .78), (.095, .019, .035), .035, .5, .004)
    return p, k.leg((0, .45, .42), (0, .45, .72), .022)
@ex('bdlat', {'lat': 1, 'bic': .5, 'tra': .5}, cam=(134, 6), look=(0, .98, .10), win=2.3)
def _(t):
    p = kneel(); p = scap(p, t, .0, -.03); J = joints(p); p = pull(p, lambda s: J[f'sh{s}'] + V(s * .02, .58, .16), lambda s: J['C'] + J['Rc'] @ V(s * .30, .06, .14), t, (.6, -1, -.4)); p['aim'] = {s: L((0, 1, .2), (0, 1, .5), t) for s in S}; J = joints(p); q = V(0, 2.05, .42); k = Kit()
    for s in S: k.band(J[f'grip{s}'], q).leg(J[f'grip{s}'] - X * .055, J[f'grip{s}'] + X * .055, .015, .12)
    return p, k.cyl((-.60, 2.08, .42), (.60, 2.08, .42), .022, DARK, .6)
def kneel(z=0.): return man(pelvis=(0, .505, z), pr=0, cr=-3, feet=mir(.10, .100, z - .42), foot={s: (V(0, -.35, -1), V(0, 1, -.35)) for s in S}, knees=mir(0, -1, .7))

# ---------- Руки ----------
def curl(t, x=.215, lo=8, hi=128, z=0.):
    p = man(cr=-2); J = joints(p); h = {}
    for s in S: e = J[f'sh{s}'] + V(s * (x - .172), -.292, -.01 + .02 * t); a = np.radians(L(lo, hi, t)); h[s] = e + V(s * .015, -np.cos(a), np.sin(a)) * .335
    return hold(p, h, elbows=mir(.25, -.2, -1))
@ex('cur', {'bic': 1, 'for': .4}, cam=(32, 6), look=(0, .98, 0), win=2.1)
def _(t): p = curl(t); p['grip'] = {s: L(Z, X * s, min(1, t * 3)) for s in S}; p['palm'] = {s: V(-s, 0, 0) if t < .1 else V(0, 1, 1) for s in S}; return p, Kit().dbs(joints(p))
@ex('ham', {'bic': 1, 'for': .7}, cam=(48, 6), look=(0, .98, 0), win=2.1)
def _(t):
    p = curl(t); a = np.radians(L(8, 128, t)); p['grip'] = {s: V(0, np.sin(a), np.cos(a)) for s in S}; p['palm'] = {s: V(-s, 0, 0) for s in S}; return p, Kit().dbs(joints(p))
@ex('bcur', {'bic': 1, 'for': .4}, cam=(40, 6), look=(0, .98, 0), win=2.1)
def _(t):
    p = curl(t, lo=14); p['grip'] = {s: X for s in S}; p['palm'] = {s: V(0, 1, 1) for s in S}; J = joints(p); k = Kit()
    for s in S: k.band(J[f'grip{s}'], (s * .13, .02, .04)).leg(J[f'grip{s}'] - X * .055, J[f'grip{s}'] + X * .055, .015, .12)
    return p, k.band((-.13, .02, .04), (.13, .02, .04))
@ex('tri', {'tri': 1}, cam=(58, 6), look=(0, 1.02, .20), win=2.3)
def _(t):
    p = man(pr=10, cr=10, hr=6); J = joints(p); a = np.radians(L(108, 18, t)); h = {}
    for s in S: e = J[f'sh{s}'] + V(s * .015, -.292, .03); h[s] = e * V(1, 1, 1) + V(-s * .085, -np.cos(a) * .33, np.sin(a) * .33)
    p = hold(p, h, elbows=mir(.2, -.1, -1), grip={s: X for s in S}, palm={s: V(0, -1, .3) for s in S}); J = joints(p); g = (J['grip1'] + J['grip-1']) / 2; q = V(0, 2.0, .52); return p, Kit().cyl(g - X * .20, g + X * .20, .0135, STEEL, .9, .003).cable(g, q).tower(.52, 2.0, h=2.1)
@ex('otr', {'tri': 1}, cam=(62, 6), look=(0, 1.10, 0), win=2.4)
def _(t):
    p = man(cr=-4, hr=2); J = joints(p); a = np.radians(L(-118, 0, t)); h = {}
    for s in S: e = J[f'sh{s}'] + V(-s * .05, .325, .06 - .02 * t); h[s] = e + V(-s * .085, np.cos(a) * .325, np.sin(a) * .325)
    d = V(0, np.cos(a), np.sin(a)); n = V(0, -np.sin(a), np.cos(a)); p = hold(p, h, elbows=mir(.45, .5, 1), grip={s: V(-s * .3, 0, 0) + n for s in S}); J = joints(p); c = (J['grip1'] + J['grip-1']) / 2; return p, Kit().db(c, d, .07, .06)
