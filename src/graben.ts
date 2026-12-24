// Der Graben im Strahl: Panzerwände, Hindernisse mit Durchlass, Geschütze.
import * as THREE from 'three/webgpu';
import { float, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { ABSCHNITTE, abschnitt, bieg, dehnung, INSEL, insel, inselGrenzen, weite } from './bogen';
import { leucht, panzerMaterial, Quader, zufall } from './panzer';
import { geschuetz, type Lager } from './schiffe';
import { nebelHimmel, sterne } from './himmel';
import { drohne } from './kerlchen';
import { feuerball } from './kugel';

export const G = { X: 26, UNTEN: -24, OBEN: 17, LAENGE: 11800, ENDE: 14400, PX: 6, PY: -8, FX: 20, FU: -18.5, FO: 12 };
export interface Kasten { x0: number; x1: number; y0: number; y1: number }
export interface Hindernis { gesagt?: boolean; art: number; ansage?: 'drueber' | 'drunter' | 'saeulen' | 'tor' | 'laser'; laser?: { hoch: boolean; c: number; netze: THREE.Group[] }; z: number; t: number; k: Kasten[]; sx: number; sy: number; seiten?: [[number, number], [number, number]]; tor?: { cx: number; netze: THREE.Group[]; spalt: number } }
export interface Drohne extends Turm { abstand: number; ox: number; oy: number; t: number }
export interface Turm { g: THREE.Group; leben: number; p: THREE.Vector3; uhr: number; blitz: number }

const klemm = (v: number, g: number) => Math.max(-g, Math.min(g, v));
export class Graben {
  szene = new THREE.Scene(); hindernisse: Hindernis[] = []; tuerme: Turm[] = []; drohnen: Drohne[] = []; kernball = feuerball(); kern = uniform(1); private glut: THREE.Mesh; private teile: { g: THREE.Object3D; ab: number; bis: number }[] = []; lampe = new THREE.PointLight(0x9fd0ff, 190, 130, 1.5); blitz = new THREE.PointLight(0xff8030, 0, 220, 1.5);
  constructor(l: Lager) {
    const S = this.szene, z = zufall(2027), { X, UNTEN: U, OBEN: O, LAENGE: L } = G; S.backgroundNode = nebelHimmel(); S.add(sterne()); S.fog = new THREE.FogExp2(0x04120b, .00125);
    const sonne = new THREE.DirectionalLight(0xffb27a, 2.6); sonne.position.set(.55, 1, .25); S.add(sonne, new THREE.HemisphereLight(0x4a5a66, 0x0c3a20, .9), this.lampe, this.blitz);
    // Streulicht der Leuchtbänder direkt im Material: grün von unten, orange von der Oberkante
    const extra = (p: any, a: any) => { const puls: any = p.z.mul(Math.PI / 50).cos().mul(.5).add(.5).pow(2).mul(.8).add(.35); return a.mul(vec3(.5, 6.5, 2)).mul(p.y.sub(U).max(0).mul(-.085).exp()).mul(puls).add(a.mul(vec3(7, 1.9, .5)).mul(p.y.sub(O).abs().mul(-.2).exp())); };
    const mat = panzerMaterial(l.borg, { skala: 46, farbe: [.07, .08, .083], glut: [.6, 3.4, 1.2], glutStaerke: 1.2, metall: .6, rau: .62, relief: 2.2, schwelle: .6, extra, foto: { a: l.fWand, b: l.fWand2, quer: l.fBoden, skala: 34, hell: 10.5, relief: 1.7 } }), hin = panzerMaterial(l.borg, { skala: 20, farbe: [.13, .12, .115], glut: [3, 1, .3], glutStaerke: 1.6, metall: .5, rau: .7, relief: 1.6, extra, foto: { a: l.fWand2, skala: 20, hell: 9, relief: 1.4 } }), rohrM = new THREE.MeshStandardNodeMaterial({ color: 0x23282b, metalness: .85, roughness: .34 });
    const or = leucht(5, 1.55, .45), gr = leucht(.45, 4, 1.25), orF = leucht(5, 1.55, .45), zyl = new THREE.CylinderGeometry(.5, .5, 1, 10, 10); zyl.rotateX(Math.PI / 2); const matF = mat.clone(); for (const m of [mat, or, gr, rohrM]) (m as any).positionNode = dehnung(); const fest = (g: THREE.Object3D, ab: number, bis: number) => { S.add(g); this.teile.push({ g, ab, bis }); };
    const T = 240; for (let n = -2; n < G.ENDE / T; n++) {
      const z0 = -n * T, m = z0 - T / 2, q = new Quader(), o = new Quader(), g = new Quader(), r = new Quader(), L2 = new Quader();
      L2.dazu(-X - 15, U / 2 + O / 2 - 10, m, 30, O - U + 20, T).dazu(X + 15, U / 2 + O / 2 - 10, m, 30, O - U + 20, T).dazu(0, U - 3, m, X * 2, 6, T); for (const s of [-1, 1]) L2.dazu(s * (X + 170), O - 16, m, 290, 24, T);
      for (let i = 0; i < 96; i++) { const s = z() < .5 ? -1 : 1, t = 3 + z() * z() * 46, h = 1.5 + z() * z() * 15, d = .6 + z() * z() * 4.6; q.dazu(s * (X - d / 2 + .3), U + h / 2 + z() * (O - U - h), z0 - z() * T, d, h, t); }
      for (let i = 0; i < 44; i++) { const b = 2 + z() * 13, h = .5 + z() * z() * 3.6; q.dazu((z() * 2 - 1) * (X - 5), U + h / 2 - .1, z0 - z() * T, b, h, 3 + z() * z() * 40); }
      for (let i = 0; i < 58; i++) { const s = z() < .5 ? -1 : 1, h = 1 + z() ** 4 * 62, b = 4 + z() * 20; q.dazu(s * (X + 4 + b / 2 + z() * z() * 210), O - 4 + h / 2, z0 - z() * T, b, h, 5 + z() * 34); }
      for (let i = 0; i < 9; i++) { const s = z() < .5 ? -1 : 1, d = .7 + z() * 1.8; r.dazu(s * (X - 1.4 - d - z() * 2), U + 3 + z() * (O - U - 7), m, d, d, T * (.3 + z() * .7)); }
      for (let i = 0; i < 3; i++) { const zz = z0 - 40 - i * 80; for (const s of [-1, 1]) { q.dazu(s * (X - 1.6), (U + O) / 2, zz, 4.2, O - U, 5.5); o.dazu(s * (X - 3.8), O - 6, zz, .25, 8, 1.1); g.dazu(s * (X - 3.8), U + 8, zz, .25, 9, .7); } q.dazu(0, U + .8, zz, X * 2, 2.6, 5.5); }
      for (const s of [-1, 1]) { o.dazu(s * (X + .3), O + .3, m, .9, .7, T); for (let i = 0; i < 4; i++) g.dazu(s * (X - .3), U + 1.6, z0 - 30 - i * 60, .6, .6, 46); } g.dazu(-8, U + .15, m, .35, .3, T).dazu(8, U + .15, m, .35, .3, T);
      // Geschlossener Abschnitt: Decke, Rippen, Leuchtringe
      if (z0 <= -8160 && z0 > -9840) { L2.dazu(0, O + 9, m, 2 * X + 60, 16, T); for (let i = 0; i < 46; i++) { const b = 2 + z() * 12, h = .6 + z() * z() * 3; q.dazu((z() * 2 - 1) * (X - 5), O + 1.2 - h / 2, z0 - z() * T, b, h, 3 + z() * 30); } for (let i = 0; i < 4; i++) { const zz = z0 - 30 - i * 60; o.dazu(0, O + .4, zz, X * 1.5, .5, 1.3).dazu(-X + .4, (U + O) / 2, zz, .5, (O - U) * .7, 1.3).dazu(X - .4, (U + O) / 2, zz, .5, (O - U) * .7, 1.3); } }
      const G2 = new THREE.Group(); G2.add(q.netz(mat), L2.netz(mat, Quader.lang), o.netz(or, Quader.lang), g.netz(gr, Quader.lang), r.netz(rohrM, zyl)); fest(G2, z0, z0 - T);
    }
    // Hindernisse, vorne leuchtend gerahmt
    const rahmen = (q: Quader, k: Kasten, zz: number) => { const b = k.x1 - k.x0, h = k.y1 - k.y0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2; q.dazu(x, k.y0 + .2, zz, b, .4, .4).dazu(x, k.y1 - .2, zz, b, .4, .4).dazu(k.x0 + .2, y, zz, .4, h, .4).dazu(k.x1 - .2, y, zz, .4, h, .4); };
    const q = new Quader(), o = new Quader(), strahl = leucht(9, .55, .4, false), kante = leucht(9, 4.5, 2.6, false); let zz = -620, letzte = -1, nr = 0;
    this.gabeln(l, fest, hin, matF, orF, leucht(.45, 4, 1.25), z);
    while (zz > -L + 500) {
      // Erst nur Balken, dann nur Säulen, dann Balken und Säulen, dann Tore dazu, zuletzt alles gemischt
      const s = -zz, wahl = s < 2700 ? [0] : s < 3900 ? [1] : s < 5400 ? [0, 1] : s < 5800 ? [3] : s < 7200 ? [0, 1, 3] : [0, 1, 2, 3]; const W = weite(s), ab = abschnitt(s), FX = G.FX + W, B = X + W + 3; let art = wahl[z() * wahl.length | 0]; if (wahl.length > 1 && art === letzte) art = wahl[(wahl.indexOf(art) + 1) % wahl.length]; const neu = art !== letzte && !this.hindernisse.some(h => h.art === art); if (s > 8250 && s < 9750 && letzte !== 4) art = 4; if (ab?.art === 'gabel') art = 6; else if (W > 14 && nr % 3 !== 2) art = 5; else if (W < -2 && (art === 1 || art === 2)) art = 0; else if (W > 14 && art === 4) art = 5; letzte = art; const h: Hindernis = { art, z: zz, t: 9, k: [], sx: 0, sy: -2 };
      const quer = (y: number, d = 3.6) => { h.k.push({ x0: -B, x1: B, y0: y - d, y1: y + d }); h.sy = y > -3 ? (y - d + G.FU) / 2 : (y + d + G.FO) / 2; }, hoch = (x: number, d = 4.4) => { h.k.push({ x0: x - d, x1: x + d, y0: U, y1: O }); h.sx = x > 0 ? (x - d - FX) / 2 : (x + d + FX) / 2; };
      if (art === 6) { // Gabelung: links niedrige Balken unter Dach, rechts offene Säulen
        const y = [-12, -3, 6][z() * 3 | 0], sy = y > -3 ? (y - 3 + G.FU) / 2 : (y + 3 + G.FO) / 2, x = INSEL + 14 + z() * (B - INSEL - 28), rx = x - 4 - INSEL > B - x - 4 ? (INSEL + 3 + x - 4) / 2 : (x + 4 + FX) / 2; h.k = [{ x0: -B, x1: -INSEL, y0: y - 3, y1: y + 3 }, { x0: x - 4, x1: x + 4, y0: U, y1: O }]; h.seiten = [[-(INSEL + FX) / 2 - 1, sy], [rx, -2]]; h.sx = rx; h.sy = -2;
      } else if (art === 5) { // Säulenwald: ein Platz bleibt frei
        const n = W > 40 ? 6 : 4, b = 2 * (FX + 4) / n, vor = this.hindernisse.at(-1)?.sx ?? 0, frei = Math.max(0, Math.min(n - 1, Math.round((vor + (z() * 2 - 1) * 46 + FX + 4) / b - .5))); for (let i = 0; i < n; i++) { const x = -FX - 4 + (i + .5) * b; if (i === frei) { h.sx = Math.max(-FX, Math.min(FX, x)); continue; } if (z() < .22) continue; const d = 2.6 + z() * 2.6, xx = x + (z() - .5) * (b - 2 * d - 9) * .5; h.k.push({ x0: xx - d, x1: xx + d, y0: U, y1: O + (W > 40 ? 34 : 0) }); }
      } else if (art === 0) { if (s < 2700) { const unten = nr % 2 === 0; quer(unten ? -13 : 5.5, s < 1500 ? 4.6 : 5.6); if (nr < 4) h.ansage = unten ? 'drueber' : 'drunter'; } else quer([-11, -3.5, 5][z() * 3 | 0]); } else if (art === 1) hoch((z() * 2 - 1) * 9); else if (art === 2) { quer(z() < .5 ? -9 : 4, 2.6); hoch((z() * 2 - 1) * 7, 2.6); }
      else if (art === 4) {
        const hoch = this.hindernisse.filter(h => h.art === 4).length % 2 === 0, c = hoch ? (z() * 2 - 1) * 10 : -3.25 + (z() * 2 - 1) * 5, netze: THREE.Group[] = [];
        for (const s of [-1, 1]) { const g = new THREE.Group(), a = new Quader(), b = new Quader(); for (let i = 0; i < 9; i++) { const d = i ? .34 : .8, e = s * i * 3.4, q = i ? a : b; hoch ? q.dazu(e, (U + O) / 2, 0, d, O - U, d) : q.dazu(0, e, 0, 2 * B, d, d); } g.add(a.netz(strahl), b.netz(kante)); g.position.z = zz; S.add(g); netze.push(g); }
        h.laser = { hoch, c, netze }; hoch ? h.sx = c : h.sy = c; h.k = hoch ? [{ x0: -90, x1: c - 9, y0: U, y1: O }, { x0: c + 9, x1: 90, y0: U, y1: O }] : [{ x0: -B, x1: B, y0: -90, y1: c - 8 }, { x0: -B, x1: B, y0: c + 8, y1: 90 }];
      }
      else { const cx = (z() * 2 - 1) * 9, netze: THREE.Group[] = []; for (const s of [-1, 1]) { const g = new THREE.Group(), a = new Quader().dazu(s * 55, (U + O) / 2, 0, 110, O - U, 9), b = new Quader(); for (let i = 0; i < 9; i++) a.dazu(s * (4 + z() * 26), U + 4 + z() * 32, 4.8, 3 + z() * 7, 2 + z() * 6, 2); b.dazu(s * .3, (U + O) / 2, 4.7, .6, O - U, .5); g.add(a.netz(hin), b.netz(orF)); g.position.z = zz; S.add(g); netze.push(g); } h.tor = { cx, netze, spalt: 30 }; h.sx = cx; h.k = [{ x0: -90, x1: cx - 30, y0: U, y1: O }, { x0: cx + 30, x1: 90, y0: U, y1: O }]; }
      if (!h.tor && !h.laser) for (const k of h.k) { q.dazu((k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2, zz, k.x1 - k.x0, k.y1 - k.y0, h.t); rahmen(o, k, zz + h.t / 2 + .15); }
      if (neu && art === 5) h.ansage = 'saeulen'; if (neu && art === 3) h.ansage = 'tor'; if (neu && art === 4) h.ansage = 'laser'; nr++; this.hindernisse.push(h); zz -= s < 1800 ? 400 : 330 - 90 * Math.min(1, s / 8000) + z() * 70;
    }
    S.add(q.netz(hin), o.netz(orF));
    for (let s = 1650; s < L - 500; s += (s < 4000 ? 230 : 130) + z() * 95) { let p = -s; if (this.hindernisse.some(h => Math.abs(h.z - p) < 26)) p -= 45; const g = geschuetz(l), a = z(), W = weite(s), x = a < .72 ? (z() < .5 ? -1 : 1) * (X + W - 7) : insel(s) || abschnitt(s)?.art === 'gabel' ? INSEL + 8 + z() * 24 : (z() * 2 - 1) * (11 + Math.max(0, W)), y = a < .72 ? U + 9 + z() * 24 : U + 5.6; g.position.set(x, y, p); S.add(g); if (a < .72) S.add(new Quader().dazu(Math.sign(x) * (X + W - 4), y - 5.6, p, 12, 1.6, 7).netz(matF)); this.tuerme.push({ g, leben: 2, p: g.position, uhr: z() * 1.2, blitz: 0 }); }
    for (let i = 0; i < 14; i++) { const g = drohne(l); g.visible = false; S.add(g); this.drohnen.push({ g, leben: 0, p: g.position, uhr: 0, blitz: 0, abstand: 0, ox: 0, oy: 0, t: 0 }); }
    this.hindernisse.sort((a, b) => b.z - a.z);
    // Stirnwand mit Schacht: dahinter liegt der Kern
    { const E = -G.ENDE, { PX: x, PY: y } = G, w = new Quader(), r = new Quader(), k = new Quader(), h = 7; w.dazu((-X + x - h) / 2, (U + O) / 2, E - 10, x - h + X, O - U, 20).dazu((X + x + h) / 2, (U + O) / 2, E - 10, X - x - h, O - U, 20).dazu(x, (y + h + O) / 2, E - 10, 2 * h, O - y - h, 20).dazu(x, (U + y - h) / 2, E - 10, 2 * h, y - h - U, 20).dazu(0, O + 60, E - 40, 700, 120, 60);
      for (let i = 0; i < 90; i++) { const b = 2 + z() * 8, hh = 2 + z() * 8, px = (z() * 2 - 1) * X, py = U + z() * (O - U); if (Math.abs(px - x) < h + b / 2 + 1 && Math.abs(py - y) < h + hh / 2 + 1) continue; w.dazu(px, py, E + 1, b, hh, 1 + z() * 4); }
      for (const s of [-1, 1]) { r.dazu(x + s * h, y, E + .6, .7, 2 * h, .8).dazu(x, y + s * h, E + .6, 2 * h, .7, .8).dazu(x + s * (h + 3), y, E + 3, .4, 2 * h + 6, .4).dazu(x, y + s * (h + 3), E + 3, 2 * h + 6, .4, .4); w.dazu(x + s * (h + 4), y, E - 720, 8, 3 * h, 1400).dazu(x, y + s * (h + 4), E - 720, 3 * h, 8, 1400); }
      for (let i = 0; i < 58; i++) { const zz = E - 30 - i * 24, q2 = i % 2 ? r : k; for (const s of [-1, 1]) q2.dazu(x + s * (h - .3), y, zz, .5, 2 * h, .8).dazu(x, y + s * (h - .3), zz, 2 * h, .5, .8); }
      S.add(w.netz(hin), r.netz(orF), k.netz(leucht(.45, 4, 1.25))); this.kernball.g.position.set(x, y, E - 1440); this.kernball.g.visible = true; this.kernball.f.value = .05; S.add(this.kernball.g); }
    // Der Kern am Fluchtpunkt
    const k = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); k.fog = false; const d: any = uv().sub(.5).length().mul(2); k.colorNode = vec3(5, 1.6, .5).mul(smoothstep(.12, .05, d)).add(vec3(1.6, .5, .14).mul(smoothstep(1, 0, d).pow(2.4))).mul(this.kern).mul(float(1)); this.glut = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), k); S.add(this.glut); this.zurueck(); S.traverse(o => { o.frustumCulled = false; });
  }
  /** Gabelungen: ein Pfeiler teilt den Graben. Links ein niedriger Tunnel, rechts offen. */
  private gabeln(l: Lager, fest: (g: THREE.Object3D, ab: number, bis: number) => void, hin: THREE.Material, mat: THREE.Material, or: THREE.Material, gr: THREE.Material, z: () => number) {
    const { UNTEN: U, OBEN: O, X } = G; for (const a of ABSCHNITTE) if (a.art === 'gabel') { const [v, b] = inselGrenzen(a), B = X + a.w; this.hindernisse.push({ art: 7, z: -v, t: 9, k: [{ x0: -INSEL, x1: INSEL, y0: U - 5, y1: O + 40 }], sx: 38, sy: -2, seiten: [[-40, -2], [40, -2]] });
      for (let s = v; s < b; s += 90) { const t = Math.min(90, b - s), m = -s - t / 2, G2 = new THREE.Group(), q = new Quader(), L2 = new Quader(), o = new Quader(), g = new Quader(); L2.dazu(0, (U + O) / 2 + 6, m, 2 * INSEL - 3, O - U + 16, t).dazu(-(INSEL + B) / 2 - 8, O + 6, m, B - INSEL + 20, 10, t);
        for (let i = 0; i < 40; i++) { const e = z() < .5 ? -1 : 1, h = 1.5 + z() * z() * 14, d = 1 + z() * 2.2; q.dazu(e * (INSEL - 1.2 - d / 2 + z() * 1.2), U + h / 2 + z() * (O - U - h), -s - z() * t, d, h, 3 + z() * z() * 30); } for (let i = 0; i < 16; i++) q.dazu(-INSEL - z() * (B - INSEL), O + .6, -s - z() * t, 3 + z() * 10, 1 + z() * 2, 3 + z() * 20);
        for (const e of [-1, 1]) { L2.dazu(e * (INSEL - 1), O + 13.5, m, 3, 3, t); o.dazu(e * (INSEL + .1), O - 1, m, .4, .6, t); g.dazu(e * (INSEL + .1), U + 2, m, .4, .7, t * .8); } for (let i = 0; i < 2; i++) o.dazu(-(INSEL + B) / 2, O + .7, -s - 20 - i * 45, (B - INSEL) * .8, .5, 1.2); G2.add(q.netz(hin), L2.netz(mat, Quader.lang), o.netz(or, Quader.lang), g.netz(gr, Quader.lang)); fest(G2, -s, -s - t); }
      // Stirn mit großen Pfeilen in beide Richtungen
      const q = new Quader(), o = new Quader(), g = new THREE.Group(); q.dazu(0, (U + O) / 2 + 6, -v + 3, 2 * INSEL - 6, O - U + 14, 8).dazu(0, (U + O) / 2 + 6, -v + 8, 16, O - U + 10, 6); g.add(q.netz(hin)); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) for (const w of [-1, 1]) { const p = new THREE.Mesh(Quader.geo, or); p.scale.set(8, 1.3, .8); p.position.set(e * (4.5 + i * 4.6), -2 + w * 2.7, -v + (i ? 8 : 12)); p.rotation.z = -e * w * .75; g.add(p); } for (const e of [-1, 1]) o.dazu(e * (INSEL - 2.6), (U + O) / 2, -v + 7.4, .7, O - U, .5); g.add(o.netz(or)); fest(g, -v + 12, -v); }
  }
  seite = 1;
  zurueck() { for (const t of this.tuerme) { t.leben = 2; t.g.visible = true; t.blitz = 0; } for (const d of this.drohnen) { d.leben = 0; d.g.visible = false; } }
  /** Eine Formation kleiner Kerlchen weit voraus. */
  welle(n: number) { const frei = this.drohnen.filter(d => d.leben <= 0).slice(0, n); frei.forEach((d, i) => { d.leben = 1; d.abstand = 560 + Math.abs(i - (n - 1) / 2) * 38; d.ox = (i - (n - 1) / 2) * 7.5; d.oy = Math.abs(i - (n - 1) / 2) * 2.5; d.t = i * .7; d.uhr = 1 + Math.random() * 2; d.blitz = 0; }); }
  /** Sicherer Weg an einer Stelle: dort fliegen die Kerlchen, der Spieler kann ihnen folgen. */
  weg(z: number) { let b = this.hindernisse[0]; for (const h of this.hindernisse) if (Math.abs(h.z - z) < Math.abs(b.z - z)) b = h; return b; }
  schritt(p: THREE.Vector3, dt: number) {
    for (const t of this.teile) t.g.visible = t.bis < p.z + 60 && t.ab > p.z - 2100; if (Math.abs(p.x) > 3) this.seite = Math.sign(p.x); for (const h of this.hindernisse) if (h.seiten && Math.abs(p.z - h.z) < 1500) [h.sx, h.sy] = h.seiten[this.seite < 0 ? 0 : 1];
    for (const d of this.drohnen) { d.g.visible = d.leben > 0; if (d.leben <= 0) continue; d.t += dt; d.abstand -= dt * (d.abstand > 170 ? 210 : 26); if (d.abstand < -14) { d.leben = 0; continue; } const w = this.weg(p.z - d.abstand), a = 1 - Math.exp(-4 * dt), FX = G.FX + weite(-d.p.z) - 2, x0 = klemm(w.sx * .8 + d.ox + Math.sin(d.t * 1.9) * 4, FX), x = insel(-d.p.z) ? this.seite * Math.max(INSEL + 7, Math.abs(x0)) : x0, y = klemm(w.sy + 3 + d.oy + Math.cos(d.t * 2.6) * 2.5, 14) - 1; if (d.t < 1 && d.p.z > p.z - 100) d.p.set(x, y, 0); const vx = (x - d.p.x) * a; d.p.x += vx; d.p.y += (y - d.p.y) * a; d.p.z = p.z - d.abstand; d.blitz *= Math.exp(-9 * dt); d.g.rotation.set(.1, Math.sin(d.t * 1.3) * .3, -vx * 1.2 + Math.sin(d.t * 5) * .1); d.g.scale.setScalar(.95 * (1 + d.blitz * .3)); }
    const d0 = p.z + G.ENDE, dg = Math.max(8, Math.min(2600, d0 + 6)), nah = 1 - Math.min(1, dg / 2600); this.glut.position.set(G.PX * nah, -2 + (G.PY + 2) * nah, p.z - dg); this.glut.scale.setScalar(26 + dg * .23); this.glut.visible = d0 > 20; this.kernball.t.value += dt; this.kernball.g.scale.setScalar(26 + Math.sin(this.kernball.t.value * 7) * 1.2); bieg(this.lampe.position.set(p.x, p.y + 2, p.z - 22)); this.blitz.intensity *= Math.exp(-7 * dt);
    for (const h of this.hindernisse) if (h.laser) { const l = h.laser, d = p.z - h.z, e = Math.min(1, Math.max(0, (d - 90) / 330)), c = l.c + Math.sin(d / 95) * (l.hoch ? 12 : 8) * e, w = l.hoch ? 9 : 8; l.netze.forEach((n, i) => { const s = i ? 1 : -1; n.position[l.hoch ? 'x' : 'y'] = c + s * w; n.visible = d < 1100 && d > -30; }); if (l.hoch) { h.k[0].x1 = c - w; h.k[1].x0 = c + w; } else { h.k[0].y1 = c - w; h.k[1].y0 = c + w; } }
    for (const h of this.hindernisse) if (h.tor) { const d = p.z - h.z, s = h.tor.spalt = 10.5 + 19 * Math.min(1, Math.max(0, (d - 130) / 520)); h.tor.netze[0].position.x = h.tor.cx - s; h.tor.netze[1].position.x = h.tor.cx + s; h.k[0].x1 = h.tor.cx - s; h.k[1].x0 = h.tor.cx + s; h.tor.netze.forEach(n => n.visible = d < 1900 && d > -60); }
    for (const t of this.tuerme) { const d = p.z - t.p.z; t.g.visible = t.leben > 0 && d < 1700 && d > -30; t.blitz *= Math.exp(-9 * dt); t.g.scale.setScalar(1 + t.blitz * .25); }
  }
}
