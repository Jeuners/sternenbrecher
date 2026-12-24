# Stellt ein ComfyUI-Cockpit vor Grün frei und entfernt den Grünstich: cockpit.py <bild.png> <ziel.webp>
import sys, numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255
bg = np.median(a[60:300, 1100:1600].reshape(-1, 3), 0); r, g, b = a[..., 0], a[..., 1], a[..., 2]
d = (g - np.maximum(r, b)) / (bg[1] - max(bg[0], bg[2])); t = np.clip((d - .08) / .8, 0, 1); al = 1 - t * t * (3 - 2 * t)
c = np.clip((a - (1 - al[..., None]) * bg) / np.maximum(al[..., None], .05), 0, 1); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) * 1.0 + .004)
al[al < .02] = 0
# Ränder in den freien Bereich hinein fortsetzen, sonst entstehen beim Verkleinern dunkle Säume
m = al[..., None] > .5; w = np.where(m, c, 0); f = m.astype(np.float32)
for _ in range(3):
    wb = uniform_filter(w, (7, 7, 1)); fb = uniform_filter(f, (7, 7, 1)); w = np.where(f > .5, w, wb / np.maximum(fb, 1e-4)); f = np.maximum(f, (fb > .01).astype(np.float32))
aus = np.dstack([np.where(al[..., None] > .97, c, w), al]); Image.fromarray((np.clip(aus, 0, 1) * 255).astype(np.uint8), 'RGBA').save(sys.argv[2], quality=93, method=6)
print(bg, aus.shape, al.mean())
