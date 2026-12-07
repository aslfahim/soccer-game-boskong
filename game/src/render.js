// Dead-Ball Duel — everything the eye sees: the stadium, the marked pitch,
// both goals, both teams in their kits, the ball with its trail and shadow,
// the scoreboard and clock, and the crowd that jumps when a goal goes in.

import { VIEW, PITCH, CROWD, HOME_TEAM, AWAY_TEAM } from './config.js';
import { clockText, roundLabel, teamOf, isTired } from './world.js';
import { activeGoalRect, activeSpot } from './input.js';

let crowdSeed = [];
for (let i = 0; i < 420; i++) {
  crowdSeed.push({
    x: (i * 37.31) % 1,
    y: (i * 17.77) % 1,
    hue: (i * 53) % 360,
    phase: (i * 0.61) % 6.28,
  });
}

export function drawMatch(ctx, match, input, nowMs) {
  drawStands(ctx, match, nowMs);
  drawPitch(ctx);
  drawGoals(ctx);
  drawTeams(ctx, match, nowMs);
  drawBall(ctx, match, nowMs);
  drawScoreboard(ctx, match);
  drawPhasePanel(ctx, match, input);
  drawBanner(ctx, match, nowMs);
  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
}

/** Stands above and below the pitch, full of a crowd that bounces with
 *  the energy of the last kick: a goal sets them jumping. */
