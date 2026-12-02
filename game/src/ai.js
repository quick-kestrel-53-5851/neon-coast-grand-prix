// AI opponents: follow the centreline, brake for corners, rubber-band to the player.

import { AI } from './config.js';

export function aiControl(car, track, playerTotalProgress, laneOffset) {
  const ahead = 0.02 + Math.min(Math.abs(car.speed), 600) * 0.00012;
  const target = track.pointAt(car.progress + ahead);
  // Each AI holds its own lane so they don't pile up.
  const nx = -Math.sin(target.angle);
  const ny = Math.cos(target.angle);
  const tx = target.x + nx * laneOffset;
  const ty = target.y + ny * laneOffset;

  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  let diff = wantAngle - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));

  // Target speed: slower where the track ahead bends, rubber-banded to the player.
  const bend = track.curvatureAt(car.progress + 0.06);
  let targetSpeed = AI.baseSpeed - bend * 90000;
  targetSpeed = Math.max(AI.minCornerSpeed, Math.min(AI.maxSpeed, targetSpeed));
  const gap = playerTotalProgress - car.totalProgress;
  targetSpeed += Math.max(-70, Math.min(AI.rubberBand, gap * 420));

  const throttle = car.speed < targetSpeed ? 1 : 0;
  const brake = car.speed > targetSpeed + 60 ? 0.8 : 0;
  return { steer, throttle, brake };
}
