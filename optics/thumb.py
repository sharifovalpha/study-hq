"""thumb.py -> build/thumbnail.png (1280x720)"""
import numpy as np
from PIL import Image
import board as b
from board import text as T, box as BOX
from optdraw import axis, thin, obj, lens_rays, focus
b.rng = np.random.default_rng(77); sc = b.Scene(10)
sc.add(T('ОПТИКА', 90, 250, 190, 'y', 0))
sc.add(T('весь первый курс', 100, 380, 86, 'w', 0))
sc.add(T('{1|f} = {1|u} + {1|v}', 110, 640, 120, 'w', 0)); sc.add(BOX(80, 480, 720, 700, col='o', t0=0, width=6))
y, xl = 560, 1300
sc.add(axis(860, 1880, y, 0)); sc.add(thin(xl, y, 260, 0))
it, v, hi = lens_rays(xl, y, 330, 190, 170, 0, which=(1, 2, 3), reach=1880); sc.add(it)
sc.add(obj(xl - 330, y, 170, 0, 'w', width=8)); sc.add(obj(xl + v, y, hi, 0, 'o', width=8))
sc.add(T('16 минут', 1560, 1010, 90, 'p', 0, anchor='c'))
im = Image.fromarray(np.clip(sc.frame(9), 0, 255).astype(np.uint8)).resize((1280, 720), Image.LANCZOS); im.save('build/thumbnail.png')
