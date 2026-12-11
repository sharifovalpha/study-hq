# subs_ru.json (timed cues) + ru_fix.py + uz_src.py + en_src.py → subs_ru.srt, subs_uz.srt (2021 reform Latin), subs_en.srt
import json, re, sys
from pathlib import Path
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from ru_fix import RU
from uz_src import UZ
from en_src import EN

def reform(s):
    # today's Latin → 2021 reform letters: oʻ→ō, gʻ→ḡ, sh→ş, ch→ç; the remaining apostrophe is the tutuq ʼ
    for a, b in [("O'", 'Ō'), ("o'", 'ō'), ("G'", 'Ḡ'), ("g'", 'ḡ'), ('SH', 'Ş'), ('Sh', 'Ş'), ('sh', 'ş'), ('CH', 'Ç'), ('Ch', 'Ç'), ('ch', 'ç')]:
        s = s.replace(a, b)
    return s.replace("'", 'ʼ')

cues = json.load(open(here / 'subs_ru.json'))
assert len(UZ) == len(cues) == len(EN), (len(UZ), len(EN), len(cues))
ts = lambda x: f'{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)) % 1000:03d}'
def wrap(s, n=42):  # at most two lines, broken near the middle
    if len(s) <= n: return s
    mid = len(s) // 2; k = min((i for i, ch in enumerate(s) if ch == ' '), key=lambda i: abs(i - mid))
    return s[:k] + '\n' + s[k + 1:]
for lang, text in [('ru', [RU.get(i, c['ru']) for i, c in enumerate(cues)]), ('uz', [reform(u) for u in UZ]), ('en', EN)]:
    srt = '\n'.join(f"{i + 1}\n{ts(c['a'])} --> {ts(c['b'])}\n{wrap(t)}\n" for i, (c, t) in enumerate(zip(cues, text)))
    (here / f'subs_{lang}.srt').write_text(srt, encoding='utf-8')
    print(lang, len(text), 'cues')
