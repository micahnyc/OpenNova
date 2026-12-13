// Ship flight on a zone's flat plane: turn, thrust, brake, top speed, and no flying into
// the planet. The backend flies ships with this when OpenSpace's GameEngine module isn't
// there to do it, and the browser preview uses it to move smoothly between updates.

import type { Controls, ShipMotion, ShipType } from './index.js';

/** Closest a ship may get to the body's surface, metres. */
export const MinAltitude = 100_000;

/** How close to a zone's centre ships may fly, metres: none in deep space, with no body. */
export function keepOutRadius(bodyRadius: number): number {
  return bodyRadius > 0 ? bodyRadius + MinAltitude : 0;
}

export const NoControls: Controls = { thrust: false, left: false, right: false, brake: false };

export function speedOf(m: ShipMotion): number {
  return Math.hypot(m.vx, m.vy);
}

/** Advances a ship by `dt` seconds. */
export function stepFlight(
  m: ShipMotion,
  controls: Controls,
  ship: ShipType,
  dt: number,
  bodyRadius: number,
): ShipMotion {
  const turn = (Number(controls.left) - Number(controls.right)) * ((ship.turnRate * Math.PI) / 180);
  const heading = m.heading + turn * dt;

  let vx = m.vx;
  let vy = m.vy;
  if (controls.thrust) {
    vx += Math.cos(heading) * ship.thrust * dt;
    vy += Math.sin(heading) * ship.thrust * dt;
  }
  if (controls.brake) {
    const speed = Math.hypot(vx, vy);
    const slowed = Math.max(0, speed - ship.thrust * dt);
    const factor = speed > 0 ? slowed / speed : 0;
    vx *= factor;
    vy *= factor;
  }
  const speed = Math.hypot(vx, vy);
  if (speed > ship.maxSpeed) {
    vx *= ship.maxSpeed / speed;
    vy *= ship.maxSpeed / speed;
  }

  let x = m.x + vx * dt;
  let y = m.y + vy * dt;

  // Keep out of the planet: push back to the minimum altitude and drop the inward
  // part of the velocity.
  const r = Math.hypot(x, y);
  const minR = keepOutRadius(bodyRadius);
  if (r < minR && r > 0) {
    const nx = x / r;
    const ny = y / r;
    x = nx * minR;
    y = ny * minR;
    const inward = vx * nx + vy * ny;
    if (inward < 0) {
      vx -= inward * nx;
      vy -= inward * ny;
    }
  }

  return { x, y, vx, vy, heading: normalizeAngle(heading) };
}

function normalizeAngle(a: number): number {
  const turn = 2 * Math.PI;
  return ((a % turn) + turn) % turn;
}
