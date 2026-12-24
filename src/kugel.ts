// Kochende Lichtkugel (Kern im Schacht).
import * as THREE from 'three/webgpu';
import { float, mix, mx_fractal_noise_float, normalView, positionLocal, positionViewDirection, smoothstep, uniform, vec3 } from 'three/tsl';
/** Feuerball: brodelnde Kugel, die mit f (0..1) aufreißt und verglüht. */
export function feuerball(farbe: [number, number, number] = [1, .36, .09]) {
  const f = uniform(0), t = uniform(0), saat = uniform(Math.random() * 50), n: any = mx_fractal_noise_float((positionLocal as any).normalize().mul(3.4).add(saat).add(vec3(0, t.mul(.35), t.mul(.2))), 5), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.fog = false; m.positionNode = (positionLocal as any).mul(float(1).add(n.mul(.32))); const heiss: any = n.mul(.6).add(.55).sub((f as any).mul(.95)), rand: any = (normalView as any).dot(positionViewDirection).abs();
  m.colorNode = mix(vec3(...farbe).mul(vec3(.16, .07, .05)), vec3(...farbe).mul(vec3(2.4, 1.5, 1)), smoothstep(.02, .4, heiss)).add(vec3(5, 3.2, 1.6).mul(smoothstep(.45, .85, heiss))); m.opacityNode = smoothstep(-.12, .16, heiss).mul(smoothstep(.0, .45, rand)).mul(float(1).sub((f as any).pow(5)));
  const g = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 24), m); g.visible = false; g.renderOrder = 4; return { g, f, t };
}
