"""Overlay a Veo clip (character on plain navy) onto a scene video.
Alpha comes from how far each pixel is from the clip's navy background, so the
see-through wings stay see-through and the faint floor shadow is dropped.
usage: overlay.py scene.mp4 clip.mp4 out.mp4 scale x y start dur"""
import sys, subprocess, numpy as np
scene, clip, out = sys.argv[1:4]
sc, X, Y, T0, DUR = float(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), float(sys.argv[7]), float(sys.argv[8])
W, H, FPS = 1920, 1080, 30
cw, ch = int(1280 * sc) // 2 * 2, int(720 * sc) // 2 * 2
BGc = np.array([10, 18, 36], float)
def reader(args, w, h):
    p = subprocess.Popen(['ffmpeg', '-v', 'error'] + args + ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3: return
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
S = reader(['-i', scene, '-t', str(DUR)], W, H)
C = reader(['-i', clip, '-vf', f'fps={FPS},scale={cw}:{ch}'], cw, ch)
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
last = None
for k, fr in enumerate(S):
    fr = fr.astype(float)
    if k / FPS >= T0:
        c = next(C, None)
        if c is None: c = last          # clip ended: hold its last frame
        last = c
        if c is not None:
            c = c.astype(float)
            dist = np.abs(c - BGc).max(2)
            a = np.clip((dist - 7) / 22, 0, 1)[..., None]
            x0, y0 = max(X, 0), max(Y, 0); x1, y1 = min(X + cw, W), min(Y + ch, H)
            sub = c[y0 - Y:y1 - Y, x0 - X:x1 - X]; al = a[y0 - Y:y1 - Y, x0 - X:x1 - X]
            fr[y0:y1, x0:x1] = fr[y0:y1, x0:x1] * (1 - al) + sub * al
    ff.stdin.write(np.clip(fr, 0, 255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
