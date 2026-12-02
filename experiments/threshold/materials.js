import { MeshStandardNodeMaterial } from 'three/webgpu';
import { attribute, cameraPosition, color, mix, mx_noise_float, normalWorld, positionWorld, smoothstep, vec2, vec3 } from 'three/tsl';

export const eave = -1.32;

export function shorelineSurfaces(wet) {
  const noise = mx_noise_float(positionWorld.mul(vec3(2.4, 3.4, 2.4)));
  const roofRunoff = smoothstep(0, 0.62, positionWorld.z.negate().add(eave).add(noise.mul(0.21)));
  const beyondPosts = smoothstep(1.63, 2.19, positionWorld.x.abs());
  const exposure = roofRunoff.max(beyondPosts);
  const pooling = smoothstep(-0.2, 0.28, noise.add(normalWorld.y.mul(0.18)));
  const damp = wet.mul(exposure).mul(mix(0.30, 1, pooling));

  const stone = new MeshStandardNodeMaterial();
  const planeGrain = mx_noise_float(positionWorld.mul(vec3(3.0, 14.0, 3.4))).mul(0.18).add(1);
  stone.colorNode = attribute('color', 'vec3').mul(planeGrain).mul(mix(1, 0.64, damp));
  stone.roughnessNode = mix(0.9, 0.23, damp);

  const bed = new MeshStandardNodeMaterial();
  const tread = smoothstep(0.56, 1.50, positionWorld.x.abs().add(noise.mul(0.21)));
  const grain = mx_noise_float(positionWorld.mul(vec3(33, 3, 37))).mul(0.14).add(1);
  bed.colorNode = mix(color('#8b7b62'), color('#55594b'), tread)
    .mul(noise.mul(0.25).add(1)).mul(grain).mul(mix(1, 0.64, damp));
  bed.roughnessNode = mix(0.94, 0.53, damp);

  const wood = new MeshStandardNodeMaterial({ roughness: 0.87 });
  const fiber = mx_noise_float(positionWorld.mul(vec3(24, 2.6, 24)));
  wood.colorNode = mix(color('#342b21'), color('#655344'), fiber.mul(0.39).add(0.56));
  return { stone, bed, wood };
}

export function waterSurface(time, rain) {
  const water = new MeshStandardNodeMaterial({ roughness: 0.54, metalness: 0.12 });
  const drift = positionWorld.z.mul(1.4).add(positionWorld.x.mul(0.36)).sub(time.mul(0.42)).sin();
  const bands = mx_noise_float(positionWorld.mul(vec3(0.82, 0.2, 1.85)).add(drift.mul(0.16)));
  const colorMix = smoothstep(-0.15, 0.68, bands);
  const grid = positionWorld.xz.mul(2.4);
  const seed = grid.floor().dot(vec2(127.1, 311.7)).sin().mul(43758.54).fract();
  const origin = vec2(seed, seed.mul(15.91).fract()).mul(0.48).add(0.26);
  const age = time.mul(1.2).add(seed).fract();
  const radius = age.mul(0.21).add(0.035);
  const ring = smoothstep(0.011, 0.044, grid.fract().sub(origin).length().sub(radius).abs()).oneMinus();
  const near = smoothstep(8.5, 23, cameraPosition.sub(positionWorld).length()).oneMinus();
  const activeCell = smoothstep(0.29, 0.51, seed);
  const impacts = ring.mul(age.oneMinus()).mul(activeCell).mul(near).mul(rain).mul(0.21);
  water.colorNode = mix(color('#486871'), color('#9aadb0'), colorMix.mul(0.26).add(impacts));
  return water;
}
