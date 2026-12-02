export const cottages = [
  { x: -24.1, z: 14.8, yaw: 0.85, width: 4.65, depth: 3.35, wall: 2.45, roof: 1.40, door: 1.22, inhabited: true },
  { x: -29.3, z: 9.1, yaw: 0.52, width: 4.0, depth: 3.5, wall: 2.25, roof: 1.48, door: 1.05, inhabited: false },
  { x: -25.1, z: 4.1, yaw: 1.82, width: 4.9, depth: 3.25, wall: 1.95, roof: 1.16, door: 1.16, inhabited: false },
];
export const workshop = cottages[0];
export const workshopRise = 0.38;
export const porchLength = 1.35;
export const workbench = { x: 0.14, z: -0.96, height: 0.84, yaw: 0.025, halfWidth: 1.06, halfDepth: 0.51 };
export const stool = { x: 0.76, z: -0.27, height: 0.46, yaw: -0.39, halfWidth: 0.22, halfDepth: 0.23 };
export const supplyChest = { x: 1.72, z: -0.71, height: 0.36, yaw: 0.08, halfWidth: 0.43, halfDepth: 0.22 };
const fixtures = [workbench, stool, supplyChest];

export function cottageWorld(x, z, cottage) {
  const cos = Math.cos(cottage.yaw);
  const sin = Math.sin(cottage.yaw);
  return { x: cottage.x + x * cos + z * sin, z: cottage.z - x * sin + z * cos };
}

export function cottageSpace(x, z, cottage) {
  const dx = x - cottage.x;
  const dz = z - cottage.z;
  const cos = Math.cos(cottage.yaw);
  const sin = Math.sin(cottage.yaw);
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}

export function inCottageWall(x, z) {
  return cottages.some(cottage => {
    const local = cottageSpace(x, z, cottage);
    const halfWidth = cottage.width / 2;
    const halfDepth = cottage.depth / 2;
    if (Math.abs(local.x) > halfWidth + 0.22 || Math.abs(local.z) > halfDepth + 0.22) return false;
    if (!cottage.inhabited) return true;
    if (Math.abs(local.x) > halfWidth - 0.31 || local.z < -halfDepth + 0.33) return true;
    if (local.z > halfDepth - 0.32 && Math.abs(local.x) > cottage.door / 2 - 0.18) return true;
    return fixtures.some(fixture => Math.abs(local.x - fixture.x) < fixture.halfWidth + 0.10 &&
      Math.abs(local.z - fixture.z) < fixture.halfDepth + 0.10);
  });
}

export function cottageCovers(x, z, margin = 0) {
  return cottages.some(cottage => {
    const local = cottageSpace(x, z, cottage);
    return Math.abs(local.x) <= cottage.width / 2 + margin && Math.abs(local.z) <= cottage.depth / 2 + margin;
  });
}

function distanceToLane(x, z, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export function hamletLaneDistance(x, z) {
  if (x > -16 || x < -33 || z < 1 || z > 21) return Infinity;
  return Math.min(
    distanceToLane(x, z, -18.5, 17.5, -22.4, 16.8),
    distanceToLane(x, z, -22.4, 16.8, -20.6, 11),
    distanceToLane(x, z, -20.6, 11, -23.2, 8),
    distanceToLane(x, z, -23.2, 8, -27.1, 10.1),
    distanceToLane(x, z, -23.2, 8, -23.1, 4.4),
  );
}
