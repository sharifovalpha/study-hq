"""Spinning around a general line y = k (left half of split screen, 960x1080).
Region between y = f(x) (top) and y = g(x) (bottom), a <= x <= b, with the line y = k below it.
Radius = distance from the spin line: R = f(x) - k, r = g(x) - k, A(x) = pi(R^2 - r^2).
Then the line slides (k changes) and the stack of washers resizes live; at k = 0 it is the old washer formula.
usage: axis_general.py out.mp4 | axis_general.py prefix t1 t2 ..."""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2
BG = (10, 16, 38); CY = (110, 215, 255); GOLD = (255, 196, 92); DIM = (60, 110, 150); WH = (255, 255, 255)
VIO = (185, 150, 255); AXC = (150, 170, 200); RED = (255, 110, 100); BLU = (120, 170, 255); AMB = (240, 200, 120)
FI = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 40 * SS)
FS = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 34 * SS)
K, KX = 1.0, 1.8                           # maths units -> 3D units (across, along)
YAW, PITCH, SCALE = math.radians(-24), math.radians(14), 118
OX, OY = 330, 640
KW = [0.0]                                 # current k (3D units): P() lifts everything by it
XA, XB, X0 = 0.3, 1.9, 1.3
f = lambda x: 1.8 + 0.3 * math.sin(2.4 * (x - 0.3))
g = lambda x: 0.95 + 0.15 * x

def P(x, y, z):
    """3D point: x along the axis, (y, z) across it, y up. Returns screen (supersampled)."""
    X = x * math.cos(YAW) - z * math.sin(YAW)
    Z = x * math.sin(YAW) + z * math.cos(YAW)
    Y = (y + KW[0]) * math.cos(PITCH) - Z * math.sin(PITCH)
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

def kval(t):
    k = 0.4
    k += (-0.6 - 0.4) * seg(t, 14.5, 16.0)
    k += (0.8 + 0.6) * seg(t, 16.3, 17.8)
    k += (0.0 - 0.8) * seg(t, 18.1, 19.6)
    return k

