// Screenshot scenes behind ?shot=cover|play|chase|end. Each one plays
// the real rules forward from a fresh world with a simple autopilot
// (jump when an obstacle is close, chase the corn), so every frame is
// what a real run looks like and the same seed always gives the same
// frame. The end scene builds an escaped finish directly: a full
// 1,500 m autopilot run would take minutes of simulated steps.
import { ESCAPE_DISTANCE, FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 6;
const PLAY_SECONDS = 21;
const CHASE_SECONDS = 34;

/**
 * The test pilot: jump early enough that one jump clears even a wide
 * oven (a jump carries ~300px at level-1 speed), and spend the double
 * jump when still over a tall obstacle on the way down.
 */
export function pilotInput(world) {
  const s = world.state;
  const boxX = PLAYER.x + PLAYER.width;
  let nearest = null;
  for (const o of s.obstacles) {
    // Only fully passed obstacles are ignored: one whose right edge is
    // still ahead of the turkey's collision box can still hit it.
    if (o.x + o.w < PLAYER.x + 4) continue;
    if (!nearest || o.x < nearest.x) nearest = o;
  }
  const input = { jumpPressed: false, jumpHeld: false, slideHeld: false, pausePressed: false, mutePressed: false, restartPressed: false, click: null };
  if (!nearest) return input;
  const dist = nearest.x - boxX;
  const onGround = s.feetY >= FIELD.groundY - 1;
  // A washing line hangs at head height: slide under it, never jump it.
  if (nearest.kind === 'line') {
    if (onGround && dist < 230) input.slideHeld = true;
    return input;
  }
  // Jump about 0.4 s before impact; the high jump clears even late.
  // The double jump is an emergency only: descending onto an obstacle.
  if (onGround && dist < 160) input.jumpPressed = true;
  else if (!onGround && s.jumpsUsed === 1 && s.vy > 150 && dist < 130) input.jumpPressed = true;
  return input;
}

function autopilot(world) {
  return pilotInput(world);
}

function runForward(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, pilot ? autopilot(world) : { jumpPressed: false, jumpHeld: false, slideHeld: false, pausePressed: false, mutePressed: false, restartPressed: false, click: null });
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show. Names: cover, play, chase, end.
 */
export function stageShot(name, world) {
  world.reset(1);
  if (name === 'play') {
    runForward(world, PLAY_SECONDS, true);
    world.state.screen = 'play';
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'chase') {
    runForward(world, CHASE_SECONDS, true);
    // Shove the farmer right up behind the turkey for the drama shot.
    world.state.farmerGap = 46;
    // Let a high double jump settle so the turkey is in frame, not in
    // the clouds: coast (no input) until it is near the ground.
    const empty = { jumpPressed: false, jumpHeld: false, slideHeld: false, pausePressed: false, mutePressed: false, restartPressed: false, click: null };
    for (let i = 0; i < 45 && world.state.feetY < FIELD.groundY - 150; i += 1) {
      if (world.step(STEP, empty) & EVENT_OVER) break;
    }
    world.state.screen = 'play';
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runForward(world, PLAY_SECONDS, true);
    world.state.distance = ESCAPE_DISTANCE;
    world.state.score = Math.max(world.state.score, 1840);
    world.state.best = world.state.score;
    world.state.level = 8;
    world.state.speed = 562;
    world.state.screen = 'escaped';
    world.state.endReason = 'escaped';
    return { screen: SCREEN_ESCAPED, best: world.state.score };
  }
  // cover: title screen over a living farmyard.
  for (let i = 0; i < COVER_SECONDS / STEP; i += 1) {
    world.state.time += STEP;
    world.state.leafTimer -= STEP;
  }
  world.state.screen = 'title';
  return { screen: SCREEN_TITLE, best: 1240 };
}

export function isShotScene(name) {
  return name === 'cover' || name === 'play' || name === 'chase' || name === 'end';
}
