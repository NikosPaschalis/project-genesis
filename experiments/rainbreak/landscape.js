import * as THREE from 'three';
import { coniferGeometry } from '../../src/conifer-forms.js';
import { makeBoughMap } from '../../src/bough-map.js';
import { cleavedSlate } from '../../src/slate-forms.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const trail = new THREE.Color('#a08a6d');
const heath = new THREE.Color('#52634b');
const moss = new THREE.Color('#758246');
const scree = new THREE.Color('#77796b');
const yAxis = new THREE.Vector3(0, 1, 0);

export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function trailX(z) {
  return 1.94 * Math.sin((z + 2.2) * 0.134) + 0.91 * Math.sin(z * 0.318);
}

export function heightAt(x, z) {
  const across = Math.abs(x - trailX(z));
  const slope = 1.85 * (1 - smoothstep(z, -22, 12)) + 0.22 * Math.sin(z * 0.24);
  const verge = smoothstep(across, 1.02, 7.5);
  const relief = Math.sin(x * 0.33 + z * 0.14) * Math.cos(z * 0.29) * 0.51;
  const ripple = Math.sin(x * 1.3 - z * 0.74) * Math.cos(z * 0.81 + x * 0.2);
  const uphill = 2.45 * smoothstep(x, 6, 14) * Math.exp(-((z - 4.0) ** 2) / 178);
  return slope + verge * (0.65 + relief) + ripple * lerp(0.032, 0.23, verge) + uphill;
}

function groundGeometry() {
  const geometry = new THREE.PlaneGeometry(145, 174, 178, 205);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -49);
  const positions = geometry.getAttribute('position');
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    positions.setY(i, heightAt(x, z));
    const weave = Math.sin(2.12 * x - 0.56 * z) * Math.sin(1.47 * x + 1.32 * z);
    const shade = Math.sin(x * 0.78 + z * 0.88) * Math.cos(z * 0.26 - x * 0.58);
    const bank = heath.clone().lerp(moss, 0.36 + shade * 0.30).lerp(scree, Math.max(0, weave * 0.36));
    const distance = Math.abs(x - trailX(z));
    const edge = smoothstep(distance + weave * 0.34 + shade * 0.20, 0.66, 2.06);
    const pigment = trail.clone().lerp(bank, edge).multiplyScalar(0.93 + weave * 0.10 + shade * 0.08);
    colors.push(pigment.r, pigment.g, pigment.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function weatheredMaterial(wetness, mode, color) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: color === undefined, roughness: 0.91 });
  if (color) material.color.set(color);
  material.onBeforeCompile = shader => {
    shader.uniforms.wetness = wetness;
    shader.uniforms.rainShelter = { value: new THREE.Vector4(station.x, station.z, station.width / 2, station.depth / 2) };
    shader.vertexShader = 'varying vec3 vSurfacePoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 weatherPoint = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        weatherPoint = instanceMatrix * weatherPoint;
      #endif
      vSurfacePoint = (modelMatrix * weatherPoint).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader = `
      varying vec3 vSurfacePoint;
      uniform float wetness;
      uniform vec4 rainShelter;
      float surfaceHash(vec3 v) {
        v = fract(v * 0.3183099 + vec3(0.13, 0.73, 0.27));
        return fract(dot(v, v.yzx + 19.19) * (v.x + v.y + v.z));
      }
      float surfaceNoise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(surfaceHash(i), surfaceHash(i + vec3(1,0,0)), u.x),
                       mix(surfaceHash(i + vec3(0,1,0)), surfaceHash(i + vec3(1,1,0)), u.x), u.y),
                   mix(mix(surfaceHash(i + vec3(0,0,1)), surfaceHash(i + vec3(1,0,1)), u.x),
                       mix(surfaceHash(i + vec3(0,1,1)), surfaceHash(i + vec3(1,1,1)), u.x), u.y), u.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 samplePoint = vSurfacePoint * ${mode === 'bark' || mode === 'wood' ? 'vec3(16.0, 0.92, 16.0)' : 'vec3(2.8, 3.4, 3.15)'};
      float stains = surfaceNoise(samplePoint);
      float grit = surfaceNoise(samplePoint * 3.8);
      float seams = surfaceNoise(vSurfacePoint * ${mode === 'stone' ? 'vec3(3.2, 0.72, 3.2)' : 'vec3(0.48, 0.6, 0.48)'});
      float dry = 0.74 + stains * 0.29 + grit * 0.16 + 0.16 * seams;
      vec2 bounds = abs(vSurfacePoint.xz - rainShelter.xy) - rainShelter.zw;
      float exposure = mix(0.10, 1.0, smoothstep(-0.15, 0.40, max(bounds.x, bounds.y)));
      float localWetness = wetness * exposure * (${mode === 'ground' ? '0.55 + 0.45 * smoothstep(0.27, 0.70, stains)' : '0.58'});
      diffuseColor.rgb *= dry * (1.0 - 0.34 * localWetness);
      ${mode === 'stone' ? `
        vec3 surfaceNormal = normalize(cross(dFdx(vSurfacePoint), dFdy(vSurfacePoint)));
        float deposit = smoothstep(0.37, 0.85, surfaceNormal.y) * smoothstep(0.37, 0.85, seams);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.147, 0.066), 0.58 * deposit);
        float strata = fract(dot(vSurfacePoint, vec3(0.13, 1.17, -0.21)) + 0.18 * seams);
        float mineral = 1.0 - smoothstep(0.02, 0.13, abs(strata - 0.42));
        diffuseColor.rgb *= 1.0 + mineral * (0.18 + grit * 0.15);
      ` : ''}
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.28 + 0.31 * grit, localWetness);
    `);
  };
  material.customProgramCacheKey = () => `rainbreak-${mode}`;
  return material;
}

