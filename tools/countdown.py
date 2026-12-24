"""Countdown als Trailerstimme: mehrere Stimmen erzeugen, per Whisper prüfen, tiefe wählen, dann tiefer legen, doppeln, sättigen, Hall.
Aufruf aus dem Projekt: ~/projects/lilly-beyond-talk/.venv/bin/python tools/countdown.py [stimme ...]"""
import sys, os, subprocess, tempfile, numpy as np, scipy.io.wavfile as wav, scipy.signal as sg
sys.path.insert(0, 'tools'); import stimmen as S; from pocket_tts import TTSModel
NAMEN = ['z5', 'z4', 'z3', 'z2', 'z1', 'los']
def f0(a, sr):
    w = int(.05 * sr); r = []
    for i in range(0, len(a) - w, w // 2):
        y = a[i:i + w] - a[i:i + w].mean()
        if np.sqrt((y ** 2).mean()) < .25 * np.abs(a).max() * .5: continue
        c = np.correlate(y, y, 'full')[w - 1:]; lo, hi = int(sr / 300), int(sr / 55); k = lo + c[lo:hi].argmax()
        if c[k] > .4 * c[0]: r.append(sr / k)
    return float(np.median(r)) if r else 999
def tiefer(a, sr, halb):
    d = tempfile.mkdtemp(); wav.write(d + '/a.wav', sr, (a / np.abs(a).max() * 30000).astype(np.int16)); q = 2 ** (halb / 12)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-af', f'asetrate={int(sr * q)},aresample=48000,atempo={1 / q * .94:.4f}', d + '/b.wav'], check=True); r, b = wav.read(d + '/b.wav'); return b.astype(np.float32) / 32768
def kino(a, sr, dauer=2.1):
    R = 48000; v = tiefer(a, sr, -4); u = tiefer(a, sr, -12); n = int(R * dauer); out = np.zeros((n, 2), np.float32); b = lambda t, f, x: sg.sosfilt(sg.butter(2, f, t, fs=R, output='sos'), x)
    v = v[:n]; u = u[:n]; mono = np.zeros(n, np.float32); mono[:len(v)] += v; mono[:len(u)] += b('low', 420, u) * .7; mono = b('high', 55, mono); mono += b('band', [90, 220], mono) * .8; mono += b('high', 2500, mono) * .55; mono = np.tanh(mono / np.abs(mono).max() * 2.6)
    g = np.random.default_rng(3); t = np.arange(int(R * 1.7)) / R; vor = int(.028 * R)
    for k in (0, 1): ir = g.standard_normal(len(t)) * np.exp(-t * 3.4); ir = b('low', 3600, b('high', 170, ir)); ir /= np.sqrt((ir ** 2).sum()); h = np.concatenate([np.zeros(vor), sg.fftconvolve(mono, ir)])[:n]; out[:, k] = mono * .8 + h * .30
    i = int(.06 * R); schlag = np.sin(2 * np.pi * (38 * t + 4.5 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.6); schlag = schlag[:n]; out[:len(schlag)] += (schlag * .55)[:, None]
    f = np.ones(n); f[-int(.5 * R):] = np.linspace(1, 0, int(.5 * R)) ** 2; out *= f[:, None]; return out / np.abs(out).max() * .93, R
def neujahr():
    m = TTSModel.load_model(language='german_24l'); sr = m.sample_rate; st = m.get_state_for_audio_prompt('juergen'); l = [m.generate_audio(st, 'Frohes neues Jahr!').numpy() for _ in range(5)]; t = S.hoeren(l, sr); i = max(range(5), key=lambda i: ('frohes neues jahr' in t[i].lower(), -f0(l[i], sr))); print('neujahr', t[i])
    o, R = kino(l[i], sr, 3.6); d = tempfile.mkstemp(suffix='.wav')[1]; wav.write(d, R, (o * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d, '-b:a', '160k', 'public/stimmen/neujahr.mp3'], check=True)
if __name__ == '__main__' and sys.argv[1:] == ['neujahr']: neujahr(); sys.exit()
if __name__ == '__main__':
    m = TTSModel.load_model(language='german_24l'); sr = m.sample_rate; best = None
    for v in sys.argv[1:] or ['juergen', 'javert', 'jean']:
        st = m.get_state_for_audio_prompt(v)
        for _ in range(5):
            a = m.generate_audio(st, 'Fünf. ... Vier. ... Drei. ... Zwei. ... Eins. ... Los!').numpy(); t = S.stuecke(a, sr)
            if len(t) != 6: continue
            l = np.concatenate([np.concatenate([x, np.zeros(int(.4 * sr))]) for x in t]); h = S.hoeren([l], sr)[0]; ziff = h.lower(); ok = sum(any(w in ziff for w in p) for p in [('5', 'fünf'), ('4', 'vier'), ('3', 'drei'), ('2', 'zwei'), ('1', 'eins'), ('los',)]); f = f0(l, sr); print(v, ok, 'von 6', round(f), 'Hz', repr(h), [round(len(x) / sr, 2) for x in t], flush=True)
            if best is None or (ok, -f) > best[0]: best = ((ok, -f), v, t)
            if ok == 6: break
    print('genommen:', best[1]); probe = []
    for n, x in zip(NAMEN, best[2]):
        o, R = kino(x, sr); d = tempfile.mkstemp(suffix='.wav')[1]; wav.write(d, R, (o * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d, '-b:a', '160k', f'public/stimmen/{n}.mp3'], check=True); probe.append(o.mean(1)[::2])
    print('nach Bearbeitung hört Whisper:', S.hoeren([np.concatenate(probe)], 24000)[0])
