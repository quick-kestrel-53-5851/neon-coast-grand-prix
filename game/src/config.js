// Neon Coast Grand Prix — shared constants and track shape.
// Original 2D top-down circuit racer. No libraries, no network, no assets.

export const WORLD = { w: 2600, h: 1800 };

export const LAPS = 3;
export const TRACK_HALF_WIDTH = 88;

// Control points of the closed coastal loop (clockwise). The centreline is
// smoothed from these with Chaikin corner cutting in track.js.
export const TRACK_CONTROL = [
  [420, 1420], [760, 1520], [1150, 1500], [1520, 1380], [1850, 1220],
  [2100, 980], [2220, 700], [2140, 420], [1880, 240], [1500, 200],
  [1120, 260], [820, 420], [600, 680], [480, 980], [420, 1200],
];

export const CARS = [
  { name: 'YOU', color: '#22d3ee', dark: '#0e7490', isPlayer: true },
  { name: 'NOVA', color: '#f472b6', dark: '#be185d', isPlayer: false },
  { name: 'REEF', color: '#a3e635', dark: '#4d7c0f', isPlayer: false },
  { name: 'DUNE', color: '#fbbf24', dark: '#b45309', isPlayer: false },
];

// Player physics (pixels, seconds).
export const PHYSICS = {
  accel: 430,
  brake: 760,
  reverseMax: 170,
  maxSpeed: 640,
  offTrackMax: 230,
  drag: 0.32,          // rolling drag per second with no throttle
  offTrackDrag: 1.6,   // extra drag on gravel
  steerRate: 3.1,      // rad/s at full lock, scaled by speed
  wallMargin: 46,      // how far past the edge the wall sits
  kmh: 0.34,           // px/s -> km/h for the HUD
};

export const AI = {
  baseSpeed: 505,
  maxSpeed: 585,
  minCornerSpeed: 255,
  lookahead: 0.022,
  rubberBand: 130,
};

export const COLORS = {
  seaDeep: '#062a4d',
  seaShallow: '#0b4a6f',
  sand: '#c2a878',
  asphalt: '#23262e',
  asphaltEdge: '#2e323d',
  neonCyan: '#22d3ee',
  neonPink: '#f472b6',
  kerbRed: '#e11d48',
  kerbWhite: '#f8fafc',
  startWhite: '#f8fafc',
  startBlack: '#0f172a',
  hudBg: 'rgba(2, 10, 24, 0.62)',
  hudText: '#e2f3ff',
  hudDim: '#7fb3d5',
};