function batch(scene, geometry, material, transforms, casts = true) {
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const object = new THREE.Object3D();
  for (const [i, { x, y, z, sx, sy, sz, angle, pitch = 0, roll = 0, color }] of transforms.entries()) {
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    object.rotation.set(pitch, angle, roll);
    object.updateMatrix();
    mesh.setMatrixAt(i, object.matrix);
    if (color) mesh.setColorAt(i, color);
  }
  mesh.castShadow = casts;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function place(x, z, sx, sy, sz, angle = 0, bury = 0, pitch = 0, roll = 0) {
  return { x, y: heightAt(x, z) - bury, z, sx, sy, sz, angle, pitch, roll };
}

function cliffForms(scene, material) {
  const formations = [
    [-10.85, 2.8, 3.75, 12.5, 4.5, 0.16, 0.7], [-9.7, 0.9, 2.7, 9.1, 3.2, 0.18, 0.3],
    [-8.5, -4.65, 2.9, 8.3, 3.05, -0.24, 0.15], [-9.1, -8.2, 3.05, 10.8, 3.4, 0.34, 0.3],
    [-11.4, -13.1, 4.75, 11.7, 5.9, 0.5, 0.5], [-14.0, -22.0, 7.2, 14.4, 7.0, -0.7, 0.45],
    [-18.1, -30.0, 8.2, 20.0, 10.1, 0.6, 0.5], [7.6, -6.1, 2.45, 5.2, 3.1, -0.64, 0.68],
    [10.55, -9.15, 3.2, 7.0, 4.1, 0.37, 0.7], [13.65, -14.6, 4.7, 8.4, 5.3, 0.4, 0.6],
    [16.5, -24.9, 4.7, 10.9, 5.4, 0.9, 0.48],
    [18.5, -30.5, 7.8, 12.4, 8.1, 0.3, 0.5], [27.5, -37, 8.2, 15.9, 8.3, 0.18, 0.3],
  ];
  const cliffs = formations.map(([x, z, sx, sy, sz, face, bury], i) =>
    place(x, z, sx, sy, sz, face, bury, Math.sin(i * 3.4) * 0.085, Math.cos(i * 2.6) * 0.10));
  const random = randomFrom(202);
  const screeStones = [[-3.1, 8.25, 1.28, 1.42, 1.0, 0.0], [-4.6, 4.2, 1.65, 1.42, 1.85, 0.64],
    [3.4, 4.3, 1.25, 0.98, 1.45, 0.12], [5.3, 0.6, 1.7, 2.0, 2.0, -0.41],
    [-3.6, -4.1, 1.2, 1.8, 1.42, 0.73], [2.4, -10.6, 1.65, 1.70, 1.55, -0.15],
    [-4.15, -21.2, 1.51, 1.70, 1.20, 0.5]].map(stone => place(...stone, 0.2));
  for (let i = 0; i < 153; i++) {
    const z = lerp(15.8, -46.5, random());
    const side = i % 2 ? -1 : 1;
    const x = trailX(z) + side * lerp(1.46, 11, random() ** 2.2);
    const scale = lerp(0.08, 0.99, random() ** 3.0);
    screeStones.push(place(x, z, scale, scale * lerp(0.38, 0.96, random()), scale * 0.73, random() * Math.PI, scale * 0.18));
  }
  const far = [];
  for (let i = 0; i < 28; i++) {
    const x = (i % 14 - 6.5) * 8 + random() * 5;
    const z = (i < 14 ? -61 : -98) - 13 * random();
    const saddle = 1 - 0.50 * Math.exp(-((x - 3) ** 2) / 210);
    const height = (7 + random() * 19 + (i < 14 ? 0 : 13)) * saddle;
    far.push(place(x, z, 7 + random() * 5, height, 7 + random() * 5, random() * Math.PI, 1.4));
  }
  batch(scene, cleavedSlate(), material, cliffs.concat(far));
  batch(scene, cleavedSlate(true), material, screeStones);
}

function forest(scene, wood) {
  const random = randomFrom(553);
  const spread = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.93 });
  const atlas = makeBoughMap();
  atlas.anisotropy = 4;
  const cards = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.40, side: THREE.DoubleSide, roughness: 0.92 });
  const painted = coniferGeometry(45, true);
  const open = coniferGeometry(64);
  const groupedTrees = [place(-4.2, 8.6, 1.05, 1.75, 1.14, 1.62, 0.15),
    place(4.05, 0.3, 0.92, 1.67, 1.14, -0.38, 0.10), place(-4.1, -7.9, 0.92, 1.47, 0.8, 0.25),
    place(4.65, -12.8, 1.09, 1.6, 0.89, 1.82), place(-5.4, -17.9, 0.85, 1.6, 0.76, 2.7),
    place(1.8, -30.9, 0.87, 1.60, 0.97, 0.44), place(5.85, 6.2, 0.84, 1.51, 0.94, 2.44, 0.14),
    place(-5.5, 1.2, 0.79, 1.65, 1.1, 0.8), place(9.4, -1.6, 0.81, 1.48, 0.92, 0.84, 0.15),
    place(13.45, -5.3, 0.89, 1.33, 0.76, 2.76, 0.08), place(16.2, -8.8, 0.62, 1.22, 0.80, 1.76, 0.12)];
  const openTrees = [place(4.45, -5.3, 0.69, 1.53, 0.79, 1.7),
    place(-2.87, -12.5, 0.80, 1.49, 0.71, 2.7), place(4.7, -21.8, 0.78, 1.18, 0.91, -0.55),
    place(-5.0, -26.8, 0.85, 1.12, 0.89, -1.02), place(7.5, -1.3, 0.66, 1.22, 0.68, 0.57),
    place(11.9, -2.35, 0.54, 1.29, 0.59, 2.20, 0.10)];
  for (let i = 0; i < 53; i++) {
    const z = lerp(-13, -71, random());
    const bank = i % 2 ? -1 : 1;
    const x = trailX(z) + bank * lerp(3.9, 26, random());
    const size = lerp(0.65, 1.64, random());
    const instance = place(x, z, size * lerp(0.55, 0.90, random()), size * 1.12, size * 0.75,
      random() * Math.PI * 2, 0.13, lerp(-0.09, 0.09, random()), lerp(-0.14, 0.14, random()));
    (z > -33 && i % 3 === 0 ? groupedTrees : openTrees).push(instance);
  }
  const trunks = openTrees.filter((_, i) => i > 5 && i % 7 === 0);
  const live = openTrees.filter(instance => !trunks.includes(instance));
  batch(scene, painted.wood, wood, groupedTrees);
  batch(scene, painted.cards, cards, groupedTrees);
  batch(scene, open.wood, wood, openTrees);
  batch(scene, open.ribbons, spread, live);
  open.needles.dispose();
  open.cards.dispose();
}

