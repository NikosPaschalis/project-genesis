import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launchBrowser } from './browser.mjs';

const [url, output] = process.argv.slice(2);
if (!url || !output) throw new Error('Usage: node tools/capture-slate.mjs <lab URL> <output directory>');

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 940, height: 690 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 15000 });
  const canvas = page.locator('canvas');
  await mkdir(output, { recursive: true });

  const conditions = [
    ['primitive', 'clear', 'dry'],
    ['stacked', 'clear', 'dry'],
    ['cleaved', 'clear', 'dry'],
    ['cleaved', 'overcast', 'dry'],
    ['cleaved', 'overcast', 'uniform'],
    ['cleaved', 'overcast', 'wet'],
  ];
  for (const [shape, light, surface] of conditions) {
    await page.locator(`input[name=form][value=${shape}]`).check();
    await page.locator(`input[name=light][value=${light}]`).check();
    await page.locator(`input[name=surface][value=${surface}]`).check();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await canvas.screenshot({ path: join(output, `${shape}-${light}-${surface}.png`) });
  }
  const bounds = await canvas.boundingBox();
  const x = bounds.x + bounds.width * 0.54;
  const y = bounds.y + bounds.height * 0.49;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y - 28, { steps: 6 });
  await page.mouse.up();
  await canvas.screenshot({ path: join(output, 'cleaved-overcast-wet-reverse.png') });
  await page.getByRole('button', { name: 'Reset view' }).click();
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Rendered ${conditions.length} fixed comparisons and one orbit from ${new URL(url).pathname}`);
} finally {
  await browser.close();
}
