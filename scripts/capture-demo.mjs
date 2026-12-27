import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [url, destination] = process.argv.slice(2);
if (!url || !destination) {
  throw new Error('Usage: node scripts/capture-demo.mjs <URL> <output-directory>');
}

await mkdir(destination, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
try {
  for (const [name, viewport] of [
    ['desktop', { width: 1440, height: 1000 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('requestfailed', request => {
        if (['script', 'stylesheet'].includes(request.resourceType())) {
          errors.push(`Failed to load ${request.url()}`);
        }
      });
      page.on('response', response => {
        if (response.status() >= 400 && ['script', 'stylesheet'].includes(response.request().resourceType())) {
          errors.push(`${response.status()} for ${response.url()}`);
        }
      });
      const response = await page.goto(url, { waitUntil: 'networkidle' });
      if (!response?.ok()) throw new Error(`Demo returned HTTP ${response?.status()}`);
      await expect(page.getByRole('heading', { name: 'Project command center', exact: true })).toBeVisible();
      await page.screenshot({
        path: join(destination, `demo-${name}.png`),
        fullPage: true,
        animations: 'disabled',
      });
      if (errors.length) throw new Error(errors.join('\n'));
      console.log(`Captured ${name} screenshot of the compiled demo`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
