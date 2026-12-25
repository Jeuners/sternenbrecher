// Nimmt das ganze Spiel Bild für Bild mit angehaltener Uhr auf, Ton samplegenau dazu:
// node tools/aufnahme.mjs <ausgabe.mp4> [breite=1920] [px=1] [fps=60] [saat=7] [probe] [bis=Sekunden] [bilder=Ordner] [teil=1/3]
// teil=1/3, 2/3, 3/3 gleichzeitig starten: jeder Lauf fliegt denselben Flug und nimmt nur sein Stück auf (Grenzen aus laenge=Sekunden),
// der letzte schreibt den Ton. Danach die .bild.mp4 aneinanderhängen. Die Zustandszeilen (#) müssen in allen Läufen gleich sein.
// "probe" nimmt nichts auf und zeigt nur den Verlauf. Gleiche Saat = gleicher Flug.
import p from 'puppeteer-core'; import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const [aus, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map(a => { const [k, v] = a.split('='); return [k, v ?? '1']; }));
const W = +(opt.breite ?? 1920), H = W * 9 / 16, px = +(opt.px ?? 1), fps = +(opt.fps ?? 60), MAX = +(opt.bis ?? 420), probe = !!opt.probe, [teil, teile_] = (opt.teil ?? '1/1').split('/').map(Number), VON = Math.round((teil - 1) / teile_ * +(opt.laenge ?? 0) * fps), BIS = teil === teile_ ? Infinity : Math.round(teil / teile_ * +(opt.laenge ?? 0) * fps), SR = 48000;
const b = await p.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', headless: true, protocolTimeout: 600000, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'], defaultViewport: { width: W, height: H, deviceScaleFactor: px } });
const s = await b.newPage(); let fehler = 0; s.on('pageerror', e => { fehler++; console.log('FEHLER', e.message); }); s.on('console', m => { if (m.type() === 'error') { fehler++; console.log('Fehler', m.text().slice(0, 300)); } });
await s.evaluateOnNewDocument((saat, SR, MAX) => {
  let z = saat >>> 0; window.__saat = () => { z = saat >>> 0; }; Math.random = () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const V = window.__v = { an: false, t: 0, ton: null, bild: null }, echtJetzt = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), si = window.setInterval.bind(window), ct = window.clearTimeout.bind(window);
  performance.now = () => V.an ? V.t : echtJetzt();
  let rufe = [], uhren = new Map(), nr = 1e9; window.requestAnimationFrame = f => { if (!V.an) return raf(n => V.an ? rufe.push([0, f]) : f(n)); rufe.push([++nr, f]); return nr; }; const caf = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { rufe = rufe.filter(r => r[0] !== i); if (i < 1e9) caf(i); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!V.an || typeof f !== 'function') return st(f, ms, ...a); uhren.set(++nr, { ab: V.t + ms, f: () => f(...a) }); return nr; };
  window.setInterval = (f, ms = 0, ...a) => { if (!V.an) return si(f, ms, ...a); uhren.set(++nr, { ab: V.t + ms, takt: Math.max(1, ms), f: () => f(...a) }); return nr; };
  window.clearTimeout = window.clearInterval = i => { if (!uhren.delete(i)) ct(i); };
  // Das Spiel bekommt statt der Soundkarte einen Offline-Kontext, der im Gleichschritt mit den Bildern rechnet
  window.AudioContext = function () { const c = new OfflineAudioContext(2, SR * MAX, SR); V.resume = c.resume.bind(c); c.resume = c.suspend2 = () => Promise.resolve(); V.halt = c.suspend.bind(c); c.suspend = () => Promise.resolve(); V.ton = c; V.tonAb = V.t; return c; };
  V.tonSchritt = async () => { if (!V.ton) return; const ziel = (V.t - V.tonAb) / 1000; if (ziel <= V.ton.currentTime + 128 / SR || ziel >= MAX - 1) return; const h = V.halt(ziel); if (!V.fertig) V.fertig = V.ton.startRendering(); else V.resume(); await h; };
  const ab = new WeakMap();
  V.schritt = async d => { V.t += d; await V.tonSchritt(); await new Promise(ok => raf(() => {
    for (const [i, u] of [...uhren]) while (uhren.has(i) && u.ab <= V.t) { if (u.takt) u.ab += u.takt; else uhren.delete(i); u.f(); if (!u.takt) break; }
    const l = rufe; rufe = []; for (const [, f] of l) f(V.t);
    for (const a of document.getAnimations()) { if (!ab.has(a)) { ab.set(a, V.t); a.pause(); } const e = a.effect.getComputedTiming().endTime, n = V.t - ab.get(a); if (n >= e) a.finish(); else a.currentTime = n; }
    ok(); })); };
}, +(opt.saat ?? 7), SR, MAX);
await s.goto(`${process.env.BASIS ?? 'http://127.0.0.1:5210'}/?mensch&fest&px=${px}${opt.zusatz ? '&' + opt.zusatz : ''}`); await s.waitForFunction('window.stern?.fertig', { timeout: 90000 });
// Sichtbarer Mauszeiger nur auf dem Titelbild
await s.evaluate(() => { const c = document.createElement('div'); c.id = 'zeiger'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;pointer-events:none'; c.innerHTML = '<svg width="26" height="38" viewBox="0 0 13 19"><path d="M1 1v14.5l3.4-3.2 2.2 5.2 2.3-1-2.2-5.1h4.8z" fill="#000" stroke="#fff" stroke-width="1.1"/></svg>'; document.body.append(c); window.__saat(); window.__v.t = 1e6; window.__v.an = true; });
const cdp = await s.createCDPSession(); let ff; if (!probe) { ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', aus + '.bild.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] }); }
const knopf = await s.evaluate(() => { const r = document.getElementById('los').getBoundingClientRect(); return [r.x + r.width * .55, r.y + r.height * .55]; }), von = [W * .62, H * .38], KLICK = 3.6, weich = x => x * x * x * (x * (x * 6 - 15) + 10);
let n = 0, alt = '', minSchild = 100, altSchild = 100, tode = 0, ende = Infinity, tonAb = 0; const t0 = Date.now(), log = [];
for (; n / fps < MAX - 5; n++) { const T = n / fps;
  if (T <= KLICK) { const k = weich(Math.min(1, Math.max(0, (T - 1.4) / 1.5))), x = von[0] + (knopf[0] - von[0]) * k + Math.sin(k * Math.PI) * W * .04, y = von[1] + (knopf[1] - von[1]) * k; await s.mouse.move(x, y); await s.evaluate((x, y) => { document.getElementById('zeiger').style.transform = `translate(${x}px,${y}px)`; }, x, y); }
  if (!tonAb && T > KLICK) { tonAb = n; await s.mouse.click(...knopf); await s.evaluate(async () => { document.getElementById('zeiger').remove(); const t = window.stern.ton; for (let i = 0; i < 400 && !(t.dateien.musik && t.dateien.graben && Object.keys(t.worte).length >= 57); i++) await new Promise(f => { const c = new MessageChannel(); c.port1.onmessage = f; const x = performance; fetch('/').then(() => c.port2.postMessage(0)); }); console.log('Stimmen', Object.keys(t.worte).length); }); }
  const i = await s.evaluate(async d => { await window.__v.schritt(d); const i = window.stern.info(); i.offen = !document.getElementById('tafel').classList.contains('weg'); return i; }, 1000 / fps);
  if (i.phase !== alt) { const z = `${T.toFixed(2)}s ${alt} -> ${i.phase} Schild ${i.schild} Musik ${i.musik}${i.phase === 'loch' ? ' Knall ' + i.knallBei : ''}  (${((Date.now() - t0) / 1000).toFixed(0)} s Rechenzeit)`; log.push(z); console.log(z); alt = i.phase; if (alt === 'erde') ende = T + 22; if (alt === 'tot') tode++; }
  if (i.schild < altSchild - 5) console.log(`   ${T.toFixed(1)}s Treffer, Schild ${i.schild} (${i.phase} z ${i.z})`); altSchild = i.schild; minSchild = Math.min(minSchild, i.schild);
  if (i.phase === 'tot' && i.offen && i.pt > 2.4) await s.click('#los');
  if (n % (fps * 5) === 0) console.log(`# ${T} ${i.phase} ${i.x} ${i.y} ${i.z} ${i.schild} ${i.schuesse}`);
  if (n >= BIS) break;
  if (!probe && n >= VON) { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 97, optimizeForSpeed: true }), bild = Buffer.from(data, 'base64'); if (!ff.stdin.write(bild)) await new Promise(f => ff.stdin.once('drain', f)); if (opt.bilder && n % (fps * 4) === 0) writeFileSync(`${opt.bilder}/${String(Math.round(T)).padStart(4, '0')}.jpg`, bild); }
  if (T > ende) { n++; break; } }
