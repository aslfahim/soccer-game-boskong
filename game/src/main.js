// Dead-Ball Duel — entry point: the loop, the phase machine, and the wiring
// between input, world, render and audio. The player shoots for the Comets
// and keeps goal against the Arrows; the AI shoots and keeps the other way.

import { VIEW, SHOT, STAMINA } from './config.js';
import {
  createMatch,
  takeKick,
  nextKick,
  planKick,
  zoneCenter,
  aiPickShot,
  aiPickAim,
  clockText,
} from './world.js';
import { createInput, activeGoalRect, activeSpot } from './input.js';
import { drawMatch } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const demoParam = params.get('demo') === '1';

let match = createMatch(Number(params.get('seed') ?? 3));
let staged = false;
if (shotParam) {
  match = stageShot(match, shotParam);
  staged = true;
}

const audio = createAudio();
const flightMs = SHOT.ballFlightMs;
let flightStart = 0;
let resultAt = 0;
let aiThinkAt = 0;
let lastFrame = performance.now();

const inputController = createInput(canvas, match, {
  onStart() {
    audio.unlock();
    audio.whistle();
    match.phase = 'aim';
    announce('Kick off. Crimson Comets to shoot first.');
  },
  onRestart() {
    match = createMatch(Date.now() % 100000);
    match.phase = 'aim';
    audio.whistle();
    announce('Rematch. Crimson Comets to shoot first.');
  },
  onNextKick() {
    nextKick(match);
    if (match.phase === 'aim' && match.kicker === 'away') startKeeperPhase();
    announce(nextKickAnnouncement());
  },
  onShoot() {
    audio.unlock();
    shootBall(match.kicker, match.aim, match.power, match.curve);
  },
  onDive(x, y) {
    playerDive(x, y);
  },
  onToggleMute() {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  },
});

function nextKickAnnouncement() {
  if (match.phase === 'fulltime') return 'Full time.';
  return match.kicker === 'home'
    ? `Round ${match.round}: Comets to shoot.`
    : `Round ${match.round}: Arrows to shoot. You are the keeper.`;
}

function announce(text) {
  statusEl.textContent = text;
}

/** Start a kick's flight: the ball, the keeper's dive, and the whistle. */
function shootBall(side, aim, power, curve) {
  const goal = activeGoalRect(match);
  const spot = activeSpot(match);
  match.ball = {
    fromX: spot.x,
    fromY: spot.y,
    toX: goal.x + aim.x * goal.w,
    toY: goal.y + aim.y * goal.h,
    curve,
    t: 0,
    power,
  };
  // Plan the kick now so the keeper's dive and the rules agree.
  const plan = planKick(match, side, aim, power, curve);
  const diveAt = zoneCenter(plan.diveZone);
  match.keeperX = diveAt.x;
  match.keeperY = diveAt.y;
  match.phase = 'flight';
  flightStart = performance.now();
  audio.kickThump(power);
  // Resolve the kick now (the rules), but show the flight first.
  match.pendingKick = { side, aim, power, curve, plan };
}

function resolveFlight() {
  const pending = match.pendingKick;
  if (!pending) return;
  match.pendingKick = null;
  const outcome = takeKick(match, pending.side, pending.aim, pending.power, pending.curve, pending.diveZone, pending.plan);
  match.bannerAt = performance.now();
  resultAt = performance.now();
  match.ball.t = 1;
  if (outcome.scored) audio.crowdCheer();
  else if (outcome.saved) audio.saveThud();
  else audio.crowdGroan();
  announce(
    outcome.scored
      ? `GOAL! ${match.goals.home} ${match.goals.away}.`
      : outcome.saved
        ? 'Saved by the keeper.'
        : 'Wide of the goal.',
  );
}

/** The Arrows' kick: the AI runs up, the player keeper must read it. */
function startKeeperPhase() {
  match.phase = 'keeper';
  match.keeperX = 0.5;
  match.keeperY = 0.5;
  aiThinkAt = performance.now() + 1400 + Math.random() * 900;
  announce('Arrows shooting. Move the keeper, click to dive.');
}

