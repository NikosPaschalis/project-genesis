import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchBrowser } from './browser.mjs';

const [source, output, routeName, mode, study, startHour, weatherSeed] = process.argv.slice(2);
if (!source || !output) throw new Error('Usage: node tools/capture-views.mjs <checkout> <output directory> [east|sight|grove|workshop|crossing|art|water|weather|compact] [stats|frames] [art study] [start hour] [seed]');
const eastViews = [
  { name: 'crown-descent', x: 35.5, z: -42, yaw: 2.86, pitch: -0.14 },
  { name: 'reed-bend', x: 25, z: -24, yaw: 2.86, pitch: -0.12 },
  { name: 'measure-approach', x: 24, z: -13.2, yaw: -1.97, pitch: 0.09 },
  { name: 'measure-aisle', x: 32, z: -10.2, yaw: -1.56, pitch: 0.08 },
  { name: 'crossing-west', x: -15, z: 13, yaw: -1.60, pitch: -0.10 },
  { name: 'southern-lookback', x: 26, z: 11, yaw: 0.31, pitch: -0.10 },
];
const sightViews = [
  { name: 'joined', x: 44.7, z: -10.2, yaw: Math.PI / 2, pitch: 0.041 },
  { name: 'separated', x: 44.7, z: -11.35, yaw: 1.49, pitch: 0.041 },
];
const groveViews = [
  { name: 'overlook', x: -18, z: 34, yaw: -0.17, pitch: -0.07 },
  { name: 'woodland', x: -20, z: 36.0, yaw: 1.01, pitch: 0.09 },
  { name: 'canopy', x: -18.4, z: 30, yaw: -0.57, pitch: 0.18 },
  { name: 'hamlet', x: -18.2, z: 17.4, yaw: 1.18, pitch: -0.015 },
  { name: 'lane', x: -20.6, z: 11.6, yaw: 0.76, pitch: -0.01 },
  { name: 'workshop', x: -22.85, z: 15.96, yaw: 1.10, pitch: -0.15 },
  { name: 'crossing', x: -15, z: 13, yaw: -1.79, pitch: -0.09, time: 45 },
  { name: 'crossing-mist', x: -15, z: 13, yaw: -1.79, pitch: -0.09, time: 15 },
];
const workshopViews = [
  { name: 'workbench', x: -23.67, z: 15.26, yaw: 0.71, pitch: -0.43 },
  { name: 'doorway', x: -20.95, z: 17.73, yaw: 0.82, pitch: -0.10 },
];
const crossingViews = [
  { name: 'trail-fork', x: -19.9, z: 20.2, yaw: -0.47, pitch: -0.11 },
  { name: 'turn-to-crossing', x: -15.9, z: 15.8, yaw: -1.02, pitch: -0.13 },
  { name: 'return-from-deck', x: -8, z: 12, yaw: 1.7, pitch: -0.13 },
  { name: 'waymark-detail', x: -16.75, z: 12.5, yaw: -0.58, pitch: -0.1 },
];
const artViews = [
  { ...groveViews[0], time: 45 },
  { ...crossingViews[0], time: 45 },
  { ...crossingViews[1], time: 45 },
  { ...crossingViews[1], name: 'overcast-crossing', time: 15 },
  { ...crossingViews[2], time: 45 },
];
const waterViews = [
  { ...crossingViews[1], time: 45 },
  { name: 'west-shallows', x: -11.2, z: 14.2, yaw: -1.68, pitch: -0.54, time: 45 },
  { name: 'west-shallows-mist', x: -11.2, z: 14.2, yaw: -1.68, pitch: -0.54, time: 15 },
  { name: 'bridge-channel', x: 3.2, z: 12, yaw: -0.12, pitch: -0.29, time: 45 },
  { name: 'east-shallows', x: 16.8, z: -39, yaw: 1.38, pitch: -0.43, time: 45 },
];
const doorway = { x: -21.8, z: 16.8, yaw: 0.85, pitch: -0.06 };
const weatherViews = [
  { ...groveViews[0], time: 6 },
  { name: 'descent', x: -17.5, z: 29, yaw: 0.13, pitch: -0.13, time: 6 },
  { name: 'doorway-sun', ...doorway, time: 6 },
  { name: 'doorway-rain', ...doorway, time: 50 },
  { name: 'doorway-wet-sun', ...doorway, time: 78 },
  { name: 'under-roof', x: -23.54, z: 15.29, yaw: 0.85 - Math.PI, pitch: -0.07, time: 50 },
  { ...groveViews[6], time: 50 },
];
const sheltered = { x: -23.54, z: 15.29, yaw: 0.85 - Math.PI, pitch: -0.07 };
const compactViews = [
  { ...groveViews[0], time: 6 },
  { name: 'descent', x: -17.5, z: 29, yaw: 0.13, pitch: -0.13, time: 6 },
  { name: 'trail-lookback', x: -17.5, z: 25.3, yaw: Math.PI, pitch: -0.05, time: 6 },
  { name: 'workshop-arrival', ...groveViews[3], time: 6 },
  { name: 'day-rain', ...sheltered, time: 49 },
  { name: 'dusk-rain', ...sheltered, time: 88 },
  { name: 'night-rain', ...sheltered, time: 113 },
  { name: 'night-wet', ...sheltered, time: 151 },
  { name: 'moonlight', ...sheltered, time: 190 },
  { ...groveViews[6], time: 49 },
];
const viewGroups = { east: eastViews, sight: sightViews, grove: groveViews, workshop: workshopViews, crossing: crossingViews, art: artViews, water: waterViews, weather: weatherViews, compact: compactViews };
const views = viewGroups[routeName] ?? [
  { name: 'fork', x: -21.2, z: -27.8, yaw: 0.37, pitch: -0.12 },
  { name: 'approach', x: -25.7, z: -39.0, yaw: 0.12, pitch: -0.11 },
  { name: 'return-view', x: -24.5, z: -46.0, yaw: -2.05, pitch: -0.10 },
];

