// SKYFORGE ARCHIPELAGO — flight model, game modes, input, shot scenes.
// Chase/cockpit/tower cameras, 6 aircraft, 12 courses, 48 rings, 5 modes.
import { AIRCRAFT, COURSES, MODES, CALLOUTS, LIVERIES, RIVALS, rankFor, medalFor } from './data.js';
import { buildWorld, terrainHeight, angleWrap, WORLD } from './world.js';
import { drawSky, drawSea, drawWorld, drawWeather, drawAircraft, drawCockpit,
  drawHUD, drawHangar, drawResults, drawPause, drawTitleRibbon } from './render.js';
import { SkyAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 720, horizon: 430 };
const audio = new SkyAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const st = {
  screen: 'hangar', t: 0, camera: 'chase',
  selAircraft: 1, selCourse: 0, selMode: 0, selLivery: 0, rivals: [], balloons: [], flocks: [], roll: 0, rollDir: 0, stunts: 0, rivalBoard: '', thermals: [], fireworks: [], ghost: null, ghostPath: [], campaignStars: 0, liveryName: 'Factory', gust: 0,
  aircraft: AIRCRAFT[1], course: COURSES[0], mode: MODES[0], world: null,
  plane: { x: 0, y: 320, z: -2600, heading: 0, pitch: 0, bank: 0, speed: 150, vy: 0, throttle: 0.72 },
  score: 0, combo: 1, bestCombo: 1, nextRing: 0, ringsDone: 0, ringsTotal: 48,
  elapsed: 0, timeLeft: null, fuel: 100, hull: 100, boostMeter: 100, boosting: false,
  gear: false, flaps: false, stalling: false, terrainWarn: false, gForce: 1,
  callout: '', calloutUntil: 0, flash: '', flashUntil: 0,
  finished: false, medal: null, rank: 'Cadet', bestScore: 0,
  topSpeedSeen: 0, maxAlt: 0, landings: 0, dropsDone: 0, paused: false,
  objectiveText() {
    if (this.mode.id === 'storm-delivery') return `Deliver crates: ${this.dropsDone} / 12 drop zones`;
    if (this.mode.id === 'carrier-landing') return this.nextRing < 8
      ? `Approach rings: ${this.nextRing} / 8` : 'Trap on the carrier deck!';
    if (this.mode.id === 'airshow') return `Airshow stunts: ${this.stunts} · Q/E barrel roll`;
    if (this.mode.id === 'free-flight') return 'Explore the archipelago — land anywhere you like';
    if (this.mode.id === 'canyon-slalom') return `Low gates below 220 m: ring ${Math.min(this.nextRing + 1, 48)} of 48`;
    return `Fly ring ${Math.min(this.nextRing + 1, 48)} of 48 — gold arrow`;
  },
};
st.world = buildWorld(st.course);

function say(list) {
  st.callout = list[Math.floor(Math.random() * list.length)];
  st.calloutUntil = st.t + 4.2;
}
function flash(s) { st.flash = s; st.flashUntil = st.t + 1.6; }

