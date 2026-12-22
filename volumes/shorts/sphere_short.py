"""Vertical 1080x1920 short: where 4/3 πr³ comes from. usage: sphere_short.py still t1,t2 prefix | sphere_short.py out.mp4 workdir
Reuses the narration of scene S (+ hook_end.mp3), anim/sphere.py and the handwritten sphere page."""
import sys, os, re, json, subprocess, multiprocessing as mp, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [ROOT + '/narration', ROOT + '/anim']
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage
import sphere
W, H, FPS, SR, SPEED, GAP = 1080, 1920, 30, 24000, 1.06, .32
BG = np.array([10, 16, 38.]); GOLD = np.array([255, 205, 110.]); WH = (244, 248, 255); WRITE = .9
def load(f, t0=0, t1=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atrim={t0}' + (f':{t1}' if t1 else '') + f',asetpts=PTS-STARTPTS,atempo={SPEED}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32)
A = ROOT + '/narration/audio/S_%02d.wav'
# name, audio, animation stretch, [(source second, caption)], [(source second, page line)]
B = [('hook', (HERE + '/hook_end.mp3', 0, 4.1), (17.4, 20.9), [(0, 'Everyone memorises\nthis formula.'), (2.4, 'But where does it\nactually come from?')], []),
     ('s0', (A % 0, 2.68, None), (0, 1.6), [(2.68, 'Start with a circle\nof radius r,'), (4.7, 'and take its\nupper half.')], []),
     ('s1', (A % 1, 0, None), (1.6, 2.6), [(0, 'Pick any point on it.'), (1.6, 'By Pythagoras,'), (2.6, 'x² + y² = r²'), (5.4, 'So y² = r² − x²')], [(2.7, 1), (5.5, 2), (7.2, 3)]),
     ('s2', (A % 2, 0, None), (3.2, 7.9), [(0, 'Now spin the half circle\naround the x axis,'), (2.9, 'and we get a sphere.')], []),
     ('s3', (A % 3, 0, None), (7.9, 10.0), [(0, 'Each slice is a circle\nwith radius y.'), (3.15, 'So its area is πy²,'), (5.62, 'which is π(r² − x²)')], []),
     ('s4', (A % 4, 0, None), (11.9, 13.7), [(0, 'Add up the slices,\nfrom −r to r.'), (2.95, 'The left half is the same\nas the right half,'), (5.2, 'so go from 0 to r,\nand double it.')], [(.3, 4)]),
     ('s5', (A % 5, 0, None), (13.7, 16.1), [(0, 'Integrate, and we get'), (1.15, 'r²x − x³/3')], [(.2, 5)]),
     ('s6', (A % 6, 0, None), None, [(0, 'At x = r, we have r³.'), (2.5, 'And r³, minus\na third of r³,'), (5.05, 'leaves two thirds of r³.')], [(.3, 6)]),
     ('s7', (A % 7, 0, None), (17.4, 21.2), [(0, 'Times 2π,\nand there it is.'), (2.2, '')], [(.1, 7), (2.0, 8), (4.3, 9)]),
     ('end', (HERE + '/hook_end.mp3', 4.5, None), None, [(4.5, 'Want cones, washers,\nand any axis too?'), (7.55, "It's all in\nthe full video.")], [])]
AU, T, AN, CAP, LT, t = {}, {}, [], [], {}, .12
for n, src, an, caps, lines in B:
    x = load(*src); d = len(x) / SR; AU[n] = x; t0 = src[1]; play = 0
    if n == 'end': t += .45                                          # let "Boom!" land
    if an: span = an[1] - an[0]; play = min(max(d * .95, span / 1.35), span * 1.5); AN.append((t, play, *an))
    T[n] = t; f = lambda s: t + (s - t0) / SPEED
    CAP += [[f(s), None, c] for s, c in caps]; LT.update({i: f(s) for s, i in lines}); slot = max(d, play)
    if n == 's7': CAP.append([f(4.3), None, ''])
    t += slot + GAP
TOT = round((t + .7) * FPS) / FPS
for a, b in zip(CAP, CAP[1:] + [[TOT]]): a[1] = b[0]
CAP[0][0] = 0
ez = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
def anim_t(t):
    c = AN[0][2]
    for s, play, a, b in AN:
        if t >= s - .05: c = a + (b - a) * min(1, max(0, (t - s + .05) / play))
    return c
