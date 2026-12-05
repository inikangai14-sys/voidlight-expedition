// VOIDLIGHT EXPEDITION — main loop: phases, score, discovery log,
// win/lose, and the deterministic screenshot states (?shot=start|play|scan|end).
// The game runs from static files only; no network request is ever made.

import { VIEW_W, VIEW_H, SHIP, SCORE, RESOURCE_LABELS } from './config.js';
import { buildWorld, stepWorld, dockedAtStation } from './world.js';
import { createShip, stepShip, surveyedCount, totalCargo } from './ship.js';
import { createInput } from './input.js';
import { drawFrame, cameraFor } from './render.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const input = createInput(canvas);
const audio = createAudio();
const world = buildWorld(seed);
let ship = createShip();

const game = {
  world, ship,
  phase: 'title',
  score: 0,
  time: 0,
  log: [],
  endReason: null,
  shot: shotName,
};

function addLog(text, tone = 'info') {
  game.log.push({ text, tone });
  if (game.log.length > 40) game.log.shift();
}

function openingLog() {
  addLog('SOL 001 — Kestrel launched from Lantern Station.');
  addLog('Mission: chart all 6 worlds of the Veil Reach.');
  addLog('Tip: hold E near a world to survey it.');
}

// Turn stepShip events into log lines, sounds and score.
function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'surveyed') {
      game.score += ev.score;
      addLog(`✓ ${ev.world.name} charted! +${ev.world.surveyYield} ${RESOURCE_LABELS[ev.world.resource]} banked.`, 'good');
      addLog(`  ${ev.world.blurb}`, 'info');
      audio.surveyed();
    } else if (ev.type === 'mined') {
      game.score += ev.score;
      addLog(`⛏ Mined +${ev.world.mineYield} ${RESOURCE_LABELS[ev.world.resource]} at ${ev.world.name}.`, 'good');
      audio.mined();
    } else if (ev.type === 'hit') {
      addLog(`! Hull struck by an asteroid (−${ev.damage}%).`, 'bad');
      audio.hit();
    } else if (ev.type === 'flare-hit') {
      addLog('! Solar flare is burning the hull!', 'bad');
    } else if (ev.type === 'refueled') {
      addLog('Lantern Station: tanks full, hull patched.', 'good');
      audio.docked();
    } else if (ev.type === 'waypoint') {
      audio.blip();
    }
  }
}

function resetGame() {
  ship = createShip();
  game.ship = ship;
  game.score = 0;
  game.log = [];
  game.endReason = null;
  game.phase = 'title';
  openingLog();
}

