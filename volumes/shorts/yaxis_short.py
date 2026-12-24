"""Vertical 1080x1920 short: y = x² spun around the y-axis gives 8π. usage: yaxis_short.py still t1,t2 sheet.png | cone_short.py out.mp4 workdir
Lessons from the sphere short: animation starts straight after the hook, shorter, no separate end card (the handle sits over the final formula)."""
import sys, os, re, json, subprocess, multiprocessing as mp, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [ROOT + '/narration', ROOT + '/anim']
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage
import yaxis as cone
W, H, FPS, SR, SPEED, GAP = 1080, 1920, 30, 24000, 1.06, .28
BG = np.array([10, 16, 38.]); GOLD = np.array([255, 205, 110.]); WH = (244, 248, 255); WRITE = .9
def load(f, t0=0, t1=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atrim={t0}' + (f':{t1}' if t1 else '') + f',asetpts=PTS-STARTPTS,atempo={SPEED}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32)
A = ROOT + '/narration/audio/E_%02d.wav'
# name, (audio, from, to), animation stretch, [(source second, caption)], [(source second, page line)]
B = [('hook', (HERE + '/yaxis_hook.mp3', 0, None), (2.0, 2.7), [(0, 'Spin y = x²\naround the y axis,'), (3.4, 'up to a height of 4.'), (5.1, "What's the volume?")], []),
     ('e1', (A % 1, 0, None), (2.7, 7.3), [(0, "You don't need a new method."), (1.43, 'Just swap x and y.'), (3.32, 'Flip the picture\nover the diagonal,'), (5.17, 'and the y axis lies down,'), (7.05, 'right where the x axis\nused to be.')], []),
     ('e2', (A % 2, .2, None), None, [(.2, 'The curve now reads'), (1.36, 'x = √y')], [(1.4, 2)]),
     ('e3', (A % 3, 0, None), (7.5, 11.3), [(0, "And from here, it's\nthe old disk method."), (2.4, 'Spin it around.')], []),
     ('e4', (A % 4, 0, None), (11.5, 13.3), [(0, 'Take one slice.'), (1.38, 'Its radius is √y,'), (3.4, 'so its area is simply\nπ times y.')], [(1.6, 3)]),
     ('e5', (A % 5, 0, None), (15.5, 19.1), [(0, 'Integrate from 0 to 4.'), (1.73, "That's y²/2."), (3.42, 'And at 4, that is 8.')], [(0, 4), (1.8, 5)]),
     ('e6', (A % 6, 0, None), (19.1, 22.8), [(0, 'So the volume is'), (1.2, '')], [(.6, 6)])]
AU, T, AN, CAP, LT, t = {}, {}, [], [], {}, .1
for n, src, an, caps, lines in B:
    x = load(*src); d = len(x) / SR; AU[n] = x; t0 = src[1]; play = 0
    if an: span = an[1] - an[0]; play = min(max(d * .95, span / 1.35), span * 1.5); AN.append((t, play, *an))
    T[n] = t; f = lambda s: t + (s - t0) / SPEED
    CAP += [[f(s), None, c] for s, c in caps]; LT.update({i: f(s) for s, i in lines}); t += max(d, play) + GAP
LT[0] = LT[1] = -9
TOT = round((t + 1.5) * FPS) / FPS
for a, b in zip(CAP, CAP[1:] + [[TOT]]): a[1] = b[0]
CAP[0][0] = 0; CAP[-1][1] = T['e6'] + len(AU['e6']) / SR + .25
ez = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
def anim_t(t):
    c = AN[0][2]
    for s, play, a, b in AN:
        if t >= s - .05: c = a + (b - a) * min(1, max(0, (t - s + .05) / play))
    return c
