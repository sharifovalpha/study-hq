# Russian captions: the script text (spoken math turned back into symbols), split into short
# cues and timed by aligning its words to the Whisper word timings → youtube/subs_ru.json/.srt
import json, re, difflib, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
words = json.load(open(root / 'data/words.json'))
text = (root / 'script_ru.txt').read_text()

# spoken symbols → written ones (applied to the caption text only, not to the alignment)
SYM = [(r'\bдва пи эр\b', '2πr'), (r'\bдва пи эф\b', '2πf'), (r'\bдва пи\b', '2π'), (r'\bэс\b', 's'), (r'\bвэ\b', 'v'),
       (r'\bэм\b', 'm'), (r'\bэр\b', 'r'), (r'\bэф\b', 'F'), (r'\bтета\b', 'θ'), (r'\bомега\b', 'ω'), (r'\bальфа\b', 'α'),
       (r'\bтау\b', 'τ'), (r'\bпэ\b', 'p'), (r'\bэль\b', 'L'), (r'\bаш\b', 'h'), (r'\bжэ\b', 'g'), (r'\bка\b', 'k'), (r'\bдэ\b', 'd'),
       (r'\bмю\b', 'μ'), (r'\bфи\b', 'φ'), (r'\bдельта\b', 'Δ')]
def pretty(s):
    for a, b in SYM: s = re.sub(a, b, s, flags=re.I)
    return s

norm = lambda w: re.sub(r'[^a-zа-я0-9]', '', w.lower().replace('ё', 'е'))
W = [(norm(w), a, b) for w, a, b in words if norm(w)]

# script → sentences → cues of at most ~80 characters (split at , ; — : when needed)
paras = [p.strip() for p in re.split(r'\n\s*\n', text) if p.strip() and not p.startswith('===')]
cues = []
for p in paras:
    for s in re.split(r'(?<=[.!?])\s+', p):
        parts, cur = [], ''
        for piece in re.split(r'(?<=[,;:—])\s+', s):
            if cur and len(cur) + 1 + len(piece) > 80: parts.append(cur); cur = piece
            else: cur = (cur + ' ' + piece).strip()
        if cur: parts.append(cur)
        # still too long: cut at a word boundary
        for x in parts:
            while len(x) > 95:
                k = x.rfind(' ', 0, 80); cues.append(x[:k]); x = x[k + 1:]
            cues.append(x)

# align script words to whisper words
S = [(ci, norm(w)) for ci, c in enumerate(cues) for w in c.split() if norm(w)]
sm = difflib.SequenceMatcher(None, [w for _, w in S], [w for w, _, _ in W], autojunk=False)
t = [None] * len(S)
for a, b, n in sm.get_matching_blocks():
    for k in range(n): t[a + k] = (W[b + k][1], W[b + k][2])
# interpolate unmatched words between their matched neighbours
known = [i for i, x in enumerate(t) if x]
for i in range(len(S)):
    if t[i]: continue
    lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
    if lo is None: t[i] = t[hi]; continue
    if hi is None: t[i] = t[lo]; continue
    f = (i - lo) / (hi - lo); x = t[lo][1] + f * (t[hi][0] - t[lo][1]); t[i] = (x, x)
out = []
for ci, c in enumerate(cues):
    idx = [i for i, (cj, _) in enumerate(S) if cj == ci]
    out.append({'a': t[idx[0]][0], 'b': t[idx[-1]][1], 'ru': pretty(c)})
for i, c in enumerate(out):  # hold each cue until the next starts (max +0.8 s), at least 1 s
    nxt = out[i + 1]['a'] if i + 1 < len(out) else c['b'] + 1
    c['b'] = max(c['a'] + 1.0, min(nxt - 0.05, c['b'] + 0.8))
json.dump(out, open(root / 'youtube/subs_ru.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), 'cues;', sum(1 for x in t if x) , 'words timed; matched', sum(n for *_, n in sm.get_matching_blocks()), 'of', len(S))
