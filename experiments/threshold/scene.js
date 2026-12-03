import * as THREE from 'three/webgpu';
import { reflector, uniform } from 'three/tsl';
import { cleavedSlate } from '../../src/slate-forms.js';
import { eave, shorelineSurfaces } from './materials.js';
import { bank, depthWater, lakeSky, originalWater, waterline } from './water.js';

const clamps = THREE.MathUtils.clamp;

export function shoreHeight(x, z) {
  const taper = THREE.MathUtils.smoothstep(z + bank.bendScale * Math.sin(x * bank.bendFrequency), bank.low, bank.high);
  const verge = THREE.MathUtils.smoothstep(Math.abs(x), bank.vergeStart, bank.vergeEnd);
  return bank.bottom * (1 - taper) + taper * verge * (bank.vergeHeight + bank.vergeRelief * Math.sin(x * 0.9 + z * 0.5));
}

function ridge(scene, z, width, heights, face, back) {
  const vertices = [];
  const colors = [];
  const near = new THREE.Color(face);
  const far = new THREE.Color(back);
  const crest = heights.map((height, i) => [(i / (heights.length - 1) - 0.5) * width, height, z - (i % 3) * 2.4]);
  function triangle(a, b, c, tone) {
    vertices.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tone.r, tone.g, tone.b);
  }
  for (let i = 0; i < crest.length - 1; i++) {
    const [a, b] = [crest[i], crest[i + 1]];
    const footA = [a[0] - 2.8, -0.37, a[2] + 8.6];
    const footB = [b[0] - 2.8, -0.37, b[2] + 8.6];
    const tone = near.clone().lerp(far, 0.31 + 0.28 * Math.sin(i * 3.8));
    triangle(footA, footB, a, tone);
    triangle(footB, b, a, tone.clone().lerp(far, 0.21));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

export function buildShore(scene, time, wet, rain, waterLight) {
  const { stone, bed, wood } = shorelineSurfaces(wet);
  const box = new THREE.BoxGeometry();
  const block = (x, y, z, width, height, depth, material = wood) => {
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const earth = new THREE.PlaneGeometry(34, 20, 86, 54);
  earth.rotateX(-Math.PI / 2);
  earth.translate(0, 0, -3.2);
  const coordinates = earth.getAttribute('position');
  for (let i = 0; i < coordinates.count; i++) {
    coordinates.setY(i, shoreHeight(coordinates.getX(i), coordinates.getZ(i)));
  }
  earth.computeVertexNormals();
  const ground = new THREE.Mesh(earth, bed);
  ground.receiveShadow = true;
  scene.add(ground);

  const mirror = reflector({ resolutionScale: 0.5, bounces: false });
  const bankStudy = uniform(0);
  const water = {
    original: originalWater(time, rain),
    depth: depthWater(time, rain, ...waterLight),
    reflected: depthWater(time, rain, ...waterLight, mirror, bankStudy),
  };
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(120, 74), water.original);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, waterline, -33);
  lake.add(mirror.target);
  scene.add(lake);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(102, 24, 14), lakeSky(...waterLight));
  sky.material.side = THREE.BackSide;
  sky.renderOrder = -10;
  scene.add(sky);
  ridge(scene, -65, 110, [12, 21, 17, 7, 9, 15, 23, 18, 12], '#8f9da3', '#758494');
  ridge(scene, -45, 93, [10, 14, 8, 3.1, 3.3, 5.2, 13, 10, 8], '#7a8a91', '#62777c');
  ridge(scene, -32, 75, [6.8, 4.6, 2.7, 1.1, 0.65, 1.1, 3.9, 7.7, 6.1], '#526964', '#6a7c7c');

  const ledge = cleavedSlate();
  const chip = cleavedSlate(true);
  function placeStone(shape, x, z, sx, sy, sz, yaw, sunk = 0) {
    const mesh = new THREE.Mesh(shape, stone);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.y = yaw;
    mesh.position.set(x, shoreHeight(x, z) - sunk, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  // The split pair uses the same dimensions, with the wetness driven by its location.
  placeStone(ledge, -1.02, -0.82, 0.57, 0.53, 0.55, -0.22, 0.03);
  placeStone(ledge, 1.13, -4.16, 0.57, 0.53, 0.55, -0.22, 0.03);
  placeStone(ledge, 2.57, -5.08, 1.06, 0.88, 0.92, -0.37);
  placeStone(ledge, 4.1, -5.29, 0.71, 0.72, 0.91, -0.22, 0.03);
  placeStone(ledge, -3.86, -5.23, 1.04, 0.74, 0.83, 0.12);
  for (const [x, z, scale, yaw] of [[-1.42, 0.18, 0.33, 0.2], [-1.52, -1.92, 0.48, -0.37],
    [0.83, -3.55, 0.23, -0.45], [1.71, -4.51, 0.26, 0.13], [2.26, -4.43, 0.25, -0.82],
    [-1.63, -4.45, 0.42, -0.18], [-2.57, -4.02, 0.28, 0.43], [-3.23, -4.69, 0.33, 0.1],
    [2.23, -5.6, 0.38, 0.19], [-0.87, -5.1, 0.14, 0.5], [0.72, -3.95, 0.11, 0.8]]) {
    placeStone(chip, x, z, scale, scale * 0.61, scale * 0.72, yaw, scale * 0.13);
  }
  // Shallow, buried fragments let the transmitted bed read at the shoreline.
  placeStone(chip, 0.34, -6.34, 0.31, 0.20, 0.26, 0.28);
  placeStone(chip, -0.44, -6.04, 0.22, 0.12, 0.26, -0.51);
  placeStone(chip, -1.32, -6.27, 0.43, 0.25, 0.34, 0.10);

  // Timber joinery defines the edge of shelter and frames the first view of the shore.
  const iron = new THREE.MeshStandardMaterial({ color: '#303332', roughness: 0.67 });
  const glass = new THREE.MeshBasicMaterial({ color: '#ffd598', toneMapped: false });
  const survey = new THREE.Group();
  const post = block(0, 0.07, 0, 0.20, 1.68, 0.22);
  const cap = block(0, 0.9, 0, 0.25, 0.075, 0.25, iron);
  const cut = new THREE.MeshStandardMaterial({ color: '#998661', roughness: 0.86 });
  survey.add(post, cap, block(0, 0.54, 0.115, 0.12, 0.035, 0.01, cut),
    block(0, 0.37, 0.115, 0.082, 0.025, 0.01, cut));
  survey.position.set(-0.88, 0, -7.43);
  survey.rotation.z = -0.08;
  survey.visible = false;
  scene.add(survey);
  for (const side of [-1, 1]) {
    for (const z of [-1.12, 2.88]) {
      block(side * 1.64, 1.29, z, 0.23, 2.57, 0.26);
      block(side * 1.64, 0.12, z, 0.29, 0.24, 0.31, iron);
    }
    block(side * 1.64, 2.53, 0.88, 0.23, 0.23, 4.28);
    const brace = block(side * 1.43, 2.24, -1.11, 0.12, 0.74, 0.15);
    brace.rotation.z = side * -0.59;
  }
  block(0, 2.65, -1.16, 3.53, 0.24, 0.26);
  block(0, 2.65, 2.79, 3.53, 0.24, 0.26);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.31;
    block(x, 2.83 - x * 0.035, 0.9, 0.30, 0.14, 4.44 + (i % 3) * 0.04);
  }
  const sill = block(0, 0.022, -1.13, 3.18, 0.046, 0.22);
  sill.castShadow = false;
  block(-1.63, 1.13, -0.78, 0.44, 0.085, 0.57);
  block(-1.53, 1.31, -0.82, 0.17, 0.28, 0.17, glass);
  for (const y of [1.16, 1.46]) block(-1.53, y, -0.82, 0.24, 0.06, 0.24, iron);
  for (const x of [-1.63, -1.43]) {
    for (const z of [-0.92, -0.72]) block(x, 1.31, z, 0.026, 0.28, 0.026, iron);
  }
  const lamp = new THREE.PointLight('#ffb15e', 5.1, 3.7, 2);
  lamp.position.set(-1.29, 1.26, -0.69);
  scene.add(lamp);

  const stems = [];
  const foliage = new THREE.MeshStandardMaterial({ color: '#777956', side: THREE.DoubleSide, roughness: 0.91 });
  for (const [cx, cz, width] of [[-3.20, -5.7, 1.16], [-2.06, -6.13, 0.84], [2.12, -5.77, 0.78], [4.3, -5.68, 1.18]]) {
    for (let i = 0; i < 24; i++) {
      const x = cx + Math.sin(i * 3.77) * width * (0.34 + i / 38);
      const z = cz + Math.sin(i * 2.48) * 0.43;
      const y = clamps(shoreHeight(x, z), -0.27, 0.16);
      const h = 0.23 + 0.55 * (0.5 + 0.5 * Math.sin(i * 8.32));
      stems.push(x - 0.025, y, z, x + 0.025, y, z + 0.018, x + Math.sin(i) * 0.22, y + h, z + 0.08);
    }
  }
  const vegetation = new THREE.BufferGeometry();
  vegetation.setAttribute('position', new THREE.Float32BufferAttribute(stems, 3));
  vegetation.computeVertexNormals();
  scene.add(new THREE.Mesh(vegetation, foliage));
  return (mode, showMarker) => {
    bankStudy.value = Number(mode === 'bank');
    lake.material = water[mode === 'bank' ? 'reflected' : mode];
    survey.visible = showMarker;
  };
}

