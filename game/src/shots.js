// ?shot= presets: deterministic states for the screenshots.
// 1 — title / grid, 2 — mid-race on a corner with full HUD, 3 — results.
// These set state directly from fixed track progress values; no RNG involved.

import { LAPS } from './config.js';

function placeOnTrack(car, track, progress, lateral, speed) {
  const at = track.pointAt(progress);
  const nx = -Math.sin(at.angle);
  const ny = Math.cos(at.angle);
  car.x = at.x + nx * lateral;
  car.y = at.y + ny * lateral;
  car.angle = at.angle;
  car.speed = speed;
  car.progress = progress;
  car.totalProgress = progress;
  car.lap = 1;
}

export function applyShot(state, n) {
  const track = state.track;
  if (n === 1) {
    // Title screen: cars on the grid, camera looking down the start straight.
    state.mode = 'title';
    const grid = [0.988, 0.982, 0.976, 0.970];
    const lanes = [-42, 42, -42, 42];
    state.cars.forEach((car, i) => {
      placeOnTrack(car, track, grid[i], lanes[i], 0);
      car.totalProgress = grid[i] - 1;
    });
    const start = track.pointAt(0.98);
    state.camera = { x: start.x, y: start.y, scale: 0.5 };
    return true;
  }
  if (n === 2) {
    // Mid-race: lap 2, player attacking a corner, AI close by, HUD full.
    state.mode = 'racing';
    state.raceTime = 74.6;
    const spots = [
      { p: 0.415, lane: -18, speed: 520 },
      { p: 0.431, lane: 26, speed: 505 },
      { p: 0.398, lane: 30, speed: 512 },
      { p: 0.447, lane: -30, speed: 498 },
    ];
    state.cars.forEach((car, i) => {
      const s = spots[i];
      placeOnTrack(car, track, s.p, s.lane, s.speed);
      car.totalProgress = 1 + s.p;
      car.lap = 2;
      car.lapStartTime = 41.2;
    });
    const player = state.cars[0];
    state.camera = { x: player.x, y: player.y, scale: 0.8 };
    return true;
  }
  if (n === 3) {
    // Results: player won, standings filled in.
    state.mode = 'results';
    state.raceTime = 188.4;
    const finish = [
      { t: 188.4, best: 58.9 },
      { t: 191.2, best: 59.6 },
      { t: 193.8, best: 60.4 },
      { t: 197.1, best: 61.2 },
    ];
    state.cars.forEach((car, i) => {
      placeOnTrack(car, track, 0.02, [-30, 30, -30, 30][i], 0);
      car.totalProgress = LAPS + 0.02 - i * 0.004;
      car.lap = LAPS + 1;
      car.finished = true;
      car.finishTime = finish[i].t;
      car.bestLap = finish[i].best;
    });
    const start = track.pointAt(0.03);
    state.camera = { x: start.x, y: start.y, scale: 0.42 };
    return true;
  }
  return false;
}
