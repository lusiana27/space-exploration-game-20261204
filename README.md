# SLINGSHOT SURVEY — Chart the Kestrel Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/lusiana27/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/lusiana27/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game: fly the survey skiff **Kestrel** through the
**Kestrel Reach** — 7 worlds around the star Aurelia. Thrust costs fuel;
gravity is free. Slingshot around planets, scan worlds, mine ice, find
anomalies, and get home before Sol 12 ends. Green fuel cells drift between
the worlds — fly through one for +12 FUEL, free — and the target panel
shows what it costs to kill your speed (Δv, burn time, fuel to stop), so
every fast approach is a decision you can price before you commit.

## How to play

- **WASD / arrows** — thrust (burns fuel)
- **SPACE** — brake
- **◇ fuel cells** — fly through a green diamond for +12 FUEL, free (8 in the Reach)
- **E** — scan a nearby world (costs 0.2 Sol, always answers)
- **F** — dock when slow and close (harvests, refuels at the Ark)
- **TAB / click** — pick a target world
- **P** — pause · **H** — help · **M** — mute · **R** — restart after a loss

## Win / lose

- **WIN:** finish all 6 objectives, then dock at the Ark Station.
- **LOSE:** hull 0, stranded with no fuel, or Sol 12 runs out.

## Run

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: static files under `game/`, all art and sound
drawn/synthesized in code.

## Bounty

- Competition: [best-space-exploration-game-20261204-1200 on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
- Referral code: `j11vkafs`
