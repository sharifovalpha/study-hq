"""Washer animation (left half of split screen, 960x1080).
The region between y1 = x and y2 = x^2 (0 <= x <= 1) spins around the x-axis. Each slice
is a washer: a disk of radius R = x with a hole of radius r = x^2, area A(x) = pi(R^2 - r^2).
Then the solid becomes a stack of thin washers.
usage: washer.py out.mp4 | washer.py prefix t1 t2 ...   (stills)"""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2
BG = (10, 16, 38); CY = (110, 215, 255); GOLD = (255, 196, 92); DIM = (60, 110, 150)
VIO = (185, 150, 255); VDIM = (95, 80, 150)          # inner curve y2 = x^2 and the hole
FI = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 44 * SS)
K = 3.4                                   # 1 unit of the maths = K units of 3D space
X0 = 0.6                                  # x of the highlighted washer
GENERAL = '--general' in sys.argv
if GENERAL:
    sys.argv.remove('--general')
    F = lambda x: 0.55 + 0.28 * x + 0.10 * math.sin(4.2 * x)      # y1 = f(x), outer
    G = lambda x: 0.22 + 0.25 * x                                     # y2 = g(x), inner
    XA, XB, X0 = 0.2, 1.1, 0.62
    LAB1, LAB2, LR, Lr, LA = 'y₁ = f(x)', 'y₂ = g(x)', 'R = f(x)', 'r = g(x)', 'A(x) = π(f² − g²)'
    D0, D1 = 0.0, 1.3                                                  # x range of the drawn curves
else:
    F = lambda x: x
    G = lambda x: x * x
    XA, XB = 0.0, 1.0
    LAB1, LAB2, LR, Lr, LA = 'y₁ = x', 'y₂ = x²', 'R = x', 'r = x²', 'A(x) = π(R² − r²)'
    D0, D1 = 0.0, 1.13

YAW, PITCH, SCALE = math.radians(-24), math.radians(14), 108
OX, OY = 260, 610

def P(x, y, z):
    """3D point: x along the axis, (y, z) across it, y up. Returns screen (supersampled)."""
    X = x * math.cos(YAW) - z * math.sin(YAW)
    Z = x * math.sin(YAW) + z * math.cos(YAW)
    Y = y * math.cos(PITCH) - Z * math.sin(PITCH)
    return ((OX + X * SCALE) * SS, (OY - Y * SCALE) * SS)

def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def seg(t, a, b): return ease((t - a) / (b - a))
def ring(x, r, a0=0.0, a1=2 * math.pi, n=72):
    k = max(2, int(n * (a1 - a0) / (2 * math.pi)))
    return [P(x, r * math.cos(a0 + (a1 - a0) * i / k), r * math.sin(a0 + (a1 - a0) * i / k)) for i in range(k + 1)]
def mix(c, a): return tuple(int(BG[i] + (c[i] - BG[i]) * a) for i in range(3))

