// Tarkam — the constants every other file shares. One logical canvas of
// 1280x800; the renderer scales it to the window. Palette: dusk indigo and
// orange, floodlight gold, dirt pitch, yellow vs red kits.
export const VIEW = { width: 1280, height: 800 };

// The pitch: a dirt field with chalk lines, goals on the left and right ends.
export const PITCH = {
  x0: 70, y0: 118, x1: 1210, y1: 724,
  goalTop: 330, goalBottom: 470, // goal mouth, 140 tall
  goalDepth: 26,
  centerX: 640, centerY: 421,
};

export const MATCH_SECONDS = 120; // a two-minute match
export const PLAYER_RADIUS = 17;
export const BALL_RADIUS = 9;
export const GOAL_HEIGHT = 30; // a shot must stay below this to count

// Two village teams. Kuning (yellow) is the player's team and attacks the
// right-hand goal; Merah (red) attacks the left-hand goal.
export const TEAMS = {
  home: {
    id: 'home', name: 'KUNING', short: 'KUN', kit: '#ffd21f', trim: '#7a5b00',
    sock: '#fff3b0', attackDir: 1, goalX: 70,
    players: [
      { num: 10, name: 'Agus', role: 'mid' },
      { num: 7, name: 'Budi', role: 'fwd' },
      { num: 9, name: 'Joko', role: 'def' },
    ],
  },
  away: {
    id: 'away', name: 'MERAH', short: 'MER', kit: '#e5382e', trim: '#6e0f0a',
    sock: '#ffc4bd', attackDir: -1, goalX: 1210,
    players: [
      { num: 8, name: 'Dedi', role: 'mid' },
      { num: 5, name: 'Tono', role: 'fwd' },
      { num: 4, name: 'Rudi', role: 'def' },
    ],
  },
};

// Kickoff spots, relative to each team's own half. The mid starts on the ball.
export const FORMATION = {
  mid: { dx: 0, dy: 0 },
  fwd: { dx: 150, dy: -90 },
  def: { dx: -170, dy: 90 },
};

export const COLORS = {
  skyTop: '#241447',
  skyMid: '#6d2b6e',
  skyLow: '#ff7a3d',
  sun: '#ffd166',
  floodlight: '#ffe9a8',
  stand: '#1d1236',
  dirt: '#b96a2e',
  dirtLight: '#c97e3d',
  dirtDark: '#a35a24',
  chalk: '#fff6e0',
  grassEdge: '#7a4a1e',
  ball: '#ffffff',
  ballMark: '#222222',
  hudBg: 'rgba(12, 8, 28, 0.88)',
  hudText: '#fff6e0',
  gold: '#ffd21f',
  banner: '#ffd21f',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

// Deterministic crowd colours: village shirts, no commercial colours.
export const CROWD_COLORS = ['#ffd21f', '#e5382e', '#3fa7ff', '#7ee081', '#ff9ecf', '#ffffff', '#ff8c42'];

// Small fixed-seed random source. Every random draw in the game comes from
// here, so one seed always replays the same match.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
