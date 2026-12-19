"""Rotation about the y-axis, done by swapping x and y (left half of split screen, 960x1080).
y = x^2 (0 <= y <= 4) is drawn as usual; the picture flips over the line y = x, so the y-axis
lies where the x-axis used to be and the curve reads x = sqrt(y). Then it is the old disk method:
spin around the axis, one gold slice with R = sqrt(y), A(y) = pi y, and a stack of disks.
usage: yaxis.py out.mp4 | yaxis.py prefix t1 t2 ..."""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2
BG = (10, 16, 38); CY = (110, 215, 255); GOLD = (255, 196, 92); DIM = (60, 110, 150); WH = (255, 255, 255)
AX = (150, 170, 200)
FI = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 44 * SS)
K = 0.95                                   # maths units -> 3D units
SCALE, OX = 132, 170
OYP = [760.0]                              # screen y of the origin (moves up when the camera tilts)
CAM = [0.0, 0.0]                           # yaw, pitch (radians); starts as a flat, face-on view
FLIP = [0.0]                               # 0 = normal picture, pi = flipped over the line y = x
Y0 = 2.4                                   # height (y) of the gold slice

def flip(u, v, w):
    """rotate the point about the diagonal line u = v (in the u-v plane) by FLIP[0]."""
    f = FLIP[0]; n = (1 / math.sqrt(2), 1 / math.sqrt(2), 0.0)
    c, s = math.cos(f), math.sin(f); dot = n[0] * u + n[1] * v
    cx, cy, cz = n[1] * w, -n[0] * w, n[0] * v - n[1] * u        # n x p
    return (u * c + cx * s + n[0] * dot * (1 - c), v * c + cy * s + n[1] * dot * (1 - c), w * c + cz * s)

def P(x, y, z):
    """3D point (x along the spin axis, y up, z toward the viewer) -> screen, with the current camera."""
    yaw, pitch = CAM
    X = x * math.cos(yaw) - z * math.sin(yaw)
    Z = x * math.sin(yaw) + z * math.cos(yaw)
    Y = y * math.cos(pitch) - Z * math.sin(pitch)
    return ((OX + X * SCALE) * SS, (OYP[0] - Y * SCALE) * SS)

def Pf(u, v, w=0.0):
    """maths point in the picture plane (u horizontal, v vertical), flipped, scaled, projected."""
    a, b, c = flip(u * K, v * K, w * K)
    return P(a, b, c)

def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def seg(t, a, b): return ease((t - a) / (b - a))
def ring(x, r, a0=0.0, a1=2 * math.pi, n=72):  # noqa
    k = max(2, int(n * (a1 - a0) / (2 * math.pi)))
    return [P(x, r * math.cos(a0 + (a1 - a0) * i / k), r * math.sin(a0 + (a1 - a0) * i / k)) for i in range(k + 1)]
def mix(c, a): return tuple(int(BG[i] + (c[i] - BG[i]) * a) for i in range(3))

def is_front(y, z):
    """True if the point (y, z) on a circle around the x-axis is on the viewer's side."""
    return y * math.sin(CAM[1]) + z * math.cos(CAM[0]) * math.cos(CAM[1]) > 0
def dashed(d, pts, col, w, dash):
    """polyline drawn as dashes of length ~dash px (screen, supersampled)."""
    acc, on = 0.0, True
    for p, q in zip(pts, pts[1:]):
        L = math.hypot(q[0] - p[0], q[1] - p[1]); s0 = 0.0
        while s0 < L:
            step = min(L - s0, dash * SS - acc)
            if on:
                d.line([(p[0] + (q[0] - p[0]) * s0 / L, p[1] + (q[1] - p[1]) * s0 / L),
                        (p[0] + (q[0] - p[0]) * (s0 + step) / L, p[1] + (q[1] - p[1]) * (s0 + step) / L)], fill=col, width=w)
            s0 += step; acc += step
            if acc >= dash * SS - 1e-6: acc, on = 0.0, not on
