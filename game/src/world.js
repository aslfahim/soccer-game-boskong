// Dead-Ball Duel — the shootout itself: state, ball physics, keeper AI,
// stamina and the rules that end the match. Pure logic, no canvas and no
// DOM, so the same file can be simulated from Node in a test harness.

import {
  ROUNDS,
  SUDDEN_DEATH_ROUNDS,
  SHOT,
  STAMINA,
  CLOCK,
  HOME_TEAM,
  AWAY_TEAM,
} from './config.js';

/** Small deterministic PRNG (mulberry32) so staged shots and sims repeat. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh match: Comets shoot first, teams alternate kick by kick. */
export function createMatch(seed = 1) {
  return {
    seed,
    random: mulberry32(seed),
    phase: 'title', // title | aim | power | curve | flight | result | fulltime
    round: 1, // 1..5, then sudden-death rounds 6..
    kicker: 'home', // 'home' shoots, then 'away', alternating
    kicksTaken: { home: 0, away: 0 },
    goals: { home: 0, away: 0 },
    clockSeconds: 0,
    shooterStamina: { home: 100, away: 100 },
    keeperStamina: { home: 100, away: 100 },
    aim: { x: 0.5, y: 0.35 }, // 0..1 across the goal mouth, 0 top .. 1 bottom
    power: 0.5,
    powerDir: 1,
    curve: 0,
    curveDir: 1,
    ball: null, // {fromX, fromY, toX, toY, curve, t, power}
    lastShot: null, // {kicker, scored, zone, power, savedBy}
    banner: null, // {text, sub, until}
    winner: null,
    crowdEnergy: 0, // 0..1, decays; the crowd jumps while it is high
    log: [],
  };
}

export function teamOf(side) {
  return side === 'home' ? HOME_TEAM : AWAY_TEAM;
}

