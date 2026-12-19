"""Sphere animation (left half of split screen, 960x1080).
Semicircle y = sqrt(r^2 - x^2) with the Pythagoras triangle (x, y, r); it spins around the
x-axis into a sphere; one slice lights up as a disk A(x) = πy² = π(r² − x²); then the sphere
becomes a stack of thin disks.
usage: sphere.py out.mp4 | sphere.py prefix t1 t2 ...   (stills)"""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2
BG = (10, 16, 38); CY = (110, 215, 255); GOLD = (255, 196, 92); DIM = (60, 110, 150); WH = (225, 235, 250)
FI = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 44 * SS)
R = 2.0                                   # sphere radius r
X0 = 1.1                                  # x of P and of the highlighted slice
YAW, PITCH, SCALE = math.radians(-24), math.radians(14), 165
OX, OY = 470, 600

def P(x, y, z):
    X = x * math.cos(YAW) - z * math.sin(YAW)
    Z = x * math.sin(YAW) + z * math.cos(YAW)
    Y = y * math.cos(PITCH) - Z * math.sin(PITCH)
    return ((OX + X * SCALE) * SS, (OY - Y * SCALE) * SS)

def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def seg(t, a, b): return ease((t - a) / (b - a))
def rad(x): return math.sqrt(max(0.0, R * R - x * x))
def ring(x, r, a0=0.0, a1=2 * math.pi, n=72):
    k = max(2, int(n * (a1 - a0) / (2 * math.pi)))
    return [P(x, r * math.cos(a0 + (a1 - a0) * i / k), r * math.sin(a0 + (a1 - a0) * i / k)) for i in range(k + 1)]
def arc(a, upto=1.0, n=90):
    """the semicircle turned by angle a around the x-axis, drawn from x=-R up to a fraction."""
    pts = []
    for i in range(int(n * upto) + 1):
        x = -R + 2 * R * i / n; r = rad(x)
        pts.append(P(x, r * math.cos(a), r * math.sin(a)))
    return pts
def mix(c, a): return tuple(int(BG[i] + (c[i] - BG[i]) * a) for i in range(3))

