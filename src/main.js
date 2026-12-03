import * as THREE from 'three';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './style.css';
import { ambience } from './ambience.js';
import { bounds, canWalk, discoveries, ground, spawn, walkingHeight, waterTooDeep } from './geography.js';
import { journalEvidence } from './field-journal.js';
import { expeditionKey, readExpedition } from './expedition.js';
import { findObservation } from './observations.js';
import { landscape } from './landscape.js';
import { readArtStudy } from './art-study.js';
import { makeReachAtmosphere } from './reach-atmosphere.js';
import { readReachWeather } from './reach-weather.js';

const get = (id) => document.getElementById(id);
const canvas = get('world');
const journal = get('journal');
const inspect = get('inspect');
const inspectLabel = inspect.querySelector('span');
const reticle = document.querySelector('.reticle');
const fieldNote = get('field-note');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(57, 1, 0.12, 550);
const keys = new Set();
const boundKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyJ', 'Escape']);
const storageKey = 'genesis:quiet-reach:journal:1';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
let renderer, animate, atmosphere, drag, near, noteSite, noticeTimer, playAudio;
let exploring = false;
let soundOn = false;
let yaw = spawn.yaw;
let pitch = spawn.pitch;
let lastFrame = 0;
let elapsed = 0;
let footsteps = 0;
let tideWarningShown = false;
let savedExpedition;
let lastSavedExpedition;
let lastSaveTime = 0;

try {
  savedExpedition = readExpedition(localStorage.getItem(expeditionKey));
} catch {
  // Exploring remains available when browser storage is disabled.
}
if (savedExpedition) get('enter').querySelector('span').textContent = 'Continue the expedition';

const found = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  for (const id of Array.isArray(saved) ? saved : []) {
    if (discoveries.some((site) => site.id === id)) found.add(id);
  }
} catch {
  // The current expedition still works when browser storage is unavailable.
}

function placeCamera(pose) {
  yaw = pose.yaw;
  pitch = pose.pitch;
  camera.position.set(pose.x, walkingHeight(pose.x, pose.z) + 1.67, pose.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}

function saveExpedition() {
  if (!exploring) return;
  const serialized = JSON.stringify({ x: camera.position.x, z: camera.position.z, yaw, pitch });
  if (serialized === lastSavedExpedition) return;
  try {
    localStorage.setItem(expeditionKey, serialized);
    lastSavedExpedition = serialized;
  } catch {
    // Movement and field observations remain available for this visit.
  }
}

function resize() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  camera.aspect = width / height;
  camera.fov = camera.aspect < 0.8 ? 70 : 57;
  camera.updateProjectionMatrix();
  if (atmosphere) renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, 1536 / width, 1050 / height));
  renderer.setSize(width, height, false);
  atmosphere?.resize(canvas.width, canvas.height);
}

function announce(message) {
  clearTimeout(noticeTimer);
  get('message').textContent = message;
  noticeTimer = setTimeout(() => { get('message').textContent = ''; }, 3400);
}

function renderJournal() {
  get('journal-summary').textContent = found.size
    ? `${found.size} field observation${found.size === 1 ? '' : 's'} recorded.`
    : 'Your observations will be recorded here as you examine sites across the Reach.';
  const { entries, comparisons } = journalEvidence(found);
  const list = get('entries');
  list.replaceChildren();
  for (const { name, note } of entries) {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    const text = document.createElement('p');
    title.textContent = name;
    text.textContent = note;
    item.append(title, text);
    list.append(item);
  }
  const margin = get('journal-margin');
  const connections = get('journal-comparisons');
  margin.hidden = comparisons.length === 0;
  connections.replaceChildren();
  for (const { sites, question } of comparisons) {
    const item = document.createElement('li');
    const reference = document.createElement('h4');
    const text = document.createElement('p');
    reference.textContent = sites.map(site => site.name).join(' / ');
    text.textContent = question;
    item.append(reference, text);
    connections.append(item);
  }
}

function dismissNote() {
  noteSite = undefined;
  fieldNote.hidden = true;
}

