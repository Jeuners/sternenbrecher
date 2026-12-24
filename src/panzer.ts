// Erzeugte Panzerung: ein Höhenfeld aus Platten, Rohren und Lüftern, daraus Normalen, Verschattung und Leuchtfenster.
import * as THREE from 'three/webgpu';
import { abs, cameraViewMatrix, float, mix, normalGeometry, normalLocal, normalWorldGeometry, normalize, positionGeometry, positionLocal, positionWorld, sign, step, texture, transformNormalToView, varying, vec3, vec4 } from 'three/tsl';

export const zufall = (s: number) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const N = 1024;
export interface Panzer { normal: THREE.DataTexture; flaeche: THREE.DataTexture }

export function erzeugePanzer(saat: number, dicht: number): Panzer {
  const z = zufall(saat), h = new Float32Array(N * N), ton = new Float32Array(N * N).fill(.5), licht = new Float32Array(N * N);
  const fuell = (f: Float32Array, x: number, y: number, b: number, t: number, w: number, dazu = false) => {
    for (let j = y | 0; j < y + t; j++) for (let i = x | 0; i < x + b; i++) { const k = (j & (N - 1)) * N + (i & (N - 1)); f[k] = dazu ? f[k] + w : w; }
  };
  const platte = (x: number, y: number, b: number, t: number, tiefe: number) => {
    if (tiefe > 0 && (b > 90 || t > 90) || (b > 260 || t > 260)) {
      const s = .16 + z() * .68;
      if (b > t) { platte(x, y, b * s, t, tiefe - 1); platte(x + b * s, y, b * (1 - s), t, tiefe - 1); }
      else { platte(x, y, b, t * s, tiefe - 1); platte(x, y + t * s, b, t * (1 - s), tiefe - 1); }
      return;
    }
    const g = 2, grund = .25 + z() * .5; fuell(h, x, y, b, t, 0); fuell(h, x + g, y + g, b - 2 * g, t - 2 * g, grund); fuell(ton, x + g, y + g, b - 2 * g, t - 2 * g, .3 + z() * .45);
    const art = z();
    if (art < .22 * dicht) { const a = 7 + (z() * 6 | 0); for (let i = 10; i < t - 10; i += a) fuell(h, x + 9, y + i, b - 18, a * .5, grund - .22); }
    else if (art < .72 * dicht) { const n = b * t / 420 * dicht; for (let i = 0; i < n; i++) { const w = 4 + z() * z() * 42, l = 4 + z() * z() * 42, px = x + 5 + z() * Math.max(1, b - w - 10), py = y + 5 + z() * Math.max(1, t - l - 10); fuell(h, px, py, Math.min(w, b - 10), Math.min(l, t - 10), grund + (z() - .35) * .5); if (z() < .3) fuell(ton, px, py, Math.min(w, b - 10), Math.min(l, t - 10), .15 + z() * .7); } }
    else if (art < .85 * dicht) { const w = 9; for (let p = 8; p < Math.min(b, t) - 16; p += w + 4) for (let q = 0; q < w; q++) { const rund = grund + .3 * Math.sqrt(1 - ((q - 4) / 5) ** 2); b > t ? fuell(h, x + 6, y + p + q, b - 12, 1, rund) : fuell(h, x + p + q, y + 6, 1, t - 12, rund); } }
    if (z() < .09) { const n = 3 + z() * 14; for (let i = 0; i < n; i++) if (z() < .75) fuell(licht, x + 10 + i * 7, y + t * .5, 3, 4, .5 + z() * .5); }
    if (z() < .07) b > t ? fuell(licht, x + 8, y + 8, b - 16, 3, 1) : fuell(licht, x + 8, y + 8, 3, t - 16, 1);
  };
  platte(0, 0, N, N, 9);
  // weichgezeichnete Höhe für Verschattung in den Fugen
  const weich = h.slice(), zw = new Float32Array(N * N), r = 6;
  for (const quer of [true, false]) { const von = quer ? weich : zw, nach = quer ? zw : weich; for (let a = 0; a < N; a++) { let s = 0; const at = (i: number) => quer ? a * N + (i & (N - 1)) : (i & (N - 1)) * N + a; for (let i = -r; i <= r; i++) s += von[at(i)]; for (let i = 0; i < N; i++) { nach[at(i)] = s / (2 * r + 1); s += von[at(i + r + 1)] - von[at(i - r)]; } } }
  const n = new Uint8Array(N * N * 4), f = new Uint8Array(N * N * 4), c = (v: number) => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, dx = h[y * N + ((x + 1) & (N - 1))] - h[y * N + ((x - 1) & (N - 1))], dy = h[((y + 1) & (N - 1)) * N + x] - h[((y - 1) & (N - 1)) * N + x], l = Math.hypot(dx * 2.4, dy * 2.4, 1);
    n[k * 4] = c(.5 - dx * 1.2 / l); n[k * 4 + 1] = c(.5 - dy * 1.2 / l); n[k * 4 + 2] = c(h[k]); n[k * 4 + 3] = 255;
    const ao = Math.max(0, Math.min(1, 1 - (weich[k] - h[k]) * 2.6)), schmutz = (z() - .5) * .05;
    f[k * 4] = c(ton[k] + schmutz); f[k * 4 + 1] = c(ao); f[k * 4 + 2] = c(licht[k]); f[k * 4 + 3] = c(.35 + ton[k] * .5);
  }
  const mach = (d: Uint8Array) => { const t = new THREE.DataTexture(d as any, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { normal: mach(n), flaeche: mach(f) };
}

export interface PanzerWahl { skala: number; farbe: [number, number, number]; glut: [number, number, number]; glutStaerke?: number; metall?: number; rau?: number; relief?: number; schwelle?: number; lokal?: boolean; extra?: (p: any, albedo: any) => any; dreh?: (n: any) => any; foto?: { a: Foto; b?: Foto; skala: number; hell?: number; relief?: number; quer?: Foto } }
/** Fotorealistische Panzerung aus ComfyUI (tools/textur.py): Farbe und Normalen, nahtlos. */
export interface Foto { farbe: THREE.Texture; normal: THREE.Texture }
export const foto = (name: string): Foto => { const l = (n: string, srgb: boolean) => { const t = new THREE.TextureLoader(THREE.DefaultLoadingManager).load(`bilder/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }; return { farbe: l(name, true), normal: l(name + '-n', false) }; };

/** Material, das die Panzerung achsenweise auf Flächen legt (ohne UVs, passt damit auf jede Quadergröße). */
export function panzerMaterial(p: Panzer, w: PanzerWahl) {
  const m = new THREE.MeshStandardNodeMaterial(), ort: any = w.dreh ? varying(positionGeometry) : w.lokal ? positionLocal.toVarying() : positionWorld, n: any = w.dreh ? varying(normalGeometry) : w.lokal ? normalLocal.toVarying() : normalWorldGeometry;
  const a: any = abs(n), ax: any = step(.6, a.x), ay: any = step(.6, a.y), q: any = ort.div(w.skala);
  const uv: any = (mix as any)((mix as any)(q.xy, q.zy, ax), q.xz, ay);
  const t: any = mix(vec3(1, 0, 0), vec3(0, 0, 1), ax), b: any = mix(vec3(0, 1, 0), vec3(0, 0, 1), ay);
  const nt: any = texture(p.normal, uv), fl: any = texture(p.flaeche, uv), grob: any = texture(p.flaeche, uv.mul(.17).add(.37));
  let d: any = nt.xy.sub(.5).mul(2 * (w.relief ?? 1.3)), fc: any = null;
  if (w.foto) { const F = w.foto, uf: any = (mix as any)((mix as any)(ort.xy, ort.zy, ax), ort.xz, ay).div(F.skala), wahl: any = step(.52, texture(p.flaeche, uf.mul(.21).add(.13)).r); fc = texture(F.a.farbe, uf).rgb; let fn: any = texture(F.a.normal, uf).xyz; if (F.b) { const u2: any = uf.mul(.83).add(.31); fc = mix(fc, texture(F.b.farbe, u2).rgb, wahl); fn = mix(fn, texture(F.b.normal, u2).xyz, wahl); } if (F.quer) { fc = mix(fc, texture(F.quer.farbe, uf).rgb, ay); fn = mix(fn, texture(F.quer.normal, uf).xyz, ay); } d = fn.xy.sub(.5).mul(2 * (F.relief ?? 1)).add(d.mul(.18)); }
  const nn = (normalize as any)(n.add(t.mul(d.x)).add(b.mul(d.y)));
  m.normalNode = w.lokal ? transformNormalToView((w.dreh ? w.dreh(nn) : nn) as any) as any : normalize((cameraViewMatrix as any).mul(vec4(nn, 0)).xyz);
  const albedo: any = fc ? vec3(...w.farbe).mul(fc.mul(w.foto!.hell ?? 3.2)).mul(grob.r.mul(.9).add(.45)).mul(fl.g.mul(.35).add(.65)) : vec3(...w.farbe).mul(fl.r.mul(1.5).add(.1)).mul(grob.r.mul(1.7).add(.1)).mul(fl.g);
  m.colorNode = albedo; m.metalnessNode = float(w.metall ?? .55); m.roughnessNode = fc ? float(.92).sub(fc.g.mul(1.05)).mul(w.rau ?? .8).add(.1).clamp(.2, 1) : fl.a.mul(w.rau ?? .8).clamp(.12, 1);
  let e: any = vec3(...w.glut).mul(fl.b).mul(w.glutStaerke ?? 3).mul(step(w.schwelle ?? .5, grob.r));
  if (w.extra) e = e.add(w.extra(ort, albedo));
  m.emissiveNode = e; void sign; return m;
}

/** Leuchtende Fläche mit HDR-Farbe. */
export const leucht = (r: number, g: number, b: number, nebel = true) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = vec3(r, g, b); m.fog = nebel; return m; };

/** Sammelt Quader und macht daraus ein InstancedMesh. */
export class Quader {
  static geo = new THREE.BoxGeometry(1, 1, 1); static lang = new THREE.BoxGeometry(1, 1, 1, 1, 1, 10);
  l: number[] = [];
  dazu(x: number, y: number, z: number, b: number, h: number, t: number) { this.l.push(x, y, z, b, h, t); return this; }
  netz(m: THREE.Material, geo: THREE.BufferGeometry = Quader.geo) {
    const n = this.l.length / 6, i = new THREE.InstancedMesh(geo, m, Math.max(1, n)), M = new THREE.Matrix4(); i.count = n;
    for (let k = 0; k < n; k++) { const [x, y, z, b, h, t] = this.l.slice(k * 6, k * 6 + 6); M.makeScale(b, h, t).setPosition(x, y, z); i.setMatrixAt(k, M); }
    i.computeBoundingSphere(); return i;
  }
}
