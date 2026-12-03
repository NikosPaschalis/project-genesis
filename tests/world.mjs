import assert from 'node:assert/strict';
import test from 'node:test';
import { Color, Float32BufferAttribute, Scene } from 'three';
import { acousticField } from '../src/acoustics.js';
import { cottageWorld, porchLength, workbench, workshop, workshopRise } from '../src/bridgekeepers-layout.js';
import { journalEvidence } from '../src/field-journal.js';
import { readExpedition } from '../src/expedition.js';
import { makeGrassField, updateGrassDetail } from '../src/grass-field.js';
import { bakeLakeDepth } from '../src/lake-depth.js';
import {
  bounds, canWalk, crossing, deckHeight, discoveries, ground, measureHouse, plumbStone, reedStair,
  sightline, walkingHeight, waterline, waterTooDeep,
} from '../src/geography.js';
import { findObservation } from '../src/observations.js';
import { reedBed } from '../src/reeds.js';
import { makeReachWeather, reachDayLength, readReachWeather } from '../src/reach-weather.js';

test('one seeded shower can span dusk and the ground dries on its own schedule', () => {
  const weather = makeReachWeather({ seed: 378 });
  const initialSun = weather.sunDirection.clone();
  assert.equal(weather.rain.value, 0);
  weather.update(49);
  assert.ok(weather.rain.value > 0.85 && weather.wet.value > 0.8);
  assert.equal(weather.night.value, 0);
  weather.update(113);
  assert.ok(weather.rain.value > 0.80);
  assert.equal(weather.night.value, 1);
  assert.ok(weather.moonDirection.y > 0 && weather.lightDirection.equals(weather.moonDirection));
  weather.update(151);
  assert.equal(weather.rain.value, 0);
  assert.ok(weather.wet.value > 0.4);
  weather.update(190);
  assert.ok(weather.wet.value < 0.15 && weather.key.value > 0.65);
  weather.update(reachDayLength);
  assert.ok(initialSun.distanceTo(weather.sunDirection) < 1e-10);
});

test('weather fronts depend on the seed independently of the starting hour', () => {
  assert.deepEqual(readReachWeather('?time=24&seed=no'), { hour: undefined, seed: undefined });
  const day = makeReachWeather(readReachWeather('?time=10.1&seed=378'));
  const night = makeReachWeather(readReachWeather('?time=22.1&seed=378'));
  const different = makeReachWeather({ hour: 10.1, seed: 235 });
  for (const weather of [day, night, different]) weather.update(49);
  assert.equal(day.rain.value, night.rain.value);
  assert.equal(day.cloud.value, night.cloud.value);
  assert.equal(day.wet.value, night.wet.value);
  assert.equal(day.night.value, 0);
  assert.equal(night.night.value, 1);
  assert.notEqual(different.cloud.value, day.cloud.value);
});

test('the compact boundary leaves the expedition landmarks inside the playable footprint', () => {
  for (const site of discoveries) {
    assert.ok(site.x > bounds.minX && site.x < bounds.maxX && site.z > bounds.minZ && site.z < bounds.maxZ);
  }
  assert.equal(canWalk(-18, 30), true);
  assert.equal(canWalk(49, -77), false);
  assert.equal(readExpedition(JSON.stringify({ x: 49, z: -77, yaw: 0, pitch: 0 })), undefined);
});

test('lake depth follows the rendered slope and leaves uncovered water opaque', () => {
  const positions = new Float32BufferAttribute([
    -3, -1.75, -2, 1, -1.75, -2, 1, 0.25, 2,
    -3, -1.75, -2, -3, 0.25, 2, 1, 0.25, 2,
  ], 3);
  const map = bakeLakeDepth(positions, { width: 4, length: 4, centerZ: 0, level: 0 }, 4);
  assert.deepEqual([...map.image.data], [
    0, 0, 0, 255,
    85, 85, 85, 255,
    170, 170, 170, 255,
    255, 255, 255, 255,
  ]);
  map.dispose();
});

