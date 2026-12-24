// Eigener Jäger, Token-Geschütz { } und der Verfolger „Rate Limiter“.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { erzeugePanzer, foto, leucht, panzerMaterial, Quader, zufall, type Foto, type Panzer } from './panzer';

export interface Lager { fWand: Foto; fWand2: Foto; fBoden: Foto; fBrand: Foto; fJaeger: Foto; borg: Panzer; hell: Panzer; mSchiff: THREE.Material; mDunkel: THREE.Material; blau: THREE.Material; orange: THREE.Material; gruen: THREE.Material; rot: THREE.Material; gJaeger: THREE.BufferGeometry; gDuesen: THREE.BufferGeometry; gKlammer: THREE.BufferGeometry; gSockel: THREE.BufferGeometry }
const kiste = (b: number, h: number, t: number, x = 0, y = 0, z = 0, rz = 0, ry = 0) => { const g = new THREE.BoxGeometry(b, h, t); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g.toNonIndexed(); };
const rohr = (r0: number, r1: number, l: number, x: number, y: number, z: number, n = 12) => { const g = new THREE.CylinderGeometry(r0, r1, l, n); g.rotateX(-Math.PI / 2); g.translate(x, y, z); return g.toNonIndexed(); };

export function lager(): Lager {
  const borg = erzeugePanzer(7, 1), hell = erzeugePanzer(21, .45), fWand = foto('wand1'), fWand2 = foto('wand2'), fBoden = foto('boden'), fBrand = foto('brand'), fJaeger = foto('jaeger');
  const mSchiff = panzerMaterial(hell, { skala: 5, farbe: [.42, .45, .5], glut: [.3, .7, 1], glutStaerke: 0, metall: .35, rau: .8, lokal: true, foto: { a: fJaeger, skala: 3.4, hell: 2.2 } });
  const mDunkel = panzerMaterial(borg, { skala: 9, farbe: [.07, .075, .08], glut: [1, .2, .1], glutStaerke: 2, metall: .7, lokal: true, foto: { a: fWand, skala: 7, hell: 12 } });
  const jaeger = [rohr(.18, .85, 4.6, 0, 0, -4, 8), rohr(.85, .95, 5, 0, 0, .8, 8), kiste(.9, .55, 2, 0, .75, -.6)];
  for (const s of [-1, 1]) for (const o of [-1, 1]) jaeger.push(kiste(4.4, .13, 2.1, s * 2.7, o * .95, 1.6, s * o * .34), rohr(.13, .13, 3.6, s * 4.75, o * 1.68, .4, 6), rohr(.42, .5, 2.6, s * 1.05, o * .5, 2.4, 10));
  const duesen: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const o of [-1, 1]) duesen.push(rohr(.36, .36, .15, s * 1.05, o * .5, 3.75, 10));
  const p = [[1.5, 3.6], [.35, 3.4], [0, 2.6], [0, .9], [-.95, 0], [0, -.9], [0, -2.6], [.35, -3.4], [1.5, -3.6]].map(([x, y]) => new THREE.Vector3(x - 2.6, y, 0));
  const k = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'catmullrom', .35), 40, .42, 6).toNonIndexed(), k2 = k.clone().rotateZ(Math.PI);
  return { fWand, fWand2, fBoden, fBrand, fJaeger, borg, hell, mSchiff, mDunkel, blau: leucht(1.2, 4, 9), orange: leucht(6, 1.9, .55), gruen: leucht(.5, 4.2, 1.3), rot: leucht(8, .4, .25), gJaeger: mergeGeometries(jaeger)!, gDuesen: mergeGeometries(duesen)!, gKlammer: mergeGeometries([k, k2])!, gSockel: mergeGeometries([kiste(6, 1.2, 3.4, 0, -4.4, 0), kiste(3.6, 1, 2.4, 0, -3.6, 0), rohr(.35, .35, 5, -.9, 0, 1.6, 8), rohr(.35, .35, 5, .9, 0, 1.6, 8), kiste(2.6, 1.5, 1.8)])! };
}
export function jaeger(l: Lager) { const g = new THREE.Group(); g.add(new THREE.Mesh(l.gJaeger, l.mSchiff), new THREE.Mesh(l.gDuesen, l.blau)); return g; }
export function geschuetz(l: Lager) { const g = new THREE.Group(); g.add(new THREE.Mesh(l.gKlammer, l.orange), new THREE.Mesh(l.gSockel, l.mDunkel)); return g; }

