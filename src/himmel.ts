// Sternenhimmel und die Station: der Claude-Stern, gebaut wie ein Borg-Mutterschiff.
import * as THREE from 'three/webgpu';
import { attribute, cameraProjectionMatrix, cameraViewMatrix, color, float, mx_fractal_noise_float, normalWorldGeometry, positionGeometry, positionWorldDirection, smoothstep, uniform, uv, varying, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leucht, panzerMaterial, zufall } from './panzer';
import { jaeger, type Lager } from './schiffe';
void color; void normalWorldGeometry;

export const nebelHimmel = () => { const d: any = positionWorldDirection, a: any = mx_fractal_noise_float(d.mul(2.1).add(3), 4), b: any = mx_fractal_noise_float(d.mul(3.7).add(11), 3); return vec3(.05, .017, .008).mul(smoothstep(0, .8, a)).mul(2.2).add(vec3(.006, .02, .045).mul(smoothstep(-.1, .8, b)).mul(2)).add(vec3(.0015, .002, .004)); };

export function sterne(n = 3200) {
  const z = zufall(5), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n; const o = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const u = z() * 2 - 1, w = z() * 6.283, s = Math.sqrt(1 - u * u); o.set([Math.cos(w) * s, u, Math.sin(w) * s, .35 + z() ** 9 * 3], i * 4); } g.setAttribute('stern', new THREE.InstancedBufferAttribute(o, 4));
  const st: any = attribute('stern', 'vec4'), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.fog = false;
  const v: any = (cameraViewMatrix as any).mul(vec4(st.xyz, 0)); m.vertexNode = (cameraProjectionMatrix as any).mul(vec4(v.xyz.mul(15000).add(vec3((positionGeometry as any).xy.mul(st.w.mul(22).add(16)), 0)), 1));
  m.colorNode = vec3(1, .95, .88).mul(smoothstep(1, 0, uv().sub(.5).length().mul(2)).pow(2)).mul((varying(st.w) as any).mul(1.6)); const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = -1; return x;
}

export class Weltraum {
  szene = new THREE.Scene(); station = new THREE.Group(); fluegel: THREE.Group[] = []; kern = uniform(1);
  static ORT = -8800;
  constructor(l: Lager) {
    this.szene.backgroundNode = nebelHimmel(); this.szene.add(sterne()); const sonne = new THREE.DirectionalLight(0xffc9a0, 3.4); sonne.position.set(-.7, .6, .75); const gegen = new THREE.DirectionalLight(0x3a78ff, .9); gegen.position.set(.9, -.4, .3); this.szene.add(sonne, gegen, new THREE.HemisphereLight(0x55606a, 0x1a0c06, .5));
    const z = zufall(99), q: THREE.BufferGeometry[] = [], kante: THREE.BufferGeometry[] = [], gruen: THREE.BufferGeometry[] = [];
    const k = (l: THREE.BufferGeometry[], b: number, h: number, t: number, x: number, y: number, zz: number) => { const g = new THREE.BoxGeometry(b, h, t); g.translate(x, y, zz); l.push(g); };
    // ein Strahl der Länge 1000 nach +y, zur Spitze hin schmaler; Vorderseite +z mit Graben
    const breite = (y: number) => 150 * (1 - y / 1000 * .38);
    for (let y = 0; y < 1000; y += 50) { const b = breite(y); for (const s of [-1, 1]) { k(q, b * .42, 50, 130 + z() * 14, s * b * .29, y + 25, 0); k(kante, 3.2, 47, 5, s * (b * .5 + 1), y + 25, 62); k(kante, 2, 47, 4, s * (b * .5 + 1), y + 25, -62); } k(q, b * .2, 50, 84, 0, y + 25, 0); k(gruen, b * .045, 44, 2, 0, y + 25, 43); }
    k(kante, breite(1000), 4, 6, 0, 1001, 62);
    for (let i = 0; i < 620; i++) { const y = z() * 985, b = breite(y), s = z() < .5 ? -1 : 1, w = 3 + z() * z() * 32, h = 4 + z() * z() * 60, t = 2 + z() * z() * 26; if (z() < .7) k(q, w, h, t, s * (b * .1 + w * .5 + z() * Math.max(1, b * .38 - w)), y, 66 + t * .4); else k(q, 2 + z() * 9, h, 6 + z() * 70, s * (b * .5 + 1), y, (z() - .5) * 60); }
    const mat = panzerMaterial(l.borg, { skala: 130, farbe: [.085, .09, .092], glut: [2.4, .9, .3], glutStaerke: 2.2, metall: .5, relief: 1.6, lokal: true, extra: (p, a) => a.mul(vec3(3.2, .9, .25)).mul(smoothstep(300, 60, p.y)).mul(.8).add(a.mul(vec3(.3, 3, .9)).mul(smoothstep(26, 4, p.x.abs())).mul(smoothstep(30, 50, p.z)).mul(1.6)) });
    const gq = mergeGeometries(q)!, gk = mergeGeometries(kante)!, gg = mergeGeometries(gruen)!, or = leucht(5.5, 1.75, .6, false), gr = leucht(.6, 4.6, 1.5, false);
    // Winkel und Längen leicht unregelmäßig wie im Logo
    const W = [0, 27, 61, 88, 121, 149, 181, 211, 238, 272, 299, 331], L = [3.5, 3.15, 3.6, 3.3, 3.55, 3.1, 3.45, 3.6, 3.2, 3.6, 3.15, 3.45];
    W.forEach((w, i) => { const s = new THREE.Group(); s.rotation.z = -w * Math.PI / 180; s.scale.set(5.6 + (i % 3) * .5, L[i] * 1.12, 3.4); for (const [g, m] of [[gq, mat], [gk, or], [gg, gr]] as [THREE.BufferGeometry, THREE.Material][]) s.add(new THREE.Mesh(g, m)); this.station.add(s); });
    const nabe = new THREE.CylinderGeometry(500, 640, 560, 12); nabe.rotateX(Math.PI / 2); this.station.add(new THREE.Mesh(nabe, mat)); const auge = new THREE.Mesh(new THREE.CircleGeometry(170, 48), leucht(9, 3.2, 1, false)); auge.position.z = 284; this.station.add(auge);
    for (const r of [250, 350, 470]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 9, 6, 64), or); t.position.z = 283; this.station.add(t); }
    const schein = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); schein.fog = false; schein.colorNode = vec3(1, .32, .1).mul(smoothstep(1, 0, uv().sub(.5).length().mul(2)).pow(2.6)).mul(float(.3)).mul(this.kern); const s = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), schein); s.position.z = 700; this.station.add(s);
    this.station.position.z = Weltraum.ORT; this.station.rotation.set(-.22, .3, .05); this.szene.add(this.station);
    for (const [x, y, zz] of [[-17, -1, -46], [19, 5, -62], [30, -7, -95]]) { const f = jaeger(l); f.userData.o = new THREE.Vector3(x, y, zz); this.fluegel.push(f); this.szene.add(f); }
  }
}
