// Canvas renderer: sky, sea, archipelago billboards, rings, runway, carrier,
// the player's aircraft in chase/cockpit view, lit cockpit instruments and HUD.
import { project, headingDeg, compassPoint, angleWrap } from './world.js';
import { AIRCRAFT, COURSES, MODES, CONTROLS } from './data.js';

export const SKIES = {
  dawn:  { top:'#3a5a9e', mid:'#e8907a', low:'#ffd9a0', sun:'#fff3c4', sunY:0.34, sea:'#1d6f8e', sea2:'#2a93b8', land:'#2e8b6e', land2:'#57b87e', rock:'#6b7a8a', fog:'rgba(255,190,140,', dark:0.12 },
  day:   { top:'#2a7fd4', mid:'#7ec8f0', low:'#dff4ff', sun:'#fffbe8', sunY:0.16, sea:'#14708f', sea2:'#25a3c4', land:'#27a06b', land2:'#5cc47e', rock:'#7a8a99', fog:'rgba(200,235,255,', dark:0 },
  dusk:  { top:'#2a2a5e', mid:'#c65a7a', low:'#ffb37a', sun:'#ffd9a0', sunY:0.4, sea:'#1d4a6b', sea2:'#2a6b8e', land:'#2a6b4f', land2:'#3f8a5f', rock:'#5a5a72', fog:'rgba(255,160,120,', dark:0.25 },
  night: { top:'#060d24', mid:'#12244a', low:'#1d3a5e', sun:'#e8f0ff', sunY:0.18, sea:'#0a2c44', sea2:'#123f5c', land:'#14382a', land2:'#1d4a36', rock:'#2a3a4a', fog:'rgba(30,50,90,', dark:0.55 },
};

