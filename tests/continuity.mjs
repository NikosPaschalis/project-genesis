import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launchBrowser } from '../tools/browser.mjs';
import { expeditionKey } from '../src/expedition.js';
import { spawn, walkingHeight } from '../src/geography.js';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const journalKey = 'genesis:quiet-reach:journal:1';
const errors = [];
let browser;

try {
  await server.listen();
  browser = await launchBrowser();
  const url = `http://127.0.0.1:${server.httpServer.address().port}`;
  const page = await browser.newPage({ viewport: { width: 880, height: 550 }, reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.route('**/src/main.js', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() +
      '\nwindow.expeditionPose = () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw, pitch });' });
  });
  const pose = () => page.evaluate(() => window.expeditionPose());
  const stored = () => page.evaluate(key => localStorage.getItem(key), expeditionKey);
  const enter = name => page.getByRole('button', { name, exact: true }).click();
  function samePose(actual, expected) {
    for (const key of ['x', 'z', 'yaw', 'pitch']) {
      assert.ok(Math.abs(actual[key] - expected[key]) < 1e-8, `${key}: ${actual[key]} != ${expected[key]}`);
    }
  }
  async function capture(name) {
    if (!process.env.GENESIS_CAPTURE_DIR) return;
    await mkdir(process.env.GENESIS_CAPTURE_DIR, { recursive: true });
    await page.screenshot({ path: join(process.env.GENESIS_CAPTURE_DIR, `${name}.png`) });
  }

  await page.goto(url);
  await page.evaluate(key => localStorage.setItem(key, '["landing"]'), journalKey);
  await page.reload();
  assert.equal(await stored(), null, 'The opening screen does not create a position save');
  await enter('Enter the Reach');
  await page.mouse.move(440, 275);
  await page.mouse.down();
  await page.mouse.move(400, 275);
  await page.mouse.up();
  await page.keyboard.down('KeyW');
  await page.getByRole('button', { name: /Examine .*Leaning Stone/ }).waitFor({ timeout: 20000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE');
  await page.locator('#field-note').waitFor();
  await page.keyboard.press('Escape');
  // A short deviation from the path changes both position and view using ordinary input.
  const beforeDeviation = await pose();
  await page.keyboard.down('KeyA');
  await page.waitForFunction(x => window.expeditionPose().x < x - 0.7, beforeDeviation.x);
  await page.keyboard.up('KeyA');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(yaw => window.expeditionPose().yaw > yaw + 0.2, beforeDeviation.yaw);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.down('PageUp');
  await page.waitForFunction(pitch => window.expeditionPose().pitch > pitch + 0.12, beforeDeviation.pitch);
  await page.keyboard.up('PageUp');
  await page.waitForFunction(key => {
    const saved = JSON.parse(localStorage.getItem(key));
    const actual = window.expeditionPose();
    return ['x', 'z', 'yaw', 'pitch'].every(field => saved[field] === actual[field]);
  }, expeditionKey);
  const expected = await pose();
  await capture('continuity-before');
  await page.keyboard.press('KeyJ');
  await page.reload();
  await page.getByRole('button', { name: 'Continue the expedition' }).waitFor();
  const savedOnArrival = await stored();
  await capture('continuity-arrival');
  await page.reload();
  assert.equal(await stored(), savedOnArrival, 'Reloading arrival preserves the previous expedition');
  await enter('Continue the expedition');
  samePose(await pose(), expected);
  await capture('continuity-after');
  await page.keyboard.press('KeyJ');
  assert.deepEqual(await page.locator('#entries h3').allTextContents(), ['The Boatless Landing', 'The Leaning Stone']);
  await page.getByRole('button', { name: 'Return to overlook' }).click();
  await page.reload();
  await enter('Continue the expedition');
  samePose(await pose(), spawn);

  // Reload after a fresh view change exercises the departure-saving lifecycle.
  await page.mouse.move(440, 275);
  await page.mouse.down();
  await page.mouse.move(480, 285);
  await page.mouse.up();
  const beforeLeaving = await pose();
  await page.reload();
  await enter('Continue the expedition');
  samePose(await pose(), beforeLeaving);

  await page.reload();
  for (const value of ['{broken', JSON.stringify({ x: 0, z: 0, yaw: 0, pitch: 0 })]) {
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: expeditionKey, value });
    await page.reload();
    await enter('Enter the Reach');
    samePose(await pose(), spawn);
    await page.keyboard.press('KeyJ');
    assert.equal(await page.locator('#entries li').count(), 2);
    await page.reload();
  }

  const bridge = { x: 7, z: 12, yaw: Math.PI / 2, pitch: 0.04 };
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: expeditionKey, value: bridge });
  await page.reload();
  await enter('Continue the expedition');
  const onBridge = await pose();
  samePose(onBridge, bridge);
  assert.ok(Math.abs(onBridge.y - walkingHeight(bridge.x, bridge.z) - 1.67) < 1e-8);
  await capture('continuity-bridge');
  await page.close();

  const unavailable = await browser.newPage({ viewport: { width: 560, height: 430 }, reducedMotion: 'reduce' });
  unavailable.on('pageerror', error => errors.push(error.message));
  await unavailable.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Storage unavailable', 'SecurityError'); };
    Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError'); };
  });
  await unavailable.goto(url);
  await unavailable.getByRole('button', { name: 'Enter the Reach' }).click();
  await unavailable.mouse.move(280, 215);
  await unavailable.mouse.down();
  await unavailable.mouse.move(240, 215);
  await unavailable.mouse.up();
  await unavailable.keyboard.down('KeyW');
  await unavailable.getByRole('button', { name: /Examine .*Leaning Stone/ }).waitFor({ timeout: 20000 });
  await unavailable.keyboard.up('KeyW');
  await unavailable.keyboard.press('KeyE');
  await unavailable.keyboard.press('KeyJ');
  assert.deepEqual(await unavailable.locator('#entries h3').allTextContents(), ['The Leaning Stone']);
  await unavailable.close();
  assert.deepEqual(errors, []);
  console.log('Passed periodic save, arrival reload, pose and deck-height restoration, return, reload after turning, old journal, invalid saves, and unavailable storage.');
} finally {
  await browser?.close();
  await server.close();
}
