// Deterministic archipelago generation: islands, peaks, city, rings, props.
// Same seed -> same world, so courses are learnable and screenshots stable.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const WORLD = { radius: 9000, seaLevel: 0, ceiling: 1600 };

export function buildWorld(course) {
  const rnd = makeRng(course.seed);
  const islands = [], peaks = [], trees = [], buildings = [], props = [], boats = [], clouds = [];
  // Home island with the runway, always at the origin, runway heading north.
  islands.push({ x: 0, z: 0, r: 950, h: 46, home: true, hue: rnd() });
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, d = 1400 + rnd() * 6800;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const r = 420 + rnd() * 1150, h = 40 + rnd() * 260;
    islands.push({ x, z, r, h, hue: rnd() });
    const peakCount = 1 + Math.floor(rnd() * 3);
    for (let p = 0; p < peakCount; p++) {
      peaks.push({ x: x + (rnd() - 0.5) * r, z: z + (rnd() - 0.5) * r * 0.7,
        w: r * (0.35 + rnd() * 0.4), h: h + 120 + rnd() * 420, snow: rnd() > 0.45, hue: rnd() });
    }
    const treeCount = Math.floor(r / 26);
    for (let t = 0; t < treeCount; t++) {
      const ta = rnd() * Math.PI * 2, td = rnd() * r * 0.82;
      trees.push({ x: x + Math.cos(ta) * td, z: z + Math.sin(ta) * td * 0.72,
        s: 14 + rnd() * 26, hue: rnd(), kind: rnd() > 0.82 ? 'palm' : 'pine' });
    }
    if (i % 4 === 0) { // a small port town on every fourth island
      const n = 10 + Math.floor(rnd() * 22);
      for (let b = 0; b < n; b++) {
        buildings.push({ x: x + (rnd() - 0.5) * r * 0.9, z: z + (rnd() - 0.5) * r * 0.55,
          w: 34 + rnd() * 60, h: 30 + rnd() * 170, hue: rnd(), lit: rnd() });
      }
    }
    if (i % 5 === 2) props.push({ kind: 'lighthouse', x: x + r * 0.7, z: z, h: 120, phase: rnd() * 6 });
    if (i % 3 === 1) props.push({ kind: 'turbine', x: x - r * 0.4, z: z - r * 0.3, h: 150, phase: rnd() * 6 });
    if (i % 6 === 3) props.push({ kind: 'pagoda', x, z: z - r * 0.2, h: 90, phase: rnd() * 6 });
  }
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, d = 600 + rnd() * 7600;
    boats.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, heading: rnd() * Math.PI * 2,
      s: 26 + rnd() * 60, hue: rnd(), speed: 2 + rnd() * 5 });
  }
  for (let i = 0; i < 90; i++) {
    clouds.push({ x: (rnd() - 0.5) * 17000, z: (rnd() - 0.5) * 17000,
      y: 520 + rnd() * 760, s: 260 + rnd() * 720, drift: 2 + rnd() * 6, shade: rnd() });
  }
  // The 48-ring championship line: a winding aerial slalom around the islands.
  const rings = [];
  let rx = 0, rz = -1500, heading = 0;
  for (let i = 0; i < course.rings; i++) {
    heading += (rnd() - 0.5) * 0.85;
    const step = 780 + rnd() * 520;
    rx += Math.sin(heading) * step;
    rz += Math.cos(heading) * step;
    const rr = Math.hypot(rx, rz);
    if (rr > 7600) { heading += Math.PI * 0.9; rx *= 0.82; rz *= 0.82; }
    rings.push({ x: rx, z: rz, y: 150 + rnd() * 430, r: 62 - Math.min(20, i * 0.35),
      heading, index: i, passed: false, missed: false });
  }
  const carriers = [0, 1, 2].map((i) => ({
    x: Math.sin(i * 2.2 + course.seed % 7) * (2600 + i * 1500),
    z: Math.cos(i * 2.2 + course.seed % 7) * (2600 + i * 1500),
    heading: i * 1.1 + 0.4, deckY: 34,
  }));
  const drops = rings.filter((_, i) => i % 4 === 0).slice(0, 12)
    .map((r, i) => ({ x: r.x, z: r.z, y: 60, index: i, done: false }));
  return { islands, peaks, trees, buildings, props, boats, clouds, rings, carriers, drops,
    runway: { x: 0, z: 0, heading: 0, length: 900, width: 90, y: 48 } };
}

export function terrainHeight(world, x, z) {
  let h = 0;
  for (const isl of world.islands) {
    const d = Math.hypot(x - isl.x, (z - isl.z) / 0.72);
    if (d < isl.r) h = Math.max(h, isl.h * Math.cos((d / isl.r) * Math.PI * 0.5) ** 1.4);
  }
  for (const p of world.peaks) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.w) h = Math.max(h, p.h * (1 - d / p.w));
  }
  return h;
}

// Project a world point into screen space for a plane at (px,py,pz) heading h.
// Returns null behind the camera. fwd is metres ahead, used for sorting/scale.
export function project(cam, x, y, z, view) {
  const dx = x - cam.x, dz = z - cam.z;
  const sin = Math.sin(cam.heading), cos = Math.cos(cam.heading);
  const fwd = dx * sin + dz * cos;
  if (fwd < 8) return null;
  const right = dx * cos - dz * sin;
  const focal = view.h * 1.05;
  return {
    x: view.w / 2 + (right / fwd) * focal - cam.bank * view.w * 0.06,
    y: view.horizon - ((y - cam.y) / fwd) * focal + cam.pitch * view.h * 0.55,
    fwd, scale: focal / fwd,
  };
}

export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDeg(h) {
  return ((Math.round(h * 180 / Math.PI) % 360) + 360) % 360;
}
export function compassPoint(deg) {
  return ['N','NE','E','SE','S','SW','W','NW'][Math.round(deg / 45) % 8];
}
