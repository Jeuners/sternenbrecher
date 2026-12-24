// Die eigene Basis: Hangar mit Betrieb und das Katapultrohr.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, mix, normalize, positionWorld, reflector, smoothstep, texture, time, uniform, uv, vec3 } from 'three/tsl';
import { leucht, panzerMaterial, Quader, zufall } from './panzer';
import { jaeger, type Lager } from './schiffe';
import { nebelHimmel, sterne } from './himmel';

/** Breite, Höhe in Metern und Fußpunkt der Figurenbilder. */
const MASS = { lotse1: [1.38, 2.75, .49], lotse2: [1.93, 2.24, .5], tech1: [.86, 2.1, .27], tech2: [1.34, 2.1, .375], tech3: [.9, 2.1, .5] } as Record<'lotse1' | 'lotse2' | 'tech1' | 'tech2' | 'tech3', number[]>;

export class Hangar {
  szene = new THREE.Scene(); static ROHR = -64; static ENDE = -640; private warn: THREE.PointLight[] = []; private balken: THREE.Mesh[] = []; private lotsen: THREE.Group[][] = []; private leute: THREE.Group[] = []; laeufer = uniform(0);
  constructor(l: Lager) {
    const S = this.szene, z = zufall(3), B = 40, H = 30, T0 = 34, R = Hangar.ROHR; S.backgroundNode = nebelHimmel(); S.add(sterne()); S.fog = new THREE.FogExp2(0x0b1016, .0045);
    const wand = panzerMaterial(l.hell, { skala: 40, farbe: [.17, .185, .205], glut: [1, .75, .45], glutStaerke: 2.4, metall: .3, rau: .85, foto: { a: l.fWand2, skala: 17, hell: 12 } }), boden = panzerMaterial(l.hell, { skala: 30, farbe: [.085, .09, .1], glut: [0, 0, 0], glutStaerke: 0, metall: .75, rau: .42, relief: .5, foto: { a: l.fBoden, skala: 14, hell: 12, relief: .7 } }), dunkel = panzerMaterial(l.borg, { skala: 14, farbe: [.09, .1, .115], glut: [.4, .7, 1], glutStaerke: 1.5, metall: .6, foto: { a: l.fWand, skala: 10, hell: 11 } });
    const w = new Quader(), d = new Quader(), licht = new Quader(), gelb = new Quader(), blau = new Quader(), tief = T0 - R, m = (T0 + R) / 2;
    new Quader().dazu(0, -.5, m, B * 2, 1, tief).l.length; const fl = new Quader().dazu(0, -.5, m, B * 2, 1, tief).netz(boden); S.add(fl); { const sp: any = (reflector as any)({ resolutionScale: .5, bounces: false }); sp.target.rotateX(-Math.PI / 2); sp.target.position.y = .02; S.add(sp.target); const w: any = positionWorld, fl2: any = texture(l.fBoden.farbe, w.xz.div(14)).rgb.g, fl3: any = texture(l.fBoden.normal, w.xz.div(14)).xy.sub(.5).mul(.035), pf: any = smoothstep(.42, .62, texture(l.borg.flaeche, w.xz.mul(.0052)).r); sp.uvNode = sp.uvNode.add(fl3.mul(pf.oneMinus())); const nah: any = float(1).sub(normalize(cameraPosition.sub(w)).y.abs()).pow(3); boden.emissiveNode = (boden.emissiveNode as any).add(sp.rgb.min(4).mul(nah.mul(.75).add(.04)).mul(mix(float(.35), float(1), pf)).mul(fl2.mul(.9).add(.45)).mul(w.y.greaterThan(-.02).select(1, 0))); }
    w.dazu(-B, H / 2, m, 2, H, tief).dazu(B, H / 2, m, 2, H, tief).dazu(0, H, m, B * 2, 2, tief).dazu(0, H / 2, T0, B * 2, H, 2);
    w.dazu(-(B + 9) / 2, H / 2, R, B - 9, H, 3).dazu((B + 9) / 2, H / 2, R, B - 9, H, 3).dazu(0, (H + 13) / 2, R, 18, H - 13, 3);
    for (let i = 0; i < 8; i++) { const zz = T0 - 7 - i * 12.5; for (const s of [-1, 1]) { d.dazu(s * (B - 2), H / 2, zz, 3, H, 2.2).dazu(s * (B - 7), H - 3, zz, 12, 2, 2.2); licht.dazu(s * (B - 3.7), H * .4, zz, .25, 9, .35); } d.dazu(0, H - 2, zz, B * 2, 2.4, 1.6); if (i % 2 === 0) for (const x of [-22, -8, 8, 22]) licht.dazu(x, H - 3.5, zz - 6, 1, .3, 9); }
    for (const s of [-1, 1]) { d.dazu(s * (B - 6), 12, m, 9, .7, tief); for (let i = 0; i < 24; i++) d.dazu(s * (B - 10.4), 13.4, T0 - 2 - i * 4, .12, 2, .12); d.dazu(s * (B - 10.4), 14.4, m, .16, .16, tief); }
    for (let i = 0; i < 60; i++) { const s = z() < .5 ? -1 : 1, g = 1 + z() * 2.4; d.dazu(s * (27 + z() * 8), g / 2, T0 - 6 - z() * 84, g * 1.3, g, g * 1.2); }
    // Startschiene und Tor
    for (const s of [-1, 1]) { gelb.dazu(s * 4.2, .06, R / 2 + 4, .3, .12, -R + 8); d.dazu(s * 1.5, .25, R / 2, .5, .5, -R + 20); blau.dazu(s * 9, 6.5, R + 1.8, .5, 13, .4); } blau.dazu(0, 13, R + 1.8, 18.5, .5, .4);
    // Rohr
    const L = R - Hangar.ENDE; for (let i = 0; i < L / 12; i++) { const zz = R - 6 - i * 12; for (const s of [-1, 1]) { d.dazu(s * 9.2, 6, zz, 2.4, 14, 2.4); if (i % 2) blau.dazu(s * 7.9, 6, zz, .2, 9, .45); } d.dazu(0, 13.2, zz, 18, 2, 2.4).dazu(0, -.6, zz, 18, 1.4, 2.4); if (i % 2) blau.dazu(0, 12.1, zz, 11, .2, .45); }
    for (const s of [-1, 1]) w.dazu(s * 10.6, 6, R - L / 2, 1, 16, L); w.dazu(0, 14.6, R - L / 2, 22, 1, L).dazu(0, -1.6, R - L / 2, 22, 1, L);
    S.add(w.netz(wand), d.netz(dunkel), licht.netz(leucht(3.4, 3.1, 2.7)), gelb.netz(leucht(3, 1.5, .15)), blau.netz(leucht(.7, 2.6, 6)));
    // Kraftfeld im Tor
    const kf = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), u: any = uv(), linie: any = u.y.mul(60).sub(time.mul(5)).sin().mul(.5).add(.5).pow(6); kf.colorNode = vec3(.08, .4, 1).mul(linie.mul(.22).add(.1).add(smoothstep(.36, .5, u.sub(.5).abs().x).mul(.5))); const feld = new THREE.Mesh(new THREE.PlaneGeometry(18, 13), kf); feld.position.set(0, 6.5, R + .5); S.add(feld);
    for (const [x, zz, r] of [[-17, -8, .5], [17, -10, -.5], [-18, -32, .5], [18, -34, -.5], [-19, 16, .5], [19, 14, -.5]]) { const j = jaeger(l); j.position.set(x, 3.1, zz); j.rotation.y = r; S.add(j); }
    // Mannschaft: freigestellte Fotos, die sich zur Kamera drehen; Leuchtstäbe strahlen
    const lade = (n: string) => { const t = new THREE.TextureLoader(THREE.DefaultLoadingManager).load(`bilder/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshBasicNodeMaterial({ alphaTest: .35, side: THREE.DoubleSide }), f: any = texture(t), stab: any = smoothstep(.45, .7, f.r.sub(f.b)).mul(smoothstep(.75, .95, f.r)); m.colorNode = f.rgb.mul(vec3(.5, .53, .6)).add(vec3(7, 2.1, .45).mul(stab)); m.opacityNode = f.a; return m; };
    const fleck = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); fleck.colorNode = vec3(0); fleck.opacityNode = smoothstep(1, 0, uv().sub(.5).length().mul(2)).mul(.75);
    const bild = { lotse1: lade('lotse1'), lotse2: lade('lotse2'), tech1: lade('tech1'), tech2: lade('tech2'), tech3: lade('tech3') };
    const mensch = (n: keyof typeof MASS, x: number, zz: number, spiegel = 1) => { const [b, h, fuss] = MASS[n], g = new THREE.Group(), geo = new THREE.PlaneGeometry(b, h).translate((.5 - fuss) * b, h / 2, 0), k = new THREE.Mesh(geo, bild[n]), s = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.3).rotateX(-Math.PI / 2), fleck); k.scale.x = spiegel; s.position.y = .03; g.add(k, s); g.position.set(x, 0, zz); S.add(g); this.leute.push(g); return g; };
    for (const [x, zz, s] of [[-5.8, -13, 1], [6.1, -19, -1]]) { const a = mensch('lotse1', x, zz, s), b = mensch('lotse2', x, zz, s); this.lotsen.push([a, b]); }
    mensch('tech1', -11.5, -10); mensch('tech3', 10.2, -13, -1); mensch('tech2', 13.5, -22, -1); mensch('tech1', -12.5, -27, -1); mensch('tech3', -9.4, -36); mensch('tech2', 9.8, -38); mensch('tech1', 14.5, -41);
    S.add(new THREE.HemisphereLight(0x9db4cc, 0x20242a, .8)); for (const [x, y, zz, i] of [[-14, 22, 8, 900], [14, 22, -20, 900], [0, 24, -46, 700]]) { const p = new THREE.PointLight(0xffe2c0, i, 90); p.position.set(x, y, zz); S.add(p); } const b = new THREE.PointLight(0x3f9dff, 420, 60); b.position.set(0, 7, R + 6); S.add(b);
    for (const s of [-1, 1]) { const p = new THREE.PointLight(0xff5a14, 0, 60); p.position.set(s * 13, 16, R + 5); S.add(p); this.warn.push(p); const g = new THREE.Mesh(new THREE.SphereGeometry(.7, 14, 10), leucht(7, 1.6, .2)); g.position.copy(p.position); S.add(g); this.balken.push(g); }
  }
  schritt(t: number) {
    this.warn.forEach((p, i) => { const s = Math.max(0, Math.sin(t * 4.2 + i * 1.6)); p.intensity = 900 * s; this.balken[i].scale.setScalar(.8 + s * .5); });
    this.lotsen.forEach(([a, b], i) => { const oben = Math.sin(t * 5.2 + i * .9) > 0; a.visible = oben; b.visible = !oben; });
    this.leute.forEach(g => g.rotation.y = Math.atan2(-g.position.x, 5 - g.position.z));
  }
}