IM = np.asarray(Image.open(ROOT + '/notes/ink/E_yaxis.png').convert('L')).astype(float); fr = np.clip((IM - 24) / 215, 0, 1)
GB = [(595, 315, 775, 410), (440, 1215, 550, 1300)]
BX = {1: (440, 130, 9999, 240), 2: (440, 240, 9999, 315), 3: (580, 315, 9999, 420)}; X0 = {0: 0, 1: 450, 2: 480, 3: 600, 4: 60, 5: 50, 6: 80}; X1 = {0: 1, 1: 600, 2: 670, 3: 780, 4: 720, 5: 590, 6: 550}
def line(cx, cy):
    for i, (a, b, c, d) in BX.items():
        if a <= cx < c and b <= cy < d: return i
    return 0 if cy < 845 else 5 if cx < 300 and 1030 < cy < 1205 else 4 if cy < 1065 else 5 if cy < 1205 else 6
ink = IM > 82; lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=2)); cen = ndimage.center_of_mass(ink, lab, range(1, n + 1))
ln, go = np.zeros(n + 1, int), np.zeros(n + 1, bool)
for j, (cy, cx) in enumerate(cen, 1): ln[j] = line(cx, cy); go[j] = any(a <= cx < c and b <= cy < d for a, b, c, d in GB)
_, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); nr = lab[iy, ix]; LN = ln[nr]
xx = np.mgrid[0:IM.shape[0], 0:IM.shape[1]][1]; LTA = np.vectorize(lambda i: LT[i])(LN); x0 = np.vectorize(X0.get)(LN); x1 = np.vectorize(X1.get)(LN)
TM = LTA + WRITE * np.clip((xx - x0) / np.maximum(x1 - x0, 1), 0, 1) * (LN > 0)
COL = np.where(go[nr][..., None], GOLD, np.array(WH, float))
def paste(c, alpha, col, box, k, X, Y, op=1., bold=0):
    if op <= 0: return
    a, b, e, d = box; sz = (round((e - a) * k), round((d - b) * k))
    al = np.asarray(Image.fromarray((alpha[b:d, a:e] * 255).astype(np.uint8)).resize(sz, Image.LANCZOS).filter(ImageFilter.MaxFilter(3) if bold else ImageFilter.BLUR if False else ImageFilter.MaxFilter(1))) / 255. * op
    co = np.asarray(Image.fromarray(col[b:d, a:e].astype(np.uint8)).resize(sz)).astype(float); v = c[Y:Y + sz[1], X:X + sz[0]]; v[:] = v * (1 - al[..., None]) + co * al[..., None]
def ink(t, sel): return np.clip((t - TM) / .1, 0, 1) * fr * sel
bold = lambda z: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', z)
SC, AX, AY, AR = .97, 74, 110, (50, 930)
def frame(t):
    c = np.tile(BG, (H, W, 1))
    a = np.asarray(cone.frame(anim_t(t)).convert('RGB').crop((0, AR[0], 960, AR[1])).resize((round(960 * SC), round((AR[1] - AR[0]) * SC)), Image.LANCZOS)).astype(float)
    c[AY:AY + a.shape[0], AX:AX + a.shape[1]] = a
    p1 = 1 - ez((t - LT[4] + .5) / .35); p2 = 1 - ez((t - LT[6] + .3) / .3); hk = 1
    paste(c, ink(t, LN == 0), COL, (0, 0, 780, 810), .6, 40, 1110, min(hk, p1), 1); paste(c, ink(t, (LN >= 1) & (LN <= 3)), COL, (440, 130, 790, 420), 1.3, 560, 1150, min(hk, p1))
    if t > LT[4] - .4: paste(c, ink(t, (LN == 4) | (LN == 5)), COL, (40, 880, 740, 1200), 1.4, 50, 1120, min(ez((t - LT[4] + .4) / .3), p2))
    if t > LT[6] - .2: paste(c, ink(t, LN == 6), COL, (80, 1205, 560, 1310), 2.0, 60, 1180)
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
    put(when(3.6), sfx.whoosh(when(5.8) - when(3.6))); put(when(7.6), sfx.whoosh(when(11.2) - when(7.6))); put(when(11.6), sfx.ping()); put(when(15.6), sfx.chop()); put(when(17.0), sfx.riffle(when(19.0) - when(17.0))); put(when(19.2), sfx.whoosh(when(22.6) - when(19.2)))
    put(LT[6] + WRITE * .8, sfx.chime())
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
