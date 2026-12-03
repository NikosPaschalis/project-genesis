import * as THREE from 'three';
import { buildPass, heightAt, stormParticles, trailX } from './landscape.js';
import { makeAtmosphere } from './atmosphere.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const view = document.querySelector('#view');
const status = document.querySelector('#status');
const controls = document.querySelector('#controls');
const walk = document.querySelector('#walk');
const passing = document.querySelector('#passing');
const still = new URLSearchParams(location.search).has('still');

const conditions = {
  sun: { ambient: 1.52, key: 3.20, density: 0.008, ground: 0.072, beam: 1.08, drops: 0, wet: 0.10,
    sky: '#88a3ad', zenith: '#526a83', fog: '#5b7c7f', light: '#ffe0a6', bounce: '#847755', fill: '#bfd4d7' },
  cloud: { ambient: 1.70, key: 0.60, density: 0.021, ground: 0.105, beam: 0.07, drops: 0, wet: 0.22,
    sky: '#95a6ac', zenith: '#677c8c', fog: '#738a8d', light: '#d3e2e8', bounce: '#6b7164', fill: '#c4d9e3' },
  rain: { ambient: 1.21, key: 0.34, density: 0.034, ground: 0.157, beam: 0.041, drops: 0.92, wet: 0.93,
    sky: '#72868a', zenith: '#495e6d', fog: '#5c777e', light: '#b6d5e0', bounce: '#5a6251', fill: '#b3d2e0' },
  moon: { ambient: 0.67, key: 1.72, density: 0.013, ground: 0.108, beam: 1.31, drops: 0, wet: 0.38,
    sky: '#263d55', zenith: '#111f38', fog: '#3e5a71', light: '#81bcff', bounce: '#47564b', fill: '#9ab9d3' },
};
for (const state of Object.values(conditions)) {
  for (const key of ['sky', 'zenith', 'fog', 'light', 'bounce', 'fill']) state[key] = new THREE.Color(state[key]);
}

