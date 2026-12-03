import * as THREE from 'three';

const { Vector3, Color } = THREE;
const up = new Vector3(0, 1, 0);
const tau = Math.PI * 2;
const barkDark = new Color('#403731');
const barkLight = new Color('#85705b');
const foliageDark = new Color('#274d43');
const foliageLight = new Color('#829661');

const trunkPath = [
  [0, -0.22, 0], [-0.16, 0.81, 0.08], [-0.25, 2.43, 0.04],
  [-0.14, 3.75, -0.12], [0.20, 5.26, -0.11], [0.53, 6.85, 0.03], [0.79, 8.16, 0.16],
];
const whorls = [
  [0.25, 2.27, 0.42, 3], [0.35, 2.54, 2.24, 4], [0.43, 2.38, 0.13, 4],
  [0.52, 2.21, 1.31, 4], [0.60, 2.01, 2.42, 4], [0.69, 1.57, 0.58, 4],
  [0.77, 1.31, 1.96, 4], [0.83, 1.06, 0.39, 3], [0.88, 0.76, 2.08, 3],
  [0.94, 0.47, 1.25, 3], [0.98, 0.25, 0.43, 3],
];
const groupedWhorls = [
  [0.23, 1.77, 1.09, 2], [0.31, 2.06, 3.02, 3], [0.41, 2.28, 1.48, 3],
  [0.49, 2.60, 0.54, 4], [0.52, 2.28, 1.71, 3], [0.55, 2.43, 0.23, 3],
  [0.61, 2.14, 1.36, 4], [0.69, 1.64, 2.34, 3], [0.75, 1.43, 0.62, 3],
  [0.82, 1.07, 2.06, 4], [0.88, 0.78, 0.31, 3], [0.93, 0.61, 1.66, 3],
  [0.965, 0.46, 2.25, 3], [0.992, 0.30, 0.43, 3],
];

function seed(value) {
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function meshWriter() {
  const positions = [];
  const colors = [];
  return {
    triangle(a, b, c, base, tip = base) {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      colors.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b);
    },
    geometry() {
      const mesh = new THREE.BufferGeometry();
      mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      mesh.computeVertexNormals();
      return mesh;
    },
  };
}

function tube(writer, curve, segments, sides, radius, salt) {
  const rings = [];
  for (let j = 0; j <= segments; j++) {
    const t = j / segments;
    const point = curve.getPoint(t);
    const axis = curve.getTangent(t).normalize();
    const across = new Vector3().crossVectors(axis, Math.abs(axis.y) > 0.91 ? new Vector3(0, 0, 1) : up).normalize();
    const other = new Vector3().crossVectors(axis, across);
    rings.push(Array.from({ length: sides }, (_, i) => {
      const theta = i / sides * tau;
      const width = radius(t) * (1 + 0.085 * Math.sin(salt + i * 7.24 + j * 0.32));
      return point.clone().addScaledVector(across, Math.cos(theta) * width).addScaledVector(other, Math.sin(theta) * width);
    }));
  }
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      const tone = barkDark.clone().lerp(barkLight, 0.28 + 0.26 * Math.sin(salt + i * 3.36) + j / segments * 0.19);
      writer.triangle(rings[j][i], rings[j][k], rings[j + 1][i], tone);
      writer.triangle(rings[j][k], rings[j + 1][k], rings[j + 1][i], tone);
    }
  }
}

function sail(writer, from, to, halfWidth, base, tip, tilt) {
  const heading = to.clone().sub(from).normalize();
  const across = new Vector3().crossVectors(up, heading).normalize();
  across.y = tilt;
  const center = from.clone().lerp(to, 0.35);
  const left = center.clone().addScaledVector(across, halfWidth);
  const right = center.clone().addScaledVector(across, -halfWidth);
  const ridge = center.clone().addScaledVector(up, halfWidth * 0.36);
  writer.triangle(from, left, ridge, base);
  writer.triangle(right, from, ridge, base);
  writer.triangle(left, ridge, to, base, tip);
  writer.triangle(ridge, right, to, base, tip);
}

