# STRATEGY.md — Slingshot Survey (best-space-exploration-game-20261204-1200)

## The game in one line
A gravity-slingshot survey: thrust costs fuel, gravity is free — chart 7
worlds, mine, scan and return before Sol 12 ends.

## The one deep mechanic
**Orbital slingshot + fuel budgeting.** The ship has real inertia and the
star and planets pull it. Thrust burns finite fuel; a planet fly-by bends
the trajectory for free, and a dotted 4-second prediction line shows the
bend before you commit. Eight green fuel cells drift in the Reach — fly
through one for +12 FUEL, free — so the route IS the decision twice over:
which worlds, in which order, threading which cells, with how much fuel
left to get home. The target panel prices every approach (Δv to stop, burn
time, fuel to stop) before you commit to it.

## Why it wins the judge's criteria
1. **Complete game, visible in one frame:** the whole system map (star,
   7 labelled worlds, orbits, belt, Ark), ship mid-flight, resource
   figures (FUEL/HULL/ORE/DATA/ICE), objectives checklist, target panel
   and a discovery log — all on screen at once, no title screen as cover.
2. **Fun and depth:** fuel + a 12-Sol clock make every route a decision;
   scans cost time and always answer; anomalies change the plan; the map
   rewards going further (outer worlds hold the most DATA and the only
   fuel ice).
3. **Feel and polish:** thrust flame + drift trail, gravity-bent
   prediction line, scan ring that answers with a readout, harvest beam,
   slingshot call-outs in the log, synthesized WebAudio blips.
4. **Look and originality:** original names (Kestrel Reach, Aurelia,
   Ark Station, Skiff Kestrel), one coherent deep-space palette, planets
   that read as places.
5. **Structure:** one file per job — rng, system, physics, ship, scan,
   input, audio, shots, render, main — named for what they do.

## Screenshots (all real renders of the game's own code, ?shot= states)
- 1-cover.jpg — mid-slingshot around Kestrel Prime, HUD full, log full.
- 2-scan.jpg — scanning Nereid, derelict beacon found.
- 3-harvest.jpg — docked at Ivo, harvesting ice.
- 4-complete.jpg — mission complete at the Ark.

## Risks
- Judge shrinks the contact sheet: HUD text must stay readable at 768px —
  kept to ≥11px, high contrast, no tiny labels.
- Planets are small on the system map — labels + glows + orbit rings
  carry readability; the cover shot is the densest state.
- Dev rate is vs house games only; the final is vs the field. Enter early
  (round 1 cutoff 5 Des 13:00 WIB) so the entry is judged in every round.