def frame(t):
    global YAW
    YAW = math.radians(-24 + 56 * seg(t, 17.5, 20.9))     # camera orbit at the end
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, g, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)

    ax = seg(t, 0.2, 1.0)                  # axes
    ln = seg(t, 0.8, 1.8)                  # semicircle drawn
    tri = seg(t, 1.6, 2.4) * (1 - seg(t, 3.3, 3.8))   # Pythagoras triangle
    th = 2 * math.pi * seg(t, 3.6, 7.6)    # sweep
    sl = seg(t, 8.0, 9.0)                  # slice
    lab = seg(t, 9.0, 9.8)
    stack = seg(t, 12.0, 13.0)
    nd = 10 if t < 13.8 else int(10 + 30 * seg(t, 13.8, 16.0))
    wire = 1 - stack

    if ax > 0:
        c = mix((150, 170, 200), ax)
        d.line([P(-R - 0.5, 0, 0), P(R + 0.9, 0, 0)], fill=c, width=lw)
        tip = P(R + 0.9, 0, 0); d.polygon([tip, (tip[0] - 22 * SS, tip[1] - 9 * SS), (tip[0] - 20 * SS, tip[1] + 11 * SS)], fill=c)
        d.line([P(0, -0.4, 0), P(0, R + 0.7, 0)], fill=c, width=lw)
        tip = P(0, R + 0.7, 0); d.polygon([tip, (tip[0] - 9 * SS, tip[1] + 20 * SS), (tip[0] + 9 * SS, tip[1] + 20 * SS)], fill=c)
        o.text((P(R + 1.0, 0, 0)[0], P(R + 1.0, 0, 0)[1] + 26 * SS), 'x', font=FI, fill=c + (255,), anchor='mm')
        o.text((P(0, R + 0.75, 0)[0] + 30 * SS, P(0, R + 0.75, 0)[1]), 'y', font=FI, fill=c + (255,), anchor='mm')

    if wire > 0 and ln > 0:
        if th > 0:
            for i in range(1, 12):                 # latitude rings growing with the sweep
                x = -R + 2 * R * i / 12
                d.line(ring(x, rad(x), 0, th), fill=mix(CY, 0.5 * wire), width=max(1, lw // 2 + 1))
            k = 0
            while k * math.pi / 6 <= th + 1e-6 and k < 12:      # meridians every 30°
                d.line(arc(k * math.pi / 6), fill=mix(DIM, wire), width=max(1, lw // 2 + 1))
                k += 1
            reg = arc(th) + [P(R, 0, 0), P(-R, 0, 0)]
            o.polygon(reg, fill=CY + (int(36 * wire * (1 - seg(t, 7.4, 8.0))),))
        cur = arc(th, ln)
        if len(cur) > 1:
            d.line(cur, fill=mix(CY, wire), width=lw + SS)
            g.line(cur, fill=mix(CY, 0.8 * wire), width=lw * 4)

    # Pythagoras triangle on the flat semicircle: P(x, y), r from the centre
    if tri > 0:
        y0 = rad(X0); a = int(255 * tri)
        Pp, Px, O = P(X0, y0, 0), P(X0, 0, 0), P(0, 0, 0)
        o.line([O, Pp], fill=WH + (a,), width=lw)
        for k in range(10):                          # dashed y
            f0, f1 = k / 10, (k + 0.5) / 10
            o.line([P(X0, y0 * f0, 0), P(X0, y0 * f1, 0)], fill=WH + (a,), width=lw)
        o.line([O, Px], fill=WH + (a,), width=lw + SS)
        o.ellipse([Pp[0] - 7 * SS, Pp[1] - 7 * SS, Pp[0] + 7 * SS, Pp[1] + 7 * SS], fill=WH + (a,))
        o.text((Pp[0] + 60 * SS, Pp[1] - 28 * SS), 'P(x, y)', font=FI, fill=WH + (a,), anchor='mm')
        m = P(X0 / 2, y0 / 2, 0); o.text((m[0] - 26 * SS, m[1] - 10 * SS), 'r', font=FI, fill=WH + (a,), anchor='mm')
        m = P(X0, y0 / 2, 0); o.text((m[0] + 24 * SS, m[1]), 'y', font=FI, fill=WH + (a,), anchor='mm')
        m = P(X0 / 2, 0, 0); o.text((m[0], m[1] + 30 * SS), 'x', font=FI, fill=WH + (a,), anchor='mm')

    # highlighted slice
    if sl > 0 and wire > 0:
        y0 = rad(X0); a = sl * wire; al = int(255 * lab * wire)
        disk = ring(X0, y0)
        o.polygon(disk, fill=GOLD + (int(95 * a),))
        o.line(disk, fill=GOLD + (int(255 * a),), width=lw + SS)
        g.line(disk, fill=mix(GOLD, 0.7 * a), width=lw * 4)
        c0, c1 = P(X0, 0, 0), P(X0, y0, 0)
        o.line([c0, c1], fill=(255, 255, 255, int(230 * a)), width=lw)
        o.text(((c0[0] + c1[0]) / 2 + 24 * SS, (c0[1] + c1[1]) / 2), 'y', font=FI, fill=(255, 255, 255, al), anchor='mm')
        top = P(X0, y0 + 0.45, 0)
        o.text((top[0] + 20 * SS, top[1] - 60 * SS), 'A(x) = πy²', font=FI, fill=GOLD + (al,), anchor='mm')
        o.text((top[0] + 50 * SS, top[1] - 8 * SS), '= π(r² − x²)', font=FI, fill=GOLD + (al,), anchor='mm')
        yb = -(R + 0.35)
        b0, b1 = P(0, yb, 0), P(X0, yb, 0)
        o.line([b0, b1], fill=(200, 220, 240, al), width=lw)
        for b in (b0, b1): o.line([(b[0], b[1] - 10 * SS), (b[0], b[1] + 10 * SS)], fill=(200, 220, 240, al), width=lw)
        o.line([P(X0, yb, 0), P(X0, -y0, 0)], fill=(200, 220, 240, al // 3), width=max(1, lw // 2))
        o.line([P(0, yb, 0), P(0, -0.4, 0)], fill=(200, 220, 240, al // 3), width=max(1, lw // 2))
        o.text(((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + 34 * SS), 'x', font=FI, fill=(200, 220, 240, al), anchor='mm')

    if stack > 0:
        dx = 2 * R / nd
        far = math.sin(YAW) < 0                    # larger x is farther: paint far -> near
        for i in (range(nd - 1, -1, -1) if far else range(nd)):
            x0, x1 = -R + i * dx, -R + (i + 1) * dx
            r = rad((x0 + x1) / 2)
            back, front = (ring(x1, r, n=48), ring(x0, r, n=48)) if far else (ring(x0, r, n=48), ring(x1, r, n=48))
            pts = np.array(back + front)
            hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
            d.polygon(hull, fill=mix(((22, 60, 96), (16, 42, 72))[i % 2], stack))
            g.polygon(hull, fill=(0, 0, 0))
            d.line(hull + [hull[0]], fill=mix(DIM, stack), width=max(1, lw // 2 + 1))
            d.polygon(front, fill=mix(((40, 96, 150), (30, 70, 118))[i % 2], stack))
            d.line(front, fill=mix(CY, stack), width=lw if nd <= 12 else max(1, lw // 2 + 1))
            g.line(front, fill=mix(CY, 0.4 * stack), width=lw * 3)

    gl = np.asarray(glow.filter(ImageFilter.GaussianBlur(9 * SS))).astype(int)
    base = Image.fromarray(np.clip(np.asarray(img).astype(int) + gl, 0, 255).astype(np.uint8)).convert('RGBA')
    base.alpha_composite(over)
    return base.convert('RGB').resize((W, H), Image.LANCZOS)

DUR = 22.0
if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2:
        for s in sys.argv[2:]: frame(float(s)).save(f'{out}_{s}.png')
    else:
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out],
                              stdin=subprocess.PIPE)
        for k in range(int(DUR * FPS)): ff.stdin.write(frame(k / FPS).tobytes())
        ff.stdin.close(); ff.wait()