// ---- deterministic screenshot states -------------------------------------
// ?shot=start|play|scan|end&seed=1 renders a fixed, readable moment of the
// game for screenshots. Gameplay is frozen in these states; the frame still
// renders through the same drawFrame as live play.
function applyShot(name) {
  game.phase = 'play';
  if (name === 'start') {
    game.phase = 'title';
    ship.x = world.station.x + 150;
    ship.y = world.station.y - 160; // lift the view so Zephyr sits below the title
    ship.angle = -Math.PI / 2;
    return;
  }
  if (name === 'play') {
    // Mid-expedition: three worlds charted, cargo aboard, ship cruising
    // past Zephyr with the log full of discoveries.
    ship.surveyed = { cinder: true, glace: true, hollow: true };
    ship.cargo = { ferrite: 18, ice: 12, biomass: 0, titanium: 10, helium: 0, xenocrystal: 0 };
    ship.x = 1900;
    ship.y = 1150;
    ship.vx = 120;
    ship.vy = -20;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.fuel = 62;
    ship.hull = 84;
    ship.thrusting = true;
    game.score = 3 * SCORE.perSurvey + 2 * SCORE.perMine;
    game.log = [
      { text: 'SOL 001 — Kestrel launched from Lantern Station.', tone: 'info' },
      { text: '✓ CINDER charted! +12 FERRITE banked.', tone: 'good' },
      { text: '  Basalt plains split by rivers of lava.', tone: 'info' },
      { text: '✓ GLACE charted! +12 WATER ICE banked.', tone: 'good' },
      { text: '⛏ Mined +6 FERRITE at CINDER.', tone: 'good' },
      { text: '✓ HOLLOW charted! +10 TITANIUM banked.', tone: 'good' },
      { text: '  A mined-out rock with a hollow heart.', tone: 'info' },
      { text: 'Next: ZEPHYR — hold E in orbit to survey.', tone: 'info' },
    ];
    return;
  }
  if (name === 'scan') {
    // The survey moment: ship in Cinder's ring, progress bar mid-sweep.
    ship.surveyed = { glace: true };
    ship.cargo = { ferrite: 0, ice: 12, biomass: 0, titanium: 0, helium: 0, xenocrystal: 0 };
    ship.x = 620 + 74 + 120;
    ship.y = 520 - 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.PI;
    ship.fuel = 78;
    ship.hull = 96;
    ship.surveyTarget = 'cinder';
    ship.surveyProgress = 0.58;
    game.score = SCORE.perSurvey;
    game.log = [
      { text: 'SOL 001 — Kestrel launched from Lantern Station.', tone: 'info' },
      { text: '✓ GLACE charted! +12 WATER ICE banked.', tone: 'good' },
      { text: '  A frozen ocean under a thin sky.', tone: 'info' },
      { text: 'Approaching CINDER — survey beam locked.', tone: 'info' },
      { text: 'Surveying CINDER… hold E to keep the beam on.', tone: 'info' },
    ];
    return;
  }
  if (name === 'end') {
    // Mission complete: all six charted, ship home at the station.
    ship.surveyed = { cinder: true, glace: true, verdance: true, hollow: true, zephyr: true, umbra: true };
    ship.cargo = { ferrite: 24, ice: 18, biomass: 18, titanium: 15, helium: 18, xenocrystal: 21 };
    ship.x = world.station.x + 150;
    ship.y = world.station.y + 40;
    ship.fuel = 88;
    ship.hull = 92;
    game.score = 6 * SCORE.perSurvey + 5 * SCORE.perMine + SCORE.finishBonus;
    game.phase = 'won';
    game.log = [
      { text: '✓ CINDER charted! +12 FERRITE banked.', tone: 'good' },
      { text: '✓ GLACE charted! +12 WATER ICE banked.', tone: 'good' },
      { text: '✓ VERDANCE charted! +12 BIOMASS banked.', tone: 'good' },
      { text: '✓ HOLLOW charted! +10 TITANIUM banked.', tone: 'good' },
      { text: '✓ ZEPHYR charted! +12 HELIUM-3 banked.', tone: 'good' },
      { text: '✓ UMBRA charted! +14 XENOCRYSTAL banked.', tone: 'good' },
      { text: 'All 6 worlds charted — returning to Lantern.', tone: 'good' },
      { text: '★ EXPEDITION COMPLETE — the Veil Reach is mapped.', tone: 'good' },
    ];
    return;
  }
}

// ---- live loop ------------------------------------------------------------
let last = performance.now();
let surveyTickAt = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (!shotName) {
    game.time += dt;
    audio.setMuted(input.muted);

    if (game.phase === 'title' && input.started) {
      game.phase = 'play';
      audio.unlock();
      audio.blip();
    } else if (game.phase === 'play') {
      if (input.paused) {
        game.phase = 'paused';
      } else {
        // Mouse click sets an autopilot waypoint (screen -> world coords).
        if (input.consumeClick()) {
          const cam = cameraFor(ship);
          ship.waypoint = {
            x: input.mouse.clickX + cam.x,
            y: input.mouse.clickY + cam.y,
          };
          audio.blip();
        }
        stepWorld(world, dt);
        const events = [];
        stepShip(ship, world, input, dt, events);
        handleEvents(events);

        // Survey tick sound while the beam is on.
        if (ship.surveyTarget !== null && game.time - surveyTickAt > 0.45) {
          surveyTickAt = game.time;
          audio.surveyTick();
        }

        // Win: all six charted and docked home.
        if (surveyedCount(ship) === 6 && dockedAtStation(world, ship.x, ship.y)) {
          game.phase = 'won';
          game.score += SCORE.finishBonus;
          addLog('★ EXPEDITION COMPLETE — the Veil Reach is mapped.', 'good');
          audio.fanfare();
        } else if (ship.hull <= 0) {
          game.phase = 'over';
          game.endReason = 'destroyed';
          addLog('! Kestrel lost. Expedition over.', 'bad');
          audio.alarm();
        } else if (ship.stranded) {
          game.phase = 'over';
          game.endReason = 'stranded';
          addLog('! Out of fuel, adrift. Rescue beacon lit.', 'bad');
          audio.alarm();
        }
      }
    } else if (game.phase === 'paused') {
      if (!input.paused) game.phase = 'play';
      if (input.consumeRestart()) resetGame();
    } else if (game.phase === 'over' || game.phase === 'won') {
      if (input.consumeRestart()) resetGame();
    }
  }

  drawFrame(ctx, game);
  requestAnimationFrame(frame);
}

openingLog();
if (shotName) {
  applyShot(shotName);
  game.time = 12; // fixed star twinkle for a stable screenshot
}
requestAnimationFrame(frame);

// Debug / automation hook: playtest scripts read live state through this.
window.__voidlight = game;
