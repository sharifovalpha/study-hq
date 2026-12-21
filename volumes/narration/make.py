"""Build the narrated video scene by scene. usage: make.py plan | make.py still SCENE t out.png | make.py SCENE outdir
Left half: the animation, time-warped so each stretch plays while its sentence is spoken (rendered, not slowed video).
Right half: the handwritten page, each line written at the moment it is mentioned."""
import sys, os, json, math, subprocess, importlib, multiprocessing as mp, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [HERE, ROOT + '/anim']
from script import SCENES
FPS, W, H, SR = 30, 1920, 1080, 24000; BG = np.array([10, 16, 38], np.uint8); bgf = BG.astype(float)
DUR = json.load(open(HERE + '/audio/durations.json')); LEAD, GAP, TAIL = 0.6, 0.45, 1.1; WRITE = 1.1
SC = {s: (m, b) for s, m, b in SCENES}

def plan(sc):
    """-> [(start, audio_len, slot_len, anim_play_len)], total length"""
    t, out = LEAD, []
    for i, b in enumerate(SC[sc][1]):
        au = DUR[f'{sc}_{i:02d}']; play = 0
        if 'a' in b:
            span = b['a'][1] - b['a'][0]; play = min(max(au * .95, span / 1.25), span * 1.5)
        slot = max(au, play); out.append((t, au, slot, play)); t += slot + GAP
    n = math.ceil((t - GAP + TAIL) * FPS); return out, n / FPS

def anim_time(sc, t):
    cur = 0.0
    for b, (s, au, slot, play) in zip(SC[sc][1], plan(sc)[0]):
        if 'a' in b and t >= s - .15:
            a0, a1 = b['a']; cur = a0 + (a1 - a0) * min(1, max(0, (t - s + .15) / play))
    return cur

class Page:
    def __init__(self, sc, w):
        m, beats = SC[sc]; P = f'{ROOT}/notes/'; pl = plan(sc)[0]; self.w = w
        seg = [[float(v) for v in l.split()] for l in open(P + m['page'] + '.segs') if l.strip() and l[0] != '#']
        times = [1e9] * len(seg)
        for b, (s, au, *_ ) in zip(beats, pl):
            for i, f in b.get('p', []): times[i] = s + f * au
        assert max(times) < 1e8, (sc, times)
        self.times = times
        im = Image.open(P + f"ink/{m['page']}.png").convert('RGB'); k = min((w - 80) / im.width, (H - 40) / im.height)
        im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS); p = np.asarray(im).astype(float)
        seg = [[v * k for v in s] for s in seg]; self.o = ((w - im.width) // 2, (H - im.height) // 2)
        ink = p.mean(2) - bgf.mean() > 60; lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=2)); c = ndimage.center_of_mass(ink, lab, range(1, n + 1))
        ct, x0s, x1s = np.full(n + 1, 1e9), np.zeros(n + 1), np.ones(n + 1)
        for j, (cy, cx) in enumerate(c, 1):
            hit = [i for i, (a, b_, d, e) in enumerate(seg) if a <= cx < d and b_ <= cy < e]
            i = hit[0] if hit else int(np.argmin([max(a - cx, 0, cx - d) + max(b_ - cy, 0, cy - e) for a, b_, d, e in seg]))
            ct[j], x0s[j], x1s[j] = times[i], seg[i][0], min(seg[i][2], im.width)
        _, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); near = lab[iy, ix]
        gb = [[float(v) * k for v in l.split()] for l in open(P + m['page'] + '.gold') if l.strip() and l[0] != '#']
        g = np.array([False] + [any(a <= cx < d and b_ <= cy < e for a, b_, d, e in gb) for cy, cx in c])[near]
        fr = np.clip((p.mean(2) - bgf.mean()) / (245 - bgf.mean()), 0, 1)
        self.p = np.where(g[..., None], bgf + (np.array([255, 205, 110.]) - bgf) * fr[..., None], p)
        self.tm = ct[near] + WRITE * np.clip((np.mgrid[0:im.height, 0:im.width][1] - x0s[near]) / np.maximum(x1s[near] - x0s[near], 1), 0, 1)
        self.last = None
    def at(self, t):
        moving = any(s - .1 <= t <= s + WRITE + .3 for s in self.times); key = sum(t > s for s in self.times)
        if moving or self.last is None or key != self.key:
            self.key = key
            f = np.tile(BG, (H, self.w, 1)); a = np.clip((t - self.tm) / .12, 0, 1)[..., None]
            f[self.o[1]:self.o[1] + self.p.shape[0], self.o[0]:self.o[0] + self.p.shape[1]] = (bgf + (self.p - bgf) * a).astype(np.uint8); self.last = f
        return self.last

def load_anim(sc):
    m = SC[sc][0]; av = sys.argv; sys.argv = ['x'] + (['--general'] if m.get('general') else [])
    mod = importlib.import_module(m['anim']); sys.argv = av; return mod
MOD = None
def _r(t): return np.asarray(MOD.frame(t).convert('RGB')).tobytes()

