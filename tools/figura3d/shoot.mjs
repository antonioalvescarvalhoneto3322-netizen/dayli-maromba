// Generic driver: opens the render page in headless Chrome (SwiftShader WebGL) and evaluates a JS expression
// that returns a data URL (or an array of them); writes them to files.
// Usage: node shoot.mjs "<js expression>" out.png [out2.png ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
import { chromium } from 'playwright-core';
void HERE;

export async function openPage(port = 8765) {
  const srv = await startServer(port);
  // FIGURA3D_NAVEGADOR: 'chrome' (padrão, o Google Chrome instalado), 'msedge', ou 'chromium' (o do Playwright:
  // npx playwright@1.49.1 install chromium — útil no Linux, onde o Chrome pode não estar instalado)
  const canal = process.env.FIGURA3D_NAVEGADOR || 'chrome';
  const browser = await chromium.launch({ ...(canal === 'chromium' ? {} : { channel: canal }), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1300, height: 1300 } });
  const logs = [];
  page.on('console', (m) => { const t = m.text(); logs.push(t); if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), t.slice(0, 300)); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/web/index.html`);
  const ok = await page.evaluate(() => window.__ready);
  if (!ok) throw new Error('boot failed: ' + (await page.evaluate(() => window.__err)));
  return { page, close: async () => { await browser.close(); srv.close(); }, logs };
}

export function saveDataUrl(url, file) {
  const b64 = url.slice(url.indexOf(',') + 1);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [expr, ...outs] = process.argv.slice(2);
  const { page, close } = await openPage();
  const t0 = Date.now();
  let res = await page.evaluate(`(async () => (${expr}))()`);
  if (!Array.isArray(res)) res = [res];
  res.forEach((u, i) => outs[i] && saveDataUrl(u, outs[i]));
  console.log('done in', Date.now() - t0, 'ms');
  await close();
}
