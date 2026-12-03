import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cottages, cottageWorld, porchLength, workshopRise } from './bridgekeepers-layout.js';
import { ground } from './geography.js';
import { dressWorkshop, workshopSurface } from './workshop-art.js';
import { wetSurface } from './reach-weather.js';

export function makeBridgekeepers(scene, onAssetsReady, weather) {
  const stone = workshopSurface('rock_wall_16');
  const wood = workshopSurface('raw_wooden_floor_01');
  const plasterMaps = workshopSurface('plastered_wall_04');
  const pavingMaps = workshopSurface('mossy_cobblestone');
  const material = options => new THREE.MeshStandardMaterial({ roughness: 0.88, ...options });
  const footing = material({ color: '#c4b998', ...stone, normalScale: new THREE.Vector2(0.52, 0.52) });
  const timber = material({ color: '#8a6e54', ...wood, normalScale: new THREE.Vector2(0.46, 0.46) });
  const boards = material({ color: '#c3a382', ...wood, normalScale: new THREE.Vector2(0.68, 0.68) });
  const iron = material({ color: '#384041', metalness: 0.22 });
  const window = material({ color: '#a7804d', emissive: '#db8e4f', emissiveIntensity: 0.29 });
  const glassDark = material({ color: '#213636', roughness: 0.20 });
  const plaster = ['#d5bb95', '#c0a08a', '#b5b2a5'].map(color => material({
    color, ...plasterMaps, normalScale: new THREE.Vector2(0.40, 0.40),
  }));
  const roof = ['#355b59', '#8b4936', '#48525c'].map(color => material({ color }));
  const tile = ['#456c65', '#a45840', '#596976'].map(color => material({ color }));
  const doorPaint = material({ color: '#51776d', ...wood, normalScale: new THREE.Vector2(0.45, 0.45) });
  const stonePath = material({ color: '#c5b794', ...pavingMaps, normalScale: new THREE.Vector2(0.56, 0.56) });
  if (weather) {
    for (const surface of [footing, timber, boards, stonePath, ...plaster]) wetSurface(surface, weather.wet);
    for (const surface of [...roof, ...tile]) wetSurface(surface, weather.wet, { cover: false });
  }
  const batches = new Map();
  const pose = new THREE.Object3D();
  let updateWorkshopDetails;
  let porchLight;

  function add(geometry, surface, x, y, z, rotation = [0, 0, 0]) {
    pose.position.set(x, y, z);
    pose.rotation.set(...rotation);
    pose.updateMatrix();
    const piece = geometry.index ? geometry.toNonIndexed() : geometry;
    if (piece !== geometry) geometry.dispose();
    piece.applyMatrix4(pose.matrix);
    if (!batches.has(surface)) batches.set(surface, []);
    batches.get(surface).push(piece);
  }

  function box(surface, width, height, depth, x, y, z, rotation) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    if (surface.map) {
      const uv = geometry.attributes.uv;
      const normal = geometry.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        const side = Math.abs(normal.getX(i)) > 0.5;
        const level = Math.abs(normal.getY(i)) > 0.5;
        uv.setXY(i, uv.getX(i) * (side ? depth : width) / 1.6, uv.getY(i) * (level ? depth : height) / 1.6);
      }
    }
    add(geometry, surface, x, y, z, rotation);
  }

  function flush(cottage) {
    const building = new THREE.Group();
    building.position.set(cottage.x, ground(cottage.x, cottage.z) + (cottage.inhabited ? workshopRise : 0), cottage.z);
    building.rotation.y = cottage.yaw;
    for (const [surface, pieces] of batches) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), surface);
      for (const piece of pieces) piece.dispose();
      mesh.castShadow = surface !== window && surface !== glassDark;
      mesh.receiveShadow = true;
      building.add(mesh);
    }
    batches.clear();
    scene.add(building);
    return building;
  }

  function addWindow(x, y, z, lit) {
    box(iron, 0.72, 0.81, 0.07, x, y, z);
    box(lit ? window : glassDark, 0.55, 0.62, 0.08, x, y, z + 0.025);
    box(timber, 0.052, 0.62, 0.10, x, y, z + 0.044);
    box(timber, 0.58, 0.049, 0.10, x, y, z + 0.044);
    box(footing, 0.79, 0.085, 0.21, x, y - 0.37, z + 0.06);
  }

  function addCottage(cottage, index) {
    const { width, depth, wall, door, inhabited } = cottage;
    const half = width / 2;
    const front = depth / 2;
    const edge = half + 0.32;
    const slope = Math.atan2(cottage.roof, edge);
    const roofWidth = edge / Math.cos(slope);
    const roofDepth = depth + 0.74;
    const panelWidth = (width - door) / 2;
    const panelCenter = (width + door) / 4;

    box(footing, width + 0.10, 0.74, depth + 0.10, 0, -0.37, 0);
    box(boards, width - 0.1, 0.11, depth - 0.06, 0, -0.025, 0);
    for (const side of [-1, 1]) {
      box(plaster[index], 0.18, wall, depth, side * half, wall / 2, 0);
      box(plaster[index], panelWidth, wall, 0.18, side * panelCenter, wall / 2, front);
      for (const z of [-front, front]) {
        box(timber, 0.21, wall + 0.08, 0.25, side * half, wall / 2, z);
      }
      box(timber, 0.16, wall, 0.23, side * (door / 2 + 0.05), wall / 2, front + 0.05);
      box(timber, panelWidth, 0.12, 0.22, side * panelCenter, 0.36, front + 0.015);
      box(timber, 0.17, 0.12, depth + 0.15, side * half, 0.42, 0);
      box(timber, 0.13, 1.09, 0.20, side * (half - 0.35), 2.08, front + 0.07, [0, 0, side * 0.54]);
      const angle = -side * slope;
      box(roof[index], roofWidth + 0.06, 0.13, roofDepth, side * edge / 2, wall + cottage.roof / 2, 0, [0, 0, angle]);
      for (let line = 1; line < 7; line++) {
        const x = edge * line / 7;
        const y = wall + cottage.roof - x * Math.tan(slope) + 0.066;
        box(tile[index], 0.078, 0.032, roofDepth, side * x, y, -0.01, [0, 0, angle]);
      }
      box(timber, roofWidth + 0.08, 0.14, 0.15, side * edge / 2, wall + cottage.roof / 2, front + 0.31, [0, 0, angle]);
    }
    box(plaster[index], width, wall, 0.18, 0, wall / 2, -front);
    box(plaster[index], door, wall - 1.94, 0.18, 0, (wall + 1.94) / 2, front);
    box(timber, width + 0.10, 0.14, 0.23, 0, wall - 0.03, front + 0.015);
    if (!inhabited) {
      box(doorPaint, door, 1.96, 0.10, 0, 0.98, front + 0.04);
      box(iron, 0.30, 0.09, 0.08, -0.23, 0.92, front + 0.13);
    }

    for (const z of [-front, front]) {
      const gable = new THREE.Shape();
      gable.moveTo(-half, 0);
      gable.lineTo(half, 0);
      gable.lineTo(0, cottage.roof);
      gable.closePath();
      add(new THREE.ExtrudeGeometry(gable, { depth: 0.16, bevelEnabled: false }), plaster[index], 0, wall - 0.05, z - 0.08);
    }
    box(tile[index], 0.19, 0.13, roofDepth + 0.09, 0, wall + cottage.roof + 0.04, 0);
    addWindow(-panelCenter, 1.42, front + 0.12, inhabited);
    addWindow(panelCenter, 1.42, front + 0.12, inhabited);
    // The accessible room has the scale and fittings of a working cottage.
    if (inhabited) {
      const base = ground(cottage.x, cottage.z) + workshopRise;
      const end = cottageWorld(0, front + porchLength, cottage);
      const change = base - ground(end.x, end.z) - 0.035;
      const pitch = Math.atan2(change, porchLength);
      box(boards, door + 0.18, 0.095, Math.hypot(porchLength, change), 0, -change / 2 - 0.04, front + porchLength / 2, [pitch, 0, 0]);
      box(footing, 0.59, 3.70, 0.69, -1.5, 1.86, -0.52);
      box(footing, 0.71, 0.13, 0.81, -1.5, 3.74, -0.52);
      box(timber, 1.50, 0.07, 0.28, 0.63, 1.52, -1.39);
      box(boards, 0.24, 1.72, 0.06, -0.71, 0.86, -1.37, [0.20, -0.12, 0.16]);
      box(boards, 0.29, 1.49, 0.07, -0.52, 0.75, -1.45, [0.18, 0.08, 0.23]);
      box(iron, 0.045, 0.043, 0.45, -0.87, 2.23, front + 0.17);
      box(iron, 0.043, 0.13, 0.045, -0.87, 2.20, front + 0.36);
    }
    if (index === 1) {
      box(footing, 0.40, 1.46, 0.46, 1.29, 2.61, -0.63);
      box(boards, 1.42, 0.078, 0.44, 1.31, 0.39, front + 0.32);
      for (const x of [0.78, 1.84]) box(timber, 0.09, 0.39, 0.32, x, 0.19, front + 0.32);
    }
    if (index === 2) {
      box(timber, 2.5, 0.14, 0.60, 0.1, 0.46, front + 0.43);
      for (const side of [-1, 1]) box(timber, 0.16, 0.51, 0.18, side * 0.91, 0.20, front + 0.43);
    }

    const building = flush(cottage);
    if (!inhabited) return;
    updateWorkshopDetails = dressWorkshop(building, onAssetsReady);
    porchLight = new THREE.PointLight('#ffbb70', 6.6, 6.5, 2);
    porchLight.position.set(-0.87, 1.96, front + 0.64);
    building.add(porchLight);
    const workLight = new THREE.PointLight('#ffc28d', 3.6, 4.2, 2);
    workLight.position.set(0.38, 2.0, -0.45);
    building.add(workLight);
  }

  cottages.forEach(addCottage);

  // Follow the grade and leave gaps in the old paving where grass has returned.
  for (let step = 0; step < 10; step++) {
    const x = -18.9 - step * 0.37;
    const z = 17.44 - step * 0.068;
    for (let row = -1; row <= 1; row++) {
      if ((step * 5 + row * 7) % 8 === 0) continue;
      const atZ = z + row * 0.29;
      const atX = x + Math.sin(step * 3 + row) * 0.052;
      box(stonePath, 0.36 + Math.sin(step * 3.7 + row) * 0.056, 0.062, 0.29, atX, ground(atX, atZ) + 0.004, atZ,
        [Math.sin(step * 2.9) * 0.055, Math.cos(step * 3.2 + row) * 0.22, 0]);
    }
  }
  const paving = new THREE.Mesh(mergeGeometries(batches.get(stonePath)), stonePath);
  for (const piece of batches.get(stonePath)) piece.dispose();
  paving.receiveShadow = true;
  scene.add(paving);
  return position => {
    updateWorkshopDetails(position);
    if (weather) porchLight.intensity = 6.6 + weather.cloud.value * 4.1 + weather.night.value * 8.5;
  };
}