function spray(needles, ribbons, from, to, random, shade) {
  const heading = to.clone().sub(from);
  const length = heading.length();
  heading.normalize();
  const across = new Vector3().crossVectors(up, heading).normalize();
  const baseColor = foliageDark.clone().lerp(foliageLight, shade * 0.66);
  const freshColor = foliageDark.clone().lerp(foliageLight, 0.28 + shade * 0.67);
  sail(ribbons, from, to, length * 0.22, baseColor, freshColor, random() * 0.36 - 0.18);
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const node = from.clone().lerp(to, t);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const splay = Math.sin(Math.PI * (t + 0.05)) * (0.15 + random() * 0.24);
        const tip = node.clone().addScaledVector(across, side * splay * length)
          .addScaledVector(heading, (0.17 + random() * 0.19) * length)
          .addScaledVector(up, (j - 0.8) * 0.096 * length);
        const tone = baseColor.clone().lerp(freshColor, random() * 0.45);
        sail(needles, node, tip, length * (0.033 + random() * 0.018), tone, freshColor, (random() - 0.5) * 2.1);
      }
    }
  }
}

function cardWriter(compact) {
  const positions = [];
  const uv = [];
  return {
    add(from, to, width, roll, bow = 0) {
      const axis = to.clone().sub(from).normalize();
      const span = new Vector3().crossVectors(up, axis).normalize().applyAxisAngle(axis, roll).multiplyScalar(width / 2);
      const rows = bow > 0 ? (compact ? 2 : 3) : 1;
      const cols = bow > 0 && !compact ? 2 : 1;
      const point = (column, row) => {
        const u = column / cols;
        const v = row / rows;
        const bend = bow * Math.sin(Math.PI * v) * (1 - 0.62 * Math.abs(u * 2 - 1));
        const spatial = from.clone().lerp(to, v).addScaledVector(span, u * 2 - 1).addScaledVector(up, bend);
        positions.push(spatial.x, spatial.y, spatial.z);
        uv.push(u, v);
      };
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          point(i, j); point(i + 1, j); point(i, j + 1);
          point(i + 1, j); point(i + 1, j + 1); point(i, j + 1);
        }
      }
    },
    geometry() {
      const mesh = new THREE.BufferGeometry();
      mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      mesh.computeVertexNormals();
      return mesh;
    },
  };
}

