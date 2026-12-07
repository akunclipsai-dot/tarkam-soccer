// Tarkam — the match itself: world state, the fixed-step update, the state
// machine (title -> play -> goal -> fulltime -> shootout -> over), and the
// browser wiring. Pure logic lives here so a Node test can run whole matches
// without a browser; only startGame() touches the DOM.
import { MATCH_SECONDS, PITCH, TEAMS, mulberry32 } from './config.js';
import { createBall, canTrap, kickBall, passBall, shootBall, updateBall } from './ball.js';
import { createCrowd, updateCrowd } from './crowd.js';
import { decideAi, trySteal } from './ai.js';
import { bestPassTarget, clampPlayerToPitch, createPlayers, nearestHomePlayer, steerPlayer } from './teams.js';
import { restoreAfterPass, speedFactor, updateStamina } from './stamina.js';
import { bindInput, clearEdges, createInput } from './input.js';
import { playCheer, playKick, playPass, playWhistle } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const DT = 1 / 60;
const CONTROL_SPEED = 245;
const SPRINT_SPEED = 315;
const SHOOTOUT_ZONES = 5;

/** A fresh match. `seed` drives every random draw, so replays match. */
export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const players = createPlayers('home');
  const ball = createBall();
  const homeMid = players.find((p) => p.team === 'home' && p.role === 'mid');
  ball.owner = homeMid;
  ball.lastTouch = 'home';
  ball.x = homeMid.x;
  ball.y = homeMid.y;
  return {
    seed, rng,
    tick: 0, time: 0, animT: 0,
    clock: MATCH_SECONDS,
    phase: 'title', // title | play | goal | fulltime | shootout | over
    players, ball,
    controlled: homeMid,
    score: { home: 0, away: 0 },
    crowd: createCrowd(seed),
    banner: null, bannerSub: null, bannerT: 0,
    goalT: 0, fulltimeT: 0,
    kickoffTeam: 'home',
    graceT: 1.5, // after a kickoff the other team holds its shape: no press,
    // no steal, until the ball is properly in play
    resultTitle: '', resultLine: '',
    shootout: null,
    prevKeys: { up: false, down: false, left: false, right: false },
  };
}

function resetKickoff(world, kickingTeam) {
  world.players = createPlayers(kickingTeam);
  world.ball = createBall();
  const mid = world.players.find((p) => p.team === kickingTeam && p.role === 'mid');
  world.ball.owner = mid;
  world.ball.lastTouch = kickingTeam;
  world.controlled = nearestHomePlayer(world.players, world.ball);
  world.banner = null;
  world.bannerSub = null;
  world.kickoffTeam = kickingTeam;
  world.graceT = 1.5;
}

function onGoal(world, scoringTeam) {
  world.score[scoringTeam] += 1;
  world.crowd.excitement = 1;
  world.banner = 'GOOOL!';
  world.bannerSub = `KUNING ${world.score.home} – ${world.score.away} MERAH`;
  world.phase = 'goal';
  world.goalT = 2.2;
  world.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
  playCheer();
}

function endMatch(world) {
  playWhistle();
  if (world.score.home !== world.score.away) {
    const homeWon = world.score.home > world.score.away;
    world.phase = 'over';
    world.resultTitle = homeWon ? 'KUNING MENANG!' : 'MERAH MENANG';
    world.resultLine = `Skor akhir ${world.score.home} – ${world.score.away} • Pertandingan selesai`;
    return;
  }
  world.phase = 'fulltime';
  world.fulltimeT = 2.4;
  world.banner = 'SERI!';
  world.bannerSub = 'Adu penalti yang menentukan…';
}

function startShootout(world) {
  world.phase = 'shootout';
  world.banner = null;
  world.bannerSub = null;
  world.shootout = {
    round: 0, homeGoals: 0, awayGoals: 0,
    homeKicks: 0, awayKicks: 0,
    turn: 'home', stage: 'aim',
    aimZone: 2, keeperZone: null, cpuAim: null,
    lastResult: null, lastNote: '',
    timer: 0, suddenDeath: false,
  };
}

