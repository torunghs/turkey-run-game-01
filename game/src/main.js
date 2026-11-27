// Turkey Run — game loop and state machine.
// Title -> play -> paused / caught / escaped, with restart.
// `?shot=cover|play|chase|end&seed=N` stages one frozen scene for
// screenshots; `?auto=1` plays with the shots autopilot for testing.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_GOLDEN, EVENT_HIT, EVENT_LEVEL } from './world.js';
import { END_RESTART, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TITLE_START, draw } from './render.js';
import { isShotScene, pilotInput, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shotName = params.get('shot') || '';
const autoPlay = params.get('auto') === '1';

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(seed);
const { state } = world;

try {
  state.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
} catch (e) {
  state.best = 0;
}

let screen = SCREEN_TITLE;
let banner = '';
let bannerUntil = 0;
let lastTime = performance.now();
let acc = 0;
let shotReady = false;
let leafClock = 0;

window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message || event.error || 'error'));
});
// Live state for playtests (read-only view).
window.__turkey = {
  get screen() {
    return screen;
  },
  get score() {
    return state.score;
  },
  get distance() {
    return state.distance;
  },
  get lives() {
    return state.lives;
  },
  get level() {
    return state.level;
  },
  get farmerGap() {
    return state.farmerGap;
  },
  get best() {
    return state.best;
  },
};

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(state.best));
  } catch (e) {
    // Private mode: best score just does not persist.
  }
}

function setBanner(text, seconds = 2.2) {
  banner = text;
  bannerUntil = state.time + seconds;
}

function startRun() {
  world.reset(seed);
  state.best = window.__turkey.best;
  screen = SCREEN_PLAY;
  state.screen = SCREEN_PLAY;
  banner = '';
  audio.unlock();
  audio.gobble();
  audio.startMusic();
  setStatus('Running! Jump the ovens, grab the corn, outrun the farmer.');
}

function endRun(escaped) {
  screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
  state.screen = screen;
  audio.stopMusic();
  saveBest();
  if (escaped) {
    audio.escaped();
    setStatus(`Escaped! Final score ${state.score}. Press R to run again.`);
  } else {
    audio.caught();
    setStatus(`Caught! Score ${state.score}. Press R to run again.`);
  }
}

function setStatus(text) {
  statusEl.textContent = text;
}

function inside(point, rect) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function autoInput() {
  // Test autopilot shared with the staged screenshot scenes.
  return pilotInput(world);
}

function handleEvents(events) {
  if (events & EVENT_HIT) {
    audio.stumble();
    setBanner('OUCH! The farmer is closer!', 1.6);
  }
  if (events & EVENT_CORN) audio.corn();
  if (events & EVENT_GOLDEN) {
    audio.golden();
    setBanner('GOLDEN CORN! +50', 1.4);
  }
  if (events & EVENT_LEVEL) {
    audio.levelUp();
    setBanner(`LEVEL ${state.level} — faster!`, 2.0);
  }
  if (events & EVENT_CAUGHT) endRun(false);
  if (events & EVENT_ESCAPED) endRun(true);
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  const snap = input.snapshot();

  if (snap.mutePressed) {
    state.muted = audio.toggleMute();
    if (!state.muted && screen === SCREEN_PLAY) audio.startMusic();
  }

  if (isShotScene(shotName)) {
    // Frozen staged scene: draw once and report ready.
    draw(ctx, state, { banner, bannerUntil });
    if (!shotReady) {
      shotReady = true;
      window.__shotReady = true;
    }
    return;
  }

  if (screen === SCREEN_TITLE) {
    // Idle farmyard: clock and leaves only, the run has not started.
    state.time += dt;
    leafClock -= dt;
    if (leafClock <= 0) {
      leafClock = 0.25;
      state.particles.push({
        kind: 'leaf',
        x: 200 + Math.random() * 900,
        y: -12,
        vx: -20,
        vy: 40,
        life: 9,
        maxLife: 10,
        size: 9,
        hue: '#d97b29',
        spin: 1,
      });
    }
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0 && p.y < FIELD.height + 30);
    if (snap.jumpPressed || (snap.click && inside(snap.click, TITLE_START))) {
      startRun();
    }
  } else if (screen === SCREEN_PLAY) {
    if (snap.pausePressed) {
      screen = SCREEN_PAUSED;
      state.screen = SCREEN_PAUSED;
      audio.stopMusic();
      setStatus('Paused. Press P to keep running.');
    } else {
      const playInput = autoPlay ? autoInput() : snap;
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        const events = world.step(STEP, playInput);
        playInput.jumpPressed = false;
        acc -= STEP;
        guard += 1;
        handleEvents(events);
        if (screen !== SCREEN_PLAY) break;
      }
    }
  } else if (screen === SCREEN_PAUSED) {
    if (snap.pausePressed || snap.jumpPressed) {
      screen = SCREEN_PLAY;
      state.screen = SCREEN_PLAY;
      audio.startMusic();
      setStatus('Running!');
    }
  } else {
    // Caught / escaped: restart on R, Enter, Space or the button.
    if (snap.restartPressed || snap.jumpPressed || (snap.click && inside(snap.click, END_RESTART))) {
      startRun();
    }
  }

  draw(ctx, state, { banner, bannerUntil });
  requestAnimationFrame(frame);
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

if (isShotScene(shotName)) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  state.screen = staged.screen;
  state.best = staged.best;
  setStatus(`Screenshot scene: ${shotName}`);
  draw(ctx, state, { banner, bannerUntil });
  window.__shotReady = true;
} else {
  setStatus('Turkey Run: press Space or click Start to run from the farmer.');
  requestAnimationFrame(frame);
}
