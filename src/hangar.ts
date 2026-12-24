// Die eigene Basis: Hangar mit Betrieb und das Katapultrohr.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, mix, normalize, positionWorld, reflector, smoothstep, texture, time, uniform, uv, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leucht, panzerMaterial, Quader, zufall } from './panzer';
import { jaeger, type Lager } from './schiffe';
import { nebelHimmel, sterne } from './himmel';

export class Hangar {
  szene = new THREE.Scene(); static ROHR = -64; static ENDE = -640; private warn: THREE.PointLight[] = []; private balken: THREE.Mesh[] = []; private arme: THREE.Group[] = []; private leute: THREE.Group[] = []; laeufer = uniform(0);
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
    // Mannschaft
    const reflex = leucht(1.3, 1.25, 1), anzug = new THREE.MeshStandardMaterial({ color: 0x7a3414, roughness: .85 }), helm = new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: .3, metalness: .2 }), koerper = mergeGeometries([new THREE.CapsuleGeometry(.27, .62, 4, 10).translate(0, 1.2, 0), new THREE.CapsuleGeometry(.12, .68, 3, 8).translate(-.15, .45, 0), new THREE.CapsuleGeometry(.12, .68, 3, 8).translate(.15, .45, 0), new THREE.BoxGeometry(.42, .5, .22).translate(0, 1.35, .3)])!, streifen = mergeGeometries([new THREE.TorusGeometry(.275, .022, 6, 18).rotateX(Math.PI / 2).translate(0, 1.12, 0), new THREE.TorusGeometry(.275, .022, 6, 18).rotateX(Math.PI / 2).translate(0, 1.38, 0), new THREE.TorusGeometry(.125, .02, 6, 14).rotateX(Math.PI / 2).translate(-.15, .4, 0), new THREE.TorusGeometry(.125, .02, 6, 14).rotateX(Math.PI / 2).translate(.15, .4, 0)])!, kopf = new THREE.SphereGeometry(.23, 14, 12).translate(0, 1.88, 0), arm = new THREE.CapsuleGeometry(.085, .55, 3, 8).translate(0, -.32, 0);
    const mensch = (x: number, zz: number, ry: number, stab: boolean) => { const g = new THREE.Group(); g.add(new THREE.Mesh(koerper, anzug), new THREE.Mesh(kopf, helm), new THREE.Mesh(streifen, reflex)); for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .33, 1.58, 0); a.add(new THREE.Mesh(arm, anzug)); if (stab) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .75, 8).translate(0, -1, 0), l.orange); a.add(st); this.arme.push(a); a.userData.s = s; } else a.rotation.z = s * .12; g.add(a); } g.position.set(x, 0, zz); g.rotation.y = ry; g.scale.set(1, 1.12, 1); S.add(g); return g; };
    mensch(-5.6, -13, .35, true); mensch(5.8, -19, -.3, true); for (let i = 0; i < 9; i++) { const g = mensch((z() < .5 ? -1 : 1) * (9 + z() * 5), -2 - z() * 48, z() * 6, false); g.userData.t = z() * 9; g.userData.x = g.position.x; if (i < 5) this.leute.push(g); }
    S.add(new THREE.HemisphereLight(0x9db4cc, 0x20242a, .8)); for (const [x, y, zz, i] of [[-14, 22, 8, 900], [14, 22, -20, 900], [0, 24, -46, 700]]) { const p = new THREE.PointLight(0xffe2c0, i, 90); p.position.set(x, y, zz); S.add(p); } const b = new THREE.PointLight(0x3f9dff, 420, 60); b.position.set(0, 7, R + 6); S.add(b);
    for (const s of [-1, 1]) { const p = new THREE.PointLight(0xff5a14, 0, 60); p.position.set(s * 13, 16, R + 5); S.add(p); this.warn.push(p); const g = new THREE.Mesh(new THREE.SphereGeometry(.7, 14, 10), leucht(7, 1.6, .2)); g.position.copy(p.position); S.add(g); this.balken.push(g); }
  }
  schritt(t: number) {
    this.warn.forEach((p, i) => { const s = Math.max(0, Math.sin(t * 4.2 + i * 1.6)); p.intensity = 900 * s; this.balken[i].scale.setScalar(.8 + s * .5); });
    this.arme.forEach(a => { a.rotation.x = -1.7 + Math.sin(t * 3.4) * .75; a.rotation.z = a.userData.s * .35; });
    this.leute.forEach(g => { const u = g.userData, k = t * .5 + u.t, x = Math.sin(k) * 3; g.rotation.y = Math.cos(k) > 0 ? Math.PI / 2 : -Math.PI / 2; g.position.set(u.x + x * .5, Math.abs(Math.sin(t * 6 + u.t)) * .05, g.position.z); });
  }
}
