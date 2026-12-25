"""Setzt in der gebauten index.html englische Kopfdaten und das Vorschaubild für geteilte Links. Aufruf durch ~/projects/hgod-sand/deploy-dev.sh"""
import sys
f = sys.argv[1]; s = open(f).read(); U = 'https://dev.dillenberg.net/starbreaker/'; T = 'Starbreaker'; D = "New Year's Eve 2026. A fortress the size of a planet looms over your base. Fly right into it. Free browser game."
kopf = ''.join(f'<meta {a}="{n}" content="{c}">' for a, n, c in [('name', 'description', D), ('property', 'og:type', 'website'), ('property', 'og:title', T), ('property', 'og:description', D), ('property', 'og:url', U), ('property', 'og:image', U + 'og.jpg'), ('name', 'twitter:card', 'summary_large_image'), ('name', 'twitter:site', '@Jeuner'), ('name', 'twitter:creator', '@Jeuner')])
for a, b in [('<html lang="de">', '<html lang="en">'), ('<title>Sternenbrecher</title>', f'<title>{T}</title>{kopf}')]:
    assert s.count(a) == 1, a; s = s.replace(a, b)
open(f, 'w').write(s)
