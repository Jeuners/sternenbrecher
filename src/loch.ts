// Flug ins schwarze Loch (Lichtablenkung je Bildpunkt gerechnet) und der Neujahrsmorgen über der Erde.
import * as THREE from 'three/webgpu';
import { cross, dot, float, Fn, If, Loop, Break, mix, mx_fractal_noise_float, mx_noise_float, normalize, normalWorld, positionWorld, positionWorldDirection, cameraPosition, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { nebel, sterne } from './himmel';
import { drohne } from './kerlchen';
import { leucht } from './panzer';
import { jaeger, type Lager } from './schiffe';
import { smooth } from './finale';

const zelle: any = Fn(([d, n]: any) => { const p: any = d.mul(n), i: any = p.floor(), h: any = i.dot(vec3(127.1, 311.7, 74.7)).sin().mul(43758.5453).fract(), k: any = p.fract().sub(.5).length(); return smoothstep(.32, 0, k).mul(h.greaterThan(.965).select(h.sub(.965).mul(60), 0)); });

export class Loch {
  szene = new THREE.Scene(); ort = uniform(new THREE.Vector3(0, 3, 26)); zeit = uniform(0); tunnel = uniform(0); vor = uniform(new THREE.Vector3(0, 0, -1)); hell = uniform(1); private v = new THREE.Vector3();
  static DAUER = 21.33;
  constructor() {
    const { ort, zeit, tunnel, vor, hell } = this;
    this.szene.backgroundNode = Fn(() => {
      const d0: any = normalize(positionWorldDirection), p: any = vec3(ort as any).toVar(), v: any = vec3(d0).toVar(), h: any = cross(p, v), h2: any = dot(h, h).toConst(), farbe: any = vec3(0).toVar(), durch: any = float(1).toVar();
      Loop(84, () => {
        const r: any = p.length().toVar(); If(r.lessThan(1.02), () => { durch.assign(0); Break(); }); If(r.greaterThan(42).and(p.dot(v).greaterThan(0)), () => { Break(); });
        const dt: any = r.sub(.7).mul(.17).clamp(.05, 1.9), nv: any = v.sub(p.mul(h2.mul(1.5).div(r.pow(5))).mul(dt)), np: any = p.add(nv.mul(dt)).toVar();
        If(p.y.mul(np.y).lessThan(0), () => {
          const q: any = mix(p, np, p.y.div(p.y.sub(np.y))), rr: any = q.length(), tang: any = normalize(vec3(q.z.negate(), 0, q.x)), w: any = zeit.mul(3.4).div(rr.pow(1.5)), c: any = w.cos(), s: any = w.sin(), qd: any = vec3(q.x.mul(c).sub(q.z.mul(s)), 0, q.x.mul(s).add(q.z.mul(c)));
          const st: any = mx_fractal_noise_float(vec3(rr.mul(2.4), qd.x.div(rr).mul(2.2), qd.z.div(rr).mul(2.2)), 3).mul(.75).add(.62).clamp(0, 1.5), dicht: any = smoothstep(2.3, 3.1, rr).mul(smoothstep(12.5, 5, rr)).mul(st).clamp(0, 1), dopp: any = float(1).sub(tang.dot(nv).mul(.5)).pow(2);
          farbe.addAssign(mix(vec3(2.1, 1.25, .62), vec3(.95, .23, .045), smoothstep(2.6, 9, rr)).mul(dicht).mul(dopp).mul(durch).mul(1.25)); durch.mulAssign(float(1).sub(dicht.mul(.82)));
        });
        p.assign(np); v.assign(nv);
      });
      const e: any = normalize(v), himmel: any = nebel(e).mul(1.5).add(vec3(1, .95, .88).mul(zelle(e, 90).mul(1.6).add(zelle(e.zxy, 170).mul(.8)))), lens: any = farbe.add(himmel.mul(durch));
      // Lichttunnel hinter dem Horizont
      const c: any = d0.dot(vor).clamp(-1, 1), th: any = c.acos().max(.012), seite: any = normalize(d0.sub((vor as any).mul(c)).add(vec3(1e-5, 0, 0))), tief: any = float(1).div(th.tan().abs().max(.05)), z: any = tief.mul(1.1).add(zeit.mul(9));
      const a: any = mx_noise_float(vec3(seite.xy.mul(5.5), z.mul(.16))).mul(.5).add(.5), b: any = mx_noise_float(vec3(seite.yx.mul(14), z.mul(.07).add(7))).mul(.5).add(.5), ring: any = z.mul(1.15).sin().mul(.5).add(.5).pow(9), tf: any = mix(vec3(2.3, .62, .16), vec3(.25, .9, 2.5), smoothstep(.35, .7, mx_noise_float(vec3(seite.xy.mul(1.4), z.mul(.05))).mul(.5).add(.5))).mul(a.pow(3).mul(2.2).add(b.pow(7).mul(7)).add(ring.mul(.35))).add(vec3(5, 4.2, 3.4).mul(smoothstep(.34, 0, th)).mul(tunnel.pow(3)));
      return mix(lens, tf, tunnel).mul(hell);
    })() as any;
  }
  /** t: 0 bis DAUER. Setzt Ort und Blick, gibt Bebenstärke zurück. */
  schritt(t: number, kam: THREE.PerspectiveCamera, ax: number, ay: number) {
    this.zeit.value = t; const u = t / 17.2, r = 27 * (1 - Math.min(1, u)) ** 1.25 + 1.35, w = .5 + 3.1 * Math.min(1, u) ** 1.8, y = .16 - .05 * u + Math.sin(u * 5) * .05; this.ort.value.set(Math.sin(w) * r, r * y, Math.cos(w) * r); this.tunnel.value = smooth((t - 15.8) / 1.8); this.v.copy(this.ort.value).negate().normalize();
    kam.position.set(0, 0, 0); kam.up.set(Math.sin(u * 1.2) * .3, 1, 0); kam.lookAt(this.v); this.vor.value.copy(this.v); kam.rotateY(-ax * .22); kam.rotateX(ay * .16); kam.rotateZ(-ax * .12); kam.up.set(0, 1, 0); this.hell.value = Math.min(1, t * 1.4); return .0006 + smooth(t / 17) * .006 + this.tunnel.value * .003;
  }
}

export class Erde {
  szene = new THREE.Scene(); private sonne = uniform(new THREE.Vector3(.2, -.1, -1).normalize()); private zeit = uniform(0); private ball: THREE.Mesh; private licht = new THREE.DirectionalLight(0xffd9b0, 3.2); fluegel: THREE.Group[] = []; klein: THREE.Group; private erd: THREE.Mesh;
  constructor(l: Lager) {
    const S = this.szene, { sonne, zeit } = this, R = 100; S.backgroundNode = nebel(positionWorldDirection).mul(.35); S.add(sterne(), this.licht, new THREE.HemisphereLight(0x6c8fc4, 0x20304a, .8));
    const m = new THREE.MeshBasicNodeMaterial(), n: any = normalWorld, blick: any = normalize((cameraPosition as any).sub(positionWorld)), tag: any = n.dot(sonne), dreh: any = n.add(vec3(zeit.mul(.0015), 0, 0)), hoehe: any = mx_fractal_noise_float(dreh.mul(2.3).add(4.2), 6), land: any = smoothstep(.02, .06, hoehe), wolke: any = smoothstep(.02, .55, mx_fractal_noise_float(dreh.mul(vec3(4.2, 7, 4.2)).add(vec3(zeit.mul(.006), 9, 0)), 6)).mul(.85);
    const grund: any = mix(vec3(.008, .035, .1), mix(vec3(.045, .1, .03), vec3(.2, .14, .07), smoothstep(.1, .4, hoehe)), land), hell: any = smoothstep(-.06, .3, tag), rand: any = float(1).sub(n.dot(blick).clamp(0, 1)), glanz: any = n.dot(normalize(blick.add(sonne))).clamp(0, 1).pow(180).mul(float(1).sub(land)).mul(float(1).sub(wolke)), rot: any = smoothstep(.22, .0, tag.abs());
    const stadt: any = zelle(n, 120).mul(2.2).add(zelle(n.yzx, 210).mul(1.8)).add(smoothstep(.1, .55, mx_noise_float(n.mul(60))).mul(.14)).mul(land.mul(.9).add(.03)).mul(smoothstep(-.05, .35, mx_noise_float(n.mul(14)))).mul(float(1).sub(wolke.mul(.8)));
    // Neujahrsfeuerwerk auf der Nachtseite: kleine bunte Blitze, jede Zelle in eigenem Takt
    const zp: any = n.mul(34), zi: any = zp.floor(), zh: any = zi.dot(vec3(12.99, 78.23, 37.7)).sin().mul(43758.5).fract(), za: any = zeit.mul(zh.mul(.5).add(.35)).add(zh.mul(31)).fract(), zd: any = zp.fract().sub(.5).length(), fw: any = smoothstep(za.mul(.45).add(.05), za.mul(.2), zd).mul(float(1).sub(za).pow(2)).mul(1.6).mul(zh.greaterThan(.7).select(1, 0)), fc: any = mix(vec3(6, 1.8, .5), mix(vec3(.6, 5, 1.8), vec3(1, 2.2, 7), smoothstep(.93, .95, zh)), smoothstep(.85, .87, zh));
    m.colorNode = mix(grund, vec3(.62, .66, .72), wolke).mul(hell.mul(1.5)).mul(mix(vec3(1), vec3(1.5, .62, .3), rot)).add(vec3(3.5, 2.2, 1.2).mul(glanz)).add(vec3(2.4, 1.25, .45).mul(stadt).add(fc.mul(fw).mul(land.mul(.8).add(.2))).mul(smoothstep(.02, -.1, tag))).add(mix(vec3(.1, .32, .9), vec3(1.7, .55, .16), rot).mul(rand.pow(3.2)).mul(smoothstep(-.28, .2, tag)).mul(1.5)); 
    this.erd = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 128), m); this.erd.position.set(0, -100, -75); S.add(this.erd);
    const a = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide }), an: any = n, at: any = an.dot(sonne); a.colorNode = mix(vec3(.12, .4, 1.1), vec3(2.4, .8, .22), smoothstep(.45, .0, at.abs())).mul(smoothstep(0, .34, an.dot(blick).negate())).mul(an.dot(blick).negate().clamp(0, 1).pow(1.6)).mul(smoothstep(-.35, .25, at)).mul(2.4); const h = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 128, 96), a); h.position.copy(this.erd.position); S.add(h);
    const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), d: any = uv().sub(.5).length().mul(2); sm.colorNode = vec3(14, 10, 6.5).mul(smoothstep(.07, .055, d)).add(vec3(1.5, .72, .3).mul(smoothstep(1, 0, d).pow(4))); this.ball = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), sm); S.add(this.ball);
    for (const [x, y, z] of [[-19, -3, -48], [33, -3, -62]]) { const f = jaeger(l); f.position.set(x, y, z); this.fluegel.push(f); S.add(f); }
    this.klein = drohne(l); const hut = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4, 24), new THREE.MeshStandardMaterial({ color: 0x2f7dff, emissive: 0x1a4bb0, roughness: .5 })); hut.position.set(1.3, 5, 0); hut.rotation.z = -.22; const bommel = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), leucht(5, 2, .6)); bommel.position.set(1.76, 7.1, 0); this.klein.add(hut, bommel); S.add(this.klein);
  }
  schritt(t: number) {
    this.zeit.value = t; const h = -.045 + .13 * smooth(t / 16); this.sonne.value.set(.16, h, -1).normalize(); this.ball.position.copy(this.sonne.value).multiplyScalar(420); this.ball.lookAt(0, 0, 0); this.licht.position.copy(this.sonne.value); this.licht.intensity = 1 + 2.6 * smooth(t / 12);
    this.fluegel.forEach((f, i) => { f.rotation.z = Math.sin(t * .8 + i * 2) * .14; f.position.y = (i ? -2 : -3) + Math.sin(t * .9 + i) * 1.2; });
    const k = smooth((t - 6.5) / 3.5); this.klein.position.set(34 - 24.5 * k, 9.5 - 5 * k + Math.sin(t * 1.7) * .7, -34); this.klein.rotation.set(.1, -.35 + Math.sin(t * 1.1) * .2, Math.sin(t * 5) * .1 * k); this.klein.scale.setScalar(.78); this.klein.visible = t > 6;
  }
}
