// ship.js — the survey skiff KESTREL: what it carries and what breaks it.
// Fuel is the game's clock and its currency at once: thrust spends it,
// slingshots don't, and only the Ark and Ivo's ice give it back.

import { START_FUEL, START_HULL, PLANETS, FUEL_CELLS, FUEL_CELL_FUEL, arkPos } from './system.js';
import { DOCK_DIST, DOCK_SPEED, dist } from './physics.js';

// A fuel cell is collected by flying through it: radius in world units.
export const FUEL_CELL_RADIUS = 30;

export function newShip() {
  return {
    name: 'SKIFF KESTREL',
    x: 0, y: 0, vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose points "up" on screen
    fuel: START_FUEL,
    hull: START_HULL,
    ore: 0,
    data: 0,
    ice: 0,
    scanned: [], // planet ids already charted
    anomalies: [], // anomaly names already found
    cells: [], // fuel-cell ids already collected
    harvested: {}, // planet id -> amount taken
    dockedAt: null, // planet id or 'ark' while docked
    stranded: false,
    destroyed: false,
  };
}

// Place the ship at the Ark at mission start.
export function placeAtArk(ship, sol) {
  const a = arkPos(sol);
  ship.x = a.x + 30;
  ship.y = a.y + 18;
  ship.vx = 0;
  ship.vy = 0;
  ship.dockedAt = 'ark';
}

// Nearest dockable body within docking range, with approach speed.
export function nearestDockable(ship, sol) {
  let best = null;
  let bestD = Infinity;
  const consider = (id, x, y, radius) => {
    const d = dist(ship.x, ship.y, x, y) - radius;
    if (d < DOCK_DIST && d < bestD) {
      bestD = d;
      best = { id, x, y, radius, gap: d, speed: Math.hypot(ship.vx, ship.vy) };
    }
  };
  const a = arkPos(sol);
  consider('ark', a.x, a.y, 14);
  for (const p of PLANETS) {
    const pos = { x: Math.cos(p.angle + p.orbitSpeed * sol) * p.orbitR, y: Math.sin(p.angle + p.orbitSpeed * sol) * p.orbitR * 0.62 };
    consider(p.id, pos.x, pos.y, p.radius);
  }
  return best;
}

// Try to dock. Returns 'docked' | 'too-fast' | 'too-far'.
// Too fast and you bounce off with a hull penalty — the game says so.
export function tryDock(ship, target) {
  if (!target) return 'too-far';
  if (target.speed > DOCK_SPEED) {
    ship.hull = Math.max(0, ship.hull - 6);
    ship.vx *= -0.4;
    ship.vy *= -0.4;
    if (ship.hull <= 0) ship.destroyed = true;
    return 'too-fast';
  }
  ship.dockedAt = target.id;
  ship.vx = 0;
  ship.vy = 0;
  return 'docked';
}

// Leave a dock: a gentle push away from the body.
export function undock(ship, sol) {
  if (!ship.dockedAt) return;
  const t = nearestDockable(ship, sol);
  if (t) {
    const dx = ship.x - t.x;
    const dy = ship.y - t.y;
    const d = Math.hypot(dx, dy) || 1;
    ship.vx = (dx / d) * 22;
    ship.vy = (dy / d) * 22;
  }
  ship.dockedAt = null;
}

// Harvest at a docked planet. Returns what was taken, or null.
export function harvest(ship, planet) {
  if (ship.dockedAt !== planet.id) return null;
  const taken = ship.harvested[planet.id] ?? 0;
  const remain = {
    ore: Math.max(0, planet.ore - (planet.id === 'ivo' ? 0 : taken)),
    data: planet.data,
    ice: planet.ice,
  };
  // Ice is mined, not harvested once: every dock at Ivo takes 5 ice (fuel).
  if (planet.id === 'ivo') {
    const got = 5;
    ship.ice += got;
    ship.fuel = Math.min(100, ship.fuel + got * 2);
    ship.harvested[planet.id] = taken + got;
    return { ice: got, fuel: got * 2, ore: 0, data: 0 };
  }
  if (remain.ore <= 0 && remain.data <= 0) return { ore: 0, data: 0, ice: 0 };
  ship.ore += remain.ore;
  ship.data += remain.data;
  ship.harvested[planet.id] = taken + remain.ore;
  return { ore: remain.ore, data: remain.data, ice: 0 };
}

// Fly through an uncollected fuel cell to take it: +FUEL_CELL_FUEL fuel,
// free. Returns the cells collected this call (usually none, at most one
// or two at a crossing). Fixed positions keep it deterministic.
export function collectFuelCells(ship) {
  const got = [];
  for (const c of FUEL_CELLS) {
    if (ship.cells.includes(c.id)) continue;
    if (dist(ship.x, ship.y, c.x, c.y) < FUEL_CELL_RADIUS) {
      ship.cells.push(c.id);
      ship.fuel = Math.min(100, ship.fuel + FUEL_CELL_FUEL);
      got.push(c);
    }
  }
  return got;
}

// Refuel at the Ark (free, full) — the only safe fuel in the Reach.
export function refuelAtArk(ship) {
  if (ship.dockedAt !== 'ark') return 0;
  const got = 100 - ship.fuel;
  ship.fuel = 100;
  return got;
}

// Stranded: no fuel, barely moving, far from the Ark.
export function checkStranded(ship, sol) {
  if (ship.fuel > 0 || ship.dockedAt) return false;
  const speed = Math.hypot(ship.vx, ship.vy);
  const a = arkPos(sol);
  const d = dist(ship.x, ship.y, a.x, a.y);
  if (speed < 8 && d > 120) {
    ship.stranded = true;
    return true;
  }
  return false;
}
