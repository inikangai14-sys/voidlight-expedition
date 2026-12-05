// VOIDLIGHT EXPEDITION — the world: starfield, worlds, station, asteroids, flare.
// Builds the sector from a seed and answers spatial questions for the loop:
// nearest world in range, asteroid collisions, docking, flare band position.

import { WORLDS, STATION, ASTEROIDS, FLARE, WORLD_W, WORLD_H } from './config.js';
import { makeRng, range, hashString } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);

  // Three parallax star layers, each star fixed in world space.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [150, 100, 60][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD_W, y: rng() * WORLD_H,
        layer, size: [1, 1.6, 2.4][layer],
        twinkle: rng() * Math.PI * 2,
        warm: rng() < 0.22,
      });
    }
  }

  // Drifting asteroids, kept clear of the station and of every world's orbit lane.
  const asteroids = [];
  let guard = 0;
  while (asteroids.length < ASTEROIDS.count && guard < 4000) {
    guard++;
    const x = range(rng, 80, WORLD_W - 80);
    const y = range(rng, 80, WORLD_H - 80);
    if (Math.hypot(x - STATION.x, y - STATION.y) < 320) continue;
    if (WORLDS.some((w) => Math.hypot(x - w.x, y - w.y) < w.radius + 190)) continue;
    const angle = rng() * Math.PI * 2;
    const speed = range(rng, ASTEROIDS.minSpeed, ASTEROIDS.maxSpeed);
    asteroids.push({
      x, y,
      radius: range(rng, ASTEROIDS.minRadius, ASTEROIDS.maxRadius),
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      spin: range(rng, -0.5, 0.5), rot: rng() * Math.PI * 2,
      craters: Array.from({ length: 4 }, () => ({
        dx: range(rng, -0.5, 0.5), dy: range(rng, -0.5, 0.5), r: range(rng, 0.12, 0.3),
      })),
    });
  }

  // Per-world surface decoration, seeded by the world's name so it never moves.
  const worlds = WORLDS.map((w) => {
    const wrng = makeRng(hashString(w.id) ^ seed);
    return {
      ...w,
      spots: Array.from({ length: 9 }, () => ({
        a: wrng() * Math.PI * 2, d: wrng() * 0.62, r: range(wrng, 0.08, 0.22),
      })),
      ring: w.id === 'zephyr', // the gas giant moon keeps a thin ring
      ringTilt: 0.42,
    };
  });

  return {
    seed, stars, asteroids, worlds,
    station: { ...STATION },
    flare: { nextAt: FLARE.firstAtSeconds, state: 'calm', bandX: WORLD_W * 0.5, t: 0 },
    time: 0,
  };
}

// Advance drifting bodies and the flare clock by dt seconds.
export function stepWorld(world, dt) {
  world.time += dt;
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < -40) a.x = WORLD_W + 40;
    if (a.x > WORLD_W + 40) a.x = -40;
    if (a.y < -40) a.y = WORLD_H + 40;
    if (a.y > WORLD_H + 40) a.y = -40;
  }
  const f = world.flare;
  f.t += dt;
  if (f.state === 'calm' && world.time >= f.nextAt) {
    f.state = 'warn';
    f.t = 0;
    f.bandX = 300 + Math.random() * (WORLD_W - 600);
  } else if (f.state === 'warn' && f.t >= FLARE.warnSeconds) {
    f.state = 'active';
    f.t = 0;
  } else if (f.state === 'active' && f.t >= FLARE.durationSeconds) {
    f.state = 'calm';
    f.t = 0;
    f.nextAt = world.time + FLARE.everySeconds;
  }
}

// Nearest world whose survey ring the ship is inside, or null.
export function worldInRange(world, x, y, rangePx) {
  let best = null;
  let bestD = Infinity;
  for (const w of world.worlds) {
    const d = Math.hypot(x - w.x, y - w.y) - w.radius;
    if (d <= rangePx && d < bestD) {
      best = w;
      bestD = d;
    }
  }
  return best;
}

// True while the ship sits in the dock ring of Lantern Station.
export function dockedAtStation(world, x, y) {
  return Math.hypot(x - world.station.x, y - world.station.y) <= world.station.dockRange;
}

// True while the ship is inside the flare band (only while it is active).
export function insideFlare(world, x) {
  const f = world.flare;
  if (f.state !== 'active') return false;
  return Math.abs(x - f.bandX) < 170;
}

// First asteroid overlapping the ship, or null.
export function asteroidHit(world, x, y, radius) {
  for (const a of world.asteroids) {
    if (Math.hypot(x - a.x, y - a.y) < a.radius + radius - 3) return a;
  }
  return null;
}
