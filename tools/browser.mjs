import { accessSync, constants, statSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

function isExecutable(path) {
  try {
    accessSync(path, constants.X_OK);
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function findBrowser() {
  if (process.env.CHROMIUM_PATH) {
    const path = resolve(process.env.CHROMIUM_PATH);
    if (!isExecutable(path)) throw new Error(`CHROMIUM_PATH does not point to an executable file: ${path}`);
    return path;
  }

  const windows = process.platform === 'win32';
  const names = windows
    ? ['msedge.exe', 'chrome.exe', 'chromium.exe']
    : ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'microsoft-edge'];
  const pathCandidates = (process.env.PATH ?? '').split(delimiter).filter(Boolean)
    .flatMap(directory => names.map(name => resolve(directory.replace(/^"(.*)"$/, '$1'), name)));
  let candidates = [...pathCandidates, '/usr/bin/chromium'];
  if (windows) {
    const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
    candidates = [
      ...roots.map(root => join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
      ...roots.map(root => join(root, 'Google', 'Chrome', 'Application', 'chrome.exe')),
      ...pathCandidates,
    ];
  } else if (process.platform === 'darwin') {
    candidates = [...pathCandidates,
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ];
  }

  const path = candidates.find(isExecutable);
  if (!path) throw new Error('No Chromium-based browser found. Install Chromium, Chrome, or Edge, or set CHROMIUM_PATH to the browser executable.');
  return path;
}

export function launchBrowser() {
  return chromium.launch({
    executablePath: findBrowser(),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
}
