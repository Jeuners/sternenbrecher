// Prüft: ohne Druck fällt kein Schuss, auch nicht nach hängender Maustaste oder durchgehaltenem Schub.
import p from 'puppeteer-core';
const b = await p.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--enable-gpu', '--mute-audio'], defaultViewport: { width: 960, height: 540 } }), s = await b.newPage(); s.on('pageerror', e => console.log('FEHLER', e.message));
const i = () => s.evaluate(() => window.stern.info()), w = ms => new Promise(r => setTimeout(r, ms)), bis = f => s.waitForFunction(f, { timeout: 40000 });
await s.goto('http://127.0.0.1:5210/?unsterblich'); await bis('window.stern?.fertig'); await s.click('#los'); await s.mouse.move(480, 270); await s.mouse.down(); await bis("window.stern.info().phase==='graben'"); await w(1500); console.log('Schub durchgehalten, Schüsse:', (await i()).schuesse, '(soll 0)');
await s.mouse.up(); await w(1500); console.log('losgelassen:', (await i()).schuesse, '(soll 0)'); await s.mouse.down(); await w(1000); const a = (await i()).schuesse; console.log('1 s gehalten:', a, '(soll 8 bis 9)');
await s.evaluate(() => dispatchEvent(new PointerEvent('pointercancel'))); await w(1000); const c = (await i()).schuesse; console.log('nach abgebrochener Maus:', c - a, '(soll 0 bis 1)'); await s.mouse.up();
await s.mouse.move(480 + 300, 270); const t = Date.now(); await bis('window.stern.info().x>13'); console.log('quer durch den Graben in', Date.now() - t, 'ms'); await b.close();
