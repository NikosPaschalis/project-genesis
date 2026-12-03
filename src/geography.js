import { MathUtils } from 'three';
import { cottageSpace, cottageWorld, inCottageWall, porchLength, workshop, workshopRise } from './bridgekeepers-layout.js';

export const spawn = { x: -18, z: 34, yaw: -0.17, pitch: -0.07 };
export const waterline = -0.55;
export const bounds = { minX: -43, maxX: 54, minZ: -64, maxZ: 44 };
export const plumbStone = { x: -13.1, z: 21.3, rotation: -0.64, footprint: 1.22 };
export const sightline = {
  x: 44.7, z: -10.2, rise: 0.037, radius: 0.076,
  layers: [38.2, 34, 27.5],
};

export const discoveries = [
  {
    id: 'threshold', name: 'The Leaning Stone', x: -18, z: 22, footprint: 0.98, targetHeight: 1.38,
    note: 'Three grooves turn toward the basin. Rain has softened two of them. The third still looks freshly cut.',
  },
  {
    id: 'landing', name: 'The Boatless Landing', x: -20.5, z: -21, footprint: 0.51, targetHeight: 0.86,
    note: 'A mooring ring is polished on its landward edge. Someone used to tie something here, on the wrong side of the water.',
  },
  {
    id: 'crown', name: 'The Listening Crown', x: 36, z: -48, footprint: 0.56, targetHeight: 0.86,
    note: 'The stone holds the day’s warmth. Pressing a palm to it, you feel three pulses and a silence long enough to mistake for an answer.',
  },
  {
    id: 'silt-gate', name: 'The Silt Gate', x: -28.2, z: -38.5, footprint: 1.3, targetHeight: 1.44,
    note: 'Three bands of silt cross the stone at a slant, each rising toward the hill. The water would have had to climb to leave them that way.',
  },
  {
    id: 'dry-gauge', name: 'The Dry Gauge', x: 31.1, z: -15.5, footprint: 0.69, targetHeight: 1.15,
    note: 'The brass scale has been fitted upside down. Someone hammered a new mark into the blank near its foot, higher than every line on the stone outside.',
  },
  {
    id: 'seam', name: 'The Joined Mark', x: sightline.x, z: sightline.z, footprint: 0,
    note: 'Seen from the worn footing, three slivers make one ring. The break in the ring faces open water. The old scale measures something lower than its missing piece.',
  },
  {
    ...plumbStone, id: 'plumb-stone', name: 'The Plumb Stone', targetHeight: 1.34,
    note: 'The brass point hangs a handspan from the socket. The socket is worn smooth, as though the weight once fell into it every day.',
  },
];

const smooth = MathUtils.smoothstep;
const river = (z) => 5 + Math.sin(z * 0.046 - 0.4) * 9;
export const shorePath = z => -18 + 2.4 * (1 - 0.76 * smooth(z, 22.4, 30.7)) * Math.sin((z - 20) * 0.077);
export const westDescent = z => smooth(z, 20.0, 24.9) * (1 - smooth(z, 34.0, 39.0));
export const westDrain = z => shorePath(z) - 1.66 + 0.15 * Math.sin(z * 0.62);

export function trailDistance(x, z) {
  if (z > -51) {
    const shore = Math.abs(x - shorePath(z));
    if (z < 7 || z > 22 || x < -24 || x > -9) return shore;
    return Math.min(shore, distanceToPath(x, z, westApproach));
  }
  if (x < -20 || x > 35) return Infinity;
  return Math.abs(z + 55 + 2 * Math.sin((x + 13) * 0.11));
}

const westApproach = [[-18, 19], [-16, 15], [-12, 12], [-10, 12]];
const spur = [[-19.5, -27], [-23.4, -32], [-26.2, -38.5], [-25.7, -45.5], [-18.4, -53.5]];

export const reedStair = [[36, -46], [34, -38], [29, -30], [24, -22], [22, -15], [25, -7], [27, 3], [26, 12]];

