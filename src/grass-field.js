import * as THREE from 'three';

function grassGeometry(count, curved) {
  const blades = [
    [0.26, 0.91, 0.48, 0.13], [2.41, 0.66, 0.57, 0.12], [4.23, 0.79, 0.51, 0.13],
    [1.32, 0.57, 0.80, 0.10], [5.26, 0.55, 0.73, 0.10],
  ];
  const positions = [];
  const colors = [];
  for (const [angle, height, bend, width] of blades.slice(0, count)) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const point = (forward, side, y) => [forward * cos - side * sin, y, forward * sin + side * cos];
    const left = point(0.13, -width, 0);
    const right = point(0.13, width, 0);
    const tip = point(bend, 0, height);
    if (curved) {
      const shoulder = point(bend * 0.49, width * 0.39, height * 0.61);
      positions.push(...left, ...right, ...shoulder, ...left, ...shoulder, ...tip);
      for (const shade of [0.65, 0.73, 0.93, 0.65, 0.93, 1.09]) colors.push(shade, shade, shade * 0.91);
    } else {
      positions.push(...left, ...right, ...tip);
      for (const shade of [0.66, 0.78, 1.06]) colors.push(shade, shade, shade * 0.91);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const tileSize = 23;
const distances = [15, 31, 58];
const detail = [1, 0.72, 0.29];
const deadBand = 2;

function grassMaterial(time, weather) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  material.onBeforeCompile = shader => {
    shader.uniforms.grassTime = time;
    shader.uniforms.grassWeather = weather;
    shader.vertexShader = 'uniform float grassTime, grassWeather;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec2 anchor = instanceMatrix[3].xz;
      float gust = sin(dot(anchor, vec2(0.32, 0.21)) - grassTime * 2.0);
      float ripple = sin(dot(anchor, vec2(-0.74, 0.47)) - grassTime * 3.25);
      float sway = (0.27 * gust + 0.09 * ripple) * (0.64 + grassWeather * 0.75);
      transformed.xz += vec2(1.0, 0.38) * sway * position.y * position.y;
      float reach = 1.0 - smoothstep(44.0, 58.0, length(anchor - cameraPosition.xz));
      transformed *= reach;
    `);
  };
  return material;
}

export function updateGrassDetail(level, distance) {
  while (level < distances.length && distance > distances[level] + deadBand) level++;
  while (level > 0 && distance < distances[level - 1] - deadBand) level--;
  return level;
}

export function makeGrassField(scene, tufts, time, weather) {
  const geometry = [grassGeometry(5, true), grassGeometry(3, false), grassGeometry(2, false)];
  const material = grassMaterial(time, weather);
  const buckets = new Map();
  const pose = new THREE.Object3D();
  for (const tuft of tufts) {
    const column = Math.floor(tuft.x / tileSize);
    const row = Math.floor(tuft.z / tileSize);
    const key = `${column},${row}`;
    if (!buckets.has(key)) buckets.set(key, { column, row, tufts: [] });
    buckets.get(key).tufts.push(tuft);
  }
  const patches = Array.from(buckets.values(), ({ column, row, tufts: items }) => {
    const mesh = new THREE.InstancedMesh(geometry[0], material, items.length);
    // The sample order is seeded. The shorter visible prefix stays spread across the whole patch.
    for (const [index, item] of items.entries()) {
      pose.position.set(item.x, item.y, item.z);
      pose.scale.set(item.sx, item.sy, item.sz);
      pose.rotation.set(0, item.rotation, 0);
      pose.updateMatrix();
      mesh.setMatrixAt(index, pose.matrix);
      mesh.setColorAt(index, item.color);
    }
    // Compute at full density with the largest mesh, then allow for shader-driven tip movement.
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 0.7;
    scene.add(mesh);
    return { mesh, minX: column * tileSize, minZ: row * tileSize, size: items.length, level: 0 };
  });
  let lastX = Infinity, lastZ = Infinity;
  return ({ x, z }) => {
    if (Math.hypot(x - lastX, z - lastZ) < 1.5) return;
    lastX = x;
    lastZ = z;
    for (const patch of patches) {
      const dx = Math.max(patch.minX - x, x - patch.minX - tileSize, 0);
      const dz = Math.max(patch.minZ - z, z - patch.minZ - tileSize, 0);
      const level = updateGrassDetail(patch.level, Math.hypot(dx, dz));
      if (level === patch.level) continue;
      patch.level = level;
      patch.mesh.visible = level < geometry.length;
      if (patch.mesh.visible) {
        patch.mesh.geometry = geometry[level];
        patch.mesh.count = Math.max(1, Math.round(patch.size * detail[level]));
      }
    }
  };
}
