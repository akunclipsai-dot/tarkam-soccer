// Tarkam — the crowd: two stands of village supporters, drawn from the
// seeded random source so the same seed always seats the same crowd. They
// jump when a goal goes in and settle back down afterwards.
import { CROWD_COLORS, VIEW, mulberry32 } from './config.js';

const CROWD_COUNT = 150;

/** Build the crowd once per match from the seed. */
export function createCrowd(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const people = [];
  for (let i = 0; i < CROWD_COUNT; i += 1) {
    const top = i % 2 === 0;
    people.push({
      x: 40 + rng() * (VIEW.width - 80),
      y: top ? 14 + rng() * 46 : 730 + rng() * 28,
      top,
      r: 5 + rng() * 4,
      color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
      phase: rng() * Math.PI * 2,
      arm: rng() < 0.25, // one in four waves a little flag
    });
  }
  return { people, excitement: 0 };
}

/** Excitement rises on a goal and fades back to a murmur. */
export function updateCrowd(crowd, dt) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.25);
}

/** How high this supporter jumps right now (0 when the crowd is calm). */
export function jumpHeight(person, crowd, animT) {
  if (crowd.excitement <= 0.02) return 0;
  const wave = Math.sin(animT * 9 + person.phase);
  return Math.max(0, wave) * 10 * crowd.excitement;
}
