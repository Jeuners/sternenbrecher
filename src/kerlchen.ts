// Das Claude-Code-Kerlchen aus Klötzen: einmal als Festung (Borg-Bauart), einmal als kleine Drohne.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { attribute, exp, float, normalize, positionGeometry, smoothstep, texture3D, uniform, varying, vec3, vec4 } from 'three/tsl';
import { drehe, rauschen, wegF } from './explosion';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leucht, panzerMaterial, zufall } from './panzer';
import type { Lager } from './schiffe';

// Rasterteile: Mitte x/y, Breite, Höhe, Tiefe
const RUMPF = [0, .55, 8, 5, 5], ARME = [[-4.65, .35, 1.3, 1.35, 2.2], [4.65, .35, 1.3, 1.35, 2.2]], BEINE = [-3.3, -1.75, 1.75, 3.3].map(x => [x, -2.95, .85, 2, 1.9]), AUGEN = [-2.05, 2.05], AY = 1.55;
export const GROESSE = 760, TEILE = [RUMPF, ...ARME, ...BEINE];

/** Zeitplan des Zerbrechens in Sekunden nach dem Einschlag. */
export const BRUCH = { arme: [.444, .889], beine: [3.556, 4.0, 4.444, 4.889], ende: 7.111 };
interface Zelle { m: THREE.Vector3; h: THREE.Vector3; teil: number; ab: number; w: THREE.Vector3 }
export class Festung {
  g = new THREE.Group(); private augen: THREE.Group[] = []; private blinz = 2; zeit = uniform(-1); druck = uniform(0); zellen: Zelle[] = [];
  constructor(l: Lager, treffer: { ab: number; p: THREE.Vector3; r: number }[] = []) {
    const S = GROESSE, z = zufall(1234), z1 = () => z() * 2 - 1, q: THREE.BufferGeometry[] = [], kante: THREE.BufferGeometry[] = [], gruen: THREE.BufferGeometry[] = [], { zeit, druck } = this, weit = new THREE.Vector3();
    // Unregelmäßige Bruchstücke: jedes Teil wird wiederholt an zufälliger Stelle geteilt
    TEILE.forEach(([x, y, b, h, t], teil) => { const teile = (x0: number[], x1: number[], n: number) => { const g = x1.map((v, i) => v - x0[i]), a = g.indexOf(Math.max(...g)); if (n <= 0 || g[a] < .62) { const m = new THREE.Vector3(...x0.map((v, i) => (v + x1[i]) / 2)).multiplyScalar(S), c = m.clone().sub(weit.set(x * S, y * S, 0)); let ab = BRUCH.ende + c.length() * .00005 + z() * .1; if (!teil) for (const q of treffer) { const d = m.distanceTo(q.p); if (d < q.r) ab = Math.min(ab, q.ab + d * .00012 + z() * .25); } const aus = c.normalize().add(weit.set(z1(), z1(), z1()).multiplyScalar(.55)).normalize().multiplyScalar((ab < BRUCH.ende ? 900 : 1500) * (.35 + z() ** 1.6 * 1.9)); if (ab < BRUCH.ende && !teil) { aus.z *= .22; aus.x *= 1.5; aus.y *= 1.4; } this.zellen.push({ m, h: new THREE.Vector3(...g).multiplyScalar(S / 2), teil, ab, w: aus }); return; } const s = x0[a] + g[a] * (.3 + z() * .4), m1 = [...x1], m0 = [...x0]; m1[a] = m0[a] = s; teile(x0, m1, n - 1); teile(m0, x1, n - 1); }; teile([x - b / 2, y - h / 2, -t / 2], [x + b / 2, y + h / 2, t / 2], teil ? 3 : 7); });
    const glied = TEILE.map(([x, y], i) => { const m = new THREE.Vector3(x * S, y * S, 0); return { m, ab: !i ? 1e6 : i < 3 ? BRUCH.arme[i - 1] : BRUCH.beine[i - 3], v: i < 3 ? new THREE.Vector3(Math.sign(x) * 620, 160, 260) : new THREE.Vector3(x * 70, -520, 330) }; });
    // Jeder Klotz trägt Bruchstück und Glied als Merkmale mit, den Flug rechnet die Grafikkarte
    const k = (l: THREE.BufferGeometry[], x: number, y: number, zz: number, b: number, h: number, t: number, zelle?: Zelle, teil = -1) => { const g = new THREE.BoxGeometry(b * S, h * S, t * S); g.translate(x * S, y * S, zz * S); let c = zelle; if (!c) { let d = 1e9; for (const e of this.zellen) { if (teil >= 0 && e.teil !== teil) continue; const q = Math.max(Math.abs(e.m.x - x * S) - e.h.x, 0) + Math.max(Math.abs(e.m.y - y * S) - e.h.y, 0) + Math.max(Math.abs(e.m.z - zz * S) - e.h.z, 0); if (q < d) { d = q; c = e; } } } const G = glied[c!.teil], n = 24, set = (name: string, v: number[]) => g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => v[i & 3]), 4)); set('zm', [...c!.m.toArray(), c!.ab]); set('zw', [...c!.w.toArray(), z()]); set('gm', [...G.m.toArray(), G.ab]); set('gw', [...G.v.toArray(), c!.teil]);
      const p = g.attributes.position, N = g.attributes.normal, e = new Float32Array(n * 4); if (zelle) { const [X, Y, B, H, T] = TEILE[zelle.teil]; for (let i = 0; i < n; i++) { const o = [p.getX(i) - c!.m.x, p.getY(i) - c!.m.y, p.getZ(i) - c!.m.z]; const aus = Math.max(Math.abs(p.getX(i) / S - X) / (B / 2) * Math.abs(N.getX(i)), Math.abs(p.getY(i) / S - Y) / (H / 2) * Math.abs(N.getY(i)), Math.abs(p.getZ(i) / S) / (T / 2) * Math.abs(N.getZ(i))); e.set([o[0] / c!.h.x, o[1] / c!.h.y, o[2] / c!.h.z, aus > .999 ? 0 : 1], i * 4); } } g.setAttribute('ecke', new THREE.BufferAttribute(e, 4)); g.deleteAttribute('uv'); l.push(g); };
    const imAuge = (x: number, y: number) => AUGEN.some(a => Math.abs(x - a) < .75) && Math.abs(y - AY) < .95;
    for (const c of this.zellen) k(q, c.m.x / S, c.m.y / S, c.m.z / S, c.h.x * 2 / S, c.h.y * 2 / S, c.h.z * 2 / S, c);
    TEILE.forEach(([x, y, b, h, t], teil) => {
      const vz = t / 2, d = .035, leiste = (x: number, y: number, zz: number, b: number, h: number, t: number) => { const L = Math.max(b, h, t), n = Math.ceil(L / .4); for (let i = 0; i < n; i++) { const o = ((i + .5) / n - .5) * L; k(kante, x + (b === L ? o : 0), y + (h === L ? o : 0), zz + (t === L ? o : 0), b === L ? L / n : b, h === L ? L / n : h, t === L ? L / n : t, undefined, teil); } };
      for (const s of [-1, 1]) for (const f of [-1, 1]) { leiste(x + s * b / 2, y, f * vz, d, h, d); leiste(x, y + s * h / 2, f * vz, b, d, d); leiste(x + s * b / 2, y + f * h / 2, 0, d, d, t); }
      // Aufbauten: vorne dicht, an Seiten und oben höher
      const n = b * h * 26 | 0; for (let i = 0; i < n; i++) { const w = .05 + z() * z() * .75, v = .05 + z() * z() * .5, px = x + (z() - .5) * (b - w), py = y + (z() - .5) * (h - v), r = .03 + z() ** 3 * .3; if (x === 0 && (Math.abs(px) < .2 + w / 2 || imAuge(px, py))) continue; k(q, px, py, vz + r / 2, w, v, r, undefined, teil); }
      const m = (h + b) * t * 5 | 0; for (let i = 0; i < m; i++) { const w = .06 + z() * z() * .5, v = .06 + z() * z() * .7, r = .04 + z() ** 4 * .3, pz = (z() - .5) * (t - v); if (z() < h / (h + b)) { const s = z() < .5 ? -1 : 1; k(q, x + s * (b / 2 + r / 2), y + (z() - .5) * (h - w), pz, r, w, v, undefined, teil); } else { const s = z() < .7 ? 1 : -1; k(q, x + (z() - .5) * (b - w), y + s * (h / 2 + r / 2), pz, w, r, v, undefined, teil); } }
    });
    // Der Graben: senkrechte Kerbe zwischen den Augen
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k(kante, s * .17, -1.95 + (i + .5) * 5 / 12, 2.53, .03, 5 / 12, .05, undefined, 0); for (let i = 0; i < 14; i++) k(gruen, 0, -1.75 + i * .355, 2.52, .1, .27, .03, undefined, 0);
    const zm: any = attribute('zm', 'vec4'), zw: any = attribute('zw', 'vec4'), gm: any = attribute('gm', 'vec4'), gw: any = attribute('gw', 'vec4'), a1: any = zeit.sub(gm.w).max(0), a2: any = zeit.sub(zm.w).max(0), s: any = zw.w;
    const w1: any = wegF(a1, .9, .5).mul(.34), x1: any = normalize(vec3(gw.y.mul(.01).sub(2), gw.x.mul(.004).add(.4), gw.x.mul(-.004).add(.3))), w2: any = wegF(a2, .5, .2).mul(s.mul(1.5).add(.25)), x2: any = normalize(vec3(s.mul(17).sin(), s.mul(31).sin(), s.mul(53).sin()).add(.01));
    const eins = (p: any): any => gm.xyz.add(drehe(p.sub(gm.xyz), x1, w1)).add(gw.xyz.mul(wegF(a1, .55, .35)));
    const atem: any = zm.xyz.sub(vec3(0, 418, 0)).mul(druck.mul(s.mul(.028).add(.012))), c1: any = eins(zm.xyz).add(atem), ortN: any = c1.add(drehe(drehe((positionGeometry as any).sub(zm.xyz).mul(smoothstep(12.6, 10, zeit)), x1, w1), x2, w2)).add(zw.xyz.mul(wegF(a2, .8, .3)));
    const v1: any = varying(vec4(x1, w1)), v2: any = varying(vec4(x2, w2)), dreh = (n: any) => drehe(drehe(n, normalize(v1.xyz), v1.w), normalize(v2.xyz), v2.w), ecke: any = varying(attribute('ecke', 'vec4')), alt: any = varying(a2), da: any = varying(a2.greaterThan(0).select(1, 0));
    const mat = panzerMaterial(l.borg, { skala: 900, farbe: [.85, .24, .1], glut: [3, 1.5, .6], glutStaerke: 1.6, metall: .35, rau: .8, relief: 2, lokal: true, schwelle: .5, dreh, foto: { a: l.fWand, b: l.fWand2, skala: 1500, hell: 9, relief: 1.2 }, extra: (p, a) => { const heil: any = a.mul(vec3(.3, 5, 1.6)).mul(smoothstep(330, 60, p.x.abs())).mul(smoothstep(1800, 1900, p.z)).mul(.8).add(a.mul(.16)).mul(float(1).sub(da.mul(.8))), fleck: any = (texture3D(rauschen(), p.mul(.00042)) as any).level(0), kn: any = ecke.xyz.abs(), rand: any = kn.x.max(kn.y).min(kn.x.max(kn.z)).min(kn.y.max(kn.z)), kalt: any = exp(alt.mul(-.42)), glueht: any = ecke.w.mul(druck.mul(.4).clamp(0, 1).max(da)).mul(kalt.mul(kalt)), adern: any = smoothstep(.075, .0, fleck.r.sub(.5).abs()).mul(fleck.g.add(.35)); return heil.add(vec3(4.2, 1.05, .14).mul(glueht).mul(adern.mul(1.5).add(smoothstep(.62, .95, fleck.b)).add(smoothstep(.86, 1, rand).mul(.5)).add(.05))).add(vec3(5, 1.3, .2).mul(da.mul(kalt.mul(kalt))).mul(smoothstep(.9, 1, rand)).mul(ecke.w.oneMinus()).mul(.7)); } });
    const kM = leucht(5, 1.6, .55, false), gM = leucht(.6, 4.6, 1.5, false); kM.colorNode = vec3(5, 1.6, .55).mul(float(1).sub(varying(a2.mul(.45).clamp(0, 1)) as any)); for (const m of [mat, kM, gM]) m.positionNode = ortN;
    for (const [n, m] of [[q, mat], [kante, kM], [gruen, gM]] as [THREE.BufferGeometry[], THREE.Material][]) { const x = new THREE.Mesh(mergeGeometries(n)!, m); x.frustumCulled = false; this.g.add(x); }
    const schwarz = new THREE.MeshBasicMaterial({ color: 0x010302 }); schwarz.fog = false;
    for (const x of AUGEN) { const a = new THREE.Group(); a.position.set(x * S, AY * S, 2.56 * S); a.add(new THREE.Mesh(new THREE.BoxGeometry(.86 * S, 1.5 * S, .12 * S), schwarz)); const p = new THREE.Mesh(new THREE.BoxGeometry(.2 * S, .42 * S, .06 * S), leucht(.35, 3.2, 1, false)); p.position.z = .3 * S; a.add(p); a.userData.p = p; const ra = new THREE.BoxGeometry(.92 * S, .035 * S, .2 * S); for (const s of [-1, 1]) { const r = new THREE.Mesh(ra, leucht(.4, 3, 1, false)); r.position.y = s * .77 * S; a.add(r); } this.augen.push(a); this.g.add(a); }
  }
  heil() { this.zeit.value = -1; this.druck.value = 0; this.augen.forEach(a => a.visible = true); }
  auge(i: number, da: boolean) { const a = this.augen[i], d = this.druck.value; a.visible = da; a.position.z = (2.56 + d * .16) * GROESSE; a.position.x = AUGEN[i] * GROESSE * (1 + d * .025); }
  /** Pupillen folgen dem Spieler, ab und zu ein Blinzeln. */
  schritt(dt: number, x: number, y: number, wach: number, schreck = 0) { if (schreck) { this.blinz = 9; for (const a of this.augen) { a.scale.set(1 + schreck * .12, 1 + schreck * .22, 1); const p = a.userData.p as THREE.Mesh; p.scale.setScalar(1 - schreck * .45); p.position.x *= .9; p.position.y *= .9; } return; } for (const a of this.augen) { a.scale.x = 1; (a.userData.p as THREE.Mesh).scale.setScalar(1); } if ((this.blinz -= dt) < -.16) this.blinz = 1.6 + Math.random() * 2.4; const zu = this.blinz < 0 ? Math.max(.06, Math.abs(this.blinz + .08) / .08) : 1; for (const a of this.augen) { a.scale.y = zu * (.12 + .88 * wach); const p = a.userData.p as THREE.Mesh; p.position.x += (THREE.MathUtils.clamp(x, -1, 1) * 210 - p.position.x) * Math.min(1, dt * 5); p.position.y += (THREE.MathUtils.clamp(y, -1, 1) * 330 - p.position.y) * Math.min(1, dt * 5); } }
}