function openJournal() {
  saveExpedition();
  dismissNote();
  keys.clear();
  drag = undefined;
  renderJournal();
  journal.showModal();
}

function examine() {
  if (!exploring || journal.open || !near || near === noteSite) return;
  saveExpedition();
  found.add(near.id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...found]));
  } catch {
    // Entries remain available in memory for this visit.
  }
  noteSite = near;
  fieldNote.hidden = false;
  get('note-title').textContent = near.name;
  get('note-copy').textContent = near.note;
  canvas.focus({ preventScroll: true });
}

function tiltView(delta) {
  pitch = THREE.MathUtils.clamp(pitch + delta, -1.12, 1.04);
}

function move(dt) {
  const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * 1.6 * dt;
  tiltView((Number(keys.has('PageUp')) - Number(keys.has('PageDown'))) * 1.38 * dt);
  const { position } = camera;
  let moved = false;
  if (forward || side) {
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
    // Bound each collision check while allowing a slow render frame to catch up.
    const steps = Math.max(1, Math.ceil(dt / 0.04));
    const speed = (running ? 11.5 : 4.65) * dt / (steps * Math.hypot(forward, side));
    const stepX = (side * Math.cos(yaw) - forward * Math.sin(yaw)) * speed;
    const stepZ = -(side * Math.sin(yaw) + forward * Math.cos(yaw)) * speed;
    for (let step = 0; step < steps; step++) {
      const x = THREE.MathUtils.clamp(position.x + stepX, bounds.minX, bounds.maxX);
      const z = THREE.MathUtils.clamp(position.z + stepZ, bounds.minZ, bounds.maxZ);
      if (canWalk(x, z)) {
        moved ||= x !== position.x || z !== position.z;
        position.x = x;
        position.z = z;
      } else {
        if (canWalk(x, position.z) && x !== position.x) { position.x = x; moved = true; }
        if (canWalk(position.x, z) && z !== position.z) { position.z = z; moved = true; }
        if (!tideWarningShown && waterTooDeep(x, z)) {
          tideWarningShown = true;
          announce('The water is too deep here. Follow the shore around the basin.');
        }
      }
    }
  }
  if (moved) footsteps += dt * 10;
  const bob = moved && !reduceMotion ? Math.sin(footsteps) * 0.035 : 0;
  const height = walkingHeight(position.x, position.z) + 1.67;
  position.y = THREE.MathUtils.damp(position.y, height + bob, 12, dt);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');

  if (noteSite && Math.hypot(noteSite.x - position.x, noteSite.z - position.z) > 8) dismissNote();
  const target = findObservation(position, yaw, pitch, camera.fov);
  if (target !== near) {
    near = target;
    if (near) inspectLabel.textContent = `Examine ${near.name}`;
  }
  const examining = Boolean(near && near !== noteSite);
  inspect.hidden = !examining;
  reticle.classList.toggle('examining', examining);
  const bearing = Math.round(-yaw / (Math.PI / 4));
  const index = ((bearing % compass.length) + compass.length) % compass.length;
  get('heading-left').textContent = compass[(index + compass.length - 1) % compass.length];
  get('heading').textContent = compass[index];
  get('heading-right').textContent = compass[(index + 1) % compass.length];
  let region = 'The Quiet Reach';
  if (position.z < 2) region = 'Stillwater Basin';
  if (position.x < -21 && position.x > -34 && position.z > 2 && position.z < 19) region = 'Bridgekeepers’ Row';
  if (position.x > 18 && position.z < -39) region = 'The Crown Bank';
  if (position.x > 18 && position.z >= -39 && position.z < 15) region = 'The Reed Stair';
  get('region').textContent = region;
}