console.log(`Bilder ${n} = ${(n / fps).toFixed(2)} s, Rechenzeit ${((Date.now() - t0) / 60000).toFixed(1)} min, Fehler ${fehler}, kleinster Schild ${minSchild}, Tode ${tode}`);
if (!probe) { ff.stdin.end(); await new Promise(f => ff.on('close', f));
  if (teil !== teile_) { await b.close(); process.exit(0); }
  const laenge = Math.round((n - tonAb) / fps * SR); await s.evaluate(async L => { const v = window.__v; v.resume(); const a = await v.fertig, l = a.getChannelData(0), r = a.getChannelData(1), d = window.__pcm = new Float32Array(L * 2); for (let i = 0; i < L; i++) { d[i * 2] = l[i]; d[i * 2 + 1] = r[i]; } }, laenge);
  const teile = [], ST = 1 << 20; for (let o = 0; o < laenge * 2; o += ST) teile.push(Buffer.from(await s.evaluate((o, n) => { const u = new Uint8Array(window.__pcm.buffer, o * 4, Math.min(n, window.__pcm.length - o) * 4); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }, o, ST), 'base64'));
  writeFileSync(aus + '.f32', Buffer.concat(teile)); const vor = Math.round(tonAb / fps * 1000);
  if (teile_ > 1) { console.log('Tonversatz ms', vor); await b.close(); process.exit(0); }
  await new Promise(f => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', aus + '.bild.mp4', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', aus + '.f32', '-af', `adelay=${vor}:all=1,apad`, '-shortest', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', aus], { stdio: 'inherit' }).on('close', f)); console.log('fertig', aus); }
await b.close();
