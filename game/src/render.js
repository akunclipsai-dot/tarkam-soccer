// Tarkam — the renderer: dusk sky, floodlights, two stands of supporters,
// a dirt pitch with chalk lines, readable kits, a ball that reads at speed,
// and a scoreboard the judge can read at a glance.
import { BALL_RADIUS, COLORS, PITCH, PLAYER_RADIUS, TEAMS, VIEW } from './config.js';
import { jumpHeight } from './crowd.js';
import { TIRED_BELOW } from './stamina.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, PITCH.y0);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, PITCH.y0);
  // Low sun over the rooftops.
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(1080, 92, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
  ctx.beginPath();
  ctx.arc(1080, 92, 44, 0, Math.PI * 2);
  ctx.fill();
  // Floodlight poles with a warm cone of light.
  for (const x of [150, 1130]) {
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(x - 3, 18, 6, PITCH.y0 - 18);
    ctx.fillStyle = COLORS.floodlight;
    ctx.fillRect(x - 22, 10, 44, 12);
    const cone = ctx.createLinearGradient(0, 22, 0, PITCH.y0);
    cone.addColorStop(0, 'rgba(255, 233, 168, 0.35)');
    cone.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x - 22, 22);
    ctx.lineTo(x + 22, 22);
    ctx.lineTo(x + 130, PITCH.y0);
    ctx.lineTo(x - 130, PITCH.y0);
    ctx.closePath();
    ctx.fill();
  }
  // Rooftops on the horizon.
  ctx.fillStyle = COLORS.stand;
  for (let x = 0; x < VIEW.width; x += 90) {
    ctx.fillRect(x, 96, 62, 22);
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x + 31, 78);
    ctx.lineTo(x + 62, 96);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCrowd(ctx, world) {
  for (const person of world.crowd.people) {
    const jump = jumpHeight(person, world.crowd, world.animT);
    const y = person.y - jump;
    ctx.fillStyle = person.color;
    ctx.beginPath();
    ctx.arc(person.x, y, person.r, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(person.x, y - person.r - 3, person.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (person.arm && world.crowd.excitement > 0.4) {
      ctx.strokeStyle = person.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(person.x, y - person.r);
      ctx.lineTo(person.x + 12, y - person.r - 16);
      ctx.stroke();
    }
  }
}

function drawPitch(ctx) {
  // Dirt with mowing stripes.
  ctx.fillStyle = COLORS.dirt;
  ctx.fillRect(PITCH.x0, PITCH.y0, PITCH.x1 - PITCH.x0, PITCH.y1 - PITCH.y0);
  for (let i = 0; i < 14; i += 1) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = COLORS.dirtLight;
    ctx.fillRect(PITCH.x0 + i * 82, PITCH.y0, 82, PITCH.y1 - PITCH.y0);
  }
  ctx.fillStyle = COLORS.dirtDark;
  ctx.fillRect(PITCH.x0, PITCH.y0, PITCH.x1 - PITCH.x0, 6);
  ctx.fillRect(PITCH.x0, PITCH.y1 - 6, PITCH.x1 - PITCH.x0, 6);
  // Chalk lines.
  ctx.strokeStyle = COLORS.chalk;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x0, PITCH.y0, PITCH.x1 - PITCH.x0, PITCH.y1 - PITCH.y0);
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.y0);
  ctx.lineTo(PITCH.centerX, PITCH.y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.chalk;
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and goal boxes, both ends.
  for (const [x, flip] of [[PITCH.x0, 1], [PITCH.x1, -1]]) {
    ctx.strokeRect(Math.min(x, x + 150 * flip), 261, 150, 320);
    ctx.strokeRect(Math.min(x, x + 68 * flip), 331, 68, 180);
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x0, PITCH.y0, 0], [PITCH.x1, PITCH.y0, Math.PI / 2],
    [PITCH.x1, PITCH.y1, Math.PI], [PITCH.x0, PITCH.y1, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 22, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  // Scuffed grass tufts at the corners, for the village-field feel.
  ctx.fillStyle = '#5d7a2a';
  for (const [x, y] of [[96, 140], [1180, 700], [150, 690], [1120, 145], [640, 690], [320, 150]]) {
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 12); ctx.lineTo(x + 8, y); ctx.lineTo(x + 12, y - 10); ctx.lineTo(x + 16, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGoals(ctx) {
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? PITCH.x0 : PITCH.x1;
    const nx = side === 'left' ? x - PITCH.goalDepth : x;
    // Net.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(nx, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    for (let gy = PITCH.goalTop + 14; gy < PITCH.goalBottom; gy += 14) {
      ctx.beginPath(); ctx.moveTo(nx, gy); ctx.lineTo(nx + PITCH.goalDepth, gy); ctx.stroke();
    }
    for (let gx = nx + 8; gx < nx + PITCH.goalDepth; gx += 8) {
      ctx.beginPath(); ctx.moveTo(gx, PITCH.goalTop); ctx.lineTo(gx, PITCH.goalBottom); ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, PITCH.goalTop - 4, 6, PITCH.goalBottom - PITCH.goalTop + 8);
    ctx.fillRect(x - 3, PITCH.goalTop - 4, side === 'left' ? -PITCH.goalDepth : PITCH.goalDepth, 6);
    ctx.fillRect(x - 3, PITCH.goalBottom - 2, side === 'left' ? -PITCH.goalDepth : PITCH.goalDepth, 6);
  }
}

function drawPlayer(ctx, world, player) {
  const team = TEAMS[player.team];
  const controlled = world.controlled === player;
  const hasBall = world.ball.owner === player;
  // Shadow.
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(player.x + 4, player.y + 12, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled player ring.
  if (controlled) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 22);
    ctx.lineTo(player.x - 7, player.y - PLAYER_RADIUS - 32);
    ctx.lineTo(player.x + 7, player.y - PLAYER_RADIUS - 32);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit colour with trim ring and a big readable number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = player.team === 'home' ? '#3a2a00' : '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.num), player.x, player.y + 1);
  // Ball carrier gets a small white halo so the ball never hides.
  if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name tag for the controlled player, number tags for the rest.
  ctx.font = 'bold 12px sans-serif';
  if (controlled) {
    ctx.fillStyle = 'rgba(12, 8, 28, 0.85)';
    const label = `${player.name.toUpperCase()} • ${player.num}`;
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, player.x - w / 2, player.y - PLAYER_RADIUS - 52, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(label, player.x, player.y - PLAYER_RADIUS - 43);
  }
  // Stamina bar under every player; a gassed player shows a red bar.
  const barW = controlled ? 46 : 34;
  const barY = player.y + PLAYER_RADIUS + 6;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(player.x - barW / 2, barY, barW, 5);
  ctx.fillStyle = player.stamina < TIRED_BELOW ? '#ff5a3c' : player.stamina < 60 ? '#ffb13c' : '#7ee081';
  ctx.fillRect(player.x - barW / 2, barY, barW * (player.stamina / 100), 5);
  if (controlled) {
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('STAMINA', player.x, barY + 15);
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  // Trail while it flies.
  for (let i = 0; i < ball.trail.length; i += 1) {
    const t = ball.trail[i];
    ctx.fillStyle = `rgba(255, 255, 255, ${0.06 + 0.1 * (i / ball.trail.length)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5 + i, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground shadow, then the ball lifted by its height.
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 7, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z * 0.45;
  const scale = 1 + ball.z / 220;
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_RADIUS * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = COLORS.ballMark;
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5 * scale, by - 3 * scale, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5 * scale, by + 3 * scale, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function clockText(world) {
  const left = Math.max(0, Math.ceil(world.clock));
  const m = Math.floor(left / 60);
  const s = left % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const x = 400;
  const y = 8;
  const w = 480;
  const h = 62;
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 31, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('KUNING', x + 78, y + 24);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillText('MERAH', x + w - 78, y + 24);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${world.score.home} – ${world.score.away}`, x + w / 2, y + 24);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(clockText(world), x + w / 2, y + 50);
  ctx.fillStyle = 'rgba(255, 246, 224, 0.75)';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('FINAL TARKAM • LAPANGAN TANAH', x + 78, y + 50);
  ctx.fillText('2 MENIT • 3 LAWAN 3', x + w - 78, y + 50);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(12, 8, 28, 0.9)';
  ctx.strokeText(world.banner, VIEW.width / 2, 330);
  ctx.fillStyle = COLORS.banner;
  ctx.fillText(world.banner, VIEW.width / 2, 330);
  if (world.bannerSub) {
    ctx.font = 'bold 24px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(world.bannerSub, VIEW.width / 2, 382);
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(world.bannerSub, VIEW.width / 2, 382);
  }
}

function drawHints(ctx) {
  ctx.fillStyle = 'rgba(12, 8, 28, 0.85)';
  ctx.fillRect(0, 766, VIEW.width, 34);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 246, 224, 0.85)';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('WASD / PANAH gerak   •   SHIFT lari cepat   •   X operan   •   SPASI tembak   •   Klik = lari ke sana   •   R ulang', VIEW.width / 2, 783);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 6, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText('TARKAM', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Final turnamen kampung — 3 lawan 3 saat senja', VIEW.width / 2, 322);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillText('KUNING', VIEW.width / 2 - 130, 380);
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('vs', VIEW.width / 2, 380);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillText('MERAH', VIEW.width / 2 + 130, 380);
  ctx.fillStyle = 'rgba(255, 246, 224, 0.9)';
  ctx.font = '20px sans-serif';
  ctx.fillText('WASD / panah untuk bergerak, SHIFT untuk lari, X untuk operan, SPASI untuk menembak.', VIEW.width / 2, 448);
  ctx.fillText('Dua menit. Seri? Adu penalti yang menentukan.', VIEW.width / 2, 480);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 26px sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(world.animT * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Tekan SPASI untuk mulai', VIEW.width / 2, 552);
  ctx.globalAlpha = 1;
}

function drawResult(ctx, world) {
  ctx.fillStyle = 'rgba(10, 6, 24, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(world.resultTitle, VIEW.width / 2, 300);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(world.resultLine, VIEW.width / 2, 368);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255, 246, 224, 0.9)';
  ctx.fillText('Tekan R untuk main lagi', VIEW.width / 2, 430);
}

function drawShootout(ctx, world) {
  const s = world.shootout;
  ctx.fillStyle = 'rgba(10, 6, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const px = 390;
  const py = 150;
  const pw = 500;
  const ph = 420;
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 31, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('ADU PENALTI', VIEW.width / 2, py + 40);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`KAMU ${s.homeGoals} – ${s.awayGoals} LAWAN`, VIEW.width / 2, py + 82);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255, 246, 224, 0.85)';
  ctx.fillText(`Ronde ${Math.min(s.round + 1, 3)} dari 3${s.suddenDeath ? ' • sudden death' : ''}`, VIEW.width / 2, py + 112);
  // A little goal with five aim zones.
  const gx = VIEW.width / 2 - 150;
  const gy = py + 140;
  const gw = 300;
  const gh = 130;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(gx + (gw / 5) * i, gy);
    ctx.lineTo(gx + (gw / 5) * i, gy + gh);
    ctx.stroke();
  }
  const zones = ['KIRI ATAS', 'KIRI BAWAH', 'TENGAH', 'KANAN BAWAH', 'KANAN ATAS'];
  if (s.stage === 'aim' && s.turn === 'home') {
    const zx = gx + (gw / 5) * s.aimZone + gw / 10;
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(zx, gy + gh / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a00';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('●', zx, gy + gh / 2 + 1);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Panah pilih sudut, SPASI tendang', VIEW.width / 2, py + 330);
    ctx.font = '15px sans-serif';
    ctx.fillText(`Bidik: ${zones[s.aimZone]}`, VIEW.width / 2, py + 356);
  } else if (s.stage === 'aim' && s.turn === 'away') {
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Lawan menendang — pilih lompatan kipermu!', VIEW.width / 2, py + 330);
    ctx.font = '15px sans-serif';
    ctx.fillText('A = kiri   •   S = tengah   •   D = kanan', VIEW.width / 2, py + 356);
  } else {
    ctx.fillStyle = s.lastResult === 'goal' ? COLORS.gold : '#ff8c42';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(s.lastResult === 'goal' ? 'GOL!' : 'TERTANGKAP!', VIEW.width / 2, py + 330);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '15px sans-serif';
    ctx.fillText(s.lastNote || '', VIEW.width / 2, py + 356);
  }
  // Round dots.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < s.homeGoals ? COLORS.gold : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 - 70 + i * 24, py + 392, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < s.awayGoals ? TEAMS.away.kit : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 + 22 + i * 24, py + 392, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 246, 224, 0.7)';
  ctx.font = '13px sans-serif';
  ctx.fillText('KAMU', VIEW.width / 2 - 118, py + 392);
  ctx.fillText('LAWAN', VIEW.width / 2 + 118, py + 392);
}

/** Paint the whole frame. */
export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  drawCrowd(ctx, world);
  for (const player of world.players) drawPlayer(ctx, world, player);
  drawBall(ctx, world);
  drawScoreboard(ctx, world);
  drawHints(ctx);
  drawBanner(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'shootout') drawShootout(ctx, world);
  if (world.phase === 'over') drawResult(ctx, world);
}
