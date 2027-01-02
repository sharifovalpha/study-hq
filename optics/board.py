"""Chalkboard engine: board texture, chalk text with simple maths markup, hand-drawn lines that write themselves on.

Every item is a crop with an alpha map A and a reveal-time map T (seconds, scene-local):
a pixel shows once the 'chalk' passes it (t >= T). Scenes also wipe the board clean with an eraser.
Markup: {a|b} fraction, _x or _{..} subscript, ^x or ^{..} superscript.
"""
import os, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1920, 1080, 30
F_MAIN = HERE + '/fonts/caveat_bold.ttf'
F_ALT = HERE + '/fonts/playpensans.ttf'          # Greek, ∞, √, π
F_SYM = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
from fontTools.ttLib import TTFont as _TT
_CM = [set(_TT(p).getBestCmap()) for p in (F_MAIN, F_ALT, F_SYM)]
ALT = set('θαβπΔ∞√≈·×')
def _which(ch):
    if ch in ALT and ord(ch) in _CM[1]: return 1
    for i, cm in enumerate(_CM):
        if ord(ch) in cm: return i
    return 0
COL = {'w': (236, 238, 228), 'y': (248, 218, 112), 'b': (136, 198, 242), 'p': (244, 150, 166),
       'g': (150, 222, 150), 'o': (246, 172, 92), 'd': (150, 160, 150)}
rng = np.random.default_rng(3)


