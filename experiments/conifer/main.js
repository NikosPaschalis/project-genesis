import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { cleavedSlate } from '../../src/slate-forms.js';
import { coniferGeometry } from '../../src/conifer-forms.js';
import { makeBoughMap } from '../../src/bough-map.js';

const view = document.querySelector('#view');
const status = document.querySelector('#status');
const controls = document.querySelector('#controls');
const silhouette = new URLSearchParams(location.search).has('silhouette');

function init() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = !silhouette;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  view.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enablePan = false;
  orbit.maxPolarAngle = Math.PI * 0.51;
  orbit.minDistance = 2.4;
  orbit.maxDistance = 29;

  const ambient = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, far: 34 });
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.00015;
  key.target.position.y = 3.5;
  scene.add(ambient, key, key.target);

  const specimens = coniferGeometry();
  const groupedGeometry = coniferGeometry(45, true);
  const ink = '#182123';
  const wood = silhouette ? new THREE.MeshBasicMaterial({ color: ink })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 });
  const foliage = silhouette ? new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const map = makeBoughMap();
  const cutout = { map, alphaTest: 0.40, side: THREE.DoubleSide };
  const cards = silhouette ? new THREE.MeshBasicMaterial({ ...cutout, color: ink })
    : new THREE.MeshStandardMaterial({
      ...cutout, roughness: 0.91, emissive: '#d3e6bd', emissiveMap: map, emissiveIntensity: 0.24,
    });
  function part(geometry, material, parent = scene) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const skeleton = part(specimens.wood, wood);
  const sprays = {
    needles: part(specimens.needles, foliage),
    ribbons: part(specimens.ribbons, foliage),
    cards: part(specimens.cards, cards),
  };
  const grouped = new THREE.Group();
  part(groupedGeometry.wood, wood, grouped);
  part(groupedGeometry.cards, cards, grouped);
  scene.add(grouped);
  const tiers = new THREE.Group();
  const tierWood = new THREE.MeshStandardMaterial({ color: '#655647' });
  const tierLeaf = new THREE.MeshStandardMaterial({ color: '#486a53', flatShading: true });
  part(new THREE.CylinderGeometry(0.13, 0.3, 5, 6), tierWood, tiers).position.y = 2.44;
  const tier = new THREE.ConeGeometry(1, 1, 7);
  for (const [index, [y, radius, height]] of [[2.3, 2.52, 4], [3.7, 2.06, 3.8],
    [5.1, 1.50, 3.15], [6.45, 0.98, 3.2]].entries()) {
    const crown = part(tier, tierLeaf, tiers);
    crown.position.set(index * 0.14, y, 0);
    crown.scale.set(radius, height, radius * 0.92);
    crown.rotation.y = index * 0.84;
  }
  scene.add(tiers);
  const context = new THREE.Group();
  for (const [x, z, scale, facing] of [[3.5, -4.1, 0.79, 2.00], [-6.4, -7.5, 1.15, -1.02],
    [6.8, -13.9, 1.2, 1.52], [-3.9, -17.8, 0.92, 0.72], [3.4, -22.2, 0.94, -0.75],
    [-7.7, -27.6, 1.29, -1.52], [1.6, -34.5, 0.95, 1.17], [7.4, -34.2, 1.16, 0.29]]) {
    const neighbor = grouped.clone();
    neighbor.position.set(x, -0.20, z);
    neighbor.scale.set(scale * 0.92, scale, scale);
    neighbor.rotation.y = facing;
    context.add(neighbor);
  }
  scene.add(context);

  const soilGeometry = new THREE.PlaneGeometry(90, 90, 100, 100);
  soilGeometry.rotateX(-Math.PI / 2);
  const soilPosition = soilGeometry.getAttribute('position');
  const soilColors = [];
  const pathColors = [];
  const dust = new THREE.Color('#6e6b56');
  const earth = new THREE.Color('#454c41');
  const tread = new THREE.Color('#a38f70');
  for (let i = 0; i < soilPosition.count; i++) {
    const x = soilPosition.getX(i);
    const z = soilPosition.getZ(i);
    const distance = Math.hypot(x, z);
    const relief = Math.sin(x * 0.43 + z * 0.31) * Math.cos(z * 0.37);
    soilPosition.setY(i, -0.06 + THREE.MathUtils.smoothstep(distance, 1.05, 8) * relief * 0.25);
    const shade = earth.clone().lerp(dust, THREE.MathUtils.clamp(0.49 + relief * 0.23 + Math.sin(i * 2.32) * 0.10, 0, 1));
    soilColors.push(shade.r, shade.g, shade.b);
    const path = 1 - THREE.MathUtils.smoothstep(Math.abs(x - 0.65 * Math.sin(z * 0.17)), 0.54, 2.28);
    shade.lerp(tread, path * 0.86);
    pathColors.push(shade.r, shade.g, shade.b);
  }
  const groundColors = new THREE.Float32BufferAttribute(soilColors, 3);
  const trailColors = new THREE.Float32BufferAttribute(pathColors, 3);
  soilGeometry.setAttribute('color', groundColors);
  soilGeometry.computeVertexNormals();
  const soil = new THREE.Mesh(soilGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  soil.receiveShadow = true;
  soil.visible = !silhouette;
  scene.add(soil);
  const rubble = cleavedSlate(true);
  const contacts = new THREE.Group();
  scene.add(contacts);
  for (const [x, z, s, direction] of [[-1.42, 0.44, 0.42, 0.35], [0.59, 0.76, 0.29, -0.7],
    [-1.12, -0.61, 0.23, -0.3], [1.32, -0.48, 0.37, 0.66]]) {
    const fragment = part(rubble, wood, contacts);
    fragment.position.set(x, -0.08, z);
    fragment.scale.set(s, s * 0.59, s * 0.76);
    fragment.rotation.y = direction;
    fragment.visible = !silhouette;
  }

  let framing = 'whole';
  let pending = false;
  function renderSoon() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      renderer.render(scene, camera);
    });
  }
  function applyConditions() {
    const selection = new FormData(controls);
    const form = selection.get('form');
    tiers.visible = form === 'tiers';
    skeleton.visible = form !== 'tiers' && form !== 'grouped';
    grouped.visible = form === 'grouped';
    for (const [name, spray] of Object.entries(sprays)) spray.visible = name === form;
    const cloudy = selection.get('light') === 'cloud';
    const sky = silhouette ? '#ece8df' : cloudy ? '#a4b9be' : '#a9b5b1';
    scene.background = new THREE.Color(sky);
    scene.fog = framing === 'path' ? new THREE.FogExp2(sky, cloudy ? 0.073 : 0.044) : new THREE.Fog(sky, 28, 67);
    ambient.color.set(cloudy ? '#c7e4ea' : '#bbd7e5');
    ambient.groundColor.set(cloudy ? '#7a8070' : '#8b7662');
    ambient.intensity = cloudy ? 1.69 : 1.28;
    key.color.set(cloudy ? '#d5e8ec' : '#ffe1a9');
    key.intensity = cloudy ? 0.78 : 2.71;
    key.position.set(-5.4, 8.2, cloudy ? 1.8 : 4.1);
    renderer.shadowMap.needsUpdate = true;
    renderSoon();
  }
  function pose(mode = 'whole') {
    framing = mode;
    const onPath = mode === 'path';
    const offset = onPath ? -2.95 : 0;
    for (const model of [grouped, skeleton, tiers, contacts, ...Object.values(sprays)]) model.position.x = offset;
    context.visible = onPath;
    soil.geometry.setAttribute('color', onPath ? trailColors : groundColors);
    const small = view.clientWidth < view.clientHeight;
    if (mode === 'close') {
      camera.position.set(3.55, 2.53, 5.01);
      orbit.target.set(0.12, 2.67, 0.03);
    } else if (onPath) {
      camera.position.set(0.14, 1.67, 8.82);
      orbit.target.set(small ? -1.45 : -1.19, 3.28, -5.2);
    } else {
      camera.position.set(7.5, 4.45, small ? 15.1 : 13.6);
      orbit.target.set(0.16, 3.96, 0.05);
    }
    orbit.update();
    applyConditions();
  }
  function resize() {
    camera.aspect = view.clientWidth / view.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(view.clientWidth, view.clientHeight, false);
    renderSoon();
  }
  orbit.addEventListener('change', renderSoon);
  controls.addEventListener('change', applyConditions);
  document.querySelector('#whole').addEventListener('click', () => pose());
  document.querySelector('#close').addEventListener('click', () => pose('close'));
  document.querySelector('#path').addEventListener('click', () => pose('path'));
  new ResizeObserver(resize).observe(view);
  pose();
  resize();
  renderer.render(scene, camera);
  status.hidden = true;
}

function showError(error) {
  status.textContent = 'The conifer study could not start. Try a browser with WebGL 2 support.';
  console.error(error);
}

if (new URLSearchParams(location.search).has('junction')) {
  import('./junction.js').then(({ initJunction }) => initJunction(view, status, controls)).catch(showError);
} else {
  try {
    init();
  } catch (error) {
    showError(error);
  }
}
