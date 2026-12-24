// Große Explosionen: Volumenfeuer mit Rauch (Strahl für Strahl gerechnet), Splitter, Schweife, Druckwelle.
import * as THREE from 'three/webgpu';
import { biegTSL } from './bogen';
import { attribute, Break, cameraFar, cameraNear, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cross, dot, exp, float, Fn, hash, If, instanceIndex, interleavedGradientNoise, Loop, max, mix, modelWorldMatrix, modelWorldMatrixInverse, normalize, normalGeometry, perspectiveDepthToViewZ, positionGeometry, screenCoordinate, screenUV, smoothstep, texture3D, transformNormalToView, uniform, uniformArray, uv, varying, vec3, vec4 } from 'three/tsl';
import { zufall } from './panzer';

// ── Kachelbares 3D-Rauschen: R Wolke (Perlin), G Blumenkohl (umgekehrtes Worley), B feines Worley ──
let rausch: THREE.Data3DTexture;
export function rauschen() {
  if (rausch) return rausch; const N = 64, d = new Uint8Array(N ** 3 * 4), z = zufall(99);
  const gitter = (f: number) => { const g = new Float32Array(f ** 3 * 3); for (let i = 0; i < f ** 3; i++) { const u = z() * 2 - 1, w = z() * 6.283, s = Math.sqrt(1 - u * u); g[i * 3] = Math.cos(w) * s; g[i * 3 + 1] = Math.sin(w) * s; g[i * 3 + 2] = u; } return g; }, punkte = (f: number) => Float32Array.from({ length: f ** 3 * 3 }, () => z());
  const perlin = (g: Float32Array, f: number, x: number, y: number, w: number) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(w), a = x - X, b = y - Y, c = w - Z, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), t = c * c * c * (c * (c * 6 - 15) + 10); let s = 0; for (let k = 0; k < 8; k++) { const i = k & 1, j = k >> 1 & 1, l = k >> 2, q = (((X + i) % f) + ((Y + j) % f) * f + ((Z + l) % f) * f * f) * 3; s += (g[q] * (a - i) + g[q + 1] * (b - j) + g[q + 2] * (c - l)) * (i ? u : 1 - u) * (j ? v : 1 - v) * (l ? t : 1 - t); } return s; };
  const worley = (p: Float32Array, f: number, x: number, y: number, w: number) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(w); let m = 9; for (let l = -1; l < 2; l++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((X + i + f) % f) + ((Y + j + f) % f) * f + ((Z + l + f) % f) * f * f) * 3, a = X + i + p[q] - x, b = Y + j + p[q + 1] - y, c = Z + l + p[q + 2] - w, e = a * a + b * b + c * c; if (e < m) m = e; } return Math.sqrt(m); };
  const P = [4, 8, 16].map(f => [f, gitter(f)] as const), W = [4, 8, 16].map(f => [f, punkte(f)] as const), c = (v: number) => Math.max(0, Math.min(255, v * 255));
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (i + j * N + k * N * N) * 4, x = i / N, y = j / N, w = k / N, w0 = worley(W[0][1], 4, x * 4, y * 4, w * 4), w1 = worley(W[1][1], 8, x * 8, y * 8, w * 8), w2 = worley(W[2][1], 16, x * 16, y * 16, w * 16);
    d[o] = c(.5 + P.reduce((s, [f, g], n) => s + perlin(g, f, x * f, y * f, w * f) * .8 / 2 ** n, 0)); d[o + 1] = c(1 - (w0 * .6 + w1 * .28 + w2 * .14)); d[o + 2] = c(1 - w1); d[o + 3] = 255; }
  rausch = new THREE.Data3DTexture(d, N, N, N); rausch.wrapS = rausch.wrapT = rausch.wrapR = THREE.RepeatWrapping; rausch.minFilter = rausch.magFilter = THREE.LinearFilter; rausch.needsUpdate = true; return rausch;
}
/** Drehung von v um Achse a (normiert) mit Winkel w. */
export const drehe: any = Fn(([v, a, w]: any) => { const c: any = w.cos(), s: any = w.sin(); return v.mul(c).add(cross(a, v).mul(s)).add(a.mul(dot(a, v).mul(float(1).sub(c)))); });
/** Weg mit Luftwiderstand: schnell los, dann gleiten. */
export const wegF = (a: any, k = 1.1, rest = .16): any => float(1).sub(exp((a as any).mul(-k))).div(k).add((a as any).mul(rest));
/** Glutfarbe nach Temperatur 0 bis 1,4. */
const glutfarbe = (T: any): any => { const t: any = T.clamp(0, 1.5); return vec3(t.pow(1.7).mul(3.6), t.pow(2.9).mul(1.55), t.pow(6.5).mul(.6)).mul(smoothstep(.16, .5, t)); };

