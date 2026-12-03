import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launchBrowser } from './browser.mjs';

const [url, output] = process.argv.slice(2);
if (!url || !output) throw new Error('Usage: node tools/capture-conifer.mjs <lab URL> <output directory>');

const browser = await launchBrowser();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 750 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 15000 });
  await mkdir(output, { recursive: true });

  const canvas = page.locator('canvas');
  const whole = page.getByRole('button', { name: 'Whole tree' });
  const close = page.getByRole('button', { name: 'Branch detail' });
  const side = page.getByRole('radio', { name: 'Side light' });
  const cloud = page.getByRole('radio', { name: 'Overcast' });
  const select = name => page.locator(`input[name=form][value=${name}]`).check();
  async function orbitQuarter() {
    const bounds = await canvas.boundingBox();
    const x = bounds.x + bounds.width * 0.48;
    const y = bounds.y + bounds.height * 0.42;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + bounds.height * 0.25, y, { steps: 6 });
    await page.mouse.up();
  }
  async function capture(name) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return canvas.screenshot({ path: join(output, `${name}.png`) });
  }
  for (const name of ['tiers', 'bare', 'ribbons', 'needles']) {
    await select(name);
    await capture(`whole-side-${name}`);
  }
  await cloud.check();
  await capture('whole-cloud-needles');
  await select('ribbons');
  await capture('whole-cloud-ribbons');

  await close.click();
  await side.check();
  await capture('close-side-ribbons');
  await select('needles');
  const detail = await capture('close-side-needles');
  const bounds = await canvas.boundingBox();
  const x = bounds.x + bounds.width * 0.52;
  const y = bounds.y + bounds.height * 0.42;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 95, y - 10, { steps: 6 });
  await page.mouse.up();
  assert.ok(!(await capture('close-orbit-needles')).equals(detail), 'Expected the orbit to change the frame');
  await whole.click();
  await capture('whole-reset-needles');
  for (const name of ['cards', 'grouped']) {
    await whole.click();
    await select(name);
    await capture(`whole-side-${name}`);
    await orbitQuarter();
    await capture(`whole-quarter-${name}`);
    await whole.click();
    await cloud.check();
    await capture(`whole-cloud-${name}`);
    await side.check();
    await close.click();
    const face = await capture(`close-side-${name}`);
    await orbitQuarter();
    assert.ok(!(await capture(`close-orbit-${name}`)).equals(face), 'Expected the boughs to hold up on orbit');
  }

  await page.getByRole('button', { name: 'Path view' }).click();
  await capture('path-side-grouped');
  await select('tiers');
  await capture('path-side-tiers');
  await select('grouped');
  await cloud.check();
  await capture('path-cloud-grouped');
  const atlas = await page.evaluate(async () => {
    const { makeBoughMap } = await import('./bough-map.js');
    return makeBoughMap().image.toDataURL();
  });
  await writeFile(join(output, 'bough-atlas.png'), Buffer.from(atlas.split(',')[1], 'base64'));

  const ink = new URL(url);
  ink.searchParams.set('silhouette', '');
  await page.goto(ink.href, { waitUntil: 'networkidle' });
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 15000 });
  await capture('silhouette-front');
  await orbitQuarter();
  await capture('silhouette-quarter');
  assert.deepEqual(errors, []);
  console.log('Captured conifer treatments at fixed poses, checked lighting, orbit and pose reset.');
} catch (error) {
  if (errors.length) console.error(errors.join('\n'));
  throw error;
} finally {
  await browser.close();
}
