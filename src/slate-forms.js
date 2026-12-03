import { BufferGeometry, Float32BufferAttribute, Color } from 'three';

// Each section is one contour of the same fractured volume, from bed to crown.
const contour = [[-1.42, -0.50], [-0.79, -0.85], [0.39, -0.79], [1.32, -0.43],
  [1.46, 0.24], [0.78, 0.69], [-0.39, 0.87], [-1.25, 0.51]];

const ledge = [
  // height / scale X / scale Z / x offset / z offset / local chips
  [-0.23, 0.75, 0.85, 0.04, 0.03, [0, 0, 0, 0, 0, 0, 0, 0]],
  [0.12, 1.10, 0.98, 0.00, 0.02, [0, 0.01, 0, -0.02, 0.02, 0, 0.05, 0]],
  [0.27, 1.01, 1.04, -0.03, 0.00, [0.00, 0.04, -0.02, -0.04, 0.02, 0.13, 0.01, 0]],
  [0.32, 0.96, 0.98, -0.06, -0.02, [0.00, 0.04, -0.02, -0.04, 0.02, 0.13, 0.01, 0]],
  [0.51, 1.05, 0.97, -0.14, -0.05, [0.01, 0.01, 0.09, -0.04, 0.01, 0.12, 0.08, 0.01]],
  [0.84, 0.81, 0.89, -0.12, -0.11, [0.16, 0.15, 0.10, -0.05, -0.1, -0.04, 0.07, 0.11]],
  [0.96, 0.61, 0.80, -0.26, -0.14, [0.18, 0.10, 0.03, -0.02, -0.12, -0.14, 0.0, 0.05]],
];

const chip = [ledge[0], ledge[1], ledge[4], ledge[6]];
const chipContour = [[-1.10, -0.40], [-0.88, -0.58], [0.25, -0.86], [0.91, -0.35],
  [1.32, -0.03], [0.75, 0.53], [-0.31, 0.73], [-1.23, 0.39]];

export function cleavedSlate(fragment = false) {
  const sections = fragment ? chip : ledge;
  const profile = fragment ? chipContour : contour;
  const tones = fragment
    ? ['#4f5c5b', '#60706f', '#626e72', '#768280']
    : ['#4f5b5c', '#5b6769', '#4b595c', '#5a6869', '#677376', '#5f6e70', '#7f8a88'];
  const vertices = [];
  const colors = [];
  const rings = sections.map(([height, sx, sz, tx, tz, chips], ring) =>
    profile.map(([x, z], i) => [
      x * sx + tx,
      height + x * 0.16 - z * 0.14 + chips[i],
      z * sz + tz + (ring > 3 ? Math.sin(i * 1.9) * 0.11 : 0),
    ]));

  function face(a, b, c, base, variation) {
    vertices.push(...a, ...b, ...c);
    const color = new Color(base).multiplyScalar(variation);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }

  for (let section = 0; section < rings.length - 1; section++) {
    for (let i = 0; i < profile.length; i++) {
      const next = (i + 1) % profile.length;
      const tint = 1 + 0.097 * Math.sin(i * 2.67 + section * 0.67);
      face(rings[section][i], rings[section + 1][i], rings[section][next], tones[section], tint);
      face(rings[section][next], rings[section + 1][i], rings[section + 1][next], tones[section], tint);
    }
  }
  const top = rings.at(-1);
  for (let i = 1; i < top.length - 1; i++) face(top[0], top[i + 1], top[i], tones.at(-1), 0.96 + i * 0.008);
  const base = rings[0];
  for (let i = 1; i < base.length - 1; i++) face(base[0], base[i], base[i + 1], tones[0], 0.88);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
