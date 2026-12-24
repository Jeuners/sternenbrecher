// Prüft: ohne Druck fällt kein Schuss, auch nicht nach hängender Maustaste oder durchgehaltenem Schub.
import p from 'puppeteer-core';
const b = await p.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--enable-gpu', '--mute-audio'], defaultViewport: { width: 960, height: 540 } }), s = await b.newPage(); s.on('pageerror', e => console.log('FEHLER', e.message));
const i = () => s.evaluate(() => window.stern.info()), w = ms => new Promise(r => setTimeout(r, ms)), bis = f => s.waitForFunction(f, { timeout: 40000 });
const url = q => (process.env.BASIS ?? 'http://127.0.0.1:5210') + '/' + q, info = i;
// 1. Schub vom Start bis in die Raumschlacht durchgehalten
await s.goto(url('?unsterblich')); await bis('window.stern?.fertig'); await s.click('#los'); await s.mouse.move(480, 270); await s.mouse.down(); await bis('window.stern.info().schritt===0'); await s.keyboard.press('Enter'); await bis('window.stern.info().frei'); await w(1500); console.log('Schub durchgehalten bis zur Raumschlacht, Schüsse:', (await info()).schuesse, '(soll 0)'); await s.mouse.up();
// 2. Jeder Abschnitt: loslassen, eine Sekunde halten, Maus abbrechen
for (const ph of ['raum', 'flaeche', 'graben']) {
  await s.goto(url('?hand&geuebt&unsterblich&phase=' + ph)); await bis(`window.stern?.info().phase === '${ph}' && ('${ph}' === 'graben' || window.stern.info().frei)`); await s.mouse.move(480, 270); await w(1200); const n = (await info()).schuesse; await s.mouse.down(); await w(1000); const a = (await info()).schuesse; await s.evaluate(() => dispatchEvent(new PointerEvent('pointercancel'))); await w(1000); const c = (await info()).schuesse; await s.mouse.up();
  console.log(ph + ': ohne Druck', n, '(soll 0), 1 s gehalten', a - n, '(soll 8 bis 9), nach abgebrochener Maus', c - a, '(soll 0 bis 1)');
  if (ph === 'graben') { await s.mouse.move(480 + 300, 270); const t = Date.now(); await bis('window.stern.info().x>13'); console.log('quer durch den Graben in', Date.now() - t, 'ms'); }
  if (ph === 'raum') { const g0 = (await info()).gier; await s.mouse.move(860, 270); await w(1000); const g1 = (await info()).gier; await s.mouse.move(480, 270); await w(500); const g2 = (await info()).gier; await w(500); const g3 = (await info()).gier; const d = (x, y) => +Math.atan2(Math.sin(x - y), Math.cos(x - y)).toFixed(2); console.log('Maus rechts dreht um', d(g1, g0), 'rad/s (negativ = rechts), Mitte hält Kurs:', d(g3, g2)); await s.keyboard.down('KeyA'); await w(800); await s.keyboard.up('KeyA'); await w(500); const g4 = (await info()).gier; await w(500); console.log('Taste A dreht um', d(g4, g3), ', danach Kurs ruhig:', d((await info()).gier, g4)); }
}
await b.close();