function drawStands(ctx, match, nowMs) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#1c2b4a');
  g.addColorStop(0.5, '#101827');
  g.addColorStop(1, '#1c2b4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const energy = match.crowdEnergy;
  const jump = energy > 0.05 ? Math.sin(nowMs / 90) * 7 * energy : 0;
  for (let row = 0; row < CROWD.rows; row++) {
    for (let i = 0; i < 70; i++) {
      const dot = crowdSeed[(row * 70 + i) % crowdSeed.length];
      const x = 30 + dot.x * (VIEW.width - 60);
      const topY = CROWD.top - 34 + row * 13 + (dot.y * 4 - 2) + (i % 2 === 0 ? jump : -jump);
      const botY = CROWD.bottom + 30 + row * 13 + (dot.y * 4 - 2) + (i % 2 === 1 ? jump : -jump);
      ctx.fillStyle = `hsl(${dot.hue} 55% ${48 + dot.y * 18}%)`;
      ctx.beginPath();
      ctx.arc(x, topY, 4.4, 0, Math.PI * 2);
      ctx.arc(x, botY, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Advertising boards between the crowd and the pitch.
  ctx.fillStyle = '#f5f0e1';
  ctx.fillRect(0, PITCH.top - 18, VIEW.width, 16);
  ctx.fillRect(0, PITCH.bottom + 2, VIEW.width, 16);
  ctx.fillStyle = '#123a6b';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DEAD-BALL DUEL  •  MAKE.FUN  •  CRIMSON COMETS v AZURE ARROWS', VIEW.width / 2, PITCH.top - 6);
  ctx.fillText('NO REAL CLUBS  •  ORIGINAL KITS  •  SYNTH SOUND', VIEW.width / 2, PITCH.bottom + 14);
}

/** The pitch: mown stripes, touchlines, halfway line, centre circle,
 *  both penalty boxes and arcs, both penalty spots. */
function drawPitch(ctx) {
  const { left, right, top, bottom } = PITCH;
  const w = right - left;
  const h = bottom - top;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#378f45';
    ctx.fillRect(left + (w / 10) * i, top, w / 10, h);
  }
  ctx.strokeStyle = '#f8f8f0';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, w, h);
  ctx.beginPath();
  ctx.moveTo(left + w / 2, top);
  ctx.lineTo(left + w / 2, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(left + w / 2, top + h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(left + w / 2, top + h / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f8f8f0';
  ctx.fill();
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? left : right;
    const dir = side === 'left' ? 1 : -1;
    ctx.strokeRect(
      side === 'left' ? left : right - 150,
      top + 62,
      150,
      h - 124,
    );
    ctx.strokeRect(
      side === 'left' ? left : right - 62,
      top + 122,
      62,
      h - 244,
    );
    ctx.beginPath();
    ctx.arc(gx + dir * 150, top + h / 2, 52, side === 'left' ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 'left' ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx + dir * 210, top + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Both goals: white posts, a net that ripples after a goal, and a label. */
function drawGoals(ctx) {
  const { top, bottom, left, right, goalWidth, goalHeight, goalDepth } = PITCH;
  const cy = (top + bottom) / 2;
  const y = cy - goalHeight / 2;
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? left + 8 : right - goalWidth - 8;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx - (side === 'left' ? goalDepth : 0), y - 6, goalWidth + goalDepth, goalHeight + 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (goalWidth / 8) * i, y);
      ctx.lineTo(gx + (goalWidth / 8) * i, y + goalHeight);
      ctx.stroke();
    }
    for (let j = 1; j < 5; j++) {
      ctx.beginPath();
      ctx.moveTo(gx, y + (goalHeight / 5) * j);
      ctx.lineTo(gx + goalWidth, y + (goalHeight / 5) * j);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(gx, y, goalWidth, goalHeight);
    ctx.fillStyle = '#0d2b4d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(side === 'left' ? 'ARROWS GOAL' : 'COMETS GOAL', gx + goalWidth / 2, y - 12);
  }
}

/** Draw one player: shirt, shorts, head, number, and a simple running pose. */
function drawPlayer(ctx, x, y, team, number, facing, scale = 1, pose = 'stand') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  const lean = pose === 'dive' ? 0.7 : pose === 'run' ? 0.18 : 0;
  ctx.rotate(lean);
  ctx.fillStyle = '#222';
  ctx.fillRect(-4, 2, 8, 16); // legs
  ctx.fillStyle = team.shorts;
  ctx.fillRect(-7, -4, 14, 9);
  ctx.fillStyle = team.shirt;
  ctx.fillRect(-9, -20, 18, 17);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(number), 0, -7);
  ctx.fillStyle = team.skin[number % team.skin.length];
  ctx.beginPath();
  ctx.arc(0, -27, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The teams on the pitch: the shooter at the spot, the keeper in the
 *  active goal, and the rest of each squad waiting along the touchline. */
function drawTeams(ctx, match, nowMs) {
  const { top, bottom, left, right } = PITCH;
  const cy = (top + bottom) / 2;
  const spot = activeSpot(match);
  const goal = activeGoalRect(match);
  const shooterSide = match.kicker;
  const keeperSide = shooterSide === 'home' ? 'away' : 'home';
  const shooterTeam = teamOf(shooterSide);
  const keeperTeam = teamOf(keeperSide);
  const facing = shooterSide === 'home' ? -1 : 1;

  // Waiting squads along the far touchline, in kit order.
  for (let i = 0; i < 4; i++) {
    drawPlayer(ctx, left + 190 + i * 52, top + 34, HOME_TEAM, 2 + i, 1, 0.9);
    drawPlayer(ctx, right - 190 - i * 52, bottom - 34, AWAY_TEAM, 2 + i, -1, 0.9);
  }

  // The shooter at the penalty spot, or mid-run-up during flight.
  const runUp = match.phase === 'flight' && match.ball ? match.ball.t * 26 : 0;
  drawPlayer(
    ctx,
    spot.x + facing * runUp,
    spot.y + (match.phase === 'flight' ? -4 : 0),
    shooterTeam,
    9,
    facing,
    1.15,
    match.phase === 'flight' ? 'run' : 'stand',
  );

  // The keeper in the active goal: idle sway, or a full-stretch dive that
  // travels with the ball as it flies towards the goal.
  const diving = match.phase === 'flight' && match.ball;
  const idleSway = Math.sin(nowMs / 420) * 6;
  let kx;
  let ky;
  if (diving) {
    const homeX = goal.x + goal.w / 2;
    const homeY = goal.y + goal.h - 6;
    const diveX = goal.x + goal.w * (match.keeperX ?? 0.5);
    const diveY = goal.y + goal.h * (match.keeperY ?? 0.5);
    kx = homeX + (diveX - homeX) * match.ball.t;
    ky = homeY + (diveY - homeY) * match.ball.t + 8 * match.ball.t;
  } else {
    kx = goal.x + goal.w / 2 + idleSway;
    ky = goal.y + goal.h - 6;
  }
  drawPlayer(
    ctx,
    kx,
    ky,
    keeperTeam,
    1,
    facing * -1,
    1.15,
    diving ? 'dive' : 'stand',
  );

  // Aim crosshair over the goal mouth while the home side aims.
  if ((match.phase === 'aim' || match.phase === 'power' || match.phase === 'curve') && shooterSide === 'home') {
    const ax = goal.x + match.aim.x * goal.w;
    const ay = goal.y + match.aim.y * goal.h;
    const wobble = match.phase === 'aim' ? Math.sin(nowMs / 130) * 2 : 0;
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ax + wobble, ay, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax + wobble - 16, ay);
    ctx.lineTo(ax + wobble + 16, ay);
    ctx.moveTo(ax + wobble, ay - 16);
    ctx.lineTo(ax + wobble, ay + 16);
    ctx.stroke();
  }
}

/** The ball: a white sphere with black patches, a motion trail while it
 *  flies, and a shadow on the grass that shows how high it rises. */
function drawBall(ctx, match, nowMs) {
  if (!match.ball) {
    const spot = activeSpot(match);
    drawBallAt(ctx, spot.x, spot.y - 6, 9, 0);
    return;
  }
  const b = match.ball;
  const t = Math.min(1, b.t);
  const x = b.fromX + (b.toX - b.fromX) * t + b.curve * 46 * Math.sin(Math.PI * t);
  const groundY = b.fromY + (b.toY - b.fromY) * t;
  const height = Math.sin(Math.PI * t) * (26 + b.power * 66);
  const y = groundY - height;
  const scale = 1 + height / 160;
  // Shadow stays on the grass and shrinks as the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, 12 - height / 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Motion trail: the ball reads at speed.
  for (let i = 1; i <= 4; i++) {
    const tt = Math.max(0, t - i * 0.05);
    const tx = b.fromX + (b.toX - b.fromX) * tt + b.curve * 46 * Math.sin(Math.PI * tt);
    const ty = b.fromY + (b.toY - b.fromY) * tt - Math.sin(Math.PI * tt) * (26 + b.power * 66);
    ctx.globalAlpha = 0.22 - i * 0.04;
    drawBallAt(ctx, tx, ty, 9 * (1 + (Math.sin(Math.PI * tt) * (26 + b.power * 66)) / 160), nowMs);
  }
  ctx.globalAlpha = 1;
  drawBallAt(ctx, x, y, 9 * scale, nowMs);
}

function drawBallAt(ctx, x, y, r, nowMs) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

/** The scoreboard: both teams, the score, the clock, the round, and the
 *  stamina bars that make tired legs matter. */
function drawScoreboard(ctx, match) {
  const x = VIEW.width / 2 - 320;
  const y = 12;
  ctx.fillStyle = 'rgba(8,14,28,0.92)';
  roundRect(ctx, x, y, 640, 86, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${HOME_TEAM.short}  ${match.goals.home} — ${match.goals.away}  ${AWAY_TEAM.short}`, VIEW.width / 2, y + 27);
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(`${clockText(match)}   •   ${roundLabel(match)}`, VIEW.width / 2, y + 50);
  ctx.textAlign = 'left';
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#ffb3ba';
  ctx.fillText(`COMETS STAMINA ${Math.round(match.shooterStamina.home)}`, x + 14, y + 70);
  ctx.fillStyle = '#9ec5ff';
  ctx.textAlign = 'right';
  ctx.fillText(`ARROWS STAMINA ${Math.round(match.shooterStamina.away)}`, x + 626, y + 70);
  staminaBar(ctx, x + 14, y + 75, 120, match.shooterStamina.home, '#d7263d');
  staminaBar(ctx, x + 506, y + 75, 120, match.shooterStamina.away, '#1b6fd0');
}

function staminaBar(ctx, x, y, w, value, colour) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, (w * value) / 100, 5);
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

/** The phase panel: what to do now, the power bar and the curve needle. */
function drawPhasePanel(ctx, match, input) {
  if (match.phase === 'title' || match.phase === 'fulltime') return;
  const kicker = teamOf(match.kicker);
  const isPlayerKick = match.kicker === 'home';
  let line = '';
  if (match.phase === 'aim') line = isPlayerKick ? 'AIM WITH MOUSE OR ARROWS — CLICK TO LOCK' : 'ARROWS ARE SHOOTING — GET READY TO DIVE';
  if (match.phase === 'power') line = 'POWER: CLICK TO LOCK IT';
  if (match.phase === 'curve') line = 'CURVE: CLICK TO BEND THE BALL';
  if (match.phase === 'keeper') line = 'MOVE THE KEEPER — CLICK TO DIVE';
  if (match.phase === 'flight') line = '...';
  if (match.phase === 'result') line = 'CLICK FOR THE NEXT KICK';
  ctx.fillStyle = 'rgba(8,14,28,0.85)';
  roundRect(ctx, VIEW.width / 2 - 330, 664, 660, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line, VIEW.width / 2, 689);
  ctx.textAlign = 'left';
  ctx.font = '12px sans-serif';
  ctx.fillStyle = kicker.shirt;
  ctx.fillText(`● ${kicker.name} TO SHOOT`, 24, 689);

  if (match.phase === 'power' || match.phase === 'curve') {
    const bx = VIEW.width / 2 - 180;
    const by = 636;
    ctx.fillStyle = 'rgba(8,14,28,0.85)';
    ctx.fillRect(bx - 10, by - 8, 380, 22);
    ctx.fillStyle = '#222';
    ctx.fillRect(bx, by, 360, 6);
    const frac = match.phase === 'power' ? match.power : (match.curve + 1) / 2;
    ctx.fillStyle = match.phase === 'power' ? '#ff5a3c' : '#37c978';
    ctx.fillRect(bx, by, 360 * frac, 6);
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(match.phase === 'power' ? 'POWER' : 'CURVE  ◀ ——— ▶', bx, by - 2);
  }
}

/** Big centre banner for GOAL!, SAVED!, WIDE! and the final whistle. */
function drawBanner(ctx, match, nowMs) {
  if (!match.banner || match.phase === 'fulltime') return;
  const age = nowMs - (match.bannerAt ?? nowMs);
  if (match.banner.until !== Infinity && age > match.banner.until) return;
  const pop = Math.min(1, age / 160);
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
  ctx.globalAlpha = Math.min(1, pop * 1.4);
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(match.banner.text, 0, 0);
  ctx.fillStyle = match.banner.text === 'GOAL!' ? '#ffe14d' : '#ffffff';
  ctx.fillText(match.banner.text, 0, 0);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(match.banner.sub, 0, 34);
  ctx.restore();
  if (match.banner.text === 'GOAL!') drawConfetti(ctx, nowMs);
}

/** Confetti over the goal when the ball crosses the line. */
function drawConfetti(ctx, nowMs) {
  const colours = ['#ffe14d', '#d7263d', '#1b6fd0', '#37c978', '#ff8a3c'];
  for (let i = 0; i < 90; i++) {
    const seed = i * 97.3;
    const x = (seed * 13.7) % VIEW.width;
    const fall = ((nowMs / 9 + seed) % 420) - 40;
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(x, 120 + fall, 7, 4);
  }
}

/** Title screen over the pitch, with the rules in one glance. */
function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('DEAD-BALL DUEL', VIEW.width / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('PENALTY SHOOTOUT', VIEW.width / 2, 284);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText('Best of five kicks each, then sudden death. Aim, lock power, bend the curve.', VIEW.width / 2, 340);
  ctx.fillText('When the Arrows shoot, YOU are the keeper: move and dive to save it.', VIEW.width / 2, 368);
  ctx.fillText('Tired legs miss corners and tired keepers read shots worse — spend stamina wisely.', VIEW.width / 2, 396);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO KICK OFF', VIEW.width / 2, 460);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Mouse + keyboard  •  M mutes sound  •  R restarts', VIEW.width / 2, 500);
}

/** Full-time screen: the final score, the winner, and the kick-by-kick log. */
function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(5,10,20,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(match.banner ? match.banner.sub : '', VIEW.width / 2, 260);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(
    `${HOME_TEAM.short}  ${match.goals.home} — ${match.goals.away}  ${AWAY_TEAM.short}`,
    VIEW.width / 2,
    330,
  );
  ctx.font = '15px monospace';
  ctx.fillStyle = '#dfe8ff';
  const log = match.log.slice(-6);
  log.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 390 + i * 24));
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('CLICK OR PRESS R FOR A REMATCH', VIEW.width / 2, 580);
}