def is_front(y, z):
    """True if the point (y, z) on a circle around the x-axis is on the viewer's side."""
    return y * math.sin(PITCH) + z * math.cos(YAW) * math.cos(PITCH) > 0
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
def curve(d, o, g, x, r, a0, a1, a, strong, lw, COL=None, DCOL=None):
    """arc of a ring: back part dashed+dim (base layer), front part solid+bright (overlay)."""
    COL = COL or CY; DCOL = DCOL or DIM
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
            o.line(pts, fill=mix(COL, (0.95 if strong else 0.7) * a) + (255,), width=lw if strong else max(1, lw // 2 + 1))
            if strong: g.line(pts, fill=mix(COL, 0.5 * a), width=lw * 3)
        else:
            dashed(d, pts, mix(DCOL, (0.9 if strong else 0.6) * a), max(1, lw // 2 + (1 if strong else 0)), 12)

def frame(t):
    global YAW
    YAW = math.radians(-24 + 56 * seg(t, 17.0, 20.4))     # camera orbit at the end
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, g, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)
    Q = lambda x, y, z=0.0: P(x * K, y * K, z * K)       # maths coordinates -> screen

    ax = seg(t, 0.2, 1.2)
    l1 = seg(t, 1.2, 2.2); l2 = seg(t, 2.0, 3.0); reg = seg(t, 3.0, 3.8)
    th = 2 * math.pi * seg(t, 4.2, 8.2)
    sl = seg(t, 8.6, 9.6); lab = seg(t, 9.6, 10.4)
    stack = seg(t, 13.0, 14.0)
    nd = 8 if t < 14.4 else int(8 + 32 * seg(t, 14.4, 16.8))
    wire = 1 - stack

    if ax > 0:                                            # axes
        c = mix((150, 170, 200), ax)
        d.line([Q(-0.15, 0), Q(1.38, 0)], fill=c, width=lw)
        tip = Q(1.38, 0); d.polygon([tip, (tip[0] - 22 * SS, tip[1] - 9 * SS), (tip[0] - 20 * SS, tip[1] + 11 * SS)], fill=c)
        d.line([Q(0, -0.12), Q(0, 1.32)], fill=c, width=lw)
        tip = Q(0, 1.32); d.polygon([tip, (tip[0] - 9 * SS, tip[1] + 20 * SS), (tip[0] + 9 * SS, tip[1] + 20 * SS)], fill=c)
        o.text((Q(1.42, 0)[0], Q(1.42, 0)[1] + 26 * SS), 'x', font=FI, fill=c + (255,), anchor='mm')
        o.text((Q(0, 1.35)[0] + 30 * SS, Q(0, 1.35)[1]), 'y', font=FI, fill=c + (255,), anchor='mm')
        for tx, tl in ([(XA, 'a'), (XB, 'b')] if GENERAL else [(1, '1')]):
            t1 = Q(tx, 0); o.line([(t1[0], t1[1] - 8 * SS), (t1[0], t1[1] + 8 * SS)], fill=c + (255,), width=lw)
            o.text((t1[0] - 18 * SS, t1[1] + 30 * SS), tl, font=FI, fill=c + (255,), anchor='mm')

    xs = np.linspace(XA, XB, 60)
    if wire > 0:
        # flat picture: the two curves and the region between them
        if th == 0:
            if reg > 0:
                poly = [Q(x, F(x)) for x in xs] + [Q(x, G(x)) for x in xs[::-1]]
                o.polygon(poly, fill=CY + (int(55 * reg),))
            if l1 > 0:
                pts = [Q(x, F(x)) for x in np.linspace(D0, D0 + (D1 - D0) * l1, 60)]
                d.line(pts, fill=CY, width=lw + SS); g.line(pts, fill=mix(CY, 0.8), width=lw * 4)
                if l1 > 0.95: o.text(Q(D1 + 0.03, F(D1) + 0.07), LAB1, font=FI, fill=CY + (255,), anchor='lm')
            if l2 > 0:
                pts = [Q(x, G(x)) for x in np.linspace(D0, D0 + (D1 - D0) * l2, 60)]
                d.line(pts, fill=VIO, width=lw + SS); g.line(pts, fill=mix(VIO, 0.8), width=lw * 4)
                if l2 > 0.95: o.text(Q(D1 + 0.03, G(D1) - 0.05), LAB2, font=FI, fill=VIO + (255,), anchor='lm')
        else:
            al = 1 - seg(t, 4.2, 4.8)
            if al > 0:
                o.text(Q(D1 + 0.03, F(D1) + 0.07), LAB1, font=FI, fill=CY + (int(255 * al),), anchor='lm')
                o.text(Q(D1 + 0.03, G(D1) - 0.05), LAB2, font=FI, fill=VIO + (int(255 * al),), anchor='lm')
            # skin over the front of the outer surface (makes front and back easy to tell apart)
            sk = Image.new('RGBA', img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sk)
            nw = max(1, int(72 * th / (2 * math.pi)))
            for j in range(nw):
                a0, a1 = th * j / nw, th * (j + 1) / nw; am = (a0 + a1) / 2
                if is_front(math.cos(am), math.sin(am)):
                    xk = np.linspace(XA, XB, 13)
                    sd.polygon([Q(x, F(x) * math.cos(a0), F(x) * math.sin(a0)) for x in xk] +
                               [Q(x, F(x) * math.cos(a1), F(x) * math.sin(a1)) for x in xk[::-1]], fill=(60, 140, 200, int(80 * wire)))
            for i in range(0 if GENERAL else 1, 9):
                x = XA + (XB - XA) * i / 8
                end = i in (0, 8)
                curve(d, o, g, x * K, F(x) * K, 0, th, wire, end, lw)                        # outer ring, R = f(x)
                if GENERAL or i < 8:
                    curve(d, o, g, x * K, G(x) * K, 0, th, 0.8 * wire, end and GENERAL, lw, VIO, VDIM)   # inner ring, r = g(x)
            img.paste(Image.alpha_composite(img.convert('RGBA'), sk).convert('RGB'))
            # the region itself, at the angle it has turned to
            ca, sa = math.cos(th), math.sin(th)
            poly = [Q(x, F(x) * ca, F(x) * sa) for x in xs] + [Q(x, G(x) * ca, G(x) * sa) for x in xs[::-1]]
            o.polygon(poly, fill=CY + (int(70 * wire),))
            o.line([Q(x, F(x) * ca, F(x) * sa) for x in xs], fill=CY + (int(255 * wire),), width=lw + SS)
            o.line([Q(x, G(x) * ca, G(x) * sa) for x in xs], fill=VIO + (int(255 * wire),), width=lw + SS)

    # the highlighted washer at X0
    if sl > 0 and wire > 0:
        a = sl * wire; Rw, rw = F(X0), G(X0)
        outer = [Q(X0, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 90)]
        inner = [Q(X0, rw * math.cos(u), rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 90)]
        m = Image.new('L', img.size, 0); md = ImageDraw.Draw(m)
        md.polygon(outer, fill=int(120 * a)); md.polygon(inner, fill=0)
        over.paste(Image.new('RGBA', img.size, GOLD + (255,)), (0, 0), m)
        o.line(outer, fill=GOLD + (int(255 * a),), width=lw + SS); o.line(inner, fill=GOLD + (int(255 * a),), width=lw)
        g.line(outer, fill=mix(GOLD, 0.7 * a), width=lw * 4)
        al = int(255 * lab * wire); wc = (255, 255, 255)
        c0 = Q(X0, 0); c1 = Q(X0, Rw); c2 = Q(X0, -rw)
        o.line([c0, c1], fill=wc + (int(230 * a),), width=lw)
        o.line([c0, c2], fill=wc + (int(230 * a),), width=lw)
        o.text((c1[0] - 14 * SS, (c0[1] + c1[1]) / 2 - 6 * SS), LR, font=FI, fill=wc + (al,), anchor='rm', stroke_width=3 * SS, stroke_fill=BG + (al,)) if al > 0 else None
        o.text((c2[0] + 14 * SS, (c0[1] + c2[1]) / 2 + 6 * SS), Lr, font=FI, fill=wc + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,)) if al > 0 else None
        o.text((480 * SS, 70 * SS), LA, font=FI, fill=GOLD + (al,), anchor='mm', stroke_width=3 * SS, stroke_fill=BG + (al,)) if al > 0 else None

    # stack of thin washers
    if stack > 0:
        dx = (XB - XA) / nd
        far = math.sin(YAW) < 0                    # larger x is farther: paint far -> near
        for i in (range(nd - 1, -1, -1) if far else range(nd)):
            x0, x1 = XA + i * dx, XA + (i + 1) * dx; xm = (x0 + x1) / 2
            Rw, rw = F(xm), G(xm)
            xf, xn = (x1, x0) if far else (x0, x1)
            back = [Q(xf, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            front = [Q(xn, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            hole = [Q(xn, rw * math.cos(u), rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            pts = np.array(back + front); hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
            hb = np.array(hole); bx = (int(hb[:, 0].min()) - 2, int(hb[:, 1].min()) - 2, int(hb[:, 0].max()) + 3, int(hb[:, 1].max()) + 3)
            keep_img, keep_glow = img.crop(bx), glow.crop(bx)          # what shows through the hole
            d.polygon(hull, fill=mix(((22, 60, 96), (16, 42, 72))[i % 2], stack)); g.polygon(hull, fill=(0, 0, 0))
            d.line(hull + [hull[0]], fill=mix(DIM, stack), width=max(1, lw // 2 + 1))
            d.polygon(front, fill=mix(((40, 96, 150), (30, 70, 118))[i % 2], stack))
            hm = Image.new('L', (bx[2] - bx[0], bx[3] - bx[1]), 0)
            ImageDraw.Draw(hm).polygon([(p[0] - bx[0], p[1] - bx[1]) for p in hole], fill=255)
            img.paste(keep_img, bx[:2], hm); glow.paste(keep_glow, bx[:2], hm)
            thin = lw if nd <= 12 else max(1, lw // 2 + 1)
            d.line(front, fill=mix(CY, stack), width=thin); d.line(hole, fill=mix(VIO, stack), width=max(1, thin - SS // 2))
            g.line(front, fill=mix(CY, 0.4 * stack), width=lw * 3)

    gl = np.asarray(glow.filter(ImageFilter.GaussianBlur(9 * SS))).astype(int)
    base = Image.fromarray(np.clip(np.asarray(img).astype(int) + gl, 0, 255).astype(np.uint8)).convert('RGBA')
    base.alpha_composite(over)
    return base.convert('RGB').resize((W, H), Image.LANCZOS)

DUR = 21.0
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
