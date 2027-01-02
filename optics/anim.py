"""Moving chalk: diagrams whose geometry changes with time, and light pulses running along rays.

Anim(sc, t0, t1, fn, cols): fn(t) -> list of shape dicts, drawn every frame between t0 and t1
  shape: {'c': col, 'k': 'line'|'arrow'|'dot'|'text'|'arc'|'poly', 'p': points/xy, 'w': width, 'dash': bool, 'op': 0..1, ...}
The scene's eraser wipe (sc.clear) ends an Anim like any other item.
"""
import math, numpy as np
import board as b


def length(pts): return sum(math.dist(p, q) for p, q in zip(pts[:-1], pts[1:]))


def along(pts, s):
    for p, q in zip(pts[:-1], pts[1:]):
        L = math.dist(p, q)
        if s <= L: u = s / max(L, 1e-9); return (p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1]))
        s -= L
    return pts[-1]


def partial(pts, frac):
    """the first frac of a polyline (for drawing a line in)"""
    s = frac * length(pts); out = [pts[0]]
    for p, q in zip(pts[:-1], pts[1:]):
        L = math.dist(p, q)
        if s >= L: out.append(q); s -= L
        else: u = s / max(L, 1e-9); out.append((p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1]))); break
    return out


def _dashed(d, pts, fill, w, on=14, off=10):
    s, L = 0., length(pts)
    while s < L:
        seg = [along(pts, s), along(pts, min(L, s + on))]; d.line(seg, fill=fill, width=w); s += on + off


def _head(d, p, q, fill, w, size=20):
    a = math.atan2(q[1] - p[1], q[0] - p[0])
    for sgn in (-1, 1): d.line([q, (q[0] - size * math.cos(a + sgn * .45), q[1] - size * math.sin(a + sgn * .45))], fill=fill, width=w)


class Anim:
    def __init__(self, sc, t0, t1, fn, cols=('w', 'y'), fin=.5, fout=.7):
        self.t0, self.t1, self.fn, self.fin, self.fout, self._t = t0, t1, fn, fin, fout, None
        sc.anims = getattr(sc, 'anims', []) + [self]
        for col in cols:
            def f(t, d, col=col): return self.draw(t, d, col)
            f.win = lambda: (self.t0 - .05, self.t1 + self.fout)
            sc.dynamic(f)

    def shapes(self, t):
        if self._t != t: self._t, self._v = t, self.fn(t)
        return self._v

    def draw(self, t, d, col):
        k = min(1., (t - self.t0) / self.fin) if self.fin > 0 else 1.
        if t > self.t1: k *= max(0., 1 - (t - self.t1) / self.fout)
        if k <= 0: return None
        hit = False
        for s in self.shapes(t):
            if s['c'] != col: continue
            hit = True; a = int(255 * k * s.get('op', 1)); w = s.get('w', 4); kd = s['k']; p = s.get('p')
            if kd in ('line', 'arrow'):
                if len(p) < 2: continue
                (_dashed if s.get('dash') else lambda d, pts, fill, w: d.line(pts, fill=fill, width=w, joint='curve'))(d, p, a, w)
                if kd == 'arrow': _head(d, p[-2], p[-1], a, w)
            elif kd == 'dot':
                r = s.get('r', 5)
                if s.get('glow', True): d.ellipse([p[0] - 2.2 * r, p[1] - 2.2 * r, p[0] + 2.2 * r, p[1] + 2.2 * r], fill=int(a * .28))
                d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=a)
            elif kd == 'text':
                f = b.font(s.get('size', 48), s.get('alt', 0)); x, y = p
                if s.get('anchor') == 'c': x -= d.textlength(s['s'], font=f) / 2
                d.text((x, y - s.get('size', 48) * .8), s['s'], font=f, fill=a)
            elif kd == 'arc':
                c, r = p; d.arc([c[0] - r, c[1] - r, c[0] + r, c[1] + r], -s['a1'], -s['a0'], fill=a, width=w)
            elif kd == 'poly':
                d.polygon(p, fill=a)
        return col if hit else None


def pulses(sc, paths, t0, t1=1e9, col='w', speed=260, gap=170, r=5):
    """bright dots of light flowing along each polyline in paths"""
    Ls = [length(p) for p in paths]
    def fn(t):
        out = []
        for pts, L in zip(paths, Ls):
            s = (t - t0) * speed
            while s > 0:
                if s <= L: out.append({'c': col, 'k': 'dot', 'p': along(pts, s), 'r': r})
                s -= gap
        return out
    return Anim(sc, t0, t1, fn, cols=(col,), fin=.3)


def ray_paths(items):
    """polylines of the rays among drawn items (optdraw.ray stores them on .pts)"""
    out = []
    for it in items if isinstance(items, (list, tuple)) else [items]:
        if isinstance(it, (list, tuple)): out += ray_paths(it)
        elif getattr(it, 'pts', None) is not None: out.append(it.pts)
    return out


# ---------- live geometry

def _ext(p, q, x):
    """point on line pq at abscissa x"""
    return (x, p[1] + (x - p[0]) * (q[1] - p[1]) / (q[0] - p[0] + 1e-9))


def _clip(p, q, lo, hi):
    """shorten segment p->q so it stays between heights lo and hi"""
    if lo <= q[1] <= hi or q[1] == p[1]: return q
    yb = lo if q[1] < lo else hi; u = (yb - p[1]) / (q[1] - p[1]); return (p[0] + u * (q[0] - p[0]), yb)


