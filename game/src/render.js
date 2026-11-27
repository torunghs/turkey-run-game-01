// All drawing: autumn sky that deepens toward sunset as the run goes
// on, parallax hills and trees, the farmyard, the turkey, the chasing
// farmer, the obstacles, the HUD and the title / pause / end screens.
import { ESCAPE_DISTANCE, FARMER, FIELD, FONT, PALETTE, PLAYER } from './config.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

export const TITLE_START = { x: 490, y: 516, w: 300, h: 66 };
export const END_RESTART = { x: 490, y: 548, w: 300, h: 66 };

function lerp(a, b, t) {
  return a + (b - a) * t;
}
function hexLerp(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}
/** Deterministic pseudo-random from an integer segment index. */
function hash(n) {
  const r = mulberry32(n * 2654435761 + 97);
  return r();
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

function drawSky(ctx, progress) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  g.addColorStop(0, hexLerp(PALETTE.skyTop[0], PALETTE.skyTop[3], progress));
  g.addColorStop(0.55, hexLerp(PALETTE.skyTop[1], PALETTE.skyTop[2], progress));
  g.addColorStop(1, hexLerp(PALETTE.skyBottom[0], PALETTE.skyBottom[3], progress));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Low autumn sun, sinking as the run goes on.
  const sunX = 1030;
  const sunY = lerp(120, 300, progress);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, scroll, time) {
  ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  for (let i = 0; i < 6; i += 1) {
    const baseX = i * 260 + 80;
    const x = ((baseX - scroll * 0.12 - time * 6) % (FIELD.width + 320) + FIELD.width + 320) % (FIELD.width + 320) - 160;
    const y = 60 + (i % 3) * 52;
    ctx.beginPath();
    ctx.ellipse(x, y, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42, y + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 44, y + 8, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, scroll, progress) {
  // Far ridge.
  ctx.fillStyle = hexLerp(PALETTE.hillFar, '#8a5a3c', progress * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 16) {
    const wx = x + scroll * 0.25;
    const y = FIELD.groundY - 150 - Math.sin(wx * 0.004) * 46 - Math.sin(wx * 0.0013 + 2) * 60;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // Near ridge with trees.
  ctx.fillStyle = hexLerp(PALETTE.hillNear, '#7a4a30', progress * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 16) {
    const wx = x + scroll * 0.5;
    const y = FIELD.groundY - 60 - Math.sin(wx * 0.006 + 1) * 26 - Math.sin(wx * 0.0021) * 30;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // Trees on the near ridge, one per 90px segment.
  const startSeg = Math.floor((scroll * 0.5) / 90);
  for (let s = startSeg; s < startSeg + 18; s += 1) {
    const wx = s * 90;
    const sx = wx - scroll * 0.5;
    if (sx < -80 || sx > FIELD.width + 80) continue;
    const y = FIELD.groundY - 60 - Math.sin(wx * 0.006 + 1) * 26 - Math.sin(wx * 0.0021) * 30;
    const size = 34 + hash(s) * 30;
    const leaf = PALETTE.leaf[Math.floor(hash(s + 500) * PALETTE.leaf.length)];
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(sx - 3, y - size * 0.45, 6, size * 0.45);
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(sx, y - size * 0.62, size * 0.42, 0, Math.PI * 2);
    ctx.arc(sx - size * 0.28, y - size * 0.42, size * 0.3, 0, Math.PI * 2);
    ctx.arc(sx + size * 0.28, y - size * 0.42, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx, scroll) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  // Dirt speckles and grass tufts, tied to world scroll.
  const startSeg = Math.floor(scroll / 46);
  for (let s = startSeg; s < startSeg + 32; s += 1) {
    const sx = s * 46 - scroll;
    if (sx < -20 || sx > FIELD.width + 20) continue;
    const r = hash(s);
    ctx.fillStyle = r > 0.5 ? PALETTE.grass : PALETTE.grassDry;
    const gy = FIELD.groundY + 16 + hash(s + 31) * 66;
    ctx.beginPath();
    ctx.moveTo(sx, gy);
    ctx.lineTo(sx + 4, gy - 9);
    ctx.lineTo(sx + 8, gy);
    ctx.fill();
    if (r > 0.72) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(sx + 20, FIELD.groundY + 40 + hash(s + 7) * 50, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Fence posts marching past, every 130px.
  const fStart = Math.floor(scroll / 130);
  ctx.fillStyle = PALETTE.fence;
  for (let s = fStart; s < fStart + 12; s += 1) {
    const sx = s * 130 - scroll;
    if (sx < -20 || sx > FIELD.width + 20) continue;
    ctx.fillRect(sx, FIELD.groundY - 52, 10, 52);
  }
  ctx.fillRect(0, FIELD.groundY - 44, FIELD.width, 7);
  ctx.fillRect(0, FIELD.groundY - 26, FIELD.width, 7);
}

function drawTurkey(ctx, state) {
  const runPhase = state.time * (state.speed / 34);
  const airborne = state.feetY < FIELD.groundY - 4;
  const sliding = state.sliding;
  const x = PLAYER.x;
  const feetY = state.feetY;
  const blink = state.invuln > 0 && Math.floor(state.time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  ctx.translate(x, feetY);
  const legSwing = airborne ? 0.5 : Math.sin(runPhase) * 0.7;
  // Legs.
  ctx.strokeStyle = PALETTE.turkeyLeg;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legY = sliding ? -8 : -26;
  ctx.beginPath();
  ctx.moveTo(-6, legY);
  ctx.lineTo(-6 + Math.sin(runPhase) * 14, 0);
  ctx.moveTo(10, legY);
  ctx.lineTo(10 + Math.sin(runPhase + Math.PI) * 14, 0);
  ctx.stroke();
  // Tail fan, fanned behind (left).
  const tailLift = airborne ? -0.5 : sliding ? 0.35 : -0.15;
  for (let i = 0; i < 5; i += 1) {
    const a = Math.PI + tailLift + (i - 2) * 0.34;
    const len = 52 - Math.abs(i - 2) * 7;
    ctx.save();
    ctx.translate(-26, -46);
    ctx.rotate(a - Math.PI);
    ctx.fillStyle = PALETTE.turkeyTail[i];
    ctx.beginPath();
    ctx.ellipse(-len / 2, 0, len / 2, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.arc(-len + 8, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  const bodySquash = sliding ? 0.62 : 1;
  ctx.save();
  ctx.translate(4, -44);
  ctx.scale(1, bodySquash);
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBelly;
  ctx.beginPath();
  ctx.ellipse(6, 10, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping.
  const flap = airborne ? -0.7 + Math.sin(state.time * 16) * 0.35 : Math.sin(runPhase * 2) * 0.12;
  ctx.save();
  ctx.translate(-4, -4);
  ctx.rotate(flap);
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-4, 0, 24, 13, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // Head + neck, beak, wattle, eye.
  const headY = sliding ? -58 : -78;
  const headX = 34;
  ctx.strokeStyle = PALETTE.turkeyHead;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(30, -58);
  ctx.quadraticCurveTo(36, -72, headX, headY);
  ctx.stroke();
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 26, headY + 3);
  ctx.lineTo(headX + 10, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(headX + 8, headY + 12, 5, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(headX + 5, headY - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, state) {
  const gap = Math.max(0, state.farmerGap);
  const w = 64;
  // Never fully off-screen: he lurks at the left edge until he closes in.
  const x = Math.max(-30, PLAYER.x - gap - w);
  const runPhase = state.time * 9;
  const feetY = FIELD.groundY;
  ctx.save();
  ctx.translate(x, feetY);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(34, 2, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(28, -46);
  ctx.lineTo(28 + Math.sin(runPhase) * 16, 0);
  ctx.moveTo(44, -46);
  ctx.lineTo(44 + Math.sin(runPhase + Math.PI) * 16, 0);
  ctx.stroke();
  // Body: overalls + shirt.
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, 18, -92, 36, 50, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, 16, -104, 40, 26, 8);
  ctx.fill();
  // Arm reaching forward, holding a pitchfork.
  const reach = 14 + Math.sin(runPhase) * 4;
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(48, -96);
  ctx.lineTo(48 + reach + 16, -84);
  ctx.stroke();
  ctx.strokeStyle = '#8a8f98';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(48 + reach + 10, -118);
  ctx.lineTo(48 + reach + 22, -58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(48 + reach + 10, -118);
  ctx.lineTo(48 + reach + 2, -132);
  ctx.moveTo(48 + reach + 10, -118);
  ctx.lineTo(48 + reach + 10, -134);
  ctx.moveTo(48 + reach + 10, -118);
  ctx.lineTo(48 + reach + 18, -132);
  ctx.stroke();
  // Head, beard, hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(36, -116, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerBeard;
  ctx.beginPath();
  ctx.arc(40, -106, 10, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(36, -128, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(24, -142, 24, 15);
  // Angry eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(44, -118, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // "HE'S COMING!" warning when the gap is small.
  if (gap < 130 && state.screen === 'play') {
    ctx.save();
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText('HE IS RIGHT BEHIND YOU!', FIELD.width / 2, 118 + Math.sin(state.time * 8) * 3);
    ctx.restore();
  }
}

function drawOven(ctx, o, time) {
  ctx.fillStyle = '#262932';
  roundRect(ctx, o.x - 6, o.y - 8, o.w + 12, o.h + 8, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.oven;
  roundRect(ctx, o.x, o.y, o.w, o.h, 8);
  ctx.fill();
  // Door window with fire glow.
  const flicker = 0.75 + Math.sin(time * 9 + o.x) * 0.25;
  ctx.fillStyle = PALETTE.ovenDoor;
  roundRect(ctx, o.x + 14, o.y + 26, o.w - 28, 52, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 122, 46, ${flicker})`;
  ctx.beginPath();
  ctx.moveTo(o.x + 22, o.y + 70);
  ctx.quadraticCurveTo(o.x + o.w / 2 - 14, o.y + 30, o.x + o.w / 2, o.y + 44);
  ctx.quadraticCurveTo(o.x + o.w / 2 + 14, o.y + 30, o.x + o.w - 22, o.y + 70);
  ctx.closePath();
  ctx.fill();
  // Top dials + handle.
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.arc(o.x + 24, o.y + 12, 5, 0, Math.PI * 2);
  ctx.arc(o.x + o.w - 24, o.y + 12, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#565d6b';
  ctx.fillRect(o.x + 10, o.y + 86, o.w - 20, 6);
  // Heat shimmer label.
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff9a5e';
  ctx.fillText('HOT!', o.x + o.w / 2, o.y + o.h - 6);
}

function drawKnife(ctx, o) {
  // A carving knife stabbed upright into the dirt, blade up.
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, o.x + 4, o.y + o.h - 26, o.w - 8, 26, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(o.x + 2, o.y + o.h - 24);
  ctx.lineTo(o.x + o.w / 2, o.y - 6);
  ctx.lineTo(o.x + o.w - 2, o.y + o.h - 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.moveTo(o.x + 8, o.y + o.h - 28);
  ctx.lineTo(o.x + o.w / 2 - 2, o.y + 8);
  ctx.lineTo(o.x + o.w / 2 + 2, o.y + 8);
  ctx.lineTo(o.x + 12, o.y + o.h - 28);
  ctx.closePath();
  ctx.fill();
}

function drawHay(ctx, o) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b89a3a';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 8, (o.h / 2 - 6) * Math.abs(i) * 0.6 + 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a6d1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(o.x + 6, o.y + 8);
  ctx.lineTo(o.x + o.w - 6, o.y + o.h - 8);
  ctx.moveTo(o.x + o.w - 6, o.y + 8);
  ctx.lineTo(o.x + 6, o.y + o.h - 8);
  ctx.stroke();
}

function drawFenceObstacle(ctx, o) {
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(o.x, o.y, 8, o.h);
  ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
  ctx.fillRect(o.x - 6, o.y + 12, o.w + 12, 8);
  ctx.fillRect(o.x - 6, o.y + 40, o.w + 12, 8);
  ctx.fillStyle = '#5a3a20';
  ctx.beginPath();
  ctx.moveTo(o.x, o.y);
  ctx.lineTo(o.x + 4, o.y - 10);
  ctx.lineTo(o.x + 8, o.y);
  ctx.moveTo(o.x + o.w - 8, o.y);
  ctx.lineTo(o.x + o.w - 4, o.y - 10);
  ctx.lineTo(o.x + o.w, o.y);
  ctx.fill();
}

function drawLine(ctx, o) {
  // A washing line strung between two poles, pots and a shirt hanging
  // from it at head height — the turkey must slide underneath.
  const topY = o.y;
  ctx.strokeStyle = '#5a3a20';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(o.x + 4, FIELD.groundY);
  ctx.lineTo(o.x + 4, topY);
  ctx.moveTo(o.x + o.w - 4, FIELD.groundY);
  ctx.lineTo(o.x + o.w - 4, topY);
  ctx.stroke();
  // Sagging rope.
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(o.x + 4, topY + 6);
  ctx.quadraticCurveTo(o.x + o.w / 2, topY + 22, o.x + o.w - 4, topY + 6);
  ctx.stroke();
  // A shirt and two pots hanging from the rope, clear of a sliding turkey.
  ctx.fillStyle = '#7fb5d9';
  ctx.fillRect(o.x + 16, topY + 12, 20, 26);
  ctx.fillStyle = '#c94f2e';
  ctx.beginPath();
  ctx.arc(o.x + o.w / 2, topY + 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a9a3a';
  ctx.beginPath();
  ctx.arc(o.x + o.w - 24, topY + 24, 8, 0, Math.PI * 2);
  ctx.fill();
  // Danger marker so the player reads it as an obstacle.
  ctx.fillStyle = '#ff5a4a';
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('SLIDE!', o.x + o.w / 2, topY - 8);
  ctx.textAlign = 'left';
}

function drawCorn(ctx, c, time) {
  const y = c.y + Math.sin(c.bob) * 4;
  const r = c.golden ? 17 : 14;
  ctx.save();
  ctx.translate(c.x + 14, y);
  if (c.golden) {
    ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 8 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = c.golden ? PALETTE.golden : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, r, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 70, 0, 0.35)';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 4, 0, 1.4, r - 4, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-6, r - 2);
  ctx.lineTo(0, r + 10);
  ctx.lineTo(6, r - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = p.kind === 'leaf' ? 0.9 : a;
    ctx.fillStyle = p.hue;
    if (p.kind === 'leaf' || p.kind === 'feather') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin ? state.time * p.spin : 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHud(ctx, state, opts) {
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  // Top panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 16, 14, 1248, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(`SCORE ${state.score}`, 34, 44);
  ctx.font = '16px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`BEST ${Math.max(state.best, state.score)}`, 34, 66);
  // Distance progress bar in the middle.
  const barX = 330;
  const barW = 560;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, barX, 30, barW, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#7fe07f';
  roundRect(ctx, barX, 30, Math.max(18, barW * progress), 18, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(`🌲 WOODS  ${Math.floor(state.distance)}m / ${ESCAPE_DISTANCE}m`, barX + barW / 2, 66);
  ctx.textAlign = 'left';
  // Lives hearts, drawn as shapes so they read in any font.
  for (let i = 0; i < 3; i += 1) {
    const hx = 952 + i * 34;
    const hy = 34;
    ctx.fillStyle = i < state.lives ? '#ff6b81' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 12, hy - 4, hx - 4, hy - 12, hx, hy - 4);
    ctx.bezierCurveTo(hx + 4, hy - 12, hx + 12, hy - 4, hx, hy + 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText(`LEVEL ${state.level}`, 1080, 40);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${Math.round(state.speed * 0.12)} km/h`, 1080, 62);
  // Farmer proximity meter, bottom left.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 16, FIELD.height - 56, 300, 40, 10);
  ctx.fill();
  const gapFrac = Math.max(0, Math.min(1, state.farmerGap / (FARMER.startGap + 40)));
  ctx.fillStyle = gapFrac < 0.35 ? PALETTE.danger : '#ffb347';
  roundRect(ctx, 120, FIELD.height - 44, Math.max(6, 176 * (1 - gapFrac)), 16, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px ' + FONT;
  ctx.fillText('FARMER', 28, FIELD.height - 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px ' + FONT;
  ctx.fillText(gapFrac < 0.35 ? 'TOO CLOSE!' : 'behind you', 120, FIELD.height - 18);
  // Controls hint, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,246,224,0.75)';
  ctx.font = '13px ' + FONT;
  ctx.fillText('SPACE jump ×2 · ↓ slide · P pause · M sound', FIELD.width - 18, FIELD.height - 22);
  ctx.textAlign = 'left';
  // Level-up / event banner.
  if (opts.banner && state.time < opts.bannerUntil) {
    ctx.save();
    ctx.font = 'bold 34px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(32,22,12,0.75)';
    const w = ctx.measureText(opts.banner).width + 48;
    roundRect(ctx, FIELD.width / 2 - w / 2, 96, w, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.fillText(opts.banner, FIELD.width / 2, 132);
    ctx.restore();
  }
}

function drawButton(ctx, rect, label, pulse) {
  const s = pulse ? 1 + Math.sin(Date.now() / 280) * 0.02 : 1;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.scale(s, s);
  ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2));
  ctx.fillStyle = '#e8a33c';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#3a2205';
  ctx.font = 'bold 26px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 42);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(40, 20, 8, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 84px ' + FONT;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillText('TURKEY RUN', FIELD.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText('— The Great Thanksgiving Escape —', FIELD.width / 2, 216);
  ctx.font = '20px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The farmer is coming for dinner. Outrun him 1,500 m to the woods!', FIELD.width / 2, 258);
  ctx.fillText('Jump the ovens and carving knives · Slide under washing lines · Grab the corn', FIELD.width / 2, 288);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 19px ' + FONT;
  ctx.fillText('SPACE / CLICK — jump (twice for a double jump)      ↓ — slide', FIELD.width / 2, 330);
  ctx.fillText('Every stumble lets the farmer closer. Corn pushes him back.', FIELD.width / 2, 358);
  if (state.best > 0) {
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(`BEST SCORE: ${state.best}`, FIELD.width / 2, 402);
  }
  drawButton(ctx, TITLE_START, '▶  START RUNNING', true);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = 'rgba(255,246,224,0.8)';
  ctx.fillText('A free turkey. No dinner tables were harmed.', FIELD.width / 2, 622);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 56px ' + FONT;
  ctx.fillText('PAUSED', FIELD.width / 2, 330);
  ctx.font = '20px ' + FONT;
  ctx.fillText('Press P to keep running — the farmer is waiting.', FIELD.width / 2, 372);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, escaped) {
  ctx.fillStyle = escaped ? 'rgba(20, 60, 20, 0.55)' : 'rgba(60, 10, 6, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#a5f2a5' : '#ffb3a0';
  ctx.font = 'bold 72px ' + FONT;
  ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(
    escaped
      ? 'You made it to the woods — no Thanksgiving dinner for you!'
      : 'The farmer got you… dinner is served. Better luck next run!',
    FIELD.width / 2,
    248,
  );
  ctx.font = 'bold 34px ' + FONT;
  ctx.fillStyle = '#ffe066';
  ctx.fillText(`SCORE ${state.score}   ·   DISTANCE ${Math.floor(state.distance)} m`, FIELD.width / 2, 316);
  ctx.font = '20px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Best score: ${Math.max(state.best, state.score)}`, FIELD.width / 2, 352);
  ctx.fillText('Press R or click below to run again', FIELD.width / 2, 384);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px ' + FONT;
  ctx.fillText(escaped ? 'Free at last — Happy Thanksgiving!' : 'The oven was already hot…', FIELD.width / 2, 500);
  drawButton(ctx, END_RESTART, '↻  RUN AGAIN', true);
  ctx.textAlign = 'left';
}

/** Draw one frame. `opts.banner` is a transient centre message. */
export function draw(ctx, state, opts = {}) {
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  const scroll = state.distance * 50;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, progress);
  drawClouds(ctx, scroll, state.time);
  drawHills(ctx, scroll, progress);
  drawGround(ctx, scroll);
  // World objects, only when there is a run to show.
  if (state.screen !== 'title') {
    for (const c of state.corns) {
      if (!c.taken) drawCorn(ctx, c, state.time);
    }
    for (const o of state.obstacles) {
      if (o.kind === 'oven') drawOven(ctx, o, state.time);
      else if (o.kind === 'knife') drawKnife(ctx, o);
      else if (o.kind === 'hay') drawHay(ctx, o);
      else if (o.kind === 'line') drawLine(ctx, o);
      else drawFenceObstacle(ctx, o);
    }
    drawFarmer(ctx, state);
    drawTurkey(ctx, state);
    drawParticles(ctx, state);
  } else {
    // Title screen: a turkey idling on the grass with the farmer lurking.
    const idle = { ...state, feetY: FIELD.groundY, time: state.time };
    drawTurkey(ctx, idle);
    drawFarmer(ctx, { ...state, farmerGap: 420 });
    drawParticles(ctx, state);
  }
  if (state.screen !== 'title') drawHud(ctx, state, opts);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx);
  if (state.screen === 'caught') drawEnd(ctx, state, false);
  if (state.screen === 'escaped') drawEnd(ctx, state, true);
}
