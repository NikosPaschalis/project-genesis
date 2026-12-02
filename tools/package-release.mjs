import { execFileSync } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const output = process.argv[2];
if (!output) throw new Error('Usage: npm run release -- <output directory>');

const root = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const archiveName = `the-quiet-reach-${version}.zip`;
const outputDirectory = resolve(output);
await mkdir(outputDirectory, { recursive: true });
const stage = await mkdtemp(join(outputDirectory, '.genesis-release-'));

try {
  const notices = join(stage, 'third-party');
  await mkdir(notices);
  await cp(join(root, 'dist'), join(stage, 'dist'), { recursive: true });
  await copyFile(join(root, 'tools', 'serve-release.mjs'), join(stage, 'serve.mjs'));
  for (const [dependency, notice] of [
    ['three', 'three.txt'],
    ['@fontsource/dm-sans', 'dm-sans.txt'],
    ['@fontsource/instrument-serif', 'instrument-serif.txt'],
  ]) {
    await copyFile(join(root, 'node_modules', dependency, 'LICENSE'), join(notices, notice));
  }
  await writeFile(join(stage, 'PLAY.txt'), `THE QUIET REACH
Project Genesis · Expedition ${version}

Extract the archive and open a terminal in the extracted directory. With Node.js 22.12+ installed, run:

  node serve.mjs

Open http://127.0.0.1:4173/ in a browser with WebGL 2.
Press Ctrl+C in the terminal to stop the server. No dependency installation is needed.
To choose another port, run "node serve.mjs 4174".

WASD to walk. Drag to look, or use Left/Right to turn and Page Up/Down to look vertically.
Hold Shift to run. Face a nearby trace and press E to examine it.
Press J for the field journal and Esc to dismiss an observation or close the journal.
On touch screens, drag to look, hold a directional button to move, and tap Examine.

Sound is optional. Journal entries, position and viewing direction stay in your browser profile when storage is available.
Choose Continue the expedition to resume. Return to overlook resets your position while keeping observations.
Use the same browser profile, address and port to keep access to your saves.
Some scenery can still be walked through.
`);
  const contents = ['PLAY.txt', 'serve.mjs', 'dist', 'third-party'];
  if (process.platform === 'win32') {
    execFileSync('tar.exe', ['-a', '-cf', archiveName, ...contents], { cwd: stage, stdio: 'inherit' });
    execFileSync('tar.exe', ['-tf', archiveName], { cwd: stage, stdio: 'pipe' });
  } else {
    execFileSync('zip', ['-qr', archiveName, ...contents], { cwd: stage, stdio: 'inherit' });
    execFileSync('unzip', ['-tq', archiveName], { cwd: stage, stdio: 'inherit' });
  }
  const archive = join(outputDirectory, archiveName);
  await rename(join(stage, archiveName), archive);
  console.log(archive);
} finally {
  await rm(stage, { recursive: true, force: true });
}