const N = 10, TAUSEND = new THREE.Vector3(1000, 1000, 1000);
export interface Quelle { ab: number; p: THREE.Vector3; r: number; heiss?: number; lang?: number }
/** Bis zu zehn Feuerbälle verschmelzen in einem Volumen. Ortsangaben in Tausend Einheiten der Station. */
export class Volumen {
  szene = new THREE.Scene(); netz: THREE.Mesh; quellen: Quelle[] = []; private ort = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, .001)); private art = Array.from({ length: N }, () => new THREE.Vector4()); private streck = uniform(1); private zeit = uniform(0); private huelle = uniform(1); private mitte = uniform(new THREE.Vector3()); sonne = uniform(new THREE.Vector3(-.6, .55, .6).normalize());
  constructor(tiefe: any) {
    const nt = rauschen(), ort: any = uniformArray(this.ort as any, 'vec4'), art: any = uniformArray(this.art as any, 'vec4'), { streck, zeit, huelle, mitte, sonne } = this, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.NoBlending, side: THREE.BackSide }); m.fog = false;
    m.positionNode = (positionGeometry as any).mul(huelle).add(mitte); const po: any = varying((positionGeometry as any).mul(huelle).add(mitte)); const lies = (q: any): any => (texture3D(nt, q) as any).level(0);
    m.fragmentNode = Fn(() => {
      const o: any = (modelWorldMatrixInverse as any).mul(vec4(cameraPosition, 1)).xyz.toConst(), d: any = normalize(po.sub(o)).toConst(), summe: any = vec3(0).toVar(), frei: any = float(1).toVar();
      const oc: any = o.sub(mitte), b: any = dot(oc, d), disk: any = b.mul(b).sub(dot(oc, oc).sub(huelle.mul(huelle)));
      If(disk.greaterThan(0), () => {
        const w: any = disk.sqrt(), t: any = max(b.negate().sub(w), 0).toVar(), vz: any = perspectiveDepthToViewZ(tiefe.sample(screenUV).r, cameraNear, cameraFar).negate(), blick: any = (cameraViewMatrix as any).mul((modelWorldMatrix as any).mul(vec4(d, 0))).z.negate(), ende: any = b.negate().add(w).min(vz.div(blick)).toConst(), schritt: any = huelle.mul(2 / 58).toConst();
        t.addAssign(schritt.mul(interleavedGradientNoise((screenCoordinate as any).add(zeit.mul(341).fract().mul(97)))));
        Loop(76, () => {
          If(t.greaterThan(ende).or(frei.lessThan(.02)), () => { Break(); });
          const p: any = o.add(d.mul(t)).toConst(), f: any = float(-9).toVar(), leer: any = float(99).toVar(), hitz: any = float(0).toVar(), gew: any = float(1e-4).toVar(), nor: any = vec3(0).toVar();
          Loop(N, ({ i }: any) => { const s: any = ort.element(i), a: any = art.element(i), q: any = p.sub(s.xyz), l: any = q.length(), g: any = float(1).sub(l.div(s.w)).sub(a.y), k: any = g.add(.9).clamp(0, 2).pow(3); leer.assign(leer.min(l.sub(s.w.mul(1.42)))); hitz.addAssign(a.x.mul(k)); nor.addAssign(q.div(l.add(1e-3)).mul(k)); gew.addAssign(k); f.assign(f.max(g)); });
          If(leer.greaterThan(0), () => { t.addAssign(max(leer, schritt.mul(.6))); }).Else(() => {
            const np: any = p.mul(streck).add(vec3(.13, zeit.mul(-.012), .37)), n1: any = lies(np.mul(.2)), n2: any = lies(np.mul(.71).add(n1.xyz.mul(.16))), n3: any = lies(np.mul(2.3).add(n2.yxz.mul(.1)));
            const kohl: any = n1.g.mul(.66).add(n2.g.mul(.46)).add(n3.g.mul(.24)).sub(.66), D: any = f.mul(1.25).add(kohl.mul(1.75)).add(n1.r.sub(.5).mul(.6)).toConst();
            If(D.greaterThan(0), () => {
              const dicht: any = D.mul(5).clamp(0, 1).mul(4.6), heiss: any = hitz.div(gew), T: any = heiss.mul(float(.5).add(f.mul(.75)).add(float(.34).sub(n2.g.mul(.62)).mul(1.9)).add(float(.5).sub(n3.g).mul(.3))).add(heiss.sub(.75).max(0).mul(.7));
              const hell: any = lies(np.add((sonne as any).mul(streck).mul(.42)).mul(.71).add(n1.xyz.mul(.16))).g, licht: any = n2.g.sub(hell).mul(2.3).add(dot(normalize(nor.add(1e-4)), sonne).mul(.5)).add(.36).clamp(.03, 1.3);
              const rauch: any = mix(vec3(.012, .01, .011), vec3(.075, .056, .046), n2.r).mul(licht.mul(2.6)).add(vec3(1, .3, .045).mul(heiss.mul(heiss)).mul(float(1).sub(D.mul(.8)).clamp(.1, 1)).mul(.1));
              const a: any = float(1).sub(exp(dicht.mul(schritt).mul(-1.9))), farbe: any = rauch.add(glutfarbe(T).mul(1.45)); summe.addAssign(farbe.mul(a).mul(frei)); frei.mulAssign(float(1).sub(a));
            }); t.addAssign(schritt); }); }); });
      return vec4(summe, float(1).sub(frei)); })() as any;
    this.netz = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m); this.netz.frustumCulled = false; this.szene.add(this.netz);
  }
  /** t in Sekunden; aktiv sind die zuletzt gezündeten Quellen. */
  schritt(t: number, station: THREE.Object3D) {
    const l = this.quellen.filter(q => t >= q.ab && t < q.ab + (q.lang ?? 4)).sort((a, b) => b.r - a.r).slice(0, N); let H = .01; this.netz.visible = l.length > 0; if (!l.length) return;
    const M = this.mitte.value.set(0, 0, 0); let W = 0; for (const q of l) { M.addScaledVector(q.p, q.r); W += q.r; } M.divideScalar(W);
    for (let i = 0; i < N; i++) { const q = l[i]; if (!q) { this.ort[i].set(0, 0, 900, .001); this.art[i].set(0, 9, 0, 0); continue; } const a = t - q.ab, L = q.lang ?? 4, r = q.r * (.1 + .9 * (1 - Math.exp(-a * 2.4))) * (1 + a * .07); this.ort[i].set(q.p.x, q.p.y, q.p.z, r); const e = Math.max(0, a / L - .32) / .68; this.art[i].set((q.heiss ?? 1.1) * (.62 + .38 * Math.exp(-a * 2.6)) * Math.exp(-((a / L) ** 1.6) * 2.6), e * e * 1.75 + Math.max(0, .12 - a) * 3, 0, 0); H = Math.max(H, q.p.distanceTo(M) + r * 1.44); }
    this.huelle.value = H; this.zeit.value = t; const g = l[0]; this.streck.value = 1.75 / (.6 + .5 * (1 - Math.exp(-(t - g.ab) * .9))) / g.r ** .85;
    station.updateMatrixWorld(); this.netz.matrixAutoUpdate = false; this.netz.matrix.copy(station.matrixWorld).scale(TAUSEND);
  }
}