export function skyFor(course) {
  const base = { ...(SKIES[course.time] || SKIES.day) };
  if (course.id === 'canyon-teeth') Object.assign(base, { land:'#b5533c', land2:'#d98a5a', rock:'#9c5a2e', sea:'#7a6a4a', sea2:'#a58a5a' });
  if (course.id === 'volcano-heart') Object.assign(base, { land:'#4a3a2e', land2:'#6b4a33', rock:'#3a2a33' });
  if (course.id === 'frostbite') Object.assign(base, { land:'#dfeefc', land2:'#ffffff', rock:'#8aa8c4' });
  if (course.id === 'golden-steppe') Object.assign(base, { land:'#a58a3a', land2:'#e8c86b' });
  if (course.id === 'sakura-drift') Object.assign(base, { land:'#5aa469', land2:'#8fce9e' });
  return base;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(8,18,32,0.72)') {
  rr(ctx, x, y, w, h, 10); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#fff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}

export function drawSky(ctx, st, view) {
  const sky = skyFor(st.course), { w, h } = view;
  const g = ctx.createLinearGradient(0, 0, 0, view.horizon + 60);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, view.horizon + 2);
  // Stars at night / aurora ribbons
  if (st.course.time === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 130; i++) {
      const sx = ((i * 733 + Math.floor(st.plane.heading * 90)) % w + w) % w;
      const sy = (i * 389) % Math.max(60, view.horizon - 40);
      ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (st.course.weather === 'aurora') {
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const y = 60 + band * 42 + Math.sin(x / 190 + st.t * 0.4 + band) * 30;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${60 + band * 40},255,${180 - band * 30},0.28)`;
        ctx.lineWidth = 26 - band * 6; ctx.stroke();
      }
    }
  }
  // Sun / moon with glow, positioned by heading
  const sunAngle = angleWrap(0.7 - st.plane.heading);
  const sunX = w / 2 + sunAngle * w * 0.55, sunY = view.horizon * sky.sunY + st.plane.pitch * h * 0.4;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, sky.sun); glow.addColorStop(0.18, sky.sun + 'cc'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath(); ctx.arc(sunX, sunY, st.course.time === 'night' ? 26 : 34, 0, 7);
  ctx.fillStyle = sky.sun; ctx.fill();
  if (st.course.time === 'night') { ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 21, 0, 7); ctx.fillStyle = sky.mid; ctx.fill(); }
  // Distant mountain silhouette layers (parallax by heading)
  for (let layer = 0; layer < 2; layer++) {
    ctx.beginPath(); ctx.moveTo(0, view.horizon + 2);
    const amp = layer === 0 ? 120 : 66, base = view.horizon + 2;
    for (let x = 0; x <= w; x += 16) {
      const n = Math.sin((x + st.plane.heading * (layer ? 520 : 260)) / (layer ? 130 : 210)) * 0.6
        + Math.sin((x + st.plane.heading * 900) / 61) * 0.4;
      ctx.lineTo(x, base - amp * (0.45 + Math.abs(n) * 0.75));
    }
    ctx.lineTo(w, view.horizon + 2); ctx.closePath();
    ctx.fillStyle = layer === 0 ? sky.rock : sky.land;
    ctx.globalAlpha = layer === 0 ? 0.5 : 0.72; ctx.fill(); ctx.globalAlpha = 1;
  }
}

export function drawSea(ctx, st, view) {
  const sky = skyFor(st.course), { w, h } = view;
  const g = ctx.createLinearGradient(0, view.horizon, 0, h);
  g.addColorStop(0, sky.sea2); g.addColorStop(0.25, sky.sea); g.addColorStop(1, '#0a3a52');
  ctx.fillStyle = g; ctx.fillRect(0, view.horizon, w, h - view.horizon);
  // Sun glitter path + moving wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const yy = view.horizon + 8 + ((i * 53 + st.t * 26) % Math.max(30, h - view.horizon - 10));
    const spread = 30 + (yy - view.horizon) * 1.6;
    const xx = w / 2 + Math.sin(i * 12.9) * spread + angleWrap(0.7 - st.plane.heading) * w * 0.4;
    ctx.globalAlpha = 0.1 + (i % 5) * 0.07;
    ctx.beginPath(); ctx.moveTo(xx - 14 - (yy - view.horizon) / 8, yy);
    ctx.lineTo(xx + 14 + (yy - view.horizon) / 8, yy); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Projected foam grid gives speed sensation low over water
  ctx.strokeStyle = 'rgba(180,240,255,0.16)'; ctx.lineWidth = 1.5;
  const cam = camOf(st);
  for (let gx = -6; gx <= 6; gx++) {
    ctx.beginPath(); let started = false;
    for (let d = 120; d <= 5200; d += 340) {
      const p = project(cam, st.plane.x + Math.sin(st.plane.heading) * d + Math.cos(st.plane.heading) * gx * 420,
        0, st.plane.z + Math.cos(st.plane.heading) * d - Math.sin(st.plane.heading) * gx * 420, view);
      if (!p) continue;
      started ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); started = true;
    }
    ctx.stroke();
  }
}

export function camOf(st) {
  const p = st.plane;
  const back = st.camera === 'cockpit' ? 0 : st.camera === 'tower' ? 0 : 46;
  return { x: p.x - Math.sin(p.heading) * back, y: p.y + (st.camera === 'chase' ? 13 : 3),
    z: p.z - Math.cos(p.heading) * back, heading: p.heading, pitch: p.pitch, bank: p.bank };
}

function fogAlpha(sky, fwd) { return Math.min(0.82, fwd / 9500); }

export function drawWorld(ctx, st, view) {
  const sky = skyFor(st.course), cam = camOf(st), world = st.world;
  const items = [];
  const add = (kind, obj, x, y, z) => {
    const p = project(cam, x, y, z, view);
    if (p && p.fwd < 12500) items.push({ kind, obj, p });
  };
  for (const isl of world.islands) add('island', isl, isl.x, 0, isl.z);
  for (const pk of world.peaks) add('peak', pk, pk.x, 0, pk.z);
  for (const b of world.buildings) add('building', b, b.x, 0, b.z);
  for (const t of world.trees) add('tree', t, t.x, 26, t.z);
  for (const pr of world.props) add(pr.kind, pr, pr.x, 0, pr.z);
  for (const bt of world.boats) add('boat', bt, bt.x, 0, bt.z);
  for (const c of world.carriers) add('carrier', c, c.x, 0, c.z);
  add('runway', world.runway, world.runway.x, world.runway.y, world.runway.z);
  for (const r of world.rings) if (!r.passed) add('ring', r, r.x, r.y, r.z);
  for (const d of world.drops) if (!d.done && st.mode.id === 'storm-delivery') add('drop', d, d.x, d.y, d.z);
  items.sort((a, b) => b.p.fwd - a.p.fwd);
  for (const it of items) {
    const { p, obj } = it, s = p.scale;
    ctx.save();
    if (it.kind === 'island') {
      const wdt = obj.r * 2 * s, hgt = Math.max(6, (obj.h + 60) * s);
      const g = ctx.createLinearGradient(0, p.y - hgt, 0, p.y + hgt * 0.24);
      g.addColorStop(0, sky.land2); g.addColorStop(0.75, sky.land); g.addColorStop(1, '#e8d9a0');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.ellipse(p.x, p.y, wdt / 2, hgt * 0.62, 0, Math.PI, 0);
      ctx.ellipse(p.x, p.y, wdt / 2, hgt * 0.2, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1, 3 * s);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + hgt * 0.06, wdt / 2, hgt * 0.2, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    } else if (it.kind === 'peak') {
      const wdt = obj.w * 1.7 * s, hgt = obj.h * s;
      const g = ctx.createLinearGradient(p.x - wdt / 2, 0, p.x + wdt / 2, 0);
      g.addColorStop(0, sky.rock); g.addColorStop(0.5, '#93a5b5'); g.addColorStop(1, '#55636f');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(p.x - wdt / 2, p.y); ctx.lineTo(p.x - wdt * 0.12, p.y - hgt * 0.72);
      ctx.lineTo(p.x, p.y - hgt); ctx.lineTo(p.x + wdt * 0.22, p.y - hgt * 0.6);
      ctx.lineTo(p.x + wdt / 2, p.y); ctx.closePath(); ctx.fill();
      if (obj.snow || st.course.id === 'frostbite') {
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath();
        ctx.moveTo(p.x - wdt * 0.13, p.y - hgt * 0.8); ctx.lineTo(p.x, p.y - hgt);
        ctx.lineTo(p.x + wdt * 0.12, p.y - hgt * 0.78); ctx.lineTo(p.x + wdt * 0.03, p.y - hgt * 0.7);
        ctx.lineTo(p.x - wdt * 0.04, p.y - hgt * 0.74); ctx.closePath(); ctx.fill();
      }
      if (st.course.id === 'volcano-heart' && obj.h > 520) {
        ctx.fillStyle = '#ff6a2a'; ctx.beginPath();
        ctx.ellipse(p.x, p.y - hgt + 4 * s, wdt * 0.09, Math.max(2, 10 * s), 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,120,40,0.8)'; ctx.lineWidth = Math.max(1, 5 * s);
        ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt); ctx.lineTo(p.x + wdt * 0.14, p.y - hgt * 0.42); ctx.stroke();
      }
    } else if (it.kind === 'building') {
      const wdt = Math.max(2, obj.w * s), hgt = Math.max(3, obj.h * s);
      ctx.fillStyle = st.course.time === 'night' ? '#1a2a44' : ['#e8dcc8', '#cfd8e2', '#e8c8a8', '#b8c8d8'][Math.floor(obj.hue * 4)];
      ctx.fillRect(p.x - wdt / 2, p.y - hgt, wdt, hgt);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(p.x + wdt * 0.14, p.y - hgt, wdt * 0.36, hgt);
      ctx.fillStyle = '#8a4a3a'; ctx.beginPath();
      ctx.moveTo(p.x - wdt * 0.58, p.y - hgt); ctx.lineTo(p.x, p.y - hgt - wdt * 0.34);
      ctx.lineTo(p.x + wdt * 0.58, p.y - hgt); ctx.closePath(); ctx.fill();
      if (wdt > 9) {
        ctx.fillStyle = st.course.time === 'night' || st.course.time === 'dusk' ? '#ffd97a' : 'rgba(70,120,160,0.85)';
        const cols = Math.max(1, Math.floor(wdt / 11)), rows = Math.max(1, Math.floor(hgt / 15));
        for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rows; ry++) {
          if ((cx * 7 + ry * 13 + Math.floor(obj.lit * 40)) % 3 === 0) continue;
          ctx.fillRect(p.x - wdt / 2 + 3 + cx * 11, p.y - hgt + 5 + ry * 15, 5, 7);
        }
      }
    } else if (it.kind === 'tree') {
      const hgt = Math.max(2, obj.s * 2.1 * s), wdt = hgt * 0.42;
      ctx.fillStyle = '#5a4030'; ctx.fillRect(p.x - 1.5, p.y - hgt * 0.3, 3, hgt * 0.3);
      if (obj.kind === 'palm') {
        ctx.strokeStyle = '#2e9e6b'; ctx.lineWidth = Math.max(1, 3 * s);
        for (let f = 0; f < 6; f++) {
          const a = -Math.PI * 0.9 + f * 0.36;
          ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt);
          ctx.quadraticCurveTo(p.x + Math.cos(a) * wdt, p.y - hgt + Math.sin(a) * wdt * 0.5,
            p.x + Math.cos(a) * wdt * 1.7, p.y - hgt + wdt * 0.55); ctx.stroke();
        }
      } else {
        ctx.fillStyle = obj.hue > 0.85 ? '#e88ab0' : sky.land;
        for (let tier = 0; tier < 3; tier++) {
          const tw = wdt * (1 - tier * 0.26), ty = p.y - hgt * (0.24 + tier * 0.27);
          ctx.beginPath(); ctx.moveTo(p.x - tw / 2, ty); ctx.lineTo(p.x, ty - hgt * 0.42);
          ctx.lineTo(p.x + tw / 2, ty); ctx.closePath(); ctx.fill();
        }
      }
    } else if (it.kind === 'lighthouse') {
      const hgt = Math.max(6, obj.h * s), wdt = Math.max(3, 26 * s);
      for (let band = 0; band < 5; band++) {
        ctx.fillStyle = band % 2 ? '#e84a4a' : '#f4f4f4';
        const bw = wdt * (1 - band * 0.09);
        ctx.fillRect(p.x - bw / 2, p.y - hgt * (band + 1) / 5, bw, hgt / 5);
      }
      ctx.fillStyle = '#223'; ctx.fillRect(p.x - wdt * 0.34, p.y - hgt - wdt * 0.4, wdt * 0.68, wdt * 0.42);
      const beam = 0.5 + 0.5 * Math.sin(st.t * 1.6 + obj.phase);
      ctx.fillStyle = `rgba(255,240,160,${0.25 + beam * 0.6})`;
      ctx.beginPath(); ctx.arc(p.x, p.y - hgt - wdt * 0.18, Math.max(2, wdt * 0.24), 0, 7); ctx.fill();
      ctx.globalAlpha = 0.14 + beam * 0.2; ctx.fillStyle = '#fff2b0';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt);
      ctx.lineTo(p.x + Math.sin(st.t * 1.6 + obj.phase) * hgt * 3.2, p.y - hgt + hgt * 0.5);
      ctx.lineTo(p.x + Math.sin(st.t * 1.6 + obj.phase) * hgt * 3.2, p.y - hgt + hgt * 1.1);
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    } else if (it.kind === 'turbine') {
      const hgt = Math.max(8, obj.h * s);
      ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = Math.max(1.5, 6 * s);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - hgt); ctx.stroke();
      ctx.lineWidth = Math.max(1, 4 * s);
      for (let bl = 0; bl < 3; bl++) {
        const a = st.t * 2.2 + obj.phase + bl * Math.PI * 2 / 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt);
        ctx.lineTo(p.x + Math.cos(a) * hgt * 0.42, p.y - hgt + Math.sin(a) * hgt * 0.42); ctx.stroke();
      }
    } else if (it.kind === 'pagoda') {
      const hgt = Math.max(6, obj.h * s);
      for (let tier = 0; tier < 4; tier++) {
        const tw = hgt * (0.62 - tier * 0.11), ty = p.y - hgt * tier / 4;
        ctx.fillStyle = '#f0e2cc'; ctx.fillRect(p.x - tw * 0.32, ty - hgt / 4, tw * 0.64, hgt / 4);
        ctx.fillStyle = '#a83a3a'; ctx.beginPath();
        ctx.moveTo(p.x - tw / 2, ty - hgt / 4); ctx.quadraticCurveTo(p.x, ty - hgt / 4 - tw * 0.3, p.x + tw / 2, ty - hgt / 4);
        ctx.lineTo(p.x + tw * 0.36, ty - hgt / 4 + 3); ctx.lineTo(p.x - tw * 0.36, ty - hgt / 4 + 3);
        ctx.closePath(); ctx.fill();
      }
    } else if (it.kind === 'boat') {
      const wdt = Math.max(3, obj.s * 2.2 * s), hgt = Math.max(2, obj.s * 0.55 * s);
      ctx.fillStyle = ['#e84a4a', '#f4f4f4', '#2a7fd4', '#f2b134'][Math.floor(obj.hue * 4)];
      ctx.beginPath(); ctx.moveTo(p.x - wdt / 2, p.y); ctx.lineTo(p.x + wdt / 2, p.y);
      ctx.lineTo(p.x + wdt * 0.34, p.y + hgt); ctx.lineTo(p.x - wdt * 0.34, p.y + hgt); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath();
      ctx.moveTo(p.x, p.y - hgt * 2.6); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + wdt * 0.3, p.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(p.x - wdt * 0.7, p.y + hgt + 2); ctx.lineTo(p.x + wdt * 0.7, p.y + hgt + 2); ctx.stroke();
    } else if (it.kind === 'carrier' || it.kind === 'runway') {
      drawDeck(ctx, st, view, cam, obj, it.kind === 'carrier');
    } else if (it.kind === 'ring') {
      drawRing(ctx, st, p, obj);
    } else if (it.kind === 'drop') {
      const r = Math.max(8, 70 * s);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(2, 7 * s);
      ctx.setLineDash([12, 9]); ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.34, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'DROP ' + (obj.index + 1), p.x, p.y - r * 0.55, Math.max(11, 30 * s), '#ffd23f', 'center', 900);
    }
    ctx.restore();
  }
  drawTraffic(ctx, st, view, cam);
  drawClouds(ctx, st, view, cam);
}

function drawDeck(ctx, st, view, cam, deck, isCarrier) {
  const len = isCarrier ? 620 : deck.length, wid = isCarrier ? 130 : deck.width;
  const y = isCarrier ? deck.deckY : deck.y;
  const sin = Math.sin(deck.heading), cos = Math.cos(deck.heading);
  const corner = (along, side) => project(cam,
    deck.x + sin * along + cos * side, y, deck.z + cos * along - sin * side, view);
  const a = corner(-len / 2, -wid / 2), b = corner(-len / 2, wid / 2);
  const c = corner(len / 2, wid / 2), d = corner(len / 2, -wid / 2);
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = isCarrier ? '#3c4654' : '#2e343c';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = Math.max(1, 4 * a.scale);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();
  // Centreline dashes + threshold bars + edge lights
  ctx.strokeStyle = '#ffd23f';
  for (let i = 0; i < 12; i++) {
    const p1 = corner(-len / 2 + i * len / 12 + 12, 0), p2 = corner(-len / 2 + (i + 0.55) * len / 12, 0);
    if (p1 && p2) { ctx.lineWidth = Math.max(1, 5 * p1.scale); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  for (let i = -3; i <= 3; i++) {
    const p1 = corner(-len / 2 + 26, i * wid / 8), p2 = corner(-len / 2 + 120, i * wid / 8);
    if (p1 && p2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, 7 * p1.scale);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  for (let i = 0; i <= 14; i++) {
    for (const side of [-wid / 2, wid / 2]) {
      const p = corner(-len / 2 + i * len / 14, side);
      if (!p) continue;
      const blink = Math.sin(st.t * 4 + i) > 0;
      ctx.fillStyle = blink ? '#7ee8fa' : '#2a7fd4';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 6 * p.scale), 0, 7); ctx.fill();
    }
  }
  if (isCarrier) {
    const tower = corner(-len * 0.18, wid * 0.62);
    if (tower) {
      const th = Math.max(8, 95 * tower.scale), tw = Math.max(5, 52 * tower.scale);
      ctx.fillStyle = '#4a5566'; ctx.fillRect(tower.x - tw / 2, tower.y - th, tw, th);
      ctx.fillStyle = '#ffd97a';
      for (let r2 = 0; r2 < 4; r2++) ctx.fillRect(tower.x - tw * 0.36, tower.y - th + 6 + r2 * th / 4.4, tw * 0.72, 4);
      text(ctx, 'SKYFORGE CV-1', (a.x + c.x) / 2, (a.y + c.y) / 2, Math.max(10, 34 * a.scale), 'rgba(255,255,255,0.85)', 'center', 900);
    }
  } else {
    const mid = corner(0, wid * 1.5);
    if (mid) text(ctx, 'SKYFORGE FIELD 36', mid.x, mid.y, Math.max(10, 40 * mid.scale), 'rgba(255,255,255,0.9)', 'center', 900);
  }
}

function drawRing(ctx, st, p, ring) {
  const isNext = ring.index === st.nextRing;
  const r = Math.max(4, ring.r * p.scale);
  const squash = 0.32 + 0.68 * Math.abs(Math.cos(angleWrap(ring.heading - st.plane.heading)));
  const colors = isNext ? ['#ffd23f', '#ff7847'] : ring.missed ? ['#8a93a3', '#5a6270'] : ['#37e0c8', '#2a7fd4'];
  ctx.save();
  ctx.shadowColor = colors[0]; ctx.shadowBlur = isNext ? 26 : 10;
  ctx.strokeStyle = colors[0]; ctx.lineWidth = Math.max(2.5, 13 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * squash, r, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = colors[1]; ctx.lineWidth = Math.max(1.2, 5 * p.scale);
  ctx.setLineDash([Math.max(6, 26 * p.scale), Math.max(5, 18 * p.scale)]);
  ctx.lineDashOffset = -st.t * 90;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * squash, r, 0, 0, 7); ctx.stroke();
  ctx.setLineDash([]); ctx.shadowBlur = 0;
  // Beacon pillars + number flag on the next ring
  if (isNext) {
    const grad = ctx.createLinearGradient(0, p.y - r * 3.4, 0, p.y + r);
    grad.addColorStop(0, 'rgba(255,210,63,0)'); grad.addColorStop(1, 'rgba(255,210,63,0.4)');
    ctx.fillStyle = grad; ctx.fillRect(p.x - Math.max(3, r * 0.14), p.y - r * 3.4, Math.max(6, r * 0.28), r * 4.4);
    panel(ctx, p.x - 44, p.y - r - 46, 88, 34, 'rgba(120,70,0,0.82)');
    text(ctx, 'RING ' + (ring.index + 1), p.x, p.y - r - 29, 19, '#ffe9a0', 'center', 900);
  } else if (r > 26) {
    text(ctx, String(ring.index + 1), p.x, p.y - r - 14, 16, 'rgba(255,255,255,0.9)', 'center', 900);
  }
  ctx.restore();
}

function drawClouds(ctx, st, view, cam) {
  const dark = st.course.weather === 'storm';
  const sorted = st.world.clouds.map((c) => ({ c, p: project(cam, c.x, c.y, c.z, view) }))
    .filter((x) => x.p && x.p.fwd < 13000).sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { c, p } of sorted) {
    const wdt = c.s * p.scale * 0.52, hgt = wdt * 0.3;
    if (wdt < 14) continue;
    ctx.fillStyle = dark ? 'rgba(52,58,78,0.88)' : st.course.time === 'night' ? 'rgba(40,58,92,0.8)' : 'rgba(255,255,255,0.78)';
    for (let puff = 0; puff < 5; puff++) {
      const px = p.x + (puff - 2) * wdt * 0.2, py = p.y + Math.sin(puff * 2.4 + c.shade * 9) * hgt * 0.22;
      ctx.beginPath(); ctx.ellipse(px, py, wdt * (0.3 - Math.abs(puff - 2) * 0.045), hgt * (0.62 - Math.abs(puff - 2) * 0.1), 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = dark ? 'rgba(30,34,50,0.5)' : 'rgba(160,190,220,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + hgt * 0.34, wdt * 0.46, hgt * 0.3, 0, 0, 7); ctx.fill();
  }
}

export function drawWeather(ctx, st, view) {
  const { w, h } = view, wx = st.course.weather;
  if (wx === 'storm') {
    ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 130; i++) {
      const x = (i * 173 + st.t * 620) % w, y = (i * 271 + st.t * 980) % h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26); ctx.stroke();
    }
    if (Math.sin(st.t * 0.7) > 0.996) { ctx.fillStyle = 'rgba(220,235,255,0.35)'; ctx.fillRect(0, 0, w, h); }
  } else if (wx === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 150; i++) {
      const x = (i * 197 + Math.sin(st.t + i) * 30 + st.t * 40) % w, y = (i * 149 + st.t * 130) % h;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
    }
  } else if (wx === 'petals') {
    ctx.fillStyle = 'rgba(255,170,205,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 211 + st.t * 90 + Math.sin(st.t * 2 + i) * 26) % w, y = (i * 167 + st.t * 60) % h;
      ctx.save(); ctx.translate(x, y); ctx.rotate(st.t + i);
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  } else if (wx === 'ash') {
    ctx.fillStyle = 'rgba(255,150,80,0.8)';
    for (let i = 0; i < 80; i++) {
      const x = (i * 181 + st.t * 70) % w, y = h - ((i * 139 + st.t * 90) % h);
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
    }
  }
}

// ---- The player's aircraft, drawn large in chase view ----------------------
export function drawAircraft(ctx, st, view, cx, cy, scale, bankOverride, squash = 1) {
  const ac = st.aircraft, p = st.plane;
  const bank = bankOverride !== undefined ? bankOverride : p.bank;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(bank * 0.85); ctx.scale(scale, scale * squash);
  // Contrails / boost flame
  if (st.boosting || p.speed > ac.topSpeed * 0.82) {
    for (const side of [-1, 1]) {
      const g = ctx.createLinearGradient(side * 150, 6, side * 150, 190);
      g.addColorStop(0, st.boosting ? 'rgba(255,160,60,0.85)' : 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(side * 138, 2); ctx.lineTo(side * 164, 2); ctx.lineTo(side * 152, 190); ctx.closePath(); ctx.fill();
    }
  }
  // Main wing (swept, accent tips, aileron lines, nav lights)
  const wingSpan = ac.kind === 'glider' ? 430 : ac.kind === 'prop4' ? 380 : 340;
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(0, 0, side * wingSpan / 2, 40);
    g.addColorStop(0, ac.wing); g.addColorStop(1, ac.accent);
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(side * 26, -16); ctx.lineTo(side * wingSpan / 2, 26);
    ctx.lineTo(side * wingSpan / 2, 48); ctx.lineTo(side * 30, 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * wingSpan * 0.3, 8); ctx.lineTo(side * wingSpan * 0.3, 38); ctx.stroke();
    const navOn = Math.sin(st.t * 6) > -0.2;
    ctx.fillStyle = navOn ? (side < 0 ? '#ff4040' : '#40ff80') : '#333';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = navOn ? 16 : 0;
    ctx.beginPath(); ctx.arc(side * wingSpan / 2, 36, 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    if (ac.kind === 'prop4' || ac.kind === 'prop') {
      const ex = side * wingSpan * (ac.kind === 'prop4' ? 0.3 : 0.0);
      if (ac.kind === 'prop4') drawEngine(ctx, st, ex, 22, 0.72);
    }
    if (ac.kind === 'jet') { // underwing pods
      ctx.fillStyle = ac.body; rr(ctx, side * wingSpan * 0.3 - 13, 22, 26, 52, 12); ctx.fill();
      ctx.fillStyle = st.boosting ? '#ffb347' : '#59c2ff';
      ctx.beginPath(); ctx.ellipse(side * wingSpan * 0.3, 76, 9, 6, 0, 0, 7); ctx.fill();
    }
  }
  // Tailplane + fin with accent flash and registration
  for (const side of [-1, 1]) {
    ctx.fillStyle = ac.wing; ctx.beginPath();
    ctx.moveTo(side * 14, 118); ctx.lineTo(side * 108, 146); ctx.lineTo(side * 108, 162);
    ctx.lineTo(side * 16, 146); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = ac.accent; ctx.beginPath();
  ctx.moveTo(-7, 96); ctx.lineTo(0, 34); ctx.lineTo(9, 96); ctx.lineTo(12, 150); ctx.lineTo(-10, 150);
  ctx.closePath(); ctx.fill();
  text(ctx, 'SF-40', 0, 104, 15, '#fff', 'center', 900);
  // Fuselage (rear three-quarter): tapered body, spine stripe, panel lines
  const fg = ctx.createLinearGradient(-46, 0, 46, 0);
  fg.addColorStop(0, ac.wing); fg.addColorStop(0.42, ac.body); fg.addColorStop(0.62, '#ffffff'); fg.addColorStop(1, ac.wing);
  ctx.fillStyle = fg; ctx.beginPath();
  ctx.moveTo(0, -128); ctx.quadraticCurveTo(40, -96, 44, -30);
  ctx.quadraticCurveTo(46, 60, 26, 138); ctx.quadraticCurveTo(0, 158, -26, 138);
  ctx.quadraticCurveTo(-46, 60, -44, -30); ctx.quadraticCurveTo(-40, -96, 0, -128);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = ac.accent; ctx.fillRect(-7, -34, 14, 168);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  for (const yy of [-58, 2, 62, 112]) { ctx.beginPath(); ctx.moveTo(-40, yy); ctx.quadraticCurveTo(0, yy + 10, 40, yy); ctx.stroke(); }
  // Canopy with pilot silhouette and glass shine
  const cg = ctx.createLinearGradient(-30, -110, 30, -30);
  cg.addColorStop(0, '#bfe8ff'); cg.addColorStop(0.45, ac.canopy); cg.addColorStop(1, '#0a1c30');
  ctx.fillStyle = cg; ctx.beginPath();
  ctx.moveTo(0, -118); ctx.quadraticCurveTo(30, -96, 31, -52);
  ctx.quadraticCurveTo(28, -24, 0, -20); ctx.quadraticCurveTo(-28, -24, -31, -52);
  ctx.quadraticCurveTo(-30, -96, 0, -118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,16,26,0.9)';
  ctx.beginPath(); ctx.arc(0, -62, 13, 0, 7); ctx.fill();          // helmet
  ctx.fillRect(-15, -52, 30, 26);                                   // shoulders
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-13, -68, 26, 6);         // visor
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-20, -104); ctx.quadraticCurveTo(-26, -70, -18, -40); ctx.stroke();
  // Nose engine / prop disc
  if (ac.kind === 'prop' || ac.kind === 'prop4') drawEngine(ctx, st, 0, -126, 1);
  if (ac.kind === 'jet') {
    ctx.fillStyle = '#1a2432'; ctx.beginPath(); ctx.ellipse(0, -126, 17, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = st.boosting ? '#ffb347' : '#59c2ff';
    ctx.beginPath(); ctx.ellipse(0, -126, 9, 6, 0, 0, 7); ctx.fill();
  }
  // Landing gear when down
  if (st.gear) {
    ctx.strokeStyle = '#222'; ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 62, 34); ctx.lineTo(side * 70, 86); ctx.stroke();
      ctx.fillStyle = '#14181f'; ctx.beginPath(); ctx.ellipse(side * 70, 96, 11, 16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfd8e2'; ctx.beginPath(); ctx.arc(side * 70, 96, 5, 0, 7); ctx.fill();
    }
  }
  if (st.flaps) { ctx.fillStyle = 'rgba(255,210,63,0.9)'; text(ctx, 'FLAPS', 0, 178, 16, '#ffd23f', 'center', 900); }
  ctx.restore();
}
function drawEngine(ctx, st, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(220,235,245,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 74, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 74, 0, 0, 7); ctx.stroke();
  for (let b = 0; b < 3; b++) {
    const a = st.t * 42 + b * Math.PI * 2 / 3;
    ctx.save(); ctx.rotate(a); ctx.fillStyle = 'rgba(24,30,40,0.85)';
    rr(ctx, -6, -72, 12, 66, 6); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-6, -72, 12, 12); ctx.restore();
  }
  ctx.fillStyle = '#e8eef4'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
  ctx.restore();
}

// ---- Cockpit frame + lit instruments ---------------------------------------
function gauge(ctx, x, y, r, label, value, frac, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = '#0a1626'; ctx.fill();
  ctx.strokeStyle = '#3a5a7a'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? '#cfe8ff' : '#5a7a99'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.shadowColor = color; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * r * 0.8, y + Math.sin(na) * r * 0.8); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  text(ctx, label, x, y + r * 0.52, 12, '#9fd0f0', 'center', 800);
  text(ctx, value, x, y - r * 0.42, 17, '#fff', 'center', 900);
}

export function drawCockpit(ctx, st, view) {
  const { w, h } = view, p = st.plane;
  // Canopy frame
  ctx.fillStyle = 'rgba(10,16,26,0.92)';
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.52);
  ctx.quadraticCurveTo(w * 0.16, h * 0.78, w * 0.3, h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, h); ctx.lineTo(w, h * 0.52);
  ctx.quadraticCurveTo(w * 0.84, h * 0.78, w * 0.7, h); ctx.closePath(); ctx.fill();
  ctx.fillRect(w * 0.485, 0, w * 0.03, h * 0.16);
  // Instrument panel
  const py = h - 148;
  const g = ctx.createLinearGradient(0, py, 0, h);
  g.addColorStop(0, '#1c2c42'); g.addColorStop(1, '#0a1422');
  ctx.fillStyle = g; rr(ctx, w * 0.14, py, w * 0.72, 158, 22); ctx.fill();
  ctx.strokeStyle = '#3a5a7a'; ctx.lineWidth = 2; ctx.stroke();
  const gy = py + 74, gr = 52, gx = (i) => w * 0.14 + w * 0.72 * (0.1 + i * 0.16);
  gauge(ctx, gx(0), gy, gr, 'SPEED kt', String(Math.round(p.speed * 1.94)), p.speed / 430, '#37e0c8');
  gauge(ctx, gx(1), gy, gr, 'ALT m', String(Math.round(p.y)), p.y / 1600, '#ffd23f');
  gauge(ctx, gx(2), gy, gr, 'HDG °', String(headingDeg(p.heading)).padStart(3, '0'), headingDeg(p.heading) / 360, '#7ee8fa');
  gauge(ctx, gx(3), gy, gr, 'VSI m/s', (p.vy >= 0 ? '+' : '') + p.vy.toFixed(0), 0.5 + p.vy / 90, p.vy < -18 ? '#ff5a5a' : '#8aff9a');
  gauge(ctx, gx(4), gy, gr, 'FUEL', Math.round(st.fuel) + '%', st.fuel / 100, st.fuel < 20 ? '#ff5a5a' : '#ffb347');
  gauge(ctx, gx(5), gy, gr, 'G FORCE', st.gForce.toFixed(1), Math.min(1, st.gForce / 6), '#ff8ac2');
  // Warning lamps
  const lamps = [['STALL', st.stalling, '#ff4040'], ['GEAR', st.gear, '#40ff80'],
    ['FLAPS', st.flaps, '#ffd23f'], ['BOOST', st.boosting, '#ffb347'], ['TERRAIN', st.terrainWarn, '#ff4040']];
  lamps.forEach(([label, on, color], i) => {
    const x = w * 0.14 + 54 + i * 118, y = py + 24;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 7);
    ctx.fillStyle = on ? color : '#22344a'; ctx.shadowColor = color; ctx.shadowBlur = on ? 14 : 0; ctx.fill(); ctx.shadowBlur = 0;
    text(ctx, label, x + 16, y, 14, on ? '#fff' : '#6a86a3', 'left', 800);
  });
  // Artificial horizon
  const hx = w / 2, hy = h * 0.42;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(-p.bank);
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, 7); ctx.clip();
  ctx.fillStyle = '#2a7fd4'; ctx.fillRect(-70, -70 + p.pitch * 120, 140, 140);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-70, p.pitch * 120, 140, 90);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-70, p.pitch * 120); ctx.lineTo(70, p.pitch * 120); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx - 44, hy); ctx.lineTo(hx - 14, hy); ctx.lineTo(hx, hy + 10);
  ctx.lineTo(hx + 14, hy); ctx.lineTo(hx + 44, hy); ctx.stroke();
}

// ---- HUD --------------------------------------------------------------------
export function drawHUD(ctx, st, view) {
  const { w, h } = view, p = st.plane;
  const deg = headingDeg(p.heading);
  // Compass tape
  panel(ctx, w / 2 - 230, 14, 460, 46);
  for (let d = -60; d <= 60; d += 15) {
    const val = ((deg + d) % 360 + 360) % 360;
    const x = w / 2 + d * 3.4;
    ctx.strokeStyle = 'rgba(180,225,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, val % 45 === 0 ? 34 : 40); ctx.stroke();
    if (val % 45 < 15) text(ctx, compassPoint(Math.round(val/45)*45 % 360), x, 27, 17, val === 0 ? '#ffd23f' : '#cfe8ff', 'center', 900);
  }
  ctx.fillStyle = '#ffd23f'; ctx.beginPath();
  ctx.moveTo(w / 2 - 9, 60); ctx.lineTo(w / 2 + 9, 60); ctx.lineTo(w / 2, 70); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(deg).padStart(3, '0')}° ${compassPoint(deg)}`, w / 2, 82, 19, '#fff', 'center', 900);
  // Speed tape (left) and altitude tape (right)
  tape(ctx, 18, h * 0.3, 104, h * 0.38, Math.round(p.speed * 1.94), 'SPEED', 'kt', 20, '#37e0c8');
  tape(ctx, w - 122, h * 0.3, 104, h * 0.38, Math.round(p.y), 'ALTITUDE', 'm', 100, '#ffd23f');
  // Objective + score block
  panel(ctx, 18, 14, 330, 104);
  text(ctx, st.mode.name + ' · ' + st.course.name.toUpperCase(), 34, 36, 17, '#7ee8fa', 'left', 900);
  const obj = st.objectiveText();
  text(ctx, obj, 34, 62, 21, '#fff', 'left', 900);
  text(ctx, `SCORE ${st.score.toLocaleString()}   COMBO ×${st.combo}`, 34, 90, 17, '#ffd23f', 'left', 900);
  // Timer / rings block
  panel(ctx, w - 348, 14, 330, 104);
  const mm = String(Math.floor(Math.abs(st.timeLeft ?? st.elapsed) / 60)).padStart(2, '0');
  const ss = String(Math.floor(Math.abs(st.timeLeft ?? st.elapsed) % 60)).padStart(2, '0');
  text(ctx, (st.timeLeft !== null ? 'TIME LEFT ' : 'TIME ') + mm + ':' + ss, w - 34, 36, 22,
    st.timeLeft !== null && st.timeLeft < 30 ? '#ff6a6a' : '#fff', 'right', 900);
  text(ctx, `RINGS ${st.ringsDone} / ${st.ringsTotal}`, w - 34, 64, 20, '#37e0c8', 'right', 900);
  text(ctx, `${st.aircraft.name} · HULL ${Math.max(0, Math.round(st.hull))}% · FUEL ${Math.max(0, Math.round(st.fuel))}%`,
    w - 34, 90, 15, '#cfe8ff', 'right', 800);
  // Throttle + boost bars bottom-left
  panel(ctx, 18, h - 118, 250, 100);
  text(ctx, 'THROTTLE', 34, h - 94, 15, '#9fd0f0', 'left', 800);
  bar(ctx, 34, h - 80, 218, 16, p.throttle, '#37e0c8');
  text(ctx, 'BOOST', 34, h - 50, 15, '#9fd0f0', 'left', 800);
  bar(ctx, 34, h - 36, 218, 16, st.boostMeter / 100, '#ffb347');
  drawMinimap(ctx, st, view);
  // Next-ring arrow + distance
  const ring = st.world.rings[st.nextRing];
  if (ring && st.nextRing < st.ringsTotal && st.mode.id !== 'free-flight') {
    const bearing = Math.atan2(ring.x - p.x, ring.z - p.z);
    const rel = angleWrap(bearing - p.heading);
    const dist = Math.round(Math.hypot(ring.x - p.x, ring.z - p.z));
    const ax = w / 2 + Math.sin(rel) * w * 0.34, ay = h * 0.3 - Math.cos(rel) * 40;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(rel);
    ctx.fillStyle = '#ffd23f'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(14, 12); ctx.lineTo(0, 4); ctx.lineTo(-14, 12);
    ctx.closePath(); ctx.fill(); ctx.restore();
    text(ctx, dist + ' m', ax, ay + 34, 17, '#ffe9a0', 'center', 900);
  }
  // Crosshair / flight-path marker
  ctx.strokeStyle = 'rgba(140,255,200,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.46, 17, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 34, h * 0.46); ctx.lineTo(w / 2 - 20, h * 0.46);
  ctx.moveTo(w / 2 + 20, h * 0.46); ctx.lineTo(w / 2 + 34, h * 0.46); ctx.stroke();
  // Warnings + callout
  if (st.stalling) banner(ctx, view, '⚠ STALL — NOSE DOWN, POWER UP', '#ff4040');
  else if (st.terrainWarn) banner(ctx, view, '⚠ TERRAIN — PULL UP', '#ff7847');
  if (st.callout && st.t < st.calloutUntil) {
    panel(ctx, w / 2 - 330, h - 196, 660, 42, 'rgba(8,30,20,0.78)');
    text(ctx, '📻 ' + st.callout, w / 2, h - 175, 18, '#b8ffd9', 'center', 800);
  }
  if (st.flash && st.t < st.flashUntil) {
    text(ctx, st.flash, w / 2, h * 0.24, 44, '#ffd23f', 'center', 900);
  }
}
function tape(ctx, x, y, w, h, value, label, unit, step, color) {
  panel(ctx, x, y, w, h);
  text(ctx, label, x + w / 2, y + 18, 13, '#9fd0f0', 'center', 800);
  const midY = y + h / 2;
  for (let i = -4; i <= 4; i++) {
    const v = Math.round((value + i * step) / step) * step;
    const yy = midY - (v - value) / step * (h / 9);
    if (v < 0 || yy < y + 34 || yy > y + h - 8) continue;
    ctx.strokeStyle = 'rgba(180,225,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 10, yy); ctx.lineTo(x + 26, yy); ctx.stroke();
    text(ctx, String(v), x + 32, yy, 14, '#cfe8ff', 'left', 700);
  }
  rr(ctx, x + 6, midY - 19, w - 12, 38, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, value + ' ' + unit, x + w / 2, midY, 21, color, 'center', 900);
}
function bar(ctx, x, y, w, h, frac, color) {
  rr(ctx, x, y, w, h, 7); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  rr(ctx, x, y, Math.max(8, w * Math.max(0, Math.min(1, frac))), h, 7);
  ctx.fillStyle = color; ctx.fill();
}
function banner(ctx, view, s, color) {
  if (Math.sin(performance.now() / 140) < -0.35) return;
  panel(ctx, view.w / 2 - 300, view.h * 0.15, 600, 50, 'rgba(60,8,8,0.85)');
  text(ctx, s, view.w / 2, view.h * 0.15 + 25, 25, color, 'center', 900);
}
function drawMinimap(ctx, st, view) {
  const { w, h } = view, size = 196, x = w - size - 18, y = h - size - 18;
  panel(ctx, x, y, size, size, 'rgba(6,20,36,0.8)');
  text(ctx, 'ARCHIPELAGO', x + size / 2, y + 16, 13, '#7ee8fa', 'center', 900);
  const scale = (size - 26) / 17000, cx = x + size / 2, cy = y + size / 2 + 8;
  const mx = (wx) => cx + wx * scale, mz = (wz) => cy - wz * scale;
  ctx.fillStyle = 'rgba(60,190,130,0.75)';
  for (const isl of st.world.islands) {
    ctx.beginPath(); ctx.ellipse(mx(isl.x), mz(isl.z), isl.r * scale, isl.r * scale * 0.72, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,210,63,0.65)'; ctx.lineWidth = 1.6; ctx.beginPath();
  st.world.rings.forEach((r, i) => i === 0 ? ctx.moveTo(mx(r.x), mz(r.z)) : ctx.lineTo(mx(r.x), mz(r.z)));
  ctx.stroke();
  st.world.rings.forEach((r) => {
    ctx.fillStyle = r.passed ? '#40ff80' : r.index === st.nextRing ? '#ffd23f' : 'rgba(160,220,255,0.8)';
    ctx.beginPath(); ctx.arc(mx(r.x), mz(r.z), r.index === st.nextRing ? 4.4 : 2.4, 0, 7); ctx.fill();
  });
  ctx.fillStyle = '#fff'; ctx.fillRect(mx(0) - 7, mz(0) - 2, 14, 4);
  ctx.save(); ctx.translate(mx(st.plane.x), mz(st.plane.z)); ctx.rotate(st.plane.heading);
  ctx.fillStyle = '#ff7847'; ctx.shadowColor = '#ff7847'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'N ↑', x + size - 26, y + 16, 13, '#fff', 'center', 900);
}

