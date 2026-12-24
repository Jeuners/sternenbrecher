// Der Graben ist in der Spiellogik gerade. Gebogen wird er erst beim Zeichnen: eine Verschiebung je Tiefe für alles in der Szene.
import * as THREE from 'three/webgpu';
import { cameraViewMatrix, float, modelViewMatrix, modelWorldMatrix, positionLocal, sign, smoothstep, step, uniform, vec3, vec4 } from 'three/tsl';

export const uBieg = uniform(0);
const glatt = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const VON = 450, AB = 1350, ENDE = 10500, AUS = 11350;
const huelle = (s: number) => glatt(VON, AB, s) * (1 - glatt(ENDE, AUS, s));
/** Mittellinie des Grabens an der Strecke s. */
export const mitteX = (s: number) => huelle(s) * (150 * Math.sin(s / 420) + 28 * Math.sin(s / 170));
export const mitteY = (s: number) => huelle(s) * 52 * Math.sin(s / 330 + 1);
export const steigung = (f: (s: number) => number, s: number) => (f(s + 4) - f(s - 4)) / 8;
/** Verschiebt einen Punkt von der geraden Strecke in den gebogenen Graben (nur solange der Graben gezeigt wird). */
export const bieg = (v: THREE.Vector3) => { if (uBieg.value) { const s = -v.z; v.x += mitteX(s); v.y += mitteY(s); } return v; };

// Weite: so viel rücken die Wände je Seite nach außen (minus: nach innen)
export interface Abschnitt { von: number; bis: number; w: number; art: 'weit' | 'eng' | 'gabel' | 'halle' }
const RAMPE = 170;
export const ABSCHNITTE: Abschnitt[] = [
  { von: 1700, bis: 2350, w: 20, art: 'weit' }, { von: 2800, bis: 3900, w: 36, art: 'gabel' }, { von: 4150, bis: 4800, w: -7, art: 'eng' }, { von: 4950, bis: 6250, w: 54, art: 'halle' },
  { von: 6500, bis: 7000, w: -7, art: 'eng' }, { von: 7100, bis: 7950, w: 26, art: 'weit' }, { von: 8150, bis: 9800, w: -4, art: 'eng' }, { von: 9950, bis: 11050, w: 36, art: 'gabel' }];
export const weite = (s: number) => { let w = 0; for (const a of ABSCHNITTE) w += a.w * (glatt(a.von, a.von + RAMPE, s) - glatt(a.bis - RAMPE, a.bis, s)); return w; };
export const abschnitt = (s: number) => ABSCHNITTE.find(a => s > a.von + RAMPE * .6 && s < a.bis - RAMPE * .6);
/** Der Pfeiler, der eine Gabelung teilt: halbe Breite und Lage. */
export const INSEL = 20;
export const insel = (s: number) => ABSCHNITTE.some(a => a.art === 'gabel' && s > a.von + RAMPE + 10 && s < a.bis - RAMPE - 10);
export const inselGrenzen = (a: Abschnitt): [number, number] => [a.von + RAMPE + 10, a.bis - RAMPE - 10];

const S = (z: any): any => z.negate();
export const biegTSL = (z: any): any => { const s: any = S(z), h: any = smoothstep(VON, AB, s).mul(float(1).sub(smoothstep(ENDE, AUS, s))); return vec3(s.div(420).sin().mul(150).add(s.div(170).sin().mul(28)).mul(h), s.div(330).add(1).sin().mul(52).mul(h), 0).mul(uBieg); };
/** Für Wände, Boden und Leuchtbänder: Ecken nahe der Wand folgen der Weite. */
export const dehnung = (): any => { const p: any = positionLocal, s: any = S(p.z); let w: any = float(0); for (const a of ABSCHNITTE) w = w.add(smoothstep(a.von, a.von + RAMPE, s).sub(smoothstep(a.bis - RAMPE, a.bis, s)).mul(a.w)); return vec3(p.x.add((sign as any)(p.x).mul(step(18.5, p.x.abs())).mul(w)), p.y, p.z); };

// Greift in jede Vertex-Stufe ein, die ihre Lage auf dem üblichen Weg berechnet
(THREE.NodeMaterial.prototype as any).setupPositionView = function () { const welt: any = (modelWorldMatrix as any).mul(vec4(positionLocal as any, 1)); return (modelViewMatrix as any).mul(positionLocal).xyz.add((cameraViewMatrix as any).mul(vec4(biegTSL(welt.z), 0)).xyz); };