function startFlight() {
  st.aircraft = { ...AIRCRAFT[st.selAircraft] };
  const livery = LIVERIES[st.selLivery]; st.liveryName = livery.name;
  if (livery.accent) st.aircraft.accent = livery.accent;
  st.course = COURSES[st.selCourse];
  st.mode = MODES[st.selMode];
  st.world = buildWorld(st.course);
  const ac = st.aircraft;
  st.plane = { x: 0, y: st.mode.id === 'carrier-landing' ? 240 : 330, z: -2800,
    heading: 0, pitch: 0, bank: 0, speed: ac.topSpeed * 0.62, vy: 0, throttle: 0.74 };
  if (st.mode.id === 'canyon-slalom') st.plane.y = 180;
  st.score = 0; st.combo = 1; st.bestCombo = 1; st.nextRing = 0; st.ringsDone = 0;
  st.ringsTotal = st.mode.id === 'carrier-landing' ? 8 : 48;
  st.elapsed = 0; st.timeLeft = st.mode.timeLimit || null;
  st.fuel = 100; st.hull = 100; st.boostMeter = 100; st.boosting = false;
  st.gear = st.mode.id === 'carrier-landing'; st.flaps = false;
  st.finished = false; st.medal = null; st.topSpeedSeen = 0; st.maxAlt = 0;
  st.landings = 0; st.dropsDone = 0; st.paused = false; st.screen = 'flight';
  st.stunts = 0; st.roll = 0; st.rollDir = 0;
  st.rivals = RIVALS.map((rv, i) => {
    const ring = st.world.rings[(i * 5 + 3) % 48];
    return { ...rv, x: ring.x, y: ring.y + 30, z: ring.z, heading: ring.heading,
      speed: 120 + rv.skill * 90, bank: -0.3, ringIdx: (i * 5 + 3) % 48, score: 0 };
  });
  st.balloons = Array.from({ length: 7 }, (_, i) => ({
    x: Math.sin(i * 2.4 + st.course.seed % 9) * (1500 + i * 620),
    z: Math.cos(i * 2.4 + st.course.seed % 9) * (1500 + i * 620),
    y: 420 + (i % 3) * 150, phase: i * 1.3,
    colors: [['#ff5a3c', '#ffd23f', '#fff'], ['#2a7fd4', '#37e0c8', '#fff'], ['#ff5a8a', '#7c5cff', '#fff']][i % 3],
  }));
  st.flocks = Array.from({ length: 5 }, (_, i) => ({
    x: Math.sin(i * 1.9) * 2600, z: Math.cos(i * 1.9) * 2600, y: 380 + i * 70, heading: i,
  }));
  st.thermals = st.world.islands.slice(1, 9).map((isl, i) => ({
    x: isl.x, z: isl.z, y: 120, lift: 16 + (i % 4) * 7,
  }));
  st.fireworks = Array.from({ length: 5 }, (_, i) => ({
    x: Math.sin(i * 2.6) * 2400, z: Math.cos(i * 2.6) * 2400, y: 560 + (i % 3) * 120,
    phase: i * 0.23, color: ['#ffd23f', '#ff5a8a', '#37e0c8', '#7c5cff', '#ff9a5c'][i],
  }));
  st.ghostPath = [];
  try {
    const saved = JSON.parse(localStorage.getItem('skyforge-ghost-' + st.course.id) || '[]');
    st.ghost = saved.length > 20 ? { path: saved, idx: 0, visible: true, x: saved[0][0], y: saved[0][1], z: saved[0][2], bank: 0 } : null;
    st.campaignStars = COURSES.filter(c => Number(localStorage.getItem('skyforge-best-' + c.id) || 0) > 0).length;
  } catch { st.ghost = null; }
  say(CALLOUTS.start); flash(st.mode.name);
  audio.ensure();
}

function endFlight(finished) {
  st.finished = finished; st.screen = 'results';
  st.medal = medalFor(st.score, st.course.par);
  st.rank = rankFor(st.score);
  const key = 'skyforge-best-' + st.course.id;
  try {
    st.bestScore = Math.max(st.score, Number(localStorage.getItem(key) || 0));
    localStorage.setItem(key, String(st.bestScore));
    if (st.ghostPath.length > 20) localStorage.setItem('skyforge-ghost-' + st.course.id, JSON.stringify(st.ghostPath));
    st.campaignStars = COURSES.filter(c => Number(localStorage.getItem('skyforge-best-' + c.id) || 0) > 0).length;
  } catch { st.bestScore = st.score; }
  const board = [...st.rivals.map(rv => ({ name: rv.name, score: Math.round(rv.score) })),
    { name: 'YOU', score: st.score }].sort((a, b) => b.score - a.score);
  st.rivalBoard = board.slice(0, 4).map((r, i) => `${i + 1}. ${r.name} ${r.score.toLocaleString()}`).join('   ·   ');
  if (finished) audio.fanfare();
}

