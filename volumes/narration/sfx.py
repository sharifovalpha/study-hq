"""Synthesised sound effects, placed from the same timing plan as the picture. build() -> mono 48 kHz track"""
import numpy as np
from scipy.signal import butter, sosfilt
from make import plan, anim_time, SCENES, WRITE
R = 48000; rng = np.random.default_rng(7)
db = lambda x, d: x / (np.sqrt((x ** 2).mean()) + 1e-9) * 10 ** (d / 20)
def band(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=R, output='sos'), x)
def tt(d): return np.arange(int(d * R)) / R
def whoosh(d, lvl=-36):
    d = max(d, .4); t = tt(d); n = rng.standard_normal(len(t)); u = np.sin(np.pi * t / d)
    return db((band(n, 180, 500) * (1 - .6 * u) + band(n, 500, 1400) * u) * u ** 1.5, lvl)
def pencil(d=WRITE, lvl=-41):
    t = tt(d); n = band(rng.standard_normal(len(t)), 1800, 5200); s = np.interp(t, np.arange(0, d + .1, .07), rng.uniform(.1, 1, len(np.arange(0, d + .1, .07))))
    return db(n * s * np.minimum(1, np.minimum(t / .04, (d - t) / .12)), lvl)
def chop(lvl=-30):
    t = tt(.22); return db(band(rng.standard_normal(len(t)), 900, 4000) * np.exp(-t * 70) + 1.2 * np.sin(2 * np.pi * (150 * t - 160 * t ** 2)) * np.exp(-t * 28), lvl)
def riffle(d, lvl=-38):
    x = np.zeros(int((d + .1) * R)); k = 26
    for i in range(k):
        s = int(d * (i / k) ** .8 * R); t = tt(.03); c = band(rng.standard_normal(len(t)), 1500, 5000) * np.exp(-t * 160) * rng.uniform(.6, 1); x[s:s + len(c)] += c[:len(x) - s]
    return db(x, lvl)
def tone(fs, d, lvl, dec=3.5):
    t = tt(d); x = np.zeros(len(t))
    for i, f in enumerate(fs):
        o = int(i * .07 * R); q = t[:len(t) - o]; x[o:] += (np.sin(2 * np.pi * f * q) + .25 * np.sin(4 * np.pi * f * q)) * np.exp(-dec * q) * np.minimum(1, q / .008)
    return db(x * np.minimum(1, (d - t) / .2), lvl)
chime = lambda: tone([523.25, 659.25, 783.99], 1.7, -34)
ping = lambda: tone([880], .8, -37, 6)
wrong = lambda: tone([196, 185], .7, -32, 5)
def pop(): t = tt(.16); return db(np.sin(2 * np.pi * (260 * t + 900 * t ** 2)) * np.exp(-t * 30), -33)
# animation source times: w whoosh(a, b), r riffle(a, b), c chop, p ping (slice lights up), o pop, x wrong
W3 = [('w', 4.2, 8.2), ('p', 8.6), ('c', 13.0), ('r', 14.4, 16.8), ('w', 17.0, 20.4)]
EV = {'B': [('c', 2.0), ('w', 4.0, 5.2), ('p', 5.0), ('w', 7.2, 8.2), ('r', 8.6, 10.6)],
      'C': [('w', 2.6, 6.6), ('p', 7.0), ('c', 11.0), ('r', 12.8, 15.0), ('w', 16.0, 19.4)],
      'S': [('w', 3.6, 7.6), ('p', 8.0), ('c', 12.0), ('r', 13.8, 16.0), ('w', 17.5, 20.9)], 'D1': W3, 'D2': W3,
      'D3': [('p', 3.4), ('w', 6.8, 9.8), ('x', 12.0)],
      'F': [('w', 3.6, 7.6), ('p', 8.0), ('o', 12.6), ('c', 16.0), ('w', 17.4, 21.0)],
      'G': [('w', 3.6, 7.6), ('p', 8.0), ('c', 14.0), ('w', 16.4, 20.0)],
      'H': [('w', 7.0, 10.5), ('p', 10.8), ('c', 13.0), ('w', 14.5, 16.0), ('w', 16.3, 17.8), ('w', 18.1, 19.6), ('w', 20.8, 24.2)],
      'E': [('w', 3.6, 5.8), ('w', 7.6, 11.2), ('p', 11.6), ('c', 15.6), ('r', 17.0, 19.0), ('w', 19.2, 22.6)]}
RESULT = {'A': [13], 'A2': [5], 'B': [2], 'C': [5], 'S': [8], 'D1': [6], 'D2': [2], 'F': [5, 7], 'G': [7], 'H': [6], 'E': [6]}
def build(verbose=False):
    out, T, log = np.zeros(int(sum(plan(s)[1] for s, _, _ in SCENES) * R) + R), 0.0, []
    def put(t, x, what):
        i = int((T + t) * R); out[i:i + len(x)] += x[:len(out) - i]; log.append((T + t, s, what))
    for s, m, beats in SCENES:
        pl, tot = plan(s); g = np.arange(0, tot, 1 / 60); at = np.array([anim_time(s, v) for v in g]) if 'anim' in m else None
        def when(v): i = int(np.searchsorted(at, v + .01)); assert i < len(g), (s, v); return g[i]
        for e in EV.get(s, []):
            a = when(e[1]); d = max(.4, when(e[2] - .05) - a) if len(e) > 2 else 0
            put(a, {'w': lambda: whoosh(d), 'r': lambda: riffle(d), 'c': chop, 'p': ping, 'o': pop, 'x': wrong}[e[0]](), e[0])
        lines = sorted((p[0] + f * p[1], i) for b, p in zip(beats, pl) for i, f in b.get('p', [])); prev = -9
        for t, i in lines:
            if t - prev > .3: put(t, pencil(), 'pencil')
            prev = t
            if i in RESULT.get(s, []): put(t + WRITE * .8, chime(), 'chime')
        if s == 'I':
            for v in (0, .95, 2.1): put(pl[0][0] + v, whoosh(.9), 'w')
            put(pl[1][0] + .1, chime(), 'chime')
        if s == 'O':
            for k, v in ((0, 1.6), (1, .3), (2, .3)): put(pl[k][0] + v, ping(), 'p')
            put(pl[3][0] + .3, chime(), 'chime')
        T += tot
    return (out, log)
