"""Crops the renders in /tmp/art, writes img/*.webp and src/art.js."""
import os, json, glob, sys
from PIL import Image, ImageFilter, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = '/tmp/art'; os.makedirs(f'{R}/img', exist_ok=True); art = {}
def sprite(src, name, q=84):
    im = Image.open(src).convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0); b = a.getbbox(); b = (max(0, b[0] - 2), max(0, b[1] - 2), min(im.width, b[2] + 2), min(im.height, b[3] + 2)); im.crop(b).save(f'{R}/img/{name}.webp', quality=q, method=6, alpha_quality=88); art[name] = [b[0], b[1], b[2] - b[0], b[3] - b[1]]
for s in ('full', 'dent', 'crumple', 'crush', 'flat'):
    if os.path.exists(f'{T}/props_{s}.png'): sprite(f'{T}/props_{s}.png', f'props_{s}', 88)
if os.path.exists(f'{T}/logo.png'):  # the title, with the gaps between its three rows closed up
    im = Image.open(f'{T}/logo.png'); im = im.crop(im.getbbox()); rows = [im.getchannel('A').crop((0, y, im.width, y + 1)).getbbox() is not None for y in range(im.height)]; parts = []; y = 0
    while y < im.height:
        if rows[y]: z = next((k for k in range(y, im.height) if not rows[k]), im.height); parts.append((y, z)); y = z
        else: y += 1
    parts = [p for p in parts if p[1] - p[0] > 8]; gap = 34; out = Image.new('RGBA', (im.width, sum(b - a for a, b in parts) + gap * (len(parts) - 1))); y = 0
    for a, b in parts: out.paste(im.crop((0, a, im.width, b)), (0, y)); y += b - a + gap
    out.resize((1100, 1100 * out.height // out.width), Image.LANCZOS).save(f'{R}/img/logo.webp', quality=90, method=6)
n = 0
for i in range(12):
    for p in ('guard', 'raise', 'hit', 'tap', 'smash', 'cheer', 'sore'):
        f = f'{T}/fighter_{i}_{p}.png'
        if os.path.exists(f): sprite(f, f'f{i}_{p}')
    if os.path.exists(f'{T}/portrait_{i}.png'): Image.open(f'{T}/portrait_{i}.png').convert('RGBA').crop((90, 80, 550, 540)).resize((336, 336), Image.LANCZOS).save(f'{R}/img/p{i}.webp', quality=86, method=6); n = i + 1
if os.path.exists(f'{T}/bg.png'):
    bg = Image.open(f'{T}/bg.png').convert('RGB'); bg.save(f'{R}/img/room.webp', quality=84, method=6); ImageEnhance.Brightness(bg.resize((960, 540), Image.LANCZOS).filter(ImageFilter.GaussianBlur(9))).enhance(.62).save(f'{R}/img/blur.webp', quality=78, method=6)
open(f'{R}/src/art.js', 'w').write('// Written by art/pack.py: where each picture sits in the shared 1920x1080 frame.\nexport const CAST = 12;\nexport const ART = ' + json.dumps(art, separators=(',', ':')) + ';\n')
print(len(art), 'sprites', n, 'portraits', sum(os.path.getsize(f) for f in glob.glob(f'{R}/img/*')) // 1024, 'KB')
