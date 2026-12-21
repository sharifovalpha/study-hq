"""Speak every beat with the free, local Kokoro voice. usage: voice.py model_dir [voice] [speed]"""
import sys, os, re, json, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__)); from script import SCENES
from kokoro_onnx import Kokoro
md = sys.argv[1]; voice = sys.argv[2] if len(sys.argv) > 2 else 'am_michael'; speed = float(sys.argv[3]) if len(sys.argv) > 3 else 0.95
here = os.path.dirname(os.path.abspath(__file__)); K = Kokoro(f'{md}/kokoro-v1.0.onnx', f'{md}/voices-v1.0.bin'); lang = 'en-gb' if voice[0] == 'b' else 'en-us'
durs = {}
for sc, meta, beats in SCENES:
    for i, b in enumerate(beats):
        ph = K.tokenizer.phonemize(re.sub(r'\{[aA]\}', 'zorb', b['say']), lang)
        ph = re.sub(r'zˈ?ˌ?ɔː?ɹ?ː?b', 'ˈeɪ', ph); assert 'ɔːɹb' not in ph and 'zɔːɹ' not in ph, ph
        x, sr = K.create(ph, voice=voice, speed=speed, lang=lang, is_phonemes=True)
        on = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, on[0] - int(.04 * sr)):on[-1] + int(.12 * sr)]
        n = int(.01 * sr); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
        sf.write(f'{here}/audio/{sc}_{i:02d}.wav', x, sr); durs[f'{sc}_{i:02d}'] = len(x) / sr
json.dump(durs, open(f'{here}/audio/durations.json', 'w'), indent=1); print(len(durs), 'beats', round(sum(durs.values()), 1), 's')
