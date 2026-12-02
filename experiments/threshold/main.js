import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { buildRain, buildShore, shoreHeight } from './scene.js';

const view = document.querySelector('#view');
const status = document.querySelector('#status');
const controls = document.querySelector('#controls');
const walk = controls.elements.walk;
const parameters = new URLSearchParams(location.search);
const still = parameters.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const keys = new Set();
const clamp = THREE.MathUtils.clamp;

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  await renderer.init();
  view.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(51, 1, 0.09, 140);
  const fill = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 33 });
  key.shadow.normalBias = 0.04;
  key.shadow.bias = -0.00015;
  key.shadow.autoUpdate = false;
  key.target.position.set(0, 0, -3);
  scene.add(fill, key, key.target);

  const time = uniform(1.87);
  const wet = uniform(1);
  const rain = uniform(1);
  const horizonColor = uniform(new THREE.Color());
  const keyDirection = uniform(new THREE.Vector3());
  const overcast = uniform(1);
  const chooseWaterStudy = buildShore(scene, time, wet, rain, [horizonColor, keyDirection, overcast]);
  const updateRain = buildRain(scene);
  let distance = 0;
  let last = 0;
  let dirty = true;

  function chooseConditions() {
    const cloudy = controls.elements.overcast.checked;
    wet.value = Number(controls.elements.wet.checked);
    rain.value = Number(controls.elements.rain.checked);
    const horizon = cloudy ? '#82969b' : '#afa994';
    overcast.value = Number(cloudy);
    horizonColor.value.set(horizon);
    scene.background = new THREE.Color(horizon);
    scene.fog = new THREE.FogExp2(horizon, cloudy ? 0.035 : 0.018);
    fill.color.set(cloudy ? '#accad4' : '#d4e4de');
    fill.groundColor.set(cloudy ? '#696962' : '#847256');
    fill.intensity = cloudy ? 1.37 : 1.81;
    key.color.set(cloudy ? '#bdd4da' : '#ffe3b5');
    key.intensity = cloudy ? 1.10 : 2.85;
    if (cloudy) key.position.set(-5.3, 8.7, -8.7);
    else key.position.set(-3.4, 2.7, -12);
    keyDirection.value.subVectors(key.position, key.target.position).normalize();
    key.shadow.needsUpdate = true;
    chooseWaterStudy(controls.elements.water.value, controls.elements.marker.checked);
    dirty = true;
  }

  function resize() {
    camera.aspect = view.clientWidth / view.clientHeight;
    camera.fov = camera.aspect < 0.95 ? 63 : 51;
    camera.updateProjectionMatrix();
    renderer.setSize(view.clientWidth, view.clientHeight, false);
    dirty = true;
  }

  function draw(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    const direction = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    if (direction) {
      distance = clamp(distance + direction * dt * 30, 0, 100);
      walk.value = Math.round(distance);
    }
    if (!dirty && !direction && still) return;
    dirty = false;
    const z = THREE.MathUtils.lerp(2.63, -3.89, distance / 100);
    const x = 0.18 * Math.sin(distance * 0.0314);
    const low = controls.elements.low.checked;
    const y = shoreHeight(x, z) + (low ? 0.61 : 1.59);
    camera.position.set(x, y, z);
    const dip = low ? 0.32 + distance * 0.004 : 1.21 + distance * 0.013;
    camera.lookAt(x + (distance / 100) ** 2 * 4.2, y - dip, z - 10);
    if (!still) time.value += dt;
    updateRain(time.value, !!rain.value);
    renderer.render(scene, camera);
  }

  walk.addEventListener('input', () => {
    distance = Number(walk.value);
    dirty = true;
  });
  controls.addEventListener('change', chooseConditions);
  document.querySelector('#reset').addEventListener('click', () => {
    distance = 0;
    walk.value = 0;
    dirty = true;
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyW' || event.code === 'KeyS') keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  new ResizeObserver(resize).observe(view);
  chooseConditions();
  resize();
  draw(0);
  status.hidden = true;
  await renderer.setAnimationLoop(draw);
}

start().catch(error => {
  status.textContent = 'The shoreline study could not start. Try a browser with WebGL 2 support.';
  console.error(error);
});