// ---- Input -------------------------------------------------------------------
const keys = new Set();
let mouse = { x: 640, y: 360, down: false };
addEventListener('keydown', (e) => {
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(e.code)) e.preventDefault();
  keys.add(e.code); audio.ensure();
  if (st.screen === 'hangar') {
    if (e.code === 'ArrowLeft') st.selAircraft = (st.selAircraft + 5) % 6;
    if (e.code === 'ArrowRight') st.selAircraft = (st.selAircraft + 1) % 6;
    if (e.code === 'ArrowUp') st.selCourse = (st.selCourse + 11) % 12;
    if (e.code === 'ArrowDown') st.selCourse = (st.selCourse + 1) % 12;
    if (e.code === 'Tab') st.selMode = (st.selMode + 1) % MODES.length;
    if (e.code === 'KeyL') st.selLivery = (st.selLivery + 1) % LIVERIES.length;
    if (e.code === 'Enter' || e.code === 'Space') startFlight();
    syncSelection();
  } else if (st.screen === 'flight') {
    if (e.code === 'KeyP') st.paused = !st.paused;
    if (e.code === 'KeyM') flash(audio.toggleMute() ? 'MUTED' : 'SOUND ON');
    if (e.code === 'KeyC') st.camera = st.camera === 'chase' ? 'cockpit' : st.camera === 'cockpit' ? 'tower' : 'chase';
    if (e.code === 'KeyG') { st.gear = !st.gear; flash(st.gear ? 'GEAR DOWN' : 'GEAR UP'); }
    if (e.code === 'KeyF') { st.flaps = !st.flaps; flash(st.flaps ? 'FLAPS DOWN' : 'FLAPS UP'); }
    if ((e.code === 'KeyQ' || e.code === 'KeyE') && !st.rollDir) {
      st.rollDir = e.code === 'KeyQ' ? -1 : 1; st.roll = 0;
    }
    if (e.code === 'KeyR') startFlight();
    if (e.code === 'Escape') st.screen = 'hangar';
  } else if (st.screen === 'results') {
    if (e.code === 'KeyR' || e.code === 'Enter') startFlight();
    if (e.code === 'Escape') st.screen = 'hangar';
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * 1280 / r.width;
  mouse.y = (e.clientY - r.top) * 720 / r.height;
});
canvas.addEventListener('pointerdown', (e) => {
  audio.ensure(); mouse.down = true;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
  if (st.screen === 'hangar') {
    const cardW = (1280 - 90) / 6;
    if (y > 132 && y < 328) st.selAircraft = Math.min(5, Math.max(0, Math.floor((x - 30) / (cardW + 6))));
    if (y > 382 && y < 534) {
      const col = Math.min(5, Math.max(0, Math.floor((x - 30) / (cardW + 6))));
      st.selCourse = Math.min(11, col + (y > 458 ? 6 : 0));
    }
    if (y > 548 && y < 610) st.selMode = Math.min(MODES.length - 1, Math.max(0, Math.floor((x - 30) / ((1280 - 90) / MODES.length + 6))));
    if (y > 656 && y < 710 && x > 430 && x < 850) startFlight();
    syncSelection(); audio.click();
  } else if (st.screen === 'results') {
    if (y > 622 && y < 672 && x > 340 && x < 630) startFlight();
    if (y > 622 && y < 672 && x > 650 && x < 940) st.screen = 'hangar';
  }
});
addEventListener('pointerup', () => mouse.down = false);

function syncSelection() {
  st.aircraft = { ...AIRCRAFT[st.selAircraft] };
  const livery = LIVERIES[st.selLivery]; st.liveryName = livery.name;
  if (livery.accent) st.aircraft.accent = livery.accent;
  st.course = COURSES[st.selCourse];
  st.mode = MODES[st.selMode];
  st.world = buildWorld(st.course);
  // Hangar backdrop: a slow scenic orbit over the home island.
  st.plane = { x: Math.sin(st.t * 0.05) * 1800, y: 420, z: -2600 + Math.cos(st.t * 0.05) * 600,
    heading: 0.25, pitch: 0, bank: -0.18, speed: 160, vy: 0, throttle: 0.7 };
}

