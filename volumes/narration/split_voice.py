"""Cut one spoken recording per scene into one file per beat. usage: split_voice.py takes_dir model_dir [SCENE ...]
Every phrase between pauses is transcribed (sherpa-onnx whisper), then phrases are grouped so the text matches the script."""
import sys, os, json, re, glob, subprocess, difflib, numpy as np, soundfile as sf, sherpa_onnx
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); from script import SCENES
td, md = sys.argv[1:3]; only = sys.argv[3:]; SR = 24000; H = 240; d = glob.glob(md + '/asr/*/')[0]
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d + 'base.en-encoder.int8.onnx', decoder=d + 'base.en-decoder.int8.onnx', tokens=d + 'base.en-tokens.txt', num_threads=1)
def hear(y): s = rec.create_stream(); s.accept_waveform(SR, y); rec.decode_stream(s); return s.result.text.strip()
NUM = {'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'eight': '8', 'half': '1/2', 'third': '3', 'equals': '=', 'minus': '-', 'plus': '+', 'over': '/', 'squared': '^2', 'cubed': '^3', 'π': 'pi', '²': '^2', '³': '^3', 'hole': 'whole'}
def norm(t): t = t.lower(); t = re.sub(r'\w+|[π²³]', lambda m: NUM.get(m.group(), m.group()), t); return re.sub(r'[^a-z0-9=+/^-]', '', t)
f = here + '/audio/durations.json'; durs = json.load(open(f))
for sc, _, beats in SCENES:
    if (only and sc not in only) or not os.path.exists(f'{td}/{sc}.mp3'): continue
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{td}/{sc}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy(); n = len(x) // H; e = 20 * np.log10(np.sqrt((x[:n * H].reshape(n, H) ** 2).mean(1)) + 1e-6)
    q = e < np.percentile(e, 95) - 30; on = np.where(~q)[0]; a, b = on[0], on[-1] + 1; gaps, i = [], a
    while i < b:
        j = i
        while j < b and q[j]: j += 1
        if j - i >= 14: gaps.append((i, j))
        i = max(j, i + 1)
    st = [a] + [g[1] for g in gaps]; en = [g[0] for g in gaps] + [b]; M = len(st); K = len(beats)
    cut = lambda i, j: x[max(0, st[i] * H - int(.06 * SR)):en[j] * H + int(.14 * SR)].copy()
    want = [norm(t['say'].replace('{', '').replace('}', '')) for t in beats]; cum = np.cumsum([0] + [len(w) for w in want]) / sum(map(len, want)); tl = lambda v: (v - a) / (b - a)
    heard = [norm(hear(cut(i, i))) for i in range(M)]
    def score(k, i, j):
        if abs(tl(st[i]) - cum[k]) > .16 or abs(tl(en[j]) - cum[k + 1]) > .16: return -9
        g = gaps[j][1] - gaps[j][0] if j < len(gaps) else 40
        return difflib.SequenceMatcher(None, want[k], ''.join(heard[i:j + 1]), autojunk=False).ratio() + min(g, 40) / 1500
    B = {(0, 0): (0, None)}
    for k in range(K):
        for (kk, i), (v, _) in [t for t in B.items() if t[0][0] == k]:
            for j in range(i, M):
                s = score(k, i, j)
                if s > .3 and v + s > B.get((k + 1, j + 1), (-1, 0))[0]: B[k + 1, j + 1] = (v + s, i)
    path, j = [], M
    for k in range(K, 0, -1): i = B[k, j][1]; path.append((i, j - 1)); j = i
    for k, (i, j) in enumerate(path[::-1]):
        y = cut(i, j); r = int(.012 * SR); y[:r] *= np.linspace(0, 1, r); y[-r * 3:] *= np.linspace(1, 0, r * 3)
        sf.write(f'{here}/audio/{sc}_{k:02d}.wav', y, SR); durs[f'{sc}_{k:02d}'] = len(y) / SR
        t = hear(y); print(f'{sc}{k} [{len(y) / SR:.1f}] {difflib.SequenceMatcher(None, want[k], norm(t), autojunk=False).ratio():.2f}', t, flush=True)
durs = {f'{s}_{k:02d}': sf.info(f'{here}/audio/{s}_{k:02d}.wav').duration for s, _, bb in SCENES for k in range(len(bb))}
json.dump(durs, open(f, 'w'), indent=1)
