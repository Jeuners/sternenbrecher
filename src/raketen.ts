// Zielsuchraketen: eine Salve verteilt sich auf alle markierten Gegner, schert aus und dreht dann ein.
import * as THREE from 'three/webgpu';
import type { Partikel } from './effekte';
import { leucht } from './panzer';

export interface Rakete { an: boolean; g: THREE.Mesh; v: THREE.Vector3; alter: number; warte: number; ziel: any; ort: () => THREE.Vector3 | null }
const LADEN = 6.5, A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), VOR = new THREE.Vector3(0, 0, -1);
export class Raketen {
  g = new THREE.Group(); l: Rakete[] = []; ladung = 1;
  constructor() { const geo = new THREE.CapsuleGeometry(.14, 1.5, 4, 10).rotateX(Math.PI / 2), m = leucht(7, 5.4, 3.6, false); for (let i = 0; i < 6; i++) { const g = new THREE.Mesh(geo, m); g.visible = false; g.frustumCulled = false; this.g.add(g); this.l.push({ an: false, g, v: new THREE.Vector3(), alter: 0, warte: 0, ziel: null, ort: () => null }); } }
  leer() { for (const r of this.l) { r.an = false; r.g.visible = false; } this.ladung = 1; }
  /** Feuert auf bis zu sechs Ziele. Gibt die Zahl der Raketen zurück. */
  salve(ziele: { ziel: any; ort: () => THREE.Vector3 | null }[]) {
    if (this.ladung < 1 || !ziele.length) return 0; this.ladung = 0; const n = Math.min(6, ziele.length);
    for (let i = 0; i < n; i++) Object.assign(this.l[i], ziele[i], { an: true, alter: 0, warte: i * .075 }); return n;
  }
  schritt(dt: number, kam: THREE.Object3D, vor: number, teil: Partikel, start: (seite: number) => void, treffer: (ziel: any, p: THREE.Vector3) => void) {
    this.ladung = Math.min(1, this.ladung + dt / LADEN);
    this.l.forEach((r, i) => {
      if (!r.an) return; if (r.warte > 0) { if ((r.warte -= dt) > 0) return; const s = i % 2 ? 1 : -1; r.g.position.set(s * 3, -2.4, -6).applyQuaternion(kam.quaternion).add(kam.position); r.v.set(s * (50 + i * 14), 26 + (i % 3) * 16, -120).applyQuaternion(kam.quaternion); r.g.visible = true; start(s); }
      r.alter += dt; const z = r.ort(); if (r.alter > 2.6 || (!z && r.alter > 1.2)) { r.an = false; r.g.visible = false; return; }
      const tempo = 120 + 420 * Math.min(1, r.alter / .7); if (z) { A.copy(z).sub(r.g.position); const d = A.length(); if (d < tempo * dt + 7) { r.an = false; r.g.visible = false; treffer(r.ziel, r.g.position); return; } B.copy(r.v).normalize().lerp(A.divideScalar(d), 1 - Math.exp(-dt * (2 + r.alter * 22))).normalize(); r.v.copy(B); } else r.v.normalize(); r.v.multiplyScalar(tempo);
      r.g.position.addScaledVector(r.v, dt); r.g.position.z -= vor * dt; r.g.quaternion.copy(Q.setFromUnitVectors(VOR, B.copy(r.v).normalize())); const q = r.g.position;
      for (let k = 0; k < 12; k++) { const f = k / 12 * dt; teil.neu(q.x - r.v.x * f, q.y - r.v.y * f, q.z - (r.v.z - vor) * f + .9, (Math.random() - .5) * 5, (Math.random() - .5) * 5, -vor * .3, .28 + Math.random() * .4, .9 + Math.random() * .7, 1.7, .85, .4); }
    });
  }
}