// ---- Flight model --------------------------------------------------------------
function update(dt) {
  st.t += dt;
  const p = st.plane, ac = st.aircraft;
  if (st.screen === 'hangar') { // scenic backdrop drift
    p.x += Math.sin(p.heading) * 26 * dt; p.z += Math.cos(p.heading) * 26 * dt;
    if (p.z > 2400) { p.z = -3200; p.x = -600; }
    p.bank = -0.16 + Math.sin(st.t * 0.5) * 0.08;
    for (const b of st.world.boats) { b.x += Math.sin(b.heading) * b.speed * dt; b.z += Math.cos(b.heading) * b.speed * dt; }
    return;
  }
  if (st.screen !== 'flight' || st.paused) return;
  st.elapsed += dt;
  if (st.timeLeft !== null) {
    st.timeLeft -= dt;
    if (st.timeLeft <= 0) { st.timeLeft = 0; endFlight(false); return; }
  }
  // Controls: keyboard pitch/bank, mouse steer while held
  let pitchIn = 0, bankIn = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) pitchIn -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) pitchIn += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) bankIn -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) bankIn += 1;
  if (mouse.down) {
    bankIn += Math.max(-1, Math.min(1, (mouse.x - 640) / 320));
    pitchIn += Math.max(-1, Math.min(1, (360 - mouse.y) / 260));
  }
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (keys.has('ControlLeft') || keys.has('ControlRight')) p.throttle = Math.max(0, p.throttle - dt * 0.55);
  st.boosting = keys.has('Space') && st.boostMeter > 1 && st.fuel > 0;
  st.boostMeter = Math.max(0, Math.min(100, st.boostMeter + (st.boosting ? -26 : 9) * dt));
  const braking = keys.has('KeyB');
  // Bank -> turn, pitch -> climb/dive, throttle -> speed (energy exchange)
  const targetBank = bankIn * 1.05;
  p.bank += (targetBank - p.bank) * Math.min(1, dt * 3.2);
  p.heading = angleWrap(p.heading + Math.sin(p.bank) * ac.turn * (140 / Math.max(70, p.speed)) * dt * 1.35);
  const targetPitch = pitchIn * 0.52;
  p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 2.6);
  const drag = (st.gear ? 9 : 0) + (st.flaps ? 7 : 0) + (braking ? 34 : 0) + Math.abs(p.bank) * 6;
  const thrust = p.throttle * ac.accel + (st.boosting ? 42 : 0);
  p.speed += (thrust - drag - p.pitch * 46 - (p.speed - ac.topSpeed * 0.55) * 0.11) * dt;
  p.speed = Math.max(0, Math.min(ac.topSpeed * 1.22, p.speed));
  const stallSpeed = ac.stall * (st.flaps ? 0.78 : 1);
  st.stalling = p.speed < stallSpeed && p.y > terrainHeight(st.world, p.x, p.z) + 24;
  p.vy = Math.sin(p.pitch) * p.speed * 0.62 + (p.speed - stallSpeed) * 0.06 - (st.stalling ? 26 : 0);
  p.vy = Math.max(-ac.climb * 1.7, Math.min(ac.climb * 1.5, p.vy));
  p.y += p.vy * dt;
  const wind = st.course.wind;
  p.x += (Math.sin(p.heading) * p.speed + Math.sin(st.t * 0.23) * wind) * dt;
  p.z += (Math.cos(p.heading) * p.speed + Math.cos(st.t * 0.19) * wind * 0.6) * dt;
  const rr2 = Math.hypot(p.x, p.z);
  if (rr2 > WORLD.radius) { p.x *= WORLD.radius / rr2; p.z *= WORLD.radius / rr2; flash('TURN BACK — EDGE OF THE ARCHIPELAGO'); }
  p.y = Math.min(WORLD.ceiling, p.y);
  st.gForce = 1 + Math.abs(Math.sin(p.bank)) * (p.speed / 130) + Math.max(0, pitchIn) * 0.7;
  st.topSpeedSeen = Math.max(st.topSpeedSeen, p.speed);
  st.maxAlt = Math.max(st.maxAlt, p.y);
  st.fuel = Math.max(0, st.fuel - dt * (0.14 + p.throttle * 0.34 + (st.boosting ? 0.5 : 0)) * (100 / ac.fuel));
  if (st.fuel <= 0) p.throttle = 0;
  for (const b of st.world.boats) { b.x += Math.sin(b.heading) * b.speed * dt; b.z += Math.cos(b.heading) * b.speed * dt; }
  for (const c of st.world.clouds) { c.x += c.drift * dt; if (c.x > 9000) c.x = -9000; }
  audio.setFlight(p.throttle, p.speed / ac.topSpeed, st.boosting);
  if (st.stalling && Math.random() < dt * 0.8) audio.warning();
  updateTraffic(dt);
  if (st.rollDir) {
    st.roll += st.rollDir * dt * Math.PI * 1.7;
    if (Math.abs(st.roll) >= Math.PI * 2) {
      st.roll = 0; st.rollDir = 0; st.stunts++;
      const pts = st.mode.id === 'airshow' ? 750 : 250;
      st.score += pts; flash('BARREL ROLL +' + pts); audio.ring(6);
    }
  }
  if (st.mode.id === 'airshow') {
    const ground = terrainHeight(st.world, p.x, p.z);
    if (p.y - ground < 55 && p.speed > 130 && !st.lowPassArmed) {
      st.lowPassArmed = true; st.stunts++; st.score += 500; flash('LOW PASS +500'); audio.ring(4);
    } else if (p.y - ground > 140) st.lowPassArmed = false;
  }
  checkRings(dt);
  checkGround();
}

