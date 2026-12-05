// scan.js — scanning, discoveries and the ship's log.
// A scan is the game's answer button: it costs time, it always answers,
// and what it finds changes the next move.

import { PLANETS } from './system.js';

export const SCAN_RANGE = 190; // must be this close to scan a world
export const SCAN_TIME = 0.2; // Sols a scan takes (time is a resource too)

export function newLog() {
  return [];
}

// A log line: { sol, clock, text, kind } — kind: info | find | warn | good
export function logLine(log, sol, clock, text, kind = 'info') {
  log.push({ sol, clock, text, kind });
  if (log.length > 40) log.splice(0, log.length - 40);
  return log[log.length - 1];
}

// Format mission time as "SOL 3 · 11:40".
export function clockText(sol, frac) {
  const day = Math.floor(sol) + 1;
  const mins = Math.floor(frac * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `SOL ${day} · ${hh}:${mm}`;
}

// Nearest unscanned planet within scan range, or null.
export function scannablePlanet(ship, sol) {
  let best = null;
  let bestD = Infinity;
  for (const p of PLANETS) {
    if (ship.scanned.includes(p.id)) continue;
    const pos = { x: Math.cos(p.angle + p.orbitSpeed * sol) * p.orbitR, y: Math.sin(p.angle + p.orbitSpeed * sol) * p.orbitR * 0.62 };
    const d = Math.hypot(ship.x - pos.x, ship.y - pos.y) - p.radius;
    if (d < SCAN_RANGE && d < bestD) {
      bestD = d;
      best = { planet: p, gap: d };
    }
  }
  return best;
}

// Run a scan. Returns the discovery, or null when nothing is in range.
export function runScan(ship, log, sol, clock) {
  const target = scannablePlanet(ship, sol);
  if (!target) return null;
  const p = target.planet;
  ship.scanned.push(p.id);
  const parts = [];
  if (p.ore) parts.push(`ORE ${p.ore}`);
  if (p.data) parts.push(`DATA ${p.data}`);
  if (p.ice) parts.push(`ICE ${p.ice}`);
  let text = `Scanned ${p.name}: ${p.blurb} — ${parts.join(' · ') || 'nothing to take'}`;
  let kind = 'find';
  if (p.anomaly) {
    ship.anomalies.push(p.anomaly);
    text += ` — ANOMALY: ${p.anomaly}!`;
    kind = 'good';
  }
  if (p.hazard) {
    text += ` [${p.hazard}]`;
    kind = p.anomaly ? 'good' : 'warn';
  }
  logLine(log, sol, clock, text, kind);
  return { planet: p, anomaly: p.anomaly, kind };
}

// Solar flare event: fixed on the mission calendar, announced in the log.
export const EVENTS = [
  { sol: 4, clock: '06:00', text: 'SOLAR FLARE — Aurelia throws plasma. Stay clear of the red ring.', kind: 'warn' },
  { sol: 8, clock: '14:30', text: 'ASTEROID SHOWER in the belt. Slow crossing, or pay in hull.', kind: 'warn' },
  { sol: 11, clock: '09:00', text: 'FINAL SOL tomorrow. Whatever is left uncharted stays uncharted.', kind: 'warn' },
];

// Fire any event whose sol just arrived. Returns the fired events.
export function fireEvents(fired, log, sol, clock) {
  const out = [];
  for (const e of EVENTS) {
    if (!fired.includes(e.sol) && sol >= e.sol) {
      fired.push(e.sol);
      logLine(log, sol, clock, e.text, e.kind);
      out.push(e);
    }
  }
  return out;
}
