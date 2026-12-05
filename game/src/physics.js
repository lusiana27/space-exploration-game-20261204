// physics.js — thrust, gravity and the slingshot.
// The whole game is one decision: thrust costs fuel, gravity is free.
// A good route spends gravity, not fuel.

import { PLANETS, planetPos } from './system.js';

export const STAR_MASS = 9000; // Aurelia pulls hard; stay out of the red ring
export const PLANET_MASS = 2600; // per unit of (radius / 20)
export const THRUST = 95; // world units / s^2 while a thruster burns
export const FUEL_BURN = 0.85; // fuel per second of thrust
export const MAX_SPEED = 260; // soft cap: drag trims anything faster
export const DOCK_SPEED = 26; // approach slower than this to dock safely
export const DOCK_DIST = 46; // centre distance that counts as "at" a body

// Gravity at point (x, y) from the star and every planet, at mission time sol.
// Softened (r^2 + 900) so a fly-by never divides by zero.
export function gravityAt(x, y, sol) {
  let gx = 0;
  let gy = 0;
  const pull = (px, py, mass) => {
    const dx = px - x;
    const dy = py - y;
    const d2 = dx * dx + dy * dy + 900;
    const d = Math.sqrt(d2);
    const f = mass / (d2 * d);
    gx += dx * f;
    gy += dy * f;
  };
  pull(0, 0, STAR_MASS);
  for (const p of PLANETS) {
    const pos = planetPos(p, sol);
    pull(pos.x, pos.y, PLANET_MASS * (p.radius / 20));
  }
  return { x: gx, y: gy };
}

// One fixed physics step. Ship is {x, y, vx, vy, fuel}.
// thrust is {x, y} in -1..1 per axis; dt is seconds.
export function stepShip(ship, thrust, dt, sol) {
  const g = gravityAt(ship.x, ship.y, sol);
  let ax = g.x + thrust.x * THRUST;
  let ay = g.y + thrust.y * THRUST;
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx *= MAX_SPEED / speed;
    ship.vy *= MAX_SPEED / speed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const burning = Math.abs(thrust.x) > 0.01 || Math.abs(thrust.y) > 0.01;
  if (burning) ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
  return burning;
}

// Predict the ship's path for `seconds` ahead, sampling every step.
// Planets are treated as frozen at their current spots (good enough for a
// 4-second look-ahead, and it keeps the line honest: it shows gravity bending
// the path, which is exactly what a slingshot needs).
export function predictPath(ship, seconds, sol) {
  const pts = [];
  let { x, y, vx, vy } = ship;
  const dt = 1 / 12;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    const g = gravityAt(x, y, sol);
    vx += g.x * dt;
    vy += g.y * dt;
    x += vx * dt;
    y += vy * dt;
    pts.push({ x, y });
  }
  return pts;
}

// Speed gained purely from gravity in the last second (for the log's
// slingshot call-outs). Compares speed now with speed a second ago.
export function slingshotGain(prevSpeed, speed) {
  return speed - prevSpeed;
}

// Distance between two points.
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
