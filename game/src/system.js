// system.js — the Kestrel Reach: one star, seven worlds, one station.
// Every orbit, resource and anomaly is fixed by design (not random) so the
// map reads the same every run and a route can be planned, not guessed.

export const SYSTEM_NAME = 'KESTREL REACH';
export const STAR_NAME = 'AURELIA';

// World units: the whole system fits a 2400 x 1500 map. Angles in radians,
// orbit speeds in radians per Sol. Distances are from the star at (0, 0).
export const WORLD = { w: 2400, h: 1500, cx: 0, cy: 0 };

// type: rock | desert | ocean | gas | ice | dwarf | ringed
// yield: what a docked harvest takes home. anomaly: the story on that world.
export const PLANETS = [
  {
    id: 'vesta', name: 'VESTA MINOR', type: 'rock', color: '#b08954',
    orbitR: 190, orbitSpeed: 0.62, angle: 0.6, radius: 16,
    ore: 12, data: 0, ice: 0, anomaly: null,
    blurb: 'Iron plains under a thin sky. Solar wind scorches the day side.',
    hazard: 'SOLAR WIND — hull -1 / Sol this close to Aurelia',
  },
  {
    id: 'thale', name: 'THALE', type: 'desert', color: '#d8a35d',
    orbitR: 330, orbitSpeed: 0.41, angle: 2.4, radius: 22,
    ore: 8, data: 2, ice: 0, anomaly: null,
    blurb: 'Dune seas and buried basalt. Old rover tracks, no rover.',
    hazard: null,
  },
  {
    id: 'meridian', name: 'MERIDIAN', type: 'ocean', color: '#3f8fd2',
    orbitR: 470, orbitSpeed: 0.30, angle: 4.4, radius: 26,
    ore: 0, data: 4, ice: 0, anomaly: null,
    blurb: 'One ocean, no land. The Ark station keeps orbit here.',
    hazard: null,
  },
  {
    id: 'kestrel', name: 'KESTREL PRIME', type: 'gas', color: '#c98a4b',
    orbitR: 660, orbitSpeed: 0.21, angle: 1.1, radius: 46,
    ore: 0, data: 3, ice: 0, anomaly: 'STORM EYE',
    blurb: 'A gas giant with a storm wider than Thale. Best slingshot in the Reach.',
    hazard: 'STORM EYE — a living storm; its bands bend every route past it',
  },
  {
    id: 'ivo', name: 'IVO', type: 'ice', color: '#a8d8e8',
    orbitR: 860, orbitSpeed: 0.15, angle: 5.3, radius: 20,
    ore: 4, data: 0, ice: 20, anomaly: null,
    blurb: 'Frozen methane lakes. The only fuel in the outer Reach.',
    hazard: null,
  },
  {
    id: 'nereid', name: 'NEREID', type: 'dwarf', color: '#9a8fc7',
    orbitR: 1020, orbitSpeed: 0.11, angle: 3.0, radius: 14,
    ore: 0, data: 6, ice: 0, anomaly: 'DERELICT BEACON',
    blurb: 'A dead beacon, still broadcasting a survey code nobody sent.',
    hazard: 'DERELICT BEACON — pre-Charter tech. Worth 6 DATA to whoever reads it.',
  },
  {
    id: 'caelum', name: 'CAELUM', type: 'ringed', color: '#d8c27a',
    orbitR: 1150, orbitSpeed: 0.085, angle: 0.2, radius: 30,
    ore: 10, data: 0, ice: 0, anomaly: 'RUIN RING',
    blurb: 'Rings of broken habitat. Something lived here, then left in a hurry.',
    hazard: 'RUIN RING — dead habitats in the ring plane. Worth a careful look.',
  },
];

// The Ark station: home, refuel, mission return. It orbits Meridian.
export const ARK = {
  name: 'ARK STATION', orbitPlanet: 'meridian', orbitR: 52,
  orbitSpeed: 0.9, angle: 1.9,
};

// The asteroid belt: a ring of rocks between Kestrel Prime and Ivo.
// Crossing it fast costs hull; crossing it slow costs time.
export const BELT = { inner: 730, outer: 800, rocks: 46 };

// Fuel cells: sealed canisters of refined ice-fuel, adrift in the Reach.
// Fixed by design (not random) so a route can plan around them: fly
// through one and it is yours, +12 FUEL, no burn. Eight in all — one per
// leg of a good route, from the inner Reach out past Ivo.
export const FUEL_CELL_FUEL = 12;
export const FUEL_CELLS = [
  { id: 'fc1', x: 240, y: -40, note: 'inner Reach, inside the solar-wind ring' },
  { id: 'fc2', x: -330, y: 180, note: 'Thale approach' },
  { id: 'fc3', x: 470, y: -260, note: 'Meridian approach, off the Ark lane' },
  { id: 'fc4', x: -560, y: 320, note: 'Kestrel Prime slingshot corridor' },
  { id: 'fc5', x: 760, y: -140, note: 'inside the belt — slow crossing pays twice' },
  { id: 'fc6', x: -820, y: -260, note: 'belt to Ivo, the long dark leg' },
  { id: 'fc7', x: 880, y: 240, note: 'Ivo approach' },
  { id: 'fc8', x: -1050, y: 120, note: 'outer Reach, past Nereid' },
];

// Mission objectives. The win is all six, then dock at the Ark.
export const OBJECTIVES = [
  { id: 'chart', text: 'Chart 6 worlds (scan them)', target: 6, kind: 'scanned' },
  { id: 'ore', text: 'Collect 40 ORE', target: 40, kind: 'ore' },
  { id: 'data', text: 'Collect 12 DATA', target: 12, kind: 'data' },
  { id: 'anomaly', text: 'Find 3 anomalies', target: 3, kind: 'anomalies' },
  { id: 'ice', text: 'Mine 20 ice fuel at Ivo', target: 20, kind: 'ice' },
  { id: 'return', text: 'Return to the Ark', target: 1, kind: 'returned' },
];

export const MISSION_SOLS = 12; // the window: Sol 12 ends the mission
export const START_FUEL = 100;
export const START_HULL = 100;

// Position of a planet at a given mission time (in Sols).
export function planetPos(planet, sol) {
  const a = planet.angle + planet.orbitSpeed * sol;
  return { x: Math.cos(a) * planet.orbitR, y: Math.sin(a) * planet.orbitR * 0.62 };
}

// Position of the Ark at a given mission time.
export function arkPos(sol) {
  const m = PLANETS.find((p) => p.id === ARK.orbitPlanet);
  const mp = planetPos(m, sol);
  const a = ARK.angle + ARK.orbitSpeed * sol;
  return { x: mp.x + Math.cos(a) * ARK.orbitR, y: mp.y + Math.sin(a) * ARK.orbitR * 0.62 };
}
