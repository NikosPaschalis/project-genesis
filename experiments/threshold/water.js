import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import {
  cameraPosition, color, mix, mx_noise_float, positionWorld, reflector, smoothstep, vec2, vec3,
} from 'three/tsl';

export const waterline = -0.24;
export const bank = {
  low: -7.3, high: -4.7, bendScale: 0.63, bendFrequency: 0.71, bottom: -0.75,
  vergeStart: 1.2, vergeEnd: 4.3, vergeHeight: 0.25, vergeRelief: 0.18,
};

function impactRings(time, rain, distance) {
  const grid = positionWorld.xz.mul(2.4);
  const seed = grid.floor().dot(vec2(127.1, 311.7)).sin().mul(43758.54).fract();
  const origin = vec2(seed, seed.mul(15.91).fract()).mul(0.48).add(0.26);
  const age = time.mul(1.2).add(seed).fract();
  const radius = age.mul(0.21).add(0.035);
  const ring = smoothstep(0.011, 0.044, grid.fract().sub(origin).length().sub(radius).abs()).oneMinus();
  const near = smoothstep(8.5, 23, distance).oneMinus();
  const activeCell = smoothstep(0.29, 0.51, seed);
  return ring.mul(age.oneMinus()).mul(activeCell).mul(near).mul(rain).mul(0.21);
}

export function originalWater(time, rain) {
  const water = new MeshStandardNodeMaterial({ roughness: 0.54, metalness: 0.12 });
  const drift = positionWorld.z.mul(1.4).add(positionWorld.x.mul(0.36)).sub(time.mul(0.42)).sin();
  const bands = mx_noise_float(positionWorld.mul(vec3(0.82, 0.2, 1.85)).add(drift.mul(0.16)));
  const colorMix = smoothstep(-0.15, 0.68, bands);
  const impacts = impactRings(time, rain, cameraPosition.sub(positionWorld).length());
  water.colorNode = mix(color('#486871'), color('#9aadb0'), colorMix.mul(0.26).add(impacts));
  return water;
}

export function lakeSky(horizon, keyDirection, cloudy) {
  const sky = new MeshBasicNodeMaterial({ fog: false, depthWrite: false });
  const direction = positionWorld.normalize();
  const height = smoothstep(0, 0.63, direction.y);
  const clear = mix(horizon, color('#7298af'), height);
  const haze = mix(horizon, color('#7f949d'), height);
  const angle = direction.dot(keyDirection).max(0);
  const halo = angle.pow(40).mul(0.13);
  const disc = smoothstep(0.99965, 0.9998, angle).mul(1.35);
  sky.colorNode = mix(clear.add(color('#ffe3b2').mul(halo.add(disc))), haze, cloudy);
  return sky;
}

export function depthWater(time, rain, horizon, keyDirection, cloudy, mirror = null, bankStudy = 0) {
  const material = new MeshBasicNodeMaterial({ transparent: true });
  const p = positionWorld.xz;
  const toEye = cameraPosition.sub(positionWorld);
  const distance = toEye.length();
  const eye = toEye.normalize();

  const bentZ = positionWorld.z.add(positionWorld.x.mul(bank.bendFrequency).sin().mul(bank.bendScale));
  const taper = smoothstep(bank.low, bank.high, bentZ);
  const verge = smoothstep(bank.vergeStart, bank.vergeEnd, positionWorld.x.abs());
  const raisedBank = p.dot(vec2(0.9, 0.5)).sin().mul(bank.vergeRelief).add(bank.vergeHeight);
  const bedHeight = taper.oneMinus().mul(bank.bottom).add(taper.mul(verge).mul(raisedBank));
  const waterDepth = bedHeight.negate().add(waterline).max(0);
  const depth = smoothstep(0.015, 0.53, waterDepth);
  const calm = mix(1, mix(0.32, 1, smoothstep(0.02, 0.34, waterDepth)), bankStudy);

  const phaseShift = mx_noise_float(positionWorld.mul(vec3(0.31, 0.1, 0.35))).mul(2.2);
  const swells = p.dot(vec2(1.32, 1.15)).sub(time.mul(0.73)).add(phaseShift).sin();
  const cross = p.dot(vec2(-2.01, 1.43)).add(time.mul(0.96)).sub(phaseShift).sin();
  const breakup = mx_noise_float(positionWorld.mul(vec3(2.9, 0.1, 3.2)).add(time.mul(0.11)));
  const bands = vec2(swells.mul(0.036).add(cross.mul(0.027)), swells.mul(0.029).sub(cross.mul(0.037)));
  const farWater = smoothstep(13, 33, distance);
  const slope = bands.mul(0.74).add(vec2(breakup, breakup.mul(-0.8)).mul(0.060))
    .mul(mix(0.75, 1.1, rain)).mul(mix(1, 0.24, farWater)).mul(calm);
  const normal = vec3(slope.x, 1, slope.y).normalize();
  const angle = eye.dot(normal).clamp(0, 1);
  const fresnel = angle.oneMinus().pow(5).mul(0.96).add(0.04);

  const bedVariation = mx_noise_float(positionWorld.mul(vec3(2.7, 0.24, 2.9)));
  const sediment = color('#89947b').mul(bedVariation.mul(0.13).add(0.98));
  const pigment = mix(sediment, color('#274952'), depth);
  const skyLight = horizon.mul(0.82);
  let reflected = skyLight;
  if (mirror) {
    const distortion = slope.mul(mix(0.077, 0.012, smoothstep(3, 22, distance)));
    mirror.uvNode = mirror.uvNode.add(distortion);
    reflected = mix(skyLight, mirror.rgb, 0.89);
  }

  const halfVector = keyDirection.add(eye).normalize();
  const keyGlints = normal.dot(halfVector).max(0).pow(210).mul(mix(0.54, 0.068, cloudy));
  const rings = impactRings(time, rain, distance).mul(0.46);
  const brokenEdge = mx_noise_float(positionWorld.mul(vec3(5.1, 0.2, 4.5)).add(time.mul(0.24)));
  const contact = smoothstep(0.004, 0.021, waterDepth).mul(smoothstep(0.03, 0.079, waterDepth).oneMinus());
  const edgeGlint = contact.mul(smoothstep(0.04, 0.66, brokenEdge)).mul(bankStudy).mul(0.15);
  const lightTint = mix(color('#f8dfaf'), color('#c9e2e8'), cloudy);
  material.colorNode = mix(pigment, reflected, fresnel)
    .add(lightTint.mul(keyGlints.add(rings).add(edgeGlint)));
  // Where the water meets the bank, let the actual bed and submerged stone show through.
  material.opacityNode = mix(mix(0.24, 0.995, depth), 1, fresnel);
  return material;
}
