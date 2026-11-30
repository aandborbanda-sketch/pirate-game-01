// main.js — the game loop and the state machine: title, at sea, and
// down to the deep. It wires input, world and renderer together,
// plays the world's sound events, and handles firing and trading.

import { VIEW, SHIP } from './config.js';
import { clamp } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorld, fireBroadside, tradeAtPort } from './world.js';
import { drawScene, drawTitle, drawGameOver, makeCamera } from './render.js';
import { readShotRequest, buildShotWorld, shotState, shotScore } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = createInput(canvas);
const audio = createAudio();
const shot = readShotRequest();

let world = shot ? buildShotWorld(shot) : createWorld((Math.random() * 1e9) | 0);
let state = shot ? shotState(shot) : 'title';
const ui = { state, note: '', noteUntil: 0, score: 0 };
let prevSailKeys = { up: false, down: false };
let last = performance.now();

function setNote(text) {
  ui.note = text;
  ui.noteUntil = performance.now() + 2600;
}

function startGame() {
  world = createWorld((Math.random() * 1e9) | 0);
  state = 'play';
  ui.state = 'play';
  audio.ensure();
  setNote('Fair winds, captain. Find chests, sink hunters, sell in port.');
}

function updateAim() {
  const p = world.player;
  const cam = makeCamera(world);
  const wx = input.mouse.x + cam.x;
  const wy = input.mouse.y + cam.y;
  const dx = wx - p.x, dy = wy - p.y;
  const cross = Math.cos(p.heading) * dy - Math.sin(p.heading) * dx;
  p.aimSide = cross >= 0 ? 1 : -1;
  p.aimRange = clamp(Math.hypot(dx, dy), 120, SHIP.ballRange);
}

function tryFire() {
  const p = world.player;
  if (state !== 'play' || world.over || p.reload > 0) return;
  fireBroadside(world, p, p.aimSide, p.aimRange, true);
  p.reload = SHIP.reloadSeconds;
}

function drainEvents() {
  for (const ev of world.events) {
    if (!ev) continue;
    if (ev.sound && audio[ev.sound]) audio[ev.sound](ev.big);
    if (ev.note) setNote(ev.note);
  }
  world.events.length = 0;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.state = state;

  if (shot) {
    // Screenshot mode: hold the built scene perfectly still.
    if (state === 'title') drawTitle(ctx, world);
    else if (state === 'over') { ui.score = shotScore(world); drawGameOver(ctx, world, ui); }
    else drawScene(ctx, world, ui);
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  if (state === 'title') {
    if (input.mouse.clicked || input.held('enter')) startGame();
    drawTitle(ctx, world);
  } else if (state === 'play') {
    // Sail changes are key-press edges, not holds: world.js steps the
    // sail once when sailPressed is set and the matching key is held.
    const up = input.held('w', 'arrowup');
    const down = input.held('s', 'arrowdown');
    input.sailPressed = ((up && !prevSailKeys.up) || (down && !prevSailKeys.down)) ? 1 : 0;
    prevSailKeys = { up, down };

    updateWorld(world, input, dt);
    updateAim();
    if (input.mouse.clicked || input.held(' ')) tryFire();
    if (input.held('t') && world.player.docked) {
      const result = tradeAtPort(world);
      if (result && (result.crates > 0 || result.repaired > 0 || result.hired > 0)) {
        setNote(`${result.port}: sold ${result.crates} crates for ${result.sold}⟡, mended ${result.repaired} hull, hired ${result.hired} hands`);
        audio.bell();
        input.keys.delete('t');
      }
    }
    drainEvents();
    if (world.over) {
      state = 'over';
      ui.state = 'over';
      ui.score = shotScore(world);
    }
    drawScene(ctx, world, ui);
  } else {
    updateWorld(world, input, dt);
    drainEvents();
    if (input.held('enter') || input.mouse.clicked) startGame();
    drawGameOver(ctx, world, ui);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

// A small handle for the maker's own play-tests in a headless browser:
// read the state, never needed by the game itself.
window.__brassCompass = {
  get state() { return state; },
  get world() { return world; },
  start: startGame,
};

requestAnimationFrame(frame);
