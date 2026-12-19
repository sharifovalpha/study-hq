"""Cone animation (left half of split screen, 960x1080).
The line y = (r/h)x spins around the x-axis and sweeps out a cone; one slice lights up
as a disk of radius y with area A(x) = πy²; then the cone becomes a stack of thin disks.
usage: cone.py out.mp4 | cone.py prefix t1 t2 ...   (stills)"""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import ConvexHull

W, H, FPS, SS = 960, 1080, 30, 2
BG = (10, 16, 38); CY = (110, 215, 255); GOLD = (255, 196, 92); DIM = (60, 110, 150)
FI = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf', 44 * SS)
FR = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf', 44 * SS)
HH, R = 4.0, 1.6                          # cone height h and base radius r
X0 = 2.7                                  # x of the highlighted slice
YAW, PITCH, SCALE = math.radians(-24), math.radians(14), 150
OX, OY = 170, 620

def P(x, y, z):
    """3D point: x along the axis, (y, z) across it, y up. Returns screen (supersampled)."""
    X = x * math.cos(YAW) - z * math.sin(YAW)
    Z = x * math.sin(YAW) + z * math.cos(YAW)
    Y = y * math.cos(PITCH) - Z * math.sin(PITCH)
    return ((OX + X * SCALE) * SS, (OY - Y * SCALE) * SS)

