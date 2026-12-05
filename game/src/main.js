// main.js — boot, game loop and the state machine.
// One frame: read input, step physics, spend time, check the win and the
// three ways to lose, then draw everything.

import { PLANETS, OBJECTIVES, MISSION_SOLS, FUEL_CELLS, FUEL_CELL_FUEL, arkPos } from './system.js';
import { newShip, placeAtArk, nearestDockable, tryDock, undock, harvest, refuelAtArk, checkStranded, collectFuelCells } from './ship.js';
import { stepShip, dist } from './physics.js';
import { newLog, logLine, clockText, runScan, fireEvents, SCAN_TIME } from './scan.js';
import { attachInput, thrustVector, clearEdges } from './input.js';
import { render, objectivesDone, objectiveProgress, toScreen } from './render.js';
import { applyShot } from './shots.js';
import { sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function newState() {
  const ship = newShip();
  const state = {
    ship,
    log: newLog(),
    sol: 0, // mission time in Sols; +1 Sol ≈ 90 s of play
    score: 0,
    target: 'meridian',
    phase: 'title', // title | playing | won | lost
    loseReason: '',
    scanAnim: null,
    harvestAnim: null,
    thrusting: false,
    firedEvents: [],
    hoverTargets: [],
    help: false,
    startedAt: 0,
  };
  placeAtArk(ship, 0);
  return state;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const state = newState();
if (shot) {
  state.phase = 'playing';
  applyShot(state, shot);
} else {
  logLine(state.log, 0, '06:00', 'KESTREL clears the Ark. 7 worlds, 6 objectives, 12 sols. Fly safe.', 'info');
}

const input = attachInput(canvas);
let last = performance.now();
let speedHistory = []; // speeds of the last 60 frames, for slingshot call-outs
let thrustSoundAt = 0;

function scoreFor(ship) {
  return (
    ship.scanned.length * 120 +
    ship.ore * 8 +
    ship.data * 20 +
    ship.anomalies.length * 150 +
    ship.ice * 5 +
    ship.cells.length * 25 +
    objectivesDone(ship) * 100
  );
}

function startGame() {
  if (state.phase !== 'title') return;
  state.phase = 'playing';
  state.startedAt = performance.now();
  logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), 'Engines live. The Reach is yours — spend gravity, not fuel.', 'info');
}

