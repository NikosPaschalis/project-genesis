import * as THREE from 'three';
import { cottageCovers, hamletLaneDistance } from './bridgekeepers-layout.js';
import { ground, reedStairDistance, spurDistance, trailDistance } from './geography.js';
import { barkPaint, paleBarkPaint, seeded } from './surface-art.js';
import { coniferGeometry } from './conifer-forms.js';
import { makeBoughMap } from './bough-map.js';

const stands = [
  [-25.7, 39.1, 6.8, 16], [-25.6, 30.9, 5.7, 12],
  [-9.7, 41.0, 4.8, 8], [-9.7, 34.6, 2.6, 3],
  [-32.0, 17.4, 6.1, 14], [-33.1, 8.3, 5.2, 9],
  [-39.5, -12.9, 7.3, 13], [-34.6, -25.6, 5.0, 9], [-43.7, -47.7, 7.5, 12],
  [42.0, 16.3, 7.5, 14], [39.6, 1.8, 5.1, 8], [48.0, -23.2, 6.6, 10],
  [51.9, -42.1, 6.8, 11], [58.0, -62.0, 6.4, 9],
];
const birches = [
  [-14.45, 37.2, 6.6], [-12.6, 30.1, 6.3], [-9.3, 32.4, 4.7],
  [-10.6, 25.9, 6.9], [-8.7, 26.6, 4.2], [-27.1, 19.3, 5.8],
  [-29.1, 16.7, 5.3], [-21.2, 8.3, 4.5], [-22.0, 3.2, 4.8],
  [-25.4, -11.8, 5.4], [-27.8, -14.1, 6.2],
  [27.9, 13.9, 5.1], [29.9, 15.1, 6.9], [30.5, 15.8, 4.3],
  [29.1, -3.2, 5.5], [30.7, -4.5, 6.4], [28.8, -26.6, 5.8],
];

export function groveShade(x, z) {
  let shade = 0;
  for (const [cx, cz, radius] of stands) {
    shade = Math.max(shade, 1 - THREE.MathUtils.smoothstep(Math.hypot(x - cx, z - cz), radius * 0.25, radius + 1.8));
  }
  return shade;
}

