"""Part B animation: a loaf cut into slabs, one slab pulled out (A(x), dx),
then slabs get thinner and close up into the solid (V = ∫A(x)dx).
Renders the left half of a 1920x1080 split screen (960x1080).
usage: loaf.py out.mp4 [still_t ...]   (with still times: writes PNGs instead)"""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2          # SS = supersampling
BG = (10, 16, 38)
CY = (110, 215, 255)                       # glow cyan
FACE = (255, 196, 92)                      # highlighted face (warm)
FONT = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 46 * SS)

L = 6.0                                    # loaf length (x from -3 to 3)

def profile(x):
    """width and height of the loaf's face at position x (rounded ends)."""
    e = max(0.0, 1 - (abs(x) / (L / 2)) ** 3) ** 0.5
    return 2.0 * e, 1.0 * e, 0.9 * e        # width, wall height, dome height

def face(x, n=40):
    w, hw, hd = profile(x)
    pts = [(-w / 2, 0), (w / 2, 0), (w / 2, hw)]
    for i in range(1, n):
        t = math.pi * i / n
        pts.append((w / 2 * math.cos(t), hw + hd * math.sin(t)))
    pts.append((-w / 2, hw))
    return [(x, u, v) for u, v in pts]

YAW, PITCH, SCALE = math.radians(-32), math.radians(18), 118
ZOOM = [1.0]                               # camera zoom (eases out while the loaf is opened)
def proj(p, ox, oy):
    x, u, v = p
    # rotate around vertical (v) axis, then tilt
    X = x * math.cos(YAW) - u * math.sin(YAW)
    Z = x * math.sin(YAW) + u * math.cos(YAW)
    Y = v * math.cos(PITCH) - Z * math.sin(PITCH)
    sc = SCALE * ZOOM[0]
    return ((ox + X * sc) * SS, (oy - Y * sc) * SS)

def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def seg(t, a, b): return ease((t - a) / (b - a))

def frame(t):
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', (W * SS, H * SS), (0, 0, 0))
    d, g = ImageDraw.Draw(img), ImageDraw.Draw(glow)
    ox, oy = W / 2 + 20, 640

    # timeline
    appear = seg(t, 0.2, 1.6)              # loaf fades in
    n = 40 if t < 2.0 else (10 if t < 8.6 else int(10 + 30 * seg(t, 8.6, 10.6)))
    gap = 0.16 * seg(t, 2.0, 3.2) * (1 - seg(t, 8.0, 8.8))
    # open the loaf at one cut: the slabs in front of slab `pick` slide away along
    # the loaf's own axis (like pulling the rest of a loaf away after a cut), so the
    # face of slab `pick` is uncovered without anything leaving the loaf.
    opn = seg(t, 4.0, 5.2) * (1 - seg(t, 7.2, 8.2))
    pick = 5
    if n != 10: opn = 0
    ZOOM[0] = 1 - 0.16 * opn
    SLIDE = 1.5

    dx = L / n
    slabs = []
    for i in range(n):
        x0 = -L / 2 + i * dx
        x1 = x0 + dx
        xm = (x0 + x1) / 2
        shift = (i - (n - 1) / 2) * gap - 0.75 * opn          # keep the scene centred
        if i > pick: shift += SLIDE * opn
        slabs.append((x0, x1, xm, shift, i == pick and n == 10))

    lw = max(1, int((2.2 if n <= 10 else 1.6) * SS))
    for x0, x1, xm, shift, hot in slabs:                  # back to front (+x faces viewer)
        def Pp(p): return proj((p[0] + shift, p[1], p[2]), ox, oy)
        fc = face(xm)                       # each slab is a true prism with its middle face
        back = [Pp((x0, u, v)) for _, u, v in fc]
        front = [Pp((x1, u, v)) for _, u, v in fc]
        pts = np.array(back + front)
        hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
        col = tuple(int(BG[k] + (CY[k] - BG[k]) * appear) for k in range(3))
        # side wall: darker, opaque; the slab's edges along x drawn where they show
        d.polygon(hull, fill=(12, 21, 46))
        g.polygon(hull, fill=(0, 0, 0))          # slab hides the glow of what is behind it
        d.line(hull + [hull[0]], fill=tuple(int(c * 0.6 + BG[k] * 0.4) for k, c in enumerate(col)), width=lw)
        # the two corner edges running along the slab (bottom-near and top of wall)
        if hot and opn > 0:
            k = opn
            fcol = tuple(int(22 + (FACE[k2] - 22) * 0.38 * k) for k2 in range(3))
            d.polygon(front, fill=fcol)
            ecol = tuple(int(col[k2] + (FACE[k2] - col[k2]) * k) for k2 in range(3))
            d.line(front + [front[0]], fill=ecol, width=lw + int(SS * k))
            g.line(front + [front[0]], fill=tuple(int(c * k) for c in FACE), width=lw * 4)
        else:
            d.polygon(front, fill=(22, 36, 72))
            d.line(front + [front[0]], fill=col, width=lw)
            g.line(front + [front[0]], fill=tuple(c // 2 for c in col), width=lw * 3)

    # labels on the uncovered face
    al = seg(t, 5.0, 5.8) * (1 - seg(t, 7.0, 7.4)) if n == 10 else 0
    if al > 0.01:
        x0, x1, xm, shift, _ = slabs[pick]
        lab = Image.new('RGBA', img.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lab)
        def Pp(p): return proj((p[0] + shift, p[1], p[2]), ox, oy)
        w, hw, hd = profile(xm)
        cx, cyy = Pp((x1, 0, hw * 0.75))
        ld.text((cx, cyy), 'A(x)', font=FONT, fill=FACE + (int(255 * al),), anchor='mm')
        # thickness bracket on the floor in front of the slab
        b0, b1 = Pp((x0, w / 2 + 0.3, 0)), Pp((x1, w / 2 + 0.3, 0))
        ld.line([b0, b1], fill=CY + (int(255 * al),), width=3 * SS)
        for bb in (b0, b1):
            ld.line([(bb[0], bb[1] - 12 * SS), (bb[0], bb[1] + 12 * SS)], fill=CY + (int(255 * al),), width=3 * SS)
        mx, my = (b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2
        ld.text((mx, my + 42 * SS), 'dx', font=FONT, fill=CY + (int(255 * al),), anchor='mm')
        img.paste(lab, (0, 0), lab)

    gl = glow.filter(ImageFilter.GaussianBlur(9 * SS))
    out = np.clip(np.asarray(img).astype(int) + np.asarray(gl).astype(int) * appear, 0, 255).astype(np.uint8)
    o = Image.fromarray(out).resize((W, H), Image.LANCZOS)
    if appear < 1:   # fade from background
        o = Image.blend(Image.new('RGB', (W, H), BG), o, appear)
    return o

DUR = 12.0
if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2:
        for s in sys.argv[2:]:
            frame(float(s)).save(f'{out}_{s}.png')
    else:
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out],
                              stdin=subprocess.PIPE)
        for k in range(int(DUR * FPS)):
            ff.stdin.write(frame(k / FPS).tobytes())
        ff.stdin.close(); ff.wait()
