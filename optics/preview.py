"""preview.py CH t1,t2,...|auto|a:b:n out.png  -> tile of frames from chapter CH"""
import sys, numpy as np
from PIL import Image
import scenes
ci = int(sys.argv[1]); c, sc = scenes.build(ci); a = sys.argv[2]
if a == 'auto': ts = list(np.linspace(1, c.dur - 1.3, 8))
elif a.count(':') == 2: x, y, n = a.split(':'); ts = list(np.linspace(float(x), float(y), int(n)))
else: ts = [float(x) for x in a.split(',')]
print(f'ch{ci} dur {c.dur:.1f}s', 'paras at', [round(c.p(i), 1) for i in range(len(c.cut) - 1)])
ims = [Image.fromarray(np.clip(sc.frame(t), 0, 255).astype(np.uint8)).resize((640, 360)) for t in ts]
n = min(4, len(ims)); rows = (len(ims) + n - 1) // n; tile = Image.new('RGB', (n * 644, rows * 364), 'white')
for i, im in enumerate(ims): tile.paste(im, (i % n * 644, i // n * 364))
tile.save(sys.argv[3]); print('t =', [round(float(t), 1) for t in ts])
