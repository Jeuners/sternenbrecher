"""Vermisst ein Musikstück: python tools/musik.py datei.mp3 -> Tempo, Schlagraster, Lautheit und Bass je Sekunde, größte Sprünge."""
import subprocess, sys, numpy as np
sr = 22050; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
H, N = 256, 1024; n = (len(x) - N) // H; S = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, N)[::H][:n] * np.hanning(N), axis=1)); fps = sr / H
fl = np.maximum(0, np.diff(np.log1p(20 * S), axis=0)).sum(1); fl = np.maximum(0, fl - np.convolve(fl, np.ones(86) / 86, 'same'))
def staerke(bpm):
    p = 60 / bpm * fps; k = np.exp(-2j * np.pi * np.arange(len(fl)) / p); c = (fl * k).sum(); return abs(c), (-np.angle(c) / (2 * np.pi) * p % p) / fps
b = np.arange(100, 180, .02); w = [staerke(q)[0] for q in b]; o = np.argsort(w)[::-1]; bpm = b[o[0]]; print('Tempo %.2f bpm, erster Schlag bei %.3f s' % (bpm, staerke(bpm)[1])); print('Alternativen', sorted({round(float(b[i])) for i in o[:60]}))
s = int(fps); ges = np.array([S[i:i + s].mean() for i in range(0, n - s, s)]); bass = np.array([S[i:i + s, 2:7].mean() for i in range(0, n - s, s)]); 
g = lambda a: ' '.join('%d' % v for v in a / a.max() * 99)
for i in range(0, len(ges), 20): print('%3d s | laut %s | bass %s' % (i, g(ges)[0:0] + ' '.join('%2d' % v for v in (ges / ges.max() * 99)[i:i + 20]), ' '.join('%2d' % v for v in (bass / bass.max() * 99)[i:i + 20])))
v = int(2 * fps); e = S.mean(1); c = np.concatenate([[0], np.cumsum(e)]); j = np.array([(c[i + v] - c[i]) / max(1e-6, c[i] - c[i - v]) if i >= v and i + v < len(c) else 0 for i in range(len(e))]); d = np.array([(c[i + v] - c[i]) / v if i + v < len(c) else 0 for i in range(len(e))]); q = j * d / d.max(); aus = []
for i in np.argsort(q)[::-1]:
    if all(abs(i - k) > 4 * fps for k in aus): aus.append(i)
    if len(aus) == 6: break
print('Sprünge (Zeit, Faktor):', [(round(i / fps, 2), round(float(j[i]), 2)) for i in aus])
