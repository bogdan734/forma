# Собрать данные 3D-модели для приложения: python3 pack.py → prototype/js/model/body.js
import base64, json
from pathlib import Path
import numpy as np
from mh import mesh, target, weights
from muscles import muscles

OUT = Path(__file__).resolve().parents[2] / 'prototype/js/model/body.js'
SIDE = ['clavicle', 'shoulder', 'elbow', 'hand', 'upper-leg', 'knee', 'ankle', 'foot-1', 'foot-2'] + [f'finger-{k}-{j}' for k in range(1, 6) for j in range(1, 5)]
JOINTS = ['neck', 'head', 'head-2'] + [f'{s}-{n}' for s in 'lr' for n in SIDE]
LIMB = ['clav', 'delt', 'arm1', 'arm2', 'fore1', 'fore2', 'hand'] + [f'f{k}{j}' for k in range(1, 6) for j in range(1, 4)] + ['thigh1', 'thigh2', 'shin1', 'shin2', 'foot', 'toes']
BONES = ['pelvis', 'belly', 'waist', 'ribs', 'chest', 'neck', 'head'] + [n + s for s in 'LR' for n in LIMB]
RENAME = dict(root='pelvis', pelvis='pelvis', spine05='belly', spine04='waist', spine03='ribs', spine02='chest', spine01='chest', breast='chest', neck01='neck', neck02='neck', neck03='neck', clavicle='clav', shoulder01='delt', upperarm01='arm1', upperarm02='arm2', lowerarm01='fore1', lowerarm02='fore2', wrist='hand', upperleg01='thigh1', upperleg02='thigh2', lowerleg01='shin1', lowerleg02='shin2', foot='foot')
# Регулировки: имя в приложении → файлы «меньше» и «больше», {s} это обе стороны
DIALS = dict(neck='measure/measure-neck-circ', sho='measure/measure-shoulder-dist', bust='measure/measure-bust-circ', under='measure/measure-underbust-circ', waist='measure/measure-waist-circ', hips='measure/measure-hips-circ', thigh='measure/measure-thigh-circ', knee='measure/measure-knee-circ', calf='measure/measure-calf-circ', ankle='measure/measure-ankle-circ', arm='measure/measure-upperarm-circ', wrist='measure/measure-wrist-circ',
             lats='torso/torso-muscle-dorsi', pecs='torso/torso-muscle-pectoral', taper='torso/torso-vshape', deep='torso/torso-scale-depth', hipw='hip/hip-scale-horiz', hipd='hip/hip-scale-depth', glute='buttocks/buttocks-volume', belly='stomach/stomach-pregnant', tone='stomach/stomach-tone', delt='armslegs/{s}-upperarm-shoulder-muscle', biceps='armslegs/{s}-upperarm-muscle', fore='armslegs/{s}-lowerarm-muscle', quad='armslegs/{s}-upperleg-muscle', calfm='armslegs/{s}-lowerleg-muscle', face='head/head-fat', chin='neck/neck-double')
LEVEL = dict(min='-', average='0', max='+')  # уровни мышц и веса у MakeHuman
CUP = 'breast/female-young-averagemuscle-averageweight-{}cup-averagefirmness'

def bone(n):
    b, _, s = n.partition('.')
    if b in RENAME: b = RENAME[b]
    elif b.startswith('metacarpal'): b = 'hand'
    elif b.startswith('finger'): b = f'f{b[6]}{b[8]}'
    elif b.startswith('toe'): b = 'toes'
    else: b = 'head'
    return BONES.index(b + s if b in LIMB else b)
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

V, G = mesh(); EYES = np.concatenate([np.unique(G[f'helper-{s}-eye']) for s in 'lr']); KEEP = np.concatenate([np.arange(13380), EYES]); N = len(KEEP); SLOT = {int(v): i for i, v in enumerate(KEEP)}
CUBE = [np.unique(G['joint-' + n]) for n in JOINTS]
def patch(seeds, rings=4):
    """Ровная грудь, как у манекена: участок заменяем гладким продолжением того, что вокруг. Правило линейное, поэтому годится и для регулировок."""
    near = {}
    for q in G['body']:
        for k in range(4): a, b = int(q[k]), int(q[k - 1]); near.setdefault(a, set()).add(b); near.setdefault(b, set()).add(a)
    grow = lambda s: s | set().union(*(near[v] for v in s)); inner = set(seeds)
    for _ in range(rings): inner = grow(inner)
    one = grow(inner); all_ = sorted(inner) + sorted(one - inner) + sorted(grow(one) - one); at = {v: i for i, v in enumerate(all_)}; L = np.zeros((len(all_), len(all_)))
    for v in one:
        L[at[v], at[v]] = 1
        for u in near[v]: L[at[v], at[u]] = -1 / len(near[v])
    n = len(inner); return all_[:n], all_[n:], sum(-k * np.linalg.solve(B[:n, :n], B[:n, n:]) for k, B in ((.65, L), (.35, L @ L)))  # плёнка и упругая пластина: ни острия, ни вмятины
