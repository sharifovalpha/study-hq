"""subs_ru.srt and subs_uz.srt from subs_src.py on the English timing. Uzbek: letters of the law signed 21 Oct 2026 (ö ğ ş ç)."""
import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); from subs_src import RU_UZ
def new_uz(s):
    for a, b in [("O'", 'Ö'), ("o'", 'ö'), ("G'", 'Ğ'), ("g'", 'ğ'), ('SH', 'Ş'), ('Sh', 'Ş'), ('sh', 'ş'), ('CH', 'Ç'), ('Ch', 'Ç'), ('ch', 'ç')]: s = s.replace(a, b)
    return s.replace("'", 'ʼ')
def wrap(s, n=42):
    if len(s) <= n: return s
    k = min((i for i, c in enumerate(s) if c == ' ' and s[i + 1] not in '=−+·' and s[i - 1] not in '=−+·'), key=lambda i: abs(i - len(s) / 2)); return s[:k] + '\n' + s[k + 1:]
if __name__ == '__main__':
    en = [c.split('\n') for c in open('volumes_of_revolution_en.srt').read().strip().split('\n\n')]; L = [l.split('|') for l in RU_UZ.split('\n')]
    assert len(en) == len(L) and all(len(l) == 2 for l in L), (len(en), len(L))
    sec = lambda t: int(t[:2]) * 3600 + int(t[3:5]) * 60 + float(t[6:].replace(',', '.'))
    for j, lang in enumerate(('ru', 'uz')):
        T = [new_uz(l[1]) if j else l[0] for l in L]
        open(f'volumes_of_revolution_{lang}.srt', 'w').write('\n'.join(f'{c[0]}\n{c[1]}\n{wrap(t)}\n' for c, t in zip(en, T)))
        r = []
        for c, t in zip(en, T): a, b = map(sec, c[1].split(' --> ')); r.append((round(len(t) / (b - a), 1), c[0], t))
        print(lang, len(T), 'longest line', max(len(x) for t in T for x in wrap(t).split('\n')), 'fast cues (>21 chars/s):', [x for x in sorted(r, reverse=True) if x[0] > 21])