/** Tausende Metallsplitter, Bahn rechnet die Grafikkarte. Einheiten wie die Station. */
export class Splitter {
  netz: THREE.Mesh; zeit = uniform(-1);
  constructor(l: { ab: number; p: THREE.Vector3; r: number; zahl: number; tempo: number }[], saat = 5) {
    const n = l.reduce((s, q) => s + q.zahl, 0), g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1), z = zufall(saat); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.instanceCount = n; const O = new Float32Array(n * 4), V = new Float32Array(n * 4); let i = 0;
    for (const q of l) for (let k = 0; k < q.zahl; k++, i++) { const u = z() * 2 - 1, w = z() * 6.283, s = Math.sqrt(1 - u * u), x = Math.cos(w) * s, y = u, c = Math.sin(w) * s, v = q.tempo * (.12 + z() ** 2.2 * 1.5); O.set([q.p.x + x * q.r * z(), q.p.y + y * q.r * z(), q.p.z + c * q.r * z(), q.ab + z() * .12], i * 4); V.set([x * v, y * v, c * v, 14 + z() ** 7 * 210], i * 4); }
    g.setAttribute('ort', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('wurf', new THREE.InstancedBufferAttribute(V, 4));
    const o: any = attribute('ort', 'vec4'), w: any = attribute('wurf', 'vec4'), h1: any = hash(instanceIndex), h2: any = hash((instanceIndex as any).add(7919)), h3: any = hash((instanceIndex as any).add(104729)), a: any = this.zeit.sub(o.w), lebt: any = a.greaterThan(0).select(1, 0), achse: any = normalize(vec3(h1, h2, h3).sub(.5)), win: any = a.mul(h2.mul(5).add(.6)), m = new THREE.MeshStandardNodeMaterial({ metalness: .5, roughness: .55 }); m.fog = false;
    const gr: any = vec3(h1.mul(1.7).add(.35), h2.mul(.5).add(.1), h3.mul(1.2).add(.3)).mul(w.w).mul(lebt).mul(smoothstep(9, 5, a)); m.positionNode = drehe((positionGeometry as any).mul(gr), achse, win).add(o.xyz).add(w.xyz.mul(wegF(a)));
    m.normalNode = transformNormalToView(varying(drehe(normalGeometry, achse, win)) as any) as any; const glut: any = varying(exp(a.mul(h1.mul(1.4).add(.5)).negate()).mul(h3.mul(.9).add(.25))); m.colorNode = vec3(.16, .075, .05).mul(varying(h2) as any).add(.02); m.emissiveNode = glutfarbe(glut.mul(1.05)).mul(1.5);
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false;
  }
}

