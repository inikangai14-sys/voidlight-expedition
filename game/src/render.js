// VOIDLIGHT EXPEDITION — rendering: everything the player sees, drawn on
// one canvas. Space, worlds, station, asteroids, the ship, HUD (fuel, hull,
// cargo, score), discovery log, minimap, and the title / pause / end screens.
// All text is drawn large so a screenshot stays readable when shrunk.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SHIP, RESOURCE_LABELS, RESOURCE_SHORT, RESOURCE_COLORS, RESOURCES } from './config.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(8,12,24,0.82)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const inner = clamp(frac, 0, 1);
  if (inner > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x + 2, y + 2, (w - 4) * inner, h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

// Camera that follows the ship and never shows outside the sector.
export function cameraFor(ship) {
  const x = clamp(ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const y = clamp(ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  return { x, y };
}

function drawStars(ctx, world, cam, time) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 80, VIEW_W / 2, VIEW_H / 2, 900);
  grad.addColorStop(0, 'rgba(38,52,110,0.35)');
  grad.addColorStop(1, 'rgba(5,7,15,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of world.stars) {
    // Parallax: deeper layers scroll slower; wrap into the view.
    const parallax = 0.35 + s.layer * 0.22;
    const vx = (((s.x - cam.x * parallax) % VIEW_W) + VIEW_W) % VIEW_W;
    const vy = (((s.y - cam.y * parallax) % VIEW_H) + VIEW_H) % VIEW_H;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = tw * (0.45 + s.layer * 0.25);
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfeaff';
    ctx.fillRect(vx, vy, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, w, cam, time, ship, nearWorld) {
  const sx = w.x - cam.x;
  const sy = w.y - cam.y;
  if (sx < -220 || sx > VIEW_W + 220 || sy < -220 || sy > VIEW_H + 220) return;

  // Glow halo.
  const glow = ctx.createRadialGradient(sx, sy, w.radius * 0.7, sx, sy, w.radius * 2.1);
  glow.addColorStop(0, w.glow + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, w.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Ring for the gas giant moon.
  if (w.ring) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(w.ringTilt);
    ctx.strokeStyle = 'rgba(220,190,255,0.5)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, w.radius * 1.7, w.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Body.
  const body = ctx.createRadialGradient(
    sx - w.radius * 0.35, sy - w.radius * 0.4, w.radius * 0.1, sx, sy, w.radius,
  );
  body.addColorStop(0, w.color);
  body.addColorStop(1, w.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, w.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface spots.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const sp of w.spots) {
    const px = sx + Math.cos(sp.a) * sp.d * w.radius;
    const py = sy + Math.sin(sp.a) * sp.d * w.radius;
    ctx.beginPath();
    ctx.arc(px, py, sp.r * w.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Terminator shadow on the dark side.
  ctx.fillStyle = 'rgba(2,4,12,0.35)';
  ctx.beginPath();
  ctx.arc(sx + w.radius * 0.3, sy + w.radius * 0.25, w.radius * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, w.radius, 0, Math.PI * 2);
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Rim.
  ctx.strokeStyle = w.glow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, w.radius, 0, Math.PI * 2);
  ctx.stroke();

  // Survey ring while the ship is in range.
  if (nearWorld === w) {
    ctx.strokeStyle = 'rgba(255,214,90,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(sx, sy, w.radius + SHIP.surveyRange * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Name + resource tag.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 6;
  ctx.fillText(w.name, sx, sy - w.radius - 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = w.glow;
  ctx.fillText(`${w.kind}  ·  ${RESOURCE_LABELS[w.resource]}`, sx, sy - w.radius - 10);
  ctx.shadowBlur = 0;

  // Surveyed checkmark.
  if (w.surveyed) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#7dff9b';
    ctx.fillText('✓ CHARTED', sx, sy + w.radius + 22);
  }
}

function drawStation(ctx, world, cam, time) {
  const st = world.station;
  const sx = st.x - cam.x;
  const sy = st.y - cam.y;
  if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) return;

  ctx.strokeStyle = 'rgba(125,255,155,0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(sx, sy, st.dockRange, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rotating ring station.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = '#9fd8ff';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2a4a6b';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * st.radius, Math.sin(a) * st.radius, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Core.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(sx, sy, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b1526';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 5;
  ctx.fillText('LANTERN STATION', sx, sy - st.radius - 12);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#7dff9b';
  ctx.fillText('HOME  ·  DOCK TO REFUEL + REPAIR', sx, sy + st.radius + 20);
  ctx.shadowBlur = 0;
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#8d7f6a';
  ctx.strokeStyle = '#5d5344';
  for (const a of world.asteroids) {
    const sx = a.x - cam.x;
    const sy = a.y - cam.y;
    if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.rot);
    ctx.lineWidth = 2;
    ctx.beginPath();
    const points = 9;
    for (let i = 0; i <= points; i++) {
      const ang = (i / points) * Math.PI * 2;
      const rr = a.radius * (0.82 + 0.18 * Math.sin(ang * 3 + a.rot));
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (const c of a.craters) {
      ctx.beginPath();
      ctx.arc(c.dx * a.radius, c.dy * a.radius, c.r * a.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#8d7f6a';
  }
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);

  // Engine flame.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick - 10, 0);
    flame.addColorStop(0, '#ffe27a');
    flame.addColorStop(0.5, '#ff9a3d');
    flame.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flick - 10, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a survey dart with a bright canopy and twin wings.
  ctx.fillStyle = '#dfe9ff';
  ctx.strokeStyle = '#5f7fb8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-16, -5);
  ctx.lineTo(-16, 5);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37c8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5d5d';
  ctx.fillRect(-16, -3, 4, 6);
  ctx.restore();

  // Waypoint marker.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - cam.x;
    const wy = ship.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(125,255,155,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.moveTo(wx, wy - 14);
    ctx.lineTo(wx, wy + 14);
    ctx.stroke();
  }

  // Survey / mine progress ring around the ship.
  const prog = ship.surveyTarget !== null ? ship.surveyProgress
    : ship.mineTarget !== null ? ship.mineProgress : 0;
  if (prog > 0) {
    const label = ship.surveyTarget !== null ? 'SURVEYING' : 'MINING';
    ctx.strokeStyle = 'rgba(255,214,90,0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd65a';
    ctx.beginPath();
    ctx.arc(sx, sy, 30, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd65a';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(`${label} ${Math.round(prog * 100)}%`, sx, sy - 40);
    ctx.shadowBlur = 0;
  }
}

function drawFlare(ctx, world, cam, time) {
  const f = world.flare;
  if (f.state === 'calm') return;
  const bx = f.bandX - cam.x;
  const active = f.state === 'active';
  const alpha = active ? 0.28 + 0.08 * Math.sin(time * 6) : 0.12;
  const grad = ctx.createLinearGradient(bx - 170, 0, bx + 170, 0);
  grad.addColorStop(0, 'rgba(255,120,40,0)');
  grad.addColorStop(0.5, `rgba(255,120,40,${alpha})`);
  grad.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(bx - 170, 0, 340, VIEW_H);
  ctx.strokeStyle = active ? 'rgba(255,160,60,0.8)' : 'rgba(255,160,60,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(bx - 170, 0);
  ctx.lineTo(bx - 170, VIEW_H);
  ctx.moveTo(bx + 170, 0);
  ctx.lineTo(bx + 170, VIEW_H);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHud(ctx, game) {
  const { ship, score } = game;
  // Top bar.
  ctx.fillStyle = 'rgba(5,9,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW_W, 64.5);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('VOIDLIGHT', 16, 28);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#8fb4ff';
  ctx.fillText('EXPEDITION  ·  THE VEIL REACH', 16, 46);

  bar(ctx, 250, 14, 210, 18, ship.fuel / 100, ship.fuel < 25 ? '#ff5d5d' : '#37c8ff', 'FUEL', `${Math.round(ship.fuel)}%`);
  bar(ctx, 250, 38, 210, 18, ship.hull / 100, ship.hull < 30 ? '#ff5d5d' : '#7dff9b', 'HULL', `${Math.round(ship.hull)}%`);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${score}`, 486, 29);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd65a';
  const charted = Object.keys(ship.surveyed).length;
  ctx.fillText(`WORLDS CHARTED  ${charted} / 6`, 486, 50);

  // Cargo strip (top right): short labels so all six resources fit.
  let cx = 690;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#8fb4ff';
  ctx.fillText('CARGO', cx, 24);
  cx = 690;
  for (const key of RESOURCES) {
    const label = RESOURCE_SHORT[key];
    const n = ship.cargo[key];
    ctx.fillStyle = RESOURCE_COLORS[key];
    ctx.beginPath();
    ctx.arc(cx + 5, 42, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = n > 0 ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`${label} ${n}`, cx + 13, 46);
    cx += 13 + ctx.measureText(`${label} ${n}`).width + 12;
  }

  // Hint line under the bar.
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,232,255,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows fly  ·  click map to autopilot  ·  hold E near a world to SURVEY  ·  hold SPACE to MINE  ·  dock at Lantern Station to refuel', 16, 84);
}

function drawLog(ctx, game) {
  const x = VIEW_W - 322;
  const y = 96;
  const w = 306;
  const h = 218;
  ctx.fillStyle = 'rgba(5,9,20,0.78)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('▸ DISCOVERY LOG', x + 12, y + 20);
  ctx.strokeStyle = 'rgba(140,170,255,0.3)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 28);
  ctx.lineTo(x + w - 12, y + 28);
  ctx.stroke();

  ctx.font = '12.5px system-ui, sans-serif';
  const lines = game.log.slice(-7);
  lines.forEach((entry, i) => {
    const ly = y + 50 + i * 24;
    ctx.fillStyle = entry.tone === 'good' ? '#7dff9b' : entry.tone === 'bad' ? '#ff8a7a' : '#dfeaff';
    ctx.fillText(entry.text, x + 12, ly, w - 24);
  });
  if (lines.length === 0) {
    ctx.fillStyle = 'rgba(223,234,255,0.6)';
    ctx.fillText('No discoveries yet. Fly to a world', x + 12, y + 50);
    ctx.fillText('and hold E to survey it.', x + 12, y + 74);
  }
}

function drawMinimap(ctx, game, cam) {
  const mw = 210;
  const mh = 150;
  const x = 16;
  const y = VIEW_H - mh - 16;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  ctx.fillStyle = 'rgba(5,9,20,0.78)';
  roundRect(ctx, x, y, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,255,0.4)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, mw, mh, 8);
  ctx.stroke();
  ctx.fillStyle = '#8fb4ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 10, y + 16);

  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(x + cam.x * sx, y + 20 + cam.y * sy, VIEW_W * sx, (VIEW_H - 20) * sy);

  for (const w of game.world.worlds) {
    ctx.fillStyle = w.surveyed ? '#7dff9b' : w.color;
    ctx.beginPath();
    ctx.arc(x + w.x * sx, y + 20 + w.y * sy, w.surveyed ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(x + game.world.station.x * sx, y + 20 + game.world.station.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(x + game.ship.x * sx, y + 20 + game.ship.y * sy);
  ctx.rotate(game.ship.angle);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(5,9,20,0.85)';
  ctx.fillRect(0, 96, VIEW_W, 54);
  ctx.fillStyle = color;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, 122);
  ctx.fillStyle = '#dfeaff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(sub, VIEW_W / 2, 142);
  ctx.textAlign = 'left';
}

function overlay(ctx, title, lines, accent, footer) {
  ctx.fillStyle = 'rgba(3,5,12,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24;
  ctx.fillText(title, VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  let y = 262;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 32;
  }
  if (footer) {
    ctx.fillStyle = '#ffd65a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(footer, VIEW_W / 2, y + 26);
  }
  ctx.textAlign = 'left';
}

// Full frame. `game` carries world, ship, log, score, phase, time.
export function drawFrame(ctx, game) {
  const { world, ship, time } = game;
  const cam = cameraFor(ship);
  const nearWorld = game.phase === 'play'
    ? world.worlds.find((w) => {
        const d = Math.hypot(ship.x - w.x, ship.y - w.y) - w.radius;
        return d <= SHIP.surveyRange;
      }) || null
    : null;

  drawStars(ctx, world, cam, time);
  drawFlare(ctx, world, cam, time);
  for (const w of world.worlds) {
    w.surveyed = !!ship.surveyed[w.id];
    drawWorld(ctx, w, cam, time, ship, nearWorld);
  }
  drawStation(ctx, world, cam, time);
  drawAsteroids(ctx, world, cam);
  drawShip(ctx, ship, cam, time);
  drawHud(ctx, game);
  drawLog(ctx, game);
  drawMinimap(ctx, game, cam);

  if (world.flare.state === 'warn') {
    drawBanner(ctx, '⚠ SOLAR FLARE INBOUND', 'A charged band is sweeping the sector — steer clear of the glowing band', '#ffb347');
  } else if (world.flare.state === 'active') {
    drawBanner(ctx, '☀ SOLAR FLARE ACTIVE', 'Hull is burning inside the glowing band — get out!', '#ff7a4c');
  }

  // Context hint above the ship's target.
  if (game.phase === 'play' && nearWorld && !ship.surveyed[nearWorld.id]) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd65a';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(`HOLD  E  TO SURVEY ${nearWorld.name}`, VIEW_W / 2, VIEW_H - 24);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  } else if (game.phase === 'play' && nearWorld && ship.surveyed[nearWorld.id]) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dff9b';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(`HOLD  SPACE  TO MINE ${RESOURCE_LABELS[nearWorld.resource]}  ·  ${nearWorld.name} CHARTED ✓`, VIEW_W / 2, VIEW_H - 24);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }

  if (game.phase === 'title') {
    overlay(ctx, 'VOIDLIGHT', [
      'EXPEDITION  ·  THE VEIL REACH',
      '',
      'Pilot the survey ship Kestrel through six uncharted worlds.',
      'Survey each world, mine its resources, and bring the log home.',
      'Dodge asteroids. Outrun solar flares. Mind your fuel.',
      '',
      'WASD / arrows — fly      ·      Click — autopilot waypoint',
      'E — survey      ·      SPACE — mine      ·      P — pause',
    ], '#8fb4ff', 'PRESS  ENTER  OR  CLICK  TO  LAUNCH');
  } else if (game.phase === 'paused') {
    overlay(ctx, 'PAUSED', ['The expedition waits. Your ship holds position.', ''], '#ffd65a', 'PRESS  P  TO  RESUME');
  } else if (game.phase === 'over') {
    const reason = game.endReason === 'stranded'
      ? 'Out of fuel, adrift in the dark. The rescue beacon is lit.'
      : 'Hull integrity lost. Kestrel broke apart among the rocks.';
    overlay(ctx, 'EXPEDITION LOST', [
      reason,
      '',
      `Worlds charted: ${Object.keys(ship.surveyed).length} / 6    ·    Cargo hauled: ${Object.values(ship.cargo).reduce((a, b) => a + b, 0)} units`,
      `Final score: ${game.score}`,
    ], '#ff7a7a', 'PRESS  R  TO  FLY  AGAIN');
  } else if (game.phase === 'won') {
    overlay(ctx, 'EXPEDITION COMPLETE', [
      'All six worlds charted. The survey log is full — the Veil Reach is mapped.',
      '',
      `Cargo hauled home: ${Object.values(ship.cargo).reduce((a, b) => a + b, 0)} units    ·    Hull ${Math.round(ship.hull)}%    ·    Fuel ${Math.round(ship.fuel)}%`,
      `Final score: ${game.score}  (includes +${500} homecoming bonus)`,
    ], '#7dff9b', 'PRESS  R  TO  FLY  AGAIN');
  }
}
