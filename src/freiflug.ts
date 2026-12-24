// Freier Flug im All: Gieren und Nicken ohne Schienen, Gegner mit eigenem Kopf, Trümmerfeld mit Zusammenstoß.
import * as THREE from 'three/webgpu';
import type { Drohne } from './graben';
import { panzerMaterial, zufall } from './panzer';
import type { Lager } from './schiffe';

const klemm = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), HOCH = new THREE.Vector3(0, 1, 0);
const tot = (v: number) => { const a = Math.abs(v); return a < .05 ? 0 : Math.sign(v) * ((a - .05) / .95) ** 1.25; };
const winkel = (w: number) => Math.atan2(Math.sin(w), Math.cos(w));

export class Freiflug {
  static WEITE = 900; an = false; gier = 0; nick = 0; vGier = 0; vNick = 0; tempo = 45; v = new THREE.Vector3(); vor = new THREE.Vector3(0, 0, -1); q = new THREE.Quaternion(); mitte = new THREE.Vector3(); draussen = false;
  beginne(p: THREE.Vector3, tiefe = 420) { this.an = true; this.gier = this.nick = this.vGier = this.vNick = 0; this.tempo = 45; this.v.set(0, 0, -45); this.mitte.copy(p); this.mitte.z -= tiefe; this.lage(); }
  zurueck() { this.an = false; this.gier = this.nick = this.vGier = this.vNick = 0; this.draussen = false; this.lage(); }
  private lage() { this.q.setFromEuler(E.set(this.nick, this.gier, 0)); this.vor.set(0, 0, -1).applyQuaternion(this.q); }
  /** Lenkt mit dem Zielpunkt: weit außen dreht schnell, die Mitte fliegt geradeaus. */
  schritt(dt: number, p: THREE.Vector3, ax: number, ay: number, schub: boolean, seite: number) {
    let g = -tot(ax) * 1.9, n = tot(ay) * 1.45; const f = 1 - Math.exp(-11 * dt);
    A.copy(this.mitte).sub(p); const d = A.length(); this.draussen = d > Freiflug.WEITE;
    if (this.draussen) { const k = klemm((d - Freiflug.WEITE) / 160, 0, 1), zg = Math.atan2(-A.x, -A.z), zn = Math.asin(klemm(A.y / d, -1, 1)); g = g * (1 - k) + klemm(winkel(zg - this.gier) * 2.2, -1.9, 1.9) * k; n = n * (1 - k) + klemm((zn - this.nick) * 2.2, -1.4, 1.4) * k; }
    this.vGier += (g - this.vGier) * f; this.vNick += (n - this.vNick) * f; this.gier = winkel(this.gier + this.vGier * dt); this.nick = klemm(this.nick + this.vNick * dt, -1.25, 1.25); this.lage();
    this.tempo += ((schub ? 235 : 125) - this.tempo) * (1 - Math.exp(-2.4 * dt)); A.copy(this.vor).multiplyScalar(this.tempo); if (seite) A.add(B.set(seite * 95, 0, 0).applyQuaternion(this.q)); this.v.lerp(A, 1 - Math.exp(-7 * dt)); p.addScaledVector(this.v, dt);
  }
  /** Autopilot der Flugleitung: dreht weich zur Festung zurück. Meldet, wenn die Lage stimmt. */
  heim(dt: number) { const f = 1 - Math.exp(-1.9 * dt); this.gier -= this.gier * f; this.nick -= this.nick * f; this.vGier *= 1 - f; this.vNick *= 1 - f; if (Math.abs(this.gier) + Math.abs(this.nick) < .002) this.gier = this.nick = 0; this.lage(); }
  /** Ort im eigenen Blickfeld: x rechts, y oben, z vorn. */
  sicht(o: THREE.Vector3, p: THREE.Vector3, ziel: THREE.Vector3) { ziel.copy(o).sub(p).applyQuaternion(E1.copy(this.q).invert()); ziel.z = -ziel.z; return ziel; }
}
const E1 = new THREE.Quaternion();

