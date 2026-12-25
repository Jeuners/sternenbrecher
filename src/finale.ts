// Das Ende der Festung: Zerlegung in Klötze, Feuerball, Druckwelle, Schriftzug aus Trümmern, Sog.
import * as THREE from 'three/webgpu';
import { T } from './sprache';
import { hash, instanceIndex, mix, mx_fractal_noise_float, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { plasmaring, Schweife, Splitter, Volumen, type Quelle } from './explosion';
import { zufall } from './panzer';
import { BRUCH, GROESSE, TEILE } from './kerlchen';
import type { Lager } from './schiffe';

const SCHRIFT: Record<string, string> = { A: '01110100011000111111100011000110001', P: '11110100011000111110100001000010000', Y: '10001100010101000100001000010000100', W: '10001100011000110101101011101110001', F: '11111100001000011110100001000010000', R: '11110100011000111110101001001010001', O: '01110100011000110001100011000101110', H: '10001100011000111111100011000110001', E: '11111100001000011110100001000011111', S: '01111100001000001110000010000111110', N: '10001110011010110011100011000110001', U: '10001100011000110001100011000101110', '2': '01110100010000100110010001000011111', '0': '01110100011001110101110011000101110', '7': '11111000010001000100010000100001000' };
interface Klotz { p: THREE.Vector3; d: THREE.Vector3; v: number; w: THREE.Vector3; ab: number; glied: THREE.Vector3; ziel: THREE.Vector3 | null; r: number }
export const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

// Drehbuch: Sekunden nach dem Einschlag, alles auf Schlägen der Musik (0,4444 s). Orte in Einheiten der Station.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), B = 4 / 9;
export const TREFFER = [ // ab, Ort, Feuerball, Loch in der Hülle, Dauer
  { ab: 0, p: V(0, 500, 1750), r: 1500, loch: 950, lang: 3.4 }, { ab: B, p: V(-3150, 266, 300), r: 1050, loch: 0, lang: 2.6 }, { ab: 2 * B, p: V(3150, 266, 300), r: 1050, loch: 0, lang: 2.6 }, { ab: 3 * B, p: V(-1500, 2350, 900), r: 1000, loch: 700, lang: 2.6 },
  { ab: 5 * B, p: V(1560, 1180, 2050), r: 1050, loch: 640, lang: 2.8 }, { ab: 6 * B, p: V(300, 2100, 1900), r: 800, loch: 620, lang: 2.4 }, { ab: 7 * B, p: V(2750, -350, 1700), r: 1150, loch: 820, lang: 2.8 },
  ...[-3.3, -1.75, 1.75, 3.3].map((x, i) => ({ ab: BRUCH.beine[i], p: V(x * 760, -1560, 250), r: 1050, loch: 420, lang: 2.7 })) ];
const E = BRUCH.ende, QUELLEN: Quelle[] = [...TREFFER.map(t => ({ ab: t.ab, p: t.p.clone().divideScalar(1000), r: t.r / 1000, lang: t.lang })), { ab: 0, p: V(0, .42, 0), r: 2.1, lang: 8, heiss: 1.2 },
  { ab: E, p: V(0, .42, .2), r: 4.7, lang: 6.6, heiss: 1.2 }, { ab: E + .1, p: V(-2.9, 1.7, .9), r: 2.8, lang: 5.6, heiss: 1.18 }, { ab: E + .2, p: V(3, -.7, 1.2), r: 3, lang: 5.8, heiss: 1.18 }, { ab: E + .3, p: V(.8, 3.3, -.3), r: 2.6, lang: 5.4, heiss: 1.3 }, { ab: E + .24, p: V(-1.2, -2.7, .6), r: 2.5, lang: 5.2, heiss: 1.3 },
  { ab: E + 2 * B, p: V(-6.2, -.9, 1.5), r: 1.5, lang: 3 }, { ab: E + 4 * B, p: V(5.8, 3.1, -.6), r: 1.7, lang: 3 }, { ab: E + 6 * B, p: V(-4.3, 4.2, .9), r: 1.4, lang: 2.8 }];

export class Finale {
  volumen: Volumen; private splitter: Splitter; private schweife: Schweife; private ringe: { r: ReturnType<typeof plasmaring>; ab: number; lang: number; gr: number }[] = []; feuer = new THREE.PointLight(0xff8a3a, 0, 0, 0); druck = 0;
  g = new THREE.Group(); private k: Klotz[] = []; private netz: THREE.InstancedMesh; private glut = uniform(0); private loch: THREE.Group; private scheibe = uniform(0); private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private v = new THREE.Vector3(); 
  static TEXT = 12.444; static ENDE = E; static SOG = 23.6;
  constructor(l: Lager, tiefe: any) {
    this.volumen = new Volumen(tiefe); this.volumen.quellen = QUELLEN;
    const S = GROESSE, z = zufall(77), z1 = () => z() * 2 - 1, c = .5;
    TEILE.forEach(([x, y, b, h, t], ti) => {
      const nx = Math.round(b / c), ny = Math.round(h / c), nz = Math.round(t / c), mitte = new THREE.Vector3(x, y, 0).multiplyScalar(S), ab = E;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { const p = new THREE.Vector3(x + ((i + .5) / nx - .5) * b, y + ((j + .5) / ny - .5) * h, ((k + .5) / nz - .5) * t).multiplyScalar(S), d = p.clone().sub(ti ? mitte : this.v.set(0, .5 * S, 0)); d.add(this.v.set(z1(), z1(), z1()).multiplyScalar(S * .9)).normalize(); this.k.push({ p, d, v: 1800 + z() * z() * 7600, w: new THREE.Vector3(z1(), z1(), z1()).multiplyScalar(2.6), ab, glied: ti ? mitte.clone().setZ(300).normalize().multiplyScalar(1500) : new THREE.Vector3(), ziel: null, r: z() }); }
    });
    // Schriftzug als Pixelschrift aus Klötzen
    const punkte: THREE.Vector3[] = [], C = 76, zeile = (w: string, fein: number, y0: number) => { const B = w.length * 6 - 1; [...w].forEach((ch, a) => { const m = SCHRIFT[ch]; if (m) for (let r = 0; r < 7; r++) for (let s = 0; s < 5; s++) if (m[r * 5 + s] === '1') for (let i = 0; i < fein; i++) for (let j = 0; j < fein; j++) punkte.push(new THREE.Vector3(((a * 6 + s - B / 2) * fein + i + .5) * C, y0 - (r * fein + j) * C, 1500)); }); };
    zeile(T('FROHES NEUES'), 2, 2350); zeile('2027', 4, 850);
    while (this.k.length < punkte.length + 60) { const q = this.k[z() * 1500 | 0]; this.k.push({ ...q, d: new THREE.Vector3(z1(), z1(), z1()).normalize(), v: 1800 + z() * 5000 }); }
    const reihe = this.k.map((_, i) => i).sort(() => z() - .5); punkte.forEach((p, i) => { this.k[reihe[i]].ziel = p; });
    const m = new THREE.MeshStandardNodeMaterial({ metalness: .35, roughness: .6 }), u: any = uv(), zf: any = hash(instanceIndex), fl: any = texture(l.borg.flaeche, u.mul(.3).add(vec2(zf, zf.mul(7.3)))), rand: any = u.sub(.5).abs(), kante: any = smoothstep(.43, .5, rand.x.max(rand.y));
    m.colorNode = vec3(.8, .25, .11).mul(fl.r.mul(1.3).add(.2)).mul(fl.g); m.emissiveNode = vec3(3.4, 1, .3).mul(kante).mul((this.glut as any).mul(.9).add(.04)).add(vec3(2.4, .8, .22).mul(fl.b)).add(vec3(3.6, 1.55, .55).mul(this.glut)); m.fog = false;
    this.netz = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, this.k.length); this.netz.frustumCulled = false; this.g.add(this.netz);
    this.splitter = new Splitter([...TREFFER.map(t => ({ ab: t.ab, p: t.p, r: 500, zahl: 420, tempo: 1500 })), { ab: E, p: V(0, 418, 0), r: 3200, zahl: 6500, tempo: 4200 }]); this.schweife = new Schweife([...TREFFER.map(t => ({ ab: t.ab, p: t.p, zahl: 9, tempo: 2100, breit: 95 })), { ab: E, p: V(0, 418, 0), zahl: 90, tempo: 5600, breit: 210 }]); this.g.add(this.splitter.netz, this.schweife.netz);
    for (const [ab, lang, gr, rx, ry, f] of [[0, 2.6, 15000, -1.2, .25, [1.5, .62, .2]], [E, 4.6, 52000, -1.3, .16, [1.7, .7, .24]], [E + .22, 4, 34000, -1.0, -.5, [.5, .8, 1.5]]] as [number, number, number, number, number, [number, number, number]][]) { const r = plasmaring(f); r.g.rotation.set(rx, ry, 0); r.g.position.y = 418; r.g.renderOrder = 4; this.ringe.push({ r, ab, lang, gr }); this.g.add(r.g); }
    this.feuer.position.set(0, 418, 0); this.g.add(this.feuer);
    // Das entstehende schwarze Loch
    this.loch = new THREE.Group(); const sm = new THREE.MeshBasicMaterial({ color: 0 }); sm.fog = false; this.loch.add(new THREE.Mesh(new THREE.SphereGeometry(520, 48, 32), sm)); const rm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), rv: any = uv().sub(.5), rr: any = rv.length().mul(2), wi: any = rv.y.atan(rv.x), wirbel: any = mx_fractal_noise_float(vec3(rr.mul(9), wi.add(this.scheibe.mul(2.2).div(rr.add(.12))).sin().mul(2), wi.add(this.scheibe.mul(2.2).div(rr.add(.12))).cos().mul(2)), 3);
    rm.fog = false; rm.colorNode = mix(vec3(3.6, 2.4, 1.4), vec3(1.6, .4, .08), smoothstep(.2, .9, rr)).mul(wirbel.mul(.7).add(.75)).mul(smoothstep(.2, .27, rr)).mul(smoothstep(1, .45, rr)); const ring = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200), rm); ring.rotation.x = -1.18; const auf = new THREE.Mesh(ring.geometry, rm); auf.scale.setScalar(.62); auf.position.z = -30; this.loch.add(ring, auf); this.loch.position.set(0, 380, 1500); this.g.add(this.loch); this.zurueck();
  }
  zurueck() { this.g.visible = false; this.feuer.intensity = 0; this.loch.visible = false; this.ringe.forEach(r => r.r.g.visible = false); }
  /** t: Sekunden seit dem Einschlag, puls: 0..1 im Takt. */
  schritt(t: number, puls: number) {
    this.g.visible = t >= 0; if (t < 0) return; const { M, q, e, s, v } = this, form = Finale.TEXT; this.splitter.zeit.value = this.schweife.zeit.value = t; this.splitter.netz.visible = t < 17; this.schweife.netz.visible = t < 13; this.netz.visible = t > E;
    this.feuer.intensity = t < E ? .3 + 1.1 * TREFFER.reduce((a, q) => a + (t > q.ab ? Math.exp(-(t - q.ab) * 2.6) : 0), 0) + 2.4 * this.druck : 3.2 * Math.exp(-(t - E) * .8);
    for (const r of this.ringe) { const f = (t - r.ab) / r.lang; r.r.g.visible = f > 0 && f < 1; if (r.r.g.visible) { r.r.f.value = f; r.r.g.scale.setScalar(300 + r.gr * (1 - Math.exp(-f * 2.2)) * 1.1); } }
    this.glut.value = smooth((t - form) / 2) * (.2 + puls * .34) * (1 - smooth((t - Finale.SOG) / 3));
    this.k.forEach((k, i) => {
      const a = Math.max(0, t - k.ab), weg = k.v * (1 - Math.exp(-1.5 * a)) * .62 + a * k.v * .05, dreh = (1 - Math.exp(-.5 * a)) * 5; v.copy(k.p).addScaledVector(k.glied, Math.min(t, k.ab) + (a ? (1 - Math.exp(-a)) : 0)).addScaledVector(k.d, weg); let gr = GROESSE * .5 * (.25 + k.r * k.r * .55) * Math.min(1, a * 1.2), f = 0;
      if (k.ziel) { f = smooth((t - form + 1.5 - k.r * 1.5) / 2.4); v.lerp(k.ziel, f); gr += (70 - gr) * f; if (f > .98) v.z += Math.sin(t * 1.3 + k.ziel.x * .0012) * 60; }
      else gr *= 1 - smooth((t - form + 2.4 - k.r) / 2.2);
      if (t > Finale.SOG) { const g = Math.min(1, Math.max(0, (t - Finale.SOG - k.r * 2.6) / 3.2)), x = v.x, y = v.y - 380, R = Math.hypot(x, y) * (1 - g) ** 1.4, w = Math.atan2(y, x) + g * g * 7; v.set(Math.cos(w) * R, 380 + Math.sin(w) * R * (1 - g * .6), v.z + (1500 - v.z) * g); gr *= 1 - g; f *= 1 - g; }
      e.set(k.w.x * dreh * (1 - f), k.w.y * dreh * (1 - f), k.w.z * dreh * (1 - f)); M.compose(v, q.setFromEuler(e), s.setScalar(Math.max(.001, gr))); this.netz.setMatrixAt(i, M); }); this.netz.instanceMatrix.needsUpdate = true;
    const L = smooth((t - Finale.SOG + .6) / 5); this.loch.visible = L > 0; this.loch.scale.setScalar(.02 + L * 1.35); this.scheibe.value = t;
  }
  /** Kameraregie bis zum Schriftzug: Ort, Blickpunkt, Brennweite in Stationsmaßen. Gibt die Nummer der Einstellung zurück. */
  static kamera(f: number, ort: THREE.Vector3, blick: THREE.Vector3): [number, number] {
    const bar = 4 * B, u = (a: number, b: number) => (f - a) / (b - a);
    if (f < bar) { const w = u(-.9, bar); ort.set(500 - 700 * w, 200 + 200 * w, 10900 - 1500 * w); blick.set(0, 380, 0); return [0, 48]; }
    if (f < 2 * bar) { const w = u(bar, 2 * bar); ort.set(3900 - 500 * w, 300 + 700 * w, 5900 - 500 * w); blick.set(1000, 1050, 1700); return [1, 44]; }
    if (f < 3 * bar) { const w = u(2 * bar, 3 * bar); ort.set(-4300 + 900 * w, -4300 - 200 * w, 5600 - 300 * w); blick.set(250, -900, 200); return [2, 54]; }
    if (f < E) { const w = u(3 * bar, E); ort.set(-500 * w, 750, 10300 - 1500 * w * w); blick.set(0, 520, 0); return [3, 44]; }
    const w = f - E; ort.set(2300 * Math.exp(-w * .25), 900 + 1300 * Math.exp(-w * .3), 11600 + 900 * (1 - Math.exp(-w * .5))); blick.set(0, 350, 0); return [4, 62];
  }
}
