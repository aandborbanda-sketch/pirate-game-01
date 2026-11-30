# pirate-game-01

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/aandborbanda-sketch/pirate-game-01/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/aandborbanda-sketch/pirate-game-01/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

**Brass Compass — Skull & Sail.** An original pirate sailing game on a charted sea. Ride a wind that shifts every few breaths and changes how you sail, aim a broadside whose cannon arc is drawn on the water, sink the sloops and frigates that hunt you, lift their floating chests, and trade the cargo — rum, silk, spice, cocoa — against speed and guns: every crate in the hold slows the ship, every hand hired in port reloads the cannons faster. Dock at Port Saffron, Turtle Cay or San Meridia to sell the hold, mend the hull and hire crew, while your notoriety brings heavier hunters.

- A ship under sail on a charted sea: parchment frame, chart grid, compass rose with a live wind arrow
- A crew & cargo panel that tracks hands, sails, hull, guns and the hold's worth at any port
- Enemy sails with their own silhouettes — grey sloops, three-masted red frigates — that close, match course and fire back
- Cannon arcs drawn dashed on the water before you fire; splashes, shot shadows, sinking wrecks and drifting loot
- Synthesised WebAudio sound only: cannon boom, splashes, coins, the harbour bell and the sea itself

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: **A/D** or **←/→** work the helm, **W/S** raise and furl sails, the **mouse** aims the broadside, **click** or **Space** fires, and **T** trades while docked in a port.

The game is plain static files under `game/` (no build step, no network), split by job: `config.js` tunes and colours, `random.js` is the seeded sea, `input.js` listens, `audio.js` synthesises, `world.js` simulates, `render.js` draws, `shots.js` builds the screenshot scenes and `main.js` runs the states. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output and writes the dossier with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ryftc8av&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
