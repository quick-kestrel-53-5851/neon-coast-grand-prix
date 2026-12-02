// Neon Coast Grand Prix — game loop, screens, race flow.

import { CARS, LAPS, TRACK_HALF_WIDTH, WORLD } from './config.js';
import { buildTrack } from './track.js';
import { createCar, stepCar } from './car.js';
import { aiControl } from './ai.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';
import { countdownBeep, finishFanfare, clickBeep, setMuted, isMuted, scrapeBeep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const track = buildTrack();

// Palms: deterministic, scattered outside the track.
const palms = [];
{
  const rng = mulberry32(20261203);
  let guard = 0;
  while (palms.length < 46 && guard++ < 600) {
    const x = 80 + rng() * (WORLD.w - 160);
    const y = 80 + rng() * (WORLD.h - 160);
    if (track.nearest(x, y).dist < TRACK_HALF_WIDTH + 130) continue;
    palms.push({ x, y, s: 0.8 + rng() * 0.7, rot: rng() * Math.PI * 2 });
  }
}

function gridCars() {
  const grid = [0.988, 0.982, 0.976, 0.970];
  const lanes = [42, -42, 42, -42];
  // Player starts last (P4) so there is a race to win.
  const order = [CARS[1], CARS[2], CARS[3], CARS[0]];
  const cars = order.map((def, i) => createCar(def, track, grid[i], lanes[i]));
  // Player first in the array (cars[0] is always the player).
  const player = cars.find((c) => c.def.isPlayer);
  return [player, ...cars.filter((c) => !c.def.isPlayer)];
}

const state = {
  track,
  palms,
  cars: gridCars(),
  mode: 'title',
  raceTime: 0,
  countdownT: 0,
  countdownStep: 3,
  camera: { x: 1300, y: 900, scale: 0.4 },
  uiButtons: [],
  resultsAt: null,
};

const input = createInput(canvas);
const laneOffsets = [-34, 0, 34];

function startRace() {
  state.cars = gridCars();
  state.mode = 'countdown';
  state.countdownT = 3.6;
  state.countdownStep = 3;
  state.raceTime = 0;
  state.resultsAt = null;
  countdownBeep(false);
}

function updateCamera(dt) {
  const player = state.cars[0];
  const targetScale = state.mode === 'title' || state.mode === 'results' ? 0.42 : 0.8;
  let tx;
  let ty;
  if (state.mode === 'title' || state.mode === 'results') {
    const at = track.pointAt(state.mode === 'title' ? 0.995 : 0.03);
    tx = at.x;
    ty = at.y;
  } else {
    tx = player.x + Math.cos(player.angle) * 130;
    ty = player.y + Math.sin(player.angle) * 130;
  }
  const k = 1 - Math.exp(-dt * 3.2);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
  state.camera.scale += (targetScale - state.camera.scale) * k;
}

function step(dt) {
  // Buttons + keys, per mode.
  for (const c of input.takeClicks()) {
    for (const b of state.uiButtons) {
      if (c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) {
        if (b.id === 'start' && state.mode === 'title') {
          clickBeep();
          startRace();
        } else if (b.id === 'restart' && state.mode === 'results') {
          clickBeep();
          startRace();
        }
      }
    }
  }
  if (input.wasPressed('mute')) setMuted(!isMuted());
  if (input.wasPressed('enter') && state.mode === 'title') startRace();
  if (input.wasPressed('restart') && state.mode === 'results') startRace();
  if (input.wasPressed('pause') && (state.mode === 'racing' || state.mode === 'paused')) {
    state.mode = state.mode === 'racing' ? 'paused' : 'racing';
  }

  if (state.mode === 'countdown') {
    state.countdownT -= dt;
    const step = Math.ceil(state.countdownT - 0.6);
    if (step !== state.countdownStep && step >= 0) {
      state.countdownStep = step;
      countdownBeep(step === 0);
    }
    if (state.countdownT <= 0) {
      state.mode = 'racing';
      state.raceTime = 0;
      for (const car of state.cars) car.lapStartTime = 0;
    }
  }

  if (state.mode === 'racing') {
    state.raceTime += dt;
    const player = state.cars[0];
    const prevScrape = player.scrape;
    // Player.
    const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    const throttle = input.up ? 1 : 0;
    const brake = input.down ? 1 : 0;
    stepCar(player, steer, throttle, brake, dt, track);
    if (player.scrape > 0.6 && prevScrape <= 0.6) scrapeBeep();
    // AI.
    for (let i = 1; i < state.cars.length; i++) {
      const car = state.cars[i];
      if (car.finished) continue;
      const c = aiControl(car, track, player.totalProgress, laneOffsets[i - 1]);
      stepCar(car, c.steer, c.throttle, c.brake, dt, track);
    }
    // Lap times + finishes.
    for (const car of state.cars) {
      if (car.finished) continue;
      if (car.lap !== car.prevLap) {
        const lapTime = state.raceTime - car.lapStartTime;
        if (car.prevLap >= 1 && lapTime > 5) {
          car.lastLapTime = lapTime;
          car.bestLap = car.bestLap === null ? lapTime : Math.min(car.bestLap, lapTime);
        }
        car.lapStartTime = state.raceTime;
        car.prevLap = car.lap;
      }
      if (car.lap > LAPS) {
        car.finished = true;
        car.finishTime = state.raceTime;
        if (car.def.isPlayer) finishFanfare();
      }
    }
    if (player.finished && state.resultsAt === null) state.resultsAt = state.raceTime + 2.5;
    if (state.resultsAt !== null && state.raceTime >= state.resultsAt) {
      state.mode = 'results';
    }
  }

  updateCamera(dt);
  input.endFrame();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw(ctx, state);
  requestAnimationFrame(frame);
}

// Screenshot presets (?shot=1|2|3) — deterministic states, no loop needed.
const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 3 && applyShot(state, shot)) {
  draw(ctx, state);
  document.title = `Neon Coast GP — shot ${shot}`;
} else {
  // Title overview camera.
  const at = track.pointAt(0.995);
  state.camera = { x: at.x, y: at.y, scale: 0.42 };
  requestAnimationFrame(frame);
}
