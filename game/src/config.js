// config.js — every tuneable number and the whole palette for
// "Brass Compass: Skull & Sail", an original pirate sailing game.
// Nothing else in the game hard-codes a colour or a balance value.

export const VIEW = { width: 1280, height: 720 };

// The charted sea is bigger than the screen; the camera follows the ship.
export const SEA = { width: 3600, height: 2400 };

export const PALETTE = {
  parchment: '#e8d5a8',
  parchmentDark: '#c9ab72',
  ink: '#2b1d12',
  seaDeep: '#0d4d5c',
  seaMid: '#12707f',
  seaLight: '#1b8a94',
  foam: '#d9f2ec',
  sand: '#e6cf94',
  palm: '#2e7d46',
  rock: '#6d6a63',
  hullPlayer: '#7a3b1e',
  hullEnemy: '#3d3d4a',
  hullFrigate: '#5c2331',
  sailCream: '#f3e9d2',
  sailEnemy: '#cfc4ae',
  sailFrigate: '#8e2f3c',
  gold: '#f2b63d',
  blood: '#b03030',
  rope: '#8a6b45',
};

// Ship handling. Speed is in world units per second.
export const SHIP = {
  turnRate: 1.55,          // radians per second at full helm
  sailSteps: 3,            // 0 = furled, 1 = half, 2 = full sail
  baseSpeed: [0, 52, 96],  // speed per sail step before wind and cargo
  windBonus: 44,           // added when running dead before the wind
  windPenalty: 30,         // lost when beating into the wind
  cargoDragPerCrate: 1.6,  // speed lost per crate in the hold
  accel: 26,               // how fast the ship answers a sail change
  hullMax: 100,
  reloadSeconds: 2.6,      // broadside reload with a full crew
  crewMin: 4,
  crewMax: 24,
  ballRange: 460,
  ballFlight: 0.9,         // seconds a cannonball spends in the air
  ballDamage: 16,
};

export const ECONOMY = {
  startGold: 40,
  repairCostPerPoint: 1,
  crewCost: 12,            // doubloons per hand hired at a port
  cargoKinds: [
    { id: 'rum',   name: 'Barrels of rum',   price: 26, color: '#a8622a' },
    { id: 'silk',  name: 'Bolts of silk',    price: 44, color: '#7a4fd0' },
    { id: 'spice', name: 'Sacks of spice',   price: 35, color: '#c23b2e' },
    { id: 'cocoa', name: 'Crates of cocoa',  price: 31, color: '#5c3a21' },
  ],
  holdMax: 14,
  chestGold: [8, 20],      // loose doubloons in a floating chest
};

export const DIFFICULTY = {
  // Notoriety rises with every ship sunk; the sea answers in kind.
  spawnStart: 7.5,         // seconds between enemy sails at notoriety 0
  spawnFloor: 3.4,
  spawnStep: 0.45,         // seconds shaved off per notoriety point
  frigateFrom: 3,          // notoriety where frigates join the hunt
  enemyHull: [46, 78],     // sloop, frigate
  enemyDamage: [7, 11],
  windShiftSeconds: [14, 24],
};

export const NAMES = {
  ports: ['Port Saffron', 'Turtle Cay', 'Porto Brasa', 'Gull Harbour', 'San Meridia'],
  enemies: ['Widow\'s Kiss', 'Salt Viper', 'Grey Gull', 'Iron Psalm', 'Night Ledger', 'Copper Wasp'],
  player: 'The Brass Compass',
};
