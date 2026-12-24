// Oberfläche der Festung: offene Panzerstadt mit drei Schildgeneratoren. Den Weg wählt der Spieler, danach öffnet sich der Graben.
import * as THREE from 'three/webgpu';
import { float, smoothstep, time, uniform, uv, vec3 } from 'three/tsl';
import type { Drohne, Turm } from './graben';
import { nebelHimmel, sterne } from './himmel';
import { drohne } from './kerlchen';
import { leucht, panzerMaterial, Quader, zufall } from './panzer';
import { geschuetz, kreuzer, type Lager } from './schiffe';

export interface Generator extends Turm { gen: number; strahl: THREE.Mesh; ort: THREE.Vector3 }
interface Klotz { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
const ZELLE = 60, A = new THREE.Vector3();
export class Flaeche {
  static SPALT = -1500; static X = 26; szene = new THREE.Scene(); gen: Generator[] = []; tuerme: Turm[] = []; drohnen: Drohne[] = []; kreuzer: THREE.Group[] = []; offen = false; blitz = new THREE.PointLight(0xff8030, 0, 420, 1.4); private netz = new Map<number, Klotz[]>(); private schild: THREE.Mesh; private zu = uniform(1); private saeule: THREE.Mesh; private hell = uniform(1);
  constructor(l: Lager) {
    const S = this.szene, z = zufall(4711), SP = Flaeche.SPALT, X = Flaeche.X; S.backgroundNode = nebelHimmel(); S.add(sterne()); S.fog = new THREE.FogExp2(0x1c0d07, .00052);
    const sonne = new THREE.DirectionalLight(0xffb888, 3.3); sonne.position.set(-.75, .55, .4); const gegen = new THREE.DirectionalLight(0x3a78ff, .8); gegen.position.set(.8, .35, -.6); S.add(sonne, gegen, new THREE.HemisphereLight(0x5a6472, 0x3a1808, .75), this.blitz);
    // Orange Straßenlicht steigt an den Wänden hoch
    const extra = (p: any, a: any) => { const viertel: any = p.x.mul(.0131).sin().mul(p.z.mul(.0107).sin()).mul(.5).add(.5); return a.mul(vec3(6.5, 1.7, .42)).mul(p.y.max(0).mul(-.07).exp()).mul(smoothstep(-2, 5, p.y).mul(.85).add(.09)).mul(viertel.pow(2).mul(1.1).add(.12)); };
    const mat = panzerMaterial(l.borg, { skala: 52, farbe: [.135, .088, .068], glut: [5, 1.5, .4], glutStaerke: 1.5, metall: .5, rau: .7, relief: 2, schwelle: .55, extra, foto: { a: l.fWand, b: l.fWand2, quer: l.fBoden, skala: 44, hell: 9.5, relief: 1.6 } }), dunkel = panzerMaterial(l.borg, { skala: 30, farbe: [.09, .085, .085], glut: [.6, 3.4, 1.2], glutStaerke: 1.8, metall: .65, rau: .55, relief: 1.8, extra, foto: { a: l.fWand2, skala: 26, hell: 9, relief: 1.5 } });
    const or = leucht(5, 1.5, .4), gr = leucht(.45, 4.2, 1.3), G0: [number, number][] = [[-520, -480], [570, -700], [-250, -1190]];
    // Boden in Kacheln, der Graben bleibt offen
    const K = 300; for (let i = -6; i < 6; i++) for (let k = -13; k < 3; k++) {
      const q = new Quader(), o = new Quader(), g = new Quader(), x0 = i * K, z1 = (k + 1) * K, mx = x0 + K / 2, mz = z1 - K / 2, spalt = z1 <= SP && (i === 0 || i === -1), innen = mz > -2300 && Math.abs(mx) < 1300;
      if (spalt) { const s = i ? -1 : 1; q.dazu(s * (X + (K - X) / 2), -3, mz, K - X, 6, K).dazu(s * (X + 4), -26, mz, 8, 46, K); o.dazu(s * (X + .4), .5, mz, 1, .8, K); for (let n = 0; n < 5; n++) g.dazu(s * (X - .3), -34, z1 - 30 - n * 60, .7, .8, 44); for (let n = 0; n < 26; n++) q.dazu(s * (X - z() * 1.4), -6 - z() * 30, z1 - z() * K, 1 + z() * 4, 2 + z() * 9, 4 + z() * 40); if (i === 0) q.dazu(0, -43, mz, 2 * X, 6, K); } else q.dazu(mx, -3, mz, K, 6, K);
      for (let n = 0; n < 46; n++) { const b = 3 + z() * 26, x = x0 + z() * K; if (spalt && Math.abs(x) < X + b / 2 + 1) continue; q.dazu(x, .8 * z(), z1 - z() * K, b, .8 + z() * z() * 4, 3 + z() * 34); }
      for (let n = 0; n < 3; n++) { const w = z() < .5, x = x0 + 40 + z() * 220; if (spalt && Math.abs(x) < 90) continue; o.dazu(x, .25, z1 - 40 - z() * 220, w ? .7 : 60 + z() * 60, .5, w ? 60 + z() * 80 : .7); }
      // Blöcke: Straßen bleiben frei, Türme stehen einzeln
      for (let u = 0; u < 3; u++) for (let w = 0; w < 3; w++) {
        const cx = x0 + 50 + u * 100, cz = z1 - 50 - w * 100, f = z(); if (f < .4 || G0.some(([a, b]) => Math.hypot(cx - a, cz - b) < 135) || (Math.abs(cx) < 90 && (cz > -170 || cz < SP + 260)) || (Math.abs(cx) < 80 && cz < SP + 100)) continue;
        const b = 34 + z() * 32, t = 34 + z() * 32, fern = Math.hypot(cx, cz + 800) > 1150, h = f > .955 ? 90 + z() * 60 : f > .8 ? 38 + z() * 34 : 9 + z() * 20; this.block(q, cx, cz, b, h, t); if (fern && f > .85) this.block(q, cx, cz, b * .6, h + 40 + z() * 170, t * .6);
        for (let n = 0; n < (innen ? 9 : 4); n++) { const e = z() < .5, s = z() < .5 ? -1 : 1, hh = 2 + z() * h * .5; e ? q.dazu(cx + s * (b / 2 + .5), z() * (h - hh) + hh / 2, cz + (z() - .5) * t * .8, 2, hh, 3 + z() * t * .4) : q.dazu(cx + (z() - .5) * b * .7, h + 1 + z() * 2, cz + (z() - .5) * t * .7, 3 + z() * 14, 2 + z() * 7, 3 + z() * 14); }
        if (z() < .6) { o.dazu(cx, h + .3, cz + t / 2, b, .6, .6).dazu(cx, h + .3, cz - t / 2, b, .6, .6).dazu(cx + b / 2, h + .3, cz, .6, .6, t).dazu(cx - b / 2, h + .3, cz, .6, .6, t); }
        if (innen && h < 34 && z() < .3) this.turm(l, cx, h + 4.6, cz);
      }
      S.add(q.netz(mat)); if (o.l.length) S.add(o.netz(or)); if (g.l.length) S.add(g.netz(gr));
    }
    // Torbögen zum Durchfliegen
    { const q = new Quader(), o = new Quader(); for (const [x, y, w] of [[-250, -260, .5], [300, -390, -.7], [120, -900, .2], [-480, -860, 0], [640, -1130, .3], [-20, -560, 0]] as [number, number, number][]) { const laengs = Math.abs(w) > .4, B = 44, H = 74; for (const s of [-1, 1]) { const cx = laengs ? x : x + s * B, cz = laengs ? y + s * B : y; this.block(q, cx, cz, 18, H, 18); o.dazu(cx, H / 2, cz + (laengs ? -s * 9.2 : 9.2), 1, H, .5); } const b = laengs ? 18 : 2 * B + 18, t = laengs ? 2 * B + 18 : 18; q.dazu(x, H + 7, y, b, 14, t); this.klotz({ x0: x - b / 2, x1: x + b / 2, y0: H, y1: H + 14, z0: y - t / 2, z1: y + t / 2 }); o.dazu(x, H - .3, y, b * .8, .6, t * .8); } S.add(q.netz(dunkel), o.netz(or)); }
    // Generatoren: Sockel, Krallen, grüner Kern, Strahl in den Himmel
    const kernM = new THREE.MeshBasicNodeMaterial(); kernM.fog = false; kernM.colorNode = vec3(.7, 6, 2).mul((time as any).mul(5).sin().mul(.25).add(.9)); const strM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); strM.fog = false; strM.colorNode = vec3(.25, 2.6, .8).mul(smoothstep(.5, 0, uv().x.sub(.5).abs()).pow(2)).mul(float(1).sub(uv().y).pow(1.3));
    G0.forEach(([x, y], gen) => { const q = new Quader(), g = new Quader(); this.block(q, x, y, 84, 16, 84); this.block(q, x, y, 50, 34, 50); this.block(q, x, y, 22, 60, 22); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q.dazu(x + a * 21, 62, y + b * 21, 9, 60, 9).dazu(x + a * 16, 93, y + b * 16, 12, 6, 12); g.dazu(x + a * 16.2, 62, y + b * 16.2, 1, 50, 1); this.klotz({ x0: x + a * 21 - 4.5, x1: x + a * 21 + 4.5, y0: 32, y1: 94, z0: y + b * 21 - 4.5, z1: y + b * 21 + 4.5 }); this.turm(l, x + a * 34, 20.6, y + b * 34); } for (const h of [17, 35]) g.dazu(x, h, y, h < 20 ? 85 : 51, .8, h < 20 ? 85 : 51); S.add(q.netz(dunkel), g.netz(gr));
      const k = new THREE.Group(), kugel = new THREE.Mesh(new THREE.IcosahedronGeometry(10, 3), kernM), ring = new THREE.Mesh(new THREE.TorusGeometry(15, .8, 8, 48), or); k.add(kugel, ring); k.position.set(x, 76, y); S.add(k); const geo = new THREE.PlaneGeometry(16, 900); geo.translate(0, 450, 0); const strahl = new THREE.Mesh(geo, strM), zwei = new THREE.Mesh(geo, strM); zwei.rotation.y = Math.PI / 2; strahl.add(zwei); strahl.position.set(x, 80, y); S.add(strahl);
      this.gen.push({ g: k, gen, leben: 0, p: k.position, uhr: 0, blitz: 0, strahl, ort: new THREE.Vector3(x, 0, y) }); });
    // Die Augen der Festung als leuchtende Schächte am Horizont
    { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.fog = false; m.colorNode = vec3(.12, 1.25, .42).mul(smoothstep(.5, .1, uv().x.sub(.5).abs())).mul(float(1).sub(uv().y).pow(2)); const q = new Quader(), g = new Quader(); for (const s of [-1, 1]) { const x = s * 760, zz = -2500; for (const [a, b, c, d] of [[-170, 0, 30, 460], [170, 0, 30, 460], [0, 230, 370, 30], [0, -230, 370, 30]]) q.dazu(x + a, 30, zz + b, c, 90, d); g.dazu(x, 1.5, zz, 300, 3, 420); for (const w of [0, Math.PI / 2]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(w ? 420 : 300, 760), m); e.position.set(x, 380, zz); e.rotation.y = w; S.add(e); } } S.add(q.netz(mat), g.netz(leucht(.35, 3, 1, false))); }
    // Schild über dem Graben, danach eine Lichtsäule als Wegweiser
    { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.fog = false; const u: any = uv().mul(vec3(4, 90, 1).xy), wabe: any = u.fract().sub(.5).abs(), rand: any = smoothstep(.42, .5, wabe.x.max(wabe.y)); m.colorNode = vec3(.4, 2.6, 1).mul(rand.mul(1.2).add(.22).add((time as any).mul(3).add(uv().y.mul(60)).sin().mul(.12))).mul(this.zu); this.schild = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 1200), m); this.schild.rotation.x = -Math.PI / 2; this.schild.position.set(0, 1.2, SP - 600); S.add(this.schild); }
    { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.fog = false; m.colorNode = vec3(3.2, 1.3, .35).mul(smoothstep(.5, 0, uv().x.sub(.5).abs()).pow(1.6)).mul(float(1).sub(uv().y)).mul(uv().y.mul(26).sub((time as any).mul(3)).fract().mul(.5).add(.6)).mul(this.hell); this.saeule = new THREE.Mesh(new THREE.PlaneGeometry(44, 420), m); this.saeule.position.set(0, 210, SP - 60); S.add(this.saeule); }
    for (let i = 0; i < 6; i++) { const g = drohne(l); g.visible = false; S.add(g); this.drohnen.push({ g, leben: 0, p: g.position, uhr: 0, blitz: 0, abstand: 0, ox: 0, oy: 0, t: i }); }
    for (const [x, y, zz, w, s] of [[-420, 430, -900, .5, 3], [620, 520, -1700, -.4, 9]]) { const k = kreuzer(l, s); k.position.set(x, y, zz); k.rotation.y = w; k.scale.setScalar(1.3); S.add(k); this.kreuzer.push(k); }
    this.zurueck();
  }
  private klotz(k: Klotz) { for (let i = Math.floor((k.x0 - 5) / ZELLE); i <= Math.floor((k.x1 + 5) / ZELLE); i++) for (let j = Math.floor((k.z0 - 5) / ZELLE); j <= Math.floor((k.z1 + 5) / ZELLE); j++) { const n = i * 4096 + j, l = this.netz.get(n); l ? l.push(k) : this.netz.set(n, [k]); } }
  private block(q: Quader, x: number, z: number, b: number, h: number, t: number) { q.dazu(x, h / 2 - 1, z, b, h + 2, t); this.klotz({ x0: x - b / 2, x1: x + b / 2, y0: 0, y1: h, z0: z - t / 2, z1: z + t / 2 }); }
  private turm(l: Lager, x: number, y: number, z: number) { const g = geschuetz(l); g.position.set(x, y, z); g.scale.setScalar(1.25); this.szene.add(g); this.tuerme.push({ g, leben: 2, p: g.position, uhr: (x * 7 % 10 + 10) % 10 / 5, blitz: 0 }); }
  private bei(p: THREE.Vector3) { return this.netz.get(Math.floor(p.x / ZELLE) * 4096 + Math.floor(p.z / ZELLE)); }
  /** Höhe der Bebauung an einer Stelle. */
  hoehe(p: THREE.Vector3) { let h = 0; for (const k of this.bei(p) ?? []) if (p.x > k.x0 - 4 && p.x < k.x1 + 4 && p.z > k.z0 - 4 && p.z < k.z1 + 4) h = Math.max(h, k.y1); return h; }
  drin(p: THREE.Vector3) { if (p.y < 0) return true; for (const k of this.bei(p) ?? []) if (p.x > k.x0 && p.x < k.x1 && p.y > k.y0 && p.y < k.y1 && p.z > k.z0 && p.z < k.z1) return true; return false; }
  /** Schiebt den Spieler aus einem Bauwerk heraus; am Dachrand bevorzugt nach oben. */
  stoss(p: THREE.Vector3, v: THREE.Vector3) { const R = 3.2; for (const k of this.bei(p) ?? []) { const a = [p.x - k.x0 + R, k.x1 + R - p.x, p.y - k.y0 + R, (k.y1 + R - p.y) * .6, p.z - k.z0 + R, k.z1 + R - p.z]; if (Math.min(...a) <= 0) continue; const i = a.indexOf(Math.min(...a)); if (i === 0) p.x = k.x0 - R; else if (i === 1) p.x = k.x1 + R; else if (i === 2) p.y = k.y0 - R; else if (i === 3) p.y = k.y1 + R; else if (i === 4) p.z = k.z0 - R; else p.z = k.z1 + R; if (i < 2) v.x *= -.4; else if (i < 4) v.y = i === 3 ? Math.max(20, v.y) : -20; else v.z *= -.4; return true; } return false; }
  get rest() { return this.gen.filter(g => g.leben > 0).length; }
  zurueck() { this.offen = false; this.zu.value = 1; this.schild.visible = true; this.saeule.visible = false; for (const g of this.gen) { g.leben = 46; g.g.visible = g.strahl.visible = true; g.blitz = 0; } for (const t of this.tuerme) { t.leben = 2; t.g.visible = true; t.blitz = 0; } for (const d of this.drohnen) { d.leben = 0; d.g.visible = false; } }
  oeffne() { this.offen = true; this.saeule.visible = true; }
  schritt(dt: number, t: number, p: THREE.Vector3) {
    if (this.offen) { this.zu.value *= Math.exp(-2.5 * dt); if (this.zu.value < .01) this.schild.visible = false; this.hell.value = .5 * Math.max(0, Math.min(1, (Math.hypot(p.x - this.saeule.position.x, p.z - this.saeule.position.z) - 110) / 420)); this.saeule.rotation.y = Math.atan2(p.x - this.saeule.position.x, p.z - this.saeule.position.z); } this.blitz.intensity *= Math.exp(-5 * dt);
    for (const g of this.gen) if (g.leben > 0) { g.blitz *= Math.exp(-9 * dt); g.g.scale.setScalar(1 + g.blitz * .14 + Math.sin(t * 5 + g.gen) * .03); g.g.children[1].rotation.set(t * .9, t * 1.3 + g.gen, 0); }
    for (const k of this.tuerme) { k.g.visible = k.leben > 0 && A.copy(k.p).sub(p).lengthSq() < 1.1e6; k.blitz *= Math.exp(-9 * dt); k.g.scale.setScalar(1.25 * (1 + k.blitz * .25)); }
    this.kreuzer.forEach((k, i) => { k.position.y += Math.sin(t * .3 + i * 2) * dt * 2; });
  }
}
