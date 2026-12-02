import * as THREE from 'three';
import { ground } from './geography.js';

// Each ridge is a continuous landform. Low saddles leave sky behind the distant monument.
const ridges = [
  {
    z: -228, depth: 77, face: '#91aeb5', shade: '#496277', crown: '#d8d1b3',
    profile: [[-340, 23], [-240, 56], [-158, 93], [-123, 123], [-92, 116], [-73, 91], [-39, 68], [1, 49], [44, 49], [81, 67], [124, 101], [150, 100], [192, 78], [228, 86], [282, 64], [347, 34]],
  },
  {
    z: -163, depth: 63, face: '#638a8c', shade: '#345664', crown: '#9aafab',
    profile: [[-252, 29], [-164, 47], [-116, 65], [-93, 73], [-67, 59], [-50, 36], [-22, 27], [13, 23], [43, 26], [72, 39], [102, 62], [119, 68], [146, 54], [183, 41], [242, 25]],
  },
  {
    z: -111, depth: 46, face: '#4e716f', shade: '#2d4d53', crown: '#758e81',
    profile: [[-194, 19], [-133, 34], [-100, 42], [-78, 35], [-63, 24], [-40, 16], [-11, 12], [21, 13], [50, 12], [76, 19], [98, 36], [120, 45], [146, 39], [191, 24]],
  },
];

const composedRidges = [
  {
    ...ridges[0], face: '#9babb0', shade: '#697f91', crown: '#d9cdb6',
    profile: [[-340, 23], [-240, 56], [-158, 95], [-133, 111], [-108, 108], [-99, 99], [-72, 96], [-39, 68], [-9, 54], [21, 43], [48, 34], [77, 29], [119, 26], [159, 28], [196, 44], [216, 58], [237, 78], [266, 91], [280, 80], [320, 55], [347, 34]],
  },
  {
    ...ridges[1], face: '#719499', shade: '#496779',
    profile: [[-252, 29], [-164, 47], [-131, 57], [-105, 61], [-91, 56], [-83, 47], [-65, 45], [-52, 33], [-26, 28], [-3, 21], [25, 16], [58, 14], [99, 14], [127, 20], [155, 32], [189, 43], [207, 36], [242, 25]],
  },
  {
    ...ridges[2], face: '#597f7d', shade: '#3e6468',
    profile: [[-194, 19], [-133, 34], [-103, 37], [-82, 33], [-48, 22], [-28, 17], [-11, 12], [21, 11], [52, 8], [83, 9], [106, 10], [126, 16], [151, 24], [191, 23]],
  },
];

export function readArtStudy(search) {
  const mode = new URLSearchParams(search).get('art');
  return {
    light: ['light', 'combined', 'composed', 'balanced'].includes(mode),
    landform: ['landform', 'combined', 'composed', 'balanced'].includes(mode),
    composed: mode === 'composed' || mode === 'balanced',
    balanced: mode === 'balanced',
  };
}

export function makeStudyRidges(scene, composed) {
  for (const { z, depth, face, shade, crown, profile } of composed ? composedRidges : ridges) {
    const positions = [];
    const colors = [];
    const dark = new THREE.Color(shade);
    const mid = new THREE.Color(face);
    const high = new THREE.Color(crown);
    const sections = profile.map(([x, crest], i) => {
      const fold = i % 2 ? 1 : -1;
      return [
        [x + 7 * fold, -9, z + depth * 0.41],
        [x + 4 * fold, crest * 0.30, z + depth * 0.17 + fold * 4],
        [x - 3 * fold, crest * 0.63, z - depth * 0.08 + fold * 5],
        [x, crest, z - depth * 0.40 + fold * 3],
      ];
    });

    function triangle(a, b, c, base, lift) {
      positions.push(...a, ...b, ...c);
      for (const point of [a, b, c]) {
        const color = base.clone().lerp(high, lift * THREE.MathUtils.smoothstep(point[1], 17, 105));
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let i = 0; i < sections.length - 1; i++) {
      const start = sections[i];
      const end = sections[i + 1];
      const descending = profile[i][1] > profile[i + 1][1];
      const lit = composed ? mid.clone().lerp(dark, 0.22 + 0.13 * Math.sin(i * 2.71)) : mid;
      const unlit = composed ? dark.clone().lerp(mid, 0.15 + 0.09 * Math.cos(i * 3.28)) : dark;
      for (let row = 0; row < start.length - 1; row++) {
        triangle(start[row], end[row], start[row + 1], descending ? lit : unlit, descending ? 0.68 : 0.26);
        triangle(end[row], end[row + 1], start[row + 1], descending ? lit : unlit, descending ? 0.78 : 0.35);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    scene.add(new THREE.Mesh(geometry, material));
  }
}

export function shoreStudyWeight(x, z) {
  return 1 - THREE.MathUtils.smoothstep(Math.hypot((x + 13) / 19, (z - 18) / 24), 0.3, 1);
}

// Exposed layers on the margins of the crossing. Long faces share the bank's strike.
export function makeStudyShore(scene, balanced) {
  const slate = ['#566967', '#697871', '#788477', '#484f4c'].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  const ledges = [
    [-10.3, 16.4, 2.6, 0.36, 1.15], [-9.2, 17.4, 2.0, 0.25, 0.81], [-8.7, 18.4, 1.3, 0.22, 0.59],
    [-12.9, 9.2, 2.5, 0.39, 1.27], [-12.2, 8.5, 1.8, 0.30, 0.86], [-11.4, 7.9, 1.4, 0.23, 0.77],
    [-13.9, 23.8, 2.0, 0.29, 0.89], [-13.1, 24.7, 1.63, 0.25, 0.76],
  ];
  for (const [i, [x, z, width, height, depth]] of ledges.entries()) {
    const footprint = new THREE.Shape();
    footprint.moveTo(-0.49, -0.31);
    footprint.lineTo(-0.23, -0.49);
    footprint.lineTo(0.31, -0.45);
    footprint.lineTo(0.51, -0.18);
    footprint.lineTo(0.42, 0.36);
    footprint.lineTo(-0.19, 0.51);
    footprint.lineTo(-0.53, 0.14);
    footprint.closePath();
    const geometry = new THREE.ExtrudeGeometry(footprint, {
      depth: 0.68, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.17, bevelSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    const slab = new THREE.Mesh(geometry, [slate[i % 3], slate[3]]);
    slab.position.set(x, ground(x, z) - height * (balanced ? 0.79 : 0.55), z);
    const size = balanced ? 0.75 : 1;
    slab.scale.set(width * size, height * (balanced ? 1.65 : 2.3), depth * size);
    slab.rotation.set(0.03, -0.55 + 0.09 * Math.sin(i), -0.065);
    slab.castShadow = true;
    slab.receiveShadow = true;
    scene.add(slab);
  }
}
