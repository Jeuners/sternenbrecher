// Die Festung schießt mit den Augen: dünner Zielstrahl folgt dem Spieler, rastet ein, dann kommt der dicke Strahl.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, mx_noise_float, normalize, normalWorld, positionLocal, positionWorld, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { leucht } from './panzer';

const A = new THREE.Vector3(), M = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
export class Augenstrahl {
  static LADEN = 1.5; static RAST = .85; static DAUER = .75; static RADIUS = 8.5;
  g = new THREE.Group(); an = false; ziel = new THREE.Vector3(); private uhr = 0; private auge = new THREE.Vector3(); private folgt = false; private los = false; private trifft = false; private v = new THREE.Vector3();
  private linie: THREE.Mesh; private kern: THREE.Mesh; private mantel: THREE.Mesh; private glut: THREE.Mesh; private zeit = uniform(0); private kraft = uniform(0); private hell = uniform(0);
  constructor() {
    const rohr = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).rotateX(Math.PI / 2); this.linie = new THREE.Mesh(rohr, leucht(7, .5, .35, false));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.fog = false;
    const b: any = normalize((cameraPosition as any).sub(positionWorld)), rand: any = (normalWorld as any).dot(b).abs(), n: any = mx_noise_float(vec3((positionLocal as any).xy.mul(2.2), (positionWorld as any).z.mul(.02).sub(this.zeit.mul(26)))).mul(.5).add(.5);
    m.colorNode = vec3(.5, 3.4, 1.2).mul(rand.pow(1.6)).mul(n.pow(2).mul(1.6).add(.35)).mul(this.kraft); this.mantel = new THREE.Mesh(rohr, m); this.kern = new THREE.Mesh(rohr, leucht(6, 13, 8, false));
    const g = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); g.fog = false; const d: any = uv().sub(.5).length().mul(2); g.colorNode = vec3(1, 7, 2.4).mul(smoothstep(1, 0, d).pow(3)).add(vec3(9, 12, 9).mul(smoothstep(.16, .02, d))).mul(this.hell).mul(float(1)); this.glut = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), g);
    for (const x of [this.linie, this.kern, this.mantel, this.glut]) { x.frustumCulled = false; x.visible = false; this.g.add(x); }
  }
  /** folgt: zielt auf den Spieler, sonst auf den übergebenen Punkt. */
  lade(auge: THREE.Vector3, ziel: THREE.Vector3, folgt: boolean) { this.auge.copy(auge); this.ziel.copy(ziel); this.folgt = folgt; this.uhr = 0; this.los = this.trifft = false; this.an = true; }
  get zieltAufSpieler() { return this.folgt; } get quelle() { return this.auge; }
  get fest() { return this.an && this.folgt && this.uhr >= Augenstrahl.RAST; }
  aus() { this.an = false; for (const x of this.g.children) x.visible = false; }
  private leg(o: THREE.Mesh, r: number, von: THREE.Vector3, bis: THREE.Vector3) { const l = von.distanceTo(bis); o.position.copy(von).add(bis).multiplyScalar(.5); o.up.copy(OBEN); o.lookAt(bis); o.scale.set(r, r, l); }
  /** Meldet einmal, wenn der Schuss kommt. */
  schritt(dt: number, p: THREE.Vector3, v: THREE.Vector3, schuss: (ziel: THREE.Vector3, folgt: boolean, trifft: boolean) => void) {
    if (!this.an) return; const { LADEN, RAST, DAUER } = Augenstrahl; this.uhr += dt; this.zeit.value += dt; const u = this.uhr;
    if (this.folgt) { // Zielt dorthin, wo der Spieler beim Schuss wäre, wenn er nicht ausweicht
      if (u < RAST) this.ziel.lerp(this.v.copy(v).multiplyScalar(LADEN - u).add(p), Math.min(1, dt * 14)); }
    const f0 = u - LADEN; A.copy(this.ziel).sub(this.auge).normalize(); if (this.folgt && f0 >= 0 && !this.los) { this.v.copy(p).sub(this.auge); this.trifft = this.v.addScaledVector(A, -this.v.dot(A)).length() < Augenstrahl.RADIUS; } const trifft = this.trifft; M.copy(this.ziel).addScaledVector(A, !this.folgt ? 0 : f0 < 0 ? -70 : trifft ? -34 : 500);
    const laden = Math.min(1, u / LADEN), f = (u - LADEN) / DAUER; this.glut.visible = true; this.glut.position.copy(this.auge); this.glut.quaternion.identity(); this.glut.scale.setScalar(900 + 2600 * laden ** 2 + (f > 0 ? 2600 * (1 - f) : 0)); this.hell.value = laden ** 2 * (f > 0 ? Math.max(0, 1 - f) * 1.6 : .8);
    this.linie.visible = f < 0 && (u < RAST || Math.floor(u * 14) % 2 === 0); this.leg(this.linie, u < RAST ? .22 : .5, this.auge, M);
    if (f >= 0) { if (!this.los) { this.los = true; schuss(this.ziel, this.folgt, trifft); } const k = Math.max(0, Math.min(1, (1 - f) * 3)) * (.9 + .1 * Math.sin(u * 60)); this.kern.visible = this.mantel.visible = f < 1; this.kraft.value = k * (trifft ? .5 : 1.1); this.leg(this.kern, 1.9 * k + .01, this.auge, M); this.leg(this.mantel, 7 * (.6 + .4 * k), this.auge, M); if (f >= 1) this.aus(); }
  }
}
