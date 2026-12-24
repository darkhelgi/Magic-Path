"""Put cut clips from a long recording into src/voice/voice.zip.
python tools/voice_add.py picks.json [voice.zip]
picks.json: [{"text": "Правильно!", "game": "Правильно!", "src": "rec.m4a", "a": 12.3, "b": 13.4}, ...]
Each clip is cut with 0.3 s around it, cleaned of background noise ("clean": false skips it), encoded to webm/opus; a clip with the same key replaces the old one.
The game finds the exact voice edges and loudness itself when it decodes a clip."""
import json, os, re, subprocess, sys, tempfile, unicodedata, zipfile

def norm(t):
    """The key of a phrase, the same as norm() in src/js/077_myvoice.js (vowel signs of Hebrew stay in the key)."""
    t = unicodedata.normalize('NFC', t)
    t = re.sub('[\u2066-\u2069\u200e\u200f\u0301]', '', t)
    t = re.sub('[.,!?:;«»"“”„()…\u05c3<>=]', ' ', t)
    t = re.sub(r'\s[—–-]\s', ' ', t)
    t = re.sub('\u05be(?=\\d)', '\u05be ', t)
    return ' '.join(t.split()).lower()

def measure(path):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', path, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True)
    d = np.frombuffer(r.stdout, np.float32); sr = 48000; dur = len(d) / sr; peak = float(np.abs(d).max()) if len(d) else 0
    if peak < 0.003: return 0, dur, 1
    w = 480; f = len(d) // w
    db = [10 * np.log10((d[k * w:(k + 1) * w].astype(np.float64) ** 2).mean() + 1e-12) for k in range(f)]
    so = sorted(db); top = so[min(f - 1, int(f * 0.95))]; thr = max(so[int(f * 0.1)] + 12, top - 30)
    up = lambda j: j < f and db[j] > thr
    segs = []; k = 0
    while k < f:
        if not up(k): k += 1; continue
        j = k; mx = -999
        while j < f and (up(j) or up(j + 1) or up(j + 2)): mx = max(mx, db[j]); j += 1
        segs.append([k, j, mx]); k = j
    core = [x for x in segs if x[1] - x[0] >= 6 and x[2] > top - 20]
    a, b = 0, dur
    if core:
        on, off = core[0][0], core[-1][1]
        for x in reversed(segs):
            if x[1] <= on and on - x[1] <= 6 and x[1] - x[0] >= 3: on = x[0]
        for x in segs:
            if x[0] >= off and x[0] - off <= 12 and x[1] - x[0] >= 3: off = x[1]
        a = max(0, on * w / sr - 0.02); b = min(dur, off * w / sr + 0.04)
    seg = d[int(a * sr):int(b * sr)].astype(np.float64); rms = float(np.sqrt((seg ** 2).mean())) or peak / 4
    return round(a, 3), round(b, 3), round(min(12, 0.95 / peak, 0.14 / rms), 3)

def clean(src, a, b, out):
    """Cut [a, b] from src and take the background noise out: cut the rumble below 120 Hz, then
    a spectral gate with the noise measured in the quietest frames around the phrase."""
    import numpy as np
    sr = 48000; c0 = max(0, a - 3)
    r = subprocess.run(['ffmpeg', '-v', 'quiet', '-ss', '%.3f' % c0, '-t', '%.3f' % (b + 3 - c0), '-i', src, '-ac', '1', '-ar', str(sr),
                        '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    n, h = 1024, 256; win = np.hanning(n)
    pad = np.concatenate([np.zeros(n), x, np.zeros(n)]); F = (len(pad) - n) // h
    X = np.stack([np.fft.rfft(pad[i * h:i * h + n] * win) for i in range(F)])
    P = np.abs(X) ** 2; f = np.fft.rfftfreq(n, 1 / sr)
    band = (f > 150) & (f < 6000); e = P[:, band].sum(1)
    quiet = e <= np.percentile(e, 25)
    noise = P[quiet].mean(0)
    G = np.sqrt(np.clip(1 - 2.5 * noise / (P + 1e-20), 0.05 ** 2, 1))
    from numpy.lib.stride_tricks import sliding_window_view as sw
    G = sw(np.pad(G, ((2, 2), (1, 1)), mode='edge'), (5, 3)).mean((2, 3))
    G[:, f < 120] = 0; G[:, (f >= 120) & (f < 180)] *= 0.5
    Y = X * G; y = np.zeros(len(pad)); ws = np.zeros(len(pad))
    for i in range(F):
        y[i * h:i * h + n] += np.fft.irfft(Y[i]) * win; ws[i * h:i * h + n] += win ** 2
    y = (y / np.maximum(ws, 1e-6))[n:n + len(x)]
    s0 = int((max(0, a - 0.3) - c0) * sr); s1 = int((b + 0.3 - c0) * sr)
    raw = os.path.join(os.path.dirname(out), 'c.raw'); y[s0:s1].astype(np.float32).tofile(raw)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-c:a', 'libopus', '-b:a', os.environ.get('VOICE_KBPS', '64') + 'k', out], check=True)

def slug(t):
    t = ''.join(c for c in norm(t) if not unicodedata.combining(c) or c == '\u0306')
    return re.sub(r'[^\w]+', '_', t)[:40].strip('_')

def main():
    picks = json.load(open(sys.argv[1], encoding='utf-8'))
    zpath = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'src', 'voice', 'voice.zip')
    old = {}
    meta = {'game': 'tropinka', 'version': 1, 'clips': []}
    if os.path.exists(zpath):
        with zipfile.ZipFile(zpath) as z:
            meta = json.loads(z.read('voice.json'))
            for c in meta['clips']: old[c['file']] = z.read(c['file'])
    clips = {(c['lang'], c['key']): c for c in meta['clips']}
    files = dict(old)
    n = max([int(m.group(1)) for f in files for m in [re.search(r'/(\d+)_', f)] if m] + [0])
    tmp = tempfile.mkdtemp()
    for p in picks:
        lang = p.get('lang', 'ru'); key = norm(p.get('game') or p['text'])
        a = max(0, p['a'] - 0.3); dur = p['b'] + 0.3 - a
        out = os.path.join(tmp, 'c.webm')
        if p.get('clean', True): clean(p['src'], p['a'], p['b'], out)
        else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % a, '-t', '%.3f' % dur, '-i', p['src'], '-ac', '1', '-ar', '48000',
                              '-c:a', 'libopus', '-b:a', os.environ.get('VOICE_KBPS', '64') + 'k', out], check=True)
        if (lang, key) in clips: files.pop(clips[(lang, key)]['file'], None)
        n += 1
        name = '%s/%04d_%s.webm' % (lang, n, slug(p['text']))
        files[name] = open(out, 'rb').read()
        ca, cb, cg = measure(out)
        clips[(lang, key)] = {'lang': lang, 'key': key, 'text': p.get('game') or p['text'], 'file': name,
                              'mime': 'audio/webm;codecs=opus', 'a': ca, 'b': cb, 'g': cg}
    meta['clips'] = list(clips.values())
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_STORED) as z:
        z.writestr('voice.json', json.dumps(meta, ensure_ascii=False, indent=0))
        for c in meta['clips']: z.writestr(c['file'], files[c['file']])
    print('clips', len(meta['clips']), 'added', len(picks))

if __name__ == '__main__': main()