function draw(now) {
  const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.16) : 0;
  lastFrame = now;
  if (exploring && !journal.open) move(dt);
  if (exploring && now - lastSaveTime >= 2000) {
    saveExpedition();
    lastSaveTime = now;
  }
  if (!reduceMotion && !journal.open) elapsed += dt;
  if (!exploring) {
    const openingYaw = camera.aspect < 0.8 ? -0.39 : spawn.yaw;
    camera.rotation.set(spawn.pitch, openingYaw, 0, 'YXZ');
  }
  animate(elapsed, camera.position);
  if (soundOn) playAudio.listen(camera.position.x, camera.position.z, yaw);
  if (atmosphere) atmosphere.render();
  else renderer.render(scene, camera);
}

try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  // The grove and cottages are static, so their sun shadow map can be reused.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const stage = landscape(scene, () => { renderer.shadowMap.needsUpdate = true; },
    readArtStudy(location.search), readReachWeather(location.search));
  animate = stage.update;
  if (stage.weather) {
    renderer.info.autoReset = false;
    atmosphere = makeReachAtmosphere(renderer, scene, camera, stage);
  }
  placeCamera(spawn);
  resize();
  renderer.setAnimationLoop(draw);
  window.addEventListener('resize', resize);
} catch (error) {
  console.error('The world failed to initialize', error);
  get('arrival').hidden = true;
  get('fallback').hidden = false;
}

get('enter').addEventListener('click', () => {
  exploring = true;
  placeCamera(savedExpedition || spawn);
  saveExpedition();
  get('experience').classList.add('exploring');
  get('arrival').hidden = true;
  get('field-hud').hidden = false;
  get('journal-button').hidden = false;
  canvas.tabIndex = 0;
  canvas.focus({ preventScroll: true });
  const touch = matchMedia('(pointer: coarse)').matches;
  announce(touch ? 'Hold the arrows to walk. Drag to look at nearby traces.' : 'Drag to look, or use Left/Right and Page Up/Down.');
});

get('journal-button').addEventListener('click', openJournal);
get('close-journal').addEventListener('click', () => journal.close());
get('return').addEventListener('click', () => {
  placeCamera(spawn);
  saveExpedition();
  near = undefined;
  tideWarningShown = false;
  journal.close();
  announce('Returned to the overlook.');
});
journal.addEventListener('close', () => canvas.focus({ preventScroll: true }));
inspect.addEventListener('click', examine);
get('dismiss-note').addEventListener('click', () => {
  dismissNote();
  canvas.focus({ preventScroll: true });
});
get('sound').addEventListener('click', async () => {
  const button = get('sound');
  button.disabled = true;
  try {
    playAudio ??= ambience();
    playAudio.listen(camera.position.x, camera.position.z, yaw);
    await playAudio.enable(!soundOn);
    soundOn = !soundOn;
    button.setAttribute('aria-pressed', String(soundOn));
    button.setAttribute('aria-label', soundOn ? 'Mute ambient sound' : 'Enable ambient sound');
    button.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
  } catch {
    announce('Ambient sound is unavailable in this browser.');
  } finally {
    button.disabled = false;
  }
});

window.addEventListener('keydown', (event) => {
  if (!exploring || journal.open || !boundKeys.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  keys.add(event.code);
  if (event.repeat) return;
  if (event.code === 'KeyE') examine();
  if (event.code === 'KeyJ') openJournal();
  if (event.code === 'Escape') dismissNote();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  saveExpedition();
  keys.clear();
  drag = undefined;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveExpedition();
    keys.clear();
    drag = undefined;
  }
  lastFrame = 0;
});
window.addEventListener('pagehide', saveExpedition);
canvas.addEventListener('pointerdown', (event) => {
  if (!exploring || event.button !== 0 || drag) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  yaw -= (event.clientX - drag.x) * 0.0042;
  tiltView(-(event.clientY - drag.y) * 0.0042);
  drag.x = event.clientX;
  drag.y = event.clientY;
});
canvas.addEventListener('lostpointercapture', (event) => {
  if (drag?.id === event.pointerId) drag = undefined;
});
for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', (event) => {
    button.setPointerCapture(event.pointerId);
    keys.add(button.dataset.key);
  });
  button.addEventListener('lostpointercapture', () => keys.delete(button.dataset.key));
}

renderJournal();