// ---- Hangar / title ----------------------------------------------------------
export function drawHangar(ctx, st, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(4,12,24,0.42)'; ctx.fillRect(0, 0, w, h);
  text(ctx, '✈ SKYFORGE ARCHIPELAGO', w / 2, 58, 58, '#fff', 'center', 900);
  text(ctx, '6 AIRCRAFT  ·  12 COURSES  ·  48 RINGS  ·  6 MODES  ·  24 LIVERIES  ·  8 RIVALS', w / 2, 102, 24, '#ffd23f', 'center', 900);
  // Aircraft cards
  const cardW = (w - 90) / 6;
  AIRCRAFT.forEach((ac, i) => {
    const x = 30 + i * (cardW + 6), y = 132, sel = i === st.selAircraft;
    panel(ctx, x, y, cardW, 196, sel ? 'rgba(20,60,90,0.92)' : 'rgba(8,18,32,0.78)');
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5; rr(ctx, x, y, cardW, 196, 10); ctx.stroke(); }
    const ghost = { ...st, aircraft: ac, plane: { ...st.plane, bank: 0 }, boosting: false, gear: true, flaps: false };
    drawAircraft(ctx, ghost, view, x + cardW / 2, y + 74, Math.min(0.34, cardW / 560), 0);
    text(ctx, ac.name, x + cardW / 2, y + 142, 16, sel ? '#ffd23f' : '#fff', 'center', 900);
    text(ctx, ac.role, x + cardW / 2, y + 162, 13, '#9fd0f0', 'center', 700);
    text(ctx, Math.round(ac.topSpeed * 1.94) + ' kt', x + cardW / 2, y + 182, 13, '#37e0c8', 'center', 800);
  });
  const ac = AIRCRAFT[st.selAircraft];
  text(ctx, ac.maker + ' — ' + ac.blurb, w / 2, 348, 18, '#dff2ff', 'center', 700);
  text(ctx, 'CAMPAIGN ' + '★'.repeat(st.campaignStars || 0) + '☆'.repeat(Math.max(0, 12 - (st.campaignStars || 0))) +
    '  ·  Livery: ' + (st.liveryName || 'Factory') + ' (L to change)  ·  Q/E barrel roll in flight',
    w / 2, 370, 16, '#ffe9a0', 'center', 900);
  // Course grid (12)
  const cols = 6, cw = (w - 90) / cols;
  COURSES.forEach((c, i) => {
    const x = 30 + (i % cols) * (cw + 6), y = 382 + Math.floor(i / cols) * 76, sel = i === st.selCourse;
    panel(ctx, x, y, cw, 68, sel ? 'rgba(90,55,8,0.92)' : 'rgba(8,18,32,0.78)');
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; rr(ctx, x, y, cw, 68, 10); ctx.stroke(); }
    text(ctx, (i + 1) + '. ' + c.name, x + cw / 2, y + 22, 16, sel ? '#ffd23f' : '#fff', 'center', 900);
    text(ctx, c.region + ' · ' + c.time + ' · ' + c.weather, x + cw / 2, y + 46, 12.5, '#9fd0f0', 'center', 700);
  });
  // Mode row
  const mw = (w - 90) / MODES.length;
  MODES.forEach((m, i) => {
    const x = 30 + i * (mw + 6), y = 548, sel = i === st.selMode;
    panel(ctx, x, y, mw, 62, sel ? 'rgba(10,70,60,0.94)' : 'rgba(8,18,32,0.78)');
    if (sel) { ctx.strokeStyle = '#37e0c8'; ctx.lineWidth = 3; rr(ctx, x, y, mw, 62, 10); ctx.stroke(); }
    text(ctx, m.icon + ' ' + m.name, x + mw / 2, y + 31, mw < 180 ? 13.5 : 15.5, sel ? '#8affea' : '#fff', 'center', 900);
  });
  text(ctx, MODES[st.selMode].blurb, w / 2, 636, 18, '#dff2ff', 'center', 700);
  // Launch button + controls hint
  const pulse = 0.5 + 0.5 * Math.sin(st.t * 4);
  rr(ctx, w / 2 - 210, 656, 420, 54, 14);
  ctx.fillStyle = `rgba(255,${140 + pulse * 50},40,0.96)`; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '▶  LAUNCH  (Enter)', w / 2, 683, 27, '#fff', 'center', 900);
  text(ctx, 'Click cards or use ←→ aircraft · ↑↓ course · Tab mode      W/S pitch · A/D bank · Shift throttle · Space boost · C camera',
    w / 2, h - 18, 15, 'rgba(220,240,255,0.92)', 'center', 700);
}

