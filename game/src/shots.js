// shots.js — deterministic screenshot states.
// ?shot=cover | scan | harvest | complete renders one fixed mid-action
// moment of the game, so the screenshots are the game's own code, drawn
// the same way every time. No ?shot= means: play from the Ark, live.

import { PLANETS, planetPos, arkPos } from './system.js';
import { logLine } from './scan.js';
import { placeAtArk } from './ship.js';

// Build a fresh game state, then bend it into the requested shot.
export function applyShot(state, shot) {
  const { ship, log } = state;
  if (!shot) return state;

  if (shot === 'cover') {
    // Mid-slingshot around Kestrel Prime: fast, curving, three objectives
    // done, the log full of finds, fuel still a decision.
    const kp = planetPos(PLANETS.find((p) => p.id === 'kestrel'), 4.2);
    ship.x = kp.x - 150;
    ship.y = kp.y - 90;
    ship.vx = 150;
    ship.vy = 96;
    ship.fuel = 62;
    ship.hull = 88;
    ship.ore = 26;
    ship.data = 7;
    ship.ice = 20;
    ship.scanned = ['vesta', 'thale', 'meridian'];
    ship.anomalies = ['STORM EYE'];
    ship.cells = ['fc2', 'fc4', 'fc5'];
    ship.dockedAt = null;
    state.sol = 4.2;
    state.target = 'kestrel';
    logLine(log, 1.0, '08:14', 'Scanned VESTA MINOR: iron plains — ORE 12', 'find');
    logLine(log, 1.6, '15:40', 'Slingshot around THALE: +38 m/s free', 'info');
    logLine(log, 2.2, '09:02', 'Scanned THALE: dune seas — ORE 8 · DATA 2', 'find');
    logLine(log, 3.0, '12:26', 'Docked MERIDIAN — Ark resupply, FUEL 100', 'info');
    logLine(log, 3.6, '09:47', 'Fuel cell +12 FUEL — free fuel in the Kestrel Prime corridor (3/8 cells).', 'good');
    logLine(log, 3.8, '17:11', 'Scanned MERIDIAN: one ocean — DATA 4', 'find');
    logLine(log, 4.1, '06:00', 'SOLAR FLARE — Aurelia throws plasma. Stay clear of the red ring.', 'warn');
    logLine(log, 4.2, '06:31', 'ANOMALY: STORM EYE on KESTREL PRIME — bands bend every route past it', 'good');
    return state;
  }

  if (shot === 'scan') {
    // The scan answers: ring out, readout open, derelict beacon found.
    const n = planetPos(PLANETS.find((p) => p.id === 'nereid'), 6.5);
    ship.x = n.x - 120;
    ship.y = n.y + 60;
    ship.vx = 12;
    ship.vy = -6;
    ship.fuel = 48;
    ship.hull = 91;
    ship.ore = 30;
    ship.data = 9;
    ship.ice = 20;
    ship.scanned = ['vesta', 'thale', 'meridian', 'kestrel', 'ivo', 'nereid'];
    ship.anomalies = ['STORM EYE', 'DERELICT BEACON'];
    ship.cells = ['fc1', 'fc2', 'fc4', 'fc5', 'fc6'];
    ship.dockedAt = null;
    state.sol = 6.5;
    state.target = 'nereid';
    state.scanAnim = { t: 0, planet: 'nereid' };
    logLine(log, 5.4, '10:20', 'Mined IVO ice: +20 FUEL — the only fuel in the outer Reach', 'good');
    logLine(log, 6.1, '13:44', 'Slingshot around KESTREL PRIME: +142 m/s free', 'info');
    logLine(log, 6.5, '16:02', 'Scanned NEREID: a dead beacon, still broadcasting — DATA 6', 'find');
    logLine(log, 6.5, '16:02', 'ANOMALY: DERELICT BEACON — pre-Charter tech. Worth 6 DATA.', 'good');
    return state;
  }

  if (shot === 'harvest') {
    // Docked at Ivo, ice coming aboard, the harvest beam live.
    const iv = planetPos(PLANETS.find((p) => p.id === 'ivo'), 5.4);
    ship.x = iv.x + 26;
    ship.y = iv.y - 8;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 74;
    ship.hull = 94;
    ship.ore = 18;
    ship.data = 5;
    ship.ice = 15;
    ship.scanned = ['vesta', 'thale', 'meridian', 'kestrel', 'ivo'];
    ship.anomalies = ['STORM EYE'];
    ship.cells = ['fc6', 'fc7'];
    ship.dockedAt = 'ivo';
    state.sol = 5.4;
    state.target = 'ivo';
    state.harvestAnim = { t: 0, planet: 'ivo' };
    logLine(log, 4.9, '08:31', 'Crossed the belt slow — hull untouched, time well spent', 'info');
    logLine(log, 5.4, '10:20', 'Docked IVO — methane lakes. Harvesting ice…', 'info');
    logLine(log, 5.4, '10:20', 'Mined IVO ice: +20 FUEL — the only fuel in the outer Reach', 'good');
    return state;
  }

  if (shot === 'complete') {
    // Mission complete: every objective checked, back at the Ark.
    placeAtArk(ship, 9.6);
    ship.fuel = 41;
    ship.hull = 82;
    ship.ore = 42;
    ship.data = 15;
    ship.ice = 20;
    ship.scanned = ['vesta', 'thale', 'meridian', 'kestrel', 'ivo', 'nereid', 'caelum'];
    ship.anomalies = ['STORM EYE', 'DERELICT BEACON', 'RUIN RING'];
    ship.cells = ['fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'fc7', 'fc8'];
    ship.dockedAt = 'ark';
    state.sol = 9.6;
    state.target = 'ark';
    state.phase = 'won';
    state.score = 3040;
    logLine(log, 9.1, '11:02', 'ANOMALY: RUIN RING on CAELUM — something lived here, then left', 'good');
    logLine(log, 9.6, '15:40', 'All objectives complete. Docked at the Ark — the Reach is charted.', 'good');
    return state;
  }

  return state;
}
