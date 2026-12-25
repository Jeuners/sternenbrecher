"""Englische Stimmen nach public/stimmen/en. Texte kommen aus src/sprache.ts (Wörterbuch) und TEXTE in stimmen.py, damit Funk und Untertitel gleich sind.
Aufruf: ~/projects/lilly-beyond-talk/.venv/bin/python tools/stimmen_en.py F|2|3|zahlen [name ...] (Gruppen können gleichzeitig laufen)"""
import sys, re, json, difflib, subprocess, tempfile, numpy as np, scipy.io.wavfile as wav
sys.path.insert(0, 'tools'); import stimmen as S; import countdown as C; from pocket_tts import TTSModel
S.HOERT = 'en'; STIMME = {'F': 'charles', '2': 'marius', '3': 'azelma'}
W = {a.replace("\\'", "'"): b.replace("\\'", "'") for a, b in re.findall(r"'((?:[^'\\]|\\.)*)': '((?:[^'\\]|\\.)*)'", open('src/sprache.ts').read())}
norm = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('-', ' ')).split()
def kino(a, sr, name, d):
    o, R = C.kino(a, sr, d); f = tempfile.mkstemp(suffix='.wav')[1]; wav.write(f, R, (o * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-b:a', '160k', f'public/stimmen/en/{name}.mp3'], check=True)
def knapp(a, sr):  # Stille an den Rändern weg, Pausen im Satz höchstens 0,2 s
    n = int(sr * .01); e = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); laut = np.convolve(e > e.max() * .02, np.ones(9), 'same') > 0; i = np.flatnonzero(laut); aus = []; still = 0
    for k in range(i[0], i[-1] + 1):
        still = 0 if laut[k] else still + 1
        if still <= 12: aus.append(a[k * n:(k + 1) * n])
    a = np.concatenate(aus); r = int(.03 * sr); a[-r:] = a[-r:] * np.linspace(1, 0, r); return a
g = sys.argv[1]; m = TTSModel.load_model(language='english_2026-04'); sr = m.sample_rate
if g == 'zahlen':
    st = m.get_state_for_audio_prompt('javert'); best = None
    for _ in range(12):
        t = S.stuecke(m.generate_audio(st, 'Five. ... Four. ... Three. ... Two. ... One. ... Go!').numpy(), sr)
        if len(t) != 6: continue
        h = S.hoeren([np.concatenate([np.concatenate([x, np.zeros(int(.4 * sr))]) for x in t])], sr)[0].lower(); ok = sum(any(w in h for w in p) for p in [('5', 'five'), ('4', 'four'), ('3', 'three'), ('2', 'two'), ('1', 'one'), ('go',)]); print('zahlen', ok, repr(h), flush=True)
        if best is None or ok > best[0]: best = (ok, t)
        if ok == 6: break
    for n, x in zip(C.NAMEN, best[1]): kino(x, sr, n, 2.1)
    l = [m.generate_audio(st, 'Happy New Year!').numpy() for _ in range(5)]; t = S.hoeren(l, sr); i = max(range(5), key=lambda i: ('happy new year' in t[i].lower(), -C.f0(l[i], sr))); print('neujahr', t[i]); kino(l[i], sr, 'neujahr', 3.6); sys.exit()
st = m.get_state_for_audio_prompt(STIMME[g]); N = [n for n, (w, _) in S.TEXTE.items() if w == g and n != 'zahlen' and (len(sys.argv) < 3 or n in sys.argv[2:])]
W |= {'Alle Maschinen auf Position. Das ist keine Übung.': 'All craft in position. This is not a drill.', 'Gut so! Da kommt die nächste Welle!': 'Good work! Here comes the next wave!'}
alle = {n: [m.generate_audio(st, W[S.TEXTE[n][1]]).numpy() for _ in range(4)] for n in N}; alle = {n: [knapp(a, sr) for a in l] for n, l in alle.items()}; hoert = iter(S.hoeren([a for n in N for a in alle[n]], sr))
for n in N:
    text = W[S.TEXTE[n][1]]; t = [next(hoert) for _ in range(4)]; q = [difflib.SequenceMatcher(None, norm(text), norm(x)).ratio() for x in t]; mitte = np.median([len(a) for a in alle[n]]); i = max(range(4), key=lambda i: q[i] - .15 * abs(len(alle[n][i]) / mitte - 1)); S.schreibe('en/' + n, alle[n][i], sr); print(('   ' if q[i] > .99 else '!! ') + n, round(q[i], 2), f'{len(alle[n][i]) / sr:.1f}s', t[i], flush=True)