# ---- handwriting: every ink blob gets the time it is written
IM = np.asarray(Image.open(ROOT + '/notes/ink/S_sphere_algebra.png').convert('L')).astype(float); fr = np.clip((IM - 24) / 215, 0, 1)
BOX = {1: (0, 0, 896, 72), 2: (0, 72, 896, 129), 3: (0, 129, 896, 212), 4: (0, 212, 896, 368), 5: (0, 368, 896, 520), 6: (0, 520, 896, 675), 7: (0, 675, 896, 829), 8: (0, 829, 548, 1061), 9: (548, 829, 896, 1061)}
ink = IM > 82; lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=2)); cen = ndimage.center_of_mass(ink, lab, range(1, n + 1)); ct = np.zeros(n + 1); x0 = np.zeros(n + 1); wd = np.ones(n + 1); go = np.zeros(n + 1, bool); ln = np.zeros(n + 1, int)
R_X = {1: (30, 250), 2: (30, 295), 3: (30, 300), 4: (20, 690), 5: (20, 880), 6: (20, 870), 7: (20, 470), 8: (290, 545), 9: (560, 770)}
for j, (cy, cx) in enumerate(cen, 1):
    i = next((i for i, (a, b, c, d) in BOX.items() if a <= cx < c and b <= cy < d), 9); ln[j] = i; ct[j] = LT[i]; x0[j] = R_X[i][0]; wd[j] = R_X[i][1] - R_X[i][0]; go[j] = i == 8 and cx > 280 or i == 9
_, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); nr = lab[iy, ix]
TM = ct[nr] + WRITE * np.clip((np.mgrid[0:IM.shape[0], 0:IM.shape[1]][1] - x0[nr]) / wd[nr], 0, 1); COL = np.where(go[nr][..., None], GOLD, np.array(WH, float)); LN = ln[nr]
def ink_layer(t, sel): a = np.clip((t - TM) / .1, 0, 1) * fr * sel; return a
def paste(c, alpha, col, box, k, X, Y, y_clip=None, op=1.):
    a, b, e, d = box; sz = (round((e - a) * k), round((d - b) * k))
    al = np.asarray(Image.fromarray((alpha[b:d, a:e] * 255).astype(np.uint8)).resize(sz, Image.LANCZOS)) / 255. * op
    co = np.asarray(Image.fromarray(col[b:d, a:e].astype(np.uint8)).resize(sz)).astype(float)
    y0, y1 = (y_clip or (0, H)); s = max(0, y0 - Y); e2 = min(sz[1], y1 - Y)
    if e2 <= s: return
    al = al[s:e2].copy()
    if y_clip and s > 0: r = min(50, len(al)); al[:r] *= np.linspace(0, 1, r)[:, None]
    v = c[Y + s:Y + e2, X:X + sz[0]]; v[:] = v * (1 - al[..., None]) + co[s:e2] * al[..., None]
WY0, WY1 = 1130, 1560; K = .99; TOPB = 215
BOT = {4: 375, 5: 530, 6: 668, 7: 795, 8: 975, 9: 1061}
def scroll(t):
    y = TOPB; vis = (WY1 - WY0) / K
    for i in range(4, 8):
        if t > LT[i] - .35: y += (max(TOPB, BOT[i] - vis) - y) * ez((t - LT[i] + .35) / .45)
    return y
bold = lambda z: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', z); ital = lambda z: ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-BoldItalic.ttf', z)
def text(ov, items):
    d = ImageDraw.Draw(ov)
    for s, xy, f, col in items: d.multiline_text(xy, s, font=f, fill=col, anchor='mm', align='center', spacing=14)
CLIPS = None
def clips():
    global CLIPS
    if CLIPS is None:
        CLIPS = []
        for nm, a in (('cone', 15.8), ('washer_general', 17.0)):
            r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', '4', '-i', f'{ROOT}/anim/{nm}.mp4', '-vf', 'crop=960:960:0:100,scale=520:520:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout; CLIPS.append(np.frombuffer(r, np.uint8).reshape(-1, 520, 520, 3))
    return CLIPS
