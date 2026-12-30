// Tiny WebAudio synth for Emberfall: every sound is an oscillator shaped in
// code, so the game ships no audio files and makes no network request.
// The context is created on the first user gesture (browsers demand that);
// before that, every call is a silent no-op.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (ctx !== null) return ctx;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  ctx = new AudioContextClass();
  return ctx;
}

export function unlockAudio() {
  const audio = ensureCtx();
  if (audio && audio.state === 'suspended') audio.resume();
}

// One blip: an oscillator that slides from `from` Hz to `to` Hz over
// `seconds`, fading out, through a low-pass filter for warmth.
function blip(from, to, seconds, type, gainValue, when = 0) {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  const start = audio.currentTime + when;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2400;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export function playCardSound() {
  blip(520, 780, 0.12, 'triangle', 0.16);
}

export function damageSound() {
  blip(220, 55, 0.28, 'sawtooth', 0.2);
}

export function blockSound() {
  blip(330, 330, 0.1, 'square', 0.08);
}

export function healSound() {
  blip(440, 660, 0.22, 'sine', 0.14);
}

export function drawSound() {
  blip(660, 990, 0.08, 'sine', 0.07);
}

export function turnSound() {
  blip(392, 392, 0.09, 'triangle', 0.1);
  blip(523, 523, 0.12, 'triangle', 0.1, 0.09);
}

export function winSound() {
  blip(523, 523, 0.16, 'triangle', 0.16);
  blip(659, 659, 0.16, 'triangle', 0.16, 0.14);
  blip(784, 784, 0.3, 'triangle', 0.18, 0.28);
}

export function loseSound() {
  blip(392, 392, 0.2, 'sine', 0.14);
  blip(330, 262, 0.4, 'sine', 0.14, 0.18);
}
