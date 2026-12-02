import * as THREE from 'three';
import { waterline } from './geography.js';

export function makeLakeMist(scene, time, weather) {
  const geometry = new THREE.PlaneGeometry(90, 75);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    uniforms: { time, weather },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 world;
      varying vec2 sheetUv;
      void main() {
        world = (modelMatrix * vec4(position, 1.0)).xyz;
        sheetUv = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float weather;
      varying vec3 world;
      varying vec2 sheetUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float haze(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 uv = world.xz * vec2(0.065, 0.105) + vec2(-time * 0.10, time * 0.029) + world.y * 1.35;
        float wisps = smoothstep(0.26, 0.82, haze(uv) * 0.70 + haze(uv * 2.27) * 0.30);
        vec2 fade = smoothstep(0.0, 0.16, sheetUv) * smoothstep(0.0, 0.16, 1.0 - sheetUv);
        float nearby = smoothstep(2.0, 11.0, distance(cameraPosition, world));
        float alpha = fade.x * fade.y * wisps * nearby * (0.047 + 0.30 * weather);
        gl_FragColor = vec4(vec3(0.62, 0.72, 0.72), alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  for (let layer = 0; layer < 3; layer++) {
    const sheet = new THREE.Mesh(geometry, material);
    sheet.position.set(6, waterline + 0.23 + layer * 0.35, -20);
    sheet.renderOrder = 2 + layer;
    scene.add(sheet);
  }

  const shoreBank = new THREE.PlaneGeometry(61, 2.7);
  for (const [x, z, angle] of [[-2, -13, 1.16], [11, -18, 1.72]]) {
    const bank = new THREE.Mesh(shoreBank, material);
    bank.position.set(x, waterline + 1.11, z);
    bank.rotation.y = angle;
    bank.renderOrder = 5;
    scene.add(bank);
  }
}