export function coniferGeometry(value = 45, grouped = false, compact = false) {
  const random = seed(value);
  const wood = meshWriter();
  const needles = grouped ? null : meshWriter();
  const ribbons = grouped ? null : meshWriter();
  const cards = cardWriter(compact);
  const trunk = new THREE.CatmullRomCurve3(trunkPath.map(point => new Vector3(...point)));
  tube(wood, trunk, compact ? 12 : 18, grouped && !compact ? 11 : 9,
    t => 0.27 * (1 - t) ** 1.23 + 0.018 + 0.16 * Math.exp(-t * 27), 0);

  for (let i = 0; i < 6; i++) {
    const theta = i / 6 * tau + (random() - 0.5) * 0.6;
    const at = new Vector3(Math.cos(theta), 0, Math.sin(theta));
    const root = new THREE.CatmullRomCurve3([
      trunk.getPoint(0.055), at.clone().multiplyScalar(0.41).setY(0.15),
      at.clone().multiplyScalar(0.69 + random() * 0.36).setY(-0.15),
    ]);
    tube(wood, root, compact ? 2 : 4, 6, t => 0.08 * (1 - t) + 0.014, theta);
  }

  for (const [level, width, phase, count] of grouped ? groupedWhorls : whorls) {
    for (let i = 0; i < count; i++) {
      const azimuth = phase + i * tau / count + (random() - 0.5) * 0.69;
      const radial = new Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
      const side = new Vector3(-radial.z, 0, radial.x);
      const length = width * (0.73 + random() * 0.38 + radial.x * (grouped ? 0.27 : 0.18));
      const root = THREE.MathUtils.clamp(level + (random() - 0.5) * (grouped ? 0.065 : 0.033), 0, 1);
      const origin = trunk.getPoint(root);
      const bend = origin.clone().addScaledVector(radial, length * 0.48).addScaledVector(up, -length * 0.105);
      const end = origin.clone().addScaledVector(radial, length).addScaledVector(up, length * (level - 0.46) * 0.51);
      if (grouped) {
        bend.y -= length * (0.04 + Math.sin(azimuth * 2.1) * 0.08);
        end.y += length * (0.12 + Math.cos(azimuth) * 0.12);
      }
      bend.x += 0.08 * length;
      end.x += 0.17 * length;
      const branch = new THREE.CatmullRomCurve3([origin, bend, end]);
      tube(wood, branch, compact ? 4 : grouped ? 7 : 5, compact ? 5 : 6,
        t => length * ((grouped ? 0.028 : 0.041) * (1 - t) ** 1.36 + 0.005), azimuth);
      const live = grouped
        ? (level > 0.32 && (level < 0.64 || level > 0.74 || radial.x > -0.33)) || radial.x > 0.60
        : level > 0.31 || radial.x > -0.37;
      if (live) {
        const fullness = grouped && level > 0.43 && level < 0.68 ? 1.36 : 1;
        const bow = grouped ? length * 0.12 : 0;
        cards.add(branch.getPoint(0.28), end.clone().addScaledVector(radial, length * 0.13), length * 0.80 * fullness, 0.21 * Math.sin(azimuth), bow);
        cards.add(branch.getPoint(0.47), end.clone().addScaledVector(up, length * 0.27), length * 0.47 * fullness, 0.57 * Math.cos(azimuth), bow);
        if (grouped && level > 0.41) {
          const fan = end.clone().addScaledVector(side, length * 0.28 * Math.sin(azimuth + 0.8)).addScaledVector(up, length * 0.16);
          cards.add(branch.getPoint(0.58), fan, length * 0.55 * fullness, 0.73, bow);
        }
      }

      const spacing = length < 0.8 ? 4 : 7;
      for (let j = 0; j < spacing; j++) {
        const hand = j % 2 ? 1 : -1;
        const t = 0.23 + j / spacing * 0.68;
        const start = branch.getPoint(t);
        const breadth = Math.sin(Math.PI * (t + 0.11)) * length * (0.28 + random() * 0.19);
        const out = start.clone().addScaledVector(side, hand * breadth)
          .addScaledVector(radial, length * (0.13 + random() * 0.09))
          .addScaledVector(up, length * (0.02 + (random() - 0.46) * 0.25));
        if ((!grouped || live || j === 1 || j === 4) && (!compact || j % 2 || j === 4)) {
          const middle = start.clone().lerp(out, 0.54).addScaledVector(up, -length * 0.045);
          const twig = grouped ? new THREE.CatmullRomCurve3([start, middle, out]) : new THREE.LineCurve3(start, out);
          tube(wood, twig, grouped && !compact ? 2 : 1, 4, u => length * ((grouped ? 0.008 : 0.012) * (1 - u) + 0.0025), azimuth + j);
        }
        const shine = 0.2 + 0.53 * level + 0.25 * random();
        const fork = start.clone().lerp(out, 0.29);
        const offshoot = fork.clone().lerp(out, 0.64).addScaledVector(radial, length * (0.11 + 0.07 * random()))
          .addScaledVector(up, (random() - 0.38) * length * 0.25);
        if (live && j > 1 && (level < 0.87 || j % 2)) {
          const extension = out.clone().sub(start).multiplyScalar(0.2);
          cards.add(start, out.clone().add(extension), start.distanceTo(out) * (grouped ? 1.09 : 0.87),
            hand * (0.36 + 0.24 * Math.sin(j * 2.4)), grouped ? length * 0.08 : 0);
        }
        if (!grouped) {
          spray(needles, ribbons, start.clone().lerp(out, 0.16), out, random, shine);
          spray(needles, ribbons, fork, offshoot, random, shine * 0.8);
        }
      }
      if (!grouped) spray(needles, ribbons, branch.getPoint(0.72), end.clone().addScaledVector(radial, length * 0.13), random, 0.53 + 0.42 * level);
    }
  }

  const model = { wood: wood.geometry(), cards: cards.geometry() };
  if (!grouped) Object.assign(model, { needles: needles.geometry(), ribbons: ribbons.geometry() });
  return model;
}
