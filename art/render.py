"""python render.py fighter 0 guard | portrait 3 | props full | bg   -> PNGs in /tmp/art"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
STATES = {'full': 0, 'dent': .22, 'crumple': .48, 'crush': .75, 'flat': .92}
def props(st): q = STATES[st]; snap = st == 'flat'; P = blocks(); K = plank(snap); C = can(q); C.location.z -= .185 if snap else 0; return P, K, C
def bounce():
    for n, V, c in (('f', [(-5, -3, 0), (5, -3, 0), (5, 2.6, 0), (-5, 2.6, 0)], (.18, .015, .012)), ('w', [(-5, 2.6, 0), (5, 2.6, 0), (5, 2.6, 4), (-5, 2.6, 4)], (.12, .055, .028))): o = obj(n, V, [(0, 1, 2, 3)], mat(n, c, .9)); o.visible_camera = False
def tree(o): return [o] + [x for c in o.children for x in tree(c)]
def main(kind, *a):
    s = reset(int(os.environ.get('SPP', 40))); s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THR', 1)); out = f'{TMP}/{"_".join((kind,) + a)}.png'
    if kind == 'bg':
        s.cycles.samples = 96; room(); blocks(); 
        for o in plank() + tree(can(0)): o.visible_camera = False
        return shoot(out)
    if kind == 'props':
        bounce(); P, K, C = props(a[0])
        for o in P: o.is_holdout = True
        return shoot(out, True)
    import fighter; from cast import CAST
    spec = dict(CAST[int(a[0])], seed=int(a[0]) + 3)
    if kind == 'portrait':
        h, parts = fighter.build(spec, 'idle', 0, a[1] if len(a) > 1 else None); c = h.rig.matrix_world @ h.world('head') @ Vector(h.head) + Vector((0, 0, .045)); o = s.camera; s.render.resolution_x = s.render.resolution_y = 640; o.location = c + Vector((.12, -1.9, .02)); o.rotation_euler = (c - o.location).to_track_quat('-Z', 'Y').to_euler(); o.data.angle_y = .30; return shoot(out, True)
    name = a[1]; st = {'hit': 'crush', 'tap': 'dent', 'smash': 'flat'}.get(name, 'full'); depth = {'hit': .125, 'tap': .02, 'smash': .31}.get(name, 0); fighter.build(spec, {'tap': 'hit', 'smash': 'hit'}.get(name, name), depth, 'pain' if name == 'tap' else None); bounce(); P, K, C = props(st)
    # Only a landed hand is drawn over the can. Every other pose is drawn behind the plank, so it needs no cut-out for it.
    for o in P: o.is_holdout = True
    for o in K + tree(C):
        if name in ('hit', 'tap', 'smash'): o.is_holdout = True
        else: o.visible_camera = False
    if name == 'sore':                                   # the shorter fighters' elbows would be inside the can, in the dark
        for o in tree(C): o.hide_render = True
    s.render.use_border = True; s.render.use_crop_to_border = False; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = .28, .72, 0, 1; shoot(out, True)
main(*sys.argv[1:])
