// Tarkam — the ball: how it rolls, flies, bounces and crosses the line.
// A shot rises (z height) so a good strike visibly lifts off the dirt.
import { BALL_RADIUS, GOAL_HEIGHT, PITCH, clamp, dist } from './config.js';

export function createBall() {
  return {
    x: PITCH.centerX, y: PITCH.centerY,
    vx: 0, vy: 0, z: 0, vz: 0,
    owner: null, // the player dribbling it, or null while it travels
    lastTouch: 'home',
    looseTimer: 0,
    trail: [], // recent positions, drawn as a motion trail at speed
  };
}

/** Kick the ball from (x, y) toward (tx, ty) at `speed`, rising to `lift`. */
export function kickBall(ball, x, y, tx, ty, speed, lift) {
  const dx = tx - x;
  const dy = ty - y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.z = 0;
  ball.vz = lift;
  ball.looseTimer = 0.25; // nobody may trap it for a quarter of a second
}

/** A pass: the ball travels low and true to a team-mate's feet. */
export function passBall(ball, from, to) {
  const lead = 0.2; // aim a little ahead of where the team-mate is running
  const tx = to.x + to.vx * lead;
  const ty = to.y + to.vy * lead;
  const d = dist(from.x, from.y, tx, ty);
  const speed = clamp(340 + d * 0.8, 400, 780);
  kickBall(ball, from.x, from.y, tx, ty, speed, 0);
  ball.lastTouch = from.team;
  ball.passTarget = to; // the intended receiver runs to meet it
}

/** A shot: fast, rising, aimed at the far corner of the goal the team attacks. */
export function shootBall(ball, from, rng) {
  const goalX = from.team === 'home' ? PITCH.x1 : PITCH.x0;
  const mouthTop = PITCH.goalTop + 18;
  const mouthBottom = PITCH.goalBottom - 18;
  // Aim at the corner furthest from the keeper-side: alternate top/bottom.
  const aimY = rng() < 0.5 ? mouthTop + rng() * 22 : mouthBottom - rng() * 22;
  const d = dist(from.x, from.y, goalX, aimY);
  const speed = clamp(620 + d * 0.8, 680, 980);
  // Lift so the ball rises, then drops back to near the dirt at the line.
  const flightTime = d / speed;
  const lift = (12 + 260 * flightTime * flightTime) / flightTime;
  // Spread: long shots and tired legs drift, and can miss the mouth entirely.
  const spread = (d / 600) * 46 + (100 - from.stamina) * 0.25;
  const finalAimY = aimY + (rng() * 2 - 1) * spread;
  kickBall(ball, from.x, from.y, goalX, finalAimY, speed, lift);
  ball.lastTouch = from.team;
}

/** Step the ball one tick. Returns 'goal-home', 'goal-away', 'out' or null. */
export function updateBall(ball, dt) {
  if (ball.owner) {
    ball.x = ball.owner.x;
    ball.y = ball.owner.y;
    ball.z = 0; ball.vz = 0;
    ball.vx = 0; ball.vy = 0;
    ball.trail.length = 0;
    ball.passTarget = null;
    return null;
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 7) ball.trail.shift();
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 520 * dt; // gravity pulls a rising shot back down
  if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
  // Rolling friction on the dirt.
  const drag = Math.pow(0.35, dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (ball.looseTimer > 0) ball.looseTimer -= dt;

  // Goal? The ball crossed the line inside the mouth and under the bar.
  const inMouth = ball.y > PITCH.goalTop && ball.y < PITCH.goalBottom;
  if (ball.x < PITCH.x0 - BALL_RADIUS && inMouth && ball.z < GOAL_HEIGHT) return 'goal-away';
  if (ball.x > PITCH.x1 + BALL_RADIUS && inMouth && ball.z < GOAL_HEIGHT) return 'goal-home';
  // Bounce off the touchlines and the goal-line outside the mouth.
  if (ball.y < PITCH.y0 + BALL_RADIUS) { ball.y = PITCH.y0 + BALL_RADIUS; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH.y1 - BALL_RADIUS) { ball.y = PITCH.y1 - BALL_RADIUS; ball.vy = -Math.abs(ball.vy) * 0.55; }
  if (ball.x < PITCH.x0 - BALL_RADIUS && !inMouth) { ball.x = PITCH.x0 - BALL_RADIUS; ball.vx = Math.abs(ball.vx) * 0.55; }
  if (ball.x > PITCH.x1 + BALL_RADIUS && !inMouth) { ball.x = PITCH.x1 + BALL_RADIUS; ball.vx = -Math.abs(ball.vx) * 0.55; }
  // A shot over the bar or wide of the mouth, behind the line, is dead.
  if (ball.x < PITCH.x0 - 60 || ball.x > PITCH.x1 + 60) return 'out';
  return null;
}

/** Can this player trap the loose ball right now? */
export function canTrap(ball, player) {
  if (ball.owner || ball.looseTimer > 0) return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  // The intended receiver reads the pass and takes it cleanly, even hot.
  if (ball.passTarget === player) {
    return dist(ball.x, ball.y, player.x, player.y) < 42 && speed < 760;
  }
  if (speed > 620) return false; // too hot to control first time
  return dist(ball.x, ball.y, player.x, player.y) < 24;
}
