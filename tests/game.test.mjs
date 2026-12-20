import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIRCRAFT, COURSES, MODES, rankFor, medalFor } from '../game/src/data.js';
import { buildWorld, terrainHeight, project, headingDeg, compassPoint } from '../game/src/world.js';

test('catalogue scale: 6 aircraft, 12 courses, 7 modes', () => {
  assert.equal(AIRCRAFT.length, 6);
  assert.equal(COURSES.length, 12);
  assert.equal(MODES.length, 7);
  assert.equal(new Set(AIRCRAFT.map(a => a.id)).size, 6);
  assert.equal(new Set(COURSES.map(c => c.id)).size, 12);
});
test('every course has a 48-ring line inside the world', () => {
  for (const c of COURSES) {
    const w = buildWorld(c);
    assert.equal(w.rings.length, 48, c.id);
    assert.equal(w.drops.length, 12, c.id);
    assert.equal(w.carriers.length, 3, c.id);
    for (const r of w.rings) assert.ok(Math.hypot(r.x, r.z) < 9000 && r.y > 80 && r.y < 700);
  }
});
test('world generation is deterministic per seed', () => {
  const a = buildWorld(COURSES[3]), b = buildWorld(COURSES[3]);
  assert.deepEqual(a.rings, b.rings);
  assert.deepEqual(a.islands, b.islands);
});
test('terrain: home island high, open sea zero', () => {
  const w = buildWorld(COURSES[0]);
  assert.ok(terrainHeight(w, 0, 0) > 30);
  assert.equal(terrainHeight(w, 8500, 8500), 0);
});
test('projection: ahead is centred, behind is null', () => {
  const cam = { x: 0, y: 300, z: 0, heading: 0, pitch: 0, bank: 0 };
  const view = { w: 1280, h: 720, horizon: 430 };
  const ahead = project(cam, 0, 300, 1000, view);
  assert.ok(Math.abs(ahead.x - 640) < 1 && ahead.fwd === 1000);
  assert.equal(project(cam, 0, 300, -500, view), null);
  const right = project(cam, 500, 300, 1000, view);
  assert.ok(right.x > 640);
});
test('heading helpers', () => {
  assert.equal(headingDeg(0), 0);
  assert.equal(headingDeg(Math.PI / 2), 90);
  assert.equal(compassPoint(0), 'N');
  assert.equal(compassPoint(180), 'S');
});
test('aircraft handling spread is real', () => {
  const speeds = AIRCRAFT.map(a => a.topSpeed);
  assert.ok(Math.max(...speeds) > Math.min(...speeds) * 1.9);
  for (const a of AIRCRAFT) assert.ok(a.stall < a.topSpeed && a.hull > 0 && a.fuel > 0);
});
test('ranks and medals climb with score', () => {
  assert.equal(rankFor(0), 'Cadet');
  assert.equal(rankFor(99999), 'Skyforge Legend');
  assert.equal(medalFor(0, 240), null);
  assert.equal(medalFor(99999, 240).id, 'platinum');
});
