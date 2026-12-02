// Car physics + race progress. One car: position, heading, speed, lap state.

import { PHYSICS } from './config.js';

export function createCar(def, track, gridProgress, lateral) {
  const at = track.pointAt(gridProgress);
  const nx = -Math.sin(at.angle);
  const ny = Math.cos(at.angle);
  return {
    def,
    x: at.x + nx * lateral,
    y: at.y + ny * lateral,
    angle: at.angle,
    speed: 0,
    // Race progress: totalProgress counts laps as whole numbers.
    progress: gridProgress,
    totalProgress: gridProgress - 1, // grid sits just behind the line: lap 1 starts at 0
    lap: 1,
    lapStartProgress: 0,
    maxProgressThisLap: 0,
    finished: false,
    finishTime: null,
    offTrack: false,
    scrape: 0, // 0..1 wall-scrape glow, decays
    sparks: [],
    bestLap: null,
    lapStartTime: 0,
    prevLap: 1,
    lastLapTime: null,
  };
}

// steer in [-1, 1], throttle 0..1, brake 0..1. dt in seconds.
export function stepCar(car, steer, throttle, brake, dt, track) {
  const P = PHYSICS;
  const near = track.nearest(car.x, car.y);
  car.offTrack = near.dist > track.halfWidth;

  // Steering: less bite at very low speed, less lock at top speed.
  const speedFactor = Math.min(Math.abs(car.speed) / 230, 1);
  const highSpeedCut = 1 - 0.45 * Math.min(Math.abs(car.speed) / P.maxSpeed, 1);
  car.angle += steer * P.steerRate * speedFactor * highSpeedCut * dt * Math.sign(car.speed || 1);

  // Longitudinal.
  if (throttle > 0) car.speed += P.accel * throttle * dt;
  if (brake > 0) {
    car.speed -= (car.speed > 0 ? P.brake : P.accel * 0.9) * brake * dt;
    if (car.speed < -P.reverseMax) car.speed = -P.reverseMax;
  }
  // Rolling drag.
  car.speed -= car.speed * P.drag * dt;
  if (car.offTrack) {
    car.speed -= car.speed * P.offTrackDrag * dt;
    if (Math.abs(car.speed) > P.offTrackMax) car.speed = Math.sign(car.speed) * P.offTrackMax;
  }
  if (Math.abs(car.speed) > P.maxSpeed) car.speed = Math.sign(car.speed) * P.maxSpeed;
  if (Math.abs(car.speed) < 4 && throttle === 0 && brake === 0) car.speed = 0;

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Wall: clamp to the track edge + margin, kill speed, spark.
  const after = track.nearest(car.x, car.y);
  const wallDist = track.halfWidth + P.wallMargin;
  if (after.dist > wallDist) {
    const kx = (car.x - after.x) / after.dist;
    const ky = (car.y - after.y) / after.dist;
    car.x = after.x + kx * wallDist;
    car.y = after.y + ky * wallDist;
    car.speed *= 0.55;
    car.scrape = 1;
    for (let i = 0; i < 3; i++) {
      car.sparks.push({
        x: car.x, y: car.y,
        vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260,
        life: 0.35,
      });
    }
  }
  car.scrape = Math.max(0, car.scrape - dt * 3);

  // Progress + laps.
  const prev = car.progress;
  let delta = after.progress - prev;
  if (delta < -0.5) delta += 1;
  if (delta > 0.5) delta -= 1;
  // Only count forward motion on the track (ignore being shoved backwards).
  if (delta > -0.02) car.totalProgress += delta;
  car.progress = after.progress;
  car.maxProgressThisLap = Math.max(car.maxProgressThisLap, car.totalProgress - Math.floor(car.totalProgress));
  const lap = Math.floor(car.totalProgress) + 1;
  if (lap !== car.lap) {
    if (car.maxProgressThisLap > 0.9) {
      car.lap = lap;
      car.maxProgressThisLap = 0;
    } else {
      // Crossed the line without covering the lap: stay on the same lap.
      car.totalProgress = (car.lap - 1) + car.progress * 0.999;
    }
  }

  // Sparks decay.
  for (const s of car.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  car.sparks = car.sparks.filter((s) => s.life > 0);
}
