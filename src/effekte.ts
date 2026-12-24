// Partikel (rechnet die Grafikkarte aus Startwerten), Geschosse, Trümmer und Kamerawackeln.
import * as THREE from 'three/webgpu';
import { biegTSL } from './bogen';
import { attribute, cameraProjectionMatrix, cameraViewMatrix, exp, float, mix, positionGeometry, smoothstep, uniform, uv, varying, vec3, vec4 } from 'three/tsl';

const MAX = 24000;
export class Partikel {
  feuer?: { explosion(p: THREE.Vector3, g?: number, vz?: number): void };
  netz: THREE.Mesh; zeit = uniform(0); private a: THREE.InstancedBufferAttribute[]; private kopf = 0; private von = -1; private zahl = 0;
  constructor() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = MAX;
    this.a = ['ort', 'schub', 'art'].map(n => { const b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }); this.a[0].array.fill(-1e4);
    const ort: any = attribute('ort', 'vec4'), schub: any = attribute('schub', 'vec4'), art: any = attribute('art', 'vec4');  // ort+Geburt, Geschwindigkeit+Leben, Farbe+Größe
    const alter: any = this.zeit.sub(ort.w), f: any = alter.div(schub.w).clamp(0, 1), lebt = alter.greaterThanEqual(0).and(alter.lessThan(schub.w));
    const bremse: any = float(1).sub(exp(alter.mul(-2.2))).div(2.2), p0: any = ort.xyz.add(schub.xyz.mul(bremse)), p: any = p0.add(biegTSL(p0.z));
    const mitte: any = (cameraViewMatrix as any).mul(vec4(p, 1)), gr: any = art.w.mul(mix(float(.55), float(1.5), f.sqrt())).mul(lebt.select(1, 0));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.fog = false;
    m.vertexNode = (cameraProjectionMatrix as any).mul(vec4(mitte.xy.add(positionGeometry.xy.mul(gr)), mitte.z, 1));
    const ff: any = varying(f), farbe: any = varying(art.xyz), d: any = uv().sub(.5).length().mul(2), rund: any = smoothstep(1, 0, d);
    // heiß (weißlich) zu Farbe zu dunkel
    m.colorNode = mix(farbe.mul(1.6).add(vec3(.25)), farbe.mul(.35), ff.sqrt()).mul(rund.pow(2)).mul(float(1).sub(ff).pow(1.4)); m.opacityNode = float(1);
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = 5;
  }
  neu(x: number, y: number, z: number, vx: number, vy: number, vz: number, leben: number, gr: number, r: number, g: number, b: number, warte = 0) {
    const k = this.kopf * 4; const [A, B, C] = this.a.map(q => q.array as Float32Array);
    A[k] = x; A[k + 1] = y; A[k + 2] = z; A[k + 3] = this.zeit.value + warte; B[k] = vx; B[k + 1] = vy; B[k + 2] = vz; B[k + 3] = leben; C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = gr;
    if (this.von < 0) this.von = this.kopf; this.zahl++; this.kopf = (this.kopf + 1) % MAX;
  }
  wolke(p: THREE.Vector3, n: number, tempo: number, leben: number, gr: number, f: [number, number, number], vz = 0) {
    for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, w = Math.random() * 6.283, s = Math.sqrt(1 - u * u), t = tempo * (.15 + Math.random()); this.neu(p.x, p.y, p.z, Math.cos(w) * s * t, u * t, Math.sin(w) * s * t + vz, leben * (.4 + Math.random() * .8), gr * (.4 + Math.random()), ...f); }
  }
  explosion(p: THREE.Vector3, g = 1, vz = 0) {
    this.feuer?.explosion(p, g, vz); this.wolke(p, 110 * g, 80 * g, 1.1, .55, [5, 2.2, .6], vz); this.wolke(p, 30 * g, 34 * g, 1.6, .9, [5, 1.6, .35], vz); this.wolke(p, 1, 1, .2, 34 * g, [2.4, 1.4, .7], vz);
  }
  funken(p: THREE.Vector3, n = 24, f: [number, number, number] = [5, 2.4, .7], vz = 0) { this.wolke(p, n, 48, .5, .5, f, vz); }
  schritt(t: number) {
    this.zeit.value = t; if (this.von < 0) return;
    for (const q of this.a) { q.clearUpdateRanges(); if (this.zahl < MAX && this.von + this.zahl <= MAX) q.addUpdateRange(this.von * 4, this.zahl * 4); q.needsUpdate = true; }
    this.von = -1; this.zahl = 0;
  }
}

