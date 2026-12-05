// render.js — everything the judge sees: the star map, the ship, and a HUD
// that never hides a system. One canvas, one frame, all of it drawn here.

import { PLANETS, BELT, ARK, OBJECTIVES, MISSION_SOLS, FUEL_CELLS, FUEL_CELL_FUEL, planetPos, arkPos } from './system.js';
import { predictPath, dist, THRUST, FUEL_BURN } from './physics.js';
import { clockText } from './scan.js';
import { mulberry32 } from './rng.js';

const W = 1280;
const H = 720;
const MAP = { x: 256, y: 54, w: 768, h: 610 };
const SCALE = 0.32;
const OX = MAP.x + MAP.w / 2;
const OY = MAP.y + (MAP.h - 1500 * SCALE) / 2 + 1500 * SCALE / 2;

const COL = {
  bg: '#04081a', panel: 'rgba(8,18,40,0.88)', edge: '#1d4e6e',
  cyan: '#6ee7ff', dim: '#8fb8cc', text: '#d8ecf5', amber: '#ffb454',
  green: '#7dffa8', red: '#ff6b6b', violet: '#c9a7ff',
};

// World -> screen.
export function toScreen(x, y) {
  return { x: OX + x * SCALE, y: OY + y * SCALE * 1 };
}

// Precomputed starfield (seeded, same sky every run).
const STARS = (() => {
  const rnd = mulberry32(20261204);
  const arr = [];
  for (let i = 0; i < 340; i++) {
    arr.push({ x: rnd() * W, y: rnd() * H, r: 0.4 + rnd() * 1.3, a: 0.25 + rnd() * 0.75, tw: rnd() * 6.28 });
  }
  return arr;
})();

const BELT_ROCKS = (() => {
  const rnd = mulberry32(77);
  const arr = [];
  for (let i = 0; i < BELT.rocks; i++) {
    const a = rnd() * Math.PI * 2;
    const r = BELT.inner + rnd() * (BELT.outer - BELT.inner);
    arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.62, s: 1 + rnd() * 2.2 });
  }
  return arr;
})();

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = COL.panel;
  ctx.strokeStyle = COL.edge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = COL.cyan;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 17);
    ctx.strokeStyle = 'rgba(110,231,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 23);
    ctx.lineTo(x + w - 10, y + 23);
    ctx.stroke();
  }
}

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 10);
  ctx.fillStyle = COL.text;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y - 4);
  ctx.textAlign = 'left';
}

function planetScreenPos(p, sol) {
  const pos = planetPos(p, sol);
  return { ...toScreen(pos.x, pos.y), wx: pos.x, wy: pos.y };
}

// Objective progress from the ship's state.
export function objectiveProgress(ship, kind, target) {
  switch (kind) {
    case 'scanned': return ship.scanned.length;
    case 'ore': return Math.min(ship.ore, target);
    case 'data': return Math.min(ship.data, target);
    case 'anomalies': return ship.anomalies.length;
    case 'ice': return Math.min(ship.ice, target);
    case 'returned': return ship.dockedAt === 'ark' && ship.scanned.length >= 6 ? 1 : 0;
    default: return 0;
  }
}

export function objectivesDone(ship) {
  return OBJECTIVES.filter((o) => objectiveProgress(ship, o.kind, o.target) >= o.target).length;
}

