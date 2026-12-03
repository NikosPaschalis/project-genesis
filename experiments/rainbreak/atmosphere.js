import * as THREE from 'three';

export function makeAtmosphere(renderer, camera, sun, lantern) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const uniforms = {
    shaded: { value: target.texture },
    sceneDepth: { value: target.depthTexture },
    sunDepth: { value: null },
    sunMatrix: { value: sun.shadow.matrix },
    inverseProjection: { value: camera.projectionMatrixInverse },
    inverseView: { value: camera.matrixWorld },
    eyePosition: { value: camera.position },
    lightDirection: { value: sun.position.clone().sub(sun.target.position).normalize() },
    lampPosition: { value: lantern },
    horizon: { value: new THREE.Color() },
    zenith: { value: new THREE.Color() },
    mistColor: { value: new THREE.Color() },
    beamColor: { value: new THREE.Color() },
    lampColor: { value: new THREE.Color('#ffc184') },
    seconds: { value: 0 },
    density: { value: 0 },
    groundFog: { value: 0 },
    scatter: { value: 0 },
    storm: { value: 0 },
    local: { value: true },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D shaded;
      uniform sampler2D sceneDepth;
      uniform sampler2DShadow sunDepth;
      uniform mat4 inverseProjection;
      uniform mat4 inverseView;
      uniform mat4 sunMatrix;
      uniform vec3 eyePosition;
      uniform vec3 lightDirection;
      uniform vec3 lampPosition;
      uniform vec3 horizon;
      uniform vec3 zenith;
      uniform vec3 mistColor;
      uniform vec3 beamColor;
      uniform vec3 lampColor;
      uniform float seconds;
      uniform float density;
      uniform float groundFog;
      uniform float scatter;
      uniform float storm;
      uniform bool local;

      float hash(vec2 p) {
        vec3 h = fract(vec3(p.xyx) * 0.1031);
        h += dot(h, h.yzx + 33.33);
        return fract((h.x + h.y) * h.z);
      }

      float skyNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
      }

      vec3 sky(vec3 direction) {
        float rise = smoothstep(-0.02, 0.63, direction.y);
        vec3 color = mix(horizon, zenith, rise);
        vec2 p = direction.xz / (0.32 + max(0.0, direction.y));
        p = p * 1.9 + vec2(seconds * 0.009, -seconds * 0.004);
        float cover = skyNoise(p) * 0.68 + skyNoise(p * 2.6) * 0.23 + skyNoise(p * 8.9) * 0.09;
        color += mix(horizon, zenith, storm * 0.3) * smoothstep(0.42, 0.82, cover) * (0.27 + 0.24 * storm) * rise;
        float sunlight = max(0.0, dot(direction, lightDirection));
        color += beamColor * (pow(sunlight, 16.0) * 0.43 + pow(sunlight, 270.0) * 0.84) * scatter;
        return color;
      }

      float sunExposure(vec3 p) {
        vec3 uvz = (sunMatrix * vec4(p, 1.0)).xyz;
        if (min(uvz.x, uvz.y) < 0.0 || max(uvz.x, uvz.y) > 1.0 || uvz.z < 0.0 || uvz.z > 1.0) return 1.0;
        return texture(sunDepth, vec3(uvz.xy, uvz.z - 0.0017));
      }

      float lowMist(vec3 p) {
        float low = exp(-1.04 * abs(p.y - 1.78 + 0.40 * sin(p.z * 0.13)));
        float bank = (1.0 - smoothstep(-23.0, -7.0, p.z)) * (1.0 - smoothstep(23.0, 57.0, -p.z));
        float drift = p.x * 0.19 + p.z * 0.13 - seconds * 0.25;
        float shapes = 0.62 + 0.24 * sin(drift + 0.5 * sin(p.z * 0.37)) + 0.14 * sin(drift * 2.27 - p.z * 0.45);
        return low * bank * shapes;
      }

      void main() {
        float depth = texture2D(sceneDepth, vUv).r;
        vec4 eye = inverseProjection * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
        vec3 surface = (inverseView * vec4(eye.xyz / eye.w, 1.0)).xyz;
        vec3 ray = normalize(surface - eyePosition);
        float distanceToSurface = length(surface - eyePosition);
        bool background = depth > 0.999999;
        vec3 color = background ? sky(ray) : texture2D(shaded, vUv).rgb;

        if (local) {
          float travel = min(distanceToSurface, 85.0);
          float transmittance = 1.0;
          vec3 fogLight = vec3(0.0);
          float dither = 0.32 + 0.36 * hash(gl_FragCoord.xy);
          float towardSun = pow(max(dot(ray, lightDirection), 0.0), 3.0);
          float gain = (0.23 + 1.65 * towardSun) * scatter;
          const int steps = 38;
          for (int i = 0; i < steps; i++) {
            float start = float(i) / float(steps);
            float end = float(i + 1) / float(steps);
            float startDistance = travel * start * start;
            float endDistance = travel * end * end;
            vec3 p = eyePosition + ray * mix(startDistance, endDistance, dither);
            float nearGround = lowMist(p);
            float thinnerAbove = mix(0.32, 1.0, 1.0 - smoothstep(3.0, 24.0, p.y));
            vec3 hollow = (p - vec3(1.0, 3.5, -9.0) - vec3(sin(seconds * 0.13) * 1.1, 0.0, 0.0))
              / vec3(6.6, 4.7, 9.5);
            float ribbon = exp(-dot(hollow, hollow) * 1.4) * 0.029;
            float extinction = density * thinnerAbove + groundFog * nearGround + ribbon * (0.72 + storm * 0.5);
            float coverage = 1.0 - exp(-extinction * (endDistance - startDistance));
            vec3 lampDelta = p - lampPosition;
            float lamp = 0.38 / (1.1 + dot(lampDelta, lampDelta) * 0.85);
            vec3 inscatter = mistColor + beamColor * sunExposure(p) * gain + lampColor * lamp * (0.65 + storm * 0.70);
            fogLight += inscatter * transmittance * coverage;
            transmittance *= 1.0 - coverage;
          }
          float tail = exp(-density * 0.50 * max(0.0, min(distanceToSurface, 145.0) - travel));
          color = mix(mistColor, color, tail) * transmittance + fogLight;
        } else {
          float fade = 1.0 - exp(-(density + groundFog * 0.12) * min(distanceToSurface, 125.0));
          color = mix(color, mistColor, fade);
        }

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const screen = new THREE.Scene();
  const triangle = new THREE.Mesh(geometry, material);
  triangle.frustumCulled = false;
  screen.add(triangle);
  const screenCamera = new THREE.Camera();
  return {
    uniforms,
    resize(width, height) {
      target.setSize(width, height);
    },
    render(scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      uniforms.sunDepth.value = sun.shadow.map.depthTexture;
      renderer.setRenderTarget(null);
      renderer.render(screen, screenCamera);
    },
  };
}
