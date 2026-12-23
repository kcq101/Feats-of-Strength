"""A fighter: a MakeHuman body in a karate gi, with real hair, posed at the plank."""
import bpy, math, numpy as np
from mathutils import Vector, Matrix
from human import Human, BASE, target, mesh
import human, stage
from stage import mat, N, PLANK_TOP, CAN_R, CAN_Z
STAND_Y = .40
SKINS = {'pale': ((.78, .50, .38), (.62, .25, .18)), 'fair': ((.68, .40, .27), (.55, .20, .14)), 'olive': ((.52, .29, .17), (.40, .15, .10)), 'tan': ((.38, .20, .11), (.30, .11, .07)), 'brown': ((.21, .10, .055), (.17, .055, .035)), 'deep': ((.17, .078, .045), (.10, .035, .025))}
HAIRS = {'black': (.012, .009, .008), 'brown': (.055, .026, .012), 'chestnut': (.11, .045, .018), 'red': (.26, .07, .02), 'blond': (.42, .26, .10), 'grey': (.34, .33, .32), 'white': (.72, .71, .69)}
def wt(h, *names): return sum(h.W[n] for n in h.W if any(n.startswith(p) for p in names))
def touched(*names):
    m = np.zeros(len(BASE[0]))
    for n in names: i, d = target(n); l = np.linalg.norm(d, axis=1); m[i] = np.maximum(m[i], l / l.max())
    return m
def paint(o, name, v):
    a = o.data.attributes.new(name, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, dtype=np.float32))
def skin_mat(spec):
    base, lip = SKINS[spec['skin']]; base = (base[0] * .74, base[1] * .66, base[2] * .60); m = mat('skin', base, .46); g = N(m); v = g.map((1, 1, 1)); at = lambda n: g.node('Attribute', attribute_name=n).outputs[2]
    mix = lambda f, a, b: g.node('MixRGB', {0: f, 1: a, 2: b}).outputs[0]; blot = g.noise(26, v, 5); c = mix(g.node('Math', {0: blot, 1: .35}, operation='MULTIPLY').outputs[0], (*base, 1), (base[0] * .80, base[1] * .58, base[2] * .52, 1)); fl = 1 if spec['skin'] in ('pale', 'fair') else .5
    c = mix(g.node('Math', {0: at('flush'), 1: .55 * fl}, operation='MULTIPLY').outputs[0], c, (base[0] * .95, base[1] * .42, base[2] * .36, 1)); c = mix(g.node('Math', {0: at('lips'), 1: .75}, operation='MULTIPLY').outputs[0], c, (*lip, 1)); st = spec.get('stubble', 0); hc = HAIRS[spec.get('hair', 'brown')]; c = mix(g.node('Math', {0: at('beard'), 1: st}, operation='MULTIPLY').outputs[0], c, (hc[0] * .6 + base[0] * .25, hc[1] * .6 + base[1] * .25, hc[2] * .6 + base[2] * .25, 1)); c = mix(g.node('Math', {0: at('scalp'), 1: spec.get('shadow', .85)}, operation='MULTIPLY').outputs[0], c, (hc[0] * .7 + base[0] * .12, hc[1] * .7 + base[1] * .12, hc[2] * .7 + base[2] * .12, 1))
    g.link(c, 'Base Color'); g.bump(g.noise(330, v, 3), .16, .002); g.b.inputs['Subsurface Weight'].default_value = .18; g.b.inputs['Subsurface Radius'].default_value = (1, .3, .15); g.b.inputs['Subsurface Scale'].default_value = .012; return m
def cloth_mat(col, name='gi'):
    m = mat(name, col, .88); g = N(m); v = g.map((1, 1, 1)); weave = g.node('TexWave', {'Vector': g.map((1, 1, 1)), 'Scale': 190}, bands_direction='DIAGONAL').outputs[1]; soft = g.noise(7, v, 5); g.link(g.ramp(soft, [(.3, tuple(c * .80 for c in col)), (.7, col)]), 'Base Color'); g.bump(weave, .10, .002); g.b.inputs['Sheen Weight'].default_value = .08; return m
def head_coords(h, V):
    """x right, y front, z up around the skull, about -1..1."""
    hv = h.V[np.unique(np.concatenate(h.faces('body')))]; top = hv[:, 2].max(); eye = h.J[human.RIG['bones']['eye.L']['head']]; c = np.array([0, eye[1] + .085, eye[2] + .012]); r = np.array([.078, .098, top - c[2]]); return (V - c) * np.array([1, -1, 1]) / r, c, r