function finishShootout(world, homeWon) {
  const s = world.shootout;
  world.phase = 'over';
  world.resultTitle = homeWon ? 'KUNING MENANG LEWAT ADU PENALTI!' : 'MERAH MENANG LEWAT ADU PENALTI';
  world.resultLine = `Adu penalti ${s.homeGoals} – ${s.awayGoals} • Skor ${world.score.home} – ${world.score.away}`;
}

/** Resolve one shootout kick and advance the turn. */
function resolveKick(world, scored, note) {
  const s = world.shootout;
  if (s.turn === 'home') {
    s.homeKicks += 1;
    if (scored) s.homeGoals += 1;
  } else {
    s.awayKicks += 1;
    if (scored) s.awayGoals += 1;
  }
  s.lastResult = scored ? 'goal' : 'saved';
  s.lastNote = note;
  s.stage = 'result';
  s.timer = 1.5;
  if (scored) { world.crowd.excitement = 1; playCheer(); }
}

function advanceShootout(world) {
  const s = world.shootout;
  const pairDone = s.homeKicks === s.awayKicks;
  if (s.suddenDeath) {
    if (pairDone && s.homeGoals !== s.awayGoals) {
      finishShootout(world, s.homeGoals > s.awayGoals);
      return;
    }
  } else if (s.homeKicks >= 3 && s.awayKicks >= 3) {
    if (s.homeGoals !== s.awayGoals) {
      finishShootout(world, s.homeGoals > s.awayGoals);
      return;
    }
    s.suddenDeath = true;
    s.round = 0;
    s.homeKicks = 0; s.awayKicks = 0;
    s.homeGoals = 0; s.awayGoals = 0;
  }
  if (pairDone) s.round += 1;
  s.turn = s.turn === 'home' ? 'away' : 'home';
  s.stage = 'aim';
  s.aimZone = 2;
  s.keeperZone = null;
  s.cpuAim = null;
}

function updateShootout(world, input, dt) {
  const s = world.shootout;
  if (s.stage === 'result') {
    s.timer -= dt;
    if (s.timer <= 0) advanceShootout(world);
    return;
  }
  // Aim with the arrow keys: left/right step across the five zones, up/down
  // switch between the high and low corner on the same side.
  const edge = (key) => input[key] && !world.prevKeys[key];
  if (s.turn === 'home') {
    if (edge('left')) s.aimZone = Math.max(0, s.aimZone - 1);
    if (edge('right')) s.aimZone = Math.min(SHOOTOUT_ZONES - 1, s.aimZone + 1);
    if (edge('up') && s.aimZone === 1) s.aimZone = 0;
    if (edge('up') && s.aimZone === 3) s.aimZone = 4;
    if (edge('down') && s.aimZone === 0) s.aimZone = 1;
    if (edge('down') && s.aimZone === 4) s.aimZone = 3;
    if (input.shootPressed || input.confirmPressed) {
      // The keeper guesses right four times in ten; otherwise the corner wins.
      s.keeperZone = world.rng() < 0.4 ? s.aimZone : Math.floor(world.rng() * SHOOTOUT_ZONES);
      const scored = s.keeperZone !== s.aimZone;
      resolveKick(world, scored, scored ? 'Kiper salah arah!' : 'Kiper membaca tendanganmu.');
    }
  } else {
    // The away striker picks a corner; the player dives with A / S / D.
    if (s.cpuAim === null) s.cpuAim = Math.floor(world.rng() * SHOOTOUT_ZONES);
    let dive = null;
    if (input.diveLeft) dive = 'left';
    else if (input.diveCenter) dive = 'center';
    else if (input.diveRight) dive = 'right';
    if (dive) {
      const side = s.cpuAim <= 1 ? 'left' : s.cpuAim === 2 ? 'center' : 'right';
      const saved = side === dive;
      resolveKick(world, !saved, saved ? 'Kamu membaca tendangannya!' : 'Tendangan masuk ke sudut jauh.');
    }
  }
  world.prevKeys = { up: input.up, down: input.down, left: input.left, right: input.right };
}

