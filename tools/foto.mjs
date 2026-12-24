// node tools/foto.mjs <ordner> "name|abfrage|sekunden,sekunden" ...
import p from 'puppeteer-core';
const [aus, ...l] = process.argv.slice(2), [B, H] = (process.env.GROESSE ?? '1600x900').split('x').map(Number);
const b = await p.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], defaultViewport: { width: B, height: H, deviceScaleFactor: 1 } });
for (const e of l) {
  const [name, abfrage, zeiten] = e.split('|'), s = await b.newPage(); s.on('console', m => ['error', 'warn', 'warning'].includes(m.type()) && console.log('  ', m.type(), m.text().slice(0, 900))); s.on('pageerror', f => console.log('   FEHLER', f.message));
  await s.goto((process.env.BASIS ?? 'http://127.0.0.1:5210') + '/?' + abfrage); try { await s.waitForFunction('window.stern?.fertig', { timeout: 60000 }); } catch { console.log('   nicht fertig', await s.evaluate(() => document.body.innerText)); }
  if (process.env.KNALL) setTimeout(() => s.evaluate(() => window.stern.knall()).catch(() => {}), process.env.KNALL * 1000); const t0 = Date.now(); for (const z of zeiten.split(',')) { await new Promise(r => setTimeout(r, Math.max(0, z * 1000 - (Date.now() - t0)))); await s.screenshot({ path: `${aus}/${name}-${z}.jpg`, type: 'jpeg', quality: 85 }); console.log(name, z, JSON.stringify(await s.evaluate(() => { const m = window.stern.messung.slice(-120).sort((a, b) => a - b); return { ms: m[m.length >> 1], p95: m[m.length * .95 | 0], ...window.stern.info() }; }))); }
  await s.close();
}
await b.close();