def strands(h, F, density, length, direct, rnd, spread=.25, curl=0, steps=7, lift=.35, grav=0):
    """Hair guides grown from head faces. density(p) 0..1, length(p) in metres, direct(p, n) -> comb direction."""
    V = h.V; tris = [t for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3 if len(f) > 3 else 2])) if len(set(t)) == 3]; T = np.array(tris); A, B_, C = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; nr = np.cross(B_ - A, C - A); ar = np.linalg.norm(nr, axis=1); nr /= ar[:, None] + 1e-12
    n = direct['n']; pick = rnd.choice(len(T), n, p=ar / ar.sum()); u, v = rnd.random(n), rnd.random(n); s = u + v > 1; u[s], v[s] = 1 - u[s], 1 - v[s]; P = A[pick] + (B_ - A)[pick] * u[:, None] + (C - A)[pick] * v[:, None]; Nn = nr[pick]; hc, c, r = head_coords(h, P); keep = rnd.random(n) < density(hc); P, Nn, hc = P[keep], Nn[keep], hc[keep]
    L = length(hc)[:, None] * rnd.uniform(.72, 1.1, (len(P), 1)); D = direct['f'](hc, Nn); D = D + rnd.normal(0, spread, D.shape); D /= np.linalg.norm(D, axis=1)[:, None]; pts = [P - Nn * .001]; d = Nn * lift + D * (1 - lift); ph = rnd.uniform(0, 6.28, (len(P), 1)); X = np.cross(D, Nn); lay = np.maximum(1.0, np.linalg.norm((P - c) / r, axis=1)) + rnd.uniform(.02, .09, len(P))
    for k in range(1, steps):
        d = d * .72 + D * .28 + np.array([0, 0, -grav]) ; dn = d / np.linalg.norm(d, axis=1)[:, None]; q = pts[-1] + dn * L / (steps - 1)
        if curl: q = q + (X * np.cos(ph + k * 1.9) + Nn * np.sin(ph + k * 1.9)) * curl
        e = (q - c) / (r * 1.0); m = np.linalg.norm(e, axis=1); ins = m < lay; q[ins] = c + (q[ins] - c) / m[ins][:, None] * lay[ins][:, None]; pts.append(q)
    return np.stack(pts, 1)
