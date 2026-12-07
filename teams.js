// Tarkam — the two teams: who the players are, where they stand, who the
// player controls, and how control passes to the next player.
import { FORMATION, PITCH, PLAYER_RADIUS, TEAMS, clamp } from './config.js';

/** Build the six players for a fresh match. `kickingOff` names the team that starts with the ball. */
export function createPlayers(kickingOff) {
  const players = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    const dir = team.attackDir;
    for (const spec of team.players) {
      const spot = FORMATION[spec.role];
      // Kickoff: mid on the centre spot, fwd ahead toward the goal the team
      // attacks, def behind. Home starts left of centre, away right of it.
      players.push({
        team: side,
        num: spec.num,
        name: spec.name,
        role: spec.role,
        x: PITCH.centerX + spot.dx * dir,
        y: PITCH.centerY + spot.dy,
        homeX: PITCH.centerX + spot.dx * dir, // kickoff spot: where the
        homeY: PITCH.centerY + spot.dy, // player holds during the grace
        vx: 0, vy: 0,
        stamina: 100,
        sprinting: false,
        moving: false,
        stealTimer: 0,
        passCooldown: 0,
        shootCooldown: 0,
        targetX: null, targetY: null, // mouse move target, null when unused
      });
    }
  }
  // Nudge the two mids apart so the kicking team starts cleanly on the ball.
  const homeMid = players.find((p) => p.team === 'home' && p.role === 'mid');
  const awayMid = players.find((p) => p.team === 'away' && p.role === 'mid');
  homeMid.x = PITCH.centerX - 24; homeMid.y = PITCH.centerY;
  awayMid.x = PITCH.centerX + 90; awayMid.y = PITCH.centerY;
  void kickingOff;
  return players;
}

/** The player the human controls: the home player nearest the ball. */
export function nearestHomePlayer(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== 'home') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

/** Move one player toward a point, capped at `speed` per second. */
export function steerPlayer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { player.vx = 0; player.vy = 0; player.moving = false; return; }
  player.vx = (dx / d) * speed;
  player.vy = (dy / d) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.moving = true;
}

/** Keep every player inside the pitch (plus a step into the goal mouth). */
export function clampPlayerToPitch(player) {
  player.x = clamp(player.x, PITCH.x0 - 8, PITCH.x1 + 8);
  player.y = clamp(player.y, PITCH.y0 + PLAYER_RADIUS, PITCH.y1 - PLAYER_RADIUS);
}

/** The best team-mate to pass to: the one furthest upfield with a clear lane. */
export function bestPassTarget(players, passer, ball, rng) {
  const mates = players.filter((p) => p.team === passer.team && p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const upfield = (mate.x - passer.x) * (passer.team === 'home' ? 1 : -1);
    const open = nearestOpponentDistance(players, mate);
    const score = upfield * 1.0 + open * 2.0 + rng() * 30;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  void ball;
  return best;
}

export function nearestOpponentDistance(players, player) {
  let best = Infinity;
  for (const p of players) {
    if (p.team === player.team) continue;
    best = Math.min(best, Math.hypot(p.x - player.x, p.y - player.y));
  }
  return best;
}
