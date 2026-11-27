// Turkey Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales
// it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** How far the turkey must run, in metres, to reach the woods and escape. */
export const ESCAPE_DISTANCE = 1500;

export const PLAYER = {
  x: 300,
  width: 86,
  height: 78,
  slideHeight: 46,
  jumpVelocity: -1200,
  doubleJumpVelocity: -1050,
  gravity: 2400,
  invulnerable: 1.6,
};

export const RUNNER = {
  startSpeed: 380,
  speedPerLevel: 26,
  maxSpeed: 760,
  /** Metres of running per level; speed and spawn pressure grow per level. */
  metresPerLevel: 200,
  maxLevel: 12,
  /** World pixels per metre of distance. */
  pxPerMetre: 50,
};

export const LIVES = 3;

export const FARMER = {
  /** Gap in pixels between farmer and turkey at the start of a run. */
  startGap: 300,
  /** Pixels the farmer closes on every stumble. */
  hitClose: 70,
  /** Pixels per second the farmer creeps closer on his own. */
  creepPerSecond: 2.6,
  /** Pixels the farmer falls back when the turkey grabs corn. */
  cornPushback: 7,
  /** Pixels the farmer falls back per level gained. */
  levelPushback: 26,
};

export const OBSTACLE = {
  /** Seconds between spawns at level 1; shrinks per level. */
  interval: 1.45,
  intervalPerLevel: 0.05,
  minInterval: 0.7,
  /** Chance a spawn is a two-obstacle combo (0..1), grows per level. */
  comboChance: 0.14,
  comboPerLevel: 0.04,
};

export const CORN = {
  points: 10,
  goldenPoints: 50,
  /** Chance a corn arc is golden. */
  goldenChance: 0.14,
  /** Seconds between corn arcs. */
  interval: 2.6,
  intervalJitter: 1.4,
};

export const SCORE = {
  perMetre: 1,
  levelBonus: 150,
};

export const PALETTE = {
  skyTop: ['#ffd98a', '#ffb36b', '#ff8f5e', '#e86a5e'],
  skyBottom: ['#fff3cf', '#ffe3a8', '#ffc98f', '#f2a06e'],
  sun: '#fff2b0',
  sunGlow: 'rgba(255, 214, 120, 0.55)',
  hillFar: '#c98a4b',
  hillNear: '#a86f3c',
  treeTrunk: '#6e4526',
  leaf: ['#d97b29', '#c94f2e', '#e8a33c', '#a83c22'],
  ground: '#8a5a2e',
  groundTop: '#b5773a',
  grass: '#7fae4e',
  grassDry: '#c9a44e',
  fence: '#7a5230',
  turkeyBody: '#8a5230',
  turkeyBelly: '#c98d5a',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3a1e', '#c96a2e'],
  turkeyHead: '#d9a06b',
  turkeyBeak: '#e8a33c',
  turkeyWattle: '#e5534b',
  turkeyLeg: '#e8a33c',
  farmerShirt: '#4a7ab5',
  farmerOveralls: '#3a5a8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c27a',
  farmerBeard: '#e8e0d0',
  oven: '#3a3f4a',
  ovenDoor: '#23262e',
  ovenFire: '#ff7a2e',
  knifeBlade: '#d7dce4',
  knifeHandle: '#4a2e1e',
  hay: '#e8c85a',
  corn: '#f2c94c',
  cornHusk: '#5a9a3a',
  golden: '#ffe066',
  panel: 'rgba(32, 22, 12, 0.72)',
  panelEdge: '#e8a33c',
  text: '#fff6e0',
  muted: '#f2d8a8',
  danger: '#ff5a4a',
  good: '#7fe07f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