function updatePlay(world, input, dt) {
  world.time += dt;
  world.clock = Math.max(0, MATCH_SECONDS - world.time);
  if (world.graceT > 0) world.graceT -= dt;
  if (world.clock <= 0) { endMatch(world); return; }

  const controlled = world.controlled;
  const ball = world.ball;

  // --- The controlled player: keyboard, or a mouse click to run to. ---
  let mx = 0;
  let my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.mouseClicked) {
    controlled.targetX = input.mouseX;
    controlled.targetY = input.mouseY;
  }
  if (mx !== 0 || my !== 0) {
    controlled.targetX = null;
    controlled.targetY = null;
    const len = Math.hypot(mx, my);
    const sprint = input.sprint && controlled.stamina > 0;
    const speed = (sprint ? SPRINT_SPEED : CONTROL_SPEED) * speedFactor(controlled.stamina);
    controlled.sprinting = sprint;
    controlled.x += (mx / len) * speed * dt;
    controlled.y += (my / len) * speed * dt;
    controlled.moving = true;
  } else if (controlled.targetX !== null) {
    const speed = CONTROL_SPEED * speedFactor(controlled.stamina);
    controlled.sprinting = false;
    steerPlayer(controlled, controlled.targetX, controlled.targetY, speed, dt);
    if (!controlled.moving) { controlled.targetX = null; controlled.targetY = null; }
  } else {
    controlled.moving = false;
    controlled.sprinting = false;
    controlled.vx = 0; controlled.vy = 0;
  }
  clampPlayerToPitch(controlled);

  // --- Pass and shoot. ---
  if (input.passPressed && ball.owner === controlled && controlled.passCooldown <= 0) {
    const target = bestPassTarget(world.players, controlled, ball, world.rng);
    if (target) {
      passBall(ball, controlled, target);
      restoreAfterPass(controlled, target);
      controlled.passCooldown = 0.8;
      playPass();
    }
  }
  if (input.shootPressed && ball.owner === controlled && controlled.shootCooldown <= 0) {
    shootBall(ball, controlled, world.rng);
    controlled.shootCooldown = 1.0;
    playKick();
  }

  // --- The other five players think. ---
  for (const player of world.players) {
    if (player === controlled) continue;
    const acted = decideAi(world, player, dt);
    if (acted === 'shoot') playKick();
    if (acted === 'pass') playPass();
  }

  // --- Steal: an opponent glued to the carrier wins the ball (never
  // during the kickoff grace — the other team must let play start). ---
  if (ball.owner && world.graceT <= 0) {
    const thief = trySteal(world, ball.owner, dt);
    if (thief) {
      ball.owner = thief;
      ball.lastTouch = thief.team;
      ball.x = thief.x; ball.y = thief.y;
    }
  }

  // --- The ball flies, bounces, and maybe crosses the line. ---
  const outcome = updateBall(ball, dt);
  if (outcome === 'goal-home' || outcome === 'goal-away') {
    // The defending side's def drops to the line: close enough and the shot
    // is parried away instead of counting.
    const scoring = outcome === 'goal-home' ? 'home' : 'away';
    const defending = scoring === 'home' ? 'away' : 'home';
    const keeper = world.players.find((p) => p.team === defending && p.role === 'def');
    const saveReach = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
    if (saveReach < 58) {
      ball.vx = -ball.vx * 0.35;
      ball.vy = (world.rng() - 0.5) * 260;
      ball.vz = 0;
      ball.x = scoring === 'home' ? PITCH.x1 - 14 : PITCH.x0 + 14;
      world.banner = 'DITANGKAP!';
      world.bannerSub = 'Kiper menepis bola ke tepi lapangan';
      world.bannerT = 0;
    } else {
      onGoal(world, scoring);
    }
  } else if (outcome === 'out') {
    // Goal kick: the defending team restarts from the middle.
    const defending = ball.lastTouch === 'home' ? 'away' : 'home';
    const mid = world.players.find((p) => p.team === defending && p.role === 'mid');
    ball.x = PITCH.centerX; ball.y = PITCH.centerY;
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
    ball.owner = mid;
    ball.lastTouch = defending;
    mid.x = PITCH.centerX + (defending === 'home' ? -24 : 24);
    mid.y = PITCH.centerY;
  }

  // --- A loose ball is trapped by the first player close enough. ---
  if (!ball.owner) {
    const chasers = [...world.players].sort((a, b) =>
      Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    for (const player of chasers) {
      if (canTrap(ball, player)) {
        ball.owner = player;
        ball.lastTouch = player.team;
        ball.x = player.x; ball.y = player.y;
        break;
      }
    }
  }

  // --- Stamina and cooldowns. ---
  for (const player of world.players) {
    updateStamina(player, dt);
    player.passCooldown = Math.max(0, player.passCooldown - dt);
    player.shootCooldown = Math.max(0, player.shootCooldown - dt);
  }

  // Control follows the ball: the home player nearest it.
  world.controlled = nearestHomePlayer(world.players, ball);
}