def lens_shapes(xl, y, f, u, h, reach, left=None, cols=('y', 'p'), screen=None, labels=True, size=42, span=430):
    """object at distance u left of a thin lens (focal length f, either sign); principal rays 1 (parallel) and 2 (centre).
    Returns (shapes, v, hi). Virtual image dashed, with dashed back-extensions."""
    xo, yt = xl - u, y - h
    v = 1e9 if abs(1 / f - 1 / u) < 1e-6 else 1 / (1 / f - 1 / u); hi = -h * v / u; xi, yi = xl + v, y - hi
    S = [{'c': 'w', 'k': 'arrow', 'p': [(xo, y), (xo, yt)], 'w': 5}]
    # ray 1: parallel, then along the line through F' (f > 0) or away from F (f < 0)
    dx, dy = (abs(f), h * (1 if f > 0 else -1)); xe = reach if screen is None else screen
    q1 = _clip((xl, yt), (xe, yt + (xe - xl) * dy / dx), y - span, y + span)
    S.append({'c': cols[0], 'k': 'line', 'p': [(xo, yt), (xl, yt), q1], 'w': 4})
    q2 = _clip((xl, y), _ext((xo, yt), (xl, y), xe), y - span, y + span); S.append({'c': cols[1], 'k': 'line', 'p': [(xo, yt), (xl, y), q2], 'w': 4})
    real = 0 < v < 1e8
    if real and (screen is None or abs(xi - screen) < 30):
        S.append({'c': 'o', 'k': 'arrow', 'p': [(xi, y), (xi, yi)], 'w': 5})
        if labels: S.append({'c': 'o', 'k': 'text', 'p': (xi, y - hi + 55 if hi < 0 else y + 60), 's': 'действительное', 'size': size, 'anchor': 'c'})
    elif v < 0 and xi > (left or -1e9):
        S.append({'c': 'p', 'k': 'arrow', 'p': [(xi, y), (xi, yi)], 'w': 4, 'dash': True})
        S.append({'c': cols[0], 'k': 'line', 'p': [(xl, yt), (xi, yi)], 'w': 3, 'dash': True, 'op': .8})
        S.append({'c': cols[1], 'k': 'line', 'p': [(xo, yt), (xi, yi)], 'w': 3, 'dash': True, 'op': .8})
        if labels: S.append({'c': 'p', 'k': 'text', 'p': (xi, yi - 30), 's': 'мнимое', 'size': size, 'anchor': 'c'})
    return S, v, hi


def mirror_shapes(xm, y, f, u, h, left, right, cols=('y', 'p'), labels=True, size=42):
    """concave mirror (vertex plane x = xm, facing left, focal length f > 0): object u to the left.
    Rays: 1 parallel -> back through F; 2 to the vertex -> reflected symmetrically."""
    xo, yt = xm - u, y - h
    v = 1e9 if abs(1 / f - 1 / u) < 1e-6 else 1 / (1 / f - 1 / u); hi = -h * v / u; xi, yi = xm - v, y - hi
    S = [{'c': 'w', 'k': 'arrow', 'p': [(xo, y), (xo, yt)], 'w': 5}]
    q1 = _ext((xm, yt), (xm - f, y), left); S.append({'c': cols[0], 'k': 'line', 'p': [(xo, yt), (xm, yt), q1], 'w': 4})
    q2 = _ext((xm, y), (xo, y + h), left); S.append({'c': cols[1], 'k': 'line', 'p': [(xo, yt), (xm, y), q2], 'w': 4})
    if 0 < v < 1e8 and xi > left:
        S.append({'c': 'o', 'k': 'arrow', 'p': [(xi, y), (xi, yi)], 'w': 5})
        if labels: S.append({'c': 'o', 'k': 'text', 'p': (xi, y - hi + 55 if hi < 0 else y + 60), 's': 'действительное', 'size': size, 'anchor': 'c'})
    elif v < 0 and xi < right:
        S.append({'c': 'p', 'k': 'arrow', 'p': [(xi, y), (xi, yi)], 'w': 4, 'dash': True})
        S.append({'c': cols[0], 'k': 'line', 'p': [(xm, yt), (xi, yi)], 'w': 3, 'dash': True, 'op': .8})
        S.append({'c': cols[1], 'k': 'line', 'p': [(xm, y), (xi, yi)], 'w': 3, 'dash': True, 'op': .8})
        if labels: S.append({'c': 'p', 'k': 'text', 'p': (xi, y + 60), 's': 'мнимое', 'size': size, 'anchor': 'c'})
    return S, v, hi


def ease(t, keys):
    """piecewise smooth interpolation through keyframes [(time, value), ...]"""
    ts = [k[0] for k in keys]; vs = [k[1] for k in keys]
    if t <= ts[0]: return vs[0]
    if t >= ts[-1]: return vs[-1]
    i = max(j for j in range(len(ts)) if ts[j] <= t); u = (t - ts[i]) / (ts[i + 1] - ts[i]); u = u * u * (3 - 2 * u)
    return vs[i] + u * (vs[i + 1] - vs[i])


def with_pulses(shapes, t, t0, speed=260, gap=170, cols=('y', 'p', 'g'), r=5):
    """add light dots flowing along the solid rays of a shape list"""
    out = list(shapes)
    for s in shapes:
        if s['k'] == 'line' and s['c'] in cols and not s.get('dash'):
            pts = s['p']; L = length(pts); d = ((t - t0) * speed) % gap
            while d < L: out.append({'c': 'w', 'k': 'dot', 'p': along(pts, d), 'r': r}); d += gap
    return out
