"""Narration: split SCRIPT_ru.md into chapters/paragraphs; make the text Nikolay speaks (Latin letters → Russian names)."""
import re, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
SAY = {'M_A': 'эм а', 'c·t': 'цэ тэ', 'v·t': 'вэ тэ', 'f': 'эф', 'u': 'у', 'v': 'вэ', 'M': 'эм', 'R': 'эр', 'n': 'эн', 'P': 'пэ',
       'D': 'дэ', 'l': 'эль', 't': 'тэ', 'c': 'цэ', 'C': 'цэ', 'F': 'эф', 'L': 'эль', 'α': 'альфа', 'β': 'бэта'}
def spoken(s):
    s = s.replace('⭐ ', '')
    for k in ('M_A', 'c·t', 'v·t'): s = s.replace(k, SAY[k])
    s = re.sub(r'(?<![A-Za-zА-Яа-яё])([A-Za-zαβ])(?![A-Za-zА-Яа-яё])', lambda m: SAY.get(m.group(1), m.group(1)), s)
    s = s.replace('тета c', 'тета цэ').replace('эф = эр/2', 'эф равно эр пополам').replace('эн sin θ', 'эн синус тета')
    return s
def chapters():
    out, ch = [], None
    for l in open(HERE + '/SCRIPT_ru.md').read().split('\n'):
        if l.startswith('## '): ch = {'title': l[3:], 'paras': []}; out.append(ch); continue
        if ch is None or not l.strip() or l.startswith('[ДОСКА') or l.startswith('---'): continue
        ch['paras'].append({'text': l.replace('⭐ ', ''), 'say': spoken(l)})
    return out
if __name__ == '__main__':
    C = chapters()
    for i, c in enumerate(C):
        print(f'## {i} {c["title"]}  ({sum(len(p["say"]) + 1 for p in c["paras"])} chars)')
        for p in c['paras']: print('  ', p['say'])
    print(sum(len(p['say']) + 1 for c in C for p in c['paras']))
