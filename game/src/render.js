// render.js — everything the eye sees: the charted sea with its grid
// and compass rose, islands and ports, the ships drawn as silhouettes
// you can tell apart, cannon arcs on the water, and the crew & cargo
// panel. Drawing only; the simulation lives in world.js.

import { VIEW, SEA, PALETTE, SHIP, ECONOMY } from './config.js';
import { clamp } from './random.js';
import { aimArcPoints } from './world.js';

export function makeCamera(world) {
  const p = world.player;
  return {
    x: clamp(p.x - VIEW.width / 2, 0, Math.max(0, SEA.width - VIEW.width)),
    y: clamp(p.y - VIEW.height / 2, 0, Math.max(0, SEA.height - VIEW.height)),
  };
}

export function drawScene(ctx, world, ui) {
  const cam = makeCamera(world);
  drawSea(ctx, world, cam);
  drawIslands(ctx, world, cam);
  drawChests(ctx, world, cam);
  for (const e of world.enemies) drawShip(ctx, e, cam, true);
  drawAimArc(ctx, world, cam, ui);
  drawShip(ctx, world.player, cam, false);
  drawBalls(ctx, world, cam);
  drawParticles(ctx, world, cam);
  drawFloaters(ctx, world, cam);
  drawChartFrame(ctx, world);
  drawHud(ctx, world, ui);
}

function drawSea(ctx, world, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(0.5, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Chart grid: the sea is a map first, water second.
  ctx.strokeStyle = 'rgba(232,213,168,0.13)';
  ctx.lineWidth = 1;
  const step = 200;
  for (let x = -cam.x % step; x < VIEW.width; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); ctx.stroke();
  }
  for (let y = -cam.y % step; y < VIEW.height; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
  }

  // Swell lines drifting with time.
  ctx.strokeStyle = 'rgba(217,242,236,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const wx = ((i * 331 + Math.floor(world.time * 14)) % (SEA.width)) - cam.x;
    const wy = ((i * 197 + 90) % SEA.height) - cam.y;
    if (wx < -40 || wx > VIEW.width + 40 || wy < -20 || wy > VIEW.height + 20) continue;
    const w = 16 + (i % 4) * 6;
    ctx.beginPath();
    ctx.arc(wx, wy, w, Math.PI * 1.12, Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawIslands(ctx, world, cam) {
  for (const isl of world.islands) {
    const x = isl.x - cam.x, y = isl.y - cam.y;
    if (x < -220 || x > VIEW.width + 220 || y < -220 || y > VIEW.height + 220) continue;
    // Shallows, sand, then green heart.
    blob(ctx, x, y, isl.r * 1.22, isl.wobble, 'rgba(27,138,148,0.55)');
    blob(ctx, x, y, isl.r, isl.wobble, PALETTE.sand);
    blob(ctx, x, y, isl.r * 0.62, isl.wobble + 1, '#79a95c');
    // Palms.
    for (let i = 0; i < isl.palms; i++) {
      const a = isl.wobble + i * 2.2;
      const px = x + Math.cos(a) * isl.r * 0.34;
      const py = y + Math.sin(a) * isl.r * 0.3;
      ctx.strokeStyle = '#7a5a34';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 4, py - 9, px + 7, py - 13); ctx.stroke();
      ctx.strokeStyle = PALETTE.palm;
      ctx.lineWidth = 2.4;
      for (let f = 0; f < 5; f++) {
        const fa = (f / 5) * Math.PI * 2 + isl.wobble;
        ctx.beginPath();
        ctx.moveTo(px + 7, py - 13);
        ctx.quadraticCurveTo(px + 7 + Math.cos(fa) * 8, py - 16 + Math.sin(fa) * 3, px + 7 + Math.cos(fa) * 12, py - 11 + Math.sin(fa) * 5);
        ctx.stroke();
      }
    }
    if (isl.port) drawPort(ctx, isl, x, y);
  }
}

function blob(ctx, x, y, r, wobble, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rr = r * (1 + 0.13 * Math.sin(a * 3 + wobble));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.82;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPort(ctx, isl, x, y) {
  const a = isl.port.angle;
  const px = x + Math.cos(a) * isl.r * 0.95;
  const py = y + Math.sin(a) * isl.r * 0.8;
  // Jetty and three roofed warehouses.
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * 30, py + Math.sin(a) * 24); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const bx = px - 20 + i * 18, by = py - 16 - (i % 2) * 8;
    ctx.fillStyle = '#d9c491';
    ctx.fillRect(bx, by, 15, 11);
    ctx.fillStyle = '#a03d2a';
    ctx.beginPath();
    ctx.moveTo(bx - 2, by); ctx.lineTo(bx + 7.5, by - 7); ctx.lineTo(bx + 17, by);
    ctx.closePath(); ctx.fill();
  }
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(isl.port.name, x, y - isl.r * 0.86);
  ctx.font = '11px Georgia, serif';
  ctx.fillText('⚓ port — dock & press T to trade', x, y - isl.r * 0.86 + 15);
}

