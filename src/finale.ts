// Das Ende der Festung: Zerlegung in Klötze, Feuerball, Druckwelle, Schriftzug aus Trümmern, Sog.
import * as THREE from 'three/webgpu';
import { float, hash, instanceIndex, mix, mx_fractal_noise_float, normalView, positionLocal, positionViewDirection, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { zufall } from './panzer';
import { TEILE, GROESSE } from './kerlchen';
import type { Lager } from './schiffe';

const SCHRIFT: Record<string, string> = { F: '11111100001000011110100001000010000', R: '11110100011000111110101001001010001', O: '01110100011000110001100011000101110', H: '10001100011000111111100011000110001', E: '11111100001000011110100001000011111', S: '01111100001000001110000010000111110', N: '10001110011010110011100011000110001', U: '10001100011000110001100011000101110', '2': '01110100010000100110010001000011111', '0': '01110100011001110101110011000101110', '7': '11111000010001000100010000100001000' };
/** Feuerball: brodelnde Kugel, die mit f (0..1) aufreißt und verglüht. */
export function feuerball(farbe: [number, number, number] = [1, .36, .09]) {
  const f = uniform(0), t = uniform(0), saat = uniform(Math.random() * 50), n: any = mx_fractal_noise_float((positionLocal as any).normalize().mul(3.4).add(saat).add(vec3(0, t.mul(.35), t.mul(.2))), 5), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.fog = false; m.positionNode = (positionLocal as any).mul(float(1).add(n.mul(.32))); const heiss: any = n.mul(.6).add(.55).sub((f as any).mul(.95)), rand: any = (normalView as any).dot(positionViewDirection).abs();
  m.colorNode = mix(vec3(...farbe).mul(vec3(.16, .07, .05)), vec3(...farbe).mul(vec3(2.4, 1.5, 1)), smoothstep(.02, .4, heiss)).add(vec3(5, 3.2, 1.6).mul(smoothstep(.45, .85, heiss))); m.opacityNode = smoothstep(-.12, .16, heiss).mul(smoothstep(.0, .45, rand)).mul(float(1).sub((f as any).pow(5)));
  const g = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 24), m); g.visible = false; g.renderOrder = 4; return { g, f, t };
}
interface Klotz { p: THREE.Vector3; d: THREE.Vector3; v: number; w: THREE.Vector3; ab: number; glied: THREE.Vector3; ziel: THREE.Vector3 | null; r: number }
export const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