function checkRings(dt) {
  const p = st.plane;
  if (st.mode.id === 'storm-delivery') {
    const drop = st.world.drops[st.dropsDone];
    if (drop && Math.hypot(p.x - drop.x, p.z - drop.z) < 190 && p.y < 320) {
      drop.done = true; st.dropsDone++; st.score += 900; st.combo++;
      flash('CRATE DELIVERED +' + 900); audio.ring(st.combo); say(CALLOUTS.ring);
      if (st.dropsDone >= 12) endFlight(true);
    }
    return;
  }
  const ring = st.world.rings[st.nextRing];
  if (!ring) return;
  const dist = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
  if (dist < ring.r + 26) {
    const centred = 1 - dist / (ring.r + 26);
    let pts = Math.round((300 + centred * 500) * (1 + (st.combo - 1) * 0.25));
    if (st.mode.id === 'canyon-slalom' && p.y > 220) { pts = 0; flash('TOO HIGH — GATE SCORES 0'); }
    else flash('RING ' + (ring.index + 1) + '  +' + pts + (st.combo > 1 ? '  COMBO ×' + st.combo : ''));
    ring.passed = true; st.ringsDone++; st.nextRing++;
    st.score += pts; st.combo = Math.min(12, st.combo + 1);
    st.bestCombo = Math.max(st.bestCombo, st.combo);
    if (st.mode.id === 'time-trial' && st.timeLeft !== null) st.timeLeft += 6;
    audio.ring(st.combo);
    if (st.combo >= 5) say(CALLOUTS.combo); else if (Math.random() < 0.4) say(CALLOUTS.ring);
    if (st.nextRing >= st.ringsTotal) {
      if (st.mode.id === 'carrier-landing') flash('NOW TRAP ON THE CARRIER DECK');
      else if (st.mode.id !== 'free-flight') endFlight(true);
    }
  } else if (dist < ring.r * 3.2 && !ring.warned) {
    ring.warned = true;
  }
  // Missed gate: flew well past it — combo resets, ring stays next (turn back)
  const behind = (ring.x - p.x) * Math.sin(p.heading) + (ring.z - p.z) * Math.cos(p.heading);
  if (behind < -420 && st.combo > 1) { st.combo = 1; flash('GATE BEHIND YOU — TURN BACK'); audio.miss(); }
}

