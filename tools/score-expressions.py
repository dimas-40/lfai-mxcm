"""Derive MC Max expression cues. Run after pack-performance.py.
Python with praat-parselmouth, numpy and ffmpeg. Input MP3s must match the alignment.
"""
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np
import parselmouth

root = Path(__file__).resolve().parents[1]
studio = root / 'studio'
hashes = json.loads((root / 'tools/voice-sha256.json').read_text())
tracks = {}


def analyse(key, path):
    # The original MP3 already contains the broadcast edit. Same clock as phone-times.
    pcm = subprocess.check_output(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', str(path),
                                   '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'])
    x = np.frombuffer(pcm, dtype='<f4').astype(float)
    pitch = parselmouth.Sound(x, 16000).to_pitch(time_step=.01, pitch_floor=70, pitch_ceiling=360)
    hz = pitch.selected_array['frequency']
    ts = pitch.xs()
    good = hz > 0
    if good.sum() < 16:
        raise ValueError('Cannot estimate pitch for ' + key)
    power = np.array([np.mean(x[max(0, int(t*16000)-480):int(t*16000)+480]**2) for t in ts])
    db = 10 * np.log10(power + 1e-10)
    # Weight sustained pitch peaks and loudness together. Reject unvoiced transients.
    median = np.median(hz[good])
    rise = np.clip(12 * np.log2(np.maximum(1, hz)/median), -4, 6)
    level = np.clip((db - np.percentile(db[good], 70))/10, -1, .5)
    weight = np.convolve((.6 + .093*rise + .46*level) * good, np.hanning(15)/7, 'same')
    accents = []
    length = len(x) / 16000
    for i in np.argsort(-weight):
        t = ts[i]
        if t < .22 or t > length-.29 or weight[i] < .54:
            continue
        if all(abs(t-a[0]) >= .72 for a in accents):
            accents.append((round(float(t), 2), round(float(min(1, weight[i])), 2)))
        if len(accents) >= max(2, round(length*.85)):
            break
    # Choose a real break between phrases for the blink. Otherwise use the
    # release of a stressed syllable. Keep the first look and closing gaze clear.
    quiet = db < max(-49, np.percentile(db[good], 70)-22)
    changes = np.diff(np.r_[0, quiet, 0])
    rests = [(ts[b-1]-ts[a], (ts[b-1]+ts[a])/2)
             for a, b in zip(np.flatnonzero(changes==1), np.flatnonzero(changes==-1))
             if ts[a] > .58 and ts[b-1] < length-.46 and b-a >= 9]
    if rests:
        blink = max(rests)[1]
    else:
        candidates = [a+.12 for a,_ in accents if .68 < a < length-.57]
        blink = candidates[0] if candidates else length*.55
    return {'peaks': sorted(accents), 'blink': round(float(blink), 2)}


for key, sha in sorted(hashes.items()):
    path = studio / 'voice' / (key + '.mp3')
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        raise ValueError('Re-align ' + key)
    tracks[key] = analyse(key, path)
    print(key, tracks[key])
rows = ',\n'.join(' '+k+':'+json.dumps(v, separators=(',', ':')) for k,v in tracks.items())
(studio / 'expression-times.js').write_text('// Seconds from the start of each broadcast clip.\nexport const expressionTimes={\n'+rows+'\n}\n')
