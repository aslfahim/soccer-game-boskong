// Dead-Ball Duel — tuning, team names, colours and pitch geometry.
// Every number the shootout runs on lives here, so the other files stay logic.

export const GAME_TITLE = 'Dead-Ball Duel';
export const GAME_SUBTITLE = 'Penalty Shootout';

// Original teams: no real club, no real player, no copied kit.
export const HOME_TEAM = {
  name: 'CRIMSON COMETS',
  short: 'COM',
  shirt: '#d7263d',
  shorts: '#ffffff',
  socks: '#d7263d',
  skin: ['#f2c89b', '#c98d5f', '#8a5a3b'],
};
export const AWAY_TEAM = {
  name: 'AZURE ARROWS',
  short: 'ARR',
  shirt: '#1b6fd0',
  shorts: '#0d2b4d',
  socks: '#1b6fd0',
  skin: ['#f2c89b', '#c98d5f', '#8a5a3b'],
};

// Canvas and pitch. The pitch is drawn side-on: a goal at each end, the
// shootout played at the goal on the right when the Comets shoot and at the
// goal on the left when the Arrows shoot, so both goals are always on screen.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = {
  left: 70,
  right: 1210,
  top: 150,
  bottom: 560,
  goalWidth: 150, // mouth width on screen (the goal is drawn front-facing)
  goalHeight: 112,
  goalDepth: 46,
  spotFromGoal: 210, // penalty spot distance from the goal line, in px
};
export const CROWD = { rows: 3, top: 96, bottom: 588 };

// Shootout rules: best of five kicks each, then sudden death.
export const ROUNDS = 5;
export const SUDDEN_DEATH_ROUNDS = 10;

// Shot tuning. Power 0..1 drives speed and error; curve -1..1 bends the ball.
export const SHOT = {
  minPower: 0.25,
  maxPower: 1,
  powerSpeed: 1.9, // power bar sweeps per second
  aimWobbleBase: 2.5,
  aimWobbleTired: 9,
  keeperReachBase: 62,
  keeperReachTired: 40,
  keeperReadChance: 0.62, // chance the keeper dives to the right third
  keeperReadChanceTired: 0.45,
  ballFlightMs: 620,
};

// Stamina: a hard shot costs the shooter, a full-stretch dive costs the keeper.
export const STAMINA = {
  max: 100,
  shotCost: 16,
  diveCost: 14,
  recoverPerRound: 9,
  tiredBelow: 35,
};

// The match clock counts shootout time up; each kick advances it a little.
export const CLOCK = { secondsPerKick: 24, startMinute: 0 };

export const SHOT_ZONES = ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'centre'];
