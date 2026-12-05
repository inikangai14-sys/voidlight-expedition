// VOIDLIGHT EXPEDITION — the survey ship: thrust physics, autopilot,
// surveying, mining, docking, damage and fuel. Pure logic, no drawing.

import { SHIP, SCORE, WORLD_W, WORLD_H, STATION } from './config.js';
import { worldInRange, dockedAtStation, asteroidHit, insideFlare } from './world.js';

export function createShip() {
  return {
    x: STATION.x + 150, y: STATION.y + 40,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.startFuel, hull: SHIP.startHull,
    cargo: { ferrite: 0, ice: 0, biomass: 0, titanium: 0, helium: 0, xenocrystal: 0 },
    surveyed: {}, // world id -> true once its survey is banked
    mined: {}, // world id -> times mined since survey
    surveyTarget: null, surveyProgress: 0,
    mineTarget: null, mineProgress: 0,
    waypoint: null, // {x, y} in world space, set by mouse click
    hitCooldown: 0,
    thrusting: false,
    stranded: false,
  };
}

// One physics step. `events` collects {type, ...} for the log and sounds.
// Returns nothing; the ship object is mutated in place.
export function stepShip(ship, world, input, dt, events) {
  const thrusting =
    input.keys.has('KeyW') || input.keys.has('ArrowUp');
  const braking =
    input.keys.has('KeyS') || input.keys.has('ArrowDown');
  const left = input.keys.has('KeyA') || input.keys.has('ArrowLeft');
  const right = input.keys.has('KeyD') || input.keys.has('ArrowRight');

  ship.thrusting = false;

  // Manual thrust: W forward along facing, A/D strafe-turn the nose,
  // S brakes. Fuel only burns while thrusting.
  if (ship.fuel > 0) {
    let ax = 0;
    let ay = 0;
    if (thrusting) {
      ax += Math.cos(ship.angle) * SHIP.thrust;
      ay += Math.sin(ship.angle) * SHIP.thrust;
      ship.thrusting = true;
    }
    if (left) ship.angle -= 2.6 * dt;
    if (right) ship.angle += 2.6 * dt;
    if (braking) {
      ship.vx *= Math.max(0, 1 - 2.2 * dt);
      ship.vy *= Math.max(0, 1 - 2.2 * dt);
    }
    if (ax !== 0 || ay !== 0) {
      ship.vx += ax * dt;
      ship.vy += ay * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    }
  }

  // Autopilot: a mouse click sets a waypoint; the ship steers itself there
  // until the player thrusts by hand or the waypoint is reached.
  if (ship.waypoint) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26 || thrusting || left || right) {
      if (dist < 26) events.push({ type: 'waypoint' });
      ship.waypoint = null;
    } else {
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
      if (Math.abs(diff) < 0.5 && ship.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * SHIP.thrust * 0.55 * dt;
        ship.vy += Math.sin(ship.angle) * SHIP.thrust * 0.55 * dt;
        ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * 0.55 * dt);
        ship.thrusting = true;
      }
    }
  }

  // Drag and speed cap, then integrate and clamp to the sector.
  ship.vx *= Math.max(0, 1 - SHIP.drag * dt);
  ship.vy *= Math.max(0, 1 - SHIP.drag * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(WORLD_W - 24, ship.x));
  ship.y = Math.max(24, Math.min(WORLD_H - 24, ship.y));
  if (ship.x <= 24 || ship.x >= WORLD_W - 24) ship.vx = 0;
  if (ship.y <= 24 || ship.y >= WORLD_H - 24) ship.vy = 0;

  // Point the nose along the velocity when moving fast enough.
  if (speed > 40 && !ship.waypoint) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }

  ship.hitCooldown = Math.max(0, ship.hitCooldown - dt);

  // Asteroid strike.
  const rock = asteroidHit(world, ship.x, ship.y, SHIP.radius);
  if (rock && ship.hitCooldown <= 0) {
    ship.hull = Math.max(0, ship.hull - 9);
    ship.hitCooldown = 0.9;
    // Bounce off the rock.
    const d = Math.max(1, Math.hypot(ship.x - rock.x, ship.y - rock.y));
    ship.vx = ((ship.x - rock.x) / d) * 190;
    ship.vy = ((ship.y - rock.y) / d) * 190;
    events.push({ type: 'hit', damage: 9 });
  }

  // Solar flare band.
  if (insideFlare(world, ship.x)) {
    ship.hull = Math.max(0, ship.hull - 7 * dt);
    if (Math.random() < dt * 2) events.push({ type: 'flare-hit' });
  }

  // Docked: refuel and repair.
  const docked = dockedAtStation(world, ship.x, ship.y);
  if (docked) {
    const wasFuel = ship.fuel;
    ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + 34 * dt);
    ship.hull = Math.min(SHIP.maxHull, ship.hull + 22 * dt);
    if (wasFuel < SHIP.maxFuel && ship.fuel >= SHIP.maxFuel) {
      events.push({ type: 'refueled' });
    }
  }

  // Surveying: hold E inside a world's survey ring.
  const near = worldInRange(world, ship.x, ship.y, SHIP.surveyRange);
  const surveying = near && !ship.surveyed[near.id] && input.keys.has('KeyE');
  if (surveying) {
    if (ship.surveyTarget !== near.id) {
      ship.surveyTarget = near.id;
      ship.surveyProgress = 0;
    }
    ship.surveyProgress += dt / SHIP.surveySeconds;
    if (ship.surveyProgress >= 1) {
      ship.surveyed[near.id] = true;
      ship.cargo[near.resource] += near.surveyYield;
      ship.surveyTarget = null;
      ship.surveyProgress = 0;
      events.push({ type: 'surveyed', world: near, score: SCORE.perSurvey });
    }
  } else if (ship.surveyTarget !== null) {
    ship.surveyTarget = null;
    ship.surveyProgress = 0;
  }

  // Mining: hold Space in orbit of an already-surveyed world.
  const mining = near && ship.surveyed[near.id] && input.keys.has('Space');
  if (mining) {
    if (ship.mineTarget !== near.id) {
      ship.mineTarget = near.id;
      ship.mineProgress = 0;
    }
    ship.mineProgress += dt / SHIP.mineSeconds;
    if (ship.mineProgress >= 1) {
      ship.mined[near.id] = (ship.mined[near.id] || 0) + 1;
      ship.cargo[near.resource] += near.mineYield;
      ship.mineTarget = null;
      ship.mineProgress = 0;
      events.push({ type: 'mined', world: near, score: SCORE.perMine });
    }
  } else if (ship.mineTarget !== null) {
    ship.mineTarget = null;
    ship.mineProgress = 0;
  }

  // Out of fuel while adrift and far from the station: stranded.
  if (ship.fuel <= 0 && speed < 12 && !docked) {
    ship.stranded = true;
  }
}

export function surveyedCount(ship) {
  return Object.keys(ship.surveyed).length;
}

export function totalCargo(ship) {
  return Object.values(ship.cargo).reduce((a, b) => a + b, 0);
}
