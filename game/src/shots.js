// shots.js — deterministic scenes for the maker's screenshots.
// Open the game with ?shot=start|play|end&seed=7 and it builds one
// frozen moment of the real game (same world, same renderer), so a
// screenshot is always a true render of the code, never a mock-up.

import { createWorld, spawnChest } from './world.js';
import { SHIP } from './config.js';

export function readShotRequest() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(params.get('seed') || 7) || 7 };
}

export function buildShotWorld(request) {
  const world = createWorld(request.seed);
  const p = world.player;
  if (request.shot === 'play') {
    // Mid-hunt: cargo aboard, an enemy sloop alongside to starboard,
    // the broadside aimed and its arc drawn on the water.
    p.cargo = ['rum', 'rum', 'silk', 'spice', 'cocoa'];
    p.gold = 126;
    p.crew = 14;
    p.hull = 82;
    p.sail = 2;
    p.speed = 88;
    // Heading chosen so the starboard broadside — and its drawn arc —
    // bears straight on the enemy alongside.
    p.heading = -1.92;
    world.sunk = 2;
    world.notoriety = 2;
    world.days = 2;
    world.windDir = -1.9;
    const foe = world.enemies[0];
    foe.x = p.x + 272;
    foe.y = p.y - 99;
    foe.heading = 2.6;
    foe.hull = 26;
    p.aimSide = 1;
    p.aimRange = 292;
    spawnChest(world, { x: p.x - 190, y: p.y + 130 });
  }
  if (request.shot === 'port') {
    // Tied up at Port Saffron with a full hold, ready to trade.
    const port = world.ports[0];
    p.x = port.x + port.r * 0.95 + 58;
    p.y = port.y + port.r * 0.55;
    p.heading = 0.7;
    p.sail = 0;
    p.speed = 0;
    p.cargo = ['rum', 'silk', 'silk', 'spice', 'cocoa', 'rum', 'spice'];
    p.gold = 88;
    p.crew = 12;
    p.hull = 64;
    p.docked = port;
    world.days = 1;
    world.windDir = 0.4;
  }
  if (request.shot === 'end') {
    p.hull = 0;
    p.cargo = ['silk', 'spice'];
    p.gold = 214;
    world.sunk = 5;
    world.notoriety = 6;
    world.days = 6;
    world.over = true;
  }
  return world;
}

export function shotState(request) {
  if (!request) return 'title';
  if (request.shot === 'start') return 'title';
  if (request.shot === 'end') return 'over';
  return 'play';
}

export function shotScore(world) {
  const p = world.player;
  return p.gold + world.sunk * 60 + world.days * 10;
}

export { SHIP };
