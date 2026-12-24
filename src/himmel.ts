// Sternenhimmel und die Station: das Claude-Code-Kerlchen als Borg-Mutterschiff.
import * as THREE from 'three/webgpu';
import { atan, attribute, cameraProjectionMatrix, cameraViewMatrix, float, mx_fractal_noise_float, positionGeometry, positionWorldDirection, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { drohne, Festung } from './kerlchen';
import { TREFFER } from './finale';
import type { Drohne } from './graben';
import { leucht, zufall } from './panzer';
import { Truemmerfeld } from './freiflug';
import { jaeger, kreuzer, type Lager } from './schiffe';

let nebelbild: THREE.Texture | undefined;
/** Himmel: weiche Grundwolken plus Nebelfoto, dreimal um den Horizont gelegt und einmal gekippt über die Pole. */
export const nebel = (d: any) => {
  if (!nebelbild) { nebelbild = new THREE.TextureLoader(THREE.DefaultLoadingManager).load('bilder/nebel.webp'); nebelbild.colorSpace = THREE.SRGBColorSpace; nebelbild.wrapS = THREE.RepeatWrapping; nebelbild.anisotropy = 8; }
  const lage = (e: any, n: number, v: number, hoch: number): any => { const el: any = e.y.clamp(-.999, .999).asin().sub(hoch), y: any = el.div(.98).add(.5), x: any = (atan as any)(e.x, e.z.negate()).div(Math.PI * 2).mul(n).add(v); return (texture(nebelbild!, vec2(x, y.clamp(0, 1))) as any).level(0).rgb.mul(smoothstep(0, .12, y)).mul(smoothstep(1, .88, y)); };
  const a: any = mx_fractal_noise_float(d.mul(2.1).add(3), 2), b: any = mx_fractal_noise_float(d.mul(3.7).add(11), 2), foto: any = lage(d, 3, .5, .12).add(lage(d.zxy, 3, .2, -.1).mul(.55));
  return vec3(.05, .017, .008).mul(smoothstep(0, .8, a)).mul(.7).add(vec3(.006, .02, .045).mul(smoothstep(-.1, .8, b)).mul(.9)).add(vec3(.0015, .002, .004)).add(foto.mul(.42)); };
export const nebelHimmel = () => nebel(positionWorldDirection);

export function sterne(n = 3200) {
  const z = zufall(5), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n; const o = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const u = z() * 2 - 1, w = z() * 6.283, s = Math.sqrt(1 - u * u); o.set([Math.cos(w) * s, u, Math.sin(w) * s, .35 + z() ** 9 * 3], i * 4); } g.setAttribute('stern', new THREE.InstancedBufferAttribute(o, 4));
  const st: any = attribute('stern', 'vec4'), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.fog = false;
  const v: any = (cameraViewMatrix as any).mul(vec4(st.xyz, 0)); m.vertexNode = (cameraProjectionMatrix as any).mul(vec4(v.xyz.mul(15000).add(vec3((positionGeometry as any).xy.mul(st.w.mul(22).add(16)), 0)), 1));
  m.colorNode = vec3(1, .95, .88).mul(smoothstep(1, 0, uv().sub(.5).length().mul(2)).pow(2)).mul((varying(st.w) as any).mul(1.6)); const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = -1; return x;
}

export class Weltraum {
  szene = new THREE.Scene(); station = new THREE.Group(); festung!: Festung; fluegel: THREE.Group[] = []; ziele: Drohne[] = []; kreuzer: THREE.Group[] = []; strahl!: THREE.InstancedMesh; wrack!: Truemmerfeld; kern = uniform(1);
  static ORT = -13200;
  constructor(l: Lager) {
    this.szene.backgroundNode = nebelHimmel(); this.szene.add(sterne()); const sonne = new THREE.DirectionalLight(0xffc9a0, 3.4); sonne.position.set(-.7, .6, .75); const gegen = new THREE.DirectionalLight(0x3a78ff, .9); gegen.position.set(.9, -.4, .3); this.szene.add(sonne, gegen, new THREE.HemisphereLight(0x55606a, 0x1a0c06, .5));
    this.festung = new Festung(l, TREFFER.filter(t => t.loch).map(t => ({ ab: t.ab, p: t.p, r: t.loch }))); this.station.add(this.festung.g);
    const schein = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); schein.fog = false; schein.colorNode = vec3(1, .32, .1).mul(smoothstep(1, 0, uv().sub(.5).length().mul(2)).pow(2.6)).mul(float(.5)).mul(this.kern); const s = new THREE.Mesh(new THREE.PlaneGeometry(15000, 13000), schein); s.position.z = -2600; this.station.add(s);
    this.station.position.set(0, 900, Weltraum.ORT); this.station.rotation.set(.07, .2, .02); this.szene.add(this.station);
    for (let i = 0; i < 9; i++) { const g = drohne(l); g.visible = false; this.szene.add(g); this.ziele.push({ g, leben: 0, p: g.position, uhr: 0, blitz: 0, abstand: 0, ox: (i - 1) * 24, oy: i === 1 ? 12 : 2, t: i * 2 }); }
    for (const [x, y, zz, s] of [[-250, 34, -520, 3], [330, -86, -760, 9]]) { const k = kreuzer(l, s); k.position.set(x, y, zz); k.rotation.y = -x * .00022; this.kreuzer.push(k); this.szene.add(k); }
    this.wrack = new Truemmerfeld(l, this.kreuzer.map(k => k.position.clone().add(new THREE.Vector3(0, 0, -300)))); this.szene.add(this.wrack.g);
    { const s = new THREE.PointLight(0xffc090, 1.5e5, 1600, 1.7); s.position.set(-90, 190, -330); this.szene.add(s); }
    this.strahl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), leucht(1.6, 5, 9, false), 4); this.strahl.frustumCulled = false; for (let i = 0; i < 4; i++) this.strahl.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.szene.add(this.strahl);
    for (const [x, y, zz] of [[-17, -1, -46], [19, 5, -62], [30, -7, -95]]) { const f = jaeger(l); f.userData.o = new THREE.Vector3(x, y, zz); this.fluegel.push(f); this.szene.add(f); }
  }
}