function grassGeometry() {
  const random = randomFrom(736);
  const positions = [];
  const colors = [];
  const base = new THREE.Color('#394831');
  const tip = new THREE.Color('#9c9b5b');
  for (let i = 0; i < 9; i++) {
    const heading = random() * Math.PI * 2;
    const x = Math.cos(heading);
    const z = Math.sin(heading);
    const dx = x * random() * 0.16;
    const dz = z * random() * 0.16;
    const height = lerp(0.17, 0.46, random());
    const width = lerp(0.014, 0.028, random());
    const bend = lerp(0.06, 0.20, random());
    const left = [dx + z * width, 0.0, dz - x * width];
    const right = [dx - z * width, 0.0, dz + x * width];
    const middle = [dx + x * bend * 0.42, height * 0.61, dz + z * bend * 0.42];
    const end = [dx + x * bend, height, dz + z * bend];
    const tone = base.clone().lerp(tip, lerp(0.28, 0.80, random()));
    positions.push(...left, ...right, ...middle, ...right, ...end, ...middle,
      ...middle, ...end, ...left);
    for (const color of [base, base, tone, base, tip, tone, tone, tip, base]) colors.push(color.r, color.g, color.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function groundCover(scene, wind) {
  const random = randomFrom(14);
  const grasses = [];
  const ferns = [[-1.82, 10.1, 0.82], [2.28, 3.55, 1.20], [-1.76, -5.8, 0.92],
    [2.1, -6.5, 1.17], [-1.86, -9.1, 0.85], [1.73, -13.1, 0.85], [1.58, -20.5, 1.18]]
    .map(([offset, z, s], i) => place(trailX(z) + offset, z, s, s, s, i * 2.4, 0.045));
  for (let cluster = 0; cluster < 109; cluster++) {
    const centerZ = lerp(17, -48, random());
    const centerX = trailX(centerZ) + (cluster % 2 ? 1 : -1) * lerp(1.48, 11, random() ** 1.9);
    const radius = lerp(0.25, 2.9, random());
    const color = new THREE.Color().setRGB(lerp(0.75, 1.10, random()), lerp(0.71, 1.0, random()), 0.79);
    for (let i = 0; i < 14; i++) {
      const z = centerZ + (random() - 0.5) * radius;
      const x = centerX + (random() - 0.5) * radius;
      if (Math.abs(x - trailX(z)) < 1.16) continue;
      const s = lerp(0.43, 1.67, random() ** 2);
      grasses.push({ ...place(x, z, s, s, s, random() * Math.PI * 2, 0.06), color });
    }
    if (cluster % 3 === 0 && Math.abs(centerX - trailX(centerZ)) < 6.6) {
      const size = lerp(0.39, 1.22, random());
      ferns.push(place(centerX, centerZ, size, size, size, random() * Math.PI * 2, 0.045));
    }
  }
  batch(scene, grassGeometry(), groundCoverMaterial(wind, 0.91), grasses, false);
  batch(scene, fernGeometry(), groundCoverMaterial(wind, 0.74), ferns, false);
}

function groundCoverMaterial(wind, roughness) {
  const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness });
  material.onBeforeCompile = shader => {
    shader.uniforms.wind = wind;
    shader.vertexShader = 'uniform vec2 wind;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 worldPoint = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
      float phase = worldPoint.x * 0.37 + worldPoint.z * 0.51 - wind.x * 2.4;
      float bend = transformed.y * transformed.y * (0.32 + 0.68 * sin(phase)) * wind.y;
      vec3 direction = normalize(vec3(0.82, 0.0, 0.48));
      vec3 localWind = transpose(mat3(modelMatrix * instanceMatrix)) * direction;
      transformed += normalize(localWind) * bend * 0.39;
      #include <project_vertex>
    `);
  };
  return material;
}

function fernGeometry() {
  const points = [];
  const colors = [];
  const random = randomFrom(76);
  const base = new THREE.Color('#4c683a');
  const tip = new THREE.Color('#9c9e57');
  for (let i = 0; i < 9; i++) {
    const azimuth = i * 2.4;
    const heading = new THREE.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
    const side = new THREE.Vector3(-heading.z, 0, heading.x);
    const length = lerp(0.42, 0.78, random());
    const rise = lerp(0.22, 0.51, random());
    for (let j = 0; j < 11; j++) {
      const t = (j + 1) / 12;
      const root = heading.clone().multiplyScalar(t * length);
      root.y = Math.sin(t * 2.34) * rise + t * 0.16;
      const width = Math.pow(Math.sin(t * Math.PI), 0.74) * length * lerp(0.15, 0.28, random());
      for (const sign of [-1, 1]) {
        const leaf = root.clone().addScaledVector(side, width * sign).addScaledVector(heading, length * 0.19);
        leaf.y += width * 0.18;
        const front = root.clone().lerp(leaf, 0.42).addScaledVector(heading, length * 0.05);
        const back = root.clone().lerp(leaf, 0.43).addScaledVector(heading, -length * 0.028);
        for (const vertex of [root, front, back, front, leaf, back]) points.push(vertex.x, vertex.y, vertex.z);
        const color = base.clone().lerp(tip, t * 0.73 + random() * 0.16);
        for (const pigment of [base, color, color, color, tip, color]) colors.push(pigment.r, pigment.g, pigment.b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export const station = { x: trailX(-18.2) + 0.14, z: -18.2, width: 4.7, depth: 4.0 };
station.y = heightAt(station.x, station.z) + 0.06;

function weatherStation(scene, wetness) {
  const group = new THREE.Group();
  group.position.set(station.x, station.y, station.z);
  scene.add(group);
  const wood = ['#604632', '#775639', '#593e2c', '#866043'].map(color => weatheredMaterial(wetness, 'wood', color));
  const roof = ['#395653', '#416461', '#496661', '#405754'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.56, metalness: 0.19 }));
  const iron = new THREE.MeshStandardMaterial({ color: '#383e3b', roughness: 0.49, metalness: 0.45 });
  const tarnish = new THREE.MeshStandardMaterial({ color: '#71543a', roughness: 0.46, metalness: 0.53 });
  const flame = new THREE.MeshStandardMaterial({ color: '#ffc978', emissive: '#ff9b37', emissiveIntensity: 2.60 });

  function part(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function box(x, y, z, width, height, depth, material) {
    return part(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }
  function beam(a, b, size, material) {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const delta = to.clone().sub(from);
    const mid = from.lerp(to, 0.5);
    const mesh = box(mid.x, mid.y, mid.z, size, delta.length(), size, material);
    mesh.quaternion.setFromUnitVectors(yAxis, delta.normalize());
  }
  for (const [x, z, top] of [[-2.05, 1.72, 2.92], [2.05, 1.72, 2.53], [-2.05, -1.68, 2.92], [2.05, -1.68, 2.53]]) {
    box(x, 0.08, z, 0.49, 0.41, 0.48, iron);
    beam([x, 0.23, z], [x, top, z], 0.24, wood[1]);
    beam([x, top - 0.83, z], [x * 0.71, top - 0.10, z], 0.12, wood[2]);
    beam([x, top - 0.62, z], [x, top - 0.12, z * 0.55], 0.12, wood[0]);
    for (const y of [0.29, top - 0.18]) box(x, y, z, 0.26, 0.07, 0.26, iron);
  }
  for (const z of [-1.77, -0.57, 0.64, 1.77]) beam([-2.36, 2.95, z], [2.36, 2.53, z], 0.17, wood[1]);
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.43;
    const y = 2.84 - x * 0.088;
    const panel = box(x, y, 0.06, 0.435, 0.065, 4.62 - (i % 3) * 0.032, roof[i % 4]);
    panel.rotation.z = -0.088;
    box(x + 0.209, y + 0.035, 0.055, 0.035, 0.052, 4.60, roof[0]).rotation.z = -0.088;
  }
  beam([-2.62, 3.0, 2.37], [2.6, 2.55, 2.37], 0.11, roof[1]);
  for (let i = 0; i < 9; i++) box(-1.83 + i * 0.455, 0.045 + (i % 3) * 0.006, -0.04, 0.442, 0.075, 3.38, wood[i % 4]);
  box(-1.29, 0.52, -1.19, 1.43, 0.11, 0.47, wood[3]);
  for (const x of [-1.83, -0.76]) beam([x, 0.1, -1.19], [x, 0.5, -1.19], 0.11, wood[0]);
  for (const x of [-1.77, -1.35, -0.91]) box(x, 1.24, -1.78, 0.41, 0.16, 0.09, wood[1]);
  for (const z of [-1.25, -0.83, -0.41]) box(-2.04, 1.52, z, 0.09, 0.13, 0.40, wood[2]);

  // The roof falls toward a collector on the open side of the shelter.
  beam([2.62, 2.52, -2.29], [2.62, 2.45, 2.34], 0.11, tarnish);
  beam([2.62, 2.45, 2.34], [2.71, 2.42, 2.52], 0.075, tarnish);
  for (let i = 0; i < 13; i++) {
    const link = part(new THREE.TorusGeometry(0.035, 0.010, 5, 9), tarnish, 2.71, 2.37 - i * 0.081, 2.50);
    link.rotation.y = (i % 2) * Math.PI / 2;
  }
  const tank = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0.04), new THREE.Vector2(0.25, 0.04), new THREE.Vector2(0.30, 0.15),
    new THREE.Vector2(0.324, 0.57), new THREE.Vector2(0.316, 0.81), new THREE.Vector2(0.338, 0.86),
    new THREE.Vector2(0.315, 0.90), new THREE.Vector2(0.292, 0.86), new THREE.Vector2(0.28, 0.72),
    new THREE.Vector2(0.0, 0.72),
  ], 12);
  part(tank, tarnish, 2.71, 0.48, 2.50);
  for (const y of [0.71, 1.22]) {
    part(new THREE.CylinderGeometry(0.331, 0.332, 0.05, 12, 1, true), iron, 2.71, y, 2.5);
  }
  const basin = new THREE.MeshStandardMaterial({ color: '#3d5455', roughness: 0.21, metalness: 0.31 });
  part(new THREE.CylinderGeometry(0.281, 0.281, 0.011, 12), basin, 2.71, 1.235, 2.5);
  for (const x of [2.5, 2.92]) {
    beam([x, 0.08, 2.34], [x, 0.50, 2.34], 0.12, wood[0]);
    beam([x, 0.08, 2.68], [x, 0.50, 2.68], 0.12, wood[0]);
  }
  box(2.71, 0.46, 2.51, 0.62, 0.11, 0.56, wood[1]);

  const lx = 1.62;
  const lz = 1.78;
  beam([2.04, 2.37, 1.74], [lx, 2.33, lz], 0.044, iron);
  beam([lx, 2.33, lz], [lx, 2.09, lz], 0.024, iron);
  part(new THREE.CylinderGeometry(0.04, 0.145, 0.11, 6), tarnish, lx, 2.05, lz);
  part(new THREE.CylinderGeometry(0.105, 0.093, 0.24, 6), flame, lx, 1.89, lz).castShadow = false;
  part(new THREE.CylinderGeometry(0.13, 0.105, 0.06, 6), iron, lx, 1.74, lz);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const u = lx + Math.sin(a) * 0.106;
    const v = lz + Math.cos(a) * 0.106;
    beam([u, 1.76, v], [u, 2.02, v], 0.014, iron);
  }
  const light = new THREE.PointLight('#ffb15e', 14, 9, 2);
  light.position.set(lx, 1.87, lz + 0.07);
  group.add(light);
  const lantern = light.position.clone().add(group.position);
  return { light, lantern };
}

function puddles(scene) {
  const material = new THREE.MeshPhysicalMaterial({ color: '#4e605b', roughness: 0.31, metalness: 0.28,
    clearcoat: 0.85, clearcoatRoughness: 0.17, transparent: true, opacity: 0.0, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 vPuddleUv;\n' + shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vPuddleUv = uv;
    `);
    shader.fragmentShader = 'varying vec2 vPuddleUv;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `
      diffuseColor.a *= 1.0 - smoothstep(0.71, 0.99, length(vPuddleUv * 2.0 - 1.0));
      #include <alphatest_fragment>
    `);
  };
  const random = randomFrom(97);
  for (const [z, offset, sx, sz] of [[9.5, 0.32, 0.74, 1.17], [5.1, -0.44, 0.53, 0.80],
    [0.1, 0.33, 0.63, 1.02], [-5.7, -0.25, 0.63, 0.79], [-10.6, 0.31, 0.61, 0.9], [-15.4, 0.13, 0.63, 0.77]]) {
    const x = trailX(z) + offset;
    const geometry = new THREE.CircleGeometry(1, 16);
    geometry.rotateX(-Math.PI / 2);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const twist = lerp(0.72, 1.14, random());
      const u = x + position.getX(i) * sx * twist;
      const v = z + position.getZ(i) * sz * twist;
      position.setXYZ(i, u, heightAt(u, v) + 0.024, v);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return material;
}

export function buildPass(scene, wetness, wind) {
  const ground = new THREE.Mesh(groundGeometry(), weatheredMaterial(wetness, 'ground'));
  ground.receiveShadow = true;
  scene.add(ground);
  cliffForms(scene, weatheredMaterial(wetness, 'stone'));
  forest(scene, weatheredMaterial(wetness, 'bark'));
  groundCover(scene, wind);
  return { ...weatherStation(scene, wetness), puddles: puddles(scene) };
}

export function stormParticles(scene) {
  const random = randomFrom(111);
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const seeds = [];
  const bases = [];
  for (let i = 0; i < 4700; i++) {
    const z = lerp(-33, 19, random());
    const x = lerp(-19, 19, random());
    const floor = heightAt(x, z);
    const shelter = Math.abs(x - station.x) < station.width / 2 && Math.abs(z - station.z) < station.depth / 2;
    const phase = random();
    const size = lerp(0.135, 0.33, random());
    positions.push(x, floor, z, x, floor, z);
    seeds.push(phase, 0, size, phase, 1, size);
    bases.push(shelter ? station.y + 2.82 : floor, shelter ? station.y + 2.82 : floor);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('drop', new THREE.Float32BufferAttribute(seeds, 3));
  geometry.setAttribute('elevation', new THREE.Float32BufferAttribute(bases, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { seconds: { value: 0 }, amount: { value: 0 }, wind: { value: new THREE.Vector2(0.51, 0.27) },
      shelter: { value: new THREE.Vector4(station.x, station.z, station.width / 2, station.depth / 2) },
      roof: { value: station.y + 2.61 } },
    vertexShader: `
      uniform float seconds;
      uniform vec2 wind;
      uniform vec4 shelter;
      uniform float roof;
      attribute vec3 drop;
      attribute float elevation;
      varying float visibility;
      void main() {
        float progress = fract(drop.x - seconds * (1.21 + drop.x * 0.34));
        float height = progress * 8.8;
        vec3 p = position;
        p.y = elevation + height + drop.y * drop.z;
        p.xz += wind * (-height * 0.27 + drop.y * 0.10);
        vec4 eye = modelViewMatrix * vec4(p, 1.0);
        float distanceFromEye = length(eye.xyz);
        visibility = smoothstep(0.95, 4.3, distanceFromEye) * (1.0 - smoothstep(11.0, 25.0, distanceFromEye));
        visibility *= smoothstep(0.02, 0.10, progress) * (1.0 - smoothstep(0.85, 1.0, progress));
        visibility *= mix(0.60, 1.0, drop.y);
        vec2 cover = abs(p.xz - shelter.xy) - shelter.zw;
        if (max(cover.x, cover.y) < 0.0 && p.y < roof) visibility = 0.0;
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: `
      varying float visibility;
      uniform float amount;
      void main() { gl_FragColor = vec4(0.43, 0.52, 0.55, 0.32 * visibility * amount); }
    `,
  });
  const mesh = new THREE.LineSegments(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