def hair_obj(P, col, rad=.00022, rough=.35):
    n, s = P.shape[:2]; cu = bpy.data.hair_curves.new('hair'); cu.add_curves([s] * n); cu.attributes['position'].data.foreach_set('vector', P.reshape(-1).astype(np.float32)); r = np.tile(np.linspace(1, .25, s) * rad, n); a = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', r.astype(np.float32))
    m = bpy.data.materials.new('hair'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfHairPrincipled'); b.parametrization = 'COLOR'; b.inputs['Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Random Roughness'].default_value = .3; t.links.new(b.outputs[0], o.inputs[0]); cu.materials.append(m); m['h'] = 1
    ob = bpy.data.objects.new('hair', cu); bpy.context.scene.collection.objects.link(ob); return ob
def comb(*v): v = np.array(v, float); return lambda p, n: np.repeat(v[None], len(p), 0)
def flow(p, n, fwd=.6, down=.7, side=0):
    """Combed forward and down, lying along the skull."""
    d = np.stack([side + .25 * p[:, 0], -fwd * np.ones(len(p)), -down * np.abs(p[:, 2] < .75) * 1.0], 1); return d - n * (d * n).sum(1)[:, None]
def hairline(p, back=0): return (p[:, 2] > .52 + back - .10 * (np.abs(p[:, 0]) > .72)) & (p[:, 1] < 2) | (p[:, 1] < .28 - back * .6) & (p[:, 2] > np.where(p[:, 1] < -.15, -.62, -.18))
def dress_hair(h, spec, rnd, parts):
    F = [f for f in h.faces('body') if h.W['head'][f].min() > .2 or wt(h, 'temporalis', 'orbicularis', 'oculi', 'oris', 'risorius', 'levator', 'jaw')[f].min() > .1]; ears = touched('ears/l-ear-scale-incr', 'ears/r-ear-scale-incr') if True else None; F = [f for f in F if ears[f].max() < .02]
    col = HAIRS[spec.get('hair', 'brown')]; st = spec.get('do', 'short'); out = []; back = spec.get('recede', 0); dens = lambda p: hairline(p, back) * 1.0; long = lambda a: (lambda p: np.full(len(p), a))
    def grow(d, l, f, n, **k): out.append((strands(h, F, d, l, {'n': n, 'f': f}, rnd, **k), col))
    if st == 'short': grow(dens, long(.026), lambda p, n: flow(p, n, .5, .8, .3), 90000, lift=.5, spread=.3)
    if st == 'flat': grow(dens, lambda p: np.where(p[:, 2] > .55, .034, .012), lambda p, n: n * .6 + np.array([0, 0, .8]) * (p[:, 2] > .5)[:, None] + flow(p, n) * (p[:, 2] <= .5)[:, None], 100000, lift=.7, spread=.12)
    if st == 'swept': grow(dens, lambda p: np.where(p[:, 2] > .3, .085, .03), lambda p, n: flow(p, n, -.9, .25, 0) + n * .15, 90000, lift=.35, spread=.14)
    if st == 'part': grow(dens, lambda p: np.where(p[:, 2] > .4, .075, .03), lambda p, n: np.stack([np.where(p[:, 0] < -.35, -1, 1) * np.ones(len(p)), -.25 * np.ones(len(p)), -.6 * np.ones(len(p))], 1) - n * .1, 90000, lift=.32, spread=.12)
    if st == 'ring': grow(lambda p: ((p[:, 2] < .34) & hairline(p, back)) * 1.0, long(.022), lambda p, n: flow(p, n, -.5, .9), 90000, lift=.4, spread=.35); grow(lambda p: ((p[:, 2] >= .34) & hairline(p)) * .03, long(.05), lambda p, n: flow(p, n, -.2, 0, 1), 30000, lift=.25)
    if st == 'big': grow(dens, lambda p: .05 + .035 * (p[:, 2] > -.2), lambda p, n: n + np.array([0, 0, .1]), 70000, lift=.8, spread=.5, curl=.0045, steps=16)
    if st == 'afro': grow(dens, long(.055), lambda p, n: n, 90000, lift=.95, spread=.35, curl=.003, steps=14)
    if st == 'perm': grow(dens, long(.036), lambda p, n: n, 90000, lift=.9, spread=.45, curl=.0035, steps=14)
    if st == 'bob': grow(dens, lambda p: .13 + .05 * (p[:, 2] > .5), lambda p, n: np.stack([np.sign(p[:, 0] + .15) * np.where(p[:, 1] > .3, .55, .05), .10 + .35 * (p[:, 1] > .3), -np.ones(len(p))], 1) + n * .02, 90000, lift=.24, spread=.05, steps=12, grav=.22)
    if st == 'bun': grow(dens, lambda p: .10 + 0 * p[:, 0], lambda p, n: np.array([0, .035, .115]) / .1 - np.stack([p[:, 0] * .078, -p[:, 1] * .098, p[:, 2] * .12], 1) / .1, 80000, lift=.12, spread=.06, steps=9)
    if st == 'bun':
        t = rnd.random(9000) * 6.28; q = rnd.random(9000) * 6.28; _, c, r = head_coords(h, h.V[:1]); R = np.stack([(.028 + .018 * np.cos(q + k * .22)) for k in range(9)], 1); A = np.stack([t + k * .16 for k in range(9)], 1); Z = np.stack([.018 * np.sin(q + k * .22) for k in range(9)], 1); out.append((np.stack([R * np.cos(A), .03 + R * np.sin(A), r[2] + .012 + Z * 1.5], -1) + c, col))
    bd = spec.get('beard')
    beard = lambda p: ((p[:, 1] > .02) & (p[:, 2] < -.86 + .95 * np.clip(np.abs(p[:, 0]) - .28, 0, .8)) & (p[:, 2] > -1.62) & ~((np.abs(p[:, 0]) < .27) & (p[:, 2] > -1.0))) * 1.0
    if bd == 'full': grow(beard, long(.022), lambda p, n: n * .5 + np.array([0, -.1, -1]), 110000, lift=.45, spread=.35)
    if bd in ('stache', 'full', 'walrus'): L = .013 if bd != 'walrus' else .024; grow(lambda p: ((p[:, 1] > .7) & (np.abs(p[:, 0]) < .40) & (p[:, 2] < -.655 - .10 * np.abs(p[:, 0]) / .4) & (p[:, 2] > -.80 - .12 * np.abs(p[:, 0]) / .4)) * 1.0, long(L), lambda p, n: np.stack([np.sign(p[:, 0]) * .8, -.3 + 0 * p[:, 0], -.75 + 0 * p[:, 0]], 1), 200000, lift=.35, spread=.2)
    if bd == 'goatee': grow(lambda p: beard(p) * (np.abs(p[:, 0]) < .40), long(.018), lambda p, n: n * .4 + np.array([0, -.1, -1]), 160000, lift=.45, spread=.3)
    bw = HAIRS[spec.get('brows', spec.get('hair', 'brown'))]; brow = lambda p: ((p[:, 1] > .55) & (np.abs(p[:, 0]) > .16) & (np.abs(p[:, 0]) < .68) & (np.abs(p[:, 2] - (.155 + .07 * np.sin(np.clip((np.abs(p[:, 0]) - .16) / .52, 0, 1) * 2.6))) < .034)) * 1.0
    out.append((strands(h, F, brow, long(spec.get('browlen', .010 if spec['sex'] == 'male' else .006)), {'n': 260000, 'f': lambda p, n: np.stack([np.sign(p[:, 0]), -.05 + 0 * p[:, 0], .25 - .5 * (np.abs(p[:, 0]) > .45)], 1)}, rnd, spread=.2, lift=.3), bw))
    M = h.world('head'); M4 = np.array(M)
    for P, c in out:
        if len(P): W = P @ M4[:3, :3].T + M4[:3, 3]; parts.append(hair_obj(W, c, .00030 if st in ('afro', 'big') else .00026))
def bake(o):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m = e.to_mesh(); V = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ np.array(o.matrix_world)[:3, :3].T + np.array(o.matrix_world)[:3, 3]; e.to_mesh_clear(); return V
def fist(h, s, amt=1):
    P = h.rig.pose.bones
    for f in range(2, 6):
        for k in (1, 2, 3): curl(h, f'finger{f}-{k}.{s}', (72, 95, 62)[k - 1] * amt)
    for k, a in ((1, 18), (2, 30), (3, 40)): curl(h, f'finger1-{k}.{s}', a * amt)
def palm(h, s):
    """Across-the-knuckles axis and palm normal in the current pose."""
    P = h.rig.pose.bones; w = P[f'wrist.{s}'].head; a = P[f'finger2-1.{s}'].head; b = P[f'finger5-1.{s}'].head; across = (b - a).normalized(); along = ((a + b) / 2 - w).normalized(); nr = along.cross(across).normalized(); return across, along, nr if (P[f'finger1-3.{s}'].tail - (a + b) / 2).dot(nr) > 0 else -nr
def curl(h, bone, deg):
    ac, al, nr = palm(h, bone[-1]); h.rot(bone, ac, deg if ac.cross(al).dot(nr) > 0 else -deg)
def blade(h, s):
    """Fingers together and straight for a knife hand."""
    P = h.rig.pose.bones; ac, al, nr = palm(h, s); m = (P[f'finger3-2.{s}'].head - P[f'finger3-1.{s}'].head).normalized()
    for f in range(2, 6):
        for k in (1, 2, 3): b = P[f'finger{f}-{k}.{s}']; d = (al * .9 + ac * (3.4 - f) * .05 + nr * 0).normalized(); h.aim(b.name, b.tail - b.head, d)
    for k in (1, 2, 3): b = P[f'finger1-{k}.{s}']; h.aim(b.name, b.tail - b.head, (al * .85 + (-ac) * .25).normalized())
def orient_hand(h, s, along, normal):
    """Turns the hand so the fingers point along and the palm faces normal."""
    bpy.context.view_layer.update(); ac, al, nr = palm(h, s); tgt = Matrix((Vector(along).normalized(), Vector(normal).normalized(), Vector(along).normalized().cross(Vector(normal).normalized()))).transposed(); src = Matrix((al, nr, al.cross(nr))).transposed(); R = (tgt @ src.inverted()).to_4x4(); b = h.rig.pose.bones[f'wrist.{s}']; M = b.matrix.copy(); q = Matrix.Translation(M.translation) @ R @ Matrix.Translation(-M.translation); b.matrix = q @ M; bpy.context.view_layer.update()
R_ARM, L_ARM = ('upperarm01.R', 'lowerarm01.R'), ('upperarm01.L', 'lowerarm01.L')
def pose(h, name, depth=0):
    """Stance first, then the arms. World space: camera at -y, the can at the origin."""
    root = h.rig.pose.bones['root']; bpy.context.view_layer.update(); hip = h.J[human.RIG['bones']['upperleg01.R']['head']][2]; k = h.V[:, 2].max() / 1.75
    lean = {'guard': 10, 'raise': 2, 'hit': 25, 'cheer': -4, 'sore': 20, 'idle': 3}[name]; drop = {'guard': .10, 'raise': .10, 'hit': .20, 'cheer': .02, 'sore': .13, 'idle': .02}[name] * k
    h.rig.location = (0, STAND_Y, 0); bpy.context.view_layer.update(); root.matrix = Matrix.Translation((0, 0, -drop)) @ root.matrix; bpy.context.view_layer.update(); W0 = h.rig.location.copy()
    loc = lambda x, y, z: Vector((x, y, z)) - W0
    for s, x in (('R', -1), ('L', 1)): h.reach(f'foot.{s}', (f'upperleg01.{s}', f'lowerleg01.{s}'), (x * .33 * k, .03 * x, .085), (x * .75, -1.2, .5)); h.aim(f'foot.{s}', h.rig.pose.bones[f'foot.{s}'].tail - h.rig.pose.bones[f'foot.{s}'].head, Vector((x * .35, -1, -.28)))
    for b, f in (('spine05', .4), ('spine03', .35), ('spine01', .25)): h.rot(b, (1, 0, 0), lean * f)
    tw = {'raise': -16, 'hit': 30, 'guard': 4}.get(name, 0)
    if tw: h.rot('spine04', (0, 0, 1), tw * .5); h.rot('spine02', (0, 0, 1), tw * .5)
    for b in ('neck01', 'head'): h.rot(b, (1, 0, 0), (-lean * .5 + {'raise': 7, 'guard': 13, 'hit': 2, 'sore': 12}.get(name, 0)) * .6); h.rot(b, (0, 0, 1), -tw * .4)
    if name == 'cheer': h.rot('head', (1, 0, 0), -9)
    if name == 'sore': h.rot('head', (0, 1, 0), 9)
    sh = {s: h.rig.pose.bones[f'upperarm01.{s}'].head.copy() for s in 'RL'}
    if name == 'guard':
        h.reach('wrist.R', R_ARM, loc(-.045, .10, CAN_Z + CAN_R + .075), (-.9, 0, .6)); blade(h, 'R'); orient_hand(h, 'R', (.10, -1, -.12), (1, .1, 0))
    if name == 'raise': h.rot('shoulder01.R', (0, 1, 0), 18); h.reach('wrist.R', R_ARM, h.rig.pose.bones['upperarm01.R'].head + Vector((-.13, -.02, .50 * k)), (-1.1, -.55, 1.7)); blade(h, 'R'); orient_hand(h, 'R', (.12, -.10, 1), (.92, -.38, 0))
    if name == 'hit': h.rot('shoulder01.R', (0, 1, 0), -8); h.reach('wrist.R', R_ARM, loc(-.035, .03, CAN_Z + CAN_R + .06 - depth), (-1.4, -.5, 1.2)); blade(h, 'R'); orient_hand(h, 'R', (.30, -1, -.10), (1, .3, 0))
    if name in ('guard', 'raise', 'hit'): h.reach('wrist.L', L_ARM, sh['L'] + Vector((.075, -.07, -.43 * k)), (1.0, .9, .9)); orient_hand(h, 'L', (-.28, -1, .10), (-.1, 0, 1)); fist(h, 'L')
    if name == 'cheer':
        for s, x in (('R', -1), ('L', 1)): h.rot(f'shoulder01.{s}', (0, 1, 0), -18 * x); h.reach(f'wrist.{s}', R_ARM if s == 'R' else L_ARM, h.rig.pose.bones[f'upperarm01.{s}'].head + Vector((x * .20, -.05, .44 * k)), (x * 1.6, -.2, 1.3)); orient_hand(h, s, (-.05 * x, -.05, 1), (0, -1, 0)); fist(h, s)
    if name == 'sore': h.reach('wrist.R', R_ARM, loc(-.02, .12, 1.14 * k), (-.9, .1, .7)); orient_hand(h, 'R', (.75, -.35, .45), (0, 1, .4)); h.reach('wrist.L', L_ARM, loc(.10, .07, 1.10 * k), (.9, .1, .7)); orient_hand(h, 'L', (-.8, -.3, .3), (0, 1, .2)); fist(h, 'L', .55); fist(h, 'R', .25)
    if name == 'idle':
        for s, x in (('R', -1), ('L', 1)): h.reach(f'wrist.{s}', R_ARM if s == 'R' else L_ARM, sh[s] + Vector((x * .14, -.10, -.46 * k)), (x * 1.2, .8, .9)); orient_hand(h, s, (-.1 * x, -.3, -1), (0, 1, 0)); fist(h, s)
FACES = {'yell': {'mouth-open': 1.0, 'mouth-retraction': .5, 'eyebrows-left-down': .9, 'eyebrows-right-down': .9, 'eye-left-slit': .2, 'eye-right-slit': .2, 'nose-left-elevation': .7, 'nose-right-elevation': .7}, 'grim': {'mouth-compression': .5, 'eyebrows-left-down': .75, 'eyebrows-right-down': .75, 'eye-left-slit': .35, 'eye-right-slit': .35}, 'joy': {'mouth-open': .65, 'mouth-corner-puller': 1, 'eyebrows-left-up': .6, 'eyebrows-right-up': .6}, 'pain': {'mouth-retraction': .8, 'mouth-part-later': .7, 'eyebrows-left-inner-up': 1, 'eyebrows-right-inner-up': 1, 'eye-left-closure': .55, 'eye-right-closure': .55}, 'smug': {'mouth-corner-puller': .55, 'eyebrows-left-up': .8, 'eyebrows-right-down': .5, 'eye-left-slit': .15, 'eye-right-slit': .3}}
MOOD = {'guard': 'grim', 'raise': 'grim', 'hit': 'yell', 'cheer': 'joy', 'sore': 'pain', 'idle': 'smug'}
def build(spec, name, depth=0, mood=None, clothsim=True):
    rnd = np.random.default_rng(spec.get('seed', 1)); s = dict(spec); s['mods'] = {**spec.get('mods', {}), **{f'expression/units/caucasian/{k}': v for k, v in FACES[mood or MOOD[name]].items()}}; h = Human(s); pose(h, name, depth); parts = []
    # Body, with paint for lips, cheeks, beard shadow and scalp.
    bf = h.faces('body'); o = h.part('body', bf, mat=skin_mat(spec)); idx = np.array(o['idx']); hc, _, _ = head_coords(h, h.V[idx]); on = (h.W['head'][idx] + wt(h, 'temporalis', 'orbicularis', 'oculi', 'oris', 'risorius', 'levator', 'jaw', 'special')[idx]) > .3
    lips = np.maximum(touched('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'), 0)[idx]; paint(o, 'lips', np.clip(lips * 1.6 - .5, 0, 1))
    blob = lambda x, z, rx, rz: np.exp(-(((np.abs(hc[:, 0]) - x) / rx) ** 2 + ((hc[:, 2] - z) / rz) ** 2)) * (hc[:, 1] > .3) * on; paint(o, 'flush', np.clip(blob(.50, -.42, .2, .18) * .8 + blob(0, -.54, .16, .14) * 1.1 + (hc[:, 1] < .2) * on * .1 + (h.W['wrist.R'][idx] + wt(h, 'finger', 'metacarpal')[idx]) * (1.6 if name == 'sore' else .4), 0, 1.6))
    paint(o, 'beard', np.clip(((hc[:, 1] > .1) * (hc[:, 2] < -.62 + .5 * (np.abs(hc[:, 0]) > .7)) * (hc[:, 2] > -1.55) * on) * 1.0, 0, 1)); sc = hairline(hc, spec.get('recede', 0)) & on
    if spec.get('do') == 'ring': sc &= hc[:, 2] < .36
    paint(o, 'scalp', sc * (0 if spec.get('do') == 'bald' else 1.0))
    m = o.modifiers.new('s', 'SUBSURF'); m.render_levels = 1; m.levels = 0; parts.append(o)
    # Eyes.
    for g in 'lr':
        i = np.unique(np.concatenate(h.faces(f'helper-{g}-eye'))); c = (h.V[i].max(0) + h.V[i].min(0)) / 2; r = (h.V[i].max(0) - h.V[i].min(0)).max() / 2 * .985; M = h.world('head'); C = h.rig.matrix_world @ M @ Vector(c); look = Vector((0, -2.1, 1.3)) if name not in ('guard',) else Vector((0, -.1, CAN_Z)); d = (look - C).normalized(); d = (d + (h.rig.matrix_world.to_3x3() @ M.to_3x3() @ Vector((0, -1, 0))) * 1.2).normalized()
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=C); e = bpy.context.object; bpy.ops.object.shade_smooth(); e.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); em = mat('eye', rough=.05); gn = N(em); sp = gn.node('SeparateXYZ', {0: gn.co.outputs['Object']}).outputs[2]; z = gn.node('Math', {0: sp, 1: r}, operation='DIVIDE').outputs[0]; ir = {'brown': (.07, .03, .012), 'blue': (.10, .20, .32), 'green': (.09, .14, .06), 'dark': (.025, .012, .008)}[spec.get('eyes', 'brown')]; w = (.62, .56, .52); gn.link(gn.ramp(z, [(0, w), (.855, w), (.872, tuple(v * .4 for v in ir)), (.90, ir), (.968, ir), (.976, (.002, .002, .002)), (1, (.002, .002, .002))]), 'Base Color'); e.data.materials.append(em); parts.append(e)
    tm = mat('teeth', (.70, .64, .52), .25); parts.append(h.part('teeth', h.faces('helper-upper-teeth', 'helper-lower-teeth'), mat=tm)); parts.append(h.part('tongue', h.faces('helper-tongue'), mat=mat('tongue', (.42, .10, .09), .4)))
    dress_hair(h, spec, rnd, parts)
    for q in [p for p in parts if p.type == 'CURVES']: q.location = h.rig.location
    gi(h, spec, name, parts, clothsim); accessories(h, spec, name, parts); return h, parts
