import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launchBrowser } from './browser.mjs';

const [url, output] = process.argv.slice(2);
if (!url || !output) throw new Error('Usage: node tools/capture-threshold.mjs <lab URL> <output directory>');

const browser = await launchBrowser();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 970, height: 700 }, reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 15000 });
  const walker = page.getByRole('slider');
  const canvas = page.locator('canvas');
  const wet = page.getByRole('checkbox', { name: 'Wet surfaces' });
  const rain = page.getByRole('checkbox', { name: 'Rain', exact: true });
  const overcast = page.getByRole('checkbox', { name: 'Overcast' });
  const low = page.getByRole('checkbox', { name: 'Low water view' });
  const marker = page.getByRole('checkbox', { name: 'Survey marker' });
  const water = page.getByRole('combobox', { name: 'Water' });
  await mkdir(output, { recursive: true });

  async function capture(name) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return canvas.screenshot({ path: join(output, `${name}.png`) });
  }

  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => Number(document.querySelector('input[name=walk]').value) >= 8);
  await page.keyboard.up('KeyW');
  await page.getByRole('button', { name: 'Return to shelter' }).click();
  assert.equal(await walker.inputValue(), '0');
  await capture('shelter-rain');
  await rain.uncheck();
  await capture('shelter-wet');
  await wet.uncheck();
  await capture('shelter-overcast-dry');
  await overcast.uncheck();
  await capture('shelter-clear');
  await overcast.check();
  await wet.check();
  await rain.check();

  await walker.fill('59');
  await capture('eave-rain');
  await page.keyboard.down('KeyS');
  await page.waitForFunction(() => Number(document.querySelector('input[name=walk]').value) <= 52);
  await page.keyboard.up('KeyS');
  await walker.fill('85');
  const reflection = await capture('shore-rain');
  await water.selectOption('original');
  const original = await capture('shore-rain-original');
  await water.selectOption('depth');
  const depth = await capture('shore-rain-depth');
  assert.ok(!original.equals(depth) && !depth.equals(reflection), 'Expected the water treatments to produce distinct frames');
  await water.selectOption('reflected');
  await rain.uncheck();
  await capture('shore-wet');
  await water.selectOption('bank');
  await capture('shore-bank-response');
  await low.check();
  const bankEdge = await capture('low-bank-response');
  await water.selectOption('reflected');
  const reflectedEdge = await capture('low-reflections');
  assert.ok(!bankEdge.equals(reflectedEdge), 'Expected the bank response to change the matched low view');
  await marker.check();
  const markedBank = await capture('low-marker-reflections');
  assert.ok(!markedBank.equals(reflectedEdge), 'Expected the marker to change the matched low view');
  await water.selectOption('depth');
  await capture('low-marker-depth');
  await water.selectOption('reflected');
  await marker.uncheck();
  await low.uncheck();
  await wet.uncheck();
  await capture('shore-overcast-dry');
  await overcast.uncheck();
  await capture('shore-clear');
  await water.selectOption('original');
  await capture('shore-clear-original');
  assert.equal(await walker.inputValue(), '85');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 15000 });
  const firstFrame = await canvas.screenshot();
  const nextFrame = await canvas.screenshot();
  assert.ok(!firstFrame.equals(nextFrame), 'Expected the default rainy scene to animate');
  if (errors.length) throw new Error('Browser reported errors during capture');
  console.log('Captured matched shoreline and water views and verified movement, toggles, and animation.');
} catch (error) {
  if (errors.length) console.error(errors.join('\n'));
  throw error;
} finally {
  await browser.close();
}
