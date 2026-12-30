import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { browserBlocker, reportSkip } from './browser-guard.mjs';

const blocker = browserBlocker();
if (blocker) {
  reportSkip('screenshots', blocker);
  process.exit(0);
}

const { chromium } = await import('@playwright/test');
const { createServer } = await import('vite');

const outDir = resolve(process.cwd(), 'screenshots');
const viewports = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
];
const tabs = [
  ['홈', 'home'],
  ['지도', 'map'],
  ['마스크', 'mask'],
  ['마이', 'my'],
];

mkdirSync(outDir, { recursive: true });

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
});
await server.listen();

const browser = await chromium.launch({ headless: true });

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    for (const [label, id] of tabs) {
      if (id !== 'home') {
        await page.getByRole('button', { name: label, exact: true }).click();
        await page.waitForTimeout(600);
      }
      await page.screenshot({ path: `${outDir}/${id}-${viewport.width}x${viewport.height}.png` });
    }

    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

console.log(`screenshots written to ${outDir}`);
