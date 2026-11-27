// The simulation: a turkey sprinting right across a farmyard while the
// farmer chases from the left. The turkey stays near x=300 and the world
// scrolls; distance is measured in metres. Obstacles are jumped over,
// corn is collected, and every stumble lets the farmer close the gap.
import { CORN, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, OBSTACLE, PLAYER, RUNNER, SCORE, STEP } from './config.js';
import { mulberry32, range, pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_LEVEL = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_OVER = EVENT_CAUGHT | EVENT_ESCAPED;

const OBSTACLE_DEFS = {
  oven: { w: 70, h: 92 },
  knife: { w: 26, h: 66 },
  hay: { w: 64, h: 50 },
  fence: { w: 18, h: 72 },
  // A washing line: the rope and pots hang at head height — slide under it.
  // Its solid box floats above the ground (yOff), so a sliding turkey clears.
  line: { w: 90, h: 50, yOff: 60 },
};
const OBSTACLE_KINDS = ['oven', 'knife', 'hay', 'fence', 'line'];

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    screen: 'title',
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    level: 1,
    speed: RUNNER.startSpeed,
    farmerGap: FARMER.startGap,
    feetY: FIELD.groundY,
    vy: 0,
    jumpsUsed: 0,
    sliding: false,
    invuln: 0,
    obstacles: [],
    corns: [],
    particles: [],
    obstacleTimer: 0.9,
    cornTimer: 1.6,
    dustTimer: 0,
    leafTimer: 0,
    best: 0,
    muted: false,
    endReason: null,
  };

  function reset(nextSeed = seed) {
    const keepBest = state.best;
    const keepMuted = state.muted;
    const fresh = createWorld(nextSeed);
    Object.assign(state, fresh.state);
    state.best = keepBest;
    state.muted = keepMuted;
    state.screen = 'title';
  }

  function playerBox() {
    const h = state.sliding ? PLAYER.slideHeight : PLAYER.height;
    return { x: PLAYER.x, y: state.feetY - h, w: PLAYER.width, h };
  }

  function spawnObstacle() {
    const level = state.level;
    const combo = rng() < Math.min(0.55, OBSTACLE.comboChance + OBSTACLE.comboPerLevel * (level - 1));
    const kind = pick(rng, OBSTACLE_KINDS);
    const def = OBSTACLE_DEFS[kind];
    const x = FIELD.width + 60;
    state.obstacles.push({ kind, x, w: def.w, h: def.h, y: FIELD.groundY - (def.yOff || 0) - def.h, scored: false });
    if (combo) {
      const kind2 = pick(rng, OBSTACLE_KINDS);
      const def2 = OBSTACLE_DEFS[kind2];
      const gap = range(rng, 300, 420);
      state.obstacles.push({ kind: kind2, x: x + def.w + gap, w: def2.w, h: def2.h, y: FIELD.groundY - (def2.yOff || 0) - def2.h, scored: false });
    }
  }

  function spawnCorn() {
    const golden = rng() < CORN.goldenChance;
    const baseY = FIELD.groundY - range(rng, 150, 230);
    const n = golden ? 1 : 4;
    for (let i = 0; i < n; i += 1) {
      const arc = n === 1 ? 0 : Math.sin((i / (n - 1)) * Math.PI) * -46;
      state.corns.push({
        x: FIELD.width + 60 + i * 52,
        y: baseY + arc,
        golden,
        taken: false,
        bob: rng() * Math.PI * 2,
      });
    }
  }

  function burstFeathers() {
    for (let i = 0; i < 14; i += 1) {
      state.particles.push({
        kind: 'feather',
        x: PLAYER.x + range(rng, 0, PLAYER.width),
        y: state.feetY - range(rng, 20, 70),
        vx: range(rng, -140, 60),
        vy: range(rng, -260, -40),
        life: range(rng, 0.5, 1.0),
        maxLife: 1.0,
        size: range(rng, 6, 12),
        hue: pick(rng, ['#a0522d', '#d2691e', '#e8a33c']),
      });
    }
  }

  function burstSparkle(x, y, golden) {
    for (let i = 0; i < (golden ? 12 : 6); i += 1) {
      state.particles.push({
        kind: 'spark',
        x,
        y,
        vx: range(rng, -60, 60),
        vy: range(rng, -120, -20),
        life: 0.45,
        maxLife: 0.45,
        size: range(rng, 3, 6),
        hue: golden ? '#ffe066' : '#f2c94c',
      });
    }
  }

  function step(dt, input) {
    let events = EVENT_NONE;
    state.time += dt;
    if (state.invuln > 0) state.invuln -= dt;

    // Ambient falling leaves, all through the run.
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      state.leafTimer = range(rng, 0.12, 0.4);
      state.particles.push({
        kind: 'leaf',
        x: range(rng, 0, FIELD.width),
        y: -12,
        vx: range(rng, -30, -8),
        vy: range(rng, 26, 60),
        life: range(rng, 6, 10),
        maxLife: 10,
        size: range(rng, 7, 13),
        hue: pick(rng, ['#d97b29', '#c94f2e', '#e8a33c', '#a83c22']),
        spin: range(rng, -2, 2),
      });
    }

    // --- Player vertical motion: jump, double jump, gravity ---
    if (input.jumpPressed && state.jumpsUsed < 2) {
      state.vy = state.jumpsUsed === 0 ? PLAYER.jumpVelocity : PLAYER.doubleJumpVelocity;
      state.jumpsUsed += 1;
      state.sliding = false;
    }
    state.vy += PLAYER.gravity * dt;
    state.feetY += state.vy * dt;
    if (state.feetY >= FIELD.groundY) {
      state.feetY = FIELD.groundY;
      state.vy = 0;
      state.jumpsUsed = 0;
    }
    state.sliding = input.slideHeld && state.feetY >= FIELD.groundY;

    // --- Forward motion ---
    const prevLevel = state.level;
    state.distance += (state.speed * dt) / RUNNER.pxPerMetre;
    state.score += (state.speed * dt) / RUNNER.pxPerMetre * SCORE.perMetre;
    state.level = Math.min(RUNNER.maxLevel, 1 + Math.floor(state.distance / RUNNER.metresPerLevel));
    state.speed = Math.min(RUNNER.maxSpeed, RUNNER.startSpeed + RUNNER.speedPerLevel * (state.level - 1));
    if (state.level > prevLevel) {
      state.score += SCORE.levelBonus;
      state.farmerGap = Math.min(FARMER.startGap + 40, state.farmerGap + FARMER.levelPushback);
      events |= EVENT_LEVEL;
    }

    // The farmer creeps closer the whole run.
    state.farmerGap -= FARMER.creepPerSecond * dt;

    // --- Spawning ---
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const interval = Math.max(
        OBSTACLE.minInterval,
        OBSTACLE.interval - OBSTACLE.intervalPerLevel * (state.level - 1),
      );
      state.obstacleTimer = interval * range(rng, 0.85, 1.25);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer = CORN.interval + range(rng, -CORN.intervalJitter, CORN.intervalJitter);
    }

    // --- Move world left ---
    const dx = state.speed * dt;
    for (const o of state.obstacles) o.x -= dx;
    for (const c of state.corns) {
      c.x -= dx;
      c.bob += dt * 4;
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80 && !o.dead);
    state.corns = state.corns.filter((c) => c.x > -60 && !c.taken);

    // --- Dust while running on the ground ---
    state.dustTimer -= dt;
    if (state.feetY >= FIELD.groundY && state.dustTimer <= 0) {
      state.dustTimer = 0.14;
      state.particles.push({
        kind: 'dust',
        x: PLAYER.x + 8,
        y: FIELD.groundY - 4,
        vx: range(rng, -90, -40),
        vy: range(rng, -40, -8),
        life: 0.5,
        maxLife: 0.5,
        size: range(rng, 5, 10),
        hue: '#c9a06a',
      });
    }

    // --- Collisions ---
    const box = playerBox();
    for (const o of state.obstacles) {
      const overlap =
        box.x + 14 < o.x + o.w && box.x + box.w - 10 > o.x && box.y + 8 < o.y + o.h && box.y + box.h > o.y + 6;
      if (overlap && state.invuln <= 0) {
        state.lives -= 1;
        state.farmerGap -= FARMER.hitClose;
        state.invuln = PLAYER.invulnerable;
        burstFeathers();
        events |= EVENT_HIT;
        // The turkey smashes straight through it, so it cannot hit twice.
        o.dead = true;
      }
      if (!o.scored && o.x + o.w < box.x) {
        o.scored = true;
        state.score += 5;
      }
    }
    for (const c of state.corns) {
      if (c.taken) continue;
      const cx = c.x + 14;
      const cy = c.y + Math.sin(c.bob) * 4;
      if (cx > box.x && cx < box.x + box.w && cy > box.y - 6 && cy < box.y + box.h + 6) {
        c.taken = true;
        state.score += c.golden ? CORN.goldenPoints : CORN.points;
        state.farmerGap = Math.min(FARMER.startGap + 40, state.farmerGap + FARMER.cornPushback);
        burstSparkle(cx, cy, c.golden);
        events |= c.golden ? EVENT_GOLDEN : EVENT_CORN;
      }
    }

    // --- Particles ---
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'feather') p.vy += 500 * dt;
      if (p.kind === 'leaf') p.x += Math.sin(state.time * 2 + p.size) * 12 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0 && p.y < FIELD.height + 30);

    // --- End conditions ---
    if (state.distance >= ESCAPE_DISTANCE) {
      state.screen = 'escaped';
      state.endReason = 'escaped';
      state.score = Math.floor(state.score);
      if (state.score > state.best) state.best = state.score;
      return EVENT_ESCAPED;
    }
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.screen = 'caught';
      state.endReason = state.lives <= 0 ? 'caught' : 'caught';
      state.score = Math.floor(state.score);
      if (state.score > state.best) state.best = state.score;
      return EVENT_CAUGHT;
    }
    state.score = Math.floor(state.score);
    return events;
  }

  return { state, reset, step, playerBox };
}