NIP = list(range(8434, 8466)); FLAT = [patch(NIP), patch([int(np.argmin(np.linalg.norm(V[:13380] - V[v] * [-1, 1, 1], axis=1))) for v in NIP])]
def rows(d):
    """Тело, глаза, потом суставы."""
    d = d.copy()
    for inner, ring, M in FLAT: d[inner] = M @ d[ring]
    return np.concatenate([d[KEEP], [d[c].mean(0) for c in CUBE]])
def load(name): return rows(target(name, len(V)))
def sparse(d):
    """Только сдвинутые вершины: номера и сдвиги в сотых долях миллиметра (int16)."""
    i = np.where(np.abs(d).max(1) > .0012)[0]; return [b64(i.astype(np.uint16)), b64(np.round(d[i] * 1e4).astype(np.int16))]
def skin():
    w = np.zeros((N, len(BONES)))
    for n, a in weights().items():
        for i, x in a:
            if i in SLOT: w[SLOT[i], bone(n)] += x
    w[13380:] = 0; w[13380:, BONES.index('head')] = 1; top = np.argsort(-w, 1)[:, :4]; t = np.take_along_axis(w, top, 1); t /= t.sum(1, keepdims=True); q = np.round(t * 255).astype(int); q[:, 0] += 255 - q.sum(1); return top.astype(np.uint8), q.astype(np.uint8)
def macros(sex):
    load_ = lambda m, w: load(f'macrodetails/universal-{sex}-young-{m}muscle-{w}weight'); mid = load_('average', 'average')
    return rows(V) + load(f'macrodetails/caucasian-{sex}-young') + mid, {LEVEL[m] + LEVEL[w]: load_(m, w) - mid for m in LEVEL for w in LEVEL if (m, w) != ('average', 'average')}
def labels(base, mix, T_, w, ib):
    """Мышцы размечаем на спортивной мужской фигуре, номера вершин у всех общие."""
    A = base + .6 * mix['+0'] + .4 * mix['+-'] + sum(k * T_[n] for n, k in dict(lats=.5, pecs=.4, biceps=.5, delt=.5, quad=.5, calfm=.5, tone=1).items()); B = A[:13380]; lo, hi = B[:, 1].min(), B[:, 1].max(); X = (A - [0, lo, 0]) * 1.8 / (hi - lo); Q = G['body']; f = np.cross(X[Q[:, 2]] - X[Q[:, 0]], X[Q[:, 3]] - X[Q[:, 1]]); n = np.zeros((N, 3))
    for k in range(4): np.add.at(n, Q[:, k], f)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); arm = np.isin(ib, [i for i, b in enumerate(BONES) if b[:-1] in ('delt', 'arm1', 'arm2', 'fore1', 'fore2', 'hand') or b[0] == 'f' and b[1].isdigit()]); arm = (w * arm).sum(1) / 255
    R = muscles(X[:N], n, {j: X[N + JOINTS.index('l-' + j)] for j in SIDE}, arm); r = {}
    for k, d in R.items(): i = np.where(d[:13380] > -.02)[0]; r[k] = [b64(i.astype(np.uint16)), b64(np.round(np.clip(d[i] / .02, -1, 1) * 127).astype(np.int8))]; print(k, len(i), end=' ')
    return r

if __name__ == '__main__':
    out = dict(joints=JOINTS, bones=BONES, n=N, quads=b64(np.concatenate([G['body'], *(np.vectorize(SLOT.get)(G[f'helper-{s}-eye']) for s in 'lr')]).astype(np.uint16))); ib, w = skin(); out.update(wi=b64(ib), ww=b64(w)); T = {}
    for s, sex in (('m', 'male'), ('f', 'female')):
        base, mix = macros(sex); out[s] = b64(np.round(base * 2000).astype(np.int16)); T.update({f'{s}.{k}': sparse(d) for k, d in mix.items()})
        if s == 'm': man = base, mix
    for k, p in DIALS.items():
        for q, e in (('-', 'decr'), ('+', 'incr')): T[k + q] = sparse(sum(load(f'{p}-{e}'.format(s=s)) for s in ('lr' if '{s}' in p else 'l')))
    for q, e in (('-', 'min'), ('+', 'max')): T['cup' + q] = sparse(load(CUP.format(e)))
    out['mus'] = labels(*man, {k: sum(load(f'{DIALS[k]}-incr'.format(s=s)) for s in ('lr' if '{s}' in DIALS[k] else 'l')) for k in ('lats', 'pecs', 'biceps', 'delt', 'quad', 'calfm', 'tone')}, w, ib); out['T'] = T; OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_text('// Тело: сетка, кости и регулировки из MakeHuman (CC0). Собрано tools/model/pack.py\nconst BODY = ' + json.dumps(out, separators=(',', ':')) + ';\n'); print(OUT.stat().st_size // 1024, 'КБ')
