// Silvesterfeuerwerk um den Schriftzug: Raketen steigen auf, platzen auf dem Schlag, jeder Stern zieht eine Leuchtspur. Alles auf der Grafikkarte.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cross, exp, float, mix, modelWorldMatrix, normalize, positionGeometry, smoothstep, uniform, varying, vec3, vec4 } from 'three/tsl';
import { zufall } from './panzer';

type Farbe = [number, number, number];
const GOLD: Farbe = [5, 2.6, .7], ROT: Farbe = [6, .9, .5], GRUEN: Farbe = [.7, 5, 1.6], BLAU: Farbe = [1, 2.4, 7.5], LILA: Farbe = [4.2, 1.1, 6], ORANGE: Farbe = [6, 2, .5], WEISS: Farbe = [4.5, 4.4, 4];
export interface Schuss { ab: number; x: number; gross: number; p: THREE.Vector3; f: Farbe }
export class Feuerwerk {
  netz: THREE.Mesh; zeit = uniform(-1); plan: Schuss[] = [];
  /** von, bis in Sekunden, schlag = Taktraster der Musik. */
  constructor(von: number, bis: number, schlag: number) {
    const z = zufall(2027), O: number[] = [], V: number[] = [], C: number[] = [], stern = (p: THREE.Vector3, ab: number, vx: number, vy: number, vz: number, leben: number, f: Farbe, breit: number, schwanz: number, fall: number) => { O.push(p.x, p.y, p.z, ab); V.push(vx, vy, vz, leben); C.push(...f, breit); A.push(schwanz, fall, z() * 6.28); }, A: number[] = [];
    const PAAR: [Farbe, Farbe][] = [[GOLD, WEISS], [ROT, GOLD], [BLAU, WEISS], [GRUEN, LILA], [ORANGE, BLAU], [LILA, GOLD]];
    for (let t = von, i = 0; t < bis; i++) {
      const rest = bis - t, ende = rest < 2.4, s = i % 2 ? 1 : -1, oben = i % 3 !== 2, gross = ende ? 1.25 : .75 + z() * .5, p = new THREE.Vector3(s * (oben ? 600 + z() * 6400 : 3600 + z() * 3600), oben ? 3000 + z() * 1900 : -2500 - z() * 900, -2600 + z() * 1800), [f, g] = PAAR[(i * 5 + (z() * 2 | 0)) % PAAR.length], art = i % 4;
      this.plan.push({ ab: t, x: p.x / 7000, gross, p, f });
      // Aufstieg
      const steig = 1.15; for (let k = 0; k < 5; k++) stern(new THREE.Vector3(p.x - s * 500, p.y - 3600, p.z), t - steig, s * 500 / .84 * 1, 3600 / .84, 0, steig + .02, GOLD, 13, .5 + k * .12, 0);
      const n = 300, R = 4300 * gross; for (let k = 0; k < n; k++) {
        const h = 1 - 2 * (k + .5) / n, w = k * 2.39996 + z() * .1, q = Math.sqrt(1 - h * h), v = R * (.94 + z() * .1), dx = Math.cos(w) * q, dz = Math.sin(w) * q;
        if (art === 1) stern(p, t, dx * v * .82, h * v * .82, dz * v * .82, 3.4 + z() * .8, GOLD, 21, .75, 420); // Trauerweide
        else if (art === 3 && k % 3 === 0) { const a = k / n * 6.283 * 1.0, r = R * 1.15; stern(p, t, Math.cos(a) * r, Math.sin(a) * r * .42, Math.sin(a) * r * .9, 2.1 + z() * .3, g, 26, .2, 160); } // Ring
        else if (k % 4 === 0) stern(p, t, dx * v * .5, h * v * .5, dz * v * .5, 2 + z() * .5, g, 24, .22, 200); // Herz in zweiter Farbe
        else stern(p, t, dx * v, h * v, dz * v, 2.3 + z() * .9, f, 23, .34, 230);
      }
      t += schlag * (ende ? .5 : i % 3 === 0 ? 2 : 1);
    }
    const n = O.length / 4, b = new THREE.PlaneGeometry(1, 1, 8, 1), geo = new THREE.InstancedBufferGeometry(); geo.index = b.index; geo.setAttribute('position', b.attributes.position); geo.setAttribute('uv', b.attributes.uv); geo.instanceCount = n;
    for (const [name, l, k] of [['ort', O, 4], ['schub', V, 4], ['art', C, 4], ['mehr', A, 3]] as [string, number[], number][]) geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(l), k));
    const o: any = attribute('ort', 'vec4'), v: any = attribute('schub', 'vec4'), c: any = attribute('art', 'vec4'), a: any = attribute('mehr', 'vec3'), K = 1.5, alter: any = this.zeit.sub(o.w), f: any = alter.div(v.w).clamp(0, 1), lebt: any = alter.greaterThan(0).and(alter.lessThan(v.w)).select(1, 0);
    const s: any = positionGeometry.x.add(.5), stelle = (t: any): any => o.xyz.add(v.xyz.mul(float(1).sub(exp(t.mul(-K))).div(K))).sub(vec3(0, a.y.mul(t).mul(t), 0)), t0: any = alter.sub(s.mul(a.x)).max(0), p: any = (modelWorldMatrix as any).mul(vec4(stelle(t0), 1)).xyz, p2: any = (modelWorldMatrix as any).mul(vec4(stelle(t0.add(.03)), 1)).xyz;
    const lang: any = p2.sub(p).add(vec3(0, .001, 0)), seite: any = normalize(cross(lang, p.sub(cameraPosition))), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.fog = false;
    m.vertexNode = (cameraProjectionMatrix as any).mul((cameraViewMatrix as any).mul(vec4(p.add(seite.mul(positionGeometry.y.mul(2)).mul(c.w).mul(float(1).sub(s.mul(.75))).mul(lebt)), 1)));
    const fv: any = varying(f), cv: any = varying(c.xyz), sv: any = varying(s), y: any = varying(positionGeometry.y).mul(2).abs(), glitzer: any = varying(alter.mul(46).add(a.z.mul(9)).sin().mul(.5).add(.5));
    m.colorNode = mix(cv.add(vec3(2.5)), cv, smoothstep(0, .22, fv.add(sv.mul(.4)))).mul(smoothstep(1, .15, y)).mul(float(1).sub(sv).pow(1.5)).mul(smoothstep(1, .55, fv)).mul(mix(float(1), glitzer.mul(1.7), smoothstep(.45, .8, fv))).mul(1.25);
    this.netz = new THREE.Mesh(geo, m); this.netz.frustumCulled = false; this.netz.renderOrder = 6;
  }
}
