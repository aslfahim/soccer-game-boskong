// Dead-Ball Duel — mouse and keyboard input. The shootout is played in
// three locks: aim the spot, lock the power, bend the curve; when the
// other side shoots, the player is the keeper and dives with the same keys.

import { PITCH, VIEW } from './config.js';

/** Build an input controller bound to the canvas and the match object. */
export function createInput(canvas, match, callbacks) {
  const input = {
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2, inside: false },
    keys: new Set(),
    keeperX: 0.5, // keeper position across the goal mouth, 0..1
    keeperY: 0.5,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  /** Where the mouse points inside the active goal mouth, as 0..1 aim. */
  function aimFromMouse(point) {
    const goal = activeGoalRect(match);
    const x = Math.min(1, Math.max(0, (point.x - goal.x) / goal.w));
    const y = Math.min(1, Math.max(0, (point.y - goal.y) / goal.h));
    return { x, y };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouse = { ...point, inside: true };
    if (match.phase === 'aim' && match.kicker === 'home') {
      match.aim = aimFromMouse(point);
    }
    if (match.phase === 'keeper' && match.kicker === 'away') {
      const goal = activeGoalRect(match);
      input.keeperX = Math.min(1, Math.max(0, (point.x - goal.x) / goal.w));
      input.keeperY = Math.min(1, Math.max(0, (point.y - goal.y) / goal.h));
    }
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    advance();
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keys.add(event.key);
    if (event.key === ' ' || event.key === 'Enter') advance();
    if (event.key.toLowerCase() === 'r') callbacks.onRestart();
    if (event.key.toLowerCase() === 'm') callbacks.onToggleMute();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key));

  /** One click / Space advances the current phase, like a real dead ball. */
  function advance() {
    if (match.phase === 'title') {
      callbacks.onStart();
      return;
    }
    if (match.phase === 'fulltime') {
      callbacks.onRestart();
      return;
    }
    if (match.phase === 'result') {
      callbacks.onNextKick();
      return;
    }
    if (match.phase === 'aim' && match.kicker === 'home') {
      match.phase = 'power';
      return;
    }
    if (match.phase === 'power') {
      match.phase = 'curve';
      return;
    }
    if (match.phase === 'curve') {
      callbacks.onShoot();
      return;
    }
    if (match.phase === 'keeper') {
      callbacks.onDive(input.keeperX, input.keeperY);
    }
  }

  /** Arrow keys nudge the aim crosshair or the keeper between locks. */
  function applyKeys(dt) {
    const step = 0.9 * dt;
    if (match.phase === 'aim' && match.kicker === 'home') {
      if (input.keys.has('ArrowLeft')) match.aim.x = Math.max(0, match.aim.x - step);
      if (input.keys.has('ArrowRight')) match.aim.x = Math.min(1, match.aim.x + step);
      if (input.keys.has('ArrowUp')) match.aim.y = Math.max(0, match.aim.y - step);
      if (input.keys.has('ArrowDown')) match.aim.y = Math.min(1, match.aim.y + step);
    }
    if (match.phase === 'keeper' && match.kicker === 'away') {
      if (input.keys.has('ArrowLeft')) input.keeperX = Math.max(0, input.keeperX - step);
      if (input.keys.has('ArrowRight')) input.keeperX = Math.min(1, input.keeperX + step);
      if (input.keys.has('ArrowUp')) input.keeperY = Math.max(0, input.keeperY - step);
      if (input.keys.has('ArrowDown')) input.keeperY = Math.min(1, input.keeperY + step);
    }
  }

  return { input, applyKeys, advance };
}

/** The goal mouth the current kick is aimed at, in canvas pixels. */
export function activeGoalRect(match) {
  const { top, bottom, left, right, goalWidth, goalHeight } = PITCH;
  const cy = (top + bottom) / 2;
  const y = cy - goalHeight / 2;
  // Home shoots at the right-hand goal; away shoots at the left-hand one.
  if (match.kicker === 'home') return { x: right - goalWidth - 8, y, w: goalWidth, h: goalHeight };
  return { x: left + 8, y, w: goalWidth, h: goalHeight };
}

/** Penalty spot for the current kick, in canvas pixels. */
export function activeSpot(match) {
  const { top, bottom, left, right, spotFromGoal } = PITCH;
  const cy = (top + bottom) / 2;
  if (match.kicker === 'home') return { x: right - spotFromGoal, y: cy };
  return { x: left + spotFromGoal, y: cy };
}
