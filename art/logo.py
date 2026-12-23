"""The title, cast in metal. -> /tmp/art/logo.png"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
s = reset(int(os.environ.get('SPP', 64))); s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THR', 2))
for o in [o for o in s.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
# Chrome is only as good as what it reflects: sky above, a dark horizon, warm floor below.
w = s.world; t = w.node_tree; co = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(co.outputs['Generated'], sx.inputs[0]); mp = t.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1; t.links.new(sx.outputs[2], mp.inputs[0]); rp = t.nodes.new('ShaderNodeValToRGB'); t.links.new(mp.outputs[0], rp.inputs[0])
stops = [(0, (.55, .30, .12)), (.40, (.10, .04, .02)), (.485, (.004, .004, .006)), (.515, (.03, .035, .05)), (.60, (.42, .52, .66)), (.78, (1.5, 1.6, 1.7)), (1, (.25, .30, .40))]; e = rp.color_ramp.elements
while len(e) < len(stops): e.new(.5)
for x, (p, c) in zip(e, stops): x.position = p; x.color = (*c, 1)
bg = t.nodes['Background']; t.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.1
def area(loc, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
area((-3, -5, 4), 500, 1.2, (1, .95, .85)); area((4, -3, -1), 260, 1, (1, .35, .15))
chrome = mat('chrome', (.86, .88, .92), .10, 1); g = N(chrome); g.bump(g.noise(3, g.map((1, 60, 1)), 4), .02, .01); gold = mat('gold', (1.0, .56, .14), .14, 1); red = mat('red', (.32, .006, .004), .3, .3)
f = bpy.data.fonts.load(f'{HERE}/fonts/Anton.ttf')
def faced(name, stops, metal):  # the classic painted-chrome face: sky, hard horizon, warm bounce
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 1; b.inputs['Base Color'].default_value = (*metal, 1); b.inputs['Roughness'].default_value = .10
    co = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(co.outputs['Generated'], sx.inputs[0]); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(sx.outputs[1], r.inputs[0]); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for x, (p, c) in zip(e, stops): x.position = p; x.color = (*c, 1)
    ge = t.nodes.new('ShaderNodeNewGeometry'); d = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(ge.outputs['Normal'], d.inputs[0]); k = t.nodes.new('ShaderNodeMath'); k.operation = 'LESS_THAN'; k.inputs[1].default_value = -.995; t.links.new(d.outputs[1], k.inputs[0])
    em = t.nodes.new('ShaderNodeEmission'); t.links.new(r.outputs[0], em.inputs[0]); gl = t.nodes.new('ShaderNodeMixShader'); gl.inputs[0].default_value = .22; t.links.new(em.outputs[0], gl.inputs[1]); t.links.new(b.outputs[0], gl.inputs[2]); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(k.outputs[0], mx.inputs[0]); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes['Material Output'].inputs[0]); return m
steel = faced('steel', [(0, (.95, .90, .82)), (.12, (.62, .50, .40)), (.44, (.05, .035, .04)), (.485, (.012, .012, .02)), (.50, (.95, .97, 1)), (.62, (.62, .72, .86)), (1, (.10, .16, .30))], (.86, .88, .92))
brass = faced('brass', [(0, (1, .86, .42)), (.15, (.85, .42, .07)), (.44, (.10, .025, .004)), (.485, (.03, .006, .002)), (.50, (1, .93, .62)), (.64, (1, .62, .14)), (1, (.42, .13, .015))], (1, .6, .18))
def word(txt, size, z, face, sp=1.05):
    for m, bev, dep, yy in ((red, .105, .12, .16), (gold, .072, .10, .05), (face, .03, .10, -.10)):
        c = bpy.data.curves.new(txt, 'FONT'); c.body = txt; c.font = f; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = dep; c.bevel_depth = bev; c.bevel_resolution = 4; c.space_character = sp; o = bpy.data.objects.new(txt, c); s.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, yy, z); c.materials.append(m)
        # The sharp corners of the N throw long spikes when they are bevelled: trim them to the height of the letters.
        bpy.context.view_layer.update(); hi = lambda b: (min(v[1] for v in b), max(v[1] for v in b)); c.body = 'STH'; bpy.context.view_layer.update(); lo, top = hi(o.bound_box); c.body = txt; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q = bpy.data.objects.new(txt, me); q.matrix_world = o.matrix_world; s.collection.objects.link(q); bpy.data.objects.remove(o)
        for v in me.vertices: v.co.y = min(top, max(lo, v.co.y))
word('FEATS OF', 1.62, 1.12, brass); word('STRENGTH', 2.15, -.72, steel)
bpy.ops.mesh.primitive_cylinder_add(radius=.085, depth=4.9, location=(0, -.05, -1.92), rotation=(0, math.pi / 2, 0), vertices=64); bpy.context.object.data.materials.append(mat('pole', (.82, .84, .87), .16, 1)); bpy.ops.object.shade_smooth_by_angle()
for x in (-2.46, 2.46): bpy.ops.mesh.primitive_cylinder_add(radius=.12, depth=.10, location=(x, -.05, -1.92), rotation=(0, math.pi / 2, 0), vertices=64); bpy.context.object.data.materials.append(gold); bpy.ops.object.shade_smooth_by_angle()
c = s.camera; c.location = (0, -9, -1.1); c.data.angle_y = math.radians(28); c.rotation_euler = (Vector((0, 0, -.12)) - c.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = 1400, 1120; shoot(f'{TMP}/logo.png', True)
