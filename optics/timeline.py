"""Timeline: cuts each chapter's narration into paragraphs (at the quiet spot before each one), adds holds so the
board has time, and answers 'when is this phrase said?' in video-local chapter time.

Chap(ci, holds={para_index: extra_seconds_before_it}, lead=..., tail=...)
  .t('phrase')            start of the first occurrence of the phrase (spoken form, e.g. 'эн один синус')
  .t('phrase', after=x)   first occurrence starting after video time x
  .p(i)                   start of paragraph i
  .dur                    chapter length in the video
  .audio()                mono float array at 48 kHz
"""
import os, re, json, subprocess, numpy as np
from narration import chapters, HERE

R = 48000
TIM = json.load(open(HERE + '/audio/timing.json'))
CH = chapters()
norm = lambda w: re.sub(r'[^а-яё0-9]', '', w.lower().replace('ё', 'е'))
_cache = {}


def load(ci):
    if ci not in _cache:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{HERE}/audio/ch{ci:02d}.mp3', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'],
                           capture_output=True, check=True).stdout
        _cache[ci] = np.frombuffer(r, np.float32).astype(float)
    return _cache[ci]


class Chap:
    def __init__(self, ci, holds=None, lead=1.4, tail=1.2, gap=.35):
        self.ci, self.lead, self.tail = ci, lead, tail
        self.words = TIM[str(ci)]['words']           # [word, para, t_audio]
        x = load(ci); e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same'))
        npara = len(CH[ci]['paras'])
        # audio cut points: quietest moment in the 0.7 s before each paragraph's first word
        self.cut = [0.]
        for p in range(1, npara):
            t = min(w[2] for w in self.words if w[1] == p)
            a, b = int(max(0, t - .7) * R), int(max(0, t - .04) * R)
            self.cut.append((a + int(np.argmin(e[a:b]))) / R if b > a else t)
        self.cut.append(len(x) / R)
        holds = holds or {}
        self.shift = [self.lead]
        for p in range(1, npara): self.shift.append(self.shift[-1] + gap + holds.get(p, 0))
        self.end_hold = holds.get(npara, 0)
        self.dur = self.cut[-1] + self.shift[-1] + self.end_hold + tail

    def v(self, ta):
        """audio time -> video time"""
        p = max(i for i in range(len(self.cut) - 1) if self.cut[i] <= ta + 1e-6) if ta >= 0 else 0
        return ta + self.shift[p]

    def t(self, phrase, after=-1., n=0):
        ph = [norm(w) for w in phrase.split() if norm(w)]
        W = [norm(w[0]) for w in self.words]
        hits = [i for i in range(len(W) - len(ph) + 1) if W[i:i + len(ph)] == ph and self.v(self.words[i][2]) > after]
        if len(hits) <= n: raise KeyError(f'ch{self.ci}: "{phrase}" not found after {after:.1f}')
        return round(self.v(self.words[hits[n]][2]), 3)

    def p(self, i): return self.cut[i] + self.shift[i] if i < len(self.shift) else self.dur

    def audio(self):
        x = load(self.ci); out = np.zeros(int(self.dur * R) + R)
        for i in range(len(self.cut) - 1):
            a, b = int(self.cut[i] * R), int(self.cut[i + 1] * R); seg = x[a:b].copy()
            f = int(.012 * R); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
            o = int((self.cut[i] + self.shift[i]) * R); out[o:o + len(seg)] += seg
        return out[:int(self.dur * R)]

    def cues(self):
        """(video time, paragraph display text) for subtitles"""
        return [(self.p(i), CH[self.ci]['paras'][i]['text'], self.cut[i + 1] + self.shift[i]) for i in range(len(self.cut) - 1)]
