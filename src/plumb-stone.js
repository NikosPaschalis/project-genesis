import * as THREE from 'three';
import { ground, plumbStone } from './geography.js';

function cutStone(outline, depth) {
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: 0.055, bevelThickness: 0.055, bevelSegments: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

export function makePlumbStone(scene) {
  const monument = new THREE.Group();
  const { x, z, rotation } = plumbStone;
  monument.position.set(x, ground(x, z), z);
  monument.rotation.y = rotation;
  scene.add(monument);

  const slate = new THREE.MeshStandardMaterial({ color: '#526765', roughness: 0.94, flatShading: true });
  const paleStone = new THREE.MeshStandardMaterial({ color: '#9e9271', roughness: 0.88, flatShading: true });
  const brass = new THREE.MeshStandardMaterial({ color: '#d89846', metalness: 0.40, roughness: 0.41, flatShading: true });
  const darkBrass = new THREE.MeshStandardMaterial({ color: '#815634', roughness: 0.72 });

  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  add(monument, cutStone([
    [-1.04, -0.42], [1.01, -0.42], [0.96, 0.18], [0.65, 0.35],
    [-0.75, 0.35], [-1.00, 0.13],
  ], 1.02), slate);

  add(monument, cutStone([
    [-0.96, 0.19], [-0.48, 0.18], [-0.36, 1.43], [-0.27, 2.63],
    [0.90, 2.69], [0.99, 2.96], [0.73, 3.17], [-0.57, 3.07],
    [-0.82, 2.60], [-1.00, 1.06],
  ], 0.59), slate, 0, 0, -0.16);

  // The socket on the base describes an earlier, off-center resting place.
  add(monument, cutStone([
    [-0.34, 0.34], [0.91, 0.34], [0.80, 0.54], [0.11, 0.63], [-0.31, 0.55],
  ], 0.56), paleStone, 0, 0, 0.22);
  const socket = add(monument, new THREE.TorusGeometry(0.113, 0.027, 5, 10), darkBrass, 0.72, 0.58, 0.36);
  socket.rotation.x = -Math.PI / 2;

  const pivot = new THREE.Group();
  pivot.position.set(0.23, 2.68, 0.20);
  monument.add(pivot);
  add(pivot, new THREE.CylinderGeometry(0.017, 0.019, 1.24, 5), darkBrass, 0, -0.62);
  const weight = add(pivot, new THREE.OctahedronGeometry(0.30), brass, 0, -1.42);
  weight.scale.set(0.75, 1.26, 0.75);
  add(pivot, new THREE.CylinderGeometry(0.09, 0.11, 0.12, 6), darkBrass, 0, -1.20);

  return elapsed => {
    pivot.rotation.z = Math.sin(elapsed * 1.48) * 0.028;
  };
}