function main() {
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.setAttribute('aria-label', 'Interactive first-person view of Rainbreak Pass');
  view.append(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(47, 1, 0.12, 160);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight();
  sun.position.set(24, 21, -32);
  sun.target.position.set(0, 0, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 0.1, far: 94, left: -38, right: 38, top: 38, bottom: -34 });
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.034;
  sun.shadow.radius = 1.8;
  const ambient = new THREE.HemisphereLight();
  scene.add(sun, sun.target, ambient);

  const wetness = { value: 0 };
  const wind = { value: new THREE.Vector2() };
  const pass = buildPass(scene, wetness, wind);
  const rain = stormParticles(scene);
  const atmosphere = makeAtmosphere(renderer, camera, sun, pass.lantern);
  const { uniforms } = atmosphere;
  const forward = new THREE.Vector3();
  const rotation = new THREE.Euler(0, 0, 0, 'YXZ');
  const skyLight = new THREE.Color();
  let yaw = 0;
  let pitch = 0;
  let drag = null;
  let route = Number(walk.value);
  let weather = 'sun';
  let timelineStart = null;
  let pending = true;
  let previous = 0;
  let lastDraw = 0;
  const keys = new Set();

  function applyWeather(a, b, t, seconds, remnant = 0) {
    ambient.intensity = lerp(a.ambient, b.ambient, t);
    ambient.color.copy(a.fill).lerp(b.fill, t);
    ambient.groundColor.copy(a.bounce).lerp(b.bounce, t);
    sun.intensity = lerp(a.key, b.key, t);
    sun.color.copy(a.light).lerp(b.light, t);
    pass.light.intensity = 9 + (1 - sun.intensity / conditions.sun.key) * 8 + Math.sin(seconds * 4.7) * 0.34;
    uniforms.horizon.value.copy(a.sky).lerp(b.sky, t);
    uniforms.zenith.value.copy(a.zenith).lerp(b.zenith, t);
    uniforms.mistColor.value.copy(a.fog).lerp(b.fog, t);
    skyLight.copy(a.light).lerp(b.light, t);
    uniforms.beamColor.value.copy(skyLight);
    uniforms.density.value = lerp(a.density, b.density, t);
    uniforms.groundFog.value = lerp(a.ground, b.ground, t);
    uniforms.scatter.value = lerp(a.beam, b.beam, t);
    uniforms.seconds.value = seconds;
    const drops = lerp(a.drops, b.drops, t);
    uniforms.storm.value = drops;
    rain.material.uniforms.seconds.value = seconds;
    rain.material.uniforms.amount.value = drops;
    rain.visible = drops > 0.03;
    wind.value.set(seconds, 0.24 + drops * 0.82);
    wetness.value = Math.max(lerp(a.wet, b.wet, t), remnant);
    pass.puddles.opacity = smoothstep(wetness.value, 0.40, 0.94) * 0.57;
    if (still) {
      view.dataset.rain = drops.toFixed(2);
      view.dataset.wetness = wetness.value.toFixed(2);
      view.dataset.sun = sun.intensity.toFixed(2);
    }
  }

  function frameWeather(elapsed, seconds) {
    if (timelineStart === null) {
      applyWeather(conditions[weather], conditions[weather], 0, seconds);
    } else if (elapsed < 5) {
      applyWeather(conditions.sun, conditions.cloud, smoothstep(elapsed, 0, 5), seconds);
    } else if (elapsed < 12) {
      applyWeather(conditions.cloud, conditions.rain, smoothstep(elapsed, 5, 10.5), seconds);
    } else if (elapsed < 19) {
      applyWeather(conditions.rain, conditions.sun, smoothstep(elapsed, 12, 19), seconds, 0.65);
    } else {
      applyWeather(conditions.sun, conditions.sun, 0, seconds, lerp(0.65, 0.10, smoothstep(elapsed, 19, 34)));
      if (elapsed > 34) {
        timelineStart = null;
        passing.setAttribute('aria-pressed', 'false');
      }
    }
  }

  function positionEye() {
    const z = lerp(14.05, -17.14, route / 100);
    const x = trailX(z);
    camera.position.set(x, heightAt(x, z) + 1.68, z);
    const forwardZ = z - 7.7;
    const forwardX = trailX(forwardZ);
    forward.set(forwardX - x, 0.34 + 0.44 * (heightAt(forwardX, forwardZ) - heightAt(x, z)), -7.7).normalize();
    rotation.set(pitch, yaw, 0);
    forward.applyEuler(rotation).add(camera.position);
    camera.lookAt(forward);
  }

  function draw(now) {
    const dt = Math.min((now - previous) / 1000, 0.075);
    previous = now;
    if (keys.size > 0) {
      const direction = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
      route = clamp(route + direction * dt * 6.7, 0, 100);
      walk.value = route;
      pending = true;
    }
    if ((pending || ((!still || timelineStart !== null) && now - lastDraw > 40)) && renderer.domElement.width > 0) {
      lastDraw = now;
      const seconds = still ? 7.5 : now / 1000;
      frameWeather(timelineStart === null ? 0 : (now - timelineStart) / 1000, seconds);
      positionEye();
      atmosphere.render(scene);
      status.hidden = true;
      pending = false;
    }
    requestAnimationFrame(draw);
  }

  function resize() {
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (width <= 0 || height <= 0) return;
    const scale = Math.min(Math.max(window.devicePixelRatio, 1), 1180 / width);
    renderer.setPixelRatio(scale);
    renderer.setSize(width, height, false);
    atmosphere.resize(renderer.domElement.width, renderer.domElement.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    pending = true;
  }

  controls.addEventListener('change', event => {
    if (event.target.name === 'weather') {
      weather = event.target.value;
      timelineStart = null;
      passing.setAttribute('aria-pressed', 'false');
    }
    uniforms.local.value = controls.elements.fog.value === 'local';
    pending = true;
  });
  passing.addEventListener('click', () => {
    timelineStart = timelineStart === null ? performance.now() : null;
    weather = 'sun';
    controls.elements.weather.value = 'sun';
    passing.setAttribute('aria-pressed', String(timelineStart !== null));
    pending = true;
  });
  walk.addEventListener('input', () => { route = Number(walk.value); pending = true; });
  for (const button of controls.querySelectorAll('[data-stop]')) {
    button.addEventListener('click', () => {
      route = Number(button.dataset.stop);
      walk.value = route;
      yaw = 0;
      pitch = 0;
      pending = true;
    });
  }
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', event => {
    drag = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return;
    yaw = clamp(yaw - (event.clientX - drag.x) * 0.004, -1.35, 1.35);
    pitch = clamp(pitch - (event.clientY - drag.y) * 0.004, -0.52, 0.65);
    drag = { x: event.clientX, y: event.clientY };
    pending = true;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  window.addEventListener('keydown', event => {
    if (!event.altKey && !event.ctrlKey && !event.metaKey && ['KeyW', 'KeyS'].includes(event.code)) keys.add(event.code);
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  new ResizeObserver(resize).observe(view);
  resize();
  requestAnimationFrame(draw);
}

try {
  main();
} catch (error) {
  status.textContent = 'The scene could not start. Try enabling WebGL 2.';
  console.error(error);
}