/** Glühende Brocken mit langem Rauchschweif. */
export class Schweife {
  netz: THREE.Mesh; zeit = uniform(-1);
  constructor(l: { ab: number; p: THREE.Vector3; zahl: number; tempo: number; breit: number }[], saat = 8) {
    const n = l.reduce((s, q) => s + q.zahl, 0), SEG = 22, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, SEG, 1), z = zufall(saat); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.instanceCount = n; const O = new Float32Array(n * 4), V = new Float32Array(n * 4); let i = 0;
    for (const q of l) for (let k = 0; k < q.zahl; k++, i++) { const u = z() * 2 - 1, w = z() * 6.283, s = Math.sqrt(1 - u * u), v = q.tempo * (.45 + z() * .9); O.set([q.p.x, q.p.y, q.p.z, q.ab + z() * .1], i * 4); V.set([Math.cos(w) * s * v, u * v, Math.sin(w) * s * v, q.breit * (.4 + z() * z() * 1.5)], i * 4); }
    g.setAttribute('ort', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('wurf', new THREE.InstancedBufferAttribute(V, 4));
    const o: any = attribute('ort', 'vec4'), w: any = attribute('wurf', 'vec4'), s: any = float(1).sub(uv().x), quer: any = uv().y.sub(.5).mul(2), h: any = hash(instanceIndex), a: any = this.zeit.sub(o.w), as: any = a.sub(s.mul(a.min(1.5)).mul(.8)).max(0), ri: any = normalize(w.xyz), seite: any = normalize(cross(ri, vec3(h, h.mul(7).sin(), .37))), bogen: any = seite.mul(as.mul(as).mul(h.sub(.5)).mul(260));
    const p: any = o.xyz.add(w.xyz.mul(wegF(as))).add(bogen), welt: any = (modelWorldMatrix as any).mul(vec4(p, 1)).xyz, rw: any = normalize((modelWorldMatrix as any).mul(vec4(ri, 0)).xyz), sw: any = normalize(cross(rw, welt.sub(cameraPosition))), br: any = w.w.mul(s.sqrt().mul(1.7).add(.22)).mul(a.mul(1.4).clamp(0, 1).mul(a.mul(.09).add(1))).mul(a.greaterThan(0).select(1, 0));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true }); m.fog = false; m.vertexNode = (cameraProjectionMatrix as any).mul((cameraViewMatrix as any).mul(vec4(welt.add(sw.mul(quer).mul(br)), 1)));
    const vs: any = varying(s), vq: any = varying(quer), va: any = varying(a), vh: any = varying(h), n1: any = texture3D(rauschen(), vec3(vs.mul(1.3).sub(va.mul(.22)), vq.mul(.2).add(vh.mul(9)), vh.mul(5).add(va.mul(.04)))), kohl: any = n1.g.mul(.8).add(n1.b.mul(.3)), rand: any = float(1).sub(vq.mul(vq)), dicht: any = smoothstep(.28, .85, rand.mul(.85).add(kohl.sub(.45)).sub(vs.mul(.42))).mul(smoothstep(4.6, 1.5, va)).mul(smoothstep(1, .82, vs)), T: any = float(1.25).sub(vs.mul(2.3)).sub(va.mul(.2)).add(rand.sub(.6).mul(.4)).max(0);
    const farbe: any = mix(vec3(.028, .024, .026), vec3(.13, .09, .075), kohl.mul(rand)).add(glutfarbe(T).mul(1.9)); m.colorNode = farbe; m.opacityNode = dicht.mul(.92); m.premultipliedAlpha = false;
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = 3;
  }
}
/** Flache Plasmawelle mit Fasern, f von 0 bis 1. */
export function plasmaring(farbe: [number, number, number]) {
  const f = uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), v: any = uv().sub(.5), r: any = v.length().mul(2), w: any = v.y.atan(v.x), ri: any = vec3(w.cos(), w.sin(), 0); m.fog = false;
  const n: any = texture3D(rauschen(), ri.mul(.9).add(vec3(0, 0, r.mul(.35).sub(f.mul(.5))))), fein: any = texture3D(rauschen(), ri.mul(3.7).add(vec3(0, 0, r.mul(.5)))), front: any = smoothstep(.9, .985, r.add(n.r.sub(.5).mul(.09))).mul(smoothstep(1, .985, r)), fahne: any = smoothstep(.45, .97, r).pow(3).mul(smoothstep(1, .96, r)).mul(fein.g.mul(1.5).sub(.35).max(0));
  m.colorNode = vec3(...farbe).mul(front.mul(2.6).add(fahne.mul(.9))).add(vec3(1.6, 1.3, 1).mul(front.pow(3))).mul(float(1).sub(f).pow(1.5)); const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), m); g.frustumCulled = false; g.visible = false; return { g, f };
}

