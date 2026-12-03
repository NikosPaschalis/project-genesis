import * as THREE from 'three';
import { cottages, workshopRise } from './bridgekeepers-layout.js';
import { ground, waterline } from './geography.js';
import { seeded } from './surface-art.js';

const { lerp, smoothstep, euclideanModulo } = THREE.MathUtils;
export const reachDayLength = 264;
const dawnDirection = new THREE.Vector3(0.82, 0, -0.57).normalize();
const noonDirection = new THREE.Vector3(0, 0.89, 0).addScaledVector(
  new THREE.Vector3(dawnDirection.z, 0, -dawnDirection.x), 0.46,
).normalize();
const pigments = Object.fromEntries(Object.entries({
  solar: '#fff0d3', horizon: '#ffb378', lunar: '#96bfff', cloud: '#c5d6e4',
  skyDay: '#bdd3db', skyNight: '#829dbd', bounceDay: '#7d745b', bounceNight: '#4b5661',
  airDay: '#718a8b', airNight: '#3d5874', airStorm: '#708b93', darkStorm: '#4c657d',
}).map(([name, value]) => [name, new THREE.Color(value)]));

function frontHash(cell, seed) {
  let value = Math.imul(cell, 0x9e3779b9) ^ seed;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

function frontNoise(p, seed) {
  const cell = Math.floor(p);
  const t = smoothstep(p - cell, 0, 1);
  return lerp(frontHash(cell, seed), frontHash(cell + 1, seed), t);
}

export function readReachWeather(search) {
  const params = new URLSearchParams(search);
  const hourText = params.get('time');
  const seedText = params.get('seed');
  const hour = hourText?.trim() ? Number(hourText) : NaN;
  const seed = /^\d{1,10}$/.test(seedText ?? '') ? Number(seedText) : NaN;
  return { hour: Number.isFinite(hour) && hour >= 0 && hour < 24 ? hour : undefined,
    seed: seed <= 0xffffffff ? seed : undefined };
}

export function makeReachWeather({ hour = 10.1, seed = Math.floor(Math.random() * 4294967296) } = {}) {
  const scalars = ['cloud', 'rain', 'wet', 'wind', 'night', 'key', 'fill', 'haze', 'mist', 'beam'];
  const state = Object.fromEntries(scalars.map(name => [name, { value: 0 }]));
  for (const name of ['sun', 'sky', 'bounce', 'air']) state[name] = new THREE.Color();
  const sunDirection = state.sunDirection = new THREE.Vector3();
  const moonDirection = state.moonDirection = new THREE.Vector3();
  const lightDirection = state.lightDirection = new THREE.Vector3();
  const stormAir = new THREE.Color();
  const offset = frontHash(19, seed) * 3.3;
  const cloudsAt = seconds => 0.15 + frontNoise(seconds / 48 + offset, seed) * 0.79;
  function rainfallAt(seconds, cloud = cloudsAt(seconds)) {
    const moisture = frontNoise(seconds / 67 + offset * 1.24, seed ^ 0x2fee6385);
    return 0.94 * smoothstep(cloud, 0.54, 0.84) * lerp(0.25, 1, smoothstep(moisture, 0.24, 0.75));
  }
  function update(seconds) {
    const cloud = cloudsAt(seconds);
    const rain = rainfallAt(seconds, cloud);
    let residual = rain;
    for (let delay = 4; delay <= 56; delay += 4) {
      residual = Math.max(residual, rainfallAt(seconds - delay) * (1 - smoothstep(delay, 1, 58)));
    }
    const orbit = euclideanModulo((hour - 6) / 24 + seconds / reachDayLength, 1) * Math.PI * 2;
    sunDirection.copy(dawnDirection).multiplyScalar(Math.cos(orbit)).addScaledVector(noonDirection, Math.sin(orbit));
    moonDirection.copy(sunDirection).negate();
    const altitude = sunDirection.y;
    const daylight = smoothstep(altitude, -0.19, 0.21);
    const solar = smoothstep(altitude, 0.0, 0.34);
    const lunar = smoothstep(-altitude, 0.0, 0.25);
    const clearSky = 1 - cloud;
    const transmission = 1 - smoothstep(cloud, 0.20, 0.94) * 0.92;
    lightDirection.copy(altitude >= 0 ? sunDirection : moonDirection);

    state.cloud.value = cloud;
    state.rain.value = rain;
    state.wet.value = 0.08 + residual * 0.88;
    state.wind.value = 0.21 + clearSky * 0.14 + cloud * 0.23 + rain * 0.52;
    state.night.value = 1 - daylight;
    state.key.value = (2.96 * solar + 1.22 * lunar) * transmission;
    state.fill.value = lerp(0.66 + clearSky * 0.11, 1.33 + cloud * 0.23 - rain * 0.24, daylight);
    state.haze.value = 0.0038 + cloud * 0.0016 + rain * 0.0012;
    state.mist.value = 0.35 + cloud * 0.47 + rain * 0.59 + (1 - daylight) * 0.19 + residual * 0.11;
    state.beam.value = (solar * 0.93 + lunar * 0.96) * transmission;
    state.sun.copy(altitude >= 0 ? pigments.horizon : pigments.lunar);
    if (altitude >= 0) state.sun.lerp(pigments.solar, smoothstep(altitude, 0.06, 0.6));
    state.sun.lerp(pigments.cloud, cloud * 0.64);
    state.sky.copy(pigments.skyNight).lerp(pigments.skyDay, daylight).lerp(pigments.cloud, rain * 0.23);
    state.bounce.copy(pigments.bounceNight).lerp(pigments.bounceDay, daylight);
    stormAir.copy(pigments.darkStorm).lerp(pigments.airStorm, daylight);
    state.air.copy(pigments.airNight).lerp(pigments.airDay, daylight).lerp(stormAir, cloud * 0.64);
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
