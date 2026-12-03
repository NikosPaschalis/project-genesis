import * as THREE from 'three';
import { cottages, workshopRise } from './bridgekeepers-layout.js';
import { ground, waterline } from './geography.js';
import { seeded } from './surface-art.js';

const { lerp, smoothstep } = THREE.MathUtils;
const moods = {
  sunbreak: { cloud: 0.21, rain: 0, wet: 0.12, night: 0, key: 3.08, fill: 1.30, haze: 0.0039, mist: 0.53, beam: 0.87,
    sun: '#ffe1a4', sky: '#c2d7de', bounce: '#80765b', air: '#6f8b86' },
  overcast: { cloud: 0.79, rain: 0, wet: 0.34, night: 0, key: 0.67, fill: 1.62, haze: 0.0051, mist: 1.03, beam: 0.14,
    sun: '#d3e2e8', sky: '#c0d8e6', bounce: '#6e7667', air: '#7e9799' },
  rain: { cloud: 0.95, rain: 0.94, wet: 0.96, night: 0, key: 0.28, fill: 1.28, haze: 0.0065, mist: 1.63, beam: 0.04,
    sun: '#c0d4e5', sky: '#aecbda', bounce: '#606752', air: '#68858b' },
  moon: { cloud: 0.48, rain: 0, wet: 0.43, night: 1, key: 1.49, fill: 0.71, haze: 0.0051, mist: 1.08, beam: 1.10,
    sun: '#8bbfff', sky: '#9ab9d3', bounce: '#47564b', air: '#4c6a84' },
};
const wetSun = { ...moods.sunbreak, wet: 0.69, cloud: 0.33, mist: 1.04 };
const weatherCycle = [[0, moods.sunbreak], [13, moods.sunbreak], [26, moods.overcast], [45, moods.rain],
  [60, moods.rain], [78, wetSun], [98, moods.sunbreak], [120, moods.sunbreak]];
const colorNames = ['sun', 'sky', 'bounce', 'air'];
for (const mood of [...Object.values(moods), wetSun]) {
  for (const name of colorNames) mood[name] = new THREE.Color(mood[name]);
}

export function readReachWeather(search) {
  const preset = new URLSearchParams(search).get('weather');
  return Object.hasOwn(moods, preset) ? preset : null;
}

export function makeReachWeather(preset) {
  const scalars = ['cloud', 'rain', 'wet', 'night', 'key', 'fill', 'haze', 'mist', 'beam'];
  const state = Object.fromEntries(scalars.map(name => [name, { value: moods.sunbreak[name] }]));
  for (const name of colorNames) state[name] = new THREE.Color();
  function update(seconds) {
    let a = moods[preset] ?? moods.sunbreak;
    let b = a;
    let t = 0;
    if (!preset) {
      const time = Math.max(0, seconds) % 120;
      const next = weatherCycle.findIndex(([end]) => end > time);
      const [startTime, start] = weatherCycle[next - 1];
      const [endTime, end] = weatherCycle[next];
      a = start;
      b = end;
      t = smoothstep(time, startTime, endTime);
    }
    for (const name of scalars) state[name].value = lerp(a[name], b[name], t);
    for (const name of colorNames) state[name].copy(a[name]).lerp(b[name], t);
  }
  update(0);
  return { ...state, update };
}

const roofRectangles = { value: cottages.map(cottage =>
  new THREE.Vector4(cottage.x, cottage.z, cottage.width / 2 + 0.32, cottage.depth / 2 + 0.36)) };
const roofAxes = { value: cottages.map(cottage => new THREE.Vector2(Math.cos(cottage.yaw), Math.sin(cottage.yaw))) };
const roofHeights = { value: cottages.map(cottage =>
  ground(cottage.x, cottage.z) + cottage.wall + (cottage.inhabited ? workshopRise : 0)) };
const roofs = `
  uniform vec4 roofRectangles[${cottages.length}];
  uniform vec2 roofAxes[${cottages.length}];
  float roofEdge(vec2 p, int i) {
    vec2 delta = p - roofRectangles[i].xy;
    vec2 axis = roofAxes[i];
    vec2 local = vec2(dot(delta, vec2(axis.x, -axis.y)), dot(delta, axis.yx));
    vec2 margin = abs(local) - roofRectangles[i].zw;
    return max(margin.x, margin.y);
  }
`;

