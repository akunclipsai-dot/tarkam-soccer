// Tarkam — the AI: team-mates who hold a shape, opponents who press the
// carrier, and a defence that drops back to cover its own goal.
import { PITCH, dist } from './config.js';
import { bestPassTarget, clampPlayerToPitch, nearestOpponentDistance, steerPlayer } from './teams.js';
import { passBall, shootBall } from './ball.js';
import { speedFactor } from './stamina.js';

const BASE_SPEED = 215;
const SPRINT_SPEED = 300;

/** Where a team-mate should stand while a team-mate carries the ball. */
function supportSpot(player, carrier, ball) {
  const dir = player.team === 'home' ? 1 : -1;
  if (player.role === 'fwd') {
    return { x: carrier.x + 190 * dir, y: carrier.y - 110 };
  }
  if (player.role === 'def') {
    return { x: carrier.x - 180 * dir, y: carrier.y + 120 };
  }
  return { x: carrier.x - 60 * dir, y: carrier.y + 150 };
}

/** Where a defender should stand while the other team has the ball. */
function coverSpot(player, ball) {
  const ownGoalX = player.team === 'home' ? PITCH.x0 : PITCH.x1;
  if (player.role === 'def') {
    // Drop between the ball and our own goal.
    return { x: ownGoalX + (ball.x - ownGoalX) * 0.28, y: PITCH.centerY + (ball.y - PITCH.centerY) * 0.4 };
  }
  return { x: ball.x, y: ball.y };
}

/**
 * Decide one AI player's move for this tick. `world` carries players, ball,
 * rng and the controlled player. Returns 'pass' or 'shoot' when the AI player
 * with the ball acts, so main.js can play the sound and restore stamina.
 */
export function decideAi(world, player, dt) {
  const { players, ball, rng } = world;
  const carrier = ball.owner;
  const myTeamHasIt = carrier && carrier.team === player.team;
  const iAmCarrier = carrier === player;

  // Kickoff grace: the team that did not kick off holds its kickoff shape
  // and lets play start, the way opponents stay out of the centre circle.
  // It holds even while the first pass travels.
  if (world.graceT > 0 && ball.lastTouch !== player.team) {
    const speed = BASE_SPEED * speedFactor(player.stamina);
    player.sprinting = false;
    steerPlayer(player, player.homeX, player.homeY, speed, dt);
    clampPlayerToPitch(player);
    return null;
  }

  let tx;
  let ty;
  let wantSprint = false;

  if (iAmCarrier) {
    // Dribble upfield toward the goal we attack.
    const goalX = player.team === 'home' ? PITCH.x1 : PITCH.x0;
    const goalY = PITCH.centerY + (rng() - 0.5) * 40;
    tx = goalX; ty = goalY;
    const distToGoal = dist(player.x, player.y, goalX, PITCH.centerY);
    const pressed = nearestOpponentDistance(players, player) < 55;
    // Shoot when close; pass when pressed and a mate is open.
    if (distToGoal < 270 && player.shootCooldown <= 0) {
      shootBall(ball, player, rng);
      player.shootCooldown = 1.2;
      return 'shoot';
    }
    if (pressed && player.passCooldown <= 0) {
      const target = bestPassTarget(players, player, ball, rng);
      if (target) {
        passBall(ball, player, target);
        player.passCooldown = 1.0;
        return 'pass';
      }
    }
    wantSprint = distToGoal > 320 && player.stamina > 35;
  } else if (myTeamHasIt) {
    const spot = supportSpot(player, carrier, ball);
    tx = spot.x; ty = spot.y;
  } else if (!carrier) {
    // Loose ball: the intended receiver runs to cut it off; otherwise the
    // nearest player of each team chases it.
    if (ball.passTarget === player) {
      tx = ball.x + ball.vx * 0.25;
      ty = ball.y + ball.vy * 0.25;
      wantSprint = player.stamina > 30;
    } else {
      const myNearest = players
        .filter((p) => p.team === player.team)
        .every((p) => dist(p.x, p.y, ball.x, ball.y) >= dist(player.x, player.y, ball.x, ball.y));
      if (myNearest) { tx = ball.x; ty = ball.y; wantSprint = player.stamina > 30; }
      else { const spot = coverSpot(player, ball); tx = spot.x; ty = spot.y; }
    }
  } else {
    // Defending: nearest presses the carrier, the rest cover.
    const pressers = players.filter((p) => p.team === player.team)
      .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
    if (pressers[0] === player) {
      tx = carrier.x; ty = carrier.y;
      wantSprint = player.stamina > 30 && nearestOpponentDistance(players, player) > 40;
    } else {
      const spot = coverSpot(player, ball);
      tx = spot.x; ty = spot.y;
    }
  }

  const speed = (wantSprint ? SPRINT_SPEED : BASE_SPEED) * speedFactor(player.stamina);
  player.sprinting = wantSprint;
  steerPlayer(player, tx, ty, speed, dt);
  clampPlayerToPitch(player);
  return null;
}

/** Steal: an opponent glued to the carrier for a moment wins the loose ball. */
export function trySteal(world, carrier, dt) {
  if (!carrier) return null;
  for (const p of world.players) {
    if (p.team === carrier.team) continue;
    if (dist(p.x, p.y, carrier.x, carrier.y) < 26) {
      p.stealTimer += dt;
      if (p.stealTimer > 0.45) {
        p.stealTimer = 0;
        return p;
      }
    } else {
      p.stealTimer = 0;
    }
  }
  return null;
}