/** Ein Gegner greift an, zieht vorbei, bricht aus und kommt wieder. */
export function setzeGegner(z: Drohne, i: number, p: THREE.Vector3, flug: Freiflug, rundum: boolean) {
  const w = flug.gier + (rundum ? i * 2.4 : ((i % 5) - 2) * .34), h = flug.nick * .5 + (((i * 7) % 5) - 2) * .13, d = 430 + (i % 3) * 90;
  z.leben = 2; z.g.visible = true; z.t = i * 1.7; z.uhr = 2 + i * .45; z.p.set(-Math.sin(w) * Math.cos(h) * d, Math.sin(h) * d, -Math.cos(w) * Math.cos(h) * d).add(p); z.g.userData = { v: new THREE.Vector3().copy(p).sub(z.p).setLength(80), weg: 0, seite: new THREE.Vector3() }; z.abstand = d;
}
export function gegnerFlug(z: Drohne, dt: number, p: THREE.Vector3, v: THREE.Vector3, schuss: (z: Drohne, d: number) => void) {
  const u = z.g.userData as { v: THREE.Vector3; weg: number; seite: THREE.Vector3 }; z.t += dt; A.copy(p).addScaledVector(v, .5).sub(z.p); const d = z.abstand = z.p.distanceTo(p); u.weg -= dt;
  if (u.weg <= 0 && d < 85) { u.weg = 2.2 + Math.random() * 1.2; u.seite.set(Math.random() - .5, (Math.random() - .5) * .7, Math.random() - .5).normalize().multiplyScalar(300).add(A.clone().setLength(260)); }
  if (u.weg > 0) A.copy(u.seite); else { A.normalize(); B.set(Math.sin(z.t * 1.3), Math.cos(z.t * 1.7) * .7, Math.sin(z.t * .9)).multiplyScalar(d > 140 ? .42 : .15); A.add(B); }
  const tempo = d > 480 ? 190 : u.weg > 0 ? 118 : 88; u.v.lerp(A.setLength(tempo), 1 - Math.exp(-1.7 * dt)); z.p.addScaledVector(u.v, dt); z.g.up.copy(HOCH); z.g.lookAt(B.copy(z.p).add(u.weg > 0 ? u.v : A.copy(p).sub(z.p))); z.g.rotateZ(Math.sin(z.t * 1.6) * .35); z.blitz *= Math.exp(-9 * dt); z.g.scale.setScalar(1.55 * (1 + z.blitz * .25));
  if (u.weg <= 0 && d > 70 && d < 360 && (z.uhr -= dt) <= 0) { z.uhr = 1.6 + Math.random() * 2; schuss(z, d); }
}

/** Wrackteile zwischen den Kreuzern: geben Tempo-Gefühl, Deckung und Kollisionen. */
export class Truemmerfeld {
  g = new THREE.Group(); l: { p: THREE.Vector3; r: number }[] = [];
  constructor(l: Lager, frei: THREE.Vector3[]) {
    const z = zufall(77), geo: THREE.BufferGeometry[] = [0, 1, 2].map(k => { const b = new THREE.IcosahedronGeometry(1, 2), a = b.attributes.position; for (let i = 0; i < a.count; i++) { A.fromBufferAttribute(a, i); const s = .62 + .3 * Math.abs(Math.sin(A.x * 3.1 + k * 2) + Math.cos(A.y * 2.7 + k) * .8 + Math.sin(A.z * 4.3)) * .5; a.setXYZ(i, Math.round(A.x * s * 5) / 5, Math.round(A.y * s * 4) / 4, Math.round(A.z * s * 5) / 5); } b.computeVertexNormals(); return b; });
    const mat = panzerMaterial(l.borg, { skala: 1.6, farbe: [.16, .13, .115], glut: [5, 1.3, .3], glutStaerke: 1.1, metall: .6, rau: .8, relief: 1.4, lokal: true, foto: { a: l.fBrand, b: l.fWand, skala: 1.5, hell: 6, relief: 1.6 } });
    for (let k = 0; k < 3; k++) { const n = 46, m = new THREE.InstancedMesh(geo[k], mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) {
      const p = new THREE.Vector3(); do { const w = z() * 6.283, d = 130 + z() * 900; p.set(Math.cos(w) * d, (z() + z() - 1) * 340, -560 + Math.sin(w) * d); } while ((Math.abs(p.x) < 75 && Math.abs(p.y) < 65) || frei.some(f => Math.abs(p.x - f.x) < 110 && Math.abs(p.y - f.y) < 90 && Math.abs(p.z - f.z) < 290));
      const r = 4 + z() ** 3 * 30; q.setFromEuler(new THREE.Euler(z() * 6, z() * 6, z() * 6)); m.setMatrixAt(i, M.compose(p, q, A.set(r * (.7 + z() * .7), r * (.6 + z() * .5), r * (.7 + z() * .8)))); this.l.push({ p, r: r * .72 }); }
      m.frustumCulled = false; this.g.add(m); }
  }
  /** Stößt den Spieler aus dem Brocken und meldet den Treffer. */
  stoss(p: THREE.Vector3, v: THREE.Vector3): { ort: THREE.Vector3; r: number } | null { for (const t of this.l) { const d = p.distanceTo(t.p); if (d < t.r + 3.4) { A.copy(p).sub(t.p).normalize(); p.copy(t.p).addScaledVector(A, t.r + 4); v.addScaledVector(A, 90); return { ort: t.p, r: t.r }; } } return null; }
}
