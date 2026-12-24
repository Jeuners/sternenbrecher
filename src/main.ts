import * as THREE from 'three/webgpu';
import { convertToTexture, float, Fn, Loop, pass, smoothstep, uniform, uv, vec3, vec4, interleavedGradientNoise, screenCoordinate, time, hash } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { Cockpit } from './cockpit';
import { Geschosse, Partikel, Truemmer, Wackeln, type Schuss } from './effekte';
import { G, Graben, type Turm } from './graben';
import { Hangar } from './hangar';
import { Weltraum } from './himmel';
import { begrenzer, jaeger, lager } from './schiffe';
import { Ton } from './ton';
type Phase = 'start' | 'hangar' | 'katapult' | 'raum' | 'graben' | 'tot' | 'ende';
const $ = (i: string) => document.getElementById(i)!, frage = new URLSearchParams(location.search), auto = frage.has('auto'), klemm = THREE.MathUtils.clamp, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;

async function start() {
  const r = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance', forceWebGL: frage.has('webgl') }); await r.init();
  const grundPx = Math.min(devicePixelRatio, +(frage.get('px') ?? 1.5)); let stufe = 1; r.setPixelRatio(grundPx); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0); document.body.prepend(r.domElement);
  const l = lager(), hangar = new Hangar(l), raum = new Weltraum(l), graben = new Graben(l), cockpit = new Cockpit(l), ton = new Ton(), kam = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .3, 24000);
  // Partikel und Geschosse wandern mit der gerade gezeigten Szene mit
  const teil = new Partikel(), schuss = new Geschosse(), truemmer = new Truemmer(l.mDunkel), wackel = new Wackeln(), mit = [teil.netz, schuss.netz, schuss.kugel, truemmer.netz];
  const rl = begrenzer(l); rl.visible = false; graben.szene.add(rl); const freund = jaeger(l); freund.visible = false; graben.szene.add(freund);

  // Bild: Szene, Tempo-Unschärfe vom Rand her, Cockpit darüber, Glühen, Abdunklung
  const haupt: any = pass(hangar.szene, kam, { samples: 4 } as any), vorn: any = pass(cockpit.szene, cockpit.kam, { samples: 4 } as any), uUnscharf = uniform(0), uTreffer = uniform(0), uSicht = uniform(0), uMitte = uniform(new THREE.Vector2(.5, .5)), uGlut = uniform(0);
  const bild: any = haupt.getTextureNode(), ck: any = vorn.getTextureNode();
  const verwischt = Fn(() => { const u: any = uv(), weg: any = (uMitte as any).sub(u), d: any = weg.length(), st: any = uUnscharf.mul(smoothstep(.12, .75, d)), summe: any = vec3(0).toVar(), j: any = interleavedGradientNoise(screenCoordinate); Loop(16, ({ i }: any) => { summe.addAssign(bild.sample(u.add(weg.mul(st).mul(float(i).add(j).div(16)))).rgb); }); return summe.div(16); });
  const zus: any = convertToTexture((Fn(() => { const c: any = ck; return vec4((verwischt() as any).mul(float(1).sub(c.a)).add(c.rgb), 1); }) as any)()), gluehen: any = bloom(zus, .42, .62, 1.0);
  const pp = new THREE.RenderPipeline(r), v: any = uv().sub(.5), rand: any = v.dot(v), korn: any = (hash as any)((screenCoordinate as any).x.add((screenCoordinate as any).y.mul(4096)).add(time.mul(60).floor().mul(977))).sub(.5).mul(.012);
  pp.outputNode = vec4(zus.rgb.add(gluehen.rgb).mul(float(1).sub(rand.mul(.95))).add(vec3(1, .08, .02).mul(rand).mul(uTreffer).mul(1.6)).add(vec3(1.4, .42, .12).mul(uGlut)).mul(uSicht).add(korn.mul(uSicht)), 1);

  let phase: Phase = 'start', t = 0, pt = 0, schild = 100, ruhe = 0, schub = 0, tempo = 0, treffer = 0, feuer = 0, sicher = 0, rlLeben = 0, rlArt = 0, rlUhr = 0, naechstes = 0, warnung = '', warnUhr = 0, sichtZiel = 1, rohr = 0, zuletzt: Turm | 'rl' | null = null, funkUhr = 0, alarmUhr = 0, rlTod = 0;
  const p = new THREE.Vector3(0, 3.4, 0), gv = new THREE.Vector2(), ziel = new THREE.Vector2(), aim = new THREE.Vector2(), taste = new Set<string>(); let maus = false, tastatur = false;
  const zeige = (id: string, h: string) => { $(id).innerHTML = h; $(id).classList.toggle('an', !!h); }, funk = (wer: string, was: string, s = 3.2) => { zeige('funk', `<b>${wer}</b>${was}`); funkUhr = s; ton.funk(); };
  let plan: [number, () => void][] = []; const spaeter = (s: number, f: () => void) => plan.push([s, f]);
  const szene = (s: THREE.Scene) => { haupt.scene = s; s.add(...mit); schuss.leeren(); };
  const tafel = (titel: string, text: string, knopf: string) => { $('titel').textContent = titel; $('text').textContent = text; $('tasten').style.display = 'none'; const b = $('los') as HTMLButtonElement; b.textContent = knopf; $('tafel').classList.remove('weg'); document.body.classList.remove('spiel'); b.focus(); };
  const wechsel = (n: Phase) => { phase = n; pt = 0; plan = []; warnung = '';
    if (n === 'hangar') { szene(hangar.szene); p.set(0, 3.4, 0); schub = tempo = 0; schild = 100; ton.stufe = 0; cockpit.heil(); sichtZiel = 1; uGlut.value = 0; spaeter(.8, () => funk('Flugleitung', 'Alle Maschinen auf Position. Das ist keine Übung.')); spaeter(4.6, () => { funk('Flugleitung', 'Schiene frei. Schub nach vorn, wenn du bereit bist.', 5); zeige('hinweis', 'W, Leertaste oder Maustaste halten'); }); }
    if (n === 'katapult') { zeige('hinweis', ''); ton.katapult(); wackel.stoss(.8); funk('Flugleitung', 'Und los!', 2); }
    if (n === 'raum') { szene(raum.szene); p.set(0, 0, 0); gv.set(0, 0); tempo = 330; ton.stufe = 1; wackel.stoss(.5); spaeter(1.1, () => funk('Funke 2', 'Bei allen Sternen. Das Ding ist so groß wie ein Mond.')); spaeter(5, () => funk('Funke 3', 'Die Strahlen sind Gräben! Im mittleren sitzt der Weg zum Kern.')); spaeter(8.6, () => { funk('Funke 2', 'Dranbleiben. Wir gehen rein!', 2.4); ton.sprung(); }); }
    if (n === 'graben') { szene(graben.szene); graben.zurueck(); p.set(0, 6, 160 - +(frage.get('s') ?? 0)); gv.set(0, 0); aim.set(0, 0); tempo = 250; schild = 100; sicher = 1.5; ton.stufe = 2; naechstes = graben.hindernisse.findIndex(h => h.z < p.z); rl.visible = freund.visible = false; rlLeben = 16; rlArt = 0; rlTod = 0; cockpit.heil(); sichtZiel = 1; uGlut.value = .5; zuletzt = null; spaeter(.8, () => funk('Funke 2', 'Tief bleiben! Die Klammern schießen mit Tokens.')); }
    if (n === 'tot') { teil.explosion(p.clone().add(new THREE.Vector3(0, 0, -14)), 1.4, -tempo * .4); ton.knall(1.8); wackel.stoss(1.4); zeige('funk', ''); ton.stufe = 0; spaeter(1.1, () => { sichtZiel = .12; tafel('Kontextfenster überschritten', 'Your context window has been exceeded. Du steigst am Anfang des Grabens wieder ein.', 'Weiterfliegen'); }); }
    if (n === 'ende') { ton.stufe = 0; ton.sprung(); zeige('funk', ''); sichtZiel = 0; spaeter(1.3, () => tafel('Der Kern liegt vor dir', 'Hier endet das erste Teilstück. Als Nächstes kommt der eine Schuss.', 'Noch einmal fliegen')); } };
  const schaden = (n: number, stoss: number) => { if (sicher > 0 || phase !== 'graben') return; if (!frage.has('unsterblich')) schild -= n; ruhe = 0; sicher = .35; treffer = 1; wackel.stoss(stoss * ruhig); ton.treffer(); if (n > 20) cockpit.sprung(); if (schild <= 0) { schild = 0; wechsel('tot'); } };

  $('los').onclick = () => { void ton.an(); ($('los') as HTMLButtonElement).blur(); $('tafel').classList.add('weg'); document.body.classList.add('spiel'); maus = false; taste.clear(); wechsel(phase === 'tot' ? 'graben' : 'hangar'); };
  addEventListener('pointermove', e => { tastatur = false; ziel.set(klemm(e.clientX / innerWidth * 2 - 1, -1, 1), klemm(1 - e.clientY / innerHeight * 2, -1, 1)); }); addEventListener('pointerdown', () => maus = true); addEventListener('pointerup', () => maus = false); addEventListener('blur', () => { taste.clear(); maus = false; });
  addEventListener('keydown', e => { if (document.body.classList.contains('spiel') && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyM' && !e.repeat) ton.schalten(); taste.add(e.code); }); addEventListener('keyup', e => taste.delete(e.code));
  const groesse = () => { r.setPixelRatio(grundPx * stufe); r.setSize(innerWidth, innerHeight); kam.aspect = cockpit.kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); cockpit.kam.updateProjectionMatrix(); }; addEventListener('resize', groesse); groesse();

  const vH = new THREE.Vector3(), vR = new THREE.Vector3(), vV = new THREE.Vector3(), strahl = new THREE.Vector3();
  const steuern = (dt: number) => {
    const L = +taste.has('KeyA') + +taste.has('ArrowLeft'), R = +taste.has('KeyD') + +taste.has('ArrowRight'), O = +taste.has('KeyW') + +taste.has('ArrowUp'), U = +taste.has('KeyS') + +taste.has('ArrowDown'); if (L || R || O || U) tastatur = true; if (tastatur) ziel.set(klemm(R - L, -1, 1) * .8, klemm(O - U, -1, 1) * .8);
    if (auto && phase === 'graben') { const h = graben.hindernisse[naechstes]; ziel.set(klemm(((h?.sx ?? 0) - p.x) / 9, -.8, .8), klemm(((h?.sy ?? -2) - p.y) / 9, -.8, .8)); }
    aim.lerp(ziel, 1 - Math.exp(-(tastatur ? 6 : 13) * dt)); };
  const trefferTurm = (o: Turm) => { o.leben--; o.blitz = 1; teil.funken(o.p, 22); if (o.leben <= 0) { teil.explosion(o.p, .85); truemmer.neu(o.p, 9, 34); ton.knall(.8, (o.p.x - p.x) / 30); graben.blitz.position.copy(o.p); graben.blitz.intensity = 5200; wackel.stoss(.18); } };
  const rlExplodiert = (vonMir: boolean) => { rlArt = 3; rl.visible = false; teil.explosion(rl.position, 2, -tempo * .75); truemmer.neu(rl.position, 40, 46, -tempo * .7); ton.knall(1.5); graben.blitz.position.copy(rl.position); graben.blitz.intensity = 16000; wackel.stoss(.6); warnung = ''; funk('Funke 2', vonMir ? 'Volltreffer! Limit aufgehoben!' : 'Hab ihn! Limit aufgehoben. Der Kern gehört dir.', 3.4); };
  const schiessen = () => {
    strahl.set(aim.x, aim.y, .5).unproject(kam).sub(kam.position).normalize(); let best: any = null, bw = .055; const pruef = (q: THREE.Vector3, o: any) => { vH.copy(q).sub(kam.position); const d = vH.length(); if (vH.z > -14 || d > 950) return; const w = vH.divideScalar(d).angleTo(strahl); if (w < bw + 5 / d) { bw = w; best = o; } };
    for (const o of graben.tuerme) if (o.leben > 0) pruef(o.p, o); if (rlArt === 2) pruef(rl.position, 'rl'); zuletzt = best; feuer -= 1; if (!(taste.has('Space') || maus || (auto && best)) || feuer > 0) return; feuer = 7;
    const q: THREE.Vector3 | null = best === 'rl' ? rl.position : best?.p; for (const s of [-1, 1]) { vR.set(s * 3.4, -2.2, -7).applyQuaternion(kam.quaternion).add(kam.position); q ? vV.copy(q).sub(vR).normalize() : vV.copy(strahl).multiplyScalar(420).add(kam.position).sub(vR).normalize(); schuss.neu(vR, vV.multiplyScalar(1500 + tempo), 'spieler', .9, best); } ton.laser((Math.random() - .5) * .4); };

  const grabenSchritt = (dt: number) => {
    const boost = taste.has('ShiftLeft') || taste.has('ShiftRight'); tempo += ((boost ? 350 : 285) - tempo) * Math.min(1, dt * 1.6); schub = boost ? 1 : .78; const zv = p.z; p.z -= tempo * dt;
    gv.x += (aim.x * 62 - gv.x) * (1 - Math.exp(-6.5 * dt)); gv.y += (aim.y * 54 - gv.y) * (1 - Math.exp(-6.5 * dt)); p.x += gv.x * dt; p.y += gv.y * dt;
    if (Math.abs(p.x) > G.FX) { p.x = Math.sign(p.x) * G.FX; teil.funken(vH.set(p.x * 1.1, p.y - 2, p.z - 9), 3, [6, 3, 1], -tempo * .6); wackel.stoss(.04); } p.y = klemm(p.y, G.FU, G.FO); ruhe += dt; if (ruhe > 2.4) schild = Math.min(100, schild + 11 * dt); sicher -= dt;
    graben.schritt(p, dt);
    let h; while ((h = graben.hindernisse[naechstes]) && p.z < h.z) { let nah = 99, ax = 0; for (const k of h.k) { const dx = Math.max(k.x0 - p.x, p.x - k.x1), dy = Math.max(k.y0 - p.y, p.y - k.y1), d = Math.max(dx, dy); if (d < nah) { nah = d; ax = (k.x0 + k.x1) / 2 - p.x; } } if (nah < 1.1) { vH.set(p.x, p.y, p.z - 16); teil.explosion(vH, .6, -tempo * .7); truemmer.neu(vH, 10, 30, -tempo * .6); tempo *= .72; schaden(30, 1); } else { ton.zisch(klemm(ax / 12, -1, 1), nah < 4.5 ? .5 : .25); if (nah < 4.5) wackel.stoss(.32); } naechstes++; }
    void zv; schiessen();
    for (const o of graben.tuerme) { const d = p.z - o.p.z; if (o.leben <= 0 || d < 170 || d > 880) continue; if ((o.uhr -= dt) > 0) continue; o.uhr = 1.15 + Math.random() * .9; const T = d / (tempo + 95); vH.set(p.x + gv.x * T * .35 + (Math.random() - .5) * 8, p.y + gv.y * T * .35 + (Math.random() - .5) * 8, p.z - tempo * T).sub(o.p).divideScalar(T); schuss.neu(o.p, vH, 'token', T + .25); o.blitz = .7; ton.feind(o.p.x / 26); }
    // Rate Limiter: erst im Nacken, dann über dich hinweg, dann vor dir
    const s = -p.z; if (rlArt === 0 && s > 2500) { rlArt = 1; rlUhr = 0; warnung = 'HINTER DIR'; funk('Funke 2', 'Rate Limiter direkt hinter dir! Bleib in Bewegung!'); }
    if (rlArt === 1) { if ((rlUhr -= dt) <= 0) { rlUhr = .42; const seite = Math.random() < .5 ? -1 : 1; for (const o of [0, 2.4]) { vR.set(p.x + seite * (5 + o) + (Math.random() - .5) * 4, p.y + 3 + Math.random() * 4, p.z + 40); vH.set((p.x - vR.x) * .5, (p.y - 1 - vR.y) * .5, -tempo - 520); schuss.neu(vR, vH, 'rot', 1.3); } ton.rot(seite * .7); if (Math.hypot(gv.x, gv.y) < 9 && Math.random() < .3) schaden(9, .5); } if ((warnUhr -= dt) <= 0) { warnUhr = .36; ton.warnung(); }
      if (s > 4000) { rlArt = 2; rl.visible = true; rl.position.set(p.x + 3, G.FO + 12, p.z + 30); ton.zisch(0, .9); wackel.stoss(.7); warnung = 'ABSCHIESSEN'; funk('Funke 3', 'Er zieht vorbei! Jetzt hast du ihn im Visier!'); } }
    if (rlArt === 2) { const n = graben.hindernisse[naechstes + 0], w = klemm((s - 4000) / 420, 0, 1), zx = n ? n.sx : 0, zy = n ? n.sy : -2; const a = 1 - Math.exp(-3.4 * dt); rl.position.x += (zx + Math.sin(t * 2.1) * 4 - rl.position.x) * a; rl.position.y += (zy + 1 + Math.sin(t * 2.9) * 2.5 - rl.position.y) * a; rl.position.z = p.z + 30 - w * (2 - w) * 165; rl.rotation.z += dt * 1.1; if (Math.random() < .5) teil.neu(rl.position.x, rl.position.y, rl.position.z + 4, 0, 0, -tempo * .8, .3, 4, 2.4, .3, .1);
      if ((rlUhr -= dt) <= 0 && w === 1) { rlUhr = .7; vH.set((p.x - rl.position.x) / .9, (p.y - rl.position.y) / .9, -tempo + 145); schuss.neu(rl.position, vH, 'token', 1.4); ton.feind(); }
      if (rlLeben <= 0) rlExplodiert(true); else if (s > 7000) { if (!freund.visible) { freund.visible = true; freund.position.set(p.x + 14, p.y + 12, p.z + 25); funk('Funke 3', 'Halt still, ich hab ihn!'); } rlTod += dt; if (rlTod % .12 < dt) { vH.copy(rl.position).sub(freund.position).normalize().multiplyScalar(1500); schuss.neu(freund.position, vH, 'freund', .12); ton.laser(.4); } if (rlTod > 1.5) rlExplodiert(false); } }
    if (freund.visible) { vH.set(9, 7, p.z - 52 - rlTod * 6); freund.position.x += (vH.x - freund.position.x) * dt * 2; freund.position.y += (vH.y - freund.position.y) * dt * 2; freund.position.z += (vH.z - freund.position.z) * Math.min(1, dt * 5) - tempo * dt * .8; freund.rotation.z = Math.sin(t * 2) * .2; if (rlArt === 3 && (rlTod += dt) > 5) freund.visible = false; }
    const rest = G.LAENGE - s; if (rest < 1500 && warnung !== 'KERN VORAUS') { warnung = 'KERN VORAUS'; funk('Funke 2', 'Da vorn! Der Kern!'); } uGlut.value += ((rest < 700 ? .9 * (1 - rest / 700) ** 2 : 0) - uGlut.value) * Math.min(1, dt * 5); if (rest < 60) wechsel('ende');
  };
  const jeSchuss = (dt: number) => (s: Schuss) => {
    if (s.art === 'token') { if (s.p.z > p.z - 3) { if (Math.hypot(s.p.x - p.x, s.p.y - p.y) < 2.7 && s.p.z < p.z + 8) { teil.funken(vH.set(s.p.x, s.p.y, p.z - 9), 30, [6, 2, .5], -tempo * .8); schaden(13, .6); } s.an = false; } return; }
    if (s.art !== 'spieler') return; const weg = s.v.length() * dt; if (s.ziel) { const q: THREE.Vector3 = s.ziel === 'rl' ? rl.position : s.ziel.p; if (s.ziel !== 'rl') { const lebt = s.ziel.leben > 0; if (!lebt) { s.ziel = null; return; } } vH.copy(q).sub(s.p); const d = vH.length(); if (d < weg + 6) { s.an = false; if (s.ziel === 'rl') { if (rlArt === 2) { rlLeben--; teil.funken(rl.position, 18, [7, 1.6, .5], -tempo * .8); ton.knall(.25); } } else trefferTurm(s.ziel); } else s.v.copy(vH.divideScalar(d).multiplyScalar(weg / dt)); return; }
    if (Math.abs(s.p.x) > G.X - 2 || s.p.y < G.UNTEN + 1) { s.an = false; if (s.p.y < G.OBEN) teil.funken(s.p, 9, [2, 4, 7]); return; }
    for (let i = naechstes; i < Math.min(naechstes + 4, graben.hindernisse.length); i++) { const h = graben.hindernisse[i]; if (s.p.z < h.z + 5 && s.p.z + weg > h.z && h.k.some(k => s.p.x > k.x0 && s.p.x < k.x1 && s.p.y > k.y0 && s.p.y < k.y1)) { s.an = false; teil.funken(vH.set(s.p.x, s.p.y, h.z + 6), 9, [2, 4, 7]); return; } } };

  const messung: number[] = []; let vorher = performance.now(), warte = 0;
  const bildSchritt = (dt: number) => {
    t += dt; pt += dt; for (const e of [...plan]) if (pt >= e[0]) { plan.splice(plan.indexOf(e), 1); e[1](); } if (funkUhr > 0 && (funkUhr -= dt) <= 0) zeige('funk', ''); steuern(dt);
    let unscharf = 0, blickX = aim.x, blickY = aim.y, roll = 0, beben = 0; const halten = taste.has('KeyW') || taste.has('Space') || maus || auto;
    if (phase === 'start' || phase === 'hangar') { hangar.schritt(t); if (phase === 'start') { p.set(Math.sin(t * .12) * 1.5, 3.6, 6); } else { if ((alarmUhr -= dt) < 0) { alarmUhr = 1.5; ton.alarm(); } if (pt > 4.6) schub = klemm(schub + (halten ? .62 : -.8) * dt, 0, 1); beben = schub * schub * .0035; if (schub >= 1) wechsel('katapult'); } if (Math.random() < .5) { const s = Math.random() < .5 ? -1 : 1; teil.neu(s * 5.2, .3, -8 - Math.random() * 44, -s * 2, 1.6, 0, 2.2, 4.5, .07, .085, .11); } kam.fov = 72; roll = 0; blickX *= 1.5; }
    else if (phase === 'katapult') { hangar.schritt(t); rohr = Math.min(1, pt / 2.2); tempo = 20 + 420 * rohr * rohr; p.z -= tempo * dt; unscharf = .06 + rohr * .3; beben = .004 + rohr * .006; kam.fov = 72 + rohr * 16; blickX *= .4; blickY *= .3; if (p.z < Hangar.ENDE - 5) wechsel('raum'); }
    else if (phase === 'raum') { const b = klemm((pt - 8.4) / 1.7, 0, 1); tempo = 330 + b * b * 4200; unscharf = .03 + b * .42; beben = .0008 + b * .009; kam.fov = 72 + 16 * Math.exp(-pt * 1.5) + b * 26; gv.x += (aim.x * 40 - gv.x) * dt * 3; gv.y += (aim.y * 34 - gv.y) * dt * 3; p.x = klemm(p.x + gv.x * dt, -120, 120); p.y = klemm(p.y + gv.y * dt, -90, 90); p.z -= tempo * dt; roll = -gv.x * .008; uGlut.value += ((b > .6 ? (b - .6) * 2 : 0) - uGlut.value) * .2;
      raum.fluegel.forEach((f, i) => { const o = f.userData.o as THREE.Vector3; f.position.set(o.x + Math.sin(t * .9 + i * 2) * 2.2 + p.x * .8, o.y + Math.cos(t * 1.1 + i) * 1.6 + p.y * .8, p.z + o.z - b * b * 240 + 30 * Math.exp(-pt)); f.rotation.z = Math.sin(t * .8 + i) * .16 + roll; });
      if (pt > 3.2 && Math.random() < dt * 5) { const s = Math.random() < .5 ? -1 : 1; vH.set(p.x + s * (45 + Math.random() * 190), p.y + (Math.random() - .5) * 170, p.z - 420 - Math.random() * 500); teil.explosion(vH, .7 + Math.random() * .7, -tempo * .3); ton.knall(.35, s * .6); }
      if (pt > 3.6 && Math.random() < dt * 9) { vH.set((Math.random() - .5) * 700, (Math.random() - .5) * 420, p.z - 1500); vR.set((Math.random() - .5) * 60, (Math.random() - .5) * 60, 420); schuss.neu(vH, vR, 'token', 2.5); } if (pt > 10.1) wechsel('graben'); }
    else if (phase === 'graben') { grabenSchritt(dt); unscharf = .1 + (tempo - 285) * .0016; beben = .0007 + tempo * .0000025; kam.fov += (76 + (tempo - 285) * .22 - kam.fov) * Math.min(1, dt * 5); roll = -gv.x * .0085; }
    else { if (phase === 'tot') { tempo *= Math.exp(-2 * dt); p.z -= tempo * dt; graben.schritt(p, dt); } else { p.z = Math.max(-G.LAENGE + 20, p.z - tempo * dt * .3); uGlut.value *= .97; } }
    const [wx, wy, wz] = wackel.schritt(dt, t, beben * ruhig); kam.position.copy(p); kam.rotation.set(blickY * .13 + wx, -blickX * .16 + wy, roll + wz, 'YXZ'); kam.updateProjectionMatrix(); kam.updateMatrixWorld(); cockpit.haupt.position.set(-gv.x * .0004 * +(phase === 'graben') + wy * .5, wx * .5 - gv.y * .0003 * +(phase === 'graben'), 0); cockpit.haupt.rotation.z = -roll * .22; cockpit.haupt.visible = phase !== 'start';
    schuss.schritt(dt, t, phase === 'graben' ? jeSchuss(dt) : () => {}); truemmer.schritt(dt); teil.schritt(t);
    treffer *= Math.exp(-4 * dt); uTreffer.value = treffer + (phase === 'graben' && schild < 35 ? .35 + .2 * Math.sin(t * 7) : 0); uUnscharf.value = unscharf * ruhig; uSicht.value += (sichtZiel - uSicht.value) * Math.min(1, dt * 3.2); vH.set(0, 0, -1000).add(p).project(kam); uMitte.value.set(vH.x * .5 + .5, .5 - vH.y * .5);
    const h = graben.hindernisse[naechstes]; cockpit.schritt({ schild, tempo, weg: -p.z, rest: G.LAENGE + p.z, schub, t, aimX: aim.x, aimY: aim.y, treffer, ziel: !!zuletzt && phase === 'graben', warnung, x: p.x, y: p.y, hin: h ? { d: p.z - h.z, k: h.k } : null, phase }, dt); ton.motor(phase === 'start' ? 0 : .25 + schub * .75, klemm(tempo / 420, 0, 1)); };

  // Alle Szenen einmal zeichnen, damit im Flug nichts mehr übersetzt werden muss
  $('los').textContent = 'Lädt'; rl.visible = freund.visible = true; for (const s of [raum.szene, graben.szene, hangar.szene]) { szene(s); kam.position.set(0, 4, 0); kam.updateMatrixWorld(); schuss.neu(vH.set(0, 0, -50), vR.set(0, 0, -1), 'token'); schuss.neu(vH, vR, 'rot'); schuss.schritt(0, 0, () => {}); pp.render(); await new Promise(f => setTimeout(f, 30)); } rl.visible = freund.visible = false; schuss.leeren();
  const b = $('los') as HTMLButtonElement; b.disabled = false; b.textContent = 'Ins Cockpit';
  r.setAnimationLoop(() => { const n = performance.now(), ms = n - vorher; vorher = n; bildSchritt(Math.min(.05, ms / 1000)); pp.render(); messung.push(ms); if (messung.length > 600) messung.shift();
    if ((warte += ms) > 2500 && !frage.has('fest')) { warte = 0; const m = messung.slice(-90).sort((x, y) => x - y)[45]; if (m > 18.5 && stufe > .6) { stufe -= .1; groesse(); } } });
  if (auto) { $('los').click(); const f = frage.get('phase') as Phase | null; if (f) wechsel(f); }
  (window as any).stern = { fertig: true, messung, info: () => ({ phase, pt: +pt.toFixed(1), z: Math.round(p.z), schild: Math.round(schild), stufe: +stufe.toFixed(1), aufrufe: r.info.render.drawCalls, dreiecke: r.info.render.triangles, webgpu: (r.backend as any).isWebGPUBackend === true, rl: rlArt }) };
}
start().catch(e => { console.error(e); const b = $('los'); b.textContent = 'Start nicht möglich'; $('text').textContent = 'Die 3D-Grafik ließ sich nicht starten: ' + e.message; });
