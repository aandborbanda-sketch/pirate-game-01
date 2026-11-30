// world.js — the sea itself: islands and ports, the wind, the player's
// brig, enemy sails, cannonballs, floating treasure and the spray of
// particles. Pure simulation: this file never draws and never listens.

import { SEA, SHIP, ECONOMY, DIFFICULTY, NAMES } from './config.js';
import { makeRng, range, rangeInt, pick, clamp, angleDelta, windFactor } from './random.js';

let nextId = 1;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    time: 0,
    windDir: range(rng, 0, Math.PI * 2),
    windTimer: range(rng, ...DIFFICULTY.windShiftSeconds),
    windGust: 0,
    islands: [],
    ports: [],
    enemies: [],
    balls: [],
    chests: [],
    particles: [],
    floaters: [],       // little "+12" texts that drift up and fade
    spawnTimer: 4,
    notoriety: 0,
    sunk: 0,
    days: 0,
    over: false,
    events: [],         // sound + message events for main.js to play out
    player: null,
  };

  scatterIslands(world);
  world.player = makePlayer(world);
  // A first enemy sail on the horizon and a first chest to chase.
  spawnEnemy(world, true);
  spawnChest(world);
  spawnChest(world);
  return world;
}

function scatterIslands(world) {
  const { rng } = world;
  const spots = [];
  let guard = 0;
  while (spots.length < 9 && guard++ < 400) {
    const x = range(rng, 260, SEA.width - 260);
    const y = range(rng, 260, SEA.height - 260);
    if (Math.hypot(x - SEA.width / 2, y - SEA.height / 2) < 420) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 520)) continue;
    spots.push({ x, y });
  }
  spots.forEach((spot, i) => {
    const isPort = i < 3;
    const island = {
      id: nextId++,
      x: spot.x, y: spot.y,
      r: range(rng, 90, 150),
      wobble: range(rng, 0, Math.PI * 2),
      palms: rangeInt(rng, 2, 5),
      port: isPort ? { name: NAMES.ports[i % NAMES.ports.length], angle: range(rng, 0, Math.PI * 2) } : null,
    };
    world.islands.push(island);
    if (island.port) world.ports.push(island);
  });
}

function makePlayer(world) {
  return {
    id: nextId++,
    x: SEA.width / 2, y: SEA.height / 2,
    heading: -Math.PI / 2,
    speed: 0,
    sail: 1,
    hull: SHIP.hullMax,
    crew: 10,
    gold: ECONOMY.startGold,
    cargo: [],            // one entry per crate: a cargoKinds id
    reload: 0,            // seconds until the broadside is ready
    aimSide: 1,           // +1 starboard, -1 port, follows the mouse
    aimRange: 320,
    docked: null,         // island we are tied up at, if any
    name: NAMES.player,
  };
}

export function spawnEnemy(world, first = false) {
  const { rng, player } = world;
  const frigate = world.notoriety >= DIFFICULTY.frigateFrom && rng() < 0.45;
  let x = 0, y = 0, guard = 0;
  do {
    const a = range(rng, 0, Math.PI * 2);
    const d = first ? 620 : range(rng, 780, 980);
    x = clamp(player.x + Math.cos(a) * d, 80, SEA.width - 80);
    y = clamp(player.y + Math.sin(a) * d, 80, SEA.height - 80);
    guard++;
  } while (guard < 20 && world.islands.some((i) => Math.hypot(i.x - x, i.y - y) < i.r + 90));
  world.enemies.push({
    id: nextId++,
    x, y,
    heading: range(rng, 0, Math.PI * 2),
    speed: 0,
    frigate,
    hull: frigate ? DIFFICULTY.enemyHull[1] : DIFFICULTY.enemyHull[0],
    hullMax: frigate ? DIFFICULTY.enemyHull[1] : DIFFICULTY.enemyHull[0],
    reload: range(rng, 2, 4),
    name: pick(rng, NAMES.enemies),
    sink: 0,              // >0 while going down
    turn: 0,
  });
}

export function spawnChest(world, near = null) {
  const { rng } = world;
  const x = near ? clamp(near.x + range(rng, -70, 70), 60, SEA.width - 60) : range(rng, 160, SEA.width - 160);
  const y = near ? clamp(near.y + range(rng, -70, 70), 60, SEA.height - 60) : range(rng, 160, SEA.height - 160);
  if (world.islands.some((i) => Math.hypot(i.x - x, i.y - y) < i.r + 30)) return;
  world.chests.push({ id: nextId++, x, y, bob: range(rng, 0, Math.PI * 2), cargo: pick(rng, ECONOMY.cargoKinds).id });
}

export function fireBroadside(world, ship, side, targetRange, isPlayer) {
  const base = ship.heading + side * (Math.PI / 2);
  const guns = isPlayer ? 5 : 4;
  for (let i = 0; i < guns; i++) {
    const spread = (i - (guns - 1) / 2) * 0.05;
    const along = (i - (guns - 1) / 2) * 11;
    world.balls.push({
      id: nextId++,
      fromPlayer: isPlayer,
      x: ship.x + Math.cos(ship.heading) * along,
      y: ship.y + Math.sin(ship.heading) * along,
      dir: base + spread,
      range: targetRange * (0.92 + world.rng() * 0.16),
      flown: 0,
      flight: SHIP.ballFlight,
    });
  }
  burst(world, ship.x + Math.cos(base) * 26, ship.y + Math.sin(base) * 26, 10, '#e8e2d2', 60, 0.5);
  world.events.push({ sound: 'boom', big: isPlayer });
}

