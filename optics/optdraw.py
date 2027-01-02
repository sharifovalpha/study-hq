"""Optics drawing helpers on top of board.py: lenses, mirrors, object/image arrows and exact principal rays."""
import math, numpy as np
import board as b


def title(sc, s, t0=.2):
    it = b.text(s, 80, 102, 64, 'y', t0)
    return [it, b.line((76, 122), (76 + b.measure(s, 64)[0] + 10, 124), col='y', t0=t0 + .5, width=3)]


def axis(x0, x1, y, t0, col='d', **k): return b.line((x0, y), (x1, y), col=col, t0=t0, width=3, dash=(18, 10), **k)


def obj(x, y, h, t0, col='w', dash=None, width=5):
    """vertical arrow from the axis (x, y) up by h (negative h points down)"""
    return b.stroke([(x, y), (x, y - h)], col=col, t0=t0, arrow=True, width=width, dash=dash, speed=600)


def lens(x, y, h, t0, kind='conv', col='b', w=26):
    """outline of a lens centred on (x, y), half-height h"""
    t = np.linspace(-1, 1, 40)
    if kind == 'conv':
        L = [(x - w * (1 - s * s), y + h * s) for s in t]; Rr = [(x + w * (1 - s * s), y - h * s) for s in t]
        return b.stroke(L + Rr + [L[0]], col=col, t0=t0, width=4, speed=1400)
    L = [(x - w * .3 - w * .7 * s * s, y + h * s) for s in t]; Rr = [(x + w * .3 + w * .7 * s * s, y - h * s) for s in t]
    return b.stroke(L + [Rr[0]] + Rr + [L[0]], col=col, t0=t0, width=4, speed=1400)


def thin(x, y, h, t0, kind='conv', col='b'):
    """schematic thin lens: vertical line with arrow heads out (conv) or in (div)"""
    out = [b.line((x, y + h), (x, y - h), col=col, t0=t0, width=4)]
    s = 1 if kind == 'conv' else -1
    for yy, d in ((y - h, -1), (y + h, 1)):
        for dx in (-1, 1): out.append(b.line((x, yy), (x + dx * 16, yy - d * s * 16), col=col, t0=t0 + .3, width=4))
    return out


def focus(x, y, lab, t0, col='y', dy=48):
    return [b.stroke([(x, y - 8), (x, y + 8)], col=col, t0=t0, width=4), b.text(lab, x, y + dy, 46, col, t0, anchor='c')]


def ray(pts, t0, col='y', dash=None, width=4, speed=700, arrow_at=None):
    it = [b.stroke(pts, col=col, t0=t0, dash=dash, width=width, speed=speed)]; it[0].pts = [tuple(p) for p in pts]
    if arrow_at is not None:  # small arrowhead in the middle of segment arrow_at
        (x0, y0), (x1, y1) = pts[arrow_at], pts[arrow_at + 1]
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2; a = math.atan2(y1 - y0, x1 - x0)
        tt = t0 + .5
        for s in (-1, 1):
            it.append(b.line((mx, my), (mx - 18 * math.cos(a + s * .5), my - 18 * math.sin(a + s * .5)), col=col, t0=tt, width=width))
    return it


def lens_rays(xl, y, u, f, h, t0, scale=1., cols=('y', 'p', 'g'), which=(1, 2, 3), reach=None, gap=.7):
    """principal rays for a thin lens at xl (px); u, f in px; object height h px (up).
    Returns (items, v, hi): image at xl + v, height hi (negative = inverted)."""
    v = 1 / (1 / f - 1 / u) if abs(1 / f - 1 / u) > 1e-9 else 1e9
    hi = -h * v / u; xo, yt = xl - u, y - h; xi, yi = xl + v, y - hi
    reach = reach or (xl + max(abs(v), 2 * abs(f)) + 160)
    out, k = [], 0
    def extend(p, q, xe):
        (x0, y0), (x1, y1) = p, q; s = (xe - x0) / (x1 - x0); return (xe, y0 + s * (y1 - y0))
    for r in which:
        c = cols[k % len(cols)]; tt = t0 + k * gap; k += 1
        if r == 1:   # parallel, then through F'
            p = (xl, yt); q = extend(p, (xl + f, y), reach)
            out += ray([(xo, yt), p, q], tt, c, arrow_at=0)
        elif r == 2:  # through centre
            q = extend((xo, yt), (xl, y), reach); out += ray([(xo, yt), (xl, y), q], tt, c, arrow_at=0)
        elif r == 3:  # through front focus, then parallel
            if abs(u - f) < 1: continue
            p = extend((xo, yt), (xl - f, y), xl); out += ray([(xo, yt), p, (reach, p[1])], tt, c, arrow_at=0)
        if v < 0:     # virtual image: dashed extensions back
            if r == 1: out.append(b.stroke([(xl, yt), (xi, yi)], col=c, t0=tt + .9, width=3, dash=(12, 10)))
            if r == 2: out.append(b.stroke([(xo, yt), (xi, yi)], col=c, t0=tt + .9, width=3, dash=(12, 10)))
            if r == 3: out.append(b.stroke([(xl, p[1]), (xi, yi)], col=c, t0=tt + .9, width=3, dash=(12, 10)))
    return out, v, hi


def mirror(xm, y, h, R, t0, col='b', concave=True):
    """spherical mirror vertex at xm, facing left; R px. Concave: centre at xm - R."""
    a = math.asin(min(.95, h / R)); ang = np.linspace(-a, a, 60)
    if concave: pts = [(xm - R + R * math.cos(q), y + R * math.sin(q)) for q in ang]
    else: pts = [(xm + R - R * math.cos(q), y + R * math.sin(q)) for q in ang]
    out = [b.stroke(pts, col=col, t0=t0, width=6, speed=900)]
    # hatching on the back
    for q in ang[4::7]:
        if concave: px, py = xm - R + R * math.cos(q), y + R * math.sin(q)
        else: px, py = xm + R - R * math.cos(q), y + R * math.sin(q)
        out.append(b.line((px + 4, py), (px + 22, py - 14), col='d', t0=t0 + .5, width=2))
    return out