def shell(h, name, sel, off, m, V=None):
    """A garment cut from the body and pushed outward."""
    F = [f for f in h.faces('body') if sel[f].min() > .5]; V = h.V.copy(); nr = np.zeros_like(V)
    for f in F: a = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); nr[f] += a
    nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-12
    idx = np.unique(np.concatenate(F)); nb = {i: set() for i in idx}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): nb[a].add(b); nb[b].add(a)
    for _ in range(3): V2 = V.copy(); [V2.__setitem__(i, V[i] * .4 + V[list(nb[i])].mean(0) * .6) for i in idx if len(nb[i]) > 2]; V = V2
    V[idx] += nr[idx] * off[idx][:, None]; return h.part(name, F, V, m)
def gi(h, spec, name, parts, sim):
    col = spec.get('gi', (.62, .61, .57)); m = cloth_mat(col); z = h.V[:, 2]; k = z.max() / 1.75; arm = wt(h, 'upperarm', 'lowerarm'); hand = wt(h, 'wrist', 'metacarpal', 'finger'); leg = wt(h, 'upperleg', 'lowerleg'); foot = wt(h, 'foot', 'toe'); head = wt(h, 'head', 'neck02', 'neck03', 'jaw', 'special', 'levator', 'oris', 'risorius', 'temporalis', 'oculi', 'orbicularis'); J = lambda b: h.J[human.RIG['bones'][b]['head']]
    el, wr = J('lowerarm01.R'), J('wrist.R'); ax = lambda s: (h.V - J(f'lowerarm01.{s}')) @ ((J(f'wrist.{s}') - J(f'lowerarm01.{s}')) / np.sum((J(f'wrist.{s}') - J(f'lowerarm01.{s}')) ** 2)); along = np.where(h.V[:, 0] < 0, ax('R'), ax('L')); waist = J('spine05')[2] + .02 * k
    neck = (z > J('neck01')[2] - .005) ; v = (h.V[:, 1] < J('neck01')[1]) & (np.abs(h.V[:, 0]) < .026 * k * np.clip((z - (waist + .16 * k)) / (.26 * k), 0, 1.5)); top = (head < .3) & (hand < .3) & ~(neck & ((np.abs(h.V[:, 0]) < .070 * k) | (z > J('neck01')[2] + .05 * k))) & (leg < .75) & (z > waist - .20 * k) & ~((along > .62) & (arm > .5)); top = top & ~v
    cuff = np.clip(along + .5, 0, 1.2) * (arm > .5); off = .016 + .030 * cuff + .012 * (z < waist); jk = shell(h, 'jacket', top.astype(float), off, m)
    lg = np.clip((J('upperleg01.R')[2] - z) / (J('upperleg01.R')[2] - J('foot.R')[2]), 0, 1); pants = (z < waist + .02 * k) & (foot < .4) & (hand < .1) & (arm < .1) & (z > J('foot.R')[2] + .035 * k); pt = shell(h, 'pants', pants.astype(float), .012 + .034 * lg, m)
    for o, pin in ((pt, lambda V, i: V[:, 2] > waist - .04 * k), (jk, lambda V, i: (V[:, 2] > J('upperarm01.R')[2] - .02 * k) & (np.abs(V[:, 0]) < .16 * k) | (np.abs(V[:, 2] - waist) < .025 * k) & (np.abs(V[:, 0]) < .3 * k) & (arm[i] < .3))):
        i = np.array(o['idx']); rest = h.V[i]; P = bake(o); F = [list(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); n = mesh('cloth', P, F, m); p = pin(rest, i); s1 = n.modifiers.new('s', 'SUBSURF'); s1.levels = s1.render_levels = 1
        if sim:
            g = n.vertex_groups.new(name='pin'); g.add([int(x) for x in np.where(p)[0]], 1, 'REPLACE'); c = n.modifiers.new('cloth', 'CLOTH'); cs = c.settings; cs.quality = 6; cs.mass = .35; cs.tension_stiffness = cs.compression_stiffness = 22; cs.shear_stiffness = 8; cs.bending_stiffness = .25; cs.vertex_group_mass = 'pin'; cs.shrink_min = -.10; c.collision_settings.distance_min = .006; c.collision_settings.use_self_collision = False; c.point_cache.frame_start = 1; c.point_cache.frame_end = 26
        so = n.modifiers.new('so', 'SOLIDIFY'); so.thickness = .007; so.offset = 0; s2 = n.modifiers.new('s2', 'SUBSURF'); s2.levels = 0; s2.render_levels = 1; parts.append(n)
    # Lapels and belt follow the posed torso.
    body = parts[0]; idx = np.array(body['idx']); s0 = [md for md in body.modifiers if md.type == 'SUBSURF'][0]; s0.show_viewport = False; P = bake(body); full = np.zeros_like(h.V); full[idx] = P; h.posed = full; s0.show_viewport = True
    from mathutils.bvhtree import BVHTree
    tv = [f for f in h.faces('body') if (arm[f].max() < .4) and hand[f].max() < .1]; bvh = BVHTree.FromPolygons([Vector(v) for v in full], tv); S = lambda b: h.rig.matrix_world @ h.world(b)
    lm = cloth_mat(tuple(min(1, c * 1.04) for c in col), 'lapel'); Ms, Mn = S('spine03'), S('spine01'); wz = waist
    for side, lift in ((1, .030), (-1, .037)):
        pts = []
        for t in np.linspace(0, 1, 26):
            zz = (J('neck01')[2] + .035 * k) * (1 - t) + wz * t; x = side * (.066 * k * (1 - t) ** .8 - .058 * k * t); yb = J('neck01')[1]; M = Mn if t < .45 else Ms if t < .8 else S('spine05'); a = M @ Vector((x, yb - .5, zz)); d = (M.to_3x3() @ Vector((0, 1, 0))).normalized(); hit = bvh.ray_cast(a, d, 1.0)
            if hit[0]: pts.append((hit[0] + (hit[1] if hit[1].dot(d) < 0 else -hit[1]) * (lift + .004), hit[1] if hit[1].dot(d) < 0 else -hit[1]))
        V, F = [], []
        for q, (c, nr) in enumerate(pts): nx = pts[min(q + 1, len(pts) - 1)][0] - pts[max(q - 1, 0)][0]; ac = nx.cross(nr).normalized() * .031 * k; V += [c - ac, c + nr * .004, c + ac]
        for q in range(len(pts) - 1): F += [(q * 3, q * 3 + 1, q * 3 + 4, q * 3 + 3), (q * 3 + 1, q * 3 + 2, q * 3 + 5, q * 3 + 4)]
        l = mesh('lapel', np.array([tuple(v) for v in V]), F, lm); a = l.modifiers.new('a', 'SOLIDIFY'); a.thickness = .009; b = l.modifiers.new('b', 'SUBSURF'); b.levels = b.render_levels = 2; parts.append(l)
    bm = cloth_mat(spec.get('belt', (.012, .012, .014)), 'belt'); M = S('spine05'); ring = []; ctr = M @ Vector((0, J('spine05')[1], wz)); up = (M.to_3x3() @ Vector((0, 0, 1))).normalized()
    for a in np.linspace(0, 2 * math.pi, 48, endpoint=False):
        d = (M.to_3x3() @ Vector((math.sin(a), -math.cos(a), 0))).normalized(); hit = bvh.ray_cast(ctr + d * .6, -d, .6); ring.append(((hit[0] if hit[0] else ctr + d * .15) + d * .040, d))
    V, F = [], []
    for c, d in ring: V += [c - up * .024 * k, c + d * .004, c + up * .024 * k]
    nR = len(ring)
    for q in range(nR): r = (q + 1) % nR; F += [(q * 3, q * 3 + 1, r * 3 + 1, r * 3), (q * 3 + 1, q * 3 + 2, r * 3 + 2, r * 3 + 1)]
    b = mesh('belt', np.array([tuple(v) for v in V]), F, bm); a = b.modifiers.new('a', 'SOLIDIFY'); a.thickness = .010; a = b.modifiers.new('b', 'SUBSURF'); a.render_levels = 2; parts.append(b); c, d = ring[0]
    kn = stage.box('knot', c + d * .014, (.062 * k, .034, .050 * k), bm, .014, 4); parts.append(kn)
    for sx, L in ((-1, .20), (1, .24)): t = stage.box('tail', c + d * .012 + Vector((sx * .042 * k, 0, -L / 2 * k)), (.040 * k, .008, L * k), bm, .003); t.rotation_euler = (.0, -sx * .26, 0); parts.append(t)
    if sim:
        cm = parts[0].modifiers.new('col', 'COLLISION'); parts[0].collision.thickness_outer = .004; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = 26
        for fr in range(1, 27): sc.frame_set(fr)
        for n in [q for q in parts if q.name.startswith('cloth')]:
            dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(n.evaluated_get(dg)); old = n.data; n.modifiers.clear(); n.data = me; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); a = n.modifiers.new('s2', 'SUBSURF'); a.levels = 0; a.render_levels = 1
        parts[0].modifiers.remove(cm)
    inner = (top & ((arm < .5) | (along < -.45)) | pants & (z > J('foot.R')[2] + .12 * k)) & ~((h.V[:, 1] < J('neck01')[1]) & (np.abs(h.V[:, 0]) < .09 * k) & (z > waist + .05 * k)); trim(h, parts, inner)