test('saved expeditions require a supported position and finite view', () => {
  const valid = { x: -18, z: 34, yaw: -0.17, pitch: -0.07 };
  const restored = readExpedition(JSON.stringify(valid));
  assert.equal(restored.x, valid.x);
  assert.equal(restored.z, valid.z);
  assert.ok(Math.abs(restored.yaw - valid.yaw) < 1e-12);
  assert.equal(restored.pitch, valid.pitch);
  for (const raw of ['{', 'null', '[]', '42', '"text"']) assert.equal(readExpedition(raw), undefined);
  for (const field of ['x', 'z', 'yaw', 'pitch']) {
    for (const value of [null, '12', {}, Infinity, NaN]) {
      assert.equal(readExpedition(JSON.stringify({ ...valid, [field]: value })), undefined);
    }
    const missing = { ...valid };
    delete missing[field];
    assert.equal(readExpedition(JSON.stringify(missing)), undefined);
  }
  for (const [x, z] of [[-1000, 34], [0, 0], [29, -6], [-18, 22]]) {
    assert.equal(readExpedition(JSON.stringify({ ...valid, x, z })), undefined);
  }
  const bridge = readExpedition(JSON.stringify({ ...valid, x: 7, z: crossing.z, yaw: Math.PI * 10, pitch: 10 }));
  assert.ok(bridge);
  assert.ok(Math.abs(bridge.yaw) < 1e-12);
  assert.equal(bridge.pitch, 1.04);
  assert.equal(readExpedition(JSON.stringify({ ...valid, pitch: -10 })).pitch, -1.12);
});

test('the east trail is walkable and connects to both its ends', () => {
  for (let i = 1; i < reedStair.length; i++) {
    const [ax, az] = reedStair[i - 1];
    const [bx, bz] = reedStair[i];
    for (let step = 0; step <= 50; step++) {
      const fraction = step / 50;
      assert.ok(canWalk(ax + (bx - ax) * fraction, az + (bz - az) * fraction));
    }
  }
});

test('the deck supports movement while deep water blocks either side', () => {
  for (let x = crossing.west; x <= crossing.east; x += 0.125) {
    for (const offset of [-1.5, 0, 1.5]) {
      assert.ok(canWalk(x, crossing.z + offset));
      assert.ok(walkingHeight(x, crossing.z + offset) >= deckHeight(x));
    }
  }
  for (const x of [-5, 0, 5, 10, 15, 19]) {
    assert.ok(waterTooDeep(x, crossing.z - 1.75));
    assert.ok(waterTooDeep(x, crossing.z + 1.75));
  }
});

test('all stone bays have an open aisle and solid walls', () => {
  for (let x = 25; x <= 44; x += 0.125) {
    for (const offset of [-1.15, 0, 1.15]) assert.ok(canWalk(x, measureHouse.z + offset));
  }
  for (const wall of measureHouse.walls) {
    for (const side of [-1, 1]) {
      assert.equal(canWalk(wall.x, measureHouse.z + side * (wall.halfOpening + 1)), false);
      assert.ok(canWalk(wall.x, measureHouse.z + side * (wall.halfWidth + 0.7)));
    }
  }
});

test('the view observation requires both location and facing', () => {
  const { x, z, rise } = sightline;
  const eye = { x, z, y: ground(x, z) + 1.67 };
  for (const fov of [57, 70]) {
    assert.equal(findObservation(eye, Math.PI / 2, Math.atan(rise), fov)?.id, 'seam');
    assert.equal(findObservation(eye, Math.PI * 2.5, Math.atan(rise), fov)?.id, 'seam');
    for (const [dx, dz, yaw, pitch] of [
      [0, 0, Math.PI / 2 + 0.4, 0],
      [0, 0, -Math.PI / 2, 0],
      [0, 0.85, Math.PI / 2, 0],
      [1.3, 0, Math.PI / 2, 0],
      [0, 0, Math.PI / 2, 0.4],
    ]) {
      assert.notEqual(findObservation({ x: x + dx, z: z + dz, y: eye.y }, yaw, pitch, fov)?.id, 'seam');
    }
  }
});

test('the house inherits sound position and water has its own wind character', () => {
  const overlook = acousticField(-18, 34, 0);
  const deck = acousticField(7, crossing.z, 0);
  const center = acousticField(measureHouse.walls[1].x, measureHouse.z, 0);
  const approach = acousticField(30, measureHouse.z, 0);
  const reversed = acousticField(30, measureHouse.z, Math.PI);
  assert.equal(overlook.resonance, 0);
  assert.equal(deck.resonance, 0);
  assert.equal(center.resonance, 1);
  assert.ok(center.windCutoff < overlook.windCutoff && deck.windCutoff > overlook.windCutoff);
  assert.equal(approach.resonance, reversed.resonance);
  assert.equal(approach.pan, 1);
  assert.equal(reversed.pan, -1);
});

