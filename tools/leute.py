# Stellt Figuren vor Grün frei: leute.py <bild.png> <name> [<bild.png> <name> ...] -> public/bilder/<name>.webp, meldet Breite/Höhe
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label
for q, n in zip(sys.argv[1::2], sys.argv[2::2]):
    a = np.asarray(Image.open(q).convert('RGB')).astype(np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = 1 - np.clip((g - np.maximum(r, b) - .06) / .3, 0, 1); al = np.clip((gaussian_filter(al, .8) - .25) / .6, 0, 1)
    l, k = label(al > .4); groesse = np.bincount(l.ravel()); groesse[0] = 0; al *= gaussian_filter((groesse[l] > groesse.max() * .01).astype(np.float32), 1.5)
    a[..., 1] = np.minimum(g, (r + b) / 2 * 1.02 + .02); a[al < .02] = [.1, .08, .07]
    y, x = np.where(al > .3); y0, y1, x0, x1 = y.min() - 6, y.max() + 2, x.min() - 6, x.max() + 6; y0 = max(0, y0); x0 = max(0, x0)
    kopf = (a.min(-1) * (al > .8) > .55); im = Image.fromarray((np.dstack([a, al]) * 255).astype(np.uint8)[y0:y1, x0:x1]); h = 1024; im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS); im.save(f'public/bilder/{n}.webp', quality=88, method=5)
    print(n, im.width, im.height, 'Fußmitte', round(float((x[y > y1 - 60].mean() - x0) / (x1 - x0)), 3))