function drawChests(ctx, world, cam) {
  for (const c of world.chests) {
    const x = c.x - cam.x, y = c.y - cam.y + Math.sin(c.bob) * 3;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.fillStyle = 'rgba(217,242,236,0.5)';
    ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4423';
    ctx.fillRect(x - 11, y - 6, 22, 13);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(x - 11, y - 10, 22, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - 2, y - 10, 4, 17);
  }
}

// A ship is drawn pointing along +x, then rotated to its heading.
// Player: warm hull, cream sails, brass compass pennant.
// Sloop: grey hull, one mast. Frigate: dark red, three masts, red sails.
export function drawShip(ctx, ship, cam, isEnemy) {
  const x = ship.x - cam.x, y = ship.y - cam.y;
  if (x < -90 || x > VIEW.width + 90 || y < -90 || y > VIEW.height + 90) return;
  ctx.save();
  ctx.translate(x, y);
  if (ship.sink > 0) {
    ctx.globalAlpha = Math.max(0, 1 - ship.sink / 1.6);
    ctx.rotate(ship.sink * 0.5);
    ctx.translate(0, ship.sink * 16);
  } else {
    ctx.rotate(ship.heading);
  }
  const frigate = ship.frigate;
  const len = frigate ? 84 : 66;
  const beam = frigate ? 22 : 18;
  // Wake.
  ctx.fillStyle = 'rgba(217,242,236,0.35)';
  ctx.beginPath();
  ctx.ellipse(-len * 0.62, 0, len * 0.34, beam * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull.
  ctx.fillStyle = isEnemy ? (frigate ? PALETTE.hullFrigate : PALETTE.hullEnemy) : PALETTE.hullPlayer;
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.28, -beam, -len * 0.34, -beam * 0.82);
  ctx.lineTo(-len / 2, -beam * 0.45);
  ctx.lineTo(-len / 2, beam * 0.45);
  ctx.quadraticCurveTo(-len * 0.34, beam * 0.82, len * 0.28, beam);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,6,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Gun stripe.
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-len * 0.3, -beam * 0.72); ctx.lineTo(len * 0.24, -beam * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-len * 0.3, beam * 0.72); ctx.lineTo(len * 0.24, beam * 0.5); ctx.stroke();
  // Masts and sails.
  const masts = frigate ? [-14, 2, 18] : (isEnemy ? [2] : [-8, 10]);
  const sailColor = isEnemy ? (frigate ? PALETTE.sailFrigate : PALETTE.sailEnemy) : PALETTE.sailCream;
  const halfBeam = beam * 0.92;
  for (const mx of masts) {
    ctx.strokeStyle = '#4a2f18';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(mx, -halfBeam - 3); ctx.lineTo(mx, halfBeam + 3); ctx.stroke();
    ctx.fillStyle = sailColor;
    const billow = 8 + Math.sin(performance.now() / 500 + mx) * 1.6;
    ctx.beginPath();
    ctx.moveTo(mx - 3, -halfBeam);
    ctx.quadraticCurveTo(mx + billow, 0, mx - 3, halfBeam);
    ctx.quadraticCurveTo(mx + billow * 0.35, 0, mx - 3, -halfBeam);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  // Pennant.
  ctx.fillStyle = isEnemy ? '#22222c' : PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(masts[masts.length - 1], -13);
  ctx.lineTo(masts[masts.length - 1] + 11, -10);
  ctx.lineTo(masts[masts.length - 1], -7);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Name + hull bar for enemies in sight.
  if (isEnemy && ship.sink <= 0) {
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(232,213,168,0.9)';
    ctx.fillText(`${ship.name}${ship.frigate ? ' (frigate)' : ''}`, x, y - 34);
    ctx.fillStyle = 'rgba(20,12,6,0.6)';
    ctx.fillRect(x - 22, y - 30, 44, 5);
    ctx.fillStyle = ship.hull / ship.hullMax > 0.35 ? '#7fc46a' : '#e0684e';
    ctx.fillRect(x - 22, y - 30, 44 * Math.max(0, ship.hull / ship.hullMax), 5);
  }
}