function checkGround() {
  const p = st.plane;
  const ground = terrainHeight(st.world, p.x, p.z);
  st.terrainWarn = p.y < ground + 90 && p.vy < -6;
  // Carrier deck trap
  for (const c of st.world.carriers) {
    const along = (p.x - c.x) * Math.sin(c.heading) + (p.z - c.z) * Math.cos(c.heading);
    const side = (p.x - c.x) * Math.cos(c.heading) - (p.z - c.z) * Math.sin(c.heading);
    if (Math.abs(along) < 310 && Math.abs(side) < 65 && p.y <= c.deckY + 6 && p.y > c.deckY - 30) {
      landOn(c.deckY, 'CARRIER TRAP'); return;
    }
  }
  const rw = st.world.runway;
  if (Math.abs(p.x - rw.x) < rw.width / 2 + 14 && Math.abs(p.z - rw.z) < rw.length / 2 && p.y <= rw.y + 6) {
    landOn(rw.y, 'RUNWAY LANDING'); return;
  }
  if (p.y <= Math.max(ground, 2) + 4) {
    const gentle = p.vy > -9 && p.speed < st.aircraft.stall * 1.65 && Math.abs(p.bank) < 0.35;
    if (ground <= 3 && gentle && (st.aircraft.id === 'albatross' || st.gear)) landOn(4, 'WATER LANDING');
    else if (gentle && st.gear) landOn(ground + 4, 'FIELD LANDING');
    else crash(ground <= 3);
  }
}
function landOn(y, label) {
  const p = st.plane;
  const quality = Math.max(0, 1 - Math.abs(p.vy) / 14) ;
  const pts = Math.round(600 + quality * 900);
  st.score += pts; st.landings++;
  flash(label + ' +' + pts); say(CALLOUTS.landing); audio.thump();
  if (st.mode.id === 'carrier-landing' && label === 'CARRIER TRAP') { endFlight(true); return; }
  // Roll out, then lift off again so free flight continues
  p.y = y + 4; p.vy = 0; p.pitch = 0; p.bank = 0;
  p.speed = Math.max(0, p.speed - 60);
  if (p.speed < 40) { p.speed = st.aircraft.stall * 1.25; p.y = y + 130; flash('TAKING OFF AGAIN'); }
}
function crash(inWater) {
  st.hull -= 46; audio.thump(); if (inWater) audio.splash();
  say(CALLOUTS.crash); flash(inWater ? 'DITCHED!' : 'CRASHED!');
  if (st.hull <= 0) { endFlight(false); return; }
  const p = st.plane;
  p.y = 420; p.speed = st.aircraft.topSpeed * 0.6; p.pitch = 0; p.bank = 0; st.combo = 1;
}

// ---- Render ----------------------------------------------------------------------
function draw() {
  view.horizon = 430 + st.plane.pitch * 150;
  drawSky(ctx, st, view);
  drawSea(ctx, st, view);
  drawWorld(ctx, st, view);
  // Aircraft shadow on the sea
  if (st.camera === 'chase') {
    const shScale = Math.max(0.12, 1 - st.plane.y / 1500);
    ctx.fillStyle = 'rgba(0,20,40,0.35)';
    ctx.beginPath(); ctx.ellipse(640, Math.min(690, view.horizon + 190 * shScale + st.plane.y * 0.05),
      190 * shScale, 30 * shScale, 0, 0, 7); ctx.fill();
    drawAircraft(ctx, st, view, 640, 548, 1.12, st.plane.bank + (st.roll || 0), 0.52);
  } else if (st.camera === 'cockpit') {
    drawCockpit(ctx, st, view);
  } else { // tower: aircraft small against the field, HUD still live
    drawAircraft(ctx, st, view, 640 + Math.sin(st.t * 0.4) * 160, 380, 0.42);
    ctx.fillStyle = 'rgba(8,18,32,0.85)'; ctx.fillRect(0, 640, 1280, 80);
  }
  drawWeather(ctx, st, view);
  if (st.screen === 'flight') {
    drawHUD(ctx, st, view);
    if (st.elapsed < 6 || shot === 'cover') drawTitleRibbon(ctx, st, view);
    if (st.camera === 'cockpit') drawCockpit(ctx, st, view);
    if (st.paused) drawPause(ctx, st, view);
  } else if (st.screen === 'hangar') drawHangar(ctx, st, view);
  else if (st.screen === 'results') { drawHUD(ctx, st, view); drawResults(ctx, st, view); }
}

