// Tarkam — the screenshot scenes behind ?shot=start|pass|shoot|goal. Each
// one plays the real rules forward from a fresh world, so the frame is what
// the game really looks like and the same seed always gives the same frame.
// Where a scene needs a setup (a winger with the ball, a shot from the box),
// the players are placed where a real pass or dribble could have put them,
// then the real pass / shot / goal code runs.
import { PITCH } from './config.js';

function homePlayer(world, role) {
  return world.players.find((p) => p.team === 'home' && p.role === role);
}

function awayPlayer(world, role) {
  return world.players.find((p) => p.team === 'away' && p.role === role);
}

/** Put the ball at a carrier's feet, where a real dribble could have put it. */
function carryTo(world, player, x, y) {
  player.x = x; player.y = y;
  world.ball.owner = player;
  world.ball.lastTouch = player.team;
  world.ball.x = x; world.ball.y = y;
  world.ball.vx = 0; world.ball.vy = 0; world.ball.z = 0; world.ball.vz = 0;
  world.controlled = player;
}

/** Set `world` to the named scene. `api` carries simulate() and createInput(). */
export function stageShot(name, world, api) {
  const { simulate, createInput } = api;
  if (name === 'pass') {
    // Agus carries up the wing, then slips a pass to Budi breaking forward.
    const agus = homePlayer(world, 'mid');
    const budi = homePlayer(world, 'fwd');
    carryTo(world, agus, 520, 470);
    budi.x = 780; budi.y = 330;
    const rudi = awayPlayer(world, 'def');
    rudi.x = 700; rudi.y = 480; // pressing, a step too late
    const dedi = awayPlayer(world, 'mid');
    dedi.x = 860; dedi.y = 560; // well off the passing lane
    simulate(world, { passPressed: true }, 1);
    simulate(world, {}, 16); // the ball travels between the two yellows
    world.time = 35; world.clock = 85; // the clock reads 01:25
    return;
  }
  if (name === 'shoot') {
    // Budi breaks into the box and lets one fly at the far corner.
    const budi = homePlayer(world, 'fwd');
    const agus = homePlayer(world, 'mid');
    carryTo(world, budi, 940, 380);
    agus.x = 760; agus.y = 500;
    const rudi = awayPlayer(world, 'def');
    rudi.x = 1120; rudi.y = 500; // the keeper-side def, beaten to the ball
    const tono = awayPlayer(world, 'fwd');
    tono.x = 700; tono.y = 300;
    simulate(world, { shootPressed: true }, 1);
    simulate(world, {}, 12); // the shot rises, mid-flight to the corner
    world.time = 71; world.clock = 49; // the clock reads 00:49, late in the match
    return;
  }
  if (name === 'goal') {
    // The shot goes in: crowd on its feet, banner up, 1-0 on the board.
    const budi = homePlayer(world, 'fwd');
    const rudi = awayPlayer(world, 'def');
    rudi.x = 700; rudi.y = 560; // caught upfield, no save possible
    carryTo(world, budi, 980, 400);
    world.time = 48; // the clock reads 01:12 when the goal lands
    let scored = false;
    for (let attempt = 0; attempt < 4 && !scored; attempt += 1) {
      carryTo(world, budi, 980, 400);
      simulate(world, { shootPressed: true }, 1);
      for (let i = 0; i < 90; i += 1) {
        simulate(world, {}, 1);
        if (world.phase === 'goal') { scored = true; break; }
        if (world.phase !== 'play') break;
      }
      if (!scored) world.phase = 'play';
    }
    if (!scored) {
      // Fallback: the ball is one step from the line; the next tick scores.
      world.phase = 'play';
      carryTo(world, budi, 1160, 400);
      simulate(world, { shootPressed: true }, 1);
      simulate(world, {}, 12);
    }
    simulate(world, {}, 14); // crowd jumps, banner settles
    return;
  }
  // start: the opening frame — kickoff at dusk, scoreboard 0-0, clock 02:00.
  world.time = 0;
  world.clock = 120;
}
