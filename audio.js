// Tarkam — sounds: a whistle, a kick and a crowd cheer, all synthesized
// with WebAudio. Nothing is loaded from a file, and nothing plays before the
// player's first key press creates the audio context.
let ctx = null;

function audioContext() {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur);
  } catch { /* a silent game is still a game */ }
}

function noiseBurst(dur, gain, filterFreq) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const amp = ac.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start();
  } catch { /* silent */ }
}

/** A short referee whistle: two blasts. */
export function playWhistle() {
  tone(2350, 0.16, 'square', 0.05);
  tone(2350, 0.28, 'square', 0.05, 0.2);
}

/** The thump of a boot on the ball. */
export function playKick() {
  noiseBurst(0.08, 0.25, 300);
  tone(140, 0.09, 'sine', 0.2);
}

/** The crowd roars: noise swelling, then a whistle. */
export function playCheer() {
  noiseBurst(1.1, 0.3, 900);
  tone(2350, 0.2, 'square', 0.04, 0.9);
}

/** A soft click for a pass. */
export function playPass() {
  tone(520, 0.06, 'triangle', 0.12);
}
