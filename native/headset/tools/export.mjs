// Export every boat without opening a browser by hand: drives the Vision Pro app's export page (native/visionos/tools/export.py
// must be serving it) in a headless Chromium, and waits for it to finish.
//
//   python3 -I native/visionos/tools/export.py &
//   node native/headset/tools/export.mjs [mono25,perfcat52]
//
// Needs Playwright (npm i playwright, npx playwright install chromium); set NODE_PATH to where it is if node can't find it.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
for (const from of [import.meta.url, ...(process.env.NODE_PATH ?? '').split(':').filter(Boolean).map((p) => p + '/'), '/']) {
  try { ({ chromium } = createRequire(from)('playwright')); break; } catch { /* look in the next place */ }
}
if (!chromium) { console.error('export.mjs: Playwright is not installed'); process.exit(1); }
const only = process.argv[2] ? '?boats=' + process.argv[2] : '';
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 8795}/native/visionos/tools/export.html${only}`);
await page.waitForFunction(() => window.exported, null, { timeout: 30 * 60 * 1000 });
const log = await page.textContent('#log');
await browser.close();
console.log(log.trim().split('\n').slice(-3).join('\n'));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
if (/fail|error/i.test(log)) process.exit(1);