def _smooth(h, w, s, seed):
    r = np.random.default_rng(seed).standard_normal((h // s + 2, w // s + 2))
    return np.asarray(Image.fromarray(((r - r.min()) / np.ptp(r) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255.


def _board():
    p = HERE + '/.cache_board.npy'
    if os.path.exists(p): return np.load(p)
    b = np.zeros((H, W, 3)) + np.array([33, 45, 40.])
    b += (_smooth(H, W, 140, 1) - .5)[..., None] * 16 + (_smooth(H, W, 35, 2) - .5)[..., None] * 7
    b += np.random.default_rng(4).normal(0, 2.0, (H, W, 1))
    # faint old eraser swirls
    e = _smooth(H, W, 60, 5); b += ((e > .62) * (e - .62) * 30)[..., None] * np.array([.9, 1, .95])
    y, x = np.mgrid[0:H, 0:W]; v = 1 - .32 * (((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    b = (b * v[..., None]).astype(np.float32); np.save(p, b); return b


BG = _board()
_g = np.clip(np.random.default_rng(9).random((H, W)) * 1.7 - .2, 0, 1)
GRAIN = (np.asarray(Image.fromarray((_g * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.55))) / 255. * .5
         + .5 * (.75 + .5 * _smooth(H, W, 7, 11))).astype(np.float32)


def chalk(a, x0, y0):
    """Give a clean alpha map a chalky, grainy edge."""
    h, w = a.shape; g = GRAIN[y0:y0 + h, x0:x0 + w]
    if g.shape != a.shape: g = np.pad(g, ((0, h - g.shape[0]), (0, w - g.shape[1])), constant_values=.8)
    a = a * (.42 + .58 * g)
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))) / 255.


class Item:
    def __init__(self, A, T, x0, y0, col, t0, kind='text'):
        self.A, self.T, self.x0, self.y0, self.kind = A.astype(np.float32), T.astype(np.float32), x0, y0, kind
        self.col = np.array(COL.get(col, col) if isinstance(col, str) else col, np.float32)
        self.t0, self.t1 = t0, float(np.max(T[A > .02])) if (A > .02).any() else t0
        self.gone = 1e9; self.dim = None   # erase time, (time, factor) dimming

    def alpha(self, t):
        if t < self.t0 - .05: return None
        a = self.A * np.clip((t - self.T) / .07 + 1, 0, 1) if t < self.t1 + .1 else self.A
        if self.dim and t > self.dim[0]: a = a * (1 - (1 - self.dim[1]) * min(1, (t - self.dim[0]) / .4))
        return a


def _bbox_crop(Aimg, Timg, pad=3):
    a = np.asarray(Aimg, np.float32) / 255.
    ys, xs = np.nonzero(a > .01)
    if len(xs) == 0: return None
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(W, xs.max() + pad + 1), max(0, ys.min() - pad), min(H, ys.max() + pad + 1)
    return a[y0:y1, x0:x1], np.asarray(Timg, np.float32)[y0:y1, x0:x1], x0, y0


# ---------- text / maths layout ----------
_fc = {}
def font(size, alt=0):
    k = (size, int(alt))
    if k not in _fc: _fc[k] = ImageFont.truetype((F_MAIN, F_ALT, F_SYM)[int(alt)], size)
    return _fc[k]


def _parse(s, i=0, stop=''):
    """-> list of nodes: ('t', str) | ('f', num, den) | ('sub', nodes) | ('sup', nodes)"""
    out, buf = [], ''
    while i < len(s) and s[i] not in stop:
        c = s[i]
        if c == '{':
            if buf: out.append(('t', buf)); buf = ''
            num, i = _parse(s, i + 1, '|'); den, i = _parse(s, i + 1, '}'); out.append(('f', num, den)); i += 1; continue
        if c in '_^':
            if buf: out.append(('t', buf)); buf = ''
            if i + 1 < len(s) and s[i + 1] == '(':
                inner, i = _parse(s, i + 2, ')'); i += 1
            else:
                inner, i = [('t', s[i + 1])], i + 2
            out.append(('sub' if c == '_' else 'sup', inner)); continue
        buf += c; i += 1
    if buf: out.append(('t', buf))
    return out, i


def _layout(nodes, size, x, base, draws):
    """Append glyph draws (char, x, y_baseline, size, alt); return (width, ascent, descent)."""
    x0 = x; asc = size * .62; des = size * .22
    for n in nodes:
        if n[0] == 't':
            for ch in n[1]:
                alt = _which(ch); f = font(size if not alt else int(size * (.82 if alt == 1 else .72)), alt)
                draws.append(('c', ch, x, base + (size * .02 if alt else 0), f)); x += f.getlength(ch) + (size * .02 if not alt else size * .0)
        elif n[0] in ('sub', 'sup'):
            s2 = int(size * .62); dy = size * .16 if n[0] == 'sub' else -size * .36
            w, a, d = _layout(n[1], s2, x + size * .02, base + dy, draws); x += w + size * .06
            asc = max(asc, a - dy); des = max(des, d + dy)
        elif n[0] == 'f':
            s2 = int(size * .8); dn, dd = [], []
            wn, an, _dn = _layout(n[1], s2, 0, 0, dn); wd, ad, _dd = _layout(n[2], s2, 0, 0, dd)
            wf = max(wn, wd) + size * .24; axis = base - size * .26
            for (k, ch, gx, gy, f) in dn: draws.append((k, ch, gx + x + (wf - wn) / 2, gy + axis - size * .17 - _dn, f))
            draws.append(('bar', x + size * .04, axis, x + wf - size * .04, max(2, size // 22)))
            for (k, ch, gx, gy, f) in dd: draws.append((k, ch, gx + x + (wf - wd) / 2, gy + axis + size * .13 + ad, f))
            x += wf + size * .06; asc = max(asc, base - (axis - size * .17 - _dn - an)); des = max(des, axis + size * .1 + ad + _dd - base)
    return x - x0, asc, des


def measure(s, size):
    d = []; w, a, de = _layout(_parse(s)[0], size, 0, 0, d); return w, a, de


def text(s, x, y, size=58, col='w', t0=0., dur=None, anchor='l', rate=11.):
    """Chalk text whose baseline is at y. anchor l/c/r. Writes left→right over dur (default: by length)."""
    draws = []; w, a, de = _layout(_parse(s)[0], size, 0, 0, draws)
    x = x - (w / 2 if anchor == 'c' else w if anchor == 'r' else 0)
    L = Image.new('L', (W, H)); d = ImageDraw.Draw(L)
    for k, *r in draws:
        if k == 'c':
            ch, gx, gy, f = r; d.text((x + gx, y + gy), ch, font=f, fill=255, anchor='ls')
        else:
            bx0, by, bx1, th = r; d.line([(x + bx0, y + by), (x + bx1, y + by)], fill=255, width=th)
    nchar = max(1, len([1 for k, *_ in draws]))
    dur = dur if dur is not None else max(.35, nchar / rate)
    xx = np.arange(W, dtype=np.float32)[None, :].repeat(H, 0)
    T = t0 + dur * np.clip((xx - x) / max(w, 1), 0, 1)
    r = _bbox_crop(L, T)
    A, T, cx, cy = r
    return Item(chalk(A, cx, cy), T, cx, cy, col, t0)


# ---------- strokes ----------
def _wobble(pts, amp=1.1, seed=None):
    g = np.random.default_rng(seed if seed is not None else int(rng.integers(1e9)))
    p = np.array(pts, float)
    if len(p) < 2: return p
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    n = max(2, int(seg[-1] / 6))
    s = np.linspace(0, seg[-1], n); q = np.c_[np.interp(s, seg, p[:, 0]), np.interp(s, seg, p[:, 1])]
    noise = np.cumsum(g.normal(0, .35, (n, 2)), axis=0); noise -= np.linspace(noise[0], noise[-1], n)
    return q + np.clip(noise, -amp * 2, amp * 2) * amp * .5


def stroke(pts, col='w', t0=0., dur=None, width=4, dash=None, arrow=False, wobble=True, speed=900.):
    """Polyline drawn on from first to last point. dash=(on, off) px. arrow: head at the end."""
    p = _wobble(pts) if wobble else np.array(pts, float)
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; total = max(seg[-1], 1)
    dur = dur if dur is not None else max(.25, total / speed)
    L = Image.new('L', (W, H)); Tm = Image.new('F', (W, H), 1e9); d = ImageDraw.Draw(L); dt = ImageDraw.Draw(Tm)
    for i in range(len(p) - 1):
        if dash:
            m = (seg[i] + seg[i + 1]) / 2 % (dash[0] + dash[1])
            if m > dash[0]: continue
        tt = t0 + dur * seg[i] / total
        d.line([tuple(p[i]), tuple(p[i + 1])], fill=255, width=width); dt.line([tuple(p[i]), tuple(p[i + 1])], fill=tt, width=width + 4)
    if arrow:
        (x1, y1), (x0, y0) = p[-1], p[-min(4, len(p))]
        ang = math.atan2(y1 - y0, x1 - x0); hl = 12 + width * 3
        for s_ in (-1, 1):
            q = (x1 - hl * math.cos(ang + s_ * .45), y1 - hl * math.sin(ang + s_ * .45))
            d.line([(x1, y1), q], fill=255, width=width); dt.line([(x1, y1), q], fill=t0 + dur, width=width + 4)
    r = _bbox_crop(L, Tm)
    A, T, cx, cy = r
    return Item(chalk(A, cx, cy), T, cx, cy, col, t0, 'line')


def line(a, b, **k): return stroke([a, b], **k)
def arrow(a, b, **k): return stroke([a, b], arrow=True, **k)
def arc(c, r, a0, a1, n=80, **k):
    """Arc of a circle, angles in degrees (0 = right, counter-clockwise on screen)."""
    ang = np.radians(np.linspace(a0, a1, n)); return stroke(np.c_[c[0] + r * np.cos(ang), c[1] - r * np.sin(ang)], **k)
def circle(c, r, **k): return arc(c, r, 0, 360, n=120, **k)
def box(x0, y0, x1, y1, **k): return stroke([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0 - 2)], **k)


def fill(poly, col='b', t0=0., dur=.6, op=.16):
    """Faint chalk shading inside a polygon, fading in."""
    L = Image.new('L', (W, H)); ImageDraw.Draw(L).polygon([tuple(q) for q in poly], fill=int(255 * op))
    T = np.full((H, W), t0, np.float32)
    A, T, cx, cy = _bbox_crop(L, T)
    it = Item(chalk(A * 2.2, cx, cy) / 2.2, T, cx, cy, col, t0, 'fill'); it.fade = dur; return it


# ---------- scene ----------
class Scene:
    def __init__(self, dur):
        self.items, self.dyn, self.dur, self.erase = [], [], dur, None

    def add(self, *its):
        for it in its:
            if isinstance(it, (list, tuple)): self.add(*it)
            elif it is not None: self.items.append(it)
        return its[0] if len(its) == 1 else its

    def dynamic(self, f):
        """f(t, draw) draws moving chalk on a full-frame 'L' layer; decorated style."""
        self.dyn.append(f); return f

    def clear(self, t, keep=()):
        """Eraser wipe at scene time t (items in keep survive)."""
        self.clears = getattr(self, 'clears', []) + [t]
        for an in getattr(self, 'anims', []):
            if an not in keep: an.t1 = min(an.t1, t)
        for it in self.items:
            if it not in keep: it.gone = min(it.gone, t)

    def frame(self, t, out=None):
        c = BG.copy() if out is None else out
        for it in self.items:
            if getattr(it, 'hide', 1e9) <= t: continue
            a = it.alpha(t)
            if a is None: continue
            if t > it.gone:
                u = t - it.gone
                xs = (np.arange(a.shape[1], dtype=np.float32) + it.x0) / W
                k = np.clip((u - .55 * xs) / .12, 0, 1)[None, :]
                a = a * (1 - k * .94) * (1 - min(1, max(0, u - 1.2) / .8))
                if u > 2.1: continue
            if getattr(it, 'fade', None): a = a * min(1, max(0, (t - it.t0) / it.fade))
            sl = c[it.y0:it.y0 + a.shape[0], it.x0:it.x0 + a.shape[1]]
            sl += (it.col - sl) * a[..., None]
        for f in self.dyn:
            w = getattr(f, 'win', None)
            if w and not (w()[0] <= t <= w()[1]): continue
            L = Image.new('L', (W, H)); d = ImageDraw.Draw(L)
            col = f(t, d)
            if col is None: continue
            bb = L.getbbox()
            if not bb: continue
            x0, y0, x1, y1 = bb; a = np.asarray(L.crop(bb), np.float32) / 255.
            a = chalk(a, x0, y0); sl = c[y0:y1, x0:x1]; sl += (np.array(COL.get(col, col), np.float32) - sl) * a[..., None]
        return c