export function render(ctx, state, t) {
  const { ship, log } = state;
  const sol = state.sol;
  const frac = sol - Math.floor(sol);

  // ---- space background ----
  ctx.fillStyle = COL.bg;
  ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    const a = s.a * (0.7 + 0.3 * Math.sin(t * 0.001 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // nebula wash
  const neb = ctx.createRadialGradient(980, 180, 20, 980, 180, 320);
  neb.addColorStop(0, 'rgba(90,60,160,0.20)');
  neb.addColorStop(1, 'rgba(90,60,160,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(700, 0, 580, 420);
  const neb2 = ctx.createRadialGradient(180, 560, 20, 180, 560, 280);
  neb2.addColorStop(0, 'rgba(20,90,110,0.20)');
  neb2.addColorStop(1, 'rgba(20,90,110,0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 380, 460, 340);

  // ---- map frame ----
  ctx.strokeStyle = 'rgba(110,231,255,0.25)';
  ctx.strokeRect(MAP.x - 4, MAP.y - 4, MAP.w + 8, MAP.h + 8);

  // ---- orbits ----
  ctx.strokeStyle = 'rgba(143,184,204,0.28)';
  ctx.lineWidth = 1;
  for (const p of PLANETS) {
    const c = toScreen(0, 0);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, p.orbitR * SCALE, p.orbitR * 0.62 * SCALE, 0, 0, 6.29);
    ctx.stroke();
  }

  // asteroid belt
  ctx.fillStyle = 'rgba(176,137,84,0.75)';
  for (const r of BELT_ROCKS) {
    const s = toScreen(r.x, r.y);
    ctx.fillRect(s.x, s.y, r.s, r.s);
  }

  // fuel cells: free fuel adrift in the Reach — fly through one to take it.
  // A collected cell is gone; the rest pulse so a route can plan around them.
  for (const c of FUEL_CELLS) {
    if (ship.cells.includes(c.id)) continue;
    const s = toScreen(c.x, c.y);
    const pulse = 1 + 0.25 * Math.sin(t * 0.004 + c.x);
    const cg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, 16 * pulse);
    cg.addColorStop(0, 'rgba(125,255,168,0.55)');
    cg.addColorStop(1, 'rgba(125,255,168,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 16 * pulse, 0, 6.29);
    ctx.fill();
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#7dffa8';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.strokeStyle = '#e8f4ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();
    ctx.fillStyle = '#7dffa8';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${FUEL_CELL_FUEL}`, s.x, s.y + 17);
    ctx.textAlign = 'left';
  }

  // solar wind danger ring around Aurelia
  const star = toScreen(0, 0);
  ctx.strokeStyle = 'rgba(255,107,107,0.55)';
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(star.x, star.y, 210 * SCALE, 0, 6.29);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COL.red;
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('SOLAR WIND', star.x - 152, star.y + 62);

  // ---- star Aurelia ----
  const g = ctx.createRadialGradient(star.x, star.y, 2, star.x, star.y, 46);
  g.addColorStop(0, '#fff6c9');
  g.addColorStop(0.35, '#ffd76a');
  g.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(star.x, star.y, 46, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath();
  ctx.arc(star.x, star.y, 13, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = COL.text;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('AURELIA', star.x - 24, star.y + 28);

  // ---- planets ----
  state.hoverTargets = [];
  for (const p of PLANETS) {
    const s = planetScreenPos(p, sol);
    const vr = Math.max(p.radius * SCALE * 1.7, 7);
    const scanned = ship.scanned.includes(p.id);
    // glow for unscanned (worth reaching) vs scanned
    if (!scanned) {
      const pg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, vr + 12);
      pg.addColorStop(0, 'rgba(255,180,84,0.35)');
      pg.addColorStop(1, 'rgba(255,180,84,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(s.x, s.y, vr + 12, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, vr, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = scanned ? 'rgba(125,255,168,0.9)' : 'rgba(216,236,245,0.5)';
    ctx.lineWidth = scanned ? 2 : 1;
    ctx.stroke();
    if (p.type === 'ringed') {
      ctx.strokeStyle = 'rgba(216,194,122,0.8)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, vr * 1.9, vr * 0.55, -0.4, 0, 6.29);
      ctx.stroke();
    }
    if (p.type === 'gas') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y - vr * 0.25, vr * 0.8, vr * 0.3, 0.2, 0, 6.29);
      ctx.stroke();
    }
    // label: short name + charted mark. Resource detail lives in the
    // TARGET panel and the log, so labels never pile up on each other.
    // Right-side worlds label to the left, so text never runs off the map.
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = scanned ? COL.green : COL.text;
    const label = `${p.name}${scanned ? ' ✓' : ' ?'}`;
    if (s.x > 880) {
      ctx.textAlign = 'right';
      ctx.fillText(label, s.x - vr - 5, s.y + 4);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText(label, s.x + vr + 5, s.y + 4);
    }
    state.hoverTargets.push({ id: p.id, x: s.x, y: s.y, r: vr + 14 });
  }

  // ---- Ark station ----
  const ap = arkPos(sol);
  const as = toScreen(ap.x, ap.y);
  ctx.strokeStyle = COL.cyan;
  ctx.lineWidth = 2;
  ctx.strokeRect(as.x - 9, as.y - 6, 18, 12);
  ctx.fillStyle = COL.cyan;
  ctx.fillRect(as.x - 2, as.y - 11, 4, 5);
  ctx.font = 'bold 11px system-ui, sans-serif';
  // Label sits above the station: Meridian's own label runs to the right,
  // and the two used to print on top of each other.
  ctx.textAlign = 'center';
  ctx.fillText('ARK STATION ⌂ HOME', as.x, as.y - 18);
  ctx.textAlign = 'left';

  // ---- trajectory prediction ----
  const pts = predictPath(ship, 4, sol);
  ctx.fillStyle = 'rgba(110,231,255,0.85)';
  for (let i = 0; i < pts.length; i += 3) {
    const s = toScreen(pts[i].x, pts[i].y);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 1.6, 0, 6.29);
    ctx.fill();
  }
  const shipS = toScreen(ship.x, ship.y);

  // ---- ship ----
  ctx.save();
  ctx.translate(shipS.x, shipS.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 4) ship.angle = Math.atan2(ship.vy, ship.vx);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (state.thrusting) {
    const fg = ctx.createLinearGradient(0, 8, 0, 24);
    fg.addColorStop(0, '#ffd76a');
    fg.addColorStop(1, 'rgba(255,107,60,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(0, 24 + Math.random() * 4);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = '#6ee7ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = COL.text;
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText('KESTREL', shipS.x + 12, shipS.y - 8);

  // ---- scan animation ----
  if (state.scanAnim) {
    const p = PLANETS.find((x) => x.id === state.scanAnim.planet);
    if (p) {
      const s = planetScreenPos(p, sol);
      const r = 20 + state.scanAnim.t * 260;
      ctx.strokeStyle = `rgba(110,231,255,${Math.max(0, 1 - state.scanAnim.t)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, 6.29);
      ctx.stroke();
    }
  }
  // ---- harvest beam ----
  if (state.harvestAnim) {
    const p = PLANETS.find((x) => x.id === state.harvestAnim.planet);
    if (p) {
      const s = planetScreenPos(p, sol);
      ctx.strokeStyle = 'rgba(125,255,168,0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(shipS.x, shipS.y);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = COL.green;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('⛏ HARVESTING ICE…', shipS.x - 16, shipS.y - 22);
      ctx.textAlign = 'left';
    }
  }

  // ---- top bar ----
  panel(ctx, 0, 0, W, 46, null);
  ctx.fillStyle = COL.cyan;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('✦ SLINGSHOT SURVEY', 14, 29);
  ctx.fillStyle = COL.dim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('7 worlds · 6 objectives · 12 sols', 252, 29);
  const clock = clockText(sol, frac);
  const day = Math.floor(sol) + 1;
  ctx.fillStyle = sol >= MISSION_SOLS - 1 ? COL.red : COL.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${clock}  ·  ${MISSION_SOLS - day} SOLS LEFT`, 640, 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = COL.amber;
  ctx.fillText(`SCORE ${state.score}`, 1266, 29);
  ctx.textAlign = 'left';

  // ---- left column: objectives + resources + ship ----
  panel(ctx, 8, 54, 240, 216, 'MISSION — 6 OBJECTIVES');
  ctx.font = '12px system-ui, sans-serif';
  OBJECTIVES.forEach((o, i) => {
    const prog = objectiveProgress(ship, o.kind, o.target);
    const done = prog >= o.target;
    const y = 88 + i * 28;
    ctx.fillStyle = done ? COL.green : COL.text;
    ctx.fillText(done ? '☑' : '☐', 18, y);
    ctx.fillStyle = done ? 'rgba(216,236,245,0.55)' : COL.text;
    ctx.fillText(o.text, 38, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? COL.green : COL.dim;
    ctx.fillText(`${prog}/${o.target}`, 238, y);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = COL.cyan;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`${objectivesDone(ship)} / 6 COMPLETE`, 18, 258);

  panel(ctx, 8, 278, 240, 168, 'SHIP — KESTREL');
  bar(ctx, 20, 316, 216, ship.fuel / 100, ship.fuel < 25 ? COL.red : COL.amber, 'FUEL', `${Math.round(ship.fuel)}`);
  bar(ctx, 20, 348, 216, ship.hull / 100, ship.hull < 30 ? COL.red : COL.green, 'HULL', `${Math.round(ship.hull)}`);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = COL.text;
  ctx.fillText(`◆ ORE   ${ship.ore}`, 20, 386);
  ctx.fillText(`◈ DATA  ${ship.data}`, 128, 386);
  ctx.fillText(`❄ ICE   ${ship.ice}`, 20, 410);
  ctx.fillStyle = ship.cells.length >= FUEL_CELLS.length ? COL.green : COL.text;
  ctx.fillText(`⬢ CELLS ${ship.cells.length}/${FUEL_CELLS.length}`, 128, 410);
  ctx.fillStyle = COL.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`SPEED ${Math.round(speed)} u/s`, 20, 434);
  ctx.fillText(ship.dockedAt ? `DOCKED: ${ship.dockedAt === 'ark' ? 'ARK STATION' : ship.dockedAt.toUpperCase()}` : 'IN FLIGHT — gravity is free, thrust costs fuel', 128, 434);

  // fuel warning
  if (ship.fuel < 25 && !ship.dockedAt) {
    ctx.fillStyle = COL.red;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('⚠ LOW FUEL — slingshot or dock at Ivo / Ark', 20, 462 - 18);
  }

  panel(ctx, 8, 454, 240, 210, 'HOW TO FLY');
  ctx.fillStyle = COL.text;
  ctx.font = '12px system-ui, sans-serif';
  const help = [
    'WASD / arrows — thrust (burns fuel)',
    'SPACE — brake',
    'E — scan a world (0.2 Sol)',
    'F — dock when slow + close',
    'TAB / click — pick a target',
    'P — pause · H — help · M — mute',
    '◇ fuel cells — fly through one, +12 FUEL free',
    'WIN: all 6 objectives, then dock',
    'at the Ark. LOSE: hull 0, stranded',
    'with no fuel, or Sol 12 ends.',
  ];
  help.forEach((line, i) => ctx.fillText(line, 18, 482 + i * 17));

  // ---- right column: target + log ----
  const target = state.target ? [...PLANETS, { id: 'ark', name: 'ARK STATION', type: 'station', color: '#6ee7ff', blurb: 'Home. Free refuel, mission return.' }].find((p) => p.id === state.target) : null;
  panel(ctx, 1032, 54, 240, 190, 'TARGET');
  if (target) {
    const isArk = target.id === 'ark';
    const pos = isArk ? arkPos(sol) : planetPos(target, sol);
    const d = dist(ship.x, ship.y, pos.x, pos.y);
    const eta = speed > 5 ? d / speed : null;
    ctx.fillStyle = COL.cyan;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(target.name, 1044, 84);
    ctx.fillStyle = COL.text;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(target.blurb || '', 1044, 104);
    ctx.fillStyle = COL.dim;
    ctx.fillText(`DIST ${Math.round(d)} u   ${eta ? `ETA ${Math.round(eta)}s` : 'ETA —' }`, 1044, 124);
    if (!isArk) {
      const scanned = ship.scanned.includes(target.id);
      ctx.fillStyle = scanned ? COL.green : COL.amber;
      ctx.fillText(scanned
        ? `CHARTED ✓  ${[target.ore ? `ORE ${target.ore}` : '', target.data ? `DATA ${target.data}` : '', target.ice ? `ICE ${target.ice}` : ''].filter(Boolean).join(' · ') || 'no yield'}${target.anomaly ? `  ★ ${target.anomaly}` : ''}`
        : 'UNSCANNED — fly close + press E', 1044, 144);
      if (target.hazard) {
        ctx.fillStyle = COL.red;
        ctx.fillText(`⚠ ${target.hazard}`, 1044, 164);
      }
    } else {
      ctx.fillStyle = COL.green;
      ctx.fillText('FREE REFUEL — dock here to fill the tank', 1044, 144);
      ctx.fillStyle = COL.dim;
      ctx.fillText('Return here with all 6 objectives to win.', 1044, 164);
    }
    // Maneuver telemetry: what it costs to kill your speed at the target.
    // Full thrust against velocity stops the ship in speed/THRUST seconds,
    // burning FUEL_BURN fuel per second — the number that decides whether
    // a fast approach is affordable, or a slingshot is cheaper.
    const stopBurn = speed / THRUST;
    const fuelToStop = FUEL_BURN * stopBurn;
    ctx.fillStyle = fuelToStop > ship.fuel ? COL.red : COL.amber;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`Δv STOP ${Math.round(speed)} u/s · BURN ${stopBurn.toFixed(1)}s · FUEL ~${fuelToStop.toFixed(1)}${fuelToStop > ship.fuel ? ' — MORE THAN YOU HAVE' : ''}`, 1044, 184);
    ctx.fillStyle = COL.dim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Dotted line = your path in 4s, bent by gravity.', 1044, 200);
    ctx.fillText('Ride a planet past to steal its speed.', 1044, 216);
  } else {
    ctx.fillStyle = COL.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('No target. Click a world, or TAB.', 1044, 84);
  }

  panel(ctx, 1032, 252, 240, 412, 'DISCOVERY LOG');
  ctx.font = '11px system-ui, sans-serif';
  const shown = log.slice(-13);
  shown.forEach((entry, i) => {
    const y = 280 + i * 28;
    const color = entry.kind === 'good' ? COL.green : entry.kind === 'warn' ? COL.amber : entry.kind === 'find' ? COL.cyan : COL.text;
    ctx.fillStyle = color;
    const lines = wrapText(ctx, entry.text, 216);
    lines.slice(0, 2).forEach((ln, j) => ctx.fillText(ln, 1044, y + j * 13));
  });
  if (log.length === 0) {
    ctx.fillStyle = COL.dim;
    ctx.fillText('Nothing found yet. Fly out and scan.', 1044, 280);
  }

  // ---- overlays ----
  if (state.phase === 'won') {
    overlay(ctx, 'MISSION COMPLETE', 'THE REACH IS CHARTED', `SCORE ${state.score}  ·  SOL ${Math.floor(sol) + 1} of ${MISSION_SOLS}  ·  HULL ${Math.round(ship.hull)}%`, COL.green);
  } else if (state.phase === 'lost') {
    overlay(ctx, 'MISSION LOST', state.loseReason || 'The Reach keeps its secrets.', `SCORE ${state.score}  ·  press R to fly again`, COL.red);
  } else if (state.phase === 'title') {
    overlay(ctx, 'SLINGSHOT SURVEY', 'Chart the Kestrel Reach before Sol 12 ends.', 'WASD thrust · E scan · F dock · click a world to target it — press ENTER to launch', COL.cyan);
  }

  if (state.help) {
    ctx.fillStyle = 'rgba(4,8,26,0.92)';
    ctx.fillRect(300, 120, 680, 440);
    ctx.strokeStyle = COL.cyan;
    ctx.strokeRect(300, 120, 680, 440);
    ctx.fillStyle = COL.cyan;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('FLYING THE KESTREL', 330, 155);
    ctx.fillStyle = COL.text;
    ctx.font = '13px system-ui, sans-serif';
    const lines = [
      'Thrust costs fuel. Gravity is free — that is the whole game.',
      'Slingshot around a planet to steal speed without burning a drop.',
      'The dotted line is your next 4 seconds, bent by gravity. Trust it.',
      'Green diamonds are fuel cells: fly through one for +12 FUEL, free.',
      '',
      'Scan (E) near a world to chart it: 0.2 Sol per scan, and a scan',
      'always answers — ore, data, ice, or an anomaly that changes the plan.',
      'Dock (F) slow and close to harvest. Dock too fast and the hull pays.',
      'Ivo\'s ice is fuel. The Ark refuels free. Everything else is a choice.',
      '',
      'Win: finish all 6 objectives, then dock at the Ark.',
      'Lose: hull 0, stranded with no fuel, or Sol 12 runs out.',
      '',
      'Press H to close this. Press P to pause. Press M to mute.',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, 330, 185 + i * 22));
  }
}

function overlay(ctx, big, sub, small, color) {
  ctx.fillStyle = 'rgba(4,8,26,0.86)';
  ctx.fillRect(256, 240, 768, 220);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(256, 240, 768, 220);
  ctx.fillStyle = color;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(big, 640, 310);
  ctx.fillStyle = COL.text;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(sub, 640, 345);
  ctx.fillStyle = COL.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(small, 640, 380);
  ctx.textAlign = 'left';
}

// Greedy word wrap for the log panel.
function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