/** One fixed step of the match. Pure: no DOM, no Date, no Math.random. */
export function updateWorld(world, input, dt) {
  world.tick += 1;
  world.animT += dt;
  updateCrowd(world.crowd, dt);
  // A short-lived banner (a save) fades while play goes on.
  if (world.banner && world.phase === 'play') {
    world.bannerT += dt;
    if (world.bannerT > 1.2) { world.banner = null; world.bannerSub = null; }
  }
  if (world.phase === 'title') {
    if (input.anyKey || input.confirmPressed) {
      world.phase = 'play';
      playWhistle();
      input.anyKey = false;
      input.confirmPressed = false;
    }
    return;
  }
  if (world.phase === 'play') {
    updatePlay(world, input, dt);
    return;
  }
  if (world.phase === 'goal') {
    world.goalT -= dt;
    if (world.goalT <= 0) {
      resetKickoff(world, world.kickoffTeam);
      world.phase = 'play';
    }
    return;
  }
  if (world.phase === 'fulltime') {
    world.fulltimeT -= dt;
    if (world.fulltimeT <= 0) startShootout(world);
    return;
  }
  if (world.phase === 'shootout') {
    updateShootout(world, input, dt);
    return;
  }
  // over: R starts a fresh match with the same seed.
  if (world.phase === 'over' && input.restartPressed) {
    const fresh = createWorld(world.seed);
    Object.assign(world, fresh);
    world.phase = 'title';
    input.anyKey = false;
    input.restartPressed = false;
  }
}

/** Step the world with a synthetic input (used by shots and tests). */
export function simulate(world, patch, ticks) {
  const input = createInput();
  Object.assign(input, patch);
  for (let i = 0; i < ticks; i += 1) {
    updateWorld(world, input, DT);
    clearEdges(input);
  }
  return world;
}

function startGame() {
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = Number(params.get('seed') || 1);
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = 1280;
  canvas.height = 800;
  const world = createWorld(seed);
  const input = createInput();
  bindInput(input, window);
  window.__world = world;

  if (shotName) {
    // Staged screenshot: play the real rules forward, then freeze the frame.
    world.phase = 'play';
    stageShot(shotName, world, { simulate, createInput });
    world.animT = 2.5;
    render(ctx, world);
    window.__shotReady = true;
    return;
  }

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    canvas.width = 1280;
    canvas.height = 800;
    canvas.style.width = `${Math.floor(1280 * scale)}px`;
    canvas.style.height = `${Math.floor(800 * scale)}px`;
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= DT) {
      updateWorld(world, input, DT);
      clearEdges(input);
      acc -= DT;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startGame);
  } else {
    startGame();
  }
}
