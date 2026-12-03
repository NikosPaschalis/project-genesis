import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const trunk = [
  [-0.38, -1.08, 0.02, 0.276], [-0.41, -0.56, 0.04, 0.257],
  [-0.38, -0.04, 0, 0.231], [-0.32, 0.45, -0.025, 0.213], [-0.28, 1.08, -0.07, 0.193],
];
const branch = [
  [-0.41, -0.14, 0.00, 0.128], [-0.17, -0.06, 0.015, 0.116],
  [0.09, 0.025, 0.028, 0.096], [0.32, 0.09, 0.036, 0.078],
  [0.54, 0.20, 0.02, 0.056], [0.73, 0.34, -0.028, 0.033], [0.88, 0.45, -0.05, 0.021],
];

function tubeField(path) {
  const spans = path.slice(1).map(([x, y, z, radius], i) => {
    const [ox, oy, oz, startRadius] = path[i];
    const dx = x - ox;
    const dy = y - oy;
    const dz = z - oz;
    return { ox, oy, oz, dx, dy, dz, inverseLengthSquared: 1 / (dx * dx + dy * dy + dz * dz),
      startRadius, taper: radius - startRadius };
  });
  return (x, y, z) => {
    let distance = Infinity;
    for (const { ox, oy, oz, dx, dy, dz, inverseLengthSquared, startRadius, taper } of spans) {
      const rx = x - ox;
      const ry = y - oy;
      const rz = z - oz;
      const t = THREE.MathUtils.clamp((rx * dx + ry * dy + rz * dz) * inverseLengthSquared, 0, 1);
      const px = rx - t * dx;
      const py = ry - t * dy;
      const pz = rz - t * dz;
      distance = Math.min(distance, Math.sqrt(px * px + py * py + pz * pz) - startRadius - t * taper);
    }
    return distance;
  };
}

function smoothUnion(a, b, width) {
  const blend = Math.max(0, width - Math.abs(a - b)) / width;
  return Math.min(a, b) - blend * blend * width * 0.25;
}

function makeJunction(material, treatment, size) {
  const surface = new MarchingCubes(size, material, false, false, 40000);
  surface.isolation = 0;
  surface.frustumCulled = false;
  const trunkDistance = tubeField(trunk);
  const branchDistance = tubeField(branch);
  const collarDistance = tubeField([[-0.22, -0.27, 0.018, 0.082], [-0.17, -0.18, 0.018, 0.097],
    [-0.097, -0.098, 0.029, 0.086], [-0.04, -0.050, 0.033, 0.062]]);
  for (let k = 0; k < size; k++) {
    const z = k * 2 / size - 1;
    for (let j = 0; j < size; j++) {
      const y = j * 2 / size - 1;
      const collarBlend = THREE.MathUtils.lerp(0.14, 0.08, THREE.MathUtils.smoothstep(y, -0.035, 0.065));
      for (let i = 0; i < size; i++) {
        const x = i * 2 / size - 1;
        const base = trunkDistance(x, y, z);
        const limb = branchDistance(x, y, z);
        let union = Math.min(base, limb);
        if (treatment === 'soft') union = smoothUnion(base, limb, 0.21);
        if (treatment === 'collar') {
          const bark = smoothUnion(base, collarDistance(x, y, z), 0.09);
          union = smoothUnion(bark, limb, collarBlend);
        }
        surface.field[i + size * (j + size * k)] = -union;
      }
    }
  }
  surface.update();
  return surface;
}

export function initJunction(view, status, controls) {
  document.querySelector('h1').textContent = 'Shore Pine Branch Study';
  document.querySelector('header p').textContent = 'Compare one attachment from both sides';
  const link = document.querySelector('#study-link');
  link.textContent = 'Return to the whole tree';
  link.href = './';
  controls.replaceChildren(document.querySelector('#junction-controls').content.cloneNode(true));

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  view.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9b5b1');
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 14);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enablePan = false;
  orbit.minDistance = 1.1;
  orbit.maxDistance = 4.5;
  const fill = new THREE.HemisphereLight('#d5e0e0', '#85766b');
  const key = new THREE.DirectionalLight('#ffe3b2');
  scene.add(fill, key);
  const material = new THREE.MeshStandardMaterial({ color: '#796352', roughness: 0.92 });
  const treatments = new Map();
  const requestedGrid = Number(new URLSearchParams(location.search).get('grid'));
  const grid = [36, 48, 72].includes(requestedGrid) ? requestedGrid : 72;

  function render() {
    renderer.render(scene, camera);
  }
  function update() {
    const selection = new FormData(controls);
    const name = selection.get('join');
    if (!treatments.has(name)) {
      const specimen = makeJunction(material, name, grid);
      scene.add(specimen);
      treatments.set(name, specimen);
    }
    for (const [treatment, specimen] of treatments) specimen.visible = treatment === name;
    view.dataset.triangles = treatments.get(name).geometry.drawRange.count / 3;
    const overcast = selection.get('light') === 'cloud';
    key.position.set(-2.2, 1.6, overcast ? -1.4 : 2.4);
    key.intensity = overcast ? 0.48 : 2.78;
    fill.intensity = overcast ? 1.92 : 1.24;
    render();
  }
  function pose(side) {
    camera.position.set(0.13, 0.07, side * 2.09);
    orbit.target.set(0.09, 0.02, 0);
    orbit.update();
  }
  function resize() {
    renderer.setSize(view.clientWidth, view.clientHeight, false);
    camera.aspect = view.clientWidth / view.clientHeight;
    camera.updateProjectionMatrix();
    render();
  }
  controls.addEventListener('change', update);
  controls.querySelector('#front').addEventListener('click', () => pose(1));
  controls.querySelector('#reverse').addEventListener('click', () => pose(-1));
  orbit.addEventListener('change', render);
  new ResizeObserver(resize).observe(view);
  pose(1);
  update();
  resize();
  status.hidden = true;
}