/** The player keeper dives where he stands; the AI shot is resolved. */
function playerDive(x, y) {
  if (match.phase !== 'keeper') return;
  const shot = aiPickShot(match);
  const goal = activeGoalRect(match);
  const spot = activeSpot(match);
  match.ball = {
    fromX: spot.x,
    fromY: spot.y,
    toX: goal.x + shot.aim.x * goal.w,
    toY: goal.y + shot.aim.y * goal.h,
    curve: shot.curve,
    t: 0,
    power: shot.power,
  };
  match.keeperX = x;
  match.keeperY = y;
  match.phase = 'flight';
  flightStart = performance.now();
  audio.kickThump(shot.power);
  // The player's dive covers the zone he stands in: store it for the save check.
  const diveZone =
    x < 0.42 ? (y < 0.5 ? 'top-left' : 'bottom-left')
    : x > 0.58 ? (y < 0.5 ? 'top-right' : 'bottom-right')
    : 'centre';
  const plan = planKick(match, 'away', shot.aim, shot.power, shot.curve, diveZone);
  match.pendingKick = { side: 'away', aim: shot.aim, power: shot.power, curve: shot.curve, diveZone, plan };
}

/** One frame: advance bars, the flight, the AI, and draw everything. */
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  inputController.applyKeys(dt);

  // Keep the keeper's drawn position in step with the input while the
  // player is choosing where to stand; once he dives, he stays put.
  if (match.phase === 'keeper') {
    match.keeperX = inputController.input.keeperX;
    match.keeperY = inputController.input.keeperY;
  }

  if (!staged) {
    if (match.phase === 'power') {
      match.power += match.powerDir * SHOT.powerSpeed * dt;
      if (match.power >= 1) { match.power = 1; match.powerDir = -1; }
      if (match.power <= SHOT.minPower) { match.power = SHOT.minPower; match.powerDir = 1; }
    }
    if (match.phase === 'curve') {
      match.curve += match.curveDir * 1.6 * dt;
      if (match.curve >= 1) { match.curve = 1; match.curveDir = -1; }
      if (match.curve <= -1) { match.curve = -1; match.curveDir = 1; }
    }
    if (match.phase === 'flight' && match.ball) {
      match.ball.t = Math.min(1, (now - flightStart) / flightMs);
      if (match.ball.t >= 1) resolveFlight();
    }
    if (match.phase === 'keeper' && now >= aiThinkAt) {
      // The AI shooter will not wait forever: if the player never dives,
      // the keeper stands still and the shot is resolved anyway.
      playerDive(match.keeperX, match.keeperY);
    }
    if (match.phase === 'result' && match.phase !== 'fulltime') {
      // Let the banner breathe, then wait for the click.
      if (now - resultAt > 2600 && demoParam) inputController.advance();
    }
    // Crowd energy fades back to a murmur.
    match.crowdEnergy = Math.max(0, match.crowdEnergy - dt * 0.25);
    // Demo mode: the game plays itself, for screenshots and testing.
    if (demoParam && match.phase === 'aim' && match.kicker === 'home') {
      const shot = aiPickShot(match);
      match.aim = shot.aim;
      match.power = shot.power;
      match.curve = shot.curve;
      shootBall('home', shot.aim, shot.power, shot.curve);
    }
    if (demoParam && match.phase === 'keeper') {
      const guess = aiPickAim(match);
      playerDive(guess.x, guess.y);
    }
    if (match.phase === 'title' && demoParam) {
      match.phase = 'aim';
    }
  }

  // The canvas is fixed at 1280x720; the page scales it with CSS.
  if (canvas.width !== VIEW.width) canvas.width = VIEW.width;
  if (canvas.height !== VIEW.height) canvas.height = VIEW.height;
  drawMatch(ctx, match, inputController.input, now);
  requestAnimationFrame(frame);
}

// Keep the page title honest about the clock and the score.
setInterval(() => {
  if (match.phase !== 'title') {
    document.title = `Dead-Ball Duel — ${match.goals.home}–${match.goals.away} — ${clockText(match)}`;
  }
}, 1000);

requestAnimationFrame(frame);