function drawAimArc(ctx, world, cam, ui) {
  if (ui.state !== 'play' || world.over) return;
  const p = world.player;
  const pts = aimArcPoints(p, p.aimSide, p.aimRange);
  ctx.save();
  ctx.strokeStyle = p.reload <= 0 ? 'rgba(242,182,61,0.85)' : 'rgba(232,213,168,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const x = pt.x - cam.x, y = pt.y - cam.y - pt.lift;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const end = pts[pts.length - 1];
  ctx.strokeStyle = 'rgba(242,182,61,0.9)';
  ctx.beginPath();
  ctx.ellipse(end.x - cam.x, end.y - cam.y, 15, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBalls(ctx, world, cam) {
  for (const b of world.balls) {
    const t = b.flown / b.range;
    const lift = Math.sin(t * Math.PI) * 30;
    const x = b.x - cam.x, y = b.y - cam.y;
    ctx.fillStyle = 'rgba(10,30,36,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y, 6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#191919';
    ctx.beginPath(); ctx.arc(x, y - lift, 4.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, world, cam) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world, cam) {
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

function drawChartFrame(ctx, world) {
  // Parchment border like the edge of a sea chart.
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, VIEW.width, VIEW.height);
  ctx.strokeStyle = PALETTE.parchmentDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, VIEW.width - 28, VIEW.height - 28);
  // Compass rose, top-left, with the wind arrow worked into it.
  const cx = 58, cy = 58;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(232,213,168,0.9)';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.4; ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? PALETTE.parchmentDark : PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 27, Math.sin(a) * 27);
    ctx.lineTo(Math.cos(a + 0.32) * 9, Math.sin(a + 0.32) * 9);
    ctx.lineTo(Math.cos(a - 0.32) * 9, Math.sin(a - 0.32) * 9);
    ctx.closePath(); ctx.fill();
  }
  ctx.rotate(world.windDir);
  ctx.fillStyle = '#b03030';
  ctx.beginPath();
  ctx.moveTo(21, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText('WIND', cx, cy + 46);
}

export function drawHud(ctx, world, ui) {
  if (ui.state === 'title') return;
  const p = world.player;
  // Top centre: the day's tally.
  ctx.fillStyle = 'rgba(232,213,168,0.92)';
  roundRect(ctx, VIEW.width / 2 - 215, 18, 430, 34, 8);
  ctx.fill();
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${world.days + 1}   ·   ${p.gold} doubloons   ·   ${world.sunk} sunk   ·   Notoriety ${world.notoriety}`, VIEW.width / 2, 41);

  // Right panel: crew & cargo, the trading half of the game.
  const px = VIEW.width - 232, py = 74;
  ctx.fillStyle = 'rgba(232,213,168,0.94)';
  roundRect(ctx, px, py, 204, 252, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('⚓ The Brass Compass', px + 14, py + 24);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Crew: ${p.crew} hands`, px + 14, py + 48);
  ctx.fillText(`Sails: ${['Furled', 'Half sail', 'Full sail'][p.sail]}`, px + 14, py + 68);
  ctx.fillText(`Speed: ${Math.round(p.speed)} kn`, px + 14, py + 88);
  // Hull bar.
  ctx.fillText('Hull', px + 14, py + 112);
  ctx.fillStyle = 'rgba(43,29,18,0.25)';
  ctx.fillRect(px + 52, py + 102, 138, 10);
  ctx.fillStyle = p.hull > 35 ? '#5d9c48' : '#b03030';
  ctx.fillRect(px + 52, py + 102, 138 * Math.max(0, p.hull / SHIP.hullMax), 10);
  // Cannons.
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Guns', px + 14, py + 134);
  ctx.fillStyle = 'rgba(43,29,18,0.25)';
  ctx.fillRect(px + 52, py + 124, 138, 10);
  ctx.fillStyle = '#b07a2a';
  ctx.fillRect(px + 52, py + 124, 138 * (1 - Math.min(1, p.reload / SHIP.reloadSeconds)), 10);
  // Cargo hold.
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(`Cargo hold (${p.cargo.length}/${ECONOMY.holdMax})`, px + 14, py + 158);
  ctx.font = '12px Georgia, serif';
  const counts = {};
  for (const id of p.cargo) counts[id] = (counts[id] || 0) + 1;
  let row = 0;
  for (const kind of ECONOMY.cargoKinds) {
    if (!counts[kind.id]) continue;
    ctx.fillStyle = kind.color;
    ctx.fillRect(px + 14, py + 168 + row * 17, 10, 10);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${kind.name} × ${counts[kind.id]} — ${kind.price}⟡`, px + 30, py + 178 + row * 17);
    row += 1;
  }
  if (row === 0) {
    ctx.fillStyle = 'rgba(43,29,18,0.6)';
    ctx.fillText('Empty. Sink ships, lift chests.', px + 14, py + 178);
  }
  const holdValue = p.cargo.reduce((s, id) => s + ECONOMY.cargoKinds.find((k) => k.id === id).price, 0);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(`Hold worth ${holdValue}⟡ at any port`, px + 14, py + 244);

  // Transient note + controls footer.
  if (ui.note && ui.noteUntil > performance.now()) {
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3cf';
    ctx.fillText(ui.note, VIEW.width / 2, 84);
  }
  ctx.font = '12.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(232,213,168,0.85)';
  const footer = p.docked
    ? `Docked at ${p.docked.port.name} — press T to sell cargo, mend the hull and hire crew`
    : 'A/D or ←/→ helm · W/S sails · mouse aims the broadside · click or Space fires · T trades in port';
  ctx.fillText(footer, VIEW.width / 2, VIEW.height - 22);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTitle(ctx, world) {
  drawScene(ctx, world, { state: 'title', note: '', noteUntil: 0 });
  ctx.fillStyle = 'rgba(10,26,34,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('BRASS COMPASS', VIEW.width / 2, 240);
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('~ Skull & Sail ~', VIEW.width / 2, 288);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#e8f4ee';
  ctx.fillText('Ride the shifting wind, trade cargo against speed and guns,', VIEW.width / 2, 348);
  ctx.fillText('and send every sail that hunts you to the bottom.', VIEW.width / 2, 374);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillText('Click or press Enter to set sail', VIEW.width / 2, 440);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(232,213,168,0.85)';
  ctx.fillText('A/D helm · W/S sails · mouse aims · click fires · T trades in port', VIEW.width / 2, 472);
}

export function drawGameOver(ctx, world, ui) {
  drawScene(ctx, world, { state: 'over', note: '', noteUntil: 0 });
  ctx.fillStyle = 'rgba(16,8,6,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2, cy = VIEW.height / 2;
  ctx.fillStyle = 'rgba(232,213,168,0.97)';
  roundRect(ctx, cx - 240, cy - 170, 480, 340, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7c1f1f';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('DOWN TO THE DEEP', cx, cy - 104);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('The Brass Compass breaks up beneath you.', cx, cy - 70);
  ctx.font = 'bold 19px Georgia, serif';
  const rows = [
    `Days at sea: ${world.days + 1}`,
    `Ships sent down: ${world.sunk}`,
    `Notoriety reached: ${world.notoriety}`,
    `Doubloons in the strongbox: ${world.player.gold}`,
    `Final score: ${ui.score}`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, cx, cy - 22 + i * 32));
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#7c1f1f';
  ctx.fillText('Press Enter to sail again', cx, cy + 148);
}