export function clockText(match) {
  const total = match.clockSeconds + CLOCK.startMinute * 60;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function roundLabel(match) {
  if (match.phase === 'fulltime') return 'FULL TIME';
  if (match.round > ROUNDS) return `SUDDEN DEATH ${match.round - ROUNDS}`;
  return `ROUND ${match.round} OF ${ROUNDS}`;
}

export function isTired(stamina) {
  return stamina < STAMINA.tiredBelow;
}

/** Aim wobble grows as the shooter tires: tired legs miss the corner. */
export function aimWobble(match, side) {
  const stamina = match.shooterStamina[side];
  return isTired(stamina) ? SHOT.aimWobbleTired : SHOT.aimWobbleBase;
}

/** The keeper reads the shot: with some chance he dives to the right third,
 *  otherwise he guesses. Tired keepers read worse and reach less far. */
export function keeperReadsShot(match, keeperSide, shotZone) {
  const stamina = match.keeperStamina[keeperSide];
  const readChance = isTired(stamina)
    ? SHOT.keeperReadChanceTired
    : SHOT.keeperReadChance;
  const read = match.random() < readChance;
  if (read) return shotZone;
  const zones = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  return zones[Math.floor(match.random() * zones.length)];
}

/** Where the ball ends up: aim plus error from power and tired legs. */
export function resolveShotTarget(match, side, aim, power, curve) {
  const stamina = match.shooterStamina[side];
  const tired = isTired(stamina);
  const error = (tired ? 0.11 : 0.05) + power * 0.045;
  const dx = (match.random() - 0.5) * 2 * error;
  const dy = (match.random() - 0.5) * 2 * error * 0.7;
  const x = Math.min(0.98, Math.max(0.02, aim.x + dx));
  const y = Math.min(0.95, Math.max(0.05, aim.y + dy));
  const zone =
    x < 0.42
      ? y < 0.5
        ? 'top-left'
        : 'bottom-left'
      : x > 0.58
        ? y < 0.5
          ? 'top-right'
          : 'bottom-right'
        : 'centre';
  return { x, y, zone, curve, power };
}

/** Centre of a goal-mouth zone, as 0..1 aim coordinates. */
export function zoneCenter(zone) {
  switch (zone) {
    case 'top-left': return { x: 0.21, y: 0.25 };
    case 'top-right': return { x: 0.79, y: 0.25 };
    case 'bottom-left': return { x: 0.21, y: 0.75 };
    case 'bottom-right': return { x: 0.79, y: 0.75 };
    default: return { x: 0.5, y: 0.5 };
  }
}

/** Plan a kick before the ball moves: where it is headed and where the
 *  keeper dives. The visuals and the rules then agree with each other. */
export function planKick(match, side, aim, power, curve, diveZoneOverride) {
  const keeperSide = side === 'home' ? 'away' : 'home';
  const target = resolveShotTarget(match, side, aim, power, curve);
  const diveZone = diveZoneOverride ?? keeperReadsShot(match, keeperSide, target.zone);
  return { target, diveZone };
}
export function keeperSaves(match, keeperSide, target, diveZone) {
  if (diveZone !== target.zone) return false;
  const stamina = match.keeperStamina[keeperSide];
  const reach = isTired(stamina)
    ? SHOT.keeperReachTired
    : SHOT.keeperReachBase;
  const cornerBonus = target.zone === 'centre' ? 26 : 0;
  const saveChance = Math.min(0.92, (reach + cornerBonus) / 100);
  return match.random() < saveChance;
}

/** Resolve one kick: spend stamina, decide goal or save, advance the clock,
 *  and work out whether the shootout is over. Returns the kick's outcome.
 *  `diveZoneOverride` lets the human keeper's own dive decide the save
 *  instead of the AI keeper's read. */
export function takeKick(match, side, aim, power, curve, diveZoneOverride, plan) {
  const keeperSide = side === 'home' ? 'away' : 'home';
  const { target, diveZone } = plan ?? planKick(match, side, aim, power, curve, diveZoneOverride);
  const saved = keeperSaves(match, keeperSide, target, diveZone);
  const scored = !saved;
  const offTarget = target.x <= 0.03 || target.x >= 0.97 || target.y <= 0.06;
  const finalScored = scored && !offTarget;

  match.shooterStamina[side] = Math.max(
    0,
    match.shooterStamina[side] - STAMINA.shotCost * (0.5 + power),
  );
  match.keeperStamina[keeperSide] = Math.max(
    0,
    match.keeperStamina[keeperSide] - STAMINA.diveCost,
  );
  match.kicksTaken[side] += 1;
  if (finalScored) match.goals[side] += 1;
  match.clockSeconds += CLOCK.secondsPerKick;
  match.crowdEnergy = finalScored ? 1 : saved ? 0.45 : 0.25;
  match.lastShot = {
    kicker: side,
    scored: finalScored,
    saved,
    offTarget,
    zone: target.zone,
    diveZone,
    power,
  };
  match.log.push(
    `${teamOf(side).short} kick ${match.kicksTaken[side]}: ${
      finalScored ? 'GOAL' : saved ? 'SAVED' : 'WIDE'
    } (${target.zone}, power ${power.toFixed(2)})`,
  );

  // Sudden death ends on the first round where the scores differ.
  // In the first five rounds, end early when the trailing side cannot catch up.
  const homeLeft = ROUNDS - match.kicksTaken.home;
  const awayLeft = ROUNDS - match.kicksTaken.away;
  let over = false;
  if (match.round > ROUNDS) {
    over =
      (match.kicksTaken.home === match.kicksTaken.away &&
        match.goals.home !== match.goals.away) ||
      // Ten sudden-death rounds without a winner: the duel ends level.
      (match.round > ROUNDS + SUDDEN_DEATH_ROUNDS &&
        match.kicksTaken.home === match.kicksTaken.away);
  } else if (match.kicksTaken.home === ROUNDS && match.kicksTaken.away === ROUNDS) {
    // Level after five rounds each: sudden death, not a draw.
    over = match.goals.home !== match.goals.away;
  } else if (match.goals.home > match.goals.away + awayLeft) over = true;
  else if (match.goals.away > match.goals.home + homeLeft) over = true;

  if (over) {
    match.phase = 'fulltime';
    match.winner =
      match.goals.home > match.goals.away
        ? 'home'
        : match.goals.away > match.goals.home
          ? 'away'
          : null;
    match.banner = {
      text: 'FULL TIME',
      sub: match.winner
        ? `${teamOf(match.winner).name} WIN ${match.goals.home}–${match.goals.away}`
        : `DRAW ${match.goals.home}–${match.goals.away}`,
      until: Infinity,
    };
  } else {
    match.phase = 'result';
    match.banner = {
      text: finalScored ? 'GOAL!' : saved ? 'SAVED!' : 'WIDE!',
      sub: finalScored
        ? `${teamOf(side).name} strike it into the ${target.zone.replace('-', ' ')}`
        : saved
          ? `${teamOf(keeperSide).name} keeper reads it and parries`
          : 'It drifts past the post',
      until: 1400,
    };
  }
  return match.lastShot;
}

/** Move to the next kick: alternate kicker, recover a little stamina,
 *  start a new round when both sides have kicked. */
export function nextKick(match) {
  if (match.phase === 'fulltime') return;
  match.shooterStamina.home = Math.min(
    STAMINA.max,
    match.shooterStamina.home + STAMINA.recoverPerRound,
  );
  match.shooterStamina.away = Math.min(
    STAMINA.max,
    match.shooterStamina.away + STAMINA.recoverPerRound,
  );
  match.keeperStamina.home = Math.min(
    STAMINA.max,
    match.keeperStamina.home + STAMINA.recoverPerRound,
  );
  match.keeperStamina.away = Math.min(
    STAMINA.max,
    match.keeperStamina.away + STAMINA.recoverPerRound,
  );
  if (match.kicker === 'home') {
    match.kicker = 'away';
  } else {
    match.kicker = 'home';
    match.round += 1;
  }
  match.aim = { x: 0.5, y: 0.35 };
  match.power = 0.5;
  match.curve = 0;
  match.ball = null;
  match.banner = null;
  match.phase = 'aim';
}

/** The AI picks a spot to shoot at: corners mostly, sometimes central. */
export function aiPickAim(match) {
  const r = match.random();
  const cornerX = r < 0.5 ? 0.12 + match.random() * 0.14 : 0.74 + match.random() * 0.14;
  const y = 0.12 + match.random() * 0.55;
  if (r > 0.88) return { x: 0.5, y: 0.55 };
  return { x: cornerX, y };
}

/** The AI picks power and curve for its kick. */
export function aiPickShot(match) {
  return {
    aim: aiPickAim(match),
    power: 0.55 + match.random() * 0.35,
    curve: (match.random() - 0.5) * 1.2,
  };
}

/** Simulate a whole match with both sides AI-driven; used by tests. */
export function simulateMatch(seed = 1) {
  const match = createMatch(seed);
  match.phase = 'aim';
  const kicks = [];
  let guard = 0;
  while (match.phase !== 'fulltime' && guard < 40) {
    guard += 1;
    const shot = aiPickShot(match);
    const outcome = takeKick(match, match.kicker, shot.aim, shot.power, shot.curve);
    kicks.push({ ...outcome, round: match.round });
    if (match.phase !== 'fulltime') nextKick(match);
  }
  return { match, kicks, guard };
}