/** Kleine Feuerbälle für Gefechte: je Bild ein Viereck, in dem ein paar Schichten Rauschfeuer durchlaufen werden. */
export class Kleinfeuer {
  netz: THREE.Mesh; zeit = uniform(0); private o: THREE.InstancedBufferAttribute; private a: THREE.InstancedBufferAttribute; private k = 0;
  constructor(readonly n = 40) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.instanceCount = n; this.o = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-1e4), 4); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4); for (const q of [this.o, this.a]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ort', this.o); g.setAttribute('art', this.a);
    const o: any = attribute('ort', 'vec4'), k: any = attribute('art', 'vec4'), alter: any = this.zeit.sub(o.w), f: any = alter.div(k.y).clamp(0, 1), lebt: any = alter.greaterThanEqual(0).and(alter.lessThan(k.y)).select(1, 0), gr: any = k.x.mul(float(.25).add(float(1).sub(exp(f.mul(-5))).mul(.8)).add(f.mul(.2))).mul(lebt), c0: any = o.xyz.add(vec3(0, 0, k.w.mul(wegF(alter, 1.6, .3)))), c: any = (cameraViewMatrix as any).mul(vec4(c0.add(biegTSL(c0.z)), 1));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.fog = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.vertexNode = (cameraProjectionMatrix as any).mul(vec4(c.xy.add((positionGeometry as any).xy.mul(gr)), c.z, 1));
    const vf: any = varying(f), vs: any = varying(k.z), nt = rauschen(); m.fragmentNode = Fn(() => {
      const p: any = uv().sub(.5).mul(2), r2: any = dot(p, p), s: any = vec3(0).toVar(), frei: any = float(1).toVar(), hitz: any = float(1.3).mul(exp(vf.mul(-2.1))), er: any = vf.pow(1.8).mul(1.5), tief: any = float(1).sub(r2).max(0).sqrt(), sch: any = tief.mul(2 / 7), j: any = interleavedGradientNoise(screenCoordinate);
      If(r2.greaterThan(1), () => { (p as any).x.greaterThan(-9).discard(); });
      Loop(7, ({ i }: any) => { const q: any = vec3(p, tief.sub(sch.mul(float(i).add(j)))), np: any = q.mul(float(.5).sub(vf.mul(.14))).add(vec3(vs.mul(7.1), vs.mul(3.3).sub(vf.mul(.12)), vs)), n1: any = (texture3D(nt, np.mul(.55)) as any).level(0), n2: any = (texture3D(nt, np.mul(1.5).add(n1.xyz.mul(.12))) as any).level(0), D: any = float(1).sub(q.length()).mul(1.5).add(n1.g.mul(.8).add(n2.g.mul(.65)).sub(.82).mul(1.7)).sub(er).max(0), a: any = float(1).sub(exp(D.mul(3).min(1).mul(sch).mul(-7))), T: any = hitz.mul(float(.62).add(D.mul(.35)).add(float(.42).sub(n2.g.mul(.7)).mul(1.5)));
        s.addAssign(mix(vec3(.012, .01, .01), vec3(.11, .08, .065), n2.r.mul(n1.g).mul(1.4)).add(glutfarbe(T).mul(1.7)).mul(a).mul(frei)); frei.mulAssign(float(1).sub(a)); });
      return vec4(s, float(1).sub(frei)); })() as any;
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = 4;
  }
  neu(p: THREE.Vector3, r: number, lang = 1.6, vz = 0) { const i = this.k++ % this.n; this.o.setXYZW(i, p.x, p.y, p.z, this.zeit.value); this.a.setXYZW(i, r, lang, Math.random() * 10, vz); this.o.needsUpdate = this.a.needsUpdate = true; }
  explosion(p: THREE.Vector3, g = 1, vz = 0) { const q = new THREE.Vector3(), z = () => (Math.random() - .5) * 2; this.neu(p, 11 * g, 1.9, vz); for (let i = 0; i < 3; i++) this.neu(q.set(p.x + z() * 6 * g, p.y + z() * 6 * g, p.z + z() * 6 * g), (4 + Math.random() * 5) * g, 1 + Math.random(), vz); }
}
