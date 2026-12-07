// Dead-Ball Duel — staged scenes for screenshots. The game reads ?shot=
// from the URL and freezes a real game state, so every screenshot is a
// render of the game's own code: no editing, no compositing.
//
//   ?shot=cover  mid-shootout, round 4, ball flying at the top corner,
//                keeper diving, crowd roaring — the cover.
//   ?shot=goal   the GOAL! banner, confetti, the crowd on its feet.
//   ?shot=end    full time: Comets win 4–3, kick-by-kick log on screen.
//   ?shot=start  the title screen over the pitch.

import { createMatch, takeKick } from './world.js';
import { activeGoalRect, activeSpot } from './input.js';

/** Apply a staged scene to a fresh match. Returns the match to render. */
export function stageShot(match, shot) {
  if (shot === 'start') {
    match.phase = 'title';
    return match;
  }
  if (shot === 'end') {
    const staged = createMatch(7);
    staged.phase = 'fulltime';
    staged.goals = { home: 4, away: 3 };
    staged.kicksTaken = { home: 5, away: 5 };
    staged.round = 5;
    staged.clockSeconds = 240;
    staged.winner = 'home';
    staged.banner = { text: 'FULL TIME', sub: 'CRIMSON COMETS WIN 4–3', until: Infinity };
    staged.log = [
      'COM kick 1: GOAL (top-left, power 0.82)',
      'ARR kick 1: SAVED (bottom-right, power 0.71)',
      'COM kick 2: GOAL (top-right, power 0.91)',
      'ARR kick 2: GOAL (bottom-left, power 0.66)',
      'COM kick 3: GOAL (centre, power 0.78)',
      'ARR kick 3: SAVED (top-left, power 0.85)',
    ];
    staged.shooterStamina = { home: 52, away: 44 };
    staged.keeperStamina = { home: 58, away: 47 };
    return staged;
  }
  if (shot === 'goal') {
    const staged = createMatch(11);
    staged.phase = 'result';
    staged.round = 3;
    staged.kicker = 'home';
    staged.goals = { home: 2, away: 1 };
    staged.kicksTaken = { home: 3, away: 2 };
    staged.clockSeconds = 132;
    staged.crowdEnergy = 1;
    staged.banner = { text: 'GOAL!', sub: 'CRIMSON COMETS strike it into the top right', until: Infinity };
    staged.bannerAt = 0;
    staged.lastShot = { kicker: 'home', scored: true, saved: false, zone: 'top-right', power: 0.88 };
    const goal = activeGoalRect(staged);
    const spot = activeSpot(staged);
    staged.ball = {
      fromX: spot.x,
      fromY: spot.y,
      toX: goal.x + goal.w * 0.86,
      toY: goal.y + goal.h * 0.14,
      curve: 0.4,
      t: 1,
      power: 0.88,
    };
    staged.keeperX = 0.2;
    staged.keeperY = 0.7;
    return staged;
  }
  // Default: the cover — a live kick in flight, round 4, 2–1.
  const staged = createMatch(21);
  staged.phase = 'flight';
  staged.round = 4;
  staged.kicker = 'home';
  staged.goals = { home: 2, away: 1 };
  staged.kicksTaken = { home: 3, away: 3 };
  staged.clockSeconds = 168;
  staged.crowdEnergy = 0.85;
  staged.aim = { x: 0.86, y: 0.14 };
  staged.power = 0.88;
  staged.curve = 0.35;
  const goal = activeGoalRect(staged);
  const spot = activeSpot(staged);
  staged.ball = {
    fromX: spot.x,
    fromY: spot.y,
    toX: goal.x + goal.w * 0.86,
    toY: goal.y + goal.h * 0.14,
    curve: 0.35,
    t: 0.55,
    power: 0.88,
  };
  staged.keeperX = 0.55;
  staged.keeperY = 0.4;
  staged.shooterStamina = { home: 71, away: 66 };
  staged.keeperStamina = { home: 68, away: 61 };
  return staged;
}

/** Replay one scripted kick through the real rules, for the play test. */
export function scriptedKick(seed, side, aim, power, curve) {
  const match = createMatch(seed);
  match.phase = 'aim';
  const outcome = takeKick(match, side, aim, power, curve);
  return { match, outcome };
}