/** Eigener Kreuzer, 460 lang, Bug zeigt nach -z. */
export function kreuzer(l: Lager, saat = 3) {
  const g = new THREE.Group(), z = zufall(saat), q = new Quader(), f = new Quader(), d = new Quader(), hell = panzerMaterial(l.hell, { skala: 60, farbe: [.36, .4, .46], glut: [1, .8, .5], glutStaerke: 2.2, metall: .4, rau: .8, relief: 1, lokal: true, foto: { a: l.fJaeger, b: l.fWand2, skala: 58, hell: 1.6, relief: 1.2 } });
  q.dazu(0, 0, 0, 54, 34, 380).dazu(0, 4, -215, 34, 22, 90).dazu(0, -6, -262, 16, 12, 40).dazu(0, 26, 70, 34, 26, 120).dazu(0, 46, 96, 22, 18, 44).dazu(0, 58, 104, 34, 6, 18); for (const s of [-1, 1]) q.dazu(s * 46, -6, 90, 34, 24, 190).dazu(s * 34, 2, -70, 26, 10, 150).dazu(s * 70, -6, 110, 12, 40, 120);
  for (let i = 0; i < 420; i++) { const s = z() < .5 ? -1 : 1, b = 2 + z() * z() * 14, h = 1 + z() * z() * 7, t = 3 + z() * z() * 34, zz = 175 - z() * 350; if (z() < .55) q.dazu(s * (27 + h / 2 - .4), (z() * 2 - 1) * 15, zz, h, b * .6, t); else q.dazu((z() * 2 - 1) * 24, (z() < .7 ? 1 : -1) * (17 + h / 2 - .4), zz, b, h, t); }
  for (let i = 0; i < 150; i++) { const s = z() < .5 ? -1 : 1; f.dazu(s * 27.6, -10 + (i % 5) * 5, 170 - z() * 340, .8, .9, 1.4 + z() * 5); } for (const [x, y, r] of [[0, 0, 15], [-46, -6, 10], [46, -6, 10]]) d.dazu(x, y, 186 + (x ? 1 : 5), r * 1.9, r * 1.5, 3);
  g.add(q.netz(hell), f.netz(leucht(3.2, 2.3, 1.2, false)), d.netz(leucht(.7, 2, 4.2, false), new THREE.CylinderGeometry(.42, .5, 1, 24).rotateX(Math.PI / 2))); return g;
}

export function begrenzer(l: Lager) {
  const g = new THREE.Group(), teile: THREE.BufferGeometry[] = [rohr(2.1, 2.6, 4.5, 0, 0, 0, 6), kiste(1.2, 1, 8, 0, 2.2, 1), kiste(1.2, 1, 8, 0, -2.2, 1)];
  for (let i = 0; i < 6; i++) { const w = i / 6 * Math.PI * 2 + .52; teile.push(kiste(4.4, .8, 1.5, Math.cos(w) * 4, Math.sin(w) * 4, 0, w)); }
  const ring = new THREE.TorusGeometry(6.6, .9, 5, 6).toNonIndexed(); ring.rotateZ(.52); teile.push(ring);
  g.add(new THREE.Mesh(mergeGeometries(teile)!, l.mDunkel)); const glut = new THREE.TorusGeometry(6.6, .22, 4, 6); glut.rotateZ(.52); glut.translate(0, 0, 1); g.add(new THREE.Mesh(glut, l.rot));
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#200'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#f43'; x.font = '900 104px Menlo, monospace'; x.textAlign = 'center'; x.fillText('429', 128, 100); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t }); m.color.setRGB(4, 4, 4); m.fog = false; const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), m); s.position.z = 2.4; g.add(s); return g;
}
