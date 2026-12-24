"""Vertical 1080x1920 short: spinning around any line y = k. usage: k_short.py still t1,t2 sheet.png | cone_short.py out.mp4 workdir
Lessons from the sphere short: animation starts straight after the hook, shorter, no separate end card (the handle sits over the final formula)."""
import sys, os, re, json, subprocess, multiprocessing as mp, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [ROOT + '/narration', ROOT + '/anim']
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage
_av = sys.argv; sys.argv = ['x']; import axis_general as cone; sys.argv = _av
W, H, FPS, SR, SPEED, GAP = 1080, 1920, 30, 24000, 1.06, .28
BG = np.array([10, 16, 38.]); GOLD = np.array([255, 205, 110.]); WH = (244, 248, 255); WRITE = .9
def load(f, t0=0, t1=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atrim={t0}' + (f':{t1}' if t1 else '') + f',asetpts=PTS-STARTPTS,atempo={SPEED}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32)
A = ROOT + '/narration/audio/H_%02d.wav'
# name, (audio, from, to), animation stretch, [(source second, caption)], [(source second, page line)]
B = [('hook', (HERE + '/k_hook.mp3', 0, None), (13.0, 14.1), [(0, 'Spinning around y = k\ninstead of the x axis?'), (3.7, 'You only need one idea.')], [(3.75, 0)]),
     ('h0', (A % 0, 3.19, None), (0, 3.5), [(3.19, 'The radius is the distance\nfrom the spin line.'), (5.92, "Let's call that line y = k.")], []),
     ('h1', (A % 1, 0, None), (3.7, 5.5), [(0, 'Big R is the distance\nto the far edge,'), (2.55, 'f(x) − k'), (4.24, 'Little r is the distance\nto the near edge,'), (6.65, 'g(x) − k')], [(2.6, 3), (6.7, 4)]),
     ('h2', (A % 2, 0, None), (6.3, 12.3), [(0, 'Spin the region\naround that line.'), (2.36, 'Every slice is\na washer again,'), (4.01, 'with area π,'), (4.6, 'times R² − r².')], [(4.6, 5)]),
     ('h3', (A % 3, 0, 1.8), None, [(0, 'And this is\nthe general formula.')], [(.1, 6)]),
     ('h4', (A % 4, 0, None), (14.4, 16.1), [(0, 'Now watch what happens\nwhen the line moves.'), (2.57, 'Slide it down,'), (3.58, 'and both radii grow.')], []),
     ('h5', (A % 5, 0, None), (16.2, 17.9), [(0, 'Slide it up,\ntowards the region,'), (2.1, 'and the hole\nalmost closes.')], []),
     ('h6', (A % 6, 0, None), (18.0, 20.5), [(0, 'And when k is zero,'), (1.39, 'the line lands\non the x axis,'), (3.26, "and we're back to the\nwasher formula we started with.")], []),
     ('h7', (A % 7, 0, None), (20.7, 24.4), [(0, 'It was a special case\nall along.')], [])]
AU, T, AN, CAP, LT, t = {}, {}, [], [], {}, .1
for n, src, an, caps, lines in B:
    x = load(*src); d = len(x) / SR; AU[n] = x; t0 = src[1]; play = 0
    if an: span = an[1] - an[0]; play = min(max(d * .95, span / 1.35), span * 1.5); AN.append((t, play, *an))
    T[n] = t; f = lambda s: t + (s - t0) / SPEED
    CAP += [[f(s), None, c] for s, c in caps]; LT.update({i: f(s) for s, i in lines}); t += max(d, play) + GAP
LT[2] = -9
TOT = round((t + 1.5) * FPS) / FPS
for a, b in zip(CAP, CAP[1:] + [[TOT]]): a[1] = b[0]
CAP[0][0] = 0; CAP[-1][1] = T['h7'] + len(AU['h7']) / SR + .25
ez = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
def anim_t(t):
    c = AN[0][2]
    for s, play, a, b in AN:
        if t >= s - .05: c = a + (b - a) * min(1, max(0, (t - s + .05) / play))
    return c
