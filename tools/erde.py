# Stellt die Erde frei (Himmel durchsichtig, Atmosphäre weich): erde.py <bild.png> -> public/bilder/erde.webp
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255; H, W, _ = a.shape; m = a.max(-1)
kante = (m[: int(H * .6)] > .55).argmax(0).astype(float); kante[kante == 0] = np.nan
x = np.arange(W); ok = ~np.isnan(kante); p = np.polyfit(x[ok], kante[ok], 4); k = np.polyval(p, x)
for _ in range(3): r = np.abs(kante - k); g = ok & (np.nan_to_num(r, nan=1e9) < 14); p = np.polyfit(x[g], kante[g], 4); k = np.polyval(p, x)
y = np.arange(H)[:, None]; alpha = np.clip(np.maximum((y - k[None]) / 10, np.clip((m - .02) * 1.6, 0, 1)), 0, 1)
Image.fromarray((np.dstack([a, alpha]) * 255).astype(np.uint8)).save('public/bilder/erde.webp', quality=90, method=5)
s = a[int(k.min()) - 30:int(k.max()) + 40].sum(-1); s = np.unravel_index(s.argmax(), s.shape); print('Größe', W, H, 'Horizont links/Mitte/rechts', k[[0, W // 2, -1]].round(), 'Sonne', s[1] / W, (s[0] + int(k.min()) - 30) / H)