def trim(h, parts, hidden):
    """Drops the skin under the clothes so it cannot poke through."""
    import bmesh
    o = parts[0]; idx = np.array(o['idx']); hide = hidden[idx]; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(hide[v.index] for v in f.verts)], context='FACES'); bm.to_mesh(o.data); bm.free()
def accessories(h, spec, name, parts):
    M = h.rig.matrix_world @ h.world('head'); _, c, r = head_coords(h, h.V[:1]); body = parts[0]; hm = lambda x, y, z: M @ Vector((c[0] + x * r[0], c[1] - y * r[1], c[2] + z * r[2]))
    if spec.get('band', True):
        from mathutils.bvhtree import BVHTree
        bvh = BVHTree.FromPolygons([Vector(v) for v in h.V], h.faces('body')); m = mat('band', spec.get('bandcol', (.30, .006, .006)), .8); V, F = [], []; n = 64; puff = {'big': .016, 'afro': .010, 'perm': .006, 'swept': .004, 'bob': .008, 'part': .005}.get(spec.get('do'), .003)
        for q in range(n):
            a = 2 * math.pi * q / n; d = Vector((math.sin(a), -math.cos(a), 0)); tilt = .035 * -math.cos(a) * -1
            for dz in (-.013, 0, .013):
                p0 = Vector((c[0], c[1], c[2] + .56 * r[2] + dz - .022 * (1 - math.cos(a)) / 2 * 2)); hit = bvh.ray_cast(p0 + d * .3, -d, .3); p = (hit[0] if hit[0] else p0 + d * .08) + d * (.0045 + puff * (1 - max(0, math.cos(a)) ** .5) + (.002 if dz == 0 else 0)); V.append(tuple(M @ p))
        for q in range(n): e = (q + 1) % n; F += [(q * 3, q * 3 + 1, e * 3 + 1, e * 3), (q * 3 + 1, q * 3 + 2, e * 3 + 2, e * 3 + 1)]
        o = mesh('band', np.array(V), F, m); a = o.modifiers.new('a', 'SOLIDIFY'); a.thickness = .004; a = o.modifiers.new('s', 'SUBSURF'); a.render_levels = 1; parts.append(o)
    if spec.get('glasses'):
        m = mat('frame', spec.get('framecol', (.015, .012, .010)), .25); ey = [h.J[human.RIG['bones'][f'eye.{s}']['head']] for s in 'RL']; fy = c[1] - r[1] * 1.20
        w, hh, rr = spec['glasses']
        for e in ey:
            V, F = [], []; n = 40
            for q in range(n):
                a = 2 * math.pi * q / n; co, si = math.cos(a), math.sin(a); f = lambda v: math.copysign(abs(v) ** rr, v); p = Vector((e[0] + f(co) * w, fy + .008 * abs(e[0] + f(co) * w) / .06, e[2] - .004 + f(si) * hh))
                nrm = Vector((co, 0, si)); V += [tuple(M @ (p + nrm * .0028 + Vector((0, -.002, 0)))), tuple(M @ (p - nrm * .0018 + Vector((0, -.002, 0)))), tuple(M @ (p - nrm * .0018 + Vector((0, .003, 0)))), tuple(M @ (p + nrm * .0028 + Vector((0, .003, 0))))]
            for q in range(n): F += [tuple(((q + a) % n) * 4 + b for a, b in ((0, j), (0, (j + 1) % 4), (1, (j + 1) % 4), (1, j))) for j in range(4)]
            parts.append(mesh('rim', np.array(V), F, m))
        def bar(a, b, t): a, b = M @ a, M @ b; bpy.ops.mesh.primitive_cylinder_add(radius=t, depth=(b - a).length, location=(a + b) / 2); o = bpy.context.object; o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(m); parts.append(o)
        x = abs(ey[0][0]) - w; bar(Vector((-x, fy, ey[0][2] + .004)), Vector((x, fy, ey[0][2] + .004)), .0024)
        for s in (-1, 1): bar(Vector((s * (abs(ey[0][0]) + w), fy + .010, ey[0][2] + .006)), Vector((s * (r[0] * 1.03), c[1] + .02, ey[0][2] + .008)), .0022)
