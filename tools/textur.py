# Macht aus einem ComfyUI-Bild eine nahtlose Panzerung mit Normalen: textur.py <bild.png> <name> [relief]  ->  public/bilder/<name>.webp und <name>-n.webp
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter
a = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float32) / 255
g = a.mean(-1); grob = gaussian_filter(g, 170, mode='reflect'); a = np.clip(a * (grob.mean() / np.maximum(grob, .02))[..., None], 0, 1)
def naht(a, w=360):
    W = a.shape[1]; l, r = a[:, :w], a[:, W - w:]; d = ((l - r) ** 2).sum(-1); d = uniform_filter(d, 5); k = d.copy(); H = k.shape[0]
    for y in range(1, H):
        v = k[y - 1]; k[y] += np.minimum(v, np.minimum(np.r_[1e9, v[:-1]], np.r_[v[1:], 1e9]))
    p = np.zeros(H, int); p[-1] = k[-1, 20:-20].argmin() + 20
    for y in range(H - 2, -1, -1): q = p[y + 1]; lo = max(8, q - 1); hi = min(w - 8, q + 2); p[y] = lo + k[y, lo:hi].argmin()
    x = np.arange(w)[None]; m = np.clip((x - p[:, None]) / 5 + .5, 0, 1)[..., None]
    return np.concatenate([r * (1 - m) + l * m, a[:, w:W - w]], 1)
a = naht(a); a = naht(a.transpose(1, 0, 2)).transpose(1, 0, 2); a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((2048, 2048), Image.LANCZOS)).astype(np.float32) / 255
g = a.mean(-1); b = lambda s: gaussian_filter(g, s, mode='wrap'); h = (b(1.2) - b(9)) * 1.0 + (b(5) - b(45)) * 1.6; h /= h.std(); R = float(sys.argv[3]) if len(sys.argv) > 3 else 1
dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * R; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * R; l = np.sqrt(dx * dx + dy * dy + 1)
n = np.stack([.5 - dx / l / 2, .5 + dy / l / 2, np.clip(.5 + h * .16, 0, 1)], -1)
Image.fromarray((a * 255).astype(np.uint8)).save(f'public/bilder/{sys.argv[2]}.webp', quality=86, method=5); Image.fromarray((n * 255).astype(np.uint8)).save(f'public/bilder/{sys.argv[2]}-n.webp', quality=88, method=5); print(sys.argv[2], 'Helligkeit', a.mean().round(3))