export function drawResults(ctx, st, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(4,12,24,0.55)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 340, 110, 680, 500, 'rgba(8,20,38,0.94)');
  text(ctx, st.finished ? '🏆 COURSE COMPLETE' : '✈ FLIGHT ENDED', w / 2, 158, 40, '#ffd23f', 'center', 900);
  text(ctx, st.course.name + ' · ' + st.mode.name + ' · ' + st.aircraft.name, w / 2, 198, 19, '#9fd0f0', 'center', 800);
  if (st.medal) text(ctx, st.medal.icon + ' ' + st.medal.name.toUpperCase() + ' MEDAL', w / 2, 242, 30, st.medal.color, 'center', 900);
  const rows = [
    ['Final score', st.score.toLocaleString()], ['Rings flown', st.ringsDone + ' / ' + st.ringsTotal],
    ['Best combo', '×' + st.bestCombo], ['Flight time', Math.floor(st.elapsed / 60) + ':' + String(Math.floor(st.elapsed % 60)).padStart(2, '0')],
    ['Top speed', Math.round(st.topSpeedSeen * 1.94) + ' kt'], ['Highest altitude', Math.round(st.maxAlt) + ' m'],
    ['Landings', String(st.landings)], ['Rank earned', st.rank],
    ['Personal best (course)', st.bestScore.toLocaleString()],
  ];
  rows.forEach(([k, v], i) => {
    const y = 292 + i * 34;
    text(ctx, k, w / 2 - 290, y, 19, '#cfe8ff', 'left', 700);
    text(ctx, v, w / 2 + 290, y, 20, '#fff', 'right', 900);
  });
  if (st.rivalBoard) {
    text(ctx, 'RIVAL BOARD', w / 2, 598, 15, '#7ee8fa', 'center', 900);
    text(ctx, st.rivalBoard, w / 2, 618, 14.5, '#dff2ff', 'center', 700);
  }
  rr(ctx, w / 2 - 300, 622, 290, 50, 12); ctx.fillStyle = '#ff7847'; ctx.fill();
  text(ctx, '↻ FLY AGAIN (R)', w / 2 - 155, 647, 21, '#fff', 'center', 900);
  rr(ctx, w / 2 + 10, 622, 290, 50, 12); ctx.fillStyle = '#2a7fd4'; ctx.fill();
  text(ctx, '⌂ HANGAR (Esc)', w / 2 + 155, 647, 21, '#fff', 'center', 900);
}

