// Flug ins schwarze Loch (Lichtablenkung je Bildpunkt gerechnet) und der Neujahrsmorgen über der Erde.
import * as THREE from 'three/webgpu';
import { cross, dot, float, Fn, If, Loop, Break, mix, mx_fractal_noise_float, mx_noise_float, normalize, normalWorld, positionWorld, positionWorldDirection, cameraPosition, smoothstep, texture, atan, uniform, uv, vec2, vec3 } from 'three/tsl';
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
  szene = new THREE.Scene(); private sonne = uniform(new THREE.Vector3(.2, -.1, -1).normalize()); private zeit = uniform(0); private auf = uniform(0); static SONNE = { x: .5788, y: .372 }; private ball: THREE.Mesh; private licht = new THREE.DirectionalLight(0xffd9b0, 3.2); fluegel: THREE.Group[] = []; klein: THREE.Group; private erd: THREE.Mesh;
  constructor(l: Lager) {
    const S = this.szene, { zeit } = this; S.backgroundNode = nebel(positionWorldDirection).mul(.35); S.add(sterne(), this.licht, new THREE.HemisphereLight(0x8fa9d4, 0x50607a, 1.7));
    // Erde als Foto auf einer großen Tafel, der Himmel darin ist durchsichtig
    const bild = new THREE.TextureLoader(THREE.DefaultLoadingManager).load('bilder/erde.webp'); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), q: any = uv(), f: any = texture(bild, q), auf: any = this.auf, sd: any = q.sub(vec2(Erde.SONNE.x, 1 - Erde.SONNE.y)).mul(vec2(2.333, 1.9)).length();
    // Neujahrsfeuerwerk über den hellen Städten: jede Zelle in eigenem Takt, Funkenkranz mit Kern
    const feuer = (n: number, v: number): any => { const g = vec2(n * 3.6, n), c: any = q.mul(g).add(v), i: any = c.floor(), h: any = i.dot(vec2(127.1, 311.7)).sin().mul(43758.5453).fract(), h2: any = h.mul(91.7).fract(), t: any = zeit.mul(h2.mul(.3).add(.45)).add(h.mul(17)).fract(), k: any = c.fract().sub(.5), r: any = k.length(), w: any = (atan as any)(k.y, k.x), auss: any = t.sqrt().mul(.4), stern: any = w.mul(9).add(h.mul(6)).cos().mul(.5).add(.5).pow(3); const ort: any = (texture(bild, i.sub(v).add(.5).div(g)) as any).level(3), stadt: any = smoothstep(.02, .12, ort.r.sub(ort.b)).mul(smoothstep(.41, .47, q.y.oneMinus())); const kranz: any = smoothstep(.09, 0, r.sub(auss).abs()).mul(stern).add(smoothstep(.12, 0, r).mul(float(1).sub(t).pow(6)).mul(3)); const bunt: any = mix(vec3(7, 2.4, .8), mix(vec3(1, 6, 2.6), mix(vec3(1.6, 2.8, 8), vec3(7, 1.2, 3.4), h2.greaterThan(.82).select(1, 0)), h2.greaterThan(.6).select(1, 0)), h2.greaterThan(.35).select(1, 0)); return bunt.mul(kranz).mul(float(1).sub(t).pow(1.6)).mul(stadt).mul(h.greaterThan(.5).select(1, 0)); };
    const warm: any = smoothstep(.03, .25, f.r.sub(f.b)).mul(smoothstep(.36, .44, q.y.oneMinus())); m.colorNode = f.rgb.pow(1.45).mul(.62).mul(float(1).add(auf.mul(.9).mul(smoothstep(.9, 0, sd)))).add(vec3(1.5, .74, .24).mul(f.r).mul(warm)).add(vec3(1.1, .42, .12).mul(auf).mul(smoothstep(.6, 0, sd).pow(2)).mul(f.rgb.add(.05))).add(feuer(21, 0).add(feuer(33, 7.3).mul(.8)).mul(1.5).mul(float(1).sub(auf.mul(.35)))); m.opacityNode = f.a;
    this.erd = new THREE.Mesh(new THREE.PlaneGeometry(1560, 430), m); this.erd.renderOrder = 2; S.add(this.erd);
    const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), d: any = uv().sub(.5).length().mul(2); sm.colorNode = vec3(12, 8.6, 5.4).mul(smoothstep(.05, .038, d)).add(vec3(.85, .4, .16).mul(smoothstep(1, 0, d).pow(4))); this.ball = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), sm); this.ball.renderOrder = 1; S.add(this.ball);
    for (const [x, y, z] of [[-19, -3, -48], [33, -3, -62]]) { const f = jaeger(l); f.position.set(x, y, z); this.fluegel.push(f); S.add(f); }
    this.klein = drohne(l); const hut = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4, 24), new THREE.MeshStandardMaterial({ color: 0x2f7dff, emissive: 0x1a4bb0, roughness: .5 })); hut.position.set(1.3, 5, 0); hut.rotation.z = -.22; const bommel = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), leucht(5, 2, .6)); bommel.position.set(1.76, 7.1, 0); this.klein.add(hut, bommel); S.add(this.klein);
  }
  schritt(t: number) {
    this.zeit.value = t; const h = .075 + .075 * smooth(t / 16), g = 1 + .05 * smooth(t / 24); this.auf.value = smooth((t - 1) / 11); this.sonne.value.set(.25, h, -1).normalize(); this.erd.scale.setScalar(g); this.erd.position.set(100 - (Erde.SONNE.x - .5) * 1560 * g, 34 - (.5 - Erde.SONNE.y) * 430 * g, -400); this.ball.position.copy(this.sonne.value).multiplyScalar(420); this.ball.lookAt(0, 0, 0); this.licht.position.copy(this.sonne.value); this.licht.intensity = 1 + 2.6 * smooth(t / 12);
    this.fluegel.forEach((f, i) => { f.rotation.z = Math.sin(t * .8 + i * 2) * .14; f.position.y = (i ? -2 : -3) + Math.sin(t * .9 + i) * 1.2; });
    const k = smooth((t - 6.5) / 3.5); this.klein.position.set(34 - 24.5 * k, 9.5 - 5 * k + Math.sin(t * 1.7) * .7, -34); this.klein.rotation.set(.1, -.35 + Math.sin(t * 1.1) * .2, Math.sin(t * 5) * .1 * k); this.klein.scale.setScalar(.78); this.klein.visible = t > 6;
  }
}
