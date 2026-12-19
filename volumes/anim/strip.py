"""Area vs volume (left half of split screen, 960x1080).
The shaded region S between y1 = f(x) and y2 = g(x) is made of strips of height y1 - y2.
One strip spins around the x-axis and sweeps out a washer of area pi(y1^2 - y2^2),
which is NOT pi(y1 - y2)^2.
usage: strip.py out.mp4 | strip.py prefix t1 t2 ..."""
import sys, os, math, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv.append('--general')
import washer as w
from PIL import Image, ImageDraw, ImageFilter
SS, W, H, K = w.SS, w.W, w.H, w.K
F, G, XA, XB, X0 = w.F, w.G, w.XA, w.XB, 0.66
BG, CY, GOLD, VIO, FI, seg, mix = w.BG, w.CY, w.GOLD, w.VIO, w.FI, w.seg, w.mix
RED = (255, 110, 110); WH = (255, 255, 255)
DXs = 0.06                                   # strip width (drawn)

def frame(t):
    img = Image.new('RGB', (W * SS, H * SS), BG)
    glow = Image.new('RGB', img.size, (0, 0, 0))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, g, o = ImageDraw.Draw(img), ImageDraw.Draw(glow), ImageDraw.Draw(over)
    lw = int(2.2 * SS)
    Q = lambda x, y, z=0.0: w.P(x * K, y * K, z * K)
    ax = seg(t, 0.2, 1.0); cv = seg(t, 0.8, 2.0); reg = seg(t, 2.0, 2.8)
    st = seg(t, 3.4, 4.2); fade = seg(t, 6.0, 6.8)
    th = 2 * math.pi * seg(t, 6.8, 9.8)
    lab = seg(t, 10.0, 10.8); trap = seg(t, 12.0, 12.8)

    c = mix((150, 170, 200), ax)                                  # axes
    d.line([Q(-0.15, 0), Q(1.38, 0)], fill=c, width=lw)
    tip = Q(1.38, 0); d.polygon([tip, (tip[0] - 22 * SS, tip[1] - 9 * SS), (tip[0] - 20 * SS, tip[1] + 11 * SS)], fill=c)
    d.line([Q(0, -0.12), Q(0, 1.32)], fill=c, width=lw)
    tip = Q(0, 1.32); d.polygon([tip, (tip[0] - 9 * SS, tip[1] + 20 * SS), (tip[0] + 9 * SS, tip[1] + 20 * SS)], fill=c)
    o.text((Q(1.42, 0)[0], Q(1.42, 0)[1] + 26 * SS), 'x', font=FI, fill=c + (255,), anchor='mm')
    o.text((Q(0, 1.35)[0] + 30 * SS, Q(0, 1.35)[1]), 'y', font=FI, fill=c + (255,), anchor='mm')
    for tx, tl in [(XA, 'a'), (XB, 'b')]:
        t1 = Q(tx, 0); o.line([(t1[0], t1[1] - 8 * SS), (t1[0], t1[1] + 8 * SS)], fill=c + (255,), width=lw)
        o.text((t1[0] - 18 * SS, t1[1] + 30 * SS), tl, font=FI, fill=c + (255,), anchor='mm')

    xs = np.linspace(XA, XB, 60); dim = 1 - 0.65 * fade
    if reg > 0:                                                   # the region S
        o.polygon([Q(x, F(x)) for x in xs] + [Q(x, G(x)) for x in xs[::-1]], fill=CY + (int(55 * reg * dim),))
        sx = Q(0.42, (F(0.42) + G(0.42)) / 2)
        if fade < 1: o.text(sx, 'S', font=FI, fill=CY + (int(255 * reg * (1 - fade)),), anchor='mm')
    if cv > 0:
        for fn, col, lab_, dy in ((F, CY, 'y\u2081 = f(x)', 0.07), (G, VIO, 'y\u2082 = g(x)', -0.05)):
            pts = [Q(x, fn(x)) for x in np.linspace(0, 1.3 * cv, 60)]
            d.line(pts, fill=mix(col, dim), width=lw + SS); g.line(pts, fill=mix(col, 0.8 * dim), width=lw * 4)
            if cv > 0.95: o.text(Q(1.33, fn(1.3) + dy), lab_, font=FI, fill=col + (int(255 * dim),), anchor='lm')

    y1, y2 = F(X0), G(X0)
    if st > 0:                                                    # one strip: height y1 - y2
        if th < 2 * math.pi - 1e-6:
            ca, sa = math.cos(th), math.sin(th)
            rect = [Q(X0 - DXs / 2, y2 * ca, y2 * sa), Q(X0 + DXs / 2, y2 * ca, y2 * sa), Q(X0 + DXs / 2, y1 * ca, y1 * sa), Q(X0 - DXs / 2, y1 * ca, y1 * sa)]
            o.polygon(rect, fill=WH + (int(200 * st),)); g.polygon(rect, fill=mix(WH, 0.5 * st))
        al = int(255 * st * (1 - seg(t, 6.6, 7.0)))
        p1, p2 = Q(X0 - DXs / 2 - 0.05, y1), Q(X0 - DXs / 2 - 0.05, y2)
        if al > 0:          # (drawing with alpha 0 would punch a hole in the shaded region)
            o.line([p1, p2], fill=WH + (al,), width=lw)
            for p in (p1, p2): o.line([(p[0] - 8 * SS, p[1]), (p[0] + 8 * SS, p[1])], fill=WH + (al,), width=lw)
        o.text((p1[0] - 14 * SS, (p1[1] + p2[1]) / 2), 'y\u2081 \u2212 y\u2082', font=FI, fill=WH + (al,), anchor='rm', stroke_width=3 * SS, stroke_fill=BG + (al,)) if al > 0 else None

    if th > 0:                                                    # the strip sweeps out a washer
        n = max(2, int(120 * th / (2 * math.pi)))
        outer = [Q(X0, y1 * math.cos(u), y1 * math.sin(u)) for u in np.linspace(0, th, n)]
        inner = [Q(X0, y2 * math.cos(u), y2 * math.sin(u)) for u in np.linspace(th, 0, n)]
        m = Image.new('L', img.size, 0); ImageDraw.Draw(m).polygon(outer + inner, fill=130)
        if th >= 2 * math.pi - 1e-6:
            m = Image.new('L', img.size, 0); md = ImageDraw.Draw(m); md.polygon(outer, fill=130); md.polygon(inner, fill=0)
        over.paste(Image.new('RGBA', img.size, GOLD + (255,)), (0, 0), m)
        o.line(outer, fill=GOLD + (255,), width=lw + SS); o.line(inner, fill=GOLD + (255,), width=lw)
        g.line(outer, fill=mix(GOLD, 0.6), width=lw * 4)
    if lab > 0:
        al = int(255 * lab); c0, c1, c2 = Q(X0, 0), Q(X0, y1), Q(X0, -y2)
        o.line([c0, c1], fill=WH + (al,), width=lw); o.line([c0, c2], fill=WH + (al,), width=lw)
        o.text((c1[0] - 14 * SS, (c0[1] + c1[1]) / 2), 'y\u2081', font=FI, fill=WH + (al,), anchor='rm', stroke_width=3 * SS, stroke_fill=BG + (al,)) if al > 0 else None
        o.text((c2[0] + 14 * SS, (c0[1] + c2[1]) / 2), 'y\u2082', font=FI, fill=WH + (al,), anchor='lm', stroke_width=3 * SS, stroke_fill=BG + (al,)) if al > 0 else None
        o.text((480 * SS, 70 * SS), 'A(x) = \u03c0y\u2081\u00b2 \u2212 \u03c0y\u2082\u00b2', font=FI, fill=GOLD + (al,), anchor='mm')
    if trap > 0:
        al = int(255 * trap)
        o.text((480 * SS, 140 * SS), '\u2260 \u03c0(y\u2081 \u2212 y\u2082)\u00b2', font=FI, fill=RED + (al,), anchor='mm')

    gl = np.asarray(glow.filter(ImageFilter.GaussianBlur(9 * SS))).astype(int)
    base = Image.fromarray(np.clip(np.asarray(img).astype(int) + gl, 0, 255).astype(np.uint8)).convert('RGBA')
    base.alpha_composite(over)
    return base.convert('RGB').resize((W, H), Image.LANCZOS)

DUR = 16.0
if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2 and sys.argv[2] != '--general':
        for s in sys.argv[2:]:
            if s != '--general': frame(float(s)).save(f'{out}_{s}.png')
    else:
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                               '-r', '30', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], stdin=subprocess.PIPE)
        for k in range(int(DUR * 30)): ff.stdin.write(frame(k / 30).tobytes())
        ff.stdin.close(); ff.wait()
