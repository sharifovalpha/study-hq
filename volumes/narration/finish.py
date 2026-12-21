"""Join rendered scenes, master the voice, write mp3 + subtitles + YouTube text. usage: finish.py scene_dir out_dir"""
import sys, os, re, json, subprocess
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make import plan, SCENES, SR, DUR
sd, od = sys.argv[1:3]; os.makedirs(od, exist_ok=True); name = f'{od}/volumes_of_revolution_en'
def run(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-y', *a], check=True, capture_output=True, text=True).stderr

audio = np.concatenate([sf.read(f'{sd}/{s}.wav', dtype='float32')[0] for s, _, _ in SCENES]); sf.write(f'{sd}/all.wav', audio, SR)
base = 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,'
ln = 'loudnorm=I=-15:TP=-1.5:LRA=9'
m = json.loads(re.search(r'\{[^{}]*\}\s*$', run('-i', f'{sd}/all.wav', '-af', base + ln + ':print_format=json', '-f', 'null', '-')).group())
ln += f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
run('-i', f'{sd}/all.wav', '-af', base + ln, '-ar', '48000', f'{sd}/master.wav')
run('-i', f'{sd}/master.wav', '-c:a', 'libmp3lame', '-b:a', '192k', name + '_narration.mp3')
import sfx
v, sr = sf.read(f'{sd}/master.wav'); v = v if v.ndim == 1 else v[:, 0]; assert sr == sfx.R
fx = sfx.build()[0]; k = np.zeros(len(v)); k[:min(len(v), len(fx))] = fx[:len(v)]; mix = v + k + sfx.music(len(v) / sr, v); print('peak voice / mix', abs(v).max().round(3), abs(mix).max().round(3))
sf.write(f'{sd}/mix_raw.wav', mix, sr, subtype='FLOAT'); run('-i', f'{sd}/mix_raw.wav', '-af', 'alimiter=limit=0.74:level=false', f'{sd}/mix.wav')
open(f'{sd}/list.txt', 'w').write(''.join(f"file '{os.path.abspath(sd)}/{s}.mp4'\n" for s, _, _ in SCENES))
run('-f', 'concat', '-safe', '0', '-i', f'{sd}/list.txt', '-i', f'{sd}/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-bsf:v', 'h264_metadata=matrix_coefficients=6:colour_primaries=1:transfer_characteristics=1', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', name + '.mp4')

# ---- subtitles: written maths instead of spoken maths
SUB = [(r'\{([aA])\}', r'\1'), (r'\bd x\b', 'dx'), (r'x to the fourth', 'x⁴'), (r'\b([xyrRaf]|[Bb]ig R|little r|y one|y two|f of x|g of x|f|g) squared', r'\1²'), (r'\b([xra]) cubed', r'\1³'),
       (r'\by one(?![A-Za-z])', 'y₁'), (r'\by two(?![A-Za-z])', 'y₂'), (r'\b[Bb]ig R(?![A-Za-z])', 'R'), (r'\b[Ll]ittle r(?![A-Za-z])', 'r'), (r'\b([fgA]) of x', r'\1(x)'), (r'y equals m x plus b', 'y = mx + b'), (r'\b(x|y|R|[fg]\(x\)) equals ', r'\1 = '),
       (r'four thirds pi r³', '4/3 πr³'), (r'one third pi r² h', '⅓πr²h'), (r'one half a h', '½ah'), (r'twenty eight pi over fifteen', '28π/15'), (r'thirteen pi over fifteen', '13π/15'), (r'eight pi over fifteen', '8π/15'),
       (r'two pi over fifteen', '2π/15'), (r'eight pi', '8π'), (r'= minus one\.', '= −1.'), (r'= x² plus one', '= x² + 1'), (r'= one, minus x²', '= 1 − x²'), (r'y = one\b', 'y = 1'), (r'the square root of y', '√y')]
def written(t):
    for a, b in SUB: t = re.sub(a, b, t, flags=re.I if 'pi' in a or 'half' in a else 0)
    t = re.sub(r'\b[Pp]i\b', 'π', t); t = re.sub(r'π ([yrR][₁₂]?²)', r'π\1', t)
    return t.replace('π, r²', 'πr²')
ts = lambda t: '%02d:%02d:%02d,%03d' % (t // 3600, t // 60 % 60, t % 60, round(t * 1000) % 1000)
srt, chap, T, n = [], [], 0.0, 0
for s, meta, beats in SCENES:
    pl, tot = plan(s); chap.append((T, meta['title']))
    for b, p in zip(beats, pl):
        spoken = re.findall(r'.+?(?:[.?!](?=\s|$)|$)\s*', b['say']); L = []
        for u in spoken:                                         # cut long sentences at a comma, then at spaces
            while len(u) > 84:
                c = [i.end() for i in re.finditer(r', ', u) if 25 < i.end() < len(u) - 15]; mid = len(u) / 2
                k = min(c, key=lambda i: abs(i - mid)) if c else u.rfind(' ', 0, int(mid) + 8) + 1
                L.append(u[:k]); u = u[k:]
            L.append(u)
        J = []
        for u in L:                                              # glue very short pieces to the previous one
            if J and len(J[-1]) + len(u) < 60 and (len(u) < 22 or len(J[-1]) < 22): J[-1] += u
            else: J.append(u)
        # split the spoken time by length, pauses count extra
        w = [len(u) + 6 * len(re.findall(r'[.?!]', u)) + 3 * u.count(',') for u in J]; t = T + p[0]
        for u, k in zip(J, w):
            d = p[1] * k / sum(w); n += 1; x = written(u).strip(); x = x[0].upper() + x[1:] if u is J[0] and x[0] not in 'xyfgr' else x
            if len(x) > 44:
                k2 = min((i for i, ch in enumerate(x) if ch == ' '), key=lambda i: abs(i - len(x) / 2)); x = x[:k2] + '\n' + x[k2 + 1:]
            srt.append(f'{n}\n{ts(t)} --> {ts(t + d - .03)}\n{x}\n'); t += d
    T += tot
open(name + '.srt', 'w').write('\n'.join(srt))
open(f'{od}/youtube.txt', 'w').write("""TITLE
Volumes of Revolution from First Principles (Disks, Washers, Any Axis)

DESCRIPTION
Why is the volume of a cone ⅓πr²h? Why do we square the radius in the washer formula? And what changes when the solid spins around y = −1, y = 1 or the y-axis instead of the x-axis?

This video builds volumes of revolution from the very beginning: area as a sum of thin strips, then volume as a sum of thin slices. No formulas to memorise. Handwritten notes on the right, 3D animation on the left.

CHAPTERS
""" + '\n'.join('%d:%02d %s' % (t // 60, t % 60, x) for t, x in chap) + """

Results in the video:
• Cone: V = ⅓πr²h
• Sphere: V = 4/3 πr³
• Between y = x and y = x², around the x-axis: 2π/15
• y = x² around y = −1: 28π/15 (13π/15 with the hole)
• y = x² around y = 1: 8π/15
• y = x² around the y-axis, up to y = 4: 8π

The narration is an AI voice. The handwriting, the explanation and the idea are mine.

#calculus #volumesofrevolution #integration

TAGS
volumes of revolution, volume of revolution, washer method, disk method, disc method, calculus, integration, solids of revolution, calculus 2, a level maths, further maths, foundation year, volume of a cone proof, volume of a sphere proof, rotate around y=-1, rotate around y axis, calculus animation
""")
print('length', round(T, 2), 'audio', round(len(audio) / SR, 2), 'cues', n); print('\n'.join('%d:%02d %s' % (t // 60, t % 60, x) for t, x in chap))