await mkdir(output, { recursive: true });
const root = resolve(source);
const server = await createServer({
  root,
  server: {
    host: '127.0.0.1', port: 0,
    fs: { allow: [root, fileURLToPath(new URL('../node_modules', import.meta.url))] },
  },
  logLevel: 'error',
});
let browser;

try {
  await server.listen();
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 880, height: 550 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.route(url => url.pathname === '/src/main.js', async route => {
    const response = await route.fetch();
    // Fixed viewpoints support visual comparison. The shipped client has no camera test API.
    const capture = `window.captureView = ({ x, z, yaw: heading, pitch: tilt, time }) => {
      camera.position.set(x, (typeof walkingHeight === 'function' ? walkingHeight(x, z) : ground(x, z)) + 1.67, z);
      yaw = heading;
      pitch = tilt;
      if (typeof time === 'number') elapsed = time;
      document.getElementById('message').textContent = '';
    };
    window.captureStats = () => {
      const { calls, triangles } = renderer.info.render;
      return { calls, triangles };
    };`;
    await route.fulfill({ response, body: (await response.text()) + '\n' + capture });
  });
  const { port } = server.httpServer.address();
  const url = new URL(`http://127.0.0.1:${port}`);
  if (study) url.searchParams.set('art', study);
  if (startHour) url.searchParams.set('time', startHour);
  url.searchParams.set('seed', weatherSeed ?? '378');
  await page.goto(url.href, { waitUntil: 'networkidle' });
  const enter = page.getByRole('button', { name: 'Enter the Reach' });
  if (!(await enter.isVisible()) && errors.length) throw new Error(errors.join('\n'));
  await enter.click();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const stats = {};
  for (const view of views) {
    await page.evaluate(pose => window.captureView(pose), view);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    stats[view.name] = await page.evaluate(() => window.captureStats());
    if (mode !== 'stats') await page.screenshot({ path: join(output, `${view.name}.png`) });
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(join(output, 'renderer.json'), JSON.stringify(stats, null, 2) + '\n');
  console.log(`Measured ${views.length} fixed views from ${source}`);
} finally {
  await browser?.close();
  await server.close();
}