export function burst(world, x, y, count, color, speed, life) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = speed * (0.3 + world.rng() * 0.7);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: life * (0.5 + world.rng()), maxLife: life,
      color, size: 1.5 + world.rng() * 2.5,
    });
  }
}

function floater(world, x, y, text, color = '#f2b63d') {
  world.floaters.push({ x, y, text, color, life: 1.6 });
}

function islandBlock(world, x, y) {
  return world.islands.find((i) => Math.hypot(i.x - x, i.y - y) < i.r * 0.82) || null;
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  world.days = Math.floor(world.time / 75);
  updateWind(world, dt);
  updatePlayer(world, input, dt);
  updateEnemies(world, dt);
  updateBalls(world, dt);
  updatePickups(world, dt);
  updateParticles(world, dt);
  // Spawn pressure follows notoriety.
  world.spawnTimer -= dt;
  const interval = Math.max(DIFFICULTY.spawnFloor, DIFFICULTY.spawnStart - world.notoriety * DIFFICULTY.spawnStep);
  if (world.spawnTimer <= 0 && world.enemies.filter((e) => e.sink <= 0).length < 2 + world.notoriety) {
    spawnEnemy(world);
    world.spawnTimer = interval;
  }
}

function updateWind(world, dt) {
  world.windTimer -= dt;
  if (world.windTimer <= 0) {
    world.windDir += range(world.rng, -1.1, 1.1);
    world.windTimer = range(world.rng, ...DIFFICULTY.windShiftSeconds);
    world.windGust = 1;
    world.events.push({ sound: 'bell', note: 'The wind shifts' });
  }
  world.windGust = Math.max(0, world.windGust - dt * 0.4);
}

function updatePlayer(world, input, dt) {
  const p = world.player;
  if (world.over) return;

  // Helm and sails.
  if (input.held('a', 'arrowleft')) p.heading -= SHIP.turnRate * dt * (0.4 + p.speed / 120);
  if (input.held('d', 'arrowright')) p.heading += SHIP.turnRate * dt * (0.4 + p.speed / 120);
  if (input.held('w', 'arrowup')) { p.sail = Math.min(SHIP.sailSteps - 1, p.sail + (input.sailPressed ? 1 : 0)); }
  if (input.held('s', 'arrowdown')) { p.sail = Math.max(0, p.sail - (input.sailPressed ? 1 : 0)); }

  const cargoDrag = p.cargo.length * SHIP.cargoDragPerCrate;
  const target = Math.max(0, SHIP.baseSpeed[p.sail]
    + (windFactor(p.heading, world.windDir) - 0.5) * 2 * SHIP.windBonus
    - (1 - windFactor(p.heading, world.windDir)) * SHIP.windPenalty * 0.4
    - cargoDrag);
  p.speed += clamp(target - p.speed, -SHIP.accel * dt, SHIP.accel * dt);

  const nx = p.x + Math.cos(p.heading) * p.speed * dt;
  const ny = p.y + Math.sin(p.heading) * p.speed * dt;
  if (!islandBlock(world, nx, ny)) {
    p.x = clamp(nx, 40, SEA.width - 40);
    p.y = clamp(ny, 40, SEA.height - 40);
  } else if (p.speed > 4) {
    p.speed = 0;
    p.hull = Math.max(1, p.hull - 2);
    burst(world, p.x, p.y, 8, '#c9ab72', 40, 0.4);
    world.events.push({ sound: 'splash', note: 'Shoal! Hull scraped' });
  }

  // Docking: creep into a port's anchorage to trade.
  p.docked = null;
  for (const island of world.ports) {
    if (Math.hypot(island.x - p.x, island.y - p.y) < island.r + 66 && p.speed < 26) {
      p.docked = island;
    }
  }

  p.reload = Math.max(0, p.reload - dt * (0.6 + p.crew / SHIP.crewMax * 0.7));
  if (p.speed > 12 && world.rng() < dt * 2) {
    world.particles.push({
      x: p.x - Math.cos(p.heading) * 24, y: p.y - Math.sin(p.heading) * 24,
      vx: 0, vy: 0, life: 0.8, maxLife: 0.8, color: '#d9f2ec', size: 3,
    });
  }
}