// ---- Deterministic screenshot scenes (real renders of this code) ------------------
function setupShot(name) {
  const scenes = {
    cover:   { aircraft: 1, course: 0, mode: 0, camera: 'chase' },
    hangar:  { aircraft: 5, course: 4, mode: 0, camera: 'chase' },
    canyon:  { aircraft: 3, course: 2, mode: 5, camera: 'chase' },
    landing: { aircraft: 0, course: 4, mode: 3, camera: 'cockpit' },
  };
  const s = scenes[name] || scenes.cover;
  st.selAircraft = s.aircraft; st.selCourse = s.course; st.selMode = s.mode;
  startFlight(); st.camera = s.camera; st.t = 12.4;
  const ring = st.world.rings[4];
  // Place the plane on the ring line so rings + runway + terrain fill the frame
  st.plane.x = ring.x - Math.sin(ring.heading) * 880;
  st.plane.z = ring.z - Math.cos(ring.heading) * 880;
  st.plane.y = ring.y - 34; st.plane.heading = ring.heading;
  st.plane.bank = name === 'canyon' ? -0.42 : -0.2;
  st.plane.pitch = 0.05; st.plane.speed = st.aircraft.topSpeed * 0.78; st.plane.throttle = 0.82;
  st.nextRing = 4; st.ringsDone = 4; st.score = 6840; st.combo = 5; st.bestCombo = 5;
  st.elapsed = 96; st.fuel = 78; st.hull = 96; st.boostMeter = 64;
  st.world.rings.forEach((r, i) => r.passed = i < 4);
  if (name === 'cover') { // home runway + harbor ahead-left, gold ring centred
    st.plane.x = -760; st.plane.z = -1980; st.plane.y = 330; st.plane.heading = 0.3;
    const r0 = st.world.rings[0]; r0.x = -180; r0.z = -1180; r0.y = 390; r0.heading = 0.28;
    const r1 = st.world.rings[1]; r1.x = 620; r1.z = -260; r1.y = 470; r1.heading = 0.5;
    st.nextRing = 0; st.ringsDone = 0; st.score = 0; st.combo = 1;
    st.world.rings.forEach((r) => r.passed = false);
    st.callout = CALLOUTS.start[0]; st.calloutUntil = 99;
  }
  if (name === 'landing') {
    const c = st.world.carriers[0];
    st.plane.x = c.x - Math.sin(c.heading) * 950; st.plane.z = c.z - Math.cos(c.heading) * 950;
    st.plane.y = 96; st.plane.pitch = -0.05; st.plane.heading = c.heading; st.plane.bank = 0.06;
    st.plane.speed = 92; st.plane.throttle = 0.44; st.gear = true; st.flaps = true;
    st.nextRing = 8; st.ringsDone = 8; st.score = 5210;
    st.callout = 'Tower: Carrier in sight. Gear down, call the ball.';
    st.calloutUntil = 99;
  }
  if (name === 'cover' || name === 'canyon') {
    st.rivals.slice(0, 3).forEach((rv, i) => {
      rv.x = st.plane.x + Math.sin(st.plane.heading) * (950 + i * 480) + (i - 1) * 430;
      rv.z = st.plane.z + Math.cos(st.plane.heading) * (950 + i * 480);
      rv.y = st.plane.y + 36 - i * 22; rv.bank = -0.4 + i * 0.25;
    });
    st.balloons[0].x = st.plane.x + Math.sin(st.plane.heading) * 1900 - 700;
    st.balloons[0].z = st.plane.z + Math.cos(st.plane.heading) * 1900;
    st.balloons[0].y = st.plane.y + 190;
    st.flocks[0].x = st.plane.x + Math.sin(st.plane.heading) * 900 + 420;
    st.flocks[0].z = st.plane.z + Math.cos(st.plane.heading) * 900;
    st.flocks[0].y = st.plane.y + 90;
    if (name === 'canyon') { st.stunts = 7; st.score = 9120; }
  }
  st.campaignStars = 7; st.liveryName = LIVERIES[st.selLivery].name;
  if (name === 'cover') {
    st.thermals[0].x = st.plane.x + 900; st.thermals[0].z = st.plane.z + 1500;
    st.fireworks[0].x = st.plane.x - 800; st.fireworks[0].z = st.plane.z + 2600; st.fireworks[0].y = 620;
    st.ghost = { path: [[0,0,0]], idx: 0, visible: true,
      x: st.plane.x + Math.sin(st.plane.heading) * 1250 - 520,
      z: st.plane.z + Math.cos(st.plane.heading) * 1250, y: st.plane.y + 70, bank: 0.35 };
  }
  if (name === 'hangar') { st.screen = 'hangar'; syncSelection(); st.t = 12.4; st.campaignStars = 7; }
  draw();
}