let gK: THREE.BufferGeometry, gA: THREE.BufferGeometry, gD: THREE.BufferGeometry, mK: THREE.Material;
export function drohne(l: Lager) {
  if (!gK) {
    const b = (x: number, y: number, z: number, w: number, h: number, t: number, r = .16) => { const g = new RoundedBoxGeometry(w, h, t, 3, r).translate(x, y, z), n = g.index ? g.toNonIndexed() : g; return n; }, z = zufall(11);
    gK = mergeGeometries([b(0, .55, 0, 8, 5, 4, .28), ...[...ARME, ...BEINE].map(([x, y, w, h, t]) => b(x, y, 0, w, h, t * .8))])!; gA = mergeGeometries(AUGEN.map(x => b(x, AY, 2.02, .95, 1.6, .2, .06)))!;
    const teile = AUGEN.map(x => b(x, AY, 1.98, 1.35, 2, .16, .06)); for (let i = 0; i < 46; i++) { const w = .3 + z() * 1.3, h = .2 + z() * .7, f = z(); f < .6 ? teile.push(b((z() * 2 - 1) * 3.2, .55 + (z() * 2 - 1) * 1.9, -2.02, w, h, .3 + z() * .3, .05)) : f < .8 ? teile.push(b((z() * 2 - 1) * 3.2, 3.05, (z() * 2 - 1) * 1.4, w, .25, h * 1.4, .05)) : teile.push(b((z() < .5 ? -1 : 1) * 4.02, .55 + (z() * 2 - 1) * 1.8, (z() * 2 - 1) * 1.3, .22, h, w, .05)); } gD = mergeGeometries(teile)!;
    mK = panzerMaterial(l.hell, { skala: 9, farbe: [.8, .17, .05], glut: [1, .4, .1], glutStaerke: 0, metall: .35, rau: .7, relief: .8, lokal: true, foto: { a: l.fJaeger, skala: 7, hell: 1.25, relief: 1.1 }, extra: (_: any, a: any) => a.mul(vec3(.4, .34, .3)) });
  }
  const g = new THREE.Group(); g.add(new THREE.Mesh(gK, mK), new THREE.Mesh(gA, l.gruen), new THREE.Mesh(gD, l.mDunkel)); return g;
}
