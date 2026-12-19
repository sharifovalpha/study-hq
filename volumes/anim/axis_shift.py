"""Spinning around the line y = -1 (left half of split screen, 960x1080).
The region between y = x^2 and the line y = -1 (0 <= x <= 1) spins around that line: the radius is
the distance from the line, R = x^2 + 1. Then the part below the x-axis is taken away: a hole of
radius r = 1 runs through the solid, and each slice becomes a washer.
usage: axis_shift.py out.mp4 | axis_shift.py prefix t1 t2 ..."""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2
BG = (10, 16, 38); CY = (110, 215, 255); GOLD = (255, 196, 92); DIM = (60, 110, 150); WH = (255, 255, 255)
VIO = (185, 150, 255); AXC = (150, 170, 200)
FI = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 44 * SS)
K = 1.75                                   # maths units -> 3D units
YAW, PITCH, SCALE = math.radians(-24), math.radians(14), 98
OX, OY = 330, 590
X0 = 0.6
F = lambda x: x * x + 1                    # distance from the line y = -1 up to the curve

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
    global YAW
    YAW = math.radians(-24 + 52 * seg(t, 17.4, 21.0))     # camera orbits round the finished stack
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, g, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)
    Q = lambda x, r, z=0.0: P(x * K, r * K, z * K)      # x, distance above the line y = -1

    ax = seg(t, 0.2, 1.0); cv = seg(t, 1.0, 2.0); ln = seg(t, 2.0, 2.6); reg = seg(t, 2.6, 3.2)
    th = 2 * math.pi * seg(t, 3.6, 7.6)
    sl = seg(t, 8.0, 8.8); lab = seg(t, 8.8, 9.4)
    hole = seg(t, 12.6, 13.6); wash = seg(t, 13.8, 14.8)
    stack = seg(t, 16.0, 17.0)
    nd = 8 if t < 17.2 else int(8 + 32 * seg(t, 17.2, 19.2))
    wire = 1 - stack

    if ax > 0:                                           # the usual axes (x-axis sits 1 above the spin line)
        c = mix(AXC, ax)
        d.line([Q(-0.2, 1), Q(1.4, 1)], fill=c, width=lw)
        tip = Q(1.4, 1); d.polygon([tip, (tip[0] - 22 * SS, tip[1] - 9 * SS), (tip[0] - 20 * SS, tip[1] + 11 * SS)], fill=c)
        d.line([Q(0, -0.45), Q(0, 2.55)], fill=c, width=lw)
        tip = Q(0, 2.55); d.polygon([tip, (tip[0] - 9 * SS, tip[1] + 20 * SS), (tip[0] + 9 * SS, tip[1] + 20 * SS)], fill=c)
        q = Q(1.48, 1); d.text((q[0], q[1] + 26 * SS), 'x', font=FI, fill=c, anchor='mm')
        q = Q(0, 2.6); d.text((q[0] + 30 * SS, q[1]), 'y', font=FI, fill=c, anchor='mm')
        q = Q(1, 1); d.line([(q[0], q[1] - 8 * SS), (q[0], q[1] + 8 * SS)], fill=c, width=lw); d.text((q[0] + 16 * SS, q[1] + 28 * SS), '1', font=FI, fill=c, anchor='mm')
    if ln > 0:                                           # the spin line y = -1
        dashed(d, [Q(-0.3, 0), Q(1.5, 0)], mix((230, 200, 140), ln), lw, 14)

    xs = np.linspace(0, 1, 60)
    if wire > 0 and th == 0:
        if reg > 0:
            o.polygon([Q(x, F(x)) for x in xs] + [Q(1, 0), Q(0, 0)], fill=CY + (int(55 * reg),))
        if cv > 0:
            pts = [Q(x, F(x)) for x in np.linspace(0, 1.12 * cv, 60)]
            d.line(pts, fill=CY, width=lw + SS); g.line(pts, fill=mix(CY, 0.8), width=lw * 4)
            if cv > 0.95: q = Q(1.12, F(1.12)); o.text((q[0] + 14 * SS, q[1]), 'y = x²', font=FI, fill=CY + (255,), anchor='lm')
    if wire > 0 and th > 0:
        sk = Image.new('RGBA', img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sk)
        nw = max(1, int(72 * th / (2 * math.pi))); xk = np.linspace(0, 1, 13)
        for j in range(nw):
            a0, a1 = th * j / nw, th * (j + 1) / nw; am = (a0 + a1) / 2
            if is_front(math.cos(am), math.sin(am)):
                sd.polygon([Q(x, F(x) * math.cos(a0), F(x) * math.sin(a0)) for x in xk] +
                           [Q(x, F(x) * math.cos(a1), F(x) * math.sin(a1)) for x in xk[::-1]], fill=(60, 140, 200, int(80 * wire)))
        for i in range(0, 9):
            x = i / 8
            curve(d, o, g, x * K, F(x) * K, 0, th, wire, i in (0, 8), lw)
        img.paste(Image.alpha_composite(img.convert('RGBA'), sk).convert('RGB'))
        ca, sa = math.cos(th), math.sin(th)
        poly = [Q(x, F(x) * ca, F(x) * sa) for x in xs] + [Q(1, 0), Q(0, 0)]
        o.polygon(poly, fill=CY + (int(70 * wire),)); o.line(poly[:60], fill=CY + (int(255 * wire),), width=lw + SS)

    if hole > 0 and wire > 0:                            # the hole: everything within 1 of the line
        a = hole * wire * (1 - 0.5 * wash)
        b, f = [Q(0, math.cos(u), math.sin(u)) for u in np.linspace(0, 2 * math.pi, 72)], [Q(1, math.cos(u), math.sin(u)) for u in np.linspace(0, 2 * math.pi, 72)]
        pts = np.array(b + f); hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
        o.polygon(hull, fill=VIO + (int(90 * a),)); o.line(f, fill=VIO + (int(255 * a),), width=lw); o.line(b, fill=VIO + (int(160 * a),), width=lw)

    if sl > 0 and wire > 0:                              # gold slice at X0: disk, then washer
        a = sl * wire; Rw = F(X0); rw = 1.0 * wash
        outer = [Q(X0, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 90)]
        m = Image.new('L', img.size, 0); md = ImageDraw.Draw(m); md.polygon(outer, fill=int(110 * a))
        if rw > 0:
            inner = [Q(X0, rw * math.cos(u), rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 90)]
            md.polygon(inner, fill=0)
        over.paste(Image.new('RGBA', img.size, GOLD + (255,)), (0, 0), m)
        o.line(outer, fill=GOLD + (int(255 * a),), width=lw + SS); g.line(outer, fill=mix(GOLD, 0.7 * a), width=lw * 4)
        if rw > 0: o.line(inner, fill=GOLD + (int(255 * a),), width=lw)
        c0, c1 = Q(X0, 0), Q(X0, Rw)
        o.line([c0, c1], fill=WH + (int(230 * a),), width=lw)
        al = int(255 * lab * wire)
        if al > 0:
            o.text((c1[0] + 16 * SS, (c0[1] + c1[1]) / 2 - 20 * SS), 'R = x² + 1', font=FI, fill=WH + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,))
            txt = 'A(x) = π(R² − r²)' if wash > 0.5 else 'A(x) = πR²'
            o.text((480 * SS, 70 * SS), txt, font=FI, fill=GOLD + (al,), anchor='mm')
        if wash > 0:
            al2 = int(255 * wash * wire); c2 = Q(X0, -1)
            o.line([c0, c2], fill=WH + (al2,), width=lw)
            o.text((c2[0] + 16 * SS, (c0[1] + c2[1]) / 2), 'r = 1', font=FI, fill=WH + (al2,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al2,))

    if stack > 0:                                        # stack of thin washers (R = x^2 + 1, r = 1)
        dx = 1.0 / nd
        big_far = math.sin(YAW) < 0                      # larger x is farther from the camera
        for i in (range(nd - 1, -1, -1) if big_far else range(nd)):
            x0, x1 = i * dx, (i + 1) * dx; Rw = F((x0 + x1) / 2)
            xf, xn = (x1, x0) if big_far else (x0, x1)
            back = [Q(xf, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            front = [Q(xn, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            hl = [Q(xn, math.cos(u), math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            shade = i % 2
            pts = np.array(back + front); hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
            hb = np.array(hl); bx = (int(hb[:, 0].min()) - 2, int(hb[:, 1].min()) - 2, int(hb[:, 0].max()) + 3, int(hb[:, 1].max()) + 3)
            keep_img, keep_glow = img.crop(bx), glow.crop(bx)
            d.polygon(hull, fill=mix(((22, 60, 96), (16, 42, 72))[shade], stack)); g.polygon(hull, fill=(0, 0, 0))
            d.line(hull + [hull[0]], fill=mix(DIM, stack), width=max(1, lw // 2 + 1))
            d.polygon(front, fill=mix(((40, 96, 150), (30, 70, 118))[shade], stack))
            hm = Image.new('L', (bx[2] - bx[0], bx[3] - bx[1]), 0)
            ImageDraw.Draw(hm).polygon([(p[0] - bx[0], p[1] - bx[1]) for p in hl], fill=255)
            img.paste(keep_img, bx[:2], hm); glow.paste(keep_glow, bx[:2], hm)
            thin = lw if nd <= 12 else max(1, lw // 2 + 1)
            d.line(front, fill=mix(CY, stack), width=thin); d.line(hl, fill=mix(VIO, stack), width=max(1, thin - SS // 2))
            g.line(front, fill=mix(CY, 0.4 * stack), width=lw * 3)

    if th > 0 or stack > 0:                              # keep the axes: hidden parts dashed
        AMB = (240, 200, 120)
        def axline(r, col, w):
            o.line([Q(-0.3, r), Q(0, r)], fill=col, width=w); o.line([Q(1, r), Q(1.5, r)], fill=col, width=w)
            dashed(o, [Q(0, r), Q(1, r)], col, max(1, w - SS), 10)
        axline(1, AXC + (200,), lw)
        axline(0, AMB + (255,), lw + SS)
        A = max(0.25, th) if t < 7.6 else 1.75 * math.pi  # rotation arrow round the spin line
        arc = [Q(-0.2, 0.42 * math.cos(u), 0.42 * math.sin(u)) for u in np.linspace(0, A, 40)]
        o.line(arc, fill=WH + (235,), width=lw)
        (ax0, ay0), (ax1, ay1) = arc[-2], arc[-1]; L = math.hypot(ax1 - ax0, ay1 - ay0) or 1
        ux, uy = (ax1 - ax0) / L, (ay1 - ay0) / L
        o.polygon([(ax1 + ux * 14 * SS, ay1 + uy * 14 * SS), (ax1 - uy * 9 * SS, ay1 + ux * 9 * SS), (ax1 + uy * 9 * SS, ay1 - ux * 9 * SS)], fill=WH + (235,))
    if ln > 0:
        q = Q(1.5, 0); o.text((q[0] + 14 * SS, q[1]), 'y = \u2212' + '1', font=FI, fill=(240, 200, 120, int(255 * ln)), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (int(255 * ln),))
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