def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def seg(t, a, b): return ease((t - a) / (b - a))
def rad(x): return R * x / HH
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
    YAW = math.radians(-24 + 56 * seg(t, 16.0, 19.4))     # camera orbit at the end
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, g, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)

    ax = seg(t, 0.2, 1.2)                  # axes
    ln = seg(t, 1.2, 2.2)                  # the line y = (r/h)x
    th = 2 * math.pi * seg(t, 2.6, 6.6)    # sweep angle
    sl = seg(t, 7.0, 8.0)                  # slice highlight
    lab = seg(t, 8.0, 8.8)
    stack = seg(t, 11.0, 12.0)             # cone -> stack of disks
    nd = 8 if t < 12.8 else int(8 + 32 * seg(t, 12.8, 15.0))
    wire = 1 - stack

    # axes
    if ax > 0:
        c = mix((150, 170, 200), ax)
        d.line([P(-0.4, 0, 0), P(HH + 0.9, 0, 0)], fill=c, width=lw)
        tip = P(HH + 0.9, 0, 0); d.polygon([tip, (tip[0] - 22 * SS, tip[1] - 9 * SS), (tip[0] - 20 * SS, tip[1] + 11 * SS)], fill=c)
        d.line([P(0, -0.5, 0), P(0, R + 0.9, 0)], fill=c, width=lw)
        tip = P(0, R + 0.9, 0); d.polygon([tip, (tip[0] - 9 * SS, tip[1] + 20 * SS), (tip[0] + 9 * SS, tip[1] + 20 * SS)], fill=c)
        o.text((P(HH + 1.0, 0, 0)[0], P(HH + 1.0, 0, 0)[1] + 26 * SS), 'x', font=FI, fill=c + (255,), anchor='mm')
        o.text((P(0, R + 0.95, 0)[0] + 30 * SS, P(0, R + 0.95, 0)[1]), 'y', font=FI, fill=c + (255,), anchor='mm')

    # sweep, drawn in depth layers so front and back are easy to tell apart:
    #   back half  -> dim dashed lines under a translucent skin
    #   front half -> bright solid lines on top of the skin
    if wire > 0 and ln > 0:
        if th > 0:
            skin = []                       # front-facing wedges of the swept surface
            nw = max(1, int(72 * th / (2 * math.pi)))
            for j in range(nw):
                a0, a1 = th * j / nw, th * (j + 1) / nw
                am = (a0 + a1) / 2
                if is_front(R * math.cos(am), R * math.sin(am)):
                    skin.append([P(0, 0, 0), P(HH, R * math.cos(a0), R * math.sin(a0)), P(HH, R * math.cos(a1), R * math.sin(a1))])
            for i in range(1, 9):              # rings growing as the line turns
                x = HH * i / 8
                strong = i == 8
                curve(d, o, g, x, rad(x), 0, th, wire, strong, lw)
            k = 0
            while k * math.pi / 6 <= th + 1e-6 and k < 12:      # generator lines every 30°
                a = k * math.pi / 6
                yy, zz = R * math.cos(a), R * math.sin(a)
                if is_front(yy, zz):
                    o.line([P(0, 0, 0), P(HH, yy, zz)], fill=mix(CY, 0.75 * wire) + (255,), width=max(1, lw // 2 + 1))
                else:
                    dashed(d, [P(0, 0, 0), P(HH, yy, zz)], mix(DIM, 0.7 * wire), max(1, lw // 2), 14)
                k += 1
            sk = Image.new('RGBA', img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sk)
            for tri in skin: sd.polygon(tri, fill=(60, 140, 200, int(90 * wire)))
            img.paste(Image.alpha_composite(img.convert('RGBA'), sk).convert('RGB'))
            # translucent swept triangle at current angle
            tri = [P(0, 0, 0), P(HH, 0, 0), P(HH, R * math.cos(th), R * math.sin(th))]
            o.polygon(tri, fill=CY + (int(40 * wire * (1 - seg(t, 6.4, 7.0))),))
        a = th
        end = (HH * ln, rad(HH * ln) * math.cos(a), rad(HH * ln) * math.sin(a))
        fr = th == 0 or is_front(math.cos(a), math.sin(a))
        lc = mix(CY, wire if fr else 0.55 * wire)
        (o if fr else d).line([P(0, 0, 0), P(*end)], fill=lc + ((255,) if fr else ()), width=lw + SS)
        g.line([P(0, 0, 0), P(*end)], fill=mix(CY, (0.8 if fr else 0.3) * wire), width=lw * 4)
        if 0 < th < 2 * math.pi - 0.05:     # small arrow showing which way it turns
            arc_r, xa = R + 0.35, HH + 0.05
            pts = [P(xa, arc_r * math.cos(th + u), arc_r * math.sin(th + u)) for u in np.linspace(-0.5, 0, 12)]
            o.line(pts, fill=(255, 255, 255, int(200 * wire)), width=lw)
            p1, p0 = pts[-1], pts[-3]
            ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
            hl = 16 * SS
            o.polygon([p1, (p1[0] - hl * math.cos(ang - 0.45), p1[1] - hl * math.sin(ang - 0.45)),
                       (p1[0] - hl * math.cos(ang + 0.45), p1[1] - hl * math.sin(ang + 0.45))], fill=(255, 255, 255, int(200 * wire)))
        if th == 0 and ln > 0.9:            # labels h, r on the flat triangle
            al = int(255 * (1 - seg(t, 2.6, 3.0)))
            d.line([P(HH, 0, 0), P(HH, R, 0)], fill=mix(DIM, 1), width=lw)
            o.text((P(HH + 0.25, R / 2, 0)), 'r', font=FI, fill=CY + (al,), anchor='mm')
            o.text((P(HH / 2, -0.35, 0)), 'h', font=FI, fill=CY + (al,), anchor='mm')

    # highlighted slice: disk at X0 with radius y
    if sl > 0 and wire > 0:
        y0 = rad(X0); a = sl * wire
        disk = ring(X0, y0)
        o.polygon(disk, fill=GOLD + (int(95 * a),))
        o.line(disk, fill=GOLD + (int(255 * a),), width=lw + SS)
        g.line(disk, fill=mix(GOLD, 0.7 * a), width=lw * 4)
        c0, c1 = P(X0, 0, 0), P(X0, y0, 0)
        o.line([c0, c1], fill=(255, 255, 255, int(230 * a)), width=lw)
        o.text(((c0[0] + c1[0]) / 2 + 26 * SS, (c0[1] + c1[1]) / 2), 'y', font=FI, fill=(255, 255, 255, int(255 * lab * wire)), anchor='mm')
        top = P(X0, y0 + 0.55, 0)
        o.text((top[0] + 40 * SS, top[1] - 40 * SS), 'A(x) = πy²', font=FI, fill=GOLD + (int(255 * lab * wire),), anchor='mm')
        # bracket from the apex to the slice, below the cone: this distance is x
        al = int(255 * lab * wire); yb = -(R + 0.3)
        b0, b1 = P(0, yb, 0), P(X0, yb, 0)
        o.line([b0, b1], fill=(200, 220, 240, al), width=lw)
        for b in (b0, b1): o.line([(b[0], b[1] - 10 * SS), (b[0], b[1] + 10 * SS)], fill=(200, 220, 240, al), width=lw)
        o.line([P(X0, yb, 0), P(X0, -y0, 0)], fill=(200, 220, 240, al // 3), width=max(1, lw // 2))
        o.text(((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + 34 * SS), 'x', font=FI, fill=(200, 220, 240, al), anchor='mm')

    # stack of thin disks (each slab a short cylinder of radius y at its middle)
    if stack > 0:
        dx = HH / nd
        far = math.sin(YAW) < 0                    # larger x is farther: paint far -> near
        for i in (range(nd - 1, -1, -1) if far else range(nd)):
            x0, x1 = i * dx, (i + 1) * dx
            r = rad((x0 + x1) / 2)
            back, front = (ring(x1, r, n=48), ring(x0, r, n=48)) if far else (ring(x0, r, n=48), ring(x1, r, n=48))
            pts = np.array(back + front)
            hull = [tuple(pts[k]) for k in ConvexHull(pts).vertices]
            d.polygon(hull, fill=mix(((22, 60, 96), (16, 42, 72))[i % 2], stack))
            g.polygon(hull, fill=(0, 0, 0))
            d.line(hull + [hull[0]], fill=mix(DIM, stack), width=max(1, lw // 2 + 1))
            hot = False
            col = GOLD if hot else CY
            d.polygon(front, fill=mix(((40, 96, 150), (30, 70, 118))[i % 2] if not hot else (120, 92, 40), stack))
            d.line(front, fill=mix(col, stack), width=lw if nd <= 12 else max(1, lw // 2 + 1))
            g.line(front, fill=mix(col, 0.4 * stack), width=lw * 3)

    gl = np.asarray(glow.filter(ImageFilter.GaussianBlur(9 * SS))).astype(int)
    base = Image.fromarray(np.clip(np.asarray(img).astype(int) + gl, 0, 255).astype(np.uint8)).convert('RGBA')
    base.alpha_composite(over)
    return base.convert('RGB').resize((W, H), Image.LANCZOS)

DUR = 20.0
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