export function wetSurface(material, wetness, { cover = true, strata = false } = {}) {
  const baseCompile = material.onBeforeCompile;
  const baseKey = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    baseCompile.call(this, shader, renderer);
    shader.uniforms.reachWetness = wetness;
    if (cover) Object.assign(shader.uniforms, { roofRectangles, roofAxes });
    shader.vertexShader = 'varying vec3 vWeatherPoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 weatherPoint = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        weatherPoint = instanceMatrix * weatherPoint;
      #endif
      vWeatherPoint = (modelMatrix * weatherPoint).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader = `
      varying vec3 vWeatherPoint;
      uniform float reachWetness;
      ${cover ? roofs : ''}
    ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float rainExposure = 1.0;
      ${cover ? `for (int i = 0; i < ${cottages.length}; i++) {
        rainExposure = min(rainExposure, mix(0.10, 1.0, smoothstep(-0.15, 0.66, roofEdge(vWeatherPoint.xz, i))));
      }` : ''}
      float grain = sin(dot(vWeatherPoint, vec3(3.2, 1.9, -2.3))) * sin(dot(vWeatherPoint, vec3(2.1, 0.8, 2.8)));
      float exposedWater = reachWetness * rainExposure * (0.78 + 0.15 * grain);
      diffuseColor.rgb *= 1.0 - 0.36 * exposedWater;
      roughnessFactor = mix(roughnessFactor, 0.24 + 0.18 * grain * grain, exposedWater);
      ${strata ? `
        vec3 face = normalize(cross(dFdx(vWeatherPoint), dFdy(vWeatherPoint)));
        float stain = sin(dot(vWeatherPoint, vec3(0.72, 0.45, -1.02)));
        float moss = smoothstep(0.39, 0.85, face.y) * smoothstep(0.21, 0.88, stain);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.15, 0.067) * (1.0 - 0.35 * exposedWater), moss * 0.42);
        float seam = fract(dot(vWeatherPoint, vec3(0.22, 1.60, -0.29)) + grain * 0.06);
        diffuseColor.rgb *= 1.0 + 0.26 * (1.0 - smoothstep(0.025, 0.15, abs(seam - 0.43)));
      ` : ''}
    `);
  };
  material.customProgramCacheKey = () => `${baseKey}:reach-wet:${cover}:${strata}`;
  return material;
}

export function makeReachRain(scene, time, rain) {
  const tileSize = 9;
  const tileRadius = 2;
  const dropsPerTile = 164;
  const count = (tileRadius * 2 + 1) ** 2 * dropsPerTile;
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.Float32BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const drops = new THREE.Float32BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('drop', drops);
  const material = new THREE.ShaderMaterial({
    uniforms: { seconds: time, rain, roofRectangles, roofAxes, roofHeights },
    depthWrite: false,
    transparent: true,
    vertexShader: `
      uniform float seconds;
      uniform float rain;
      uniform float roofHeights[${cottages.length}];
      ${roofs}
      attribute vec3 drop;
      varying float visibility;
      void main() {
        float phase = fract(drop.x - seconds * (1.15 + drop.x * 0.29));
        float height = phase * 8.5;
        vec3 p = position;
        p.y += height + drop.y * drop.z;
        p.xz += vec2(0.91, 0.49) * (-height * 0.25 + drop.y * 0.083);
        float cover = 1.0;
        for (int i = 0; i < ${cottages.length}; i++) {
          if (p.y < roofHeights[i]) cover = min(cover, smoothstep(-0.23, 0.08, roofEdge(p.xz, i)));
        }
        vec4 eye = modelViewMatrix * vec4(p, 1.0);
        float dist = length(eye.xyz);
        float nearAndFar = smoothstep(1.0, 3.3, dist) * (1.0 - smoothstep(11.0, 21.0, dist));
        float dropDensity = smoothstep(drop.x * 0.61, drop.x * 0.61 + 0.2, rain);
        visibility = cover * nearAndFar * dropDensity * mix(0.52, 1.0, drop.y);
        visibility *= smoothstep(0.01, 0.10, phase) * (1.0 - smoothstep(0.88, 1.0, phase));
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: `
      varying float visibility;
      void main() { gl_FragColor = vec4(0.48, 0.61, 0.66, 0.31 * visibility); }
    `,
  });
  const mesh = new THREE.LineSegments(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  scene.add(mesh);
  let column = Infinity;
  let row = Infinity;
  return ({ x, z }) => {
    mesh.visible = rain.value > 0.035;
    if (!mesh.visible) return;
    const nextColumn = Math.floor(x / tileSize);
    const nextRow = Math.floor(z / tileSize);
    if (nextColumn === column && nextRow === row) return;
    column = nextColumn;
    row = nextRow;
    let index = 0;
    for (let j = row - tileRadius; j <= row + tileRadius; j++) {
      for (let i = column - tileRadius; i <= column + tileRadius; i++) {
        const random = seeded(Math.imul(i, 73856093) ^ Math.imul(j, 19349663));
        for (let k = 0; k < dropsPerTile; k++) {
          const x = (i + random()) * tileSize;
          const z = (j + random()) * tileSize;
          const y = Math.max(ground(x, z), waterline);
          const phase = random();
          const length = lerp(0.15, 0.35, random());
          for (let end = 0; end < 2; end++) {
            positions.setXYZ(index, x, y, z);
            drops.setXYZ(index++, phase, end, length);
          }
        }
      }
    }
    positions.needsUpdate = true;
    drops.needsUpdate = true;
  };
}