# ---- opening and closing cards: three finished solids turning, with text
def ft(z, it=True): return ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-%s.ttf' % ('Italic' if it else 'Regular'), z)
GOLD, WH, CY = (255, 205, 110), (240, 246, 255), (110, 215, 255)
CARD = [('cone', 15.8, 19.8, 0), ('sphere', 17.4, 21.2, 0), ('washer_general', 17.0, 20.8, 0)]
def grab(name, t0, t1, x):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(t1 - t0), '-i', f'{ROOT}/anim/{name}.mp4', '-vf', f'crop=960:960:{x}:100,scale=640:640:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 640, 640, 3)
def card(sc):
    clips = [grab(*c) for c in CARD]; pl, tot = plan(sc); b = [p[0] for p in pl]
    ez = lambda t, s, d=.7: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - s) / d)))
    show = [b[0], b[0] + .95, b[0] + 2.1] if sc == 'I' else [.2, .2, .2]
    if sc == 'I': txt = [(b[1], 'Volumes of Revolution', 960, 900, 92, GOLD), (b[1] + .9, 'from first principles', 960, 990, 50, WH)]
    else: txt = [(b[0] + 1.6, 'V = ∫ A(x) dx', 960, 92, 84, GOLD), (b[1] + .3, 'disk:   A = πR²', 640, 850, 58, WH),
                 (b[2] + .3, 'washer:   A = π(R² − r²)', 1500, 850, 58, WH), (b[3] + .3, 'radius = distance to the spin line', 960, 970, 64, GOLD)]
    dy = 140 if sc == 'I' else 170
    def f(t):
        c = np.tile(bgf, (H, W, 1))
        for i, cl in enumerate(clips):
            a = ez(t, show[i]);  n = len(cl)
            if a > 0:
                u = .5 - .5 * math.cos(2 * math.pi * (t - show[i]) / 11); c[dy:dy + 640, 640 * i:640 * i + 640] = bgf + (cl[int(u * (n - 1))].astype(float) - cl[0][630, 630]) * a
        im = Image.fromarray(c.clip(0, 255).astype(np.uint8)); ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        for s, x, cx, cy, z, col in txt:
            a = ez(t, s)
            if a > 0: d.text((cx, cy + 14 * (1 - a)), x, font=ft(z), fill=col + (int(255 * a),), anchor='mm')
        return np.asarray(Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB'))
    return f, tot

def build(sc, only=None):
    global MOD
    m = SC[sc][0]; _, tot = plan(sc); N = round(tot * FPS); ts = [k / FPS for k in range(N)] if only is None else only
    if 'page' not in m:
        f, _ = card(sc); yield from (f(t) for t in ts); return
    pg = Page(sc, 960 if 'anim' in m else W)
    if 'anim' not in m: yield from (pg.at(t) for t in ts); return
    MOD = load_anim(sc); at = [round(anim_time(sc, t), 4) for t in ts]; uniq = [a for i, a in enumerate(at) if i == 0 or a != at[i - 1]]
    with mp.get_context('fork').Pool(4) as pool:
        it = pool.imap(_r, uniq, chunksize=2); prev = None
        for t, a in zip(ts, at):
            if a != prev: left = np.frombuffer(next(it), np.uint8).reshape(H, 960, 3); prev = a
            yield np.concatenate([left, pg.at(t)], 1)

if __name__ == '__main__':
    if sys.argv[1] == 'plan':
        T = fr = 0
        for sc, m, beats in SCENES:
            pl, tot = plan(sc); at = [anim_time(sc, k / FPS) for k in range(round(tot * FPS))] if 'anim' in m else []; u = len(set(at)); fr += u; T += tot
            print(sc, round(tot, 1), 'unique frames', u, 'speeds', [round((b['a'][1] - b['a'][0]) / p[3], 2) for b, p in zip(beats, pl) if 'a' in b], 'silent wait', [round(p[2] - p[1], 1) for p in pl if p[2] - p[1] > .6])
        print('total', round(T, 1), 'frames', fr)
    elif sys.argv[1] == 'still':
        for i, a in enumerate(build(sys.argv[2], [float(v) for v in sys.argv[3].split(',')])): Image.fromarray(a).resize((960, 540)).save(f'{sys.argv[4]}_{i}.png')
    else:
        sc, od = sys.argv[1:3]; pl, tot = plan(sc); N = round(tot * FPS); x = np.zeros(round(tot * SR), np.float32)
        for i, p in enumerate(pl):
            a, sr = sf.read(f'{HERE}/audio/{sc}_{i:02d}.wav', dtype='float32'); assert sr == SR; s = int(p[0] * SR); x[s:s + len(a)] += a
        sf.write(f'{od}/{sc}.wav', x, SR)
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', f'{od}/{sc}.part.mp4'], stdin=subprocess.PIPE)
        for k, a in enumerate(build(sc)):
            e = min(1, k / 12, (N - 1 - k) / 12)                    # dip to the navy background between scenes
            ff.stdin.write((a if e >= 1 else (bgf + (a - bgf) * e).astype(np.uint8)).tobytes())
        ff.stdin.close(); assert ff.wait() == 0; os.replace(f'{od}/{sc}.part.mp4', f'{od}/{sc}.mp4'); print(sc, 'done', N, flush=True)
