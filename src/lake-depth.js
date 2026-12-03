import { ClampToEdgeWrapping, DataTexture, LinearFilter, RedFormat } from 'three';

export const depthRange = 1.5;

export function bakeLakeDepth(positions, { width, length, centerZ, level }, size = 512) {
  const depths = new Uint8Array(size * size);
  // Where no terrain covers the surface, there is no bed to reveal.
  depths.fill(255);
  const x = index => (positions.getX(index) / width + 0.5) * size - 0.5;
  const v = index => ((centerZ - positions.getZ(index)) / length + 0.5) * size - 0.5;
  const encode = y => Math.round(Math.min(1, Math.max(0, (level - y) / depthRange)) * 255);

  for (let i = 0; i < positions.count; i += 3) {
    const ax = x(i), bx = x(i + 1), cx = x(i + 2);
    const av = v(i), bv = v(i + 1), cv = v(i + 2);
    const ay = positions.getY(i), by = positions.getY(i + 1), cy = positions.getY(i + 2);
    const area = (bv - cv) * (ax - cx) + (cx - bx) * (av - cv);
    if (Math.abs(area) < 1e-8) continue;
    const startX = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
    const endX = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx)));
    const startV = Math.max(0, Math.ceil(Math.min(av, bv, cv)));
    const endV = Math.min(size - 1, Math.floor(Math.max(av, bv, cv)));
    for (let row = startV; row <= endV; row++) {
      for (let column = startX; column <= endX; column++) {
        const a = ((bv - cv) * (column - cx) + (cx - bx) * (row - cv)) / area;
        const b = ((cv - av) * (column - cx) + (ax - cx) * (row - cv)) / area;
        const c = 1 - a - b;
        if (a >= -1e-7 && b >= -1e-7 && c >= -1e-7) {
          depths[row * size + column] = encode(a * ay + b * by + c * cy);
        }
      }
    }
  }

  const map = new DataTexture(depths, size, size, RedFormat);
  map.minFilter = LinearFilter;
  map.magFilter = LinearFilter;
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.needsUpdate = true;
  return map;
}
