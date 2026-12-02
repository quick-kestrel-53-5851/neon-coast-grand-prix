// Track centreline: Chaikin-smoothed closed loop + nearest-point queries.
// progress is 0..1 around the loop; the start/finish line is at progress 0.

import { TRACK_CONTROL, TRACK_HALF_WIDTH } from './config.js';

// Two rounds of Chaikin corner cutting on a closed polygon.
function smoothClosed(points, rounds = 2) {
  let pts = points.map((p) => [p[0], p[1]]);
  for (let r = 0; r < rounds; r++) {
    const next = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    pts = next;
  }
  return pts;
}

function segLen(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

export function buildTrack(control = TRACK_CONTROL, halfWidth = TRACK_HALF_WIDTH) {
  const pts = smoothClosed(control, 2);
  const n = pts.length;
  const cum = [0];
  for (let i = 0; i < n; i++) {
    cum.push(cum[i] + segLen(pts[i], pts[(i + 1) % n]));
  }
  const totalLen = cum[n];

  function pointAt(progress) {
    let p = ((progress % 1) + 1) % 1;
    const d = p * totalLen;
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= d) lo = mid;
      else hi = mid - 1;
    }
    const i = lo;
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const seg = cum[i + 1] - cum[i];
    const t = seg === 0 ? 0 : (d - cum[i]) / seg;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return { x, y, angle, seg: i, t };
  }

  // Nearest point on the centreline to (x, y).
  function nearest(x, y) {
    let best = null;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len2 = dx * dx + dy * dy;
      let t = len2 === 0 ? 0 : ((x - a[0]) * dx + (y - a[1]) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const px = a[0] + dx * t;
      const py = a[1] + dy * t;
      const dist = Math.hypot(x - px, y - py);
      if (best === null || dist < best.dist) {
        const progress = (cum[i] + t * Math.sqrt(len2)) / totalLen;
        // Signed lateral offset: + means left of travel direction.
        const cross = dx * (y - a[1]) - dy * (x - a[0]);
        const lateral = (Math.sqrt(len2) === 0 ? 0 : cross / Math.sqrt(len2)) * -1;
        best = { dist, progress, seg: i, t, x: px, y: py, lateral, angle: Math.atan2(dy, dx) };
      }
    }
    return best;
  }

  // How sharply the track turns at a progress (rad per metre, smoothed).
  function curvatureAt(progress) {
    const a = pointAt(progress - 0.008);
    const b = pointAt(progress + 0.008);
    let d = b.angle - a.angle;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return Math.abs(d) / (0.016 * totalLen);
  }

  // Edge polyline offset to one side ('left' | 'right') by halfWidth.
  function edgePoints(side) {
    const sign = side === 'left' ? 1 : -1;
    return pts.map((p, i) => {
      const q = pts[(i + 1) % n];
      const r = pts[(i - 1 + n) % n];
      let nx = -(q[1] - r[1]);
      let ny = q[0] - r[0];
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      return [p[0] + nx * halfWidth * sign, p[1] + ny * halfWidth * sign];
    });
  }

  return {
    points: pts,
    halfWidth,
    totalLen,
    pointAt,
    nearest,
    curvatureAt,
    edgePoints,
  };
}