export function drawPause(ctx, st, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(4,12,24,0.6)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 300, 120, 600, 470, 'rgba(8,20,38,0.95)');
  text(ctx, '⏸ PAUSED', w / 2, 162, 38, '#fff', 'center', 900);
  CONTROLS.forEach(([k, v], i) => {
    const y = 212 + i * 27;
    text(ctx, k, w / 2 - 250, y, 17, '#ffd23f', 'left', 900);
    text(ctx, v, w / 2 - 60, y, 17, '#dff2ff', 'left', 700);
  });
  text(ctx, 'P resume · R restart · Esc hangar', w / 2, 566, 18, '#9fd0f0', 'center', 800);
}

// Rival pilots on the ring line, hot-air balloons and bird flocks: living traffic.
export function drawTraffic(ctx, st, view, cam) {
  for (const rv of st.rivals || []) {
    const p = project(cam, rv.x, rv.y, rv.z, view);
    if (!p || p.fwd > 9000) continue;
    const s = Math.max(0.05, Math.min(0.42, 300 / p.fwd));
    const ghost = { ...st, aircraft: { ...st.aircraft, accent: rv.color, body: '#e8eef4', wing: '#cfd9e4' },
      plane: { ...st.plane, bank: rv.bank }, boosting: false, gear: false, flaps: false };
    drawAircraft(ctx, ghost, view, p.x, p.y, s, rv.bank, 0.52);
    if (p.fwd < 2600) text(ctx, rv.name, p.x, p.y - 74 * s - 12, 14, '#fff', 'center', 800);
  }
  if (st.ghost && st.ghost.visible) {
    const p = project(cam, st.ghost.x, st.ghost.y, st.ghost.z, view);
    if (p && p.fwd < 8000) {
      ctx.globalAlpha = 0.55;
      const ghost = { ...st, aircraft: { ...st.aircraft, accent: '#7ee8fa', body: '#dff6ff', wing: '#a8d8f0' },
        plane: { ...st.plane, bank: st.ghost.bank }, boosting: false, gear: false, flaps: false };
      drawAircraft(ctx, ghost, view, p.x, p.y, Math.max(0.05, Math.min(0.42, 300 / p.fwd)), st.ghost.bank, 0.52);
      ctx.globalAlpha = 1;
      if (p.fwd < 2600) text(ctx, 'GHOST · YOUR BEST', p.x, p.y - 44, 13, '#b8f0ff', 'center', 900);
    }
  }
  for (const b of st.balloons || []) {
    const p = project(cam, b.x, b.y + Math.sin(st.t * 0.5 + b.phase) * 18, b.z, view);
    if (!p || p.fwd > 10000) continue;
    const r = Math.max(5, Math.min(46, 34000 / p.fwd));
    for (let stripe = -2; stripe <= 2; stripe++) {
      ctx.fillStyle = b.colors[Math.abs(stripe) % b.colors.length];
      ctx.beginPath(); ctx.ellipse(p.x + stripe * r * 0.34, p.y, r * 0.36, r * 1.08, 0, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(60,40,20,0.8)'; ctx.lineWidth = Math.max(1, 2.4 * p.scale);
    ctx.beginPath(); ctx.moveTo(p.x - r * 0.4, p.y + r); ctx.lineTo(p.x - r * 0.18, p.y + r * 1.55);
    ctx.moveTo(p.x + r * 0.4, p.y + r); ctx.lineTo(p.x + r * 0.18, p.y + r * 1.55); ctx.stroke();
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(p.x - r * 0.24, p.y + r * 1.5, r * 0.48, r * 0.36);
  }
  for (const th of st.thermals || []) {
    const p = project(cam, th.x, th.y, th.z, view);
    if (!p || p.fwd > 9000) continue;
    const wdt = Math.max(10, 9000 / p.fwd), hgt = Math.max(30, 26000 / p.fwd);
    ctx.strokeStyle = 'rgba(255,230,160,0.75)'; ctx.lineWidth = 2.6;
    for (let ringI = 0; ringI < 4; ringI++) {
      const yy = p.y - ((st.t * 46 + ringI * hgt / 4) % hgt);
      ctx.globalAlpha = 0.75 - ringI * 0.14;
      ctx.beginPath(); ctx.ellipse(p.x, yy, wdt * (0.5 + ringI * 0.16), wdt * 0.18, 0, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (p.fwd < 3000) text(ctx, 'THERMAL ↑', p.x, p.y - hgt - 14, 14, '#ffe9a0', 'center', 900);
  }
  for (const fw of st.fireworks || []) {
    const p = project(cam, fw.x, fw.y, fw.z, view);
    if (!p) continue;
    const age = (st.t * 0.55 + fw.phase) % 1;
    for (let spark = 0; spark < 22; spark++) {
      const a = spark / 22 * Math.PI * 2;
      const rad = age * Math.max(24, 15000 / p.fwd);
      ctx.fillStyle = fw.color; ctx.globalAlpha = 1 - age;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rad, p.y + Math.sin(a) * rad + age * age * 36, 3.2, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = 'rgba(20,34,52,0.85)'; ctx.lineWidth = 2.4;
  for (const flock of st.flocks || []) {
    const base = project(cam, flock.x, flock.y, flock.z, view);
    if (!base || base.fwd > 7000) continue;
    for (let i = 0; i < 9; i++) {
      const bx = base.x + (i % 3 - 1) * 34 + Math.floor(i / 3) * 22;
      const by = base.y + Math.abs(i % 3 - 1) * 13 + Math.floor(i / 3) * 9;
      const flap = Math.sin(st.t * 9 + i * 1.7) * 6;
      ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx + 11, by + flap); ctx.stroke();
    }
  }
}

export function drawTitleRibbon(ctx, st, view) {
  const { w } = view;
  panel(ctx, w / 2 - 430, 104, 860, 74, 'rgba(8,20,38,0.82)');
  text(ctx, '✈ SKYFORGE ARCHIPELAGO', w / 2, 128, 34, '#fff', 'center', 900);
  text(ctx, '6 AIRCRAFT · 12 COURSES · 48 RINGS · 6 MODES · 8 RIVALS · CAMPAIGN', w / 2, 158, 17, '#ffd23f', 'center', 900);
}