def frame(t):
    global YAW
    YAW = math.radians(-24 + 52 * seg(t, 20.8, 24.2))
    k = kval(t); KW[0] = k * K
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, gg, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)
    Q = lambda x, r, z=0.0: P(x * KX, r * K, z * K)       # r: signed distance above the spin line
    A = lambda x, y: Q(x, y - k)                          # absolute picture point (x, y)

    ax = seg(t, 0.2, 1.0); cv = seg(t, 1.0, 2.2); reg = seg(t, 2.2, 2.8); ln = seg(t, 2.8, 3.4)
    arr = seg(t, 3.8, 4.6) * (1 - seg(t, 6.4, 6.9)); lab = seg(t, 4.6, 5.4) * (1 - seg(t, 6.4, 6.9))
    th = 2 * math.pi * seg(t, 7.0, 10.5)
    sl = seg(t, 10.8, 11.6); slab = seg(t, 11.6, 12.2)
    stack = seg(t, 13.0, 14.0); wire = 1 - stack
    xs = np.linspace(XA, XB, 60)

    if ax > 0:                                            # axes (absolute: they stay put while the line moves)
        c = mix(AXC, ax)
        d.line([A(-0.15, 0), A(2.25, 0)], fill=c, width=lw)
        tip = A(2.25, 0); d.polygon([tip, (tip[0] - 22 * SS, tip[1] - 9 * SS), (tip[0] - 20 * SS, tip[1] + 11 * SS)], fill=c)
        d.line([A(0, -0.9), A(0, 2.55)], fill=c, width=lw)
        tip = A(0, 2.55); d.polygon([tip, (tip[0] - 9 * SS, tip[1] + 20 * SS), (tip[0] + 9 * SS, tip[1] + 20 * SS)], fill=c)
        q = A(2.3, 0); d.text((q[0], q[1] + 26 * SS), 'x', font=FI, fill=c, anchor='mm')
        q = A(0, 2.6); d.text((q[0] + 30 * SS, q[1]), 'y', font=FI, fill=c, anchor='mm')
        for xe, s in ((XA, 'a'), (XB, 'b')):
            q = A(xe, 0); d.line([(q[0], q[1] - 8 * SS), (q[0], q[1] + 8 * SS)], fill=c, width=lw)
            d.text((q[0], q[1] + 30 * SS), s, font=FI, fill=c, anchor='mm')

    if wire > 0 and th == 0:                              # flat picture
        if reg > 0:
            o.polygon([A(x, f(x)) for x in xs] + [A(x, g(x)) for x in xs[::-1]], fill=CY + (int(55 * reg),))
        if cv > 0:
            n = max(2, int(60 * cv))
            for fn in (f, g):
                pts = [A(x, fn(x)) for x in xs[:n]]
                d.line(pts, fill=CY, width=lw + SS); gg.line(pts, fill=mix(CY, 0.8), width=lw * 4)
            if cv > 0.95:
                q = A(XB, f(XB)); o.text((q[0] + 12 * SS, q[1] - 10 * SS), 'y = f(x)', font=FS, fill=CY + (255,), anchor='lm')
                q = A(XB, g(XB)); o.text((q[0] + 12 * SS, q[1] + 10 * SS), 'y = g(x)', font=FS, fill=CY + (255,), anchor='lm')
        for xe in (XA, XB):
            if reg > 0: dashed(d, [A(xe, 0), A(xe, g(xe))], mix(DIM, reg), max(1, lw // 2), 8)
    if ln > 0:                                            # the spin line y = k
        dashed(d, [Q(-0.15, 0), Q(2.25, 0)], mix(AMB, ln), lw, 14)
    if arr > 0 and wire > 0:                              # R and r measured from the line
        c0, cf, cg = Q(X0 - 0.03, 0), A(X0 - 0.03, f(X0)), A(X0 + 0.05, g(X0))
        o.polygon([A(X0 - 0.015, f(X0)), A(X0 + 0.015, f(X0)), A(X0 + 0.015, g(X0)), A(X0 - 0.015, g(X0))], fill=CY + (int(110 * arr),))
        for p0, p1, col in ((c0, cf, RED), (Q(X0 + 0.05, 0), cg, BLU)):
            o.line([p0, p1], fill=col + (int(255 * arr),), width=lw + SS)
            for pa, pb in ((p0, p1), (p1, p0)):
                ux, uy = pa[0] - pb[0], pa[1] - pb[1]; L = math.hypot(ux, uy) or 1; ux, uy = ux / L, uy / L
                o.polygon([pa, (pa[0] - ux * 16 * SS - uy * 7 * SS, pa[1] - uy * 16 * SS + ux * 7 * SS), (pa[0] - ux * 16 * SS + uy * 7 * SS, pa[1] - uy * 16 * SS - ux * 7 * SS)], fill=col + (int(255 * arr),))
        al = int(255 * lab)
        if al > 0:
            o.text((c0[0] - 14 * SS, (c0[1] + cf[1]) / 2), 'R = f(x) − k', font=FS, fill=RED + (al,), anchor='rm', stroke_width=3 * SS, stroke_fill=BG + (al,))
            o.text((cg[0] + 14 * SS, (cg[1] + Q(X0, 0)[1]) / 2 + 8 * SS), 'r = g(x) − k', font=FS, fill=BLU + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,))

    if wire > 0 and th > 0:                               # the sweep around y = k
        sk = Image.new('RGBA', img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sk)
        nw = max(1, int(72 * th / (2 * math.pi))); xk = np.linspace(XA, XB, 17)
        for j in range(nw):
            a0, a1 = th * j / nw, th * (j + 1) / nw; am = (a0 + a1) / 2
            if is_front(math.cos(am), math.sin(am)):
                sd.polygon([Q(x, (f(x) - k) * math.cos(a0), (f(x) - k) * math.sin(a0)) for x in xk] +
                           [Q(x, (f(x) - k) * math.cos(a1), (f(x) - k) * math.sin(a1)) for x in xk[::-1]], fill=(60, 140, 200, int(70 * wire)))
        for i in range(0, 9):
            x = XA + (XB - XA) * i / 8
            curve(d, o, gg, x * KX, (f(x) - k) * K, 0, th, wire, i in (0, 8), lw)
        for x in (XA, XB):
            curve(d, o, gg, x * KX, (g(x) - k) * K, 0, th, 0.7 * wire, False, lw)
        img.paste(Image.alpha_composite(img.convert('RGBA'), sk).convert('RGB'))
        ca, sa = math.cos(th), math.sin(th)
        poly = [Q(x, (f(x) - k) * ca, (f(x) - k) * sa) for x in xs] + [Q(x, (g(x) - k) * ca, (g(x) - k) * sa) for x in xs[::-1]]
        o.polygon(poly, fill=CY + (int(70 * wire),)); o.line(poly + [poly[0]], fill=CY + (int(255 * wire),), width=lw)

    if sl > 0 and wire > 0:                               # gold washer at X0
        a = sl * wire; Rw, rw = f(X0) - k, g(X0) - k
        outer = [Q(X0, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 90)]
        inner = [Q(X0, rw * math.cos(u), rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 90)]
        m = Image.new('L', img.size, 0); md = ImageDraw.Draw(m); md.polygon(outer, fill=int(110 * a)); md.polygon(inner, fill=0)
        over.paste(Image.new('RGBA', img.size, GOLD + (255,)), (0, 0), m)
        o.line(outer, fill=GOLD + (int(255 * a),), width=lw + SS); gg.line(outer, fill=mix(GOLD, 0.7 * a), width=lw * 4)
        o.line(inner, fill=GOLD + (int(255 * a),), width=lw)
        c0 = Q(X0, 0)
        o.line([c0, Q(X0, Rw)], fill=RED + (int(255 * a),), width=lw); o.line([c0, Q(X0, -rw)], fill=BLU + (int(255 * a),), width=lw)
        al = int(255 * slab * wire)
        if al > 0:
            q = Q(X0, Rw * 0.6); o.text((q[0] + 14 * SS, q[1]), 'R', font=FI, fill=RED + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,))
            q = Q(X0, -rw * 0.55); o.text((q[0] + 14 * SS, q[1]), 'r', font=FI, fill=BLU + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,))

    sa_ = int(255 * seg(t, 11.6, 12.2))                    # formula at the top, stays
    if sa_ > 0:
        o.text((480 * SS, 64 * SS), 'A(x) = π(R² − r²)', font=FI, fill=GOLD + (sa_,), anchor='mm')
    if stack > 0:
        al = int(255 * stack)
        o.text((480 * SS, 118 * SS), 'R = f(x) − k     r = g(x) − k', font=FS, fill=WH + (al,), anchor='mm')

    if stack > 0:                                         # stack of washers around the CURRENT line
        nd = 24; dx = (XB - XA) / nd
        far = math.sin(YAW) < 0
        for i in (range(nd - 1, -1, -1) if far else range(nd)):
            x0, x1 = XA + i * dx, XA + (i + 1) * dx; xm = (x0 + x1) / 2
            Rw, rw = f(xm) - k, g(xm) - k
            xf, xn = (x1, x0) if far else (x0, x1)
            back = [Q(xf, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            front = [Q(xn, Rw * math.cos(u), Rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            hl = [Q(xn, rw * math.cos(u), rw * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 48)]
            pts = np.array(back + front); hull = [tuple(pts[q]) for q in ConvexHull(pts).vertices]
            hb = np.array(hl); bx = (int(hb[:, 0].min()) - 2, int(hb[:, 1].min()) - 2, int(hb[:, 0].max()) + 3, int(hb[:, 1].max()) + 3)
            keep_img, keep_glow = img.crop(bx), glow.crop(bx)
            d.polygon(hull, fill=mix(((22, 60, 96), (16, 42, 72))[i % 2], stack)); gg.polygon(hull, fill=(0, 0, 0))
            d.line(hull + [hull[0]], fill=mix(DIM, stack), width=max(1, lw // 2 + 1))
            d.polygon(front, fill=mix(((40, 96, 150), (30, 70, 118))[i % 2], stack))
            hm = Image.new('L', (bx[2] - bx[0], bx[3] - bx[1]), 0)
            ImageDraw.Draw(hm).polygon([(p[0] - bx[0], p[1] - bx[1]) for p in hl], fill=255)
            img.paste(keep_img, bx[:2], hm); glow.paste(keep_glow, bx[:2], hm)
            thin = max(1, lw // 2 + 1)
            d.line(front, fill=mix(CY, stack), width=thin); d.line(hl, fill=mix(VIO, stack), width=thin)
            gg.line(front, fill=mix(CY, 0.4 * stack), width=lw * 3)

    if th > 0 or stack > 0:                               # keep the axes and spin line on top; hidden parts dashed
        def axline(p, q0, q1, col, w):
            o.line([p(-0.15), p(XA)], fill=col, width=w); o.line([p(XB), p(2.25)], fill=col, width=w)
            dashed(o, [p(XA), p(XB)], col, max(1, w - SS), 10)
        axline(lambda x: A(x, 0), 0, 0, AXC + (190,), lw)
        axline(lambda x: Q(x, 0), 0, 0, AMB + (255,), lw + SS)
        Aa = max(0.25, th) if t < 10.5 else 1.75 * math.pi
        arc = [Q(-0.05, 0.4 * math.cos(u), 0.4 * math.sin(u)) for u in np.linspace(0, Aa, 40)]
        o.line(arc, fill=WH + (235,), width=lw)
        (ax0, ay0), (ax1, ay1) = arc[-2], arc[-1]; L = math.hypot(ax1 - ax0, ay1 - ay0) or 1
        ux, uy = (ax1 - ax0) / L, (ay1 - ay0) / L
        o.polygon([(ax1 + ux * 14 * SS, ay1 + uy * 14 * SS), (ax1 - uy * 9 * SS, ay1 + ux * 9 * SS), (ax1 + uy * 9 * SS, ay1 - ux * 9 * SS)], fill=WH + (235,))
    if ln > 0:
        q = Q(2.25, 0); txt = 'y = k' if t < 14.3 else f'k = {k:+.1f}'.replace('+0.0', '0').replace('-0.0', '0').replace('-', '−')
        o.text((q[0] + 14 * SS, q[1]), txt, font=FI, fill=AMB + (int(255 * ln),), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (int(255 * ln),))
    fin = int(255 * seg(t, 19.6, 20.4))
    if fin > 0:
        o.text((480 * SS, 1000 * SS), 'k = 0:   V = π∫(f² − g²) dx', font=FI, fill=GOLD + (fin,), anchor='mm', stroke_width=3 * SS, stroke_fill=BG + (fin,))
        o.text((480 * SS, 1046 * SS), 'the old washer formula', font=FS, fill=WH + (int(fin * 0.8),), anchor='mm')

    gl = np.asarray(glow.filter(ImageFilter.GaussianBlur(9 * SS))).astype(int)
    base = Image.fromarray(np.clip(np.asarray(img).astype(int) + gl, 0, 255).astype(np.uint8)).convert('RGBA')
    base.alpha_composite(over)
    return base.convert('RGB').resize((W, H), Image.LANCZOS)

DUR = 25.0
if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2:
        for s in sys.argv[2:]: frame(float(s)).save(f'{out}_{s}.png')
    else:
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], stdin=subprocess.PIPE)
        for k in range(int(DUR * FPS)): ff.stdin.write(frame(k / FPS).tobytes())
        ff.stdin.close(); ff.wait()