function distanceToPath(x, z, points) {
  let distance = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const dx = bx - ax;
    const dz = bz - az;
    const t = MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    distance = Math.min(distance, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return distance;
}

export function spurDistance(x, z) {
  if (x < -31 || x > -16 || z < -57 || z > -24) return Infinity;
  return distanceToPath(x, z, spur);
}

export function reedStairDistance(x, z) {
  if (x < 17 || x > 42 || z < -51 || z > 17) return Infinity;
  return distanceToPath(x, z, reedStair);
}
export function ground(x, z) {
  const bank = smooth(Math.abs(x - river(z)), 7.5, 22);
  const channel = 1 - smooth(z, -57, -42);
  const embankment = smooth(Math.max(Math.abs(x) - 40, -z - 65, z - 43), 0, 58);
  const rolls = 0.56 * Math.sin(x * 0.19 + z * 0.11) + 0.35 * Math.cos(z * 0.23 - x * 0.08);
  const overlook = 3.6 * smooth(z, 12, 44) * (1 - smooth(x, -18, -4));
  const mound = 3.8 * Math.exp(-((x - 37) ** 2 / 150 + (z + 51) ** 2 / 195));
  const shelf = 2.9 * (1 - smooth(Math.hypot((x + 34) / 10, (z + 42) / 15), 0.1, 1.6));
  const spurRidge = 4.1 * Math.exp(-(((x - 34) / 5.8) ** 2 + ((z + 25) / 14) ** 2));
  const reedShelf = 2.4 * Math.exp(-(((x - 27) / 7.2) ** 2 + ((z + 5) / 11) ** 2));
  const perimeter = Math.max(bounds.minX + 6 - x, x - bounds.maxX + 7, bounds.minZ + 6 - z, z - bounds.maxZ + 2);
  const rim = 7.3 * smooth(perimeter, 0, 10.4);
  const tread = shorePath(z);
  const shoulder = 1.42 * Math.exp(-((x - tread + 4.55) ** 2) / 5.3) +
    0.76 * Math.exp(-((x - tread - 4.18) ** 2) / 3.9 - ((z - 32.8) ** 2) / 38);
  const gutter = 0.11 * Math.exp(-((x - westDrain(z)) ** 2) / 0.39);
  return -2.4 + Math.max(bank, channel) * (3.8 + rolls) + overlook + embankment * 22 + mound + shelf + spurRidge + reedShelf +
    rim + westDescent(z) * (shoulder - gutter);
}

export const measureHouse = {
  z: -10.2,
  walls: [
    { x: 29, halfOpening: 2.05, halfWidth: 5.4, thickness: 1.45, height: 9.1 },
    { x: 35, halfOpening: 1.82, halfWidth: 6.0, thickness: 1.65, height: 10.2 },
    { x: 41, halfOpening: 1.65, halfWidth: 4.8, thickness: 1.28, height: 8.3 },
  ],
};

function inMeasureWall(x, z) {
  const lateral = Math.abs(z - measureHouse.z);
  return measureHouse.walls.some(wall =>
    Math.abs(x - wall.x) < wall.thickness / 2 + 0.25 &&
    lateral > wall.halfOpening - 0.25 && lateral < wall.halfWidth + 0.25);
}

export const crossing = { west: -12, east: 26, z: 12, halfWidth: 1.55 };
export const westBankWaymark = { x: crossing.west - 3.2, z: crossing.z - 1.85, yaw: -0.57 };

export function deckHeight(x) {
  const t = (x - crossing.west) / (crossing.east - crossing.west);
  const west = ground(crossing.west, crossing.z) + 0.14;
  const east = ground(crossing.east, crossing.z) + 0.14;
  return MathUtils.lerp(west, east, t) + Math.sin(Math.PI * t) * 0.37;
}

export function onDeck(x, z) {
  return x >= crossing.west && x <= crossing.east && Math.abs(z - crossing.z) <= crossing.halfWidth;
}

export function walkingHeight(x, z) {
  const terrain = ground(x, z);
  if (Math.abs(x - workshop.x) < 4 && Math.abs(z - workshop.z) < 4) {
    const local = cottageSpace(x, z, workshop);
    const front = workshop.depth / 2;
    const floor = ground(workshop.x, workshop.z) + workshopRise;
    if (Math.abs(local.x) < workshop.width / 2 && local.z > -front && local.z <= front) return Math.max(terrain, floor);
    if (Math.abs(local.x) <= workshop.door / 2 + 0.09 && local.z > front && local.z < front + porchLength) {
      const end = cottageWorld(0, front + porchLength, workshop);
      const t = (local.z - front) / porchLength;
      return Math.max(terrain, MathUtils.lerp(floor, ground(end.x, end.z) + 0.035, t));
    }
  }
  return onDeck(x, z) ? Math.max(terrain, deckHeight(x)) : Math.max(terrain, waterline);
}

export function waterTooDeep(x, z) {
  return !onDeck(x, z) && ground(x, z) < waterline - 0.31;
}

export function canWalk(x, z) {
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ &&
    !waterTooDeep(x, z) && !inMeasureWall(x, z) && !inCottageWall(x, z) &&
    !discoveries.some((site) => Math.hypot(site.x - x, site.z - z) < site.footprint);
}