if (shot) setupShot(shot);
else {
  syncSelection();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function updateTraffic(dt) {
  st.gust = Math.sin(st.t * 0.7) * st.course.wind;
  for (const th of st.thermals) {
    if (Math.hypot(st.plane.x - th.x, st.plane.z - th.z) < 340 && st.plane.y < 900) {
      st.plane.vy += th.lift * dt * 2.2;
      st.plane.y += th.lift * dt;
      if (!th.announced) { th.announced = true; flash('THERMAL LIFT ↑'); }
    } else th.announced = false;
  }
  if (Math.floor(st.elapsed * 2) !== Math.floor((st.elapsed - dt) * 2)) {
    st.ghostPath.push([Math.round(st.plane.x), Math.round(st.plane.y), Math.round(st.plane.z)]);
    if (st.ghostPath.length > 900) st.ghostPath.shift();
  }
  if (st.ghost && st.ghost.path.length) {
    st.ghost.idx = Math.min(st.ghost.path.length - 1, Math.floor(st.elapsed * 2));
    const gp = st.ghost.path[st.ghost.idx];
    st.ghost.x = gp[0]; st.ghost.y = gp[1]; st.ghost.z = gp[2];
  }
  for (const rv of st.rivals) {
    const ring = st.world.rings[rv.ringIdx];
    const want = Math.atan2(ring.x - rv.x, ring.z - rv.z);
    const diff = angleWrap(want - rv.heading);
    rv.heading = angleWrap(rv.heading + Math.max(-0.7, Math.min(0.7, diff)) * dt * 1.4);
    rv.bank += ((diff > 0 ? 0.55 : -0.55) - rv.bank) * Math.min(1, dt * 2);
    rv.x += Math.sin(rv.heading) * rv.speed * dt;
    rv.z += Math.cos(rv.heading) * rv.speed * dt;
    rv.y += (ring.y + 26 - rv.y) * Math.min(1, dt * 0.7);
    if (Math.hypot(rv.x - ring.x, rv.z - ring.z) < 150) {
      rv.ringIdx = (rv.ringIdx + 1) % 48;
      rv.score += 420 * rv.skill;
    }
    // Near-miss bonus when a rival flashes past the player
    const d = Math.hypot(rv.x - st.plane.x, rv.y - st.plane.y, rv.z - st.plane.z);
    if (d < 85 && !rv.nearMissed) {
      rv.nearMissed = true; st.stunts++;
      const pts = st.mode.id === 'airshow' ? 650 : 200;
      st.score += pts; flash('NEAR MISS — ' + rv.name + ' +' + pts); audio.ring(8);
    } else if (d > 420) rv.nearMissed = false;
  }
  for (const f of st.flocks) {
    f.heading += dt * 0.05;
    f.x += Math.sin(f.heading) * 34 * dt;
    f.z += Math.cos(f.heading) * 34 * dt;
  }
}
