"""Builds a posed human from the CC0 MakeHuman base mesh. Needs MH=path to makehuman/data."""
import bpy, json, os, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
MH = os.environ['MH']
def load_base():
    V, F, G, cur = [], [], [], ''
    for l in open(f'{MH}/3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): cur = l.split()[1]
        elif l.startswith('f '): F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]]); G.append(cur)
    return np.array(V), F, np.array(G)
BASE = load_base(); RIG = json.load(open(f'{MH}/rigs/default.mhskel')); WTS = json.load(open(f'{MH}/rigs/default_weights.mhw'))['weights']
_t = {}
def target(name):
    if name not in _t:
        i, d = [], []
        for l in open(f'{MH}/targets/{name}.target'):
            if l[0] in '#\n': continue
            a = l.split(); i.append(int(a[0])); d.append([float(x) for x in a[1:4]])
        _t[name] = (np.array(i, int), np.array(d).reshape(-1, 3))
    return _t[name]
def shape(s):
    """s: sex, age 0 young..1 old, weight/muscle -1..1, race {..}, mods {target: amount}"""
    V = BASE[0].copy(); add = lambda n, w: V.__setitem__(target(n)[0], V[target(n)[0]] + target(n)[1] * w) if w else None
    sex = s['sex']; A = {'young': 1 - s.get('age', 0), 'old': s.get('age', 0)}
    lv = lambda v, a: {f'min{a}': max(0, -v), f'average{a}': 1 - abs(v), f'max{a}': max(0, v)}
    for a, wa in A.items():
        for r, wr in s.get('race', {'caucasian': 1}).items(): add(f'macrodetails/{r}-{sex}-{a}', wa * wr)
        for m, wm in lv(s.get('muscle', 0), 'muscle').items():
            for w, ww in lv(s.get('weight', 0), 'weight').items():
                add(f'macrodetails/universal-{sex}-{a}-{m}-{w}', wa * wm * ww)
                if s.get('height'): add(f"macrodetails/height/{sex}-{a}-{m}-{w}-{'max' if s['height'] > 0 else 'min'}height", wa * wm * ww * abs(s['height']))
                if s.get('ideal'): add(f'macrodetails/proportions/{sex}-{a}-{m}-{w}-idealproportions', wa * wm * ww * s['ideal'])
    for n, w in s.get('mods', {}).items(): add(n, w)
    return V
B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) * .1          # MakeHuman decimetres, Y up -> metres, Z up
def mesh(name, V, F, mat=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(V.tolist() if hasattr(V, 'tolist') else V, [], F); m.update(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if mat: m.materials.append(mat)
    return o
class Human:
    def __init__(self, spec):
        self.spec = spec; V = shape(spec); J = {k: V[v].mean(0) for k, v in RIG['joints'].items()}; self.V = B(V); self.J = {k: B(v) for k, v in J.items()}
        foot = self.V[np.unique(np.concatenate([BASE[1][i] for i in np.where(BASE[2] == 'body')[0]]))][:, 2].min(); self.V[:, 2] -= foot
        for k in self.J: self.J[k] = self.J[k] - np.array([0, 0, foot])
        arm = bpy.data.armatures.new('rig'); self.rig = bpy.data.objects.new('rig', arm); bpy.context.collection.objects.link(self.rig); bpy.context.view_layer.objects.active = self.rig; bpy.ops.object.mode_set(mode='EDIT')
        for n, b in RIG['bones'].items():
            e = arm.edit_bones.new(n); e.head = self.J[b['head']]; e.tail = self.J[b['tail']]; e.roll = 0
        for n, b in RIG['bones'].items():
            if b['parent']: arm.edit_bones[n].parent = arm.edit_bones[b['parent']]
        bpy.ops.object.mode_set(mode='OBJECT')
        n = len(self.V); self.W = {k: np.zeros(n) for k in WTS}
        for k, w in WTS.items():
            if w: a = np.array(w); self.W[k][a[:, 0].astype(int)] = a[:, 1]
        self.head = self.J[RIG['bones']['head']['head']]
    def faces(self, *groups): return [BASE[1][i] for i in np.where(np.isin(BASE[2], groups))[0]]
    def part(self, name, F, V=None, mat=None, rig=True):
        """A mesh from base faces, skinned to the rig."""
        V = self.V if V is None else V; idx = np.unique(np.concatenate(F)); mp = -np.ones(len(V), int); mp[idx] = range(len(idx)); o = mesh(name, V[idx], [[int(mp[i]) for i in f] for f in F], mat); o['idx'] = idx.tolist()
        if rig: self.skin(o, idx)
        return o
    def skin(self, o, idx):
        for k, w in self.W.items():
            nz = np.where(w[idx] > .001)[0]
            if len(nz):
                g = o.vertex_groups.new(name=k)
                for i in nz: g.add([int(i)], float(w[idx[i]]), 'REPLACE')
        m = o.modifiers.new('rig', 'ARMATURE'); m.object = self.rig; o.parent = self.rig
    # Posing: rotations are given in world axes about the bone's head.
    def rot(self, bone, axis, deg):
        bpy.context.view_layer.update(); b = self.rig.pose.bones[bone]; M = b.matrix.copy(); h = M.translation.copy(); R = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, Vector(axis)) @ Matrix.Translation(-h); b.matrix = R @ M; bpy.context.view_layer.update()
    def reach(self, chain_end, chain, target, pole):
        """Two-bone reach: upper bones, lower bones -> hand at target, elbow toward pole."""
        bpy.context.view_layer.update(); P = self.rig.pose.bones; up, lo = chain; S = P[up].head.copy(); E = P[lo].head.copy(); H = P[chain_end].head.copy(); a = (E - S).length; b = (H - E).length; T = Vector(target); d = T - S; L = min(d.length, (a + b) * .999); dn = d.normalized()
        x = (a * a - b * b + L * L) / (2 * L); h = math.sqrt(max(0, a * a - x * x)); pv = Vector(pole) - S; pv = (pv - dn * pv.dot(dn)).normalized(); E2 = S + dn * x + pv * h
        self.aim(up, E - S, E2 - S); bpy.context.view_layer.update(); E = P[lo].head.copy(); H = P[chain_end].head.copy(); self.aim(lo, H - E, (S + dn * L) - E)
    def aim(self, bone, v0, v1):
        q = v0.normalized().rotation_difference(v1.normalized()); b = self.rig.pose.bones[bone]; M = b.matrix.copy(); h = M.translation.copy(); b.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ M; bpy.context.view_layer.update()
    def world(self, bone): return self.rig.pose.bones[bone].matrix @ self.rig.data.bones[bone].matrix_local.inverted()