def curve(d, o, g, x, r, a0, a1, a, strong, lw):
    """arc of a ring: back part dashed+dim (base layer), front part solid+bright (overlay)."""
    k = max(2, int(144 * (a1 - a0) / (2 * math.pi)))
    angs = [a0 + (a1 - a0) * i / k for i in range(k + 1)]
    runs, cur, cf = [], [], None
    for u in angs:
        f = is_front(math.cos(u), math.sin(u))
        if cf is not None and f != cf:
            cur.append(u); runs.append((cf, cur)); cur = [u]
        else: cur.append(u)
        cf = f
    if cur: runs.append((cf, cur))
    for f, us in runs:
        pts = [P(x, r * math.cos(u), r * math.sin(u)) for u in us]
        if len(pts) < 2: continue
        if f:
            o.line(pts, fill=mix(CY, (0.95 if strong else 0.7) * a) + (255,), width=lw if strong else max(1, lw // 2 + 1))
            if strong: g.line(pts, fill=mix(CY, 0.5 * a), width=lw * 3)
        else:
            dashed(d, pts, mix(DIM, (0.9 if strong else 0.6) * a), max(1, lw // 2 + (1 if strong else 0)), 12)

def frame(t):
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, g, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)

    ax = seg(t, 0.2, 1.0); cv = seg(t, 1.0, 2.0); reg = seg(t, 2.0, 2.6)
    diag = seg(t, 2.8, 3.4) * (1 - seg(t, 6.0, 6.6))
    FLIP[0] = math.pi * seg(t, 3.6, 5.8)
    tilt = seg(t, 6.2, 7.2)
    CAM[0], CAM[1] = math.radians(-24) * tilt + math.radians(56) * seg(t, 19.2, 22.6), math.radians(14) * tilt
    OYP[0] = 760 - 160 * seg(t, 5.0, 7.2)
    th = 2 * math.pi * seg(t, 7.6, 11.2)
    sl = seg(t, 11.6, 12.4); lab = seg(t, 12.4, 13.2)
    stack = seg(t, 15.6, 16.6)
    nd = 8 if t < 17.0 else int(8 + 32 * seg(t, 17.0, 19.0))
    wire = 1 - stack
    flipped = FLIP[0] > math.pi / 2

    # axes of the picture (they flip with it): first axis u, second axis v
    if ax > 0:
        c = mix(AX, ax)
        for a0, a1, name in (((-0.25, 0), (2.7, 0), 'x'), ((0, -0.25), (0, 4.6), 'y')):
            p0, p1 = Pf(*a0), Pf(*a1)
            d.line([p0, p1], fill=c, width=lw)
            ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0]); hl = 20 * SS
            d.polygon([p1, (p1[0] - hl * math.cos(ang - 0.4), p1[1] - hl * math.sin(ang - 0.4)),
                       (p1[0] - hl * math.cos(ang + 0.4), p1[1] - hl * math.sin(ang + 0.4))], fill=c)
            lp = Pf(a1[0] * 1.06 + (0.12 if a1[1] else 0), a1[1] * 1.04 + (0 if a1[1] else -0.25))
            o.text(lp, name, font=FI, fill=c + (255,), anchor='mm')
        for pt, txt, off in (((2, 0), '2', (0, -0.3)), ((0, 4), '4', (-0.3, 0))):
            q = Pf(*pt); q2 = Pf(pt[0] + off[0], pt[1] + off[1])
            d.ellipse([q[0] - 5 * SS, q[1] - 5 * SS, q[0] + 5 * SS, q[1] + 5 * SS], fill=c)
            d.text(q2, txt, font=FI, fill=c, anchor='mm')          # base layer: the solid hides it
    if diag > 0:                                    # the mirror line y = x
        dashed(d, [Pf(-0.2, -0.2), Pf(4.3, 4.3)], mix((200, 200, 230), 0.7 * diag), lw, 14)
        q = Pf(3.0, 3.0); o.text((q[0] + 34 * SS, q[1] + 10 * SS), 'y = x', font=FI, fill=(200, 200, 230, int(255 * diag)), anchor='lm')

    xs = np.linspace(0, 2, 60)
    if wire > 0 and th == 0:
        if reg > 0:                                 # the region: between the curve and the y-axis, up to y = 4
            o.polygon([Pf(x, x * x) for x in xs] + [Pf(0, 4)], fill=CY + (int(55 * reg),))
        if cv > 0:
            pts = [Pf(x, x * x) for x in np.linspace(0, 2.12 * cv, 60)]
            d.line(pts, fill=CY, width=lw + SS); g.line(pts, fill=mix(CY, 0.8), width=lw * 4)
            if cv > 0.95:
                a1 = 1 - seg(t, 3.6, 4.4); a2 = seg(t, 5.2, 5.9)
                if a1 > 0:
                    q = Pf(2.15, 4.4); o.text((q[0] + 20 * SS, q[1]), 'y = x²', font=FI, fill=CY + (int(255 * a1),), anchor='lm')
                if a2 > 0:
                    q = Pf(2.15, 4.4); o.text((q[0] + 10 * SS, q[1] - 30 * SS), 'x = √y', font=FI, fill=CY + (int(255 * a2),), anchor='lm')
    if wire > 0 and th > 0:                         # spin around the (flipped) y-axis
        al = 1 - seg(t, 7.6, 8.2)
        if al > 0:
            q = P(4.4 * K, 2.15 * K, 0); o.text((q[0] + 10 * SS, q[1] - 30 * SS), 'x = √y', font=FI, fill=CY + (int(255 * al),), anchor='lm')
        sk = Image.new('RGBA', img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sk)
        nw = max(1, int(72 * th / (2 * math.pi))); ys = np.linspace(0, 4, 13)
        for j in range(nw):
            a0, a1 = th * j / nw, th * (j + 1) / nw; am = (a0 + a1) / 2
            if is_front(math.cos(am), math.sin(am)):
                sd.polygon([P(y * K, math.sqrt(y) * K * math.cos(a0), math.sqrt(y) * K * math.sin(a0)) for y in ys] +
                           [P(y * K, math.sqrt(y) * K * math.cos(a1), math.sqrt(y) * K * math.sin(a1)) for y in ys[::-1]],
                           fill=(60, 140, 200, int(80 * wire)))
        for i in range(1, 9):
            y = 4 * i / 8
            curve(d, o, g, y * K, math.sqrt(y) * K, 0, th, wire, i == 8, lw)
        img.paste(Image.alpha_composite(img.convert('RGBA'), sk).convert('RGB'))
        ca, sa = math.cos(th), math.sin(th)
        yy = np.linspace(0, 4, 60)
        reg_pts = [P(y * K, math.sqrt(y) * K * ca, math.sqrt(y) * K * sa) for y in yy] + [P(4 * K, 0, 0)]
        o.polygon(reg_pts, fill=CY + (int(70 * wire),))
        o.line(reg_pts[:-1], fill=CY + (int(255 * wire),), width=lw + SS)

    if sl > 0 and wire > 0:                         # gold slice at height Y0
        a = sl * wire; R = math.sqrt(Y0)
        disk = ring(Y0 * K, R * K)
        o.polygon(disk, fill=GOLD + (int(95 * a),)); o.line(disk, fill=GOLD + (int(255 * a),), width=lw + SS)
        g.line(disk, fill=mix(GOLD, 0.7 * a), width=lw * 4)
        c0, c1 = P(Y0 * K, 0, 0), P(Y0 * K, R * K, 0)
        o.line([c0, c1], fill=WH + (int(230 * a),), width=lw)
        al = int(255 * lab * wire)
        if al > 0:
            o.text((c1[0] + 16 * SS, (c0[1] + c1[1]) / 2), 'R = √y', font=FI, fill=WH + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,))
            o.text((480 * SS, 70 * SS), 'A(y) = πR² = πy', font=FI, fill=GOLD + (al,), anchor='mm')

    if stack > 0:
        dy = 4.0 / nd
        far = math.sin(CAM[0]) < 0                 # larger y is farther: paint far -> near
        for i in (range(nd - 1, -1, -1) if far else range(nd)):
            y0, y1 = i * dy, (i + 1) * dy; r = math.sqrt((y0 + y1) / 2) * K
            back, front = (ring(y1 * K, r, n=48), ring(y0 * K, r, n=48)) if far else (ring(y0 * K, r, n=48), ring(y1 * K, r, n=48))
            pts = np.array(back + front); hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
            d.polygon(hull, fill=mix(((22, 60, 96), (16, 42, 72))[i % 2], stack)); g.polygon(hull, fill=(0, 0, 0))
            d.line(hull + [hull[0]], fill=mix(DIM, stack), width=max(1, lw // 2 + 1))
            d.polygon(front, fill=mix(((40, 96, 150), (30, 70, 118))[i % 2], stack))
            d.line(front, fill=mix(CY, stack), width=lw if nd <= 12 else max(1, lw // 2 + 1))
            g.line(front, fill=mix(CY, 0.4 * stack), width=lw * 3)

    gl = np.asarray(glow.filter(ImageFilter.GaussianBlur(9 * SS))).astype(int)
    base = Image.fromarray(np.clip(np.asarray(img).astype(int) + gl, 0, 255).astype(np.uint8)).convert('RGBA')
    base.alpha_composite(over)
    return base.convert('RGB').resize((W, H), Image.LANCZOS)

DUR = 23.0
if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2:
        for s in sys.argv[2:]: frame(float(s)).save(f'{out}_{s}.png')
    else:
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], stdin=subprocess.PIPE)
        for k in range(int(DUR * FPS)): ff.stdin.write(frame(k / FPS).tobytes())
        ff.stdin.close(); ff.wait()
