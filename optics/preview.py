"""preview.py CH t1,t2,... out.png  -> tile of frames from chapter CH at those chapter times"""
import sys, numpy as np
from PIL import Image
import scenes
ci = int(sys.argv[1]); c, sc = scenes.SC[ci]()
ts = [float(x) for x in sys.argv[2].split(',')] if sys.argv[2] != 'auto' else list(np.linspace(1, c.dur - 1.3, 8))
print(f'ch{ci} dur {c.dur:.1f}s', 'paras at', [round(c.p(i), 1) for i in range(len(c.cut) - 1)])
ims = [Image.fromarray(np.clip(sc.frame(t), 0, 255).astype(np.uint8)).resize((640, 360)) for t in ts]
n = min(4, len(ims)); rows = (len(ims) + n - 1) // n; tile = Image.new('RGB', (n * 644, rows * 364), 'white')
for i, im in enumerate(ims): tile.paste(im, (i % n * 644, i // n * 364))
tile.save(sys.argv[3]); print('t =', [round(t, 1) for t in ts])
