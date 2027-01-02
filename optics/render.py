"""render.py [chapters] -> build/chNN.mp4 (video only, 1920x1080, 30 fps)"""
import os, sys, subprocess, numpy as np
from multiprocessing import Pool
import board as b, scenes
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = f'{HERE}/build'; os.makedirs(OUT, exist_ok=True)
_sc = {}


def work(job):
    ci, f0, f1 = job
    if ci not in _sc: _sc.clear(); _sc[ci] = scenes.build(ci)[1]
    sc = _sc[ci]; buf = np.empty((b.H, b.W, 3), np.float32)
    return b''.join(np.clip(sc.frame(i / b.FPS), 0, 255).astype(np.uint8).tobytes() for i in range(f0, f1))


def render(ci, pool):
    c, _ = scenes.build(ci); n = int(round(c.dur * b.FPS)); step = 15
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{b.W}x{b.H}', '-r', str(b.FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-tune', 'stillimage', '-pix_fmt', 'yuv420p',
                           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', f'{OUT}/ch{ci:02d}.mp4'], stdin=subprocess.PIPE)
    for chunk in pool.imap(work, [(ci, f, min(n, f + step)) for f in range(0, n, step)]): ff.stdin.write(chunk)
    ff.stdin.close(); ff.wait(); print(f'ch{ci:02d}: {n} frames', flush=True)


if __name__ == '__main__':
    chs = [int(x) for x in sys.argv[1:]] or range(len(scenes.SC))
    with Pool(4) as pool:
        for ci in chs: render(ci, pool)
