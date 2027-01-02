"""mix.py -> build/optics_ru.mp4 (+ .srt, youtube.txt). Run after render.py.
Voice (mastered to -15 LUFS) + quiet chalk scratching while the board is written + eraser whooshes + soft chimes on answer boxes + music bed."""
import os, re, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
import scenes
from narration import chapters
R = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); B = f'{HERE}/build'; SND = f'{HERE}/../volumes/narration/sounds'
rng = np.random.default_rng(11)
def run(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-y', *a], check=True, capture_output=True, text=True).stderr
def load(n, af=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SND}/{n}.mp3', *(['-af', af] if af else []), '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(float)
def peak_to(x, lvl):
    w = int(.3 * R); c = np.cumsum(np.r_[0, x ** 2]); p = np.sqrt((c[w:] - c[:-w]).max() / w) + 1e-9; return x * 10 ** (lvl / 20) / p
def band(x, a, b_): return sosfilt(butter(2, [a, b_], 'band', fs=R, output='sos'), x)

WH = load('whoosh'); CH = load('chime'); CH = CH[max(0, int(np.argmax(np.abs(CH) > .25 * np.abs(CH).max())) - int(.03 * R)):][:int(1.6 * R)]
CH[-int(.3 * R):] *= np.linspace(1, 0, int(.3 * R))
whoosh = peak_to(load('whoosh', 'atempo=0.8')[:int(1.4 * R)], -36); chime = peak_to(CH, -34)


def chalk_track(n, spans):
    """scratchy band-passed noise, gated into short 'strokes', only while something is being written"""
    act = np.zeros(n)
    for a, b_ in spans:
        i, j = int(a * R), min(n, int(b_ * R)); act[i:j] = 1
    if not act.any(): return act
    k = int(.04 * R); act = np.convolve(act, np.ones(k) / k, 'same')
    t = np.arange(n) / R; strokes = .55 + .45 * np.sin(2 * np.pi * 7.3 * t + 2 * np.sin(2 * np.pi * .9 * t)) ** 2
    nz = band(rng.standard_normal(n), 1800, 7000) * strokes * act
    rms = np.sqrt((nz[act > .5] ** 2).mean()) + 1e-9
    return nz / rms * 10 ** (-41 / 20)


def music(n, voice):
    m = load('music', 'highpass=f=60,equalizer=f=2200:t=q:w=0.8:g=-4,loudnorm=I=-24:TP=-6:LRA=6,aresample=48000'); on = np.where(np.abs(m) > 2e-3)[0]; m = m[on[0]:on[-1]]
    c = 5 * R; m = m[:len(m) - 2 * R]; out = np.zeros(n + len(m)); u = np.linspace(0, 1, c); m[:c] *= np.sin(u * np.pi / 2); m[-c:] *= np.cos(u * np.pi / 2); i = 0
    while i < n: out[i:i + len(m)] += m; i += len(m) - c
    out = out[:n]; h = R // 50; e = np.sqrt(np.add.reduceat(voice[:n] ** 2, np.arange(0, n, h)) / h); act = (e > .01).astype(float)
    g = np.interp(np.arange(n), np.arange(len(act)) * h, np.convolve(act, np.ones(45) / 45, 'same')); g = 10 ** ((-8 - 4 * g) / 20)
    g[:2 * R] *= np.linspace(0, 1, 2 * R); g[-5 * R:] *= np.linspace(1, 0, 5 * R); return out * g


# ---------- voice + effects, chapter by chapter
CHS = chapters(); voice, fx, starts, subs = [], [], [], []
T = 0.
for ci in range(len(scenes.SC)):
    c, sc = scenes.build(ci); v = c.audio(); n = len(v); f = np.zeros(n + 2 * R)
    spans = [(it.t0, min(it.t1, it.gone)) for it in sc.items if it.t1 - it.t0 > .25 and it.t0 < it.gone]
    # chalk scratching removed: it sounded like distracting typing
    for t in getattr(sc, 'clears', []):
        i = int(t * R); f[i:i + len(whoosh)] += whoosh[:len(f) - i]
    for it in sc.items:
        if getattr(it, 'sfx', None) == 'chime' and it.t0 < it.gone:
            i = int((it.t1 - .15) * R); f[i:i + len(chime)] += chime[:len(f) - i]
    voice.append(v); fx.append(f[:n]); starts.append((T, CHS[ci]['title']))
    # subtitles: one cue per sentence, timed from the aligned words
    for pi, p in enumerate(CHS[ci]['paras']):
        ws = [w for w in c.words if w[1] == pi]; split = lambda s: [x for x in re.split(r'(?<=[.?!…])\s+', s.strip()) if x]
        st, ss = split(p['text']), split(p['say'])
        if len(st) != len(ss): st = [p['text']]; ss = [p['say']]
        k = 0
        for a, s in zip(st, ss):
            m = len(s.split()); w0 = ws[min(k, len(ws) - 1)]; w1 = ws[min(k + m - 1, len(ws) - 1)]
            subs.append([T + c.v(w0[2]), T + c.v(w1[2]) + .5, a]); k += m
    T += c.dur
for i in range(len(subs) - 1): subs[i][1] = min(subs[i][1], subs[i + 1][0] - .05)
V = np.concatenate(voice); FX = np.concatenate(fx)
sf.write(f'{B}/voice.wav', V, R, subtype='FLOAT')
base = 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,'; ln = 'loudnorm=I=-15:TP=-1.5:LRA=9'
m = json.loads(re.search(r'\{[^{}]*\}\s*$', run('-i', f'{B}/voice.wav', '-af', base + ln + ':print_format=json', '-f', 'null', '-')).group())
ln += f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
run('-i', f'{B}/voice.wav', '-af', base + ln, '-ar', str(R), f'{B}/voice_master.wav')
vm, _ = sf.read(f'{B}/voice_master.wav'); vm = vm if vm.ndim == 1 else vm[:, 0]; n = min(len(vm), len(FX))
mix = vm[:n] + FX[:n] + music(n, vm[:n]); print('peak voice / mix', abs(vm).max().round(3), abs(mix).max().round(3))
sf.write(f'{B}/mix_raw.wav', mix, R, subtype='FLOAT'); run('-i', f'{B}/mix_raw.wav', '-af', 'alimiter=limit=0.8:level=false', f'{B}/mix.wav')
print(run('-i', f'{B}/mix.wav', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-').split('Summary:')[-1].strip().replace('\n', ' | ')[:200])

# ---------- picture + sound
open(f'{B}/list.txt', 'w').write(''.join(f"file '{B}/ch{ci:02d}.mp4'\n" for ci in range(len(scenes.SC))))
name = f'{B}/optics_ru'
run('-f', 'concat', '-safe', '0', '-i', f'{B}/list.txt', '-i', f'{B}/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', name + '.mp4')

# ---------- subtitles + YouTube text
ts = lambda t: '%02d:%02d:%02d,%03d' % (t // 3600, t // 60 % 60, t % 60, round(t * 1000) % 1000)
def wrap(x):
    if len(x) <= 46: return [x]
    k = min((i for i, ch in enumerate(x) if ch == ' '), key=lambda i: abs(i - len(x) / 2)); return [x[:k], x[k + 1:]]
out, n = [], 0
for a, b_, s in subs:
    parts = [s]
    while max(len(p) for p in parts) > 92:   # long sentence -> several cues split at a comma or space
        p = max(parts, key=len); i = parts.index(p); cm = [m.end() for m in re.finditer(r'[,:—] ', p) if 20 < m.end() < len(p) - 15]
        k = min(cm, key=lambda j: abs(j - len(p) / 2)) if cm else p.rfind(' ', 0, len(p) // 2 + 8) + 1; parts[i:i + 1] = [p[:k].strip(), p[k:].strip()]
    L = sum(len(p) for p in parts); t = a
    for p in parts:
        d = (b_ - a) * len(p) / L; n += 1; out.append(f'{n}\n{ts(t)} --> {ts(t + d - .03)}\n' + '\n'.join(wrap(p)) + '\n'); t += d
open(name + '.srt', 'w').write('\n'.join(out))
mmss = lambda t: f'{int(t // 60)}:{int(t % 60):02d}'
chap = '\n'.join(f'{mmss(0 if i == 0 else t)} {re.sub(r"^\d+\.\s*", "", re.sub(r"\s*\(.*\)$", "", s))}' for i, (t, s) in enumerate(starts))
open(f'{B}/youtube.txt', 'w').write(f"""НАЗВАНИЕ
Вся оптика первого курса за 16 минут: зеркала, Снелл, линзы, глаз, телескоп

ОПИСАНИЕ
Геометрическая оптика первого курса на одной доске: от закона отражения до телескопа. Всё держится на двух уравнениях — 1/f = 1/u + 1/v и M = −v/u — и правиле знаков «действительное — положительно». По дороге выводим закон Снелла из волновых фронтов и решаем задачи: зеркало для макияжа, стопка пластин, очки для близорукого, система из двух линз и диаметр Луны через телескоп.

Главы:
{chap}

#оптика #физика #линзы #законснелла #университет
""")
print('chapters:\n' + chap); print('length', round(T, 1), 's')
