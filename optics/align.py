"""Word timings for each narration chapter: Russian zipformer ASR (sherpa-onnx) + alignment to the script words.
usage: align.py MODEL_DIR  -> audio/timing.json   (and prints words the ASR heard differently, to spot TTS slips)"""
import sys, os, json, re, difflib, subprocess, numpy as np
import sherpa_onnx
from narration import chapters, HERE

M = sys.argv[1]
rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=f'{M}/encoder.int8.onnx', decoder=f'{M}/decoder.onnx', joiner=f'{M}/joiner.int8.onnx', tokens=f'{M}/tokens.txt',
    num_threads=4, decoding_method='greedy_search')
R = 16000
norm = lambda w: re.sub(r'[^а-яё0-9]', '', w.lower().replace('ё', 'е'))


def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32)


def pieces(x, maxlen=18.):
    """cut at quiet points so each piece is <= maxlen s"""
    e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); q = e < .01
    cuts, s = [0], 0
    while len(x) - s > maxlen * R:
        lo, hi = s + int(8 * R), s + int(maxlen * R); seg = q[lo:hi]
        i = lo + (np.nonzero(seg)[0][len(np.nonzero(seg)[0]) // 2] if seg.any() else hi - lo)
        # prefer the longest run of silence in the window
        runs = np.flatnonzero(np.diff(np.r_[0, seg.astype(int), 0]))
        if len(runs) >= 2:
            st, en = runs[::2], runs[1::2]; k = np.argmax(en - st); i = lo + (st[k] + en[k]) // 2
        cuts.append(i); s = i
    cuts.append(len(x)); return cuts


out = {}
for ci, c in enumerate(chapters()):
    x = load(f'{HERE}/audio/ch{ci:02d}.mp3'); cuts = pieces(x)
    heard = []   # (word, start)
    for a, b in zip(cuts[:-1], cuts[1:]):
        s = rec.create_stream(); s.accept_waveform(R, x[a:b]); rec.decode_stream(s); r = s.result
        w, t0 = '', None
        for tok, ts in zip(r.tokens, r.timestamps):
            if tok.startswith(' ') or tok.startswith('▁'):
                if w: heard.append((w, t0))
                w, t0 = tok[1:], a / R + ts
            else: w += tok
        if w: heard.append((w, t0))
    # script words (spoken form) with paragraph index
    sw = []
    for pi, p in enumerate(c['paras']):
        for w in p['say'].split():
            if norm(w): sw.append((norm(w), pi))
    hw = [norm(w) for w, _ in heard]
    sm = difflib.SequenceMatcher(None, [w for w, _ in sw], hw, autojunk=False)
    times = [None] * len(sw); bad = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal':
            for k in range(i2 - i1): times[i1 + k] = heard[j1 + k][1]
        else:
            bad.append((' '.join(w for w, _ in sw[i1:i2]), ' '.join(hw[j1:j2])))
            if j2 > j1:
                for k in range(i2 - i1): times[i1 + k] = heard[j1 + min(k, j2 - j1 - 1)][1]
    # fill gaps by interpolation
    idx = [i for i, t in enumerate(times) if t is not None]
    times = list(np.interp(range(len(times)), idx, [times[i] for i in idx]))
    out[ci] = {'dur': len(x) / R, 'words': [[w, p, round(t, 3)] for (w, p), t in zip(sw, times)]}
    ratio = sm.ratio()
    print(f'ch{ci:02d} {len(x) / R:6.1f}s match {ratio:.3f}', '; '.join(f'[{a}]→[{b}]' for a, b in bad if len(a) + len(b) > 0)[:900])
json.dump(out, open(f'{HERE}/audio/timing.json', 'w'), ensure_ascii=False)