export interface Schuss { an: boolean; p: THREE.Vector3; v: THREE.Vector3; rest: number; art: 'spieler' | 'token' | 'rot' | 'freund'; ziel?: any }
export class Geschosse {
  l: Schuss[] = []; netz: THREE.InstancedMesh; kugel: THREE.InstancedMesh; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private vor = new THREE.Vector3(0, 0, 1); private r = new THREE.Vector3(); private c = new THREE.Color();
  constructor(n = 160) {
    for (let i = 0; i < n; i++) this.l.push({ an: false, p: new THREE.Vector3(), v: new THREE.Vector3(), rest: 0, art: 'token' });
    const m = () => { const x = new THREE.MeshBasicNodeMaterial({ color: 0xffffff }); x.fog = false; return x; };
    this.netz = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m(), n); this.kugel = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), m(), n);
    for (const x of [this.netz, this.kugel]) { x.frustumCulled = false; for (let i = 0; i < n; i++) x.setColorAt(i, this.c.setRGB(1, 1, 1)); x.count = 0; }
  }
  neu(p: THREE.Vector3, v: THREE.Vector3, art: Schuss['art'], rest = 2, ziel?: any) { const s = this.l.find(x => !x.an); if (!s) return; s.an = true; s.p.copy(p); s.v.copy(v); s.art = art; s.rest = rest; s.ziel = ziel; }
  leeren() { this.l.forEach(s => s.an = false); }
  schritt(dt: number, t: number, je: (s: Schuss) => void) {
    let a = 0, b = 0;
    for (const s of this.l) { if (!s.an) continue; s.p.addScaledVector(s.v, dt); s.rest -= dt; if (s.rest <= 0) s.an = false; else je(s); if (!s.an) continue;
      if (s.art === 'token') { this.q.setFromAxisAngle(this.r.set(.3, .8, .5).normalize(), t * 9 + s.p.x); this.M.compose(s.p, this.q, this.s.setScalar(1.25)); this.kugel.setMatrixAt(a, this.M); this.kugel.setColorAt(a++, this.c.setRGB(7, 2.3, .5)); }
      else { this.q.setFromUnitVectors(this.vor, this.r.copy(s.v).normalize()); this.M.compose(s.p, this.q, this.s.set(.28, .28, s.art === 'rot' ? 26 : 20)); this.netz.setMatrixAt(b, this.M); this.netz.setColorAt(b++, s.art === 'rot' ? this.c.setRGB(9, .5, .4) : s.art === 'freund' ? this.c.setRGB(1, 7, 2.4) : this.c.setRGB(1.2, 4.5, 9)); } }
    this.kugel.count = a; this.netz.count = b; for (const x of [this.netz, this.kugel]) { x.instanceMatrix.needsUpdate = true; x.instanceColor!.needsUpdate = true; }
  }
}

export class Truemmer {
  netz: THREE.InstancedMesh; private l: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; g: THREE.Vector3; t: number }[] = []; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private k = 0;
  constructor(m: THREE.Material, n = 140) { this.netz = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, n); this.netz.frustumCulled = false; for (let i = 0; i < n; i++) { this.l.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), g: new THREE.Vector3(), t: 0 }); this.netz.setMatrixAt(i, this.M.makeScale(0, 0, 0)); } }
  neu(p: THREE.Vector3, n: number, tempo: number, vz = 0) { const z = () => Math.random() * 2 - 1; for (let i = 0; i < n; i++) { const s = this.l[this.k++ % this.l.length]; s.p.copy(p); s.v.set(z() * tempo, z() * tempo, z() * tempo + vz); s.w.set(z() * 9, z() * 9, z() * 9); s.g.set(.4 + Math.random() * 2.2, .2 + Math.random(), .4 + Math.random() * 2.8); s.t = 2.5; } }
  schritt(dt: number) { this.l.forEach((s, i) => { if (s.t <= 0) return; s.t -= dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; if (s.t <= 0) this.M.makeScale(0, 0, 0); else this.M.compose(s.p, this.q.setFromEuler(s.r), s.g); this.netz.setMatrixAt(i, this.M); }); this.netz.instanceMatrix.needsUpdate = true; }
}

export class Wackeln { staerke = 0; stoss(s: number) { this.staerke = Math.min(1.4, this.staerke + s); } schritt(dt: number, t: number, grund: number) { this.staerke *= Math.exp(-3.2 * dt); const a = this.staerke * this.staerke * .05 + grund; return [Math.sin(t * 61) * a + Math.sin(t * 37.3) * a * .7, Math.sin(t * 53.7) * a + Math.cos(t * 41.1) * a * .7, Math.sin(t * 47.9) * a * .8]; } }
