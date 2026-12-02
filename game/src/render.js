// All drawing: sea + palms, neon coastal circuit, cars, HUD, screens.
// Everything is canvas 2D; no images, no fonts loaded over the network.

import { COLORS, LAPS, PHYSICS, WORLD } from './config.js';

const W = 1280;
const H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokePolyline(ctx, pts, closed = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
  ctx.stroke();
}

function drawPalm(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -18, 10, -30);
  ctx.stroke();
  ctx.strokeStyle = '#2f9e44';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(10, -30);
    ctx.quadraticCurveTo(10 + Math.cos(a) * 18, -30 + Math.sin(a) * 16, 10 + Math.cos(a) * 30, -30 + Math.sin(a) * 24 + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSea(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.seaDeep);
  g.addColorStop(0.6, COLORS.seaShallow);
  g.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Moon glow, fixed in screen space.
  const mg = ctx.createRadialGradient(W - 150, 90, 10, W - 150, 90, 130);
  mg.addColorStop(0, 'rgba(220, 240, 255, 0.5)');
  mg.addColorStop(1, 'rgba(220, 240, 255, 0)');
  ctx.fillStyle = mg;
  ctx.fillRect(W - 300, 0, 300, 240);
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(W - 150, 90, 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalms(ctx, state) {
  for (const p of state.palms) drawPalm(ctx, p.x, p.y, p.s, p.rot);
}

function drawTrack(ctx, track) {
  const pts = track.points;
  // Neon underglow.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = track.halfWidth * 2 + 16;
  strokePolyline(ctx, pts);
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.22)';
  ctx.lineWidth = track.halfWidth * 2 + 30;
  strokePolyline(ctx, pts);
  // Asphalt.
  ctx.strokeStyle = COLORS.asphalt;
  ctx.lineWidth = track.halfWidth * 2;
  strokePolyline(ctx, pts);
  // Subtle inner shading.
  ctx.strokeStyle = COLORS.asphaltEdge;
  ctx.lineWidth = track.halfWidth * 2 - 14;
  strokePolyline(ctx, pts);
  // Centre dashes.
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  strokePolyline(ctx, pts);
  ctx.setLineDash([]);
  // Edge lines.
  for (const side of ['left', 'right']) {
    ctx.strokeStyle = 'rgba(232, 246, 255, 0.55)';
    ctx.lineWidth = 4;
    strokePolyline(ctx, track.edgePoints(side));
  }
  // Kerbs on the corners: red/white dashes where the track bends.
  const steps = 220;
  for (let i = 0; i < steps; i++) {
    const p = i / steps;
    if (track.curvatureAt(p) < 0.0011) continue;
    const at = track.pointAt(p);
    const nx = -Math.sin(at.angle);
    const ny = Math.cos(at.angle);
    const red = (i % 2 === 0);
    ctx.strokeStyle = red ? COLORS.kerbRed : COLORS.kerbWhite;
    ctx.lineWidth = 9;
    ctx.lineCap = 'butt';
    for (const s of [-1, 1]) {
      const ex = at.x + nx * track.halfWidth * s;
      const ey = at.y + ny * track.halfWidth * s;
      const dx = Math.cos(at.angle) * 16;
      const dy = Math.sin(at.angle) * 16;
      ctx.beginPath();
      ctx.moveTo(ex - dx, ey - dy);
      ctx.lineTo(ex + dx, ey + dy);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'round';
  // Start/finish chequers.
  const s0 = track.pointAt(0);
  const nx = -Math.sin(s0.angle);
  const ny = Math.cos(s0.angle);
  const cols = 8;
  const rows = 2;
  const cell = (track.halfWidth * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const along = (r - 0.5) * 16;
      const across = -track.halfWidth + c * cell;
      const cx = s0.x + Math.cos(s0.angle) * along + nx * across;
      const cy = s0.y + Math.sin(s0.angle) * along + ny * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? COLORS.startWhite : COLORS.startBlack;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s0.angle);
      ctx.fillRect(-8, -cell / 2, 16, cell);
      ctx.restore();
    }
  }
  // Corner names.
  ctx.fillStyle = 'rgba(226, 243, 255, 0.5)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const names = [
    [0.08, 'SUNSET KINK'], [0.24, 'PALM SWEEP'], [0.42, 'HARBOUR TURN'],
    [0.58, 'COAST HAIRPIN'], [0.76, 'REEF ESS'], [0.92, 'DUNE STRAIGHT'],
  ];
  for (const [p, name] of names) {
    const at = track.pointAt(p);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.angle);
    ctx.fillText(name, 0, -track.halfWidth - 16);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  roundRect(ctx, -19, -9, 40, 22, 6);
  ctx.fill();
  // Headlight glow.
  const hg = ctx.createRadialGradient(24, 0, 2, 24, 0, 42);
  hg.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
  hg.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(24, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#0b0e13';
  ctx.fillRect(-14, -12, 9, 5);
  ctx.fillRect(7, -12, 9, 5);
  ctx.fillRect(-14, 7, 9, 5);
  ctx.fillRect(7, 7, 9, 5);
  // Body.
  ctx.fillStyle = car.def.color;
  roundRect(ctx, -19, -10, 38, 20, 7);
  ctx.fill();
  ctx.strokeStyle = car.def.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Nose stripe + windshield + wing.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(8, -2, 9, 4);
  ctx.fillStyle = 'rgba(10, 20, 40, 0.85)';
  roundRect(ctx, -4, -7, 10, 14, 3);
  ctx.fill();
  ctx.fillStyle = car.def.dark;
  ctx.fillRect(-20, -11, 4, 22);
  // Player ring.
  if (car.def.isPlayer) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scrape sparks.
  for (const s of car.sparks) {
    ctx.fillStyle = `rgba(255, 180, 60, ${Math.max(0, s.life * 2.4)})`;
    ctx.fillRect(s.x - car.x - 2, s.y - car.y - 2, 4, 4);
  }
  ctx.restore();
  // Name label (unrotated, above the car).
  ctx.font = car.def.isPlayer ? '700 13px system-ui, sans-serif' : '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(2, 10, 24, 0.7)';
  const label = car.def.name;
  const tw = ctx.measureText(label).width;
  ctx.fillRect(car.x - tw / 2 - 4, car.y - 46, tw + 8, 17);
  ctx.fillStyle = car.def.isPlayer ? '#ffffff' : car.def.color;
  ctx.fillText(label, car.x, car.y - 33);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const d = Math.floor((t * 10) % 10);
  return `${m}:${String(s).padStart(2, '0')}.${d}`;
}

function drawMinimap(ctx, state) {
  const mw = 236;
  const mh = 164;
  const x0 = W - mw - 18;
  const y0 = H - mh - 18;
  panel(ctx, x0, y0, mw, mh);
  const sx = (mw - 24) / WORLD.w;
  const sy = (mh - 24) / WORLD.h;
  const s = Math.min(sx, sy);
  const ox = x0 + 12 + ((mw - 24) - WORLD.w * s) / 2;
  const oy = y0 + 12 + ((mh - 24) - WORLD.h * s) / 2;
  const pts = state.track.points;
  ctx.strokeStyle = 'rgba(226, 243, 255, 0.75)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ox + pts[0][0] * s, oy + pts[0][1] * s);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(ox + pts[i][0] * s, oy + pts[i][1] * s);
  ctx.closePath();
  ctx.stroke();
  const order = [...state.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  for (const car of state.cars) {
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * s, oy + car.y * s, car.def.isPlayer ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (car.def.isPlayer) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('NEON COAST · 3 LAPS', x0 + 12, y0 + mh - 8);
  return order;
}

function drawHUD(ctx, state) {
  const player = state.cars[0];
  const order = [...state.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  const pos = order.indexOf(player) + 1;
  // Top-left: lap / position / time.
  panel(ctx, 16, 14, 218, 108);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 30, 52);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.neonCyan;
  ctx.fillText(`P${pos}/4`, 30, 82);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(formatTime(state.raceTime), 30, 108);
  // Top-right: speed.
  const kmh = Math.round(Math.abs(player.speed) * PHYSICS.kmh);
  panel(ctx, W - 216, 14, 200, 108);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh), W - 66, 58);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('km/h', W - 30, 58);
  ctx.textAlign = 'left';
  const frac = Math.min(Math.abs(player.speed) / PHYSICS.maxSpeed, 1);
  ctx.fillStyle = 'rgba(127, 179, 213, 0.3)';
  roundRect(ctx, W - 200, 78, 168, 10, 5);
  ctx.fill();
  ctx.fillStyle = frac > 0.85 ? COLORS.neonPink : COLORS.neonCyan;
  roundRect(ctx, W - 200, 78, 168 * frac, 10, 5);
  ctx.fill();
  ctx.fillStyle = player.offTrack ? '#fda4af' : COLORS.hudDim;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(player.offTrack ? 'OFF TRACK — GRAVEL' : 'NEON COAST GP', W - 200, 108);
  // Top-centre: lap progress bar.
  const lp = Math.max(0, Math.min(1, player.totalProgress - Math.floor(player.totalProgress)));
  ctx.fillStyle = 'rgba(2, 10, 24, 0.55)';
  roundRect(ctx, W / 2 - 130, 18, 260, 8, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.neonCyan;
  roundRect(ctx, W / 2 - 130, 18, 260 * lp, 8, 4);
  ctx.fill();
  // Minimap.
  drawMinimap(ctx, state);
  // Bottom-left hints.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — drive · P — pause · M — mute', 18, H - 16);
}

function bigCentre(ctx, text, y, size, color) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(2, 10, 24, 0.55)';
  ctx.fillText(text, W / 2 + 3, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(2, 8, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  bigCentre(ctx, 'NEON COAST', 220, 84, '#e2f3ff');
  bigCentre(ctx, 'G R A N D   P R I X', 272, 30, COLORS.neonCyan);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('3 laps · 4 cars · one night coastal circuit', W / 2, 320);
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Brake early, cut the kerbs, mind the gravel.', W / 2, 350);
  // Start button.
  const bx = W / 2 - 130;
  const by = 400;
  const bw = 260;
  const bh = 62;
  state.uiButtons = [{ id: 'start', x: bx, y: by, w: bw, h: bh }];
  ctx.fillStyle = COLORS.neonCyan;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.fillStyle = '#03202e';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START RACE', W / 2, by + 41);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER or click START — arrows / WASD to drive', W / 2, 500);
  ctx.textAlign = 'left';
}

function drawCountdown(ctx, state) {
  const n = state.countdownStep;
  bigCentre(ctx, n > 0 ? String(n) : 'GO!', 330, 120, n > 0 ? COLORS.neonPink : COLORS.neonCyan);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2, 8, 20, 0.6)';
  ctx.fillRect(0, 0, W, H);
  bigCentre(ctx, 'PAUSED', 330, 64, '#e2f3ff');
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Press P to keep racing', W / 2, 380);
  ctx.textAlign = 'left';
}

function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(2, 8, 20, 0.62)';
  ctx.fillRect(0, 0, W, H);
  const order = [...state.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  const playerPos = order.indexOf(state.cars[0]) + 1;
  bigCentre(ctx, playerPos === 1 ? 'YOU WIN!' : `P${playerPos} — RACE OVER`, 150, 56, playerPos === 1 ? COLORS.neonCyan : '#e2f3ff');
  const px = W / 2 - 260;
  const py = 200;
  panel(ctx, px, py, 520, 250);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('FINAL STANDINGS', px + 24, py + 36);
  ctx.font = '600 18px system-ui, sans-serif';
  order.forEach((car, i) => {
    const y = py + 72 + i * 38;
    ctx.fillStyle = car.def.color;
    ctx.fillText(`P${i + 1}`, px + 24, y);
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(car.def.name, px + 80, y);
    ctx.fillStyle = COLORS.hudDim;
    const t = car.finishTime !== null ? formatTime(car.finishTime) : '—';
    const best = car.bestLap !== null ? `best ${formatTime(car.bestLap)}` : '';
    ctx.fillText(`${t}   ${best}`, px + 200, y);
  });
  const bx = W / 2 - 130;
  const by = 490;
  state.uiButtons = [{ id: 'restart', x: bx, y: by, w: 260, h: 58 }];
  ctx.fillStyle = COLORS.neonCyan;
  roundRect(ctx, bx, by, 260, 58, 12);
  ctx.fill();
  ctx.fillStyle = '#03202e';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RACE AGAIN', W / 2, by + 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press R or click RACE AGAIN', W / 2, 586);
  ctx.textAlign = 'left';
}

export function draw(ctx, state) {
  const cam = state.camera;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  drawSea(ctx);
  // World space.
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  drawPalms(ctx, state);
  drawTrack(ctx, state.track);
  for (const car of state.cars) drawCar(ctx, car);
  ctx.restore();
  // Screen space.
  if (state.mode === 'racing' || state.mode === 'countdown' || state.mode === 'paused') drawHUD(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'countdown') drawCountdown(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
  if (state.mode === 'results') drawResults(ctx, state);
  ctx.restore();
}