S = .86; AX, AY = 125, 175; ROWS = (140, 1040)
def frame(t):
    c = np.tile(BG, (H, W, 1)); e = ez((t - T['end'] + .3) / .4); t0 = T['s0'] - .3; hk = 1 - ez((t - t0) / .25)
    if e < 1:
        a = np.asarray(sphere.frame(anim_t(t if hk == 0 else min(t, T['s0'] - .06))).convert('RGB').crop((0, ROWS[0], 960, ROWS[1])).resize((round(960 * S), round((ROWS[1] - ROWS[0]) * S)), Image.LANCZOS)).astype(float)
        op = (hk if hk > 0 else ez((t - T['s0'] + .05) / .3)) * (1 - e); c[AY:AY + a.shape[0], AX:AX + a.shape[1]] = BG + (a - BG) * op
    if e > 0:
        for i, cl in enumerate(clips()): c[270:790, 15 + 530 * i:535 + 530 * i] = BG + np.clip(cl[min(len(cl) - 1, max(0, int((t - T['end'] + .3) * 26)))].astype(float) - cl[0][500, 260] - 2, 0, 255) * e
    if hk > 0:                                                         # hook: your own formula, big and gold
        paste(c, fr, np.tile(GOLD, IM.shape + (1,)), (285, 862, 545, 968), 3.3, 110, 1150, op=hk)
    elif e < 1:
        f3 = 1 - ez((t - LT[4] + .5) / .35)
        if f3 > 0 and t > LT[1]: paste(c, ink_layer(t, LN < 4), COL, (0, 0, 320, 230), 1.85, 250, 1130, op=f3)
        big = ez((t - LT[8] + .3) / .3)
        if t > LT[8] - .1:                                             # payoff: the answer, as big as in the hook
            a = ink_layer(t, LN >= 8); paste(c, a, COL, (285, 862, 545, 968), 3.3, 110, 1090, op=1 - e); paste(c, a, COL, (555, 880, 775, 1058), 1.3, 610, 1395, op=1 - e)
        if LT[4] - .4 < t < LT[8]: y = scroll(t); paste(c, ink_layer(t, LN >= 4), COL, (0, TOPB, 896, 1061), K, 70, int(round(WY0 - (y - TOPB) * K)), (WY0, WY1 + 10), 1 - big)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for s, z, x in CAP:
        if s <= t < z and x:
            p = 1 if s == 0 else .92 + .08 * ez((t - s) / .12); text(ov, [(x, (W // 2, 1035), bold(round((62 if '\n' in x else 72) * p)), WH + (255,))])
    if e > 0: text(ov, [('Volumes of Revolution', (W // 2, 1230), ital(92), (255, 205, 110, int(255 * e))), ('from first principles', (W // 2, 1325), ital(56), WH + (int(255 * e),)), ('Full video on YouTube', (W // 2, 1430), bold(42), WH + (int(255 * e),)), ('@sharifov_alpha', (W // 2, 1505), bold(60), (110, 215, 255, int(255 * e)))])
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
    g = np.arange(0, TOT, 1 / 60); at = np.array([anim_t(u) if u >= T['s0'] else -1 for u in g]); when = lambda s: g[int(np.searchsorted(at, s + .01))]
    def put(t, y): i = max(0, int(t * R)); y = y[:len(fx) - i]; fx[i:i + len(y)] += y
    put(0, sfx.whoosh(1.2)); put(when(3.6), sfx.whoosh(when(7.55) - when(3.6))); put(when(8), sfx.ping()); put(when(12), sfx.chop()); put(when(13.8), sfx.riffle(when(15.95) - when(13.8))); put(when(17.5), sfx.whoosh(when(20.8) - when(17.5)))
    put(LT[8] + WRITE * .8, sfx.chime()); put(T['end'] - .3, sfx.whoosh(.9))
    sf.write(f'{wd}/r.wav', v + fx + sfx.music(len(v) / R, v), R, subtype='FLOAT'); run('-i', f'{wd}/r.wav', '-af', 'alimiter=limit=0.74:level=false', f'{wd}/mix.wav')

if __name__ == '__main__':
    print('length', TOT, {k: round(v, 2) for k, v in T.items()})
    if sys.argv[1] == 'still':
        ims = [Image.fromarray(frame(float(v))).resize((432, 768), Image.LANCZOS) for v in sys.argv[2].split(',')]; n = len(ims); sh = Image.new('RGB', (442 * ((n + 1) // 2), 1546), 'white')
        for i, m in enumerate(ims): sh.paste(m, (i % ((n + 1) // 2) * 442, i // ((n + 1) // 2) * 778))
        sh.save(sys.argv[3])
    else:
        out, wd = sys.argv[1:3]; audio(wd)
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', f'{wd}/mix.wav', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out], stdin=subprocess.PIPE)
        with mp.get_context('fork').Pool(4) as p:
            for b in p.imap(_f, range(round(TOT * FPS)), chunksize=4): ff.stdin.write(b)
        ff.stdin.close(); assert ff.wait() == 0
