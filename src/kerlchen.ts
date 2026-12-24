// Das Claude-Code-Kerlchen aus Klötzen: einmal als Festung (Borg-Bauart), einmal als kleine Drohne.
import * as THREE from 'three/webgpu';
import { smoothstep, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leucht, panzerMaterial, zufall } from './panzer';
import type { Lager } from './schiffe';

// Rasterteile: Mitte x/y, Breite, Höhe, Tiefe
const RUMPF = [0, .55, 8, 5, 5], ARME = [[-4.65, .35, 1.3, 1.35, 2.2], [4.65, .35, 1.3, 1.35, 2.2]], BEINE = [-3.3, -1.75, 1.75, 3.3].map(x => [x, -2.95, .85, 2, 1.9]), AUGEN = [-2.05, 2.05], AY = 1.55;
export const GROESSE = 760, TEILE = [RUMPF, ...ARME, ...BEINE];

export class Festung {
  g = new THREE.Group(); private augen: THREE.Group[] = []; private blinz = 2;
  constructor(l: Lager) {
    const S = GROESSE, z = zufall(1234), q: THREE.BufferGeometry[] = [], kante: THREE.BufferGeometry[] = [], gruen: THREE.BufferGeometry[] = [];
    const k = (l: THREE.BufferGeometry[], x: number, y: number, zz: number, b: number, h: number, t: number) => { const g = new THREE.BoxGeometry(b * S, h * S, t * S); g.translate(x * S, y * S, zz * S); l.push(g); };
    const imAuge = (x: number, y: number) => AUGEN.some(a => Math.abs(x - a) < .75) && Math.abs(y - AY) < .95;
    for (const [x, y, b, h, t] of TEILE) {
      k(q, x, y, 0, b, h, t); const vz = t / 2, d = .035;
      for (const s of [-1, 1]) for (const f of [-1, 1]) { k(kante, x + s * b / 2, y, f * vz, d, h, d); k(kante, x, y + s * h / 2, f * vz, b, d, d); k(kante, x + s * b / 2, y + f * h / 2, 0, d, d, t); }
      // Aufbauten: vorne dicht, an Seiten und oben höher
      const n = b * h * 26 | 0; for (let i = 0; i < n; i++) { const w = .05 + z() * z() * .75, v = .05 + z() * z() * .5, px = x + (z() - .5) * (b - w), py = y + (z() - .5) * (h - v), r = .03 + z() ** 3 * .3; if (x === 0 && (Math.abs(px) < .2 + w / 2 || imAuge(px, py))) continue; k(q, px, py, vz + r / 2, w, v, r); }
      const m = (h + b) * t * 5 | 0; for (let i = 0; i < m; i++) { const w = .06 + z() * z() * .5, v = .06 + z() * z() * .7, r = .04 + z() ** 4 * .3, pz = (z() - .5) * (t - v); if (z() < h / (h + b)) { const s = z() < .5 ? -1 : 1; k(q, x + s * (b / 2 + r / 2), y + (z() - .5) * (h - w), pz, r, w, v); } else { const s = z() < .7 ? 1 : -1; k(q, x + (z() - .5) * (b - w), y + s * (h / 2 + r / 2), pz, w, r, v); } }
    }
    // Der Graben: senkrechte Kerbe zwischen den Augen
    for (const s of [-1, 1]) k(kante, s * .17, .55, 2.53, .03, 5, .05); for (let i = 0; i < 14; i++) k(gruen, 0, -1.75 + i * .355, 2.52, .1, .27, .03);
    const mat = panzerMaterial(l.borg, { skala: 900, farbe: [.85, .24, .1], glut: [3, 1.5, .6], glutStaerke: 1.6, metall: .35, rau: .8, relief: 2, lokal: true, schwelle: .5, extra: (p, a) => a.mul(vec3(.3, 5, 1.6)).mul(smoothstep(330, 60, p.x.abs())).mul(smoothstep(1800, 1900, p.z)).mul(.8).add(a.mul(.16)) });
    this.g.add(new THREE.Mesh(mergeGeometries(q)!, mat), new THREE.Mesh(mergeGeometries(kante)!, leucht(5, 1.6, .55, false)), new THREE.Mesh(mergeGeometries(gruen)!, leucht(.6, 4.6, 1.5, false)));
    const schwarz = new THREE.MeshBasicMaterial({ color: 0x010302 }); schwarz.fog = false;
    for (const x of AUGEN) { const a = new THREE.Group(); a.position.set(x * S, AY * S, 2.56 * S); a.add(new THREE.Mesh(new THREE.BoxGeometry(.86 * S, 1.5 * S, .12 * S), schwarz)); const p = new THREE.Mesh(new THREE.BoxGeometry(.2 * S, .42 * S, .06 * S), leucht(.35, 3.2, 1, false)); p.position.z = .3 * S; a.add(p); a.userData.p = p; const ra = new THREE.BoxGeometry(.92 * S, .035 * S, .2 * S); for (const s of [-1, 1]) { const r = new THREE.Mesh(ra, leucht(.4, 3, 1, false)); r.position.y = s * .77 * S; a.add(r); } this.augen.push(a); this.g.add(a); }
  }
  /** Pupillen folgen dem Spieler, ab und zu ein Blinzeln. */
  schritt(dt: number, x: number, y: number, wach: number, schreck = 0) { if (schreck) { this.blinz = 9; for (const a of this.augen) { a.scale.set(1 + schreck * .12, 1 + schreck * .22, 1); const p = a.userData.p as THREE.Mesh; p.scale.setScalar(1 - schreck * .45); p.position.x *= .9; p.position.y *= .9; } return; } for (const a of this.augen) { a.scale.x = 1; (a.userData.p as THREE.Mesh).scale.setScalar(1); } if ((this.blinz -= dt) < -.16) this.blinz = 1.6 + Math.random() * 2.4; const zu = this.blinz < 0 ? Math.max(.06, Math.abs(this.blinz + .08) / .08) : 1; for (const a of this.augen) { a.scale.y = zu * (.12 + .88 * wach); const p = a.userData.p as THREE.Mesh; p.position.x += (THREE.MathUtils.clamp(x, -1, 1) * 210 - p.position.x) * Math.min(1, dt * 5); p.position.y += (THREE.MathUtils.clamp(y, -1, 1) * 330 - p.position.y) * Math.min(1, dt * 5); } }
}

let gK: THREE.BufferGeometry, gA: THREE.BufferGeometry, mK: THREE.MeshStandardMaterial;
export function drohne(l: Lager) {
  if (!gK) { const b = (x: number, y: number, z: number, w: number, h: number, t: number) => new THREE.BoxGeometry(w, h, t).translate(x, y, z); gK = mergeGeometries([b(0, .55, 0, 8, 5, 4), ...[...ARME, ...BEINE].map(([x, y, w, h, t]) => b(x, y, 0, w, h, t * .8))])!; gA = mergeGeometries(AUGEN.map(x => b(x, AY, 2.02, .95, 1.6, .2)))!; mK = new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: .55, metalness: .15, emissive: 0xd9501e, emissiveIntensity: .45 }); }
  const g = new THREE.Group(); g.add(new THREE.Mesh(gK, mK), new THREE.Mesh(gA, l.gruen)); return g;
}
