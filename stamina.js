// Tarkam — stamina: sprinting drains it, walking restores it, and a good
// pass restores the team's rhythm. A tired player runs slower, so shaping a
// move beats chasing the ball all match.
import { clamp } from './config.js';

export const SPRINT_DRAIN = 24; // per second of sprinting
export const WALK_DRAIN = 2; // per second of normal running
export const IDLE_REGEN = 9; // per second standing still
export const PASS_RESTORE = 8; // the passer catches breath after releasing
export const RECEIVE_RESTORE = 4; // the receiver settles into the move
export const TIRED_BELOW = 25; // under this, a player is visibly gassed

/** Speed multiplier for a player at this stamina: 1.0 fresh, 0.55 empty. */
export function speedFactor(stamina) {
  return 0.55 + 0.45 * clamp(stamina, 0, 100) / 100;
}

/** Apply one tick of stamina change for a player. */
export function updateStamina(player, dt) {
  if (player.sprinting && player.moving) {
    player.stamina = clamp(player.stamina - SPRINT_DRAIN * dt, 0, 100);
    if (player.stamina <= 0) player.sprinting = false;
  } else if (player.moving) {
    player.stamina = clamp(player.stamina - WALK_DRAIN * dt, 0, 100);
  } else {
    player.stamina = clamp(player.stamina + IDLE_REGEN * dt, 0, 100);
  }
}

/** A pass restores rhythm: the passer breathes, the receiver settles. */
export function restoreAfterPass(passer, receiver) {
  passer.stamina = clamp(passer.stamina + PASS_RESTORE, 0, 100);
  if (receiver) receiver.stamina = clamp(receiver.stamina + RECEIVE_RESTORE, 0, 100);
}