IM = np.asarray(Image.open(ROOT + '/notes/ink/H_general.png').convert('L')).astype(float); fr = np.clip((IM - 24) / 215, 0, 1)
GB = [(160, 40, 1120, 100), (570, 1055, 1195, 1240)]; ROWS = [0, 112, 190, 740, 845, 960, 1045, 9999]
X0 = {0: 160, 1: 160, 2: 0, 3: 580, 4: 600, 5: 70, 6: 60}; X1 = {0: 1110, 1: 1190, 2: 1, 3: 820, 4: 840, 5: 440, 6: 1190}
ink = IM > 82; lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=2)); cen = ndimage.center_of_mass(ink, lab, range(1, n + 1))
ln, go = np.zeros(n + 1, int), np.zeros(n + 1, bool)
for j, (cy, cx) in enumerate(cen, 1): ln[j] = max(k for k in range(7) if cy >= ROWS[k]); go[j] = any(a <= cx < c and b <= cy < d for a, b, c, d in GB)
_, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); nr = lab[iy, ix]; LN = ln[nr]
LT.setdefault(1, 1e9); xx = np.mgrid[0:IM.shape[0], 0:IM.shape[1]][1]; LTA = np.vectorize(lambda i: LT[i])(LN); x0 = np.vectorize(X0.get)(LN); x1 = np.vectorize(X1.get)(LN)
TM = LTA + WRITE * np.clip((xx - x0) / np.maximum(x1 - x0, 1), 0, 1) * (LN != 2)
COL = np.where(go[nr][..., None], GOLD, np.array(WH, float))
def paste(c, alpha, col, box, k, X, Y, op=1., bold=0):
    if op <= 0: return
    a, b, e, d = box; sz = (round((e - a) * k), round((d - b) * k))
    al = np.asarray(Image.fromarray((alpha[b:d, a:e] * 255).astype(np.uint8)).resize(sz, Image.LANCZOS).filter(ImageFilter.MaxFilter(3) if bold else ImageFilter.BLUR if False else ImageFilter.MaxFilter(1))) / 255. * op
    co = np.asarray(Image.fromarray(col[b:d, a:e].astype(np.uint8)).resize(sz)).astype(float); v = c[Y:Y + sz[1], X:X + sz[0]]; v[:] = v * (1 - al[..., None]) + co * al[..., None]
