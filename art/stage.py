"""The set, the props, the lights and the one camera every picture shares."""
import bpy, math, os, numpy as np
from mathutils import Vector, noise
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = '/tmp/art'; os.makedirs(TMP, exist_ok=True)
PLANK_TOP, CAN_L, CAN_R = .80, .42, .114; CAN_Z = PLANK_TOP + CAN_R; W, H = 1920, 1080
def font(n, s): return ImageFont.truetype(f'{HERE}/fonts/{n}.ttf', s)
def mat(name, color=(.8, .8, .8), rough=.5, metal=0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
class N:
    """Small helper for node graphs."""
    def __init__(s, m): s.t = m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.co = s.t.nodes.new('ShaderNodeTexCoord')
    def node(s, kind, inp=None, **attrs):
        n = s.t.nodes.new('ShaderNode' + kind)
        for k, v in attrs.items(): setattr(n, k, v)
        for k, v in (inp or {}).items():
            if hasattr(v, 'is_output'): s.t.links.new(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        return n
    def link(s, a, b): s.t.links.new(a, s.b.inputs[b])
    def map(s, scale, space='Object', rot=(0, 0, 0)): return s.node('Mapping', {'Vector': s.co.outputs[space], 'Scale': scale, 'Rotation': rot}).outputs[0]
    def noise(s, scale, vec, detail=6, rough=.6): return s.node('TexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough}).outputs[0]
    def ramp(s, fac, stops):
        n = s.node('ValToRGB', {'Fac': fac}); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for x, (p, c) in zip(e, stops): x.position = p; x.color = (*c, 1)
        return n.outputs[0]
    def bump(s, h, strength=.3, dist=.01): s.link(s.node('Bump', {'Height': h, 'Strength': strength, 'Distance': dist}).outputs[0], 'Normal')
def obj(name, V, F, m, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], F); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def box(name, c, s, m, bevel=0, seg=3):
    x, y, z = [v / 2 for v in s]; V = [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj(name, V, F, m); o.location = c
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg
    return o
def text_image(path, size, bg, items):
    im = Image.new('RGBA', size, bg); d = ImageDraw.Draw(im)
    for t, f, s, xy, col, *o in items: d.text(xy, t, font=font(f, s), fill=col, anchor='mm', **(o[0] if o else {}))
    im.save(path); return im
def label():
    if os.path.exists(f'{TMP}/label.png'): return f'{TMP}/label.png'                   # several renders share it
    w, h = 1800, 3075; im = Image.new('RGBA', (w, h), (196, 200, 204, 255)); d = ImageDraw.Draw(im)
    d.rectangle((250, 0, 1550, h), fill=(150, 12, 12)); 
    for x in (250, 1522): d.rectangle((x, 0, x + 28, h), fill=(232, 184, 88))
    for x in (296, 1492): d.rectangle((x, 0, x + 9, h), fill=(232, 184, 88))
    for k in range(3):
        y = h * (k + .5) / 3; d.ellipse((400, y - 385, 1400, y + 385), fill=(120, 6, 8)); d.text((900, y - 40), 'POLE', font=font('Anton', 560), fill=(250, 246, 236), anchor='mm', stroke_width=16, stroke_fill=(40, 4, 4)); d.text((900, y + 330), 'FESTIVUS LAGER', font=font('BarlowB', 130), fill=(240, 196, 104), anchor='mm'); d.text((900, y + 445), 'HIGH STRENGTH-TO-WEIGHT RATIO', font=font('BarlowB', 58), fill=(250, 246, 236), anchor='mm')
    p = f'{TMP}/label.png'; im.convert('RGB').save(p); return p
def can(q=0, seed=3):
    """A full can on its side. q folds it: 0 whole, 1 flat in the middle."""
    prof = [(-1, 0), (-1, .5), (-.985, .74), (-1.0, .78), (-.995, .83), (-.95, .87), (-.90, .97), (-.86, 1)]; mid = [(-.86 + 1.70 * i / 72, 1) for i in range(1, 72)]; end = [(.84, 1), (.90, .95), (.955, .86), (.985, .84), (1.0, .86), (1.0, .82), (.965, .80), (.96, .5), (.96, 0)]
    P = prof + mid + end; n = 96; V, UV = [], []
    for u, r in P:
        for j in range(n + 1):
            a = 2 * math.pi * j / n; x, y, z = u * CAN_L / 2, -math.sin(a) * r * CAN_R, math.cos(a) * r * CAN_R
            if q:
                g = math.exp(-(u / .36) ** 2); top = (z + CAN_R) / (2 * CAN_R)                                  # 0 at the bottom, 1 on top
                cr = (noise.noise(Vector((u * 9, math.cos(a) * 1.6, math.sin(a) * 1.6 + seed))) * .30 + noise.noise(Vector((u * 24, math.cos(a) * 3, seed + math.sin(a) * 3))) * .12) * CAN_R * q * (.35 + g)
                flat = 1 - .9 * q * g; z = -CAN_R + (z + CAN_R) * flat; y *= 1 + .38 * q * g; z += abs(u) ** 1.3 * CAN_R * .26 * q; x *= 1 - .10 * q; x -= math.copysign(1, u) * (top - .3) * .045 * q * min(1, abs(u) * 2); y += cr * .7; z += cr * (top * .9 + .1); z = max(z, -CAN_R * .995)
            V.append((x, y, z)); UV.append(((u + 1) / 2, (1.03 - j / n) % 1.0001))
    F = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(len(P) - 1) for j in range(n)]
    m = mat('can', rough=.24, metal=.92); g = N(m); im = g.node('TexImage', {'Vector': g.co.outputs['UV']}); im.image = bpy.data.images.load(label()); g.link(im.outputs[0], 'Base Color'); drops = g.noise(260, g.map((1, 1, 1)), 2); g.bump(g.ramp(drops, [(.60, (0, 0, 0)), (.68, (1, 1, 1))]), .25, .002)
    o = obj('can', V, F, m, True); uv = o.data.uv_layers.new(name='uv')
    for l in o.data.loops: uv.data[l.index].uv = UV[l.vertex_index]
    tab = box('tab', (CAN_L / 2 * .97 * (1 - .1 * q), 0, .02 + .06 * q * CAN_R / .1), (.006, .03, .05), mat('tab', (.7, .72, .74), .25, 1), .003); tab.parent = o; o.location = (0, 0, CAN_Z); return o
def wood():
    m = mat('wood', rough=.62); g = N(m); v = g.map((1.2, 22, 22)); a = g.noise(2.2, v, 8); rings = g.node('TexWave', {'Vector': g.map((.8, 9, 9)), 'Scale': 1.6, 'Distortion': 7, 'Detail': 4}, wave_type='RINGS').outputs[1]
    mix = g.node('Mix', {0: .45, 2: a, 3: rings}).outputs[0]; g.link(g.ramp(mix, [(.25, (.36, .17, .06)), (.5, (.62, .37, .16)), (.75, (.80, .55, .29))]), 'Base Color'); g.bump(a, .35, .004); return m
def plank(snap=0, sag=0):
    m = wood(); L, D, T, n = .86, .15, .042, 60; out = []
    for side in ((-1, 1) if snap else (0,)):
        V, xs = [], np.linspace(-L, L, 2 * n + 1) if not side else np.linspace(.012, L, n + 1) * side
        for i, x in enumerate(xs):
            for y, z in ((-D / 2, 0), (D / 2, 0), (D / 2, -T), (-D / 2, -T)):
                xx, zz = x, z - sag * .05 * max(0, 1 - (x / .37) ** 2)
                if snap:
                    if i == 0: xx = side * (.012 + .07 * abs(noise.noise(Vector((y * 60, z * 90, side * 3.1)))) * 2)
                    a = math.atan2(.20, .37); px, pz = side * .37, -T; dx, dz = xx - px, zz - pz; s = -side; c_, s_ = math.cos(a), math.sin(a) * s; xx, zz = px + dx * c_ + dz * s_, pz - dx * s_ + dz * c_
                V.append((xx, y, zz))
        k = len(xs); F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(k - 1) for j in range(4)] + [(0, 1, 2, 3), tuple(4 * (k - 1) + j for j in (3, 2, 1, 0))]
        o = obj('plank', V, F, m); o.location = (0, 0, PLANK_TOP); b = o.modifiers.new('b', 'BEVEL'); b.width = .004; b.segments = 2; b.limit_method = 'ANGLE'; out.append(o)
        if snap:
            for i in range(16): h = (i * .618) % 1; o2 = box('spl', (side * (.03 + .03 * h), (i / 15 - .5) * D * .9, PLANK_TOP - .19 - .02 * h), (.05 + .09 * h, .004, .005), m); o2.rotation_euler = (0, side * (.5 - 1.1 * h), .3 * (h - .5)); out.append(o2)
    return out
def blocks():
    m = mat('concrete', rough=.95); g = N(m); v = g.map((1, 1, 1)); a = g.noise(14, v, 10, .7); c = g.noise(130, v, 3); g.link(g.ramp(a, [(.3, (.17, .165, .155)), (.55, (.36, .35, .33)), (.8, (.52, .51, .48))]), 'Base Color'); h = g.node('Math', {0: a, 1: g.ramp(c, [(.35, (0, 0, 0)), (.5, (1, 1, 1))])}, operation='ADD').outputs[0]; g.bump(h, .8, .006)
    out = []; bw, bd, bh, t = .39, .20, .188, .034
    for s in (-1, 1):
        for i in range(4):
            jx, jr = ((i * 7 + (s > 0) * 3) % 5 - 2) * .004, ((i * 5 + (s > 0)) % 5 - 2) * .012; c0 = Vector((s * .565 + jx, 0, .0945 + i * .1895))
            for off, size in [((0, 0, bh / 2 - t / 2), (bw, bd, t)), ((0, 0, -bh / 2 + t / 2), (bw, bd, t)), ((-bw / 2 + t / 2 + .001, 0, 0), (t, bd - .002, bh - t)), ((bw / 2 - t / 2 - .001, 0, 0), (t, bd - .002, bh - t)), ((0, 0, 0), (t, bd - .004, bh - t)), ((0, bd / 2 - .01, 0), (bw - .01, .02, bh - t))]:
                o = box('block', c0 + Vector(off), size, m, .005 if size[0] == bw else 0, 2); out.append(o)
    return out
def room():
    pan = mat('panel', rough=.42); g = N(pan); v = g.map((9, 9, .55)); a = g.noise(2.4, v, 8, .65); g.link(g.ramp(a, [(.3, (.055, .022, .010)), (.55, (.13, .058, .026)), (.8, (.21, .105, .05))]), 'Base Color'); g.bump(a, .15, .004)
    x = -4.2; i = 0
    while x < 4.2: w = [.16, .10, .20, .13][i % 4]; box('pan', (x + w / 2, 2.6, 2.1), (w - .008, .03, 4.4), pan, .006, 2).location.y += (i % 3) * .001; x += w; i += 1
    dk = mat('dark', (.02, .012, .008), .7); box('gap', (0, 2.63, 1.5), (9, .02, 6), dk); box('rail', (0, 2.57, .06), (9, .03, .13), pan, .008); box('rail2', (0, 2.56, .98), (9, .035, .07), pan, .01)
    rug = mat('rug', rough=.98); g = N(rug); v = g.map((1, 1, 1)); a = g.noise(420, v, 2); b = g.noise(3, v, 4); g.link(g.ramp(g.node('Mix', {0: .4, 2: a, 3: b}).outputs[0], [(.3, (.10, .008, .008)), (.7, (.27, .022, .018))]), 'Base Color'); g.bump(a, .9, .01); obj('floor', [(-5, -3, 0), (5, -3, 0), (5, 2.62, 0), (-5, 2.62, 0)], [(0, 1, 2, 3)], rug)
    # The aluminum pole, unadorned, in its stand.
    alu = mat('alu', (.80, .82, .84), .23, 1); bpy.ops.mesh.primitive_cylinder_add(radius=.04, depth=2.9, location=(1.62, 1.95, 1.47), vertices=64); bpy.context.object.data.materials.append(alu); bpy.ops.object.shade_smooth_by_angle(); 
    for r, z, h in ((.24, .02, .04), (.13, .065, .05), (.065, .12, .10)): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(1.62, 1.95, z), vertices=64); bpy.context.object.data.materials.append(alu)
    card = mat('card', (.36, .21, .10), .9); tape = mat('tape', (.50, .36, .19), .4)
    for (x, y, z, s, r, t) in [(-1.75, 2.05, .24, (.62, .5, .48), .12, 'FESTIVUS'), (-1.68, 2.1, .66, (.5, .42, .36), -.10, 'GRIEVANCES 97-04'), (-2.45, 2.0, .22, (.55, .5, .44), -.2, 'NO TINSEL'), (2.55, 2.05, .25, (.6, .5, .5), .15, 'MISC. POLES')]:
        o = box('box', (x, y, z), s, card, .008); o.rotation_euler.z = r; tp = box('tape', (0, -.0, s[2] / 2), (.07, s[1] * 1.004, .004), tape); tp.parent = o
        p = f'{TMP}/{t[:4]}.png'; text_image(p, (800, 400), (0, 0, 0, 0), [(t, 'BarlowB', 150 if len(t) < 10 else 100, (400, 200), (25, 16, 12, 255))]); m = mat('lab', rough=.9); g = N(m); im = g.node('TexImage', {'Vector': g.co.outputs['UV']}); im.image = bpy.data.images.load(p); g.link(im.outputs[0], 'Base Color'); g.link(im.outputs[1], 'Alpha')
        q = obj('lbl', [(-.25, 0, -.125), (.25, 0, -.125), (.25, 0, .125), (-.25, 0, .125)], [(0, 1, 2, 3)], m); q.parent = o; q.location = (0, -s[1] / 2 - .004, 0); uv = q.data.uv_layers.new(); [setattr(uv.data[k], 'uv', c) for k, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
def lights(haze=True):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .13, .20, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    def area(loc, at, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); return o
    area((-1.35, -1.5, 2.75), (0, .1, 1.1), 60, .55, (1, .89, .76)); area((1.9, 1.25, 2.3), (0, .3, 1.25), 62, .5, (1, .28, .16)); area((-1.8, 1.4, 2.1), (0, .35, 1.4), 38, .5, (.45, .66, 1)); area((1.2, -2.4, 1.0), (0, 0, 1), 26, 1.4, (.86, .90, 1)); area((0, .6, 3.1), (0, 1.9, 0), 40, .5, (1, .80, .55)); area((.0, -.7, 2.6), (0, 0, .8), 7, .3, (1, .9, .75))
def camera():
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(54); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (0, -2.15, 1.34); o.rotation_euler = (Vector((0, .4, 1.155)) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
def reset(samples=64, scale=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = W, H; s.render.resolution_percentage = int(100 * scale); s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - High Contrast'; s.view_settings.exposure = .30; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; lights(); camera(); return s
def shoot(path, clear=False): s = bpy.context.scene; s.render.film_transparent = clear; s.render.filepath = path; bpy.ops.render.render(write_still=True)