function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    if (e.sink > 0) { e.sink += dt; continue; }
    const dist = Math.hypot(p.x - e.x, p.y - e.y);
    const want = Math.atan2(p.y - e.y, p.x - e.x);
    // Keep a fighting distance: close in, then match course alongside.
    const course = dist > 300 ? want : want + Math.PI / 2.4;
    e.heading += clamp(angleDelta(e.heading, course), -0.8 * dt, 0.8 * dt);
    const top = e.frigate ? 62 : 74;
    e.speed += clamp(top * (0.5 + windFactor(e.heading, world.windDir) * 0.5) - e.speed, -20 * dt, 20 * dt);
    const nx = e.x + Math.cos(e.heading) * e.speed * dt;
    const ny = e.y + Math.sin(e.heading) * e.speed * dt;
    if (!islandBlock(world, nx, ny)) { e.x = nx; e.y = ny; }
    e.reload -= dt;
    if (dist < 330 && e.reload <= 0 && !world.over) {
      const side = Math.sign(Math.sin(want - e.heading)) || 1;
      fireBroadside(world, e, side, dist, false);
      e.reload = range(world.rng, 3.4, 4.6);
    }
  }
  world.enemies = world.enemies.filter((e) => e.sink < 1.6);
}

function updateBalls(world, dt) {
  const p = world.player;
  for (const b of world.balls) {
    b.flown += (b.range / b.flight) * dt;
    b.x += Math.cos(b.dir) * (b.range / b.flight) * dt;
    b.y += Math.sin(b.dir) * (b.range / b.flight) * dt;
    if (b.flown < b.range) continue;
    b.done = true;
    // Splash-down: does anything float where the ball lands?
    const targets = b.fromPlayer ? world.enemies : [p];
    let hit = false;
    for (const t of targets) {
      if (t.sink > 0) continue;
      if (Math.hypot(t.x - b.x, t.y - b.y) < 30) {
        hit = true;
        const dmg = b.fromPlayer ? SHIP.ballDamage : (t === p ? 8 : SHIP.ballDamage);
        t.hull -= dmg * (0.7 + world.rng() * 0.6);
        burst(world, b.x, b.y, 14, '#7a3b1e', 80, 0.6);
        if (t === p) {
          world.events.push({ sound: 'hurt', note: 'Hull hit!' });
          floater(world, p.x, p.y - 34, 'Hull hit!', '#e0684e');
          if (p.hull <= 0) { world.over = true; world.events.push({ sound: 'boom', big: true }); }
        } else if (t.hull <= 0 && t.sink <= 0) {
          t.sink = 0.001;
          world.sunk += 1;
          world.notoriety += t.frigate ? 2 : 1;
          world.events.push({ sound: 'cheer', note: `${t.name} is going down!` });
          floater(world, t.x, t.y - 30, `${t.name} sunk!`, '#f2b63d');
          spawnChest(world, t);
          if (world.rng() < 0.6) spawnChest(world, t);
        } else {
          floater(world, t.x, t.y - 30, 'Hit!', '#f2b63d');
        }
      }
    }
    if (!hit) {
      burst(world, b.x, b.y, 7, '#d9f2ec', 42, 0.45);
      world.events.push({ sound: 'splash' });
    }
  }
  world.balls = world.balls.filter((b) => !b.done);
}

function updatePickups(world, dt) {
  const p = world.player;
  for (const c of world.chests) {
    c.bob += dt * 2;
    if (Math.hypot(p.x - c.x, p.y - c.y) < 34 && p.speed > 2) {
      c.taken = true;
      const gold = rangeInt(world.rng, ...ECONOMY.chestGold);
      p.gold += gold;
      let note = `+${gold} doubloons`;
      if (p.cargo.length < ECONOMY.holdMax) {
        p.cargo.push(c.cargo);
        const kind = ECONOMY.cargoKinds.find((k) => k.id === c.cargo);
        note += ` and ${kind.name.toLowerCase()}`;
      }
      floater(world, p.x, p.y - 40, note, '#f2b63d');
      world.events.push({ sound: 'coin', note });
    }
  }
  world.chests = world.chests.filter((c) => !c.taken);
}

function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= 0.94; pt.vy *= 0.94;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) { f.y -= 22 * dt; f.life -= dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

// Port trading, called from main.js when the player presses the trade key
// while docked. Sells every crate, then offers repairs and crew.
export function tradeAtPort(world) {
  const p = world.player;
  if (!p.docked) return null;
  let sold = 0, crates = 0;
  for (const id of p.cargo) {
    sold += ECONOMY.cargoKinds.find((k) => k.id === id).price;
    crates += 1;
  }
  p.cargo = [];
  p.gold += sold;
  const repaired = Math.min(SHIP.hullMax - p.hull, Math.floor(p.gold / ECONOMY.repairCostPerPoint));
  p.hull += repaired;
  p.gold -= repaired * ECONOMY.repairCostPerPoint;
  let hired = 0;
  while (p.crew < SHIP.crewMax && p.gold >= ECONOMY.crewCost) {
    p.crew += 1; p.gold -= ECONOMY.crewCost; hired += 1;
  }
  return { sold, crates, repaired, hired, port: p.docked.port.name };
}

// The arc a broadside would fly, for aiming: points along the shot.
export function aimArcPoints(ship, side, rangeWanted) {
  const dir = ship.heading + side * (Math.PI / 2);
  const pts = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const d = rangeWanted * t;
    const lift = Math.sin(t * Math.PI) * 26;
    pts.push({ x: ship.x + Math.cos(dir) * d, y: ship.y + Math.sin(dir) * d, lift, t });
  }
  return pts;
}
