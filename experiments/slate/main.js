import * as THREE from 'three/webgpu';
import { attribute, color, mix, mx_noise_float, normalWorld, positionWorld, smoothstep, uniform, vec3 } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { cleavedSlate } from '../../src/slate-forms.js';

const view = document.querySelector('#view');
const status = document.querySelector('#status');
const form = document.querySelector('#controls');
const parameters = new URLSearchParams(location.search);
for (const input of form.querySelectorAll('input')) {
  if (parameters.get(input.name) === input.value) input.checked = true;
}

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  await renderer.init();
  view.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 75);
  const orbit = new OrbitControls(camera, renderer.domElement);
  camera.position.set(3.2, 1.98, 4.65);
  orbit.target.set(-0.02, 0.38, 0.11);
  orbit.minDistance = 2.45;
  orbit.maxDistance = 10;
  orbit.maxPolarAngle = Math.PI * 0.487;
  orbit.enablePan = false;
  orbit.update();
  orbit.saveState();

  const fill = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  const rim = new THREE.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 17 });
  key.shadow.normalBias = 0.016;
  key.shadow.bias = -0.00015;
  rim.position.set(3, 5, -4);
  scene.add(fill, key, key.target, rim);

  const evenWetness = uniform(0);
  const patchyWetness = uniform(0);
  const stone = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const grainPosition = positionWorld.mul(vec3(1.7, 7.8, 2.1));
  const broadPatches = mx_noise_float(positionWorld.mul(vec3(1.2, 2.8, 1.3)));
  const exposure = normalWorld.y.mul(0.26).add(0.24);
  const nearWater = smoothstep(0.09, 0.61, positionWorld.y).oneMinus().mul(0.32);
  const irregularWetness = smoothstep(0.27, 0.58, broadPatches.mul(0.32).add(exposure).add(nearWater));
  const wetness = mix(patchyWetness.mul(irregularWetness), 0.93, evenWetness);
  const grain = mx_noise_float(grainPosition).mul(0.12).add(1);
  stone.colorNode = attribute('color', 'vec3').mul(grain).mul(mix(1, 0.69, wetness));
  stone.roughnessNode = mix(0.87, 0.33, wetness);

  function solidColor(geometry, hex) {
    const data = new Float32Array(geometry.getAttribute('position').count * 3);
    const color = new THREE.Color(hex);
    for (let i = 0; i < data.length; i += 3) color.toArray(data, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
    return geometry;
  }

  function rock(group, geometry, x, y, z, scales, yaw = 0) {
    const mesh = new THREE.Mesh(geometry, stone);
    mesh.position.set(x, y, z);
    mesh.scale.set(...scales);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const forms = {
    primitive: new THREE.Group(),
    stacked: new THREE.Group(),
    cleaved: new THREE.Group(),
  };
  const primitive = solidColor(new THREE.IcosahedronGeometry(1, 0), '#677478');
  rock(forms.primitive, primitive, -0.24, 0.31, -0.13, [1.50, 0.87, 0.96], 0.22);
  rock(forms.primitive, primitive, 0.92, 0.08, 0.65, [0.58, 0.43, 0.45], 0.20);

  const colors = ['#58676a', '#687679', '#778387'];
  for (const [i, width] of [1.44, 1.22, 1.03].entries()) {
    const prism = solidColor(new THREE.CylinderGeometry(0.95, 1, 1, 8), colors[i]);
    rock(forms.stacked, prism, -0.23 - i * 0.11, 0.084 + i * 0.31, -0.13 - i * 0.09, [width, 0.33, width * 0.64], 0.15);
  }
  rock(forms.stacked, primitive, 0.92, 0.08, 0.65, [0.58, 0.43, 0.45], 0.20);

  rock(forms.cleaved, cleavedSlate(), -0.23, 0.02, -0.13, [1, 1, 1], 0.10);
  const fragment = cleavedSlate(true);
  rock(forms.cleaved, fragment, 0.91, -0.028, 0.63, [0.54, 0.37, 0.58], 0.24);
  rock(forms.cleaved, fragment, -1.32, -0.065, 0.64, [0.39, 0.22, 0.37], -0.12);
  scene.add(...Object.values(forms));

  const sediment = new THREE.MeshStandardNodeMaterial({ roughness: 0.97 });
  const sedimentNoise = mx_noise_float(positionWorld.mul(vec3(2.1, 1.5, 2.8)));
  const aroundSlate = positionWorld.xz.mul(vec3(0.62, 1.14, 1).xy).length();
  const soilMix = smoothstep(0.52, 2.18, aroundSlate.add(sedimentNoise.mul(0.36)));
  sediment.colorNode = mix(color('#656359'), color('#555b53'), soilMix)
    .mul(sedimentNoise.mul(0.10).add(1));
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    sediment,
  );
  bed.rotateX(-Math.PI / 2);
  bed.receiveShadow = true;
  scene.add(bed);
  for (const [x, z, width, yaw] of [[-1.48, 0.04, 0.12, 0.8], [-0.97, 0.92, 0.10, 1.3],
    [1.13, 0.37, 0.15, 0.4], [1.26, 0.88, 0.10, 0.2], [0.47, 1.21, 0.07, 1.0], [-1.10, 1.10, 0.05, 2.4]]) {
    rock(scene, fragment, x, -0.015, z, [width, width * 0.48, width * 0.78], yaw);
  }

  let pending = false;
  function scheduleRender() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      renderer.render(scene, camera);
    });
  }

  function selectConditions() {
    const conditions = new FormData(form);
    const shape = conditions.get('form');
    for (const [name, group] of Object.entries(forms)) group.visible = name === shape;
    const surface = conditions.get('surface');
    evenWetness.value = surface === 'uniform' ? 1 : 0;
    patchyWetness.value = surface === 'wet' ? 1 : 0;
    const overcast = conditions.get('light') === 'overcast';
    const air = overcast ? '#617782' : '#9d9f9b';
    scene.background = new THREE.Color(air);
    scene.fog = new THREE.Fog(air, 5.2, 17.5);
    fill.color.set(overcast ? '#bddef2' : '#d9e8ef');
    fill.groundColor.set(overcast ? '#63665f' : '#8b7662');
    fill.intensity = overcast ? 1.69 : 1.28;
    key.color.set(overcast ? '#bfd9eb' : '#ffe0b4');
    key.intensity = overcast ? 0.81 : 2.52;
    key.position.set(-3.8, overcast ? 6.3 : 3.45, overcast ? 3.1 : 2.1);
    rim.color.set(overcast ? '#a9cadc' : '#b9c9e6');
    rim.intensity = overcast ? 0.50 : 0.72;
    history.replaceState(null, '', `?${new URLSearchParams(conditions)}`);
    scheduleRender();
  }

  function resize() {
    camera.aspect = view.clientWidth / view.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(view.clientWidth, view.clientHeight, false);
    scheduleRender();
  }
  new ResizeObserver(resize).observe(view);
  orbit.addEventListener('change', scheduleRender);
  form.addEventListener('change', selectConditions);
  document.querySelector('#reset').addEventListener('click', () => orbit.reset());
  selectConditions();
  resize();
  renderer.render(scene, camera);
  status.hidden = true;
}

start().catch(error => {
  status.textContent = 'The slate study could not start. Try a browser with WebGL 2 support.';
  console.error(error);
});
