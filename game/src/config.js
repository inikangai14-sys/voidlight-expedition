// VOIDLIGHT EXPEDITION — configuration: the Veil Reach star system.
// Every tunable number of the game lives here so balancing is one file.
// Original work for the make.fun space exploration bounty; no borrowed assets.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The explorable sector is bigger than one screen; the camera follows the ship.
export const WORLD_W = 3600;
export const WORLD_H = 2600;

export const SHIP = {
  radius: 14,
  thrust: 260, // px/s^2 while a thrust key is held
  maxSpeed: 330,
  drag: 0.55, // velocity damping per second
  turnRate: 0, // the ship always points along its velocity; mouse aims the survey beam
  startFuel: 100,
  maxFuel: 100,
  fuelBurn: 1.6, // fuel per second of thrust
  startHull: 100,
  maxHull: 100,
  surveyRange: 170, // px from a world's edge where surveying works
  surveySeconds: 4.5, // hold-to-survey time per world
  mineSeconds: 3.0, // hold-to-mine time on a surveyed world's rich node
  refuelRate: 34, // fuel per second while docked at Lantern Station
  repairRate: 22, // hull per second while docked
};

export const ASTEROIDS = {
  count: 46,
  minRadius: 9,
  maxRadius: 30,
  minSpeed: 6,
  maxSpeed: 26,
  hitDamage: 9,
  hitCooldownSeconds: 0.9,
};

// A solar flare sweeps the sector on a timer; flying through the lit band hurts.
export const FLARE = {
  firstAtSeconds: 75,
  everySeconds: 90,
  warnSeconds: 6,
  durationSeconds: 10,
  damagePerSecond: 7,
};

// The six worlds of the Veil Reach. Each has one signature resource.
// `surveyYield` is what a full survey banks; `mineYield` repeats while docked in orbit.
export const WORLDS = [
  {
    id: 'cinder', name: 'CINDER', kind: 'Volcanic world',
    x: 620, y: 520, radius: 74,
    color: '#e2592f', dark: '#7a2410', glow: '#ffb347',
    resource: 'ferrite', resourceLabel: 'FERRITE', surveyYield: 12, mineYield: 6,
    blurb: 'Basalt plains split by rivers of lava. Ferrite veins glow in the cracks.',
  },
  {
    id: 'glace', name: 'GLACE', kind: 'Ice world',
    x: 2950, y: 480, radius: 82,
    color: '#7fd4e8', dark: '#2b6d84', glow: '#d8f6ff',
    resource: 'ice', resourceLabel: 'WATER ICE', surveyYield: 12, mineYield: 6,
    blurb: 'A frozen ocean under a thin sky. Drill the ridges for clean water ice.',
  },
  {
    id: 'verdance', name: 'VERDANCE', kind: 'Jungle world',
    x: 2980, y: 2050, radius: 88,
    color: '#58b368', dark: '#1f5c2e', glow: '#b8f5c3',
    resource: 'biomass', resourceLabel: 'BIOMASS', surveyYield: 12, mineYield: 6,
    blurb: 'A greenhouse world. Spore forests carpet the equator; biomass is everywhere.',
  },
  {
    id: 'hollow', name: 'HOLLOW', kind: 'Hollow asteroid',
    x: 1150, y: 1420, radius: 58,
    color: '#b9a68f', dark: '#6b5b45', glow: '#ffe9c4',
    resource: 'titanium', resourceLabel: 'TITANIUM', surveyYield: 10, mineYield: 5,
    blurb: 'A mined-out rock with a hollow heart. Titanium struts still jut from the crust.',
  },
  {
    id: 'zephyr', name: 'ZEPHYR', kind: 'Gas giant moon',
    x: 2050, y: 1180, radius: 96,
    color: '#c99df0', dark: '#5f3a8c', glow: '#ecd9ff',
    resource: 'helium', resourceLabel: 'HELIUM-3', surveyYield: 12, mineYield: 6,
    blurb: 'A violet moon skimming a ringed giant. Scoop helium-3 from the high clouds.',
  },
  {
    id: 'umbra', name: 'UMBRA', kind: 'Rogue planet',
    x: 1830, y: 2260, radius: 66,
    color: '#5b6ee1', dark: '#232a5e', glow: '#aab6ff',
    resource: 'xenocrystal', resourceLabel: 'XENOCRYSTAL', surveyYield: 14, mineYield: 7,
    blurb: 'A dark wanderer lit only by its own crystal fields. Xenocrystals hum here.',
  },
];

// Lantern Station: home base. Dock (fly close) to refuel and repair.
export const STATION = { x: 1800, y: 1300, radius: 46, dockRange: 130 };

export const RESOURCES = ['ferrite', 'ice', 'biomass', 'titanium', 'helium', 'xenocrystal'];
export const RESOURCE_LABELS = {
  ferrite: 'FERRITE', ice: 'WATER ICE', biomass: 'BIOMASS',
  titanium: 'TITANIUM', helium: 'HELIUM-3', xenocrystal: 'XENOCRYSTAL',
};
// Short labels for the crowded top-bar cargo strip.
export const RESOURCE_SHORT = {
  ferrite: 'FERRITE', ice: 'ICE', biomass: 'BIOMASS',
  titanium: 'TITANIUM', helium: 'HE-3', xenocrystal: 'XENO',
};
export const RESOURCE_COLORS = {
  ferrite: '#ff8a4c', ice: '#7fd4e8', biomass: '#58b368',
  titanium: '#d8c9a8', helium: '#c99df0', xenocrystal: '#8fa2ff',
};

// Score: each surveyed world is worth points; finishing the expedition pays a bonus.
export const SCORE = { perSurvey: 150, perMine: 40, perLogBonus: 0, finishBonus: 500 };

export const KEYS = {
  thrust: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  survey: ['KeyE'],
  mine: ['Space'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter'],
};