function endGame(won, reason) {
  if (state.phase !== 'playing') return;
  state.phase = won ? 'won' : 'lost';
  state.loseReason = reason;
  state.score = scoreFor(state.ship) + (won ? Math.max(0, Math.round((MISSION_SOLS - state.sol) * 50)) : 0);
  if (won) sfx.win();
  else sfx.alarm();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  setMuted(input.muted);
  state.help = input.help;

  if (input.paused && state.phase === 'playing') {
    render(ctx, state, now);
    requestAnimationFrame(frame);
    return;
  }

  if (state.phase === 'title') {
    if (input.scanPressed || input.dockPressed || input.clicked) startGame();
    render(ctx, state, now);
    clearEdges(input);
    requestAnimationFrame(frame);
    return;
  }

  if (state.phase === 'playing' && !shot) {
    // Mission clock: 1 Sol per 90 s of play.
    state.sol += dt / 90;
    fireEvents(state.firedEvents, state.log, state.sol, clockText(state.sol, state.sol % 1));
    if (state.sol >= MISSION_SOLS) {
      endGame(false, 'Sol 12 ended with the chart unfinished.');
    }
  }

  if (state.phase === 'playing') {
    const ship = state.ship;
    const speed = Math.hypot(ship.vx, ship.vy);

    // Docked: the ship sits still; actions happen, physics does not.
    if (ship.dockedAt) {
      if (input.dockPressed || input.scanPressed) undock(ship, state.sol);
    } else {
      // Thrust (brake = thrust against velocity).
      let thrust = thrustVector(input);
      if (input.brake) {
        const s = Math.hypot(ship.vx, ship.vy);
        if (s > 1) {
          thrust = { x: -ship.vx / s, y: -ship.vy / s };
        } else {
          thrust = { x: 0, y: 0 };
          ship.vx = 0;
          ship.vy = 0;
        }
      }
      if (ship.fuel <= 0) thrust = { x: 0, y: 0 };
      state.thrusting = stepShip(ship, thrust, dt, state.sol);
      // Fuel cells: fly through one and it is yours — free fuel, no burn.
      const picked = collectFuelCells(ship);
      for (const c of picked) {
        logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), `Fuel cell +${FUEL_CELL_FUEL} FUEL — free fuel at ${c.note} (${ship.cells.length}/${FUEL_CELLS.length} cells).`, 'good');
        sfx.discovery();
      }
      if (state.thrusting && now - thrustSoundAt > 260) {
        thrustSoundAt = now;
        sfx.thrust();
      }
      // Slingshot call-out: gravity alone sped us up over the last second.
      speedHistory.push(speed);
      if (speedHistory.length > 60) speedHistory.shift();
      const gain = speedHistory.length >= 60 ? speed - speedHistory[0] : 0;
      if (gain > 26 && !state.thrusting) {
        logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), `Slingshot! Gravity alone: +${Math.round(gain)} m/s free.`, 'good');
        sfx.discovery();
        speedHistory = [];
      }
    }

    // Scan (E): costs 0.2 Sol, always answers.
    if (input.scanPressed && !ship.dockedAt) {
      const found = runScan(ship, state.log, state.sol, clockText(state.sol, state.sol % 1));
      if (found) {
        state.sol += SCAN_TIME;
        state.scanAnim = { t: 0, planet: found.planet.id };
        sfx.scan();
        if (found.anomaly) sfx.discovery();
      } else {
        logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), 'Scan: nothing in range. Fly closer to a world.', 'warn');
      }
    }

    // Dock (F) / harvest at a docked body.
    if (input.dockPressed && !ship.dockedAt) {
      const target = nearestDockable(ship, state.sol);
      const res = tryDock(ship, target);
      if (res === 'docked') {
        sfx.dock();
        if (target.id === 'ark') {
          const got = refuelAtArk(ship);
          logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), `Docked at the Ark — FUEL refilled +${Math.round(got)}.`, 'good');
          if (objectivesDone(ship) >= OBJECTIVES.length) {
            state.score = scoreFor(ship);
            endGame(true, '');
          }
        } else {
          const planet = PLANETS.find((p) => p.id === target.id);
          const got = harvest(ship, planet);
          if (got && (got.ore || got.data || got.ice)) {
            state.harvestAnim = { t: 0, planet: planet.id };
            const bits = [];
            if (got.ore) bits.push(`ORE +${got.ore}`);
            if (got.data) bits.push(`DATA +${got.data}`);
            if (got.ice) bits.push(`ICE +${got.ice} (FUEL +${got.fuel})`);
            logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), `Harvested ${planet.name}: ${bits.join(' · ')}`, 'good');
            sfx.discovery();
          } else {
            logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), `${planet.name} is picked clean — nothing left to take.`, 'info');
          }
          state.sol += 0.5; // docking and harvesting take half a Sol
        }
      } else if (res === 'too-fast') {
        logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), 'Too fast to dock! Approach under 26 u/s or the hull pays.', 'warn');
        sfx.alarm();
      } else {
        logLine(state.log, state.sol, clockText(state.sol, state.sol % 1), 'Nothing to dock with in range. Fly closer, slower.', 'warn');
      }
    }

    // Target: TAB cycles worlds, click picks one.
    if (input.targetCycle) {
      const ids = [...PLANETS.map((p) => p.id), 'ark'];
      const i = ids.indexOf(state.target);
      state.target = ids[(i + 1) % ids.length];
    }
    if (input.clicked) {
      let best = null;
      let bestD = Infinity;
      for (const ht of state.hoverTargets) {
        const d = dist(input.mouseX, input.mouseY, ht.x, ht.y);
        if (d < ht.r && d < bestD) {
          bestD = d;
          best = ht.id;
        }
      }
      if (best) state.target = best;
      const ap = arkPos(state.sol);
      const as = toScreen(ap.x, ap.y);
      if (dist(input.mouseX, input.mouseY, as.x, as.y) < 20) state.target = 'ark';
    }

    // Solar wind: hull bleeds inside the red ring around Aurelia.
    const dStar = Math.hypot(ship.x, ship.y);
    if (dStar < 210 && !ship.dockedAt) {
      ship.hull = Math.max(0, ship.hull - dt * 1.2);
      if (ship.hull <= 0) {
        ship.destroyed = true;
        endGame(false, 'The solar wind stripped the Kestrel bare.');
      }
    }

    // Stranded: no fuel, no speed, far from home.
    if (checkStranded(ship, state.sol)) {
      endGame(false, 'Out of fuel, adrift, far from the Ark. The Reach keeps the ship.');
    }
    if (ship.destroyed) {
      endGame(false, 'Hull zero. The Kestrel is scrap on the wind.');
    }

    state.score = scoreFor(ship);

    // Animations tick down.
    if (state.scanAnim) {
      state.scanAnim.t += dt * 0.9;
      if (state.scanAnim.t >= 1) state.scanAnim = null;
    }
    if (state.harvestAnim) {
      state.harvestAnim.t += dt * 0.5;
      if (state.harvestAnim.t >= 1) state.harvestAnim = null;
    }
  }

  // Restart after a loss or a win (R), or re-launch from the title.
  if ((state.phase === 'lost' || state.phase === 'won') && input.restartPressed) {
    location.reload();
  }

  render(ctx, state, now);
  clearEdges(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
