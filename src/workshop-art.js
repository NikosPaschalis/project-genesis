import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { cottageWorld, stool, supplyChest, workbench, workshop } from './bridgekeepers-layout.js';
import { ground } from './geography.js';

const directory = `${import.meta.env.BASE_URL}art/bridgekeepers/`;
const textureLoader = new THREE.TextureLoader();
const surfaces = new Map();

export function workshopSurface(name) {
  if (!surfaces.has(name)) {
    const map = textureLoader.load(`${directory}${name}-color.jpg`);
    const normalMap = textureLoader.load(`${directory}${name}-normal.jpg`);
    map.colorSpace = THREE.SRGBColorSpace;
    for (const texture of [map, normalMap]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 4;
    }
    surfaces.set(name, { map, normalMap });
  }
  return surfaces.get(name);
}

function bridgeDrawing() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ink = canvas.getContext('2d');
  ink.fillStyle = '#d6bd89';
  ink.fillRect(0, 0, canvas.width, canvas.height);
  const wash = ink.createRadialGradient(252, 147, 55, 252, 147, 270);
  wash.addColorStop(0, '#f4e3b0');
  wash.addColorStop(1, '#a98b58');
  ink.fillStyle = wash;
  ink.fillRect(0, 0, canvas.width, canvas.height);
  function line(points, color = '#694930', thickness = 1.8) {
    ink.beginPath();
    points.forEach(([x, y], i) => i ? ink.lineTo(x, y) : ink.moveTo(x, y));
    ink.lineWidth = thickness;
    ink.strokeStyle = color;
    ink.stroke();
  }
  ink.font = '23px Georgia';
  ink.fillStyle = '#5c412c';
  ink.fillText('West span · deck repairs', 34, 43);
  line([[36, 57], [474, 56]], '#927753');
  line([[42, 119], [152, 108], [268, 104], [385, 110], [467, 124]], '#644631', 3.2);
  line([[41, 126], [154, 115], [268, 111], [386, 117], [467, 131]]);
  for (const [x, y] of [[85, 115], [167, 107], [252, 105], [336, 108], [424, 117]]) {
    line([[x - 5, y + 6], [x - 8, 177], [x + 15, 177], [x + 9, y + 6]]);
    line([[x - 6, 166], [x + 8, 158]], '#9c7951');
  }
  line([[40, 161], [469, 161]], '#517577', 1.15);
  ink.font = '14px Georgia';
  ink.fillText('summer line', 43, 185);
  ink.fillText('keep the old trestle', 300, 204);
  ink.fillText('detail · pinned scarf joint', 39, 248);
  line([[40, 259], [216, 259], [216, 276], [269, 276], [269, 259], [461, 259], [461, 290], [40, 290], [40, 259]]);
  for (const x of [235, 248]) {
    ink.beginPath();
    ink.arc(x, 281, 2.5, 0, 2 * Math.PI);
    ink.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function dressWorkshop(building, onAssetsReady) {
  const interior = new THREE.Group();
  const exterior = new THREE.Group();
  building.add(interior, exterior);
  const loader = new GLTFLoader();
  const loaded = new Map();
  const front = workshop.depth / 2;

  function mount(group, name, { height, x, y = 0.03, z, yaw = 0 }) {
    if (!loaded.has(name)) loaded.set(name, loader.loadAsync(`${directory}${name}/scene.gltf`));
    return loaded.get(name).then(({ scene }) => {
      const source = scene.clone(true);
      const box = new THREE.Box3().setFromObject(source, true);
      const center = box.getCenter(new THREE.Vector3());
      const scale = height / (box.max.y - box.min.y);
      source.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
      source.traverse(object => {
        if (!object.isMesh) return;
        const isGlass = /glass/i.test(object.material.name);
        object.castShadow = group === exterior && !isGlass;
        object.receiveShadow = !isGlass;
        if (isGlass && name === 'wooden_lantern_01') {
          object.material = new THREE.MeshStandardMaterial({
            color: '#b8854d', roughness: 0.60, transparent: true, opacity: 0.38, depthWrite: false,
            emissive: '#ffac50', emissiveIntensity: 0.33, side: THREE.DoubleSide,
          });
        }
      });
      const prop = new THREE.Group();
      prop.scale.setScalar(scale);
      prop.position.set(x, y, z);
      prop.rotation.y = yaw;
      prop.add(source);
      group.add(prop);
    });
  }

  const crateX = 1.64, crateZ = front + 0.55;
  const crateGround = cottageWorld(crateX, crateZ, workshop);
  const crateY = ground(crateGround.x, crateGround.z) - building.position.y - 0.025;
  const jobs = [
    mount(interior, 'painted_wooden_table', workbench),
    mount(interior, 'wooden_stool_01', stool),
    mount(interior, 'wooden_crate_01', supplyChest),
    mount(exterior, 'wooden_crate_01', { height: 0.43, x: crateX, y: crateY, z: crateZ, yaw: 0.29 }),
    mount(exterior, 'wooden_lantern_01', { height: 0.42, x: -0.87, y: 1.77, z: front + 0.34, yaw: 0.18 }),
  ];

  const drawing = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.325), new THREE.MeshStandardMaterial({
    map: bridgeDrawing(), roughness: 0.94,
  }));
  drawing.rotation.set(-Math.PI / 2, 0, -0.16);
  drawing.position.set(0.13, workbench.height + 0.034, -0.89);
  drawing.receiveShadow = true;
  interior.add(drawing);

  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.029, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffc06f' }));
  flame.scale.y = 1.8;
  flame.position.set(-0.87, 1.91, front + 0.34);
  exterior.add(flame);

  Promise.allSettled(jobs).then(results => {
    for (const result of results) if (result.status === 'rejected') console.error('Workshop art failed to load', result.reason);
    onAssetsReady();
  });
  return ({ x, z }) => {
    const distance = Math.hypot(x - workshop.x, z - workshop.z);
    interior.visible = distance < 13;
    const showExterior = distance < (exterior.visible ? 29 : 26);
    if (showExterior !== exterior.visible) {
      exterior.visible = showExterior;
      onAssetsReady();
    }
  };
}
