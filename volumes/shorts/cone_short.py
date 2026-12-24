"""Vertical 1080x1920 short: why the cone formula has 1/3. usage: cone_short.py still t1,t2 sheet.png | cone_short.py out.mp4 workdir
Lessons from the sphere short: animation starts straight after the hook, shorter, no separate end card (the handle sits over the final formula)."""
import sys, os, re, json, subprocess, multiprocessing as mp, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [ROOT + '/narration', ROOT + '/anim']
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage
import cone
W, H, FPS, SR, SPEED, GAP = 1080, 1920, 30, 24000, 1.06, .28
BG = np.array([10, 16, 38.]); GOLD = np.array([255, 205, 110.]); WH = (244, 248, 255); WRITE = .9
def load(f, t0=0, t1=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atrim={t0}' + (f':{t1}' if t1 else '') + f',asetpts=PTS-STARTPTS,atempo={SPEED}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32)
A = ROOT + '/narration/audio/C_%02d.wav'
# name, (audio, from, to), animation stretch, [(source second, caption)], [(source second, page line)]
B = [('hook', (HERE + '/cone_hook.mp3', 0, None), (16.0, 19.4), [(0, 'Why is there a ⅓\nin the cone formula?')], []),
     ('c0', (A % 0, 2.3, None), (1.0, 2.5), [(2.3, 'Take a straight line,\nand the triangle under it.')], []),
     ('c1', (A % 1, 0, None), (2.5, 6.9), [(0, 'Spin it around the x axis,'), (1.62, 'and it sweeps out a cone.')], []),
     ('c2', (A % 2, 0, None), (6.9, 8.9), [(0, 'Every slice of this cone\nis a circle,'), (2.07, 'and its radius is just y,'), (3.9, 'the height of the line.'), (5.07, 'So the area of one slice\nis πy².')], []),
     ('c3', (A % 3, 0, None), None, [(0, 'But we need y\nin terms of x.'), (2.24, 'Look at the cone\nfrom the side.'), (4.0, 'These two triangles\nare similar,'), (5.66, 'so x/h = y/r')], [(2.1, 0), (6.0, 1)]),
     ('c4', (A % 4, 0, None), None, [(0, 'That means y = xr/h')], [(.6, 2)]),
     ('c5', (A % 5, 0, None), (10.9, 12.8), [(0, 'Now we add up all the disks,\nfrom 0 to h.'), (3.2, 'The volume is π times\nthe integral of y² dx.')], [(2.9, 3)]),
     ('c6', (A % 6, 0, None), (12.8, 15.2), [(0, 'Integrate x²,'), (1.23, 'substitute h,'), (2.4, 'and things cancel nicely.')], [(.4, 4)]),
     ('c7', (A % 7, 0, None), (15.8, 19.9), [(0, 'We get'), (2.73, 'The cone formula from school,'), (4.46, 'and now you know\nwhere it comes from.')], [(.25, 5)])]
AU, T, AN, CAP, LT, t = {}, {}, [], [], {}, .1
for n, src, an, caps, lines in B:
    x = load(*src); d = len(x) / SR; AU[n] = x; t0 = src[1]; play = 0
    if an: span = an[1] - an[0]; play = min(max(d * .95, span / 1.35), span * 1.5); AN.append((t, play, *an))
    T[n] = t; f = lambda s: t + (s - t0) / SPEED
    CAP += [[f(s), None, c] for s, c in caps]; LT.update({i: f(s) for s, i in lines}); t += max(d, play) + GAP
TOT = round((t + 1.1) * FPS) / FPS
for a, b in zip(CAP, CAP[1:] + [[TOT]]): a[1] = b[0]
CAP[0][0] = 0; CAP[-1][1] = T['c7'] + len(AU['c7']) / SR + .2
ez = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
def anim_t(t):
    c = AN[0][2]
    for s, play, a, b in AN:
        if t >= s - .05: c = a + (b - a) * min(1, max(0, (t - s + .05) / play))
    return c
IM = np.asarray(Image.open(ROOT + '/notes/ink/C_cone_full.png').convert('L')).astype(float); fr = np.clip((IM - 24) / 215, 0, 1)
ROWS = [0, 434, 609, 744, 919, 1042, 9999]; GB = [(730, 929, 880, 999), (170, 1054, 470, 1154)]
ink = IM > 82; lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=2)); cen = ndimage.center_of_mass(ink, lab, range(1, n + 1))
ct, ln, go = np.zeros(n + 1), np.zeros(n + 1, int), np.zeros(n + 1, bool)
for j, (cy, cx) in enumerate(cen, 1):
    i = max(k for k in range(6) if cy >= ROWS[k]); ln[j] = i; ct[j] = LT[i] if i else LT[0] + (cx - 190) / 520 * 1.3 - WRITE * .5; go[j] = any(a <= cx < c and b <= cy < d for a, b, c, d in GB)
_, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); nr = lab[iy, ix]; LN = ln[nr]
X0 = {0: 190, 1: 120, 2: 140, 3: 30, 4: 30, 5: 30}; X1 = {0: 710, 1: 350, 2: 320, 3: 720, 4: 870, 5: 470}
xx = np.mgrid[0:IM.shape[0], 0:IM.shape[1]][1]; TM = ct[nr] + WRITE * np.clip((xx - np.vectorize(X0.get)(LN)) / (np.vectorize(X1.get)(LN) - np.vectorize(X0.get)(LN)), 0, 1)
COL = np.where(go[nr][..., None], GOLD, np.array(WH, float))
def paste(c, alpha, col, box, k, X, Y, op=1., bold=0):
    if op <= 0: return
    a, b, e, d = box; sz = (round((e - a) * k), round((d - b) * k))
    al = np.asarray(Image.fromarray((alpha[b:d, a:e] * 255).astype(np.uint8)).resize(sz, Image.LANCZOS).filter(ImageFilter.MaxFilter(3) if bold else ImageFilter.BLUR if False else ImageFilter.MaxFilter(1))) / 255. * op
    co = np.asarray(Image.fromarray(col[b:d, a:e].astype(np.uint8)).resize(sz)).astype(float); v = c[Y:Y + sz[1], X:X + sz[0]]; v[:] = v * (1 - al[..., None]) + co * al[..., None]
def ink(t, sel): return np.clip((t - TM) / .1, 0, 1) * fr * sel
bold = lambda z: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', z)
SC, AX, AY, AR = 1.08, 21, 150, (200, 940)
def frame(t):
    c = np.tile(BG, (H, W, 1)); hk = 1 - ez((t - T['c0'] + .3) / .25); ta = t if hk == 0 else min(t, T['c0'] - .06)
    a = np.asarray(cone.frame(anim_t(ta)).convert('RGB').crop((0, AR[0], 960, AR[1])).resize((round(960 * SC), round((AR[1] - AR[0]) * SC)), Image.LANCZOS)).astype(float)
    op = hk if hk > 0 else ez((t - T['c0'] + .05) / .3); c[AY:AY + a.shape[0], AX:AX + a.shape[1]] = BG + (a - BG) * op
    if hk > 0: paste(c, fr, np.tile(GOLD, IM.shape + (1,)), (170, 1050, 470, 1156), 3.0, 90, 1180, hk)   # your own V = ⅓πr²h
    else:
        p1 = 1 - ez((t - LT[3] + .5) / .35); p2 = 1 - ez((t - LT[5] + .3) / .3)
        if t > LT[0] - 1: paste(c, ink(t, LN == 0), COL, (180, 0, 720, 400), 1.0, 10, 1130, p1, 1); paste(c, ink(t, (LN == 1) | (LN == 2)), COL, (110, 450, 360, 760), 1.25, 640, 1130, p1)
        if t > LT[3] - .4: paste(c, ink(t, (LN == 3) | (LN == 4)), COL, (20, 744, 880, 1042), 1.17, 25, 1150, min(ez((t - LT[3] + .4) / .3), p2))
        if t > LT[5] - .2: paste(c, ink(t, LN == 5), COL, (170, 1050, 470, 1156), 3.0, 90, 1150)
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
    g = np.arange(0, TOT, 1 / 60); at = np.array([anim_t(u) if u >= T['c0'] else -1 for u in g]); when = lambda s: g[int(np.searchsorted(at, s + .01))]
    def put(t, y): i = max(0, int(t * R)); y = y[:len(fx) - i]; fx[i:i + len(y)] += y
    put(0, sfx.whoosh(1.2)); put(when(2.6), sfx.whoosh(when(6.55) - when(2.6))); put(when(7.0), sfx.ping()); put(when(11.0), sfx.chop()); put(when(12.8), sfx.riffle(when(14.95) - when(12.8))); put(when(16.0), sfx.whoosh(when(19.3) - when(16.0)))
    put(LT[5] + WRITE * .8, sfx.chime())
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