function pineCanopy(compact = false) {
  const detailed = [
    [0, 0], [0.34, 0.035], [0.78, 0.09], [1, 0.12], [0.55, 0.23],
    [0.78, 0.31], [0.91, 0.35], [0.46, 0.45], [0.59, 0.52], [0.67, 0.59],
    [0.37, 0.65], [0.46, 0.71], [0.21, 0.80], [0.26, 0.85], [0, 1],
  ];
  const profile = compact ? detailed.filter((_, index) => ![1, 4, 5, 8, 10, 12].includes(index)) : detailed;
  const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), compact ? 6 : 9);
  const positions = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const angle = Math.atan2(z, x);
    const edge = 1 + 0.16 * Math.sin(angle * 3 + y * 18) + 0.07 * Math.cos(angle * 5 - y * 14);
    positions.setXYZ(i, x * edge + y * 0.09, y + Math.hypot(x, z) * 0.038 * Math.sin(angle * 4 + y * 15), z * edge);
    const value = 0.68 + y * 0.26 + 0.06 * Math.sin(angle * 4 + y * 20);
    colors.push(value * 0.94, value, value * 0.98);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function broadCanopy() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const positions = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const uneven = 1 + 0.13 * Math.sin(x * 13 + y * 19 + z * 7);
    positions.setXYZ(i, x * uneven, y * uneven, z * uneven);
    const value = 0.62 + (y + 1) * 0.14 + 0.11 * Math.sin(x * 9 - z * 10);
    colors.push(value, value, value * 0.91);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function fernGeometry() {
  const positions = [];
  const colors = [];
  for (let frond = 0; frond < 6; frond++) {
    const angle = frond * 2.399 + 0.3;
    const length = 0.58 + 0.42 * Math.sin(frond * 2.14) ** 2;
    const radial = [Math.cos(angle), Math.sin(angle)];
    for (let blade = 1; blade <= 5; blade++) {
      const t = blade * 0.14;
      const reach = t * length;
      const height = Math.sin(reach * 2) * 0.54;
      const width = Math.sin(t * Math.PI) * 0.15;
      const next = reach + 0.16;
      for (const side of [-1, 1]) {
        positions.push(
          radial[0] * reach, height, radial[1] * reach,
          radial[0] * (reach + width * 0.55) - radial[1] * side * width, height - 0.015,
          radial[1] * (reach + width * 0.55) + radial[0] * side * width,
          radial[0] * next, Math.sin(next * 2) * 0.54, radial[1] * next,
        );
        colors.push(0.44, 0.56, 0.30, 0.84, 0.93, 0.51, 0.65, 0.79, 0.40);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const up = new THREE.Vector3(0, 1, 0);

function limb(from, to, radius) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const delta = end.clone().sub(start);
  return {
    position: start.lerp(end, 0.5).toArray(),
    scale: [radius, delta.length(), radius],
    quaternion: new THREE.Quaternion().setFromUnitVectors(up, delta.normalize()),
  };
}

function plant(scene, geometry, material, items, { casts = true, compact, tileSize = 32 } = {}) {
  const tiles = new Map();
  for (const item of items) {
    const [x, , z] = item.position;
    const key = `${Math.floor(x / tileSize)},${Math.floor(z / tileSize)}`;
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(item);
  }
  const meshes = [];
  const pose = new THREE.Object3D();
  for (const tile of tiles.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, tile.length);
    for (const [index, item] of tile.entries()) {
      pose.position.set(...item.position);
      pose.scale.set(...item.scale);
      if (item.quaternion) pose.quaternion.copy(item.quaternion);
      else pose.rotation.set(0, item.yaw ?? 0, item.lean ?? 0);
      pose.updateMatrix();
      mesh.setMatrixAt(index, pose.matrix);
      if (item.color) mesh.setColorAt(index, item.color);
    }
    mesh.computeBoundingSphere();
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    scene.add(mesh);
    meshes.push(mesh);
  }
  if (!compact) return;
  return ({ x, z }) => {
    for (const mesh of meshes) {
      const { center, radius } = mesh.boundingSphere;
      const distance = Math.hypot(center.x - x, center.z - z) - radius;
      if (mesh.geometry === geometry && distance > 37) mesh.geometry = compact;
      else if (mesh.geometry === compact && distance < 33) mesh.geometry = geometry;
    }
  };
}

export function makeShoreGrove(scene, rainbreak) {
  const random = seeded(502);
  const pineColors = ['#416f53', '#46836b', '#365e50', '#597d52', '#64804c'].map(value => new THREE.Color(value));
  const leafColors = ['#97a942', '#72a053', '#adc05f', '#9d9f51', '#78964c'].map(value => new THREE.Color(value));
  const pick = values => values[Math.floor(random() * values.length)];
  const trunks = [];
  const firs = [];
  const articulated = [[], []];
  const limbs = [];
  const leaves = [];
  const ferns = [];
  const planted = birches.map(([x, z]) => [x, z]);
  function pine(x, z, height, reach) {
    const y = ground(x, z);
    const aspect = 0.83 + random() * 0.22;
    const color = pick(pineColors);
    const yaw = random() * 6.28;
    const lean = (random() - 0.5) * 0.12;
    const westDescent = x > -32.5 && x < -5.7 && z > 16.3;
    const eastLanding = x > 33 && x < 49 && z > -4 && z < 22;
    if (rainbreak && (westDescent || eastLanding)) {
      const variant = Number(Math.sin(x * 13.1 + z * 2.71) > 0);
      const width = reach / 2.17;
      articulated[variant].push({ position: [x, y - 0.12, z], scale: [width, height / 8.16, width * aspect], yaw, lean });
      return;
    }
    trunks.push(limb([x, y - 0.23, z], [x + 0.14, y + height * 0.72, z], height * 0.035));
    firs.push({
      position: [x, y + height * 0.31, z], scale: [reach, height * 0.69, reach * aspect], color, yaw, lean,
    });
  }
  // Two close trunks frame the walking corridor at the overlook.
  pine(-22.15, 32.2, 9.4, 1.82);
  pine(-11.2, 37.1, 10.1, 1.72);
  planted.push([-22.15, 32.2], [-11.2, 37.1]);
  if (rainbreak) {
    for (const [x, z, height, reach] of [[-14.1, 32.3, 8.6, 1.62], [-21.2, 29.0, 7.7, 1.58], [-11.75, 28.7, 7.4, 1.34]]) {
      pine(x, z, height, reach);
      planted.push([x, z]);
    }
  }
  for (const [cx, cz, radius, count] of stands) {
    for (let i = 0; i < count * 5; i++) {
      const arc = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * radius;
      const x = cx + Math.cos(arc) * distance;
      const z = cz + Math.sin(arc) * distance;
      if (ground(x, z) < 0.7 || cottageCovers(x, z, 2.3) || hamletLaneDistance(x, z) < 1.5 ||
          Math.min(trailDistance(x, z), spurDistance(x, z), reedStairDistance(x, z)) < 2.45 ||
          (z > 23 && z < 44 && Math.abs(x + 18) < 2.9) ||
          planted.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.65)) continue;
      const height = 4.1 + random() ** 0.94 * 6.4;
      pine(x, z, height, height * (0.16 + random() * 0.095));
      planted.push([x, z]);
      if (planted.filter(([px, pz]) => Math.hypot(cx - px, cz - pz) < radius).length >= count) break;
    }
  }
  for (const [x, z, height] of birches) {
    const y = ground(x, z) - 0.12;
    limbs.push(limb([x, y, z], [x + 0.32, y + height * 0.92, z - 0.19], height * 0.047));
    const rotation = random() * Math.PI * 2;
    for (let i = 0; i < 5; i++) {
      const angle = rotation + i * 2.399;
      const radial = height * (0.16 + 0.10 * random());
      const end = [x + Math.cos(angle) * radial, y + height * (0.64 + 0.32 * random()), z + Math.sin(angle) * radial];
      limbs.push(limb([x + 0.16, y + height * (0.43 + i * 0.07), z], end, height * 0.024));
      const crownSize = rainbreak ? 0.76 + 0.12 * Math.sin(i * 2.71) : 1;
      leaves.push({
        position: end, scale: [radial * 0.83 * crownSize, radial * 0.66 * crownSize, radial * 0.76 * crownSize],
        color: pick(leafColors), yaw: angle,
      });
    }
  }
  for (let i = 0; i < 480; i++) {
    const x = -37 + random() * 29;
    const z = 18 + random() * 28;
    if (groveShade(x, z) < 0.26 || trailDistance(x, z) < 0.8 || Math.abs(x + 18) < 1.1) continue;
    const y = ground(x, z);
    const size = 0.42 + random() ** 1.5 * 0.91;
    ferns.push({ position: [x, y - 0.04, z], scale: [size, size, size], yaw: random() * 6.28, color: pick(leafColors) });
  }

  if (rainbreak) {
    const clusters = [[-20.95, 33.25, 0.90], [-20.17, 30.34, 0.69], [-21.14, 28.06, 0.78],
      [-19.49, 26.16, 0.53], [-14.89, 33.11, 0.86], [-14.94, 30.34, 0.68], [-14.12, 27.1, 0.77],
      [-20.28, 23.64, 0.69], [-24.81, 18.27, 0.59], [-23.09, 17.73, 0.53]];
    for (const [cx, cz, patch] of clusters) {
      for (let i = 0; i < 8; i++) {
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(random()) * patch;
        const x = cx + Math.cos(angle) * radius;
        const z = cz + Math.sin(angle) * radius;
        if (trailDistance(x, z) < 1.36 || hamletLaneDistance(x, z) < 0.80 || cottageCovers(x, z, 0.43)) continue;
        const size = 0.48 + random() * 0.60;
        ferns.push({ position: [x, ground(x, z) - 0.08, z], scale: [size, size * 0.85, size], yaw: angle,
          color: new THREE.Color('#9caa68').lerp(new THREE.Color('#6b905b'), random()) });
      }
    }
  }

  const branch = new THREE.CylinderGeometry(0.36, 1, 1, 6);
  const canopy = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.94 });
  plant(scene, branch, new THREE.MeshStandardMaterial({ map: barkPaint(), color: '#b8a18e', roughness: 0.96 }), trunks);
  const updateFirs = plant(scene, pineCanopy(), canopy, firs, { compact: pineCanopy(true) });
  if (rainbreak) {
    const pineWood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
    const map = makeBoughMap();
    map.anisotropy = 4;
    const sprays = new THREE.MeshStandardMaterial({ map, alphaTest: 0.41, side: THREE.DoubleSide, roughness: 0.90 });
    for (const [i, placements] of articulated.entries()) {
      const pine = coniferGeometry(i === 0 ? 45 : 73, true, true);
      plant(scene, pine.wood, pineWood, placements, { tileSize: 16 });
      plant(scene, pine.cards, sprays, placements, { tileSize: 16 });
    }
  }
  plant(scene, branch, new THREE.MeshStandardMaterial({ map: paleBarkPaint(), roughness: 0.91 }), limbs);
  plant(scene, broadCanopy(), canopy, leaves);
  plant(scene, fernGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 }), ferns, { casts: false });
  return updateFirs;
}
