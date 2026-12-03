import * as THREE from 'three';

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fogFragment = `
  varying vec2 vUv;
  uniform sampler2D sceneDepth;
  uniform sampler2DShadow sunDepth;
  uniform mat4 inverseProjection, inverseView, sunMatrix;
  uniform vec3 eyePosition, keyDirection, keyColor, airColor;
  uniform float seconds, mist, beam;

  float sunExposure(vec3 p) {
    vec3 uvz = (sunMatrix * vec4(p, 1.0)).xyz;
    if (min(uvz.x, uvz.y) < 0.0 || max(uvz.x, uvz.y) > 1.0 || uvz.z < 0.0 || uvz.z > 1.0) return 1.0;
    return texture(sunDepth, vec3(uvz.xy, uvz.z - 0.0019));
  }

  float localMist(vec3 p) {
    float shore = 1.0 - smoothstep(0.35, 1.20, length((p.xz - vec2(-1.0, -14.0)) / vec2(29.0, 57.0)));
    float low = exp(-abs(p.y - 0.28 + 0.26 * cos(p.z * 0.12)) * 0.91);
    float drift = 0.67 + 0.23 * sin(dot(p.xz, vec2(0.23, -0.15)) - seconds * 0.22) +
      0.10 * cos(dot(p.xz, vec2(0.41, 0.28)) - seconds * 0.34);
    vec3 grove = (p - vec3(-21.7 + sin(seconds * 0.14) * 0.8, 5.4, 28.1)) / vec3(5.5, 3.9, 10.0);
    return (0.029 * shore * low * drift + 0.043 * exp(-dot(grove, grove) * 1.58)) * mist;
  }

  void main() {
    float depth = texture2D(sceneDepth, vUv).r;
    vec4 eye = inverseProjection * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    vec3 center = (inverseView * vec4(eye.xyz / eye.w, 1.0)).xyz;
    vec3 ray = normalize(center - eyePosition);
    float travel = min(length(center - eyePosition), 92.0);
    float transmittance = 1.0;
    vec3 scattered = vec3(0.0);
    float towardLight = pow(max(dot(ray, keyDirection), 0.0), 3.0);
    float gain = (0.18 + 1.16 * towardLight) * beam;
    float jitter = 0.35 + 0.30 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    const int steps = 20;
    for (int i = 0; i < steps; i++) {
      float start = float(i) / float(steps);
      float end = float(i + 1) / float(steps);
      float lower = travel * start * start;
      float upper = travel * end * end;
      vec3 p = eyePosition + ray * mix(lower, upper, jitter);
      float density = localMist(p);
      if (density < 0.0007) continue;
      float coverage = 1.0 - exp(-density * (upper - lower));
      float aboveShore = smoothstep(0.20, 2.4, p.y);
      vec3 light = airColor + keyColor * sunExposure(p) * gain * mix(0.31, 1.0, aboveShore);
      scattered += light * transmittance * coverage;
      transmittance *= 1.0 - coverage;
    }
    gl_FragColor = vec4(scattered, transmittance);
  }
`;

const compositeFragment = `
  varying vec2 vUv;
  uniform sampler2D sceneColor, sceneDepth, volume;
  uniform vec2 fogTexel;
  uniform float nearPlane, farPlane;

  float eyeDepth(vec2 uv) {
    float z = texture2D(sceneDepth, uv).r;
    return nearPlane * farPlane / (farPlane + z * (nearPlane - farPlane));
  }

  void addSample(vec2 center, float depth, float weight, inout vec4 fog, inout float weights) {
    float difference = abs(eyeDepth(center) - depth) / (0.35 + depth * 0.11);
    float similarity = mix(0.055, 1.0, exp(-3.1 * difference));
    fog += texture2D(volume, center) * (weight * similarity);
    weights += weight * similarity;
  }

  void main() {
    float depth = eyeDepth(vUv);
    vec2 grid = vUv / fogTexel - 0.5;
    vec2 base = (floor(grid) + 0.5) * fogTexel;
    vec2 blend = fract(grid);
    vec4 fog = vec4(0.0);
    float weights = 0.0;
    addSample(base, depth, (1.0 - blend.x) * (1.0 - blend.y), fog, weights);
    addSample(base + vec2(fogTexel.x, 0.0), depth, blend.x * (1.0 - blend.y), fog, weights);
    addSample(base + vec2(0.0, fogTexel.y), depth, (1.0 - blend.x) * blend.y, fog, weights);
    addSample(base + fogTexel, depth, blend.x * blend.y, fog, weights);
    fog /= weights;
    vec3 color = fog.rgb + texture2D(sceneColor, vUv).rgb * fog.a;
    #ifdef TONE_MAPPING
      // The painted sky already has its display contrast. Terrain still uses ACES.
      color = mix(toneMapping(color), color, smoothstep(farPlane * 0.90, farPlane, depth));
    #endif
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function makeReachAtmosphere(renderer, scene, camera, { sunlight, key, time, weather }) {
  const type = renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const gl = renderer.getContext();
  const format = type === THREE.HalfFloatType ? gl.RGBA16F : gl.RGBA8;
  const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
  const stage = new THREE.WebGLRenderTarget(1, 1, {
    type, samples: Math.min(2, supported[0] ?? 0), depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const fog = new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const uniforms = {
    sceneDepth: { value: stage.depthTexture }, sunDepth: { value: null }, sunMatrix: { value: sunlight.shadow.matrix },
    inverseProjection: { value: camera.projectionMatrixInverse }, inverseView: { value: camera.matrixWorld },
    eyePosition: { value: camera.position }, keyDirection: { value: key }, keyColor: { value: weather.sun },
    airColor: { value: weather.air }, seconds: time, mist: weather.mist, beam: weather.beam,
  };
  const merge = {
    sceneColor: { value: stage.texture }, sceneDepth: uniforms.sceneDepth, volume: { value: fog.texture },
    fogTexel: { value: new THREE.Vector2() }, nearPlane: { value: camera.near }, farPlane: { value: camera.far },
  };
  const skyPass = new THREE.ShaderMaterial({ vertexShader, fragmentShader: fogFragment, uniforms, depthTest: false, depthWrite: false });
  const composite = new THREE.ShaderMaterial({ vertexShader, fragmentShader: compositeFragment, uniforms: merge, depthTest: false, depthWrite: false });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const screen = new THREE.Scene();
  const triangle = new THREE.Mesh(geometry, skyPass);
  triangle.frustumCulled = false;
  screen.add(triangle);
  const screenCamera = new THREE.Camera();
  return {
    resize(width, height) {
      stage.setSize(width, height);
      const fogWidth = Math.max(1, Math.ceil(width / 2));
      const fogHeight = Math.max(1, Math.ceil(height / 2));
      fog.setSize(fogWidth, fogHeight);
      merge.fogTexel.value.set(1 / fogWidth, 1 / fogHeight);
    },
    render() {
      renderer.info.reset();
      renderer.setRenderTarget(stage);
      renderer.render(scene, camera);
      uniforms.sunDepth.value = sunlight.shadow.map.depthTexture;
      triangle.material = skyPass;
      renderer.setRenderTarget(fog);
      renderer.render(screen, screenCamera);
      triangle.material = composite;
      renderer.setRenderTarget(null);
      renderer.render(screen, screenCamera);
    },
  };
}