test('reed anchors stay above water and leave both bridge approaches clear', () => {
  const bed = reedBed();
  assert.deepEqual(bed, reedBed());
  assert.ok(bed.length > 25);
  assert.ok(bed.every(({ y, z }) => y >= waterline + .1 && y <= waterline + .53 && Math.abs(z - crossing.z) >= 3.2));
});

test('the plumb stone is solid and can be examined from a walkable approach off the trail', () => {
  const { x, z } = plumbStone;
  assert.equal(canWalk(x, z), false);
  const approach = { x: x - 1.75, z: z + 1.9 };
  assert.equal(canWalk(approach.x, approach.z), true);
  const eye = { ...approach, y: walkingHeight(approach.x, approach.z) + 1.67 };
  const yaw = Math.atan2(eye.x - x, eye.z - z);
  assert.equal(findObservation(eye, yaw, -0.18, 54)?.id, 'plumb-stone');
  assert.notEqual(findObservation(eye, yaw + Math.PI, -0.18, 54)?.id, 'plumb-stone');
  for (let step = 0; step <= 20; step++) {
    assert.equal(canWalk(-18 + 5 * step / 20, 17 - 5 * step / 20), true);
  }
});

test('all discovery subsets preserve recorded order and reveal only known comparisons', () => {
  const ids = discoveries.map(site => site.id);
  for (let mask = 0; mask < 2 ** ids.length; mask++) {
    const known = ids.filter((_, index) => mask & (1 << index)).reverse();
    const { entries, comparisons } = journalEvidence(new Set([...known, 'obsolete-id']));
    assert.deepEqual(entries.map(site => site.id), known);
    for (const pair of comparisons) assert.ok(pair.sites.every(({ id }) => known.includes(id)));
  }
  assert.equal(journalEvidence(new Set(ids)).comparisons.length, 4);
  assert.equal(journalEvidence(new Set(['plumb-stone', 'dry-gauge'])).comparisons.length, 1);
  assert.equal(journalEvidence(new Set(['threshold', 'landing', 'crown', 'silt-gate'])).comparisons.length, 0);
});

test('the workshop porch and open doorway lead to a raised floor between solid walls', () => {
  const front = workshop.depth / 2;
  const floor = ground(workshop.x, workshop.z) + workshopRise;
  let lastHeight = floor;
  for (let step = 0; step <= 20; step++) {
    const localZ = front - 0.3 + (porchLength + 0.3) * step / 20;
    const { x, z } = cottageWorld(0, localZ, workshop);
    assert.ok(canWalk(x, z));
    const height = walkingHeight(x, z);
    assert.ok(Math.abs(height - lastHeight) < 0.07);
    lastHeight = height;
  }
  const side = cottageWorld(0.8, front, workshop);
  assert.equal(canWalk(side.x, side.z), false);
  assert.equal(walkingHeight(workshop.x, workshop.z), floor);
  const bench = cottageWorld(workbench.x, workbench.z, workshop);
  assert.equal(canWalk(bench.x, bench.z), false);
});

test('grass detail tiers reuse buffers, reduce geometry and density, and restore near detail', () => {
  const scene = new Scene();
  const tufts = Array.from({ length: 12 }, (_, i) => ({
    x: i * 0.5, y: 1, z: 2, sx: 0.38, sy: 0.81, sz: 0.48, rotation: i, color: new Color('#798754'),
  }));
  const vegetation = makeGrassField(scene, tufts, { value: 0 }, { value: 0 });
  const [tile] = scene.children;
  const matrix = tile.instanceMatrix;
  const closeGeometry = tile.geometry;
  vegetation({ x: 5, z: 2 });
  assert.equal(tile.count, tufts.length);
  vegetation({ x: 49, z: 2 });
  const middleCount = tile.count;
  const middleGeometry = tile.geometry;
  assert.ok(middleCount < tufts.length);
  assert.ok(middleGeometry.attributes.position.count < closeGeometry.attributes.position.count);
  vegetation({ x: 76, z: 2 });
  assert.ok(tile.count < middleCount);
  assert.ok(tile.geometry.attributes.position.count < middleGeometry.attributes.position.count);
  vegetation({ x: 102, z: 2 });
  assert.equal(tile.visible, false);
  vegetation({ x: 5, z: 2 });
  assert.ok(tile.visible);
  assert.equal(tile.count, tufts.length);
  assert.equal(tile.geometry, closeGeometry);
  assert.equal(tile.instanceMatrix, matrix);
  assert.equal(updateGrassDetail(0, 16), 0);
  assert.equal(updateGrassDetail(1, 16), 1);
});