export class Finale {
  g = new THREE.Group(); private k: Klotz[] = []; private netz: THREE.InstancedMesh; private glut = uniform(0); private baelle: { b: ReturnType<typeof feuerball>; ab: number; o: THREE.Vector3; gr: number }[] = []; private welle: THREE.Mesh; private wf = uniform(0); private loch: THREE.Group; private scheibe = uniform(0); private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private v = new THREE.Vector3(); glieder: { ab: number; o: THREE.Vector3 }[] = [];
  static TEXT = 7.1; static SOG = 23.6;
  constructor(l: Lager, schlag: number) {
    const S = GROESSE, z = zufall(77), z1 = () => z() * 2 - 1, c = .5;
    TEILE.forEach(([x, y, b, h, t], ti) => {
      const nx = Math.round(b / c), ny = Math.round(h / c), nz = Math.round(t / c), mitte = new THREE.Vector3(x, y, 0).multiplyScalar(S), ab = ti === 0 ? 0 : (ti + 1) * schlag; if (ti) this.glieder.push({ ab, o: mitte });
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { const p = new THREE.Vector3(x + ((i + .5) / nx - .5) * b, y + ((j + .5) / ny - .5) * h, ((k + .5) / nz - .5) * t).multiplyScalar(S), d = p.clone().sub(ti ? mitte : this.v.set(0, .5 * S, 0)); d.add(this.v.set(z1(), z1(), z1()).multiplyScalar(S * .9)).normalize(); this.k.push({ p, d, v: 1800 + z() * z() * 7600, w: new THREE.Vector3(z1(), z1(), z1()).multiplyScalar(2.6), ab, glied: ti ? mitte.clone().setZ(300).normalize().multiplyScalar(1500) : new THREE.Vector3(), ziel: null, r: z() }); }
    });
    // Schriftzug als Pixelschrift aus Klötzen
    const punkte: THREE.Vector3[] = [], C = 76, zeile = (w: string, fein: number, y0: number) => { const B = w.length * 6 - 1; [...w].forEach((ch, a) => { const m = SCHRIFT[ch]; if (m) for (let r = 0; r < 7; r++) for (let s = 0; s < 5; s++) if (m[r * 5 + s] === '1') for (let i = 0; i < fein; i++) for (let j = 0; j < fein; j++) punkte.push(new THREE.Vector3(((a * 6 + s - B / 2) * fein + i + .5) * C, y0 - (r * fein + j) * C, 1500)); }); };
    zeile('FROHES NEUES', 2, 2350); zeile('2027', 4, 850);
    while (this.k.length < punkte.length + 60) { const q = this.k[z() * 1500 | 0]; this.k.push({ ...q, d: new THREE.Vector3(z1(), z1(), z1()).normalize(), v: 1800 + z() * 5000 }); }
    const reihe = this.k.map((_, i) => i).sort(() => z() - .5); punkte.forEach((p, i) => { this.k[reihe[i]].ziel = p; });
    const m = new THREE.MeshStandardNodeMaterial({ metalness: .35, roughness: .6 }), u: any = uv(), zf: any = hash(instanceIndex), fl: any = texture(l.borg.flaeche, u.mul(.3).add(vec2(zf, zf.mul(7.3)))), rand: any = u.sub(.5).abs(), kante: any = smoothstep(.43, .5, rand.x.max(rand.y));
    m.colorNode = vec3(.8, .25, .11).mul(fl.r.mul(1.3).add(.2)).mul(fl.g); m.emissiveNode = vec3(3.4, 1, .3).mul(kante).mul(.7).add(vec3(2.4, .8, .22).mul(fl.b)).add(vec3(3.6, 1.55, .55).mul(this.glut)); m.fog = false;
    this.netz = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, this.k.length); this.netz.frustumCulled = false; this.g.add(this.netz);
    const ball = (ab: number, o: THREE.Vector3, gr: number, f?: [number, number, number]) => { const b = feuerball(f); b.g.position.copy(o); this.g.add(b.g); this.baelle.push({ b, ab, o, gr }); }; ball(0, new THREE.Vector3(0, .5 * S, 0), 5200); ball(.12, new THREE.Vector3(700, 900, 900), 3000, [1, .55, .2]); this.glieder.forEach(q => ball(q.ab, q.o.clone().add(this.v.copy(q.o).setZ(300).normalize().multiplyScalar(1500 * q.ab)), 1300));
    const wm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), d: any = uv().sub(.5).length().mul(2); wm.fog = false; wm.colorNode = vec3(1.5, .7, .3).mul(smoothstep(.86, .98, d).mul(smoothstep(1, .97, d))).mul(float(1).sub(this.wf).pow(1.6)); this.welle = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wm); this.welle.rotation.set(-1.25, .2, 0); this.g.add(this.welle);
    // Das entstehende schwarze Loch
    this.loch = new THREE.Group(); const sm = new THREE.MeshBasicMaterial({ color: 0 }); sm.fog = false; this.loch.add(new THREE.Mesh(new THREE.SphereGeometry(520, 48, 32), sm)); const rm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), rv: any = uv().sub(.5), rr: any = rv.length().mul(2), wi: any = rv.y.atan(rv.x), wirbel: any = mx_fractal_noise_float(vec3(rr.mul(9), wi.add(this.scheibe.mul(2.2).div(rr.add(.12))).sin().mul(2), wi.add(this.scheibe.mul(2.2).div(rr.add(.12))).cos().mul(2)), 3);
    rm.fog = false; rm.colorNode = mix(vec3(3.6, 2.4, 1.4), vec3(1.6, .4, .08), smoothstep(.2, .9, rr)).mul(wirbel.mul(.7).add(.75)).mul(smoothstep(.2, .27, rr)).mul(smoothstep(1, .45, rr)); const ring = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200), rm); ring.rotation.x = -1.18; const auf = new THREE.Mesh(ring.geometry, rm); auf.scale.setScalar(.62); auf.position.z = -30; this.loch.add(ring, auf); this.loch.position.set(0, 380, 1500); this.g.add(this.loch); this.zurueck();
  }
  zurueck() { this.g.visible = false; this.baelle.forEach(b => b.b.g.visible = false); this.loch.visible = false; }
  /** t: Sekunden seit dem Einschlag, puls: 0..1 im Takt. */
  schritt(t: number, puls: number) {
    this.g.visible = t >= 0; if (t < 0) return; const { M, q, e, s, v } = this, form = Finale.TEXT;
    this.glut.value = smooth((t - form) / 2) * (.2 + puls * .34) * (1 - smooth((t - Finale.SOG) / 3));
    this.k.forEach((k, i) => {
      const a = Math.max(0, t - k.ab), weg = k.v * (1 - Math.exp(-1.5 * a)) * .62 + a * k.v * .05, dreh = (1 - Math.exp(-.5 * a)) * 5; v.copy(k.p).addScaledVector(k.glied, Math.min(t, k.ab) + (a ? (1 - Math.exp(-a)) : 0)).addScaledVector(k.d, weg); let gr = GROESSE * .5 * .94, f = 0;
      if (k.ziel) { f = smooth((t - form + 1.5 - k.r * 1.5) / 2.4); v.lerp(k.ziel, f); gr += (70 - gr) * f; if (f > .98) v.z += Math.sin(t * 1.3 + k.ziel.x * .0012) * 60; }
      else gr *= 1 - smooth((t - form + 2.4 - k.r) / 2.2);
      if (t > Finale.SOG) { const g = Math.min(1, Math.max(0, (t - Finale.SOG - k.r * 2.6) / 3.2)), x = v.x, y = v.y - 380, R = Math.hypot(x, y) * (1 - g) ** 1.4, w = Math.atan2(y, x) + g * g * 7; v.set(Math.cos(w) * R, 380 + Math.sin(w) * R * (1 - g * .6), v.z + (1500 - v.z) * g); gr *= 1 - g; f *= 1 - g; }
      e.set(k.w.x * dreh * (1 - f), k.w.y * dreh * (1 - f), k.w.z * dreh * (1 - f)); M.compose(v, q.setFromEuler(e), s.setScalar(Math.max(.001, gr))); this.netz.setMatrixAt(i, M); }); this.netz.instanceMatrix.needsUpdate = true;
    for (const b of this.baelle) { const a = t - b.ab, L = b.gr > 2000 ? 5.6 : 2.4; b.b.g.visible = a > 0 && a < L; if (!b.b.g.visible) continue; b.b.f.value = (a / L) ** .8; b.b.t.value = a; b.b.g.scale.setScalar(b.gr * (.12 + .88 * (1 - Math.exp(-a * 2.1))) * (1 + a * .05)); }
    this.wf.value = Math.min(1, t / 3.4); this.welle.visible = t < 3.4; this.welle.scale.setScalar(1500 + 30000 * (1 - Math.exp(-t * .75)));
    const L = smooth((t - Finale.SOG + .6) / 5); this.loch.visible = L > 0; this.loch.scale.setScalar(.02 + L * 1.35); this.scheibe.value = t;
  }
}