def ink(t, sel): return np.clip((t - TM) / .1, 0, 1) * fr * sel
bold = lambda z: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', z)
SC, AX, AY, AR = 1.1, 12, 150, (290, 940)
def frame(t):
    c = np.tile(BG, (H, W, 1))
    a = np.asarray(cone.frame(anim_t(t)).convert('RGB').crop((0, AR[0], 960, AR[1])).resize((round(960 * SC), round((AR[1] - AR[0]) * SC)), Image.LANCZOS)).astype(float)
    c[AY:AY + a.shape[0], AX:AX + a.shape[1]] = a[:, :W - AX]
    p1 = 1 - ez((t - LT[5] + .5) / .35); RX = xx > 560
    paste(c, ink(t, LN == 0), COL, (150, 30, 1130, 105), 1.0, 50, 1120, p1)
    paste(c, ink(t, LN == 2), COL, (20, 190, 960, 740), .6, 14, 1190, p1, 1)
    paste(c, ink(t, ((LN == 3) | (LN == 4)) & RX), COL, (570, 750, 850, 960), 1.45, 590, 1250, p1)
    if t > LT[5] - .4:
        q = ez((t - LT[5] + .4) / .3); paste(c, ink(t, LN == 5), COL, (60, 985, 445, 1060), 1.6, 232, 1130, q)
        paste(c, ink(t, LN == 6), COL, (55, 1050, 1200, 1245), .88, 36, 1290, q)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for s, z, x in CAP:
        if s <= t < z and x: p = 1 if s == 0 else .92 + .08 * ez((t - s) / .12); d.multiline_text((W // 2, 1040), x, font=bold(round((62 if '\n' in x else 72) * p)), fill=WH + (255,), anchor='mm', align='center', spacing=14)
    e = ez((t - CAP[-1][1] + .1) / .35)
    if e > 0: d.text((W // 2, 1490), 'Full video on my channel', font=bold(42), fill=WH + (int(255 * e),), anchor='mm'); d.text((W // 2, 1560), '@sharifov_alpha', font=bold(60), fill=(110, 215, 255, int(255 * e)), anchor='mm')
    return np.asarray(Image.alpha_composite(Image.fromarray(c.clip(0, 255).astype(np.uint8)).convert('RGBA'), ov).convert('RGB'))
def _f(k): return frame(k / FPS).tobytes()
def audio(wd):
    import sfx; R = sfx.R; x = np.zeros(int(TOT * SR), np.float32)
    for n, a in AU.items(): i = int(T[n] * SR); a = a.copy(); q = 240; a[:q] *= np.linspace(0, 1, q); a[-q:] *= np.linspace(1, 0, q); x[i:i + len(a)] += a[:len(x) - i]
    sf.write(f'{wd}/v.wav', x, SR); run = lambda *a: subprocess.run(['ffmpeg', '-hide_banner', '-y', *a], check=True, capture_output=True, text=True).stderr
    base = 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,'; l = 'loudnorm=I=-15:TP=-1.5:LRA=9'
    m = json.loads(re.search(r'\{[^{}]*\}\s*$', run('-i', f'{wd}/v.wav', '-af', base + l + ':print_format=json', '-f', 'null', '-')).group())
    l += f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    run('-i', f'{wd}/v.wav', '-af', base + l, '-ar', str(R), f'{wd}/m.wav'); v = sf.read(f'{wd}/m.wav')[0]; v = v if v.ndim == 1 else v[:, 0]; fx = np.zeros(len(v))
    g = np.arange(0, TOT, 1 / 60); at = np.array([anim_t(u) for u in g]); when = lambda s: g[int(np.searchsorted(at, s + .01))]
    def put(t, y): i = max(0, int(t * R)); y = y[:len(fx) - i]; fx[i:i + len(y)] += y
    put(0, sfx.whoosh(1.0)); put(when(7.0), sfx.whoosh(when(10.5) - when(7.0))); put(when(10.8), sfx.ping()); put(when(13.0), sfx.chop()); put(when(14.5), sfx.whoosh(1.5)); put(when(16.3), sfx.whoosh(1.5)); put(when(18.1), sfx.whoosh(1.5)); put(when(20.8), sfx.whoosh(when(24.2) - when(20.8)))
    put(LT[0] + WRITE * .8, sfx.chime()); put(LT[6] + WRITE * .9, sfx.chime())
    sf.write(f'{wd}/r.wav', v + fx + sfx.music(len(v) / R, v), R, subtype='FLOAT'); run('-i', f'{wd}/r.wav', '-af', 'alimiter=limit=0.74:level=false', f'{wd}/mix.wav')
if __name__ == '__main__':
    print('length', TOT, {k: round(v, 2) for k, v in T.items()}, {k: round(v, 2) for k, v in LT.items()})
    if sys.argv[1] == 'still':
        ims = [Image.fromarray(frame(float(v))).resize((360, 640), Image.LANCZOS) for v in sys.argv[2].split(',')]; n = len(ims); k = (n + 1) // 2; sh = Image.new('RGB', (370 * k, 1290), 'white')
        for i, m in enumerate(ims): sh.paste(m, (i % k * 370, i // k * 650))
        sh.save(sys.argv[3])
    else:
        out, wd = sys.argv[1:3]; audio(wd)
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', f'{wd}/mix.wav', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out], stdin=subprocess.PIPE)
        with mp.get_context('fork').Pool(4) as p:
            for b in p.imap(_f, range(round(TOT * FPS)), chunksize=4): ff.stdin.write(b)
        ff.stdin.close(); assert ff.wait() == 0
