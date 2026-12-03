import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launchBrowser } from './browser.mjs';

const [address, output, preview] = process.argv.slice(2);
if (!address || !output) throw new Error('Usage: node tools/capture-rainbreak.mjs <lab URL> <output folder> [preview]');

const url = new URL(address);
url.searchParams.set('still', '');
const browser = await launchBrowser();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1060, height: 750 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.goto(url.href, { waitUntil: 'networkidle' });
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 30000 });
  await mkdir(output, { recursive: true });

  const canvas = page.locator('canvas');
  async function snapshot(name) {
    const clip = await canvas.boundingBox();
    return page.screenshot({ path: join(output, `${name}.png`), clip, timeout: 45000 });
  }
  async function capture(name) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return snapshot(name);
  }
  const weather = name => page.getByRole('radio', { name, exact: true }).check();
  const stop = name => page.getByRole('button', { name, exact: true }).click();
  const opening = await capture('approach-sun');
  await stop('Bend');
  const bend = await capture('bend-sun');
  assert.ok(!opening.equals(bend), 'Expected the route to change the view');
  await weather('Rain');
  const rain = await capture('bend-rain');
  assert.ok(!rain.equals(bend), 'Expected rain to change the fixed view');
  await stop('Shelter');
  await capture('shelter-rain');
  if (!preview) {
    await weather('Overcast');
    await capture('shelter-overcast');
    await stop('Bend');
    const overcast = await capture('bend-overcast');
    assert.ok(!overcast.equals(rain) && !overcast.equals(bend), 'Expected overcast to have its own fixed view');
    await weather('Moonlit mist');
    assert.ok(!(await capture('bend-moon')).equals(overcast), 'Expected moonlight to change the fixed view');
    await weather('Sunbreak');
    await weather('Distance only');
    assert.ok(!(await capture('bend-distance')).equals(bend), 'Expected the matched fog control to change the frame');
    await weather('Local volume');
    await stop('Approach');
    assert.ok((await capture('approach-reset')).equals(opening), 'Expected the first pose and weather to reproduce the frame');
    await page.keyboard.down('w');
    await page.waitForFunction(() => Number(document.querySelector('#walk').value) > 1, undefined, { timeout: 30000 });
    await page.keyboard.up('w');
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.60, box.y + box.height * 0.50, { steps: 4 });
    await page.mouse.up();
    assert.ok(!(await capture('move-look')).equals(opening), 'Expected walk and look to change the frame');

    // Keep the frame loop active under a virtual clock for the transition checks.
    const clockStart = Date.UTC(2026, 0, 1);
    await page.clock.install({ time: new Date(clockStart) });
    await page.clock.pauseAt(new Date(clockStart + 1000));
    await page.reload();
    await page.clock.runFor(64);
    await page.locator('#status').waitFor({ state: 'hidden', timeout: 30000 });
    await page.getByRole('button', { name: 'Bend' }).evaluate(button => button.click());
    const passing = page.getByRole('button', { name: 'Passing shower' });
    await passing.evaluate(button => button.click());
    assert.equal(await passing.getAttribute('aria-pressed'), 'true');
    await page.clock.fastForward(11000);
    const activeView = page.locator('#view');
    const state = name => activeView.getAttribute(`data-${name}`);
    assert.equal(await state('rain'), '0.92');
    assert.equal(await state('wetness'), '0.93');
    await snapshot('passing-rain');
    await page.clock.fastForward(9000);
    assert.equal(await state('rain'), '0.00');
    assert.equal(await state('sun'), '3.20');
    assert.ok(Number(await state('wetness')) > 0.50, 'Expected wet surfaces to persist as the light returned');
    await snapshot('passing-wet-sun');
    await page.clock.fastForward(15000);
    assert.equal(await passing.getAttribute('aria-pressed'), 'false');
    assert.equal(await state('wetness'), '0.10');
    await snapshot('passing-clear');
  }
  assert.deepEqual(errors, []);
  console.log('Captured fixed Rainbreak Pass views without browser errors.');
} catch (error) {
  if (errors.length) console.error(errors.join('\n'));
  throw error;
} finally {
  await browser.close();
}