export function buildRain(scene) {
  const drops = Array.from({ length: 660 }, (_, i) => {
    const sample = (scale) => 0.5 + 0.5 * Math.sin(i * scale + 1.2);
    const atEdge = i < 48;
    return {
      x: (sample(14.82) - 0.5) * (atEdge ? 3.42 : 22),
      z: atEdge ? eave - 0.10 - sample(51.7) * 0.12 : eave - 0.32 - sample(3.43) * 31,
      phase: sample(2.84) * 9.0,
      height: atEdge ? 2.76 : 8.70,
      speed: 5.7 + sample(3.67) * 2.5,
      length: (atEdge ? 0.105 : 0.14) + sample(51.8) * 0.17,
    };
  });
  const position = new Float32Array(drops.length * 6);
  const geometry = new THREE.BufferGeometry();
  const buffer = new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', buffer);
  const material = new THREE.LineBasicMaterial({ color: '#cadce0', transparent: true, opacity: 0.19, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 2;
  scene.add(lines);
  return (time, enabled) => {
    lines.visible = enabled;
    if (!enabled) return;
    for (const [i, drop] of drops.entries()) {
      const y = drop.height - (time * drop.speed + drop.phase) % (drop.height + 0.34);
      const x = drop.x + y * 0.092;
      const start = i * 6;
      position[start] = x;
      position[start + 1] = y;
      position[start + 2] = drop.z;
      position[start + 3] = x + drop.length * 0.092;
      position[start + 4] = y + drop.length;
      position[start + 5] = drop.z;
    }
    buffer.needsUpdate = true;
  };
}
