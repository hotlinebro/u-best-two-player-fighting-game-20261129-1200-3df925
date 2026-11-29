// All sound is synthesized with WebAudio: short oscillator blips for hits, blocks,
// jumps and specials. No audio files, no network, and nothing plays until the player
// has interacted with the page at least once.

let audioContext = null;

export function unlockAudio() {
  try {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
  } catch {
    audioContext = null;
  }
}

function blip(freq, duration, type, volume, slideTo) {
  if (!audioContext) return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

export function playHitSound(blocked) {
  if (blocked) blip(320, 0.08, 'square', 0.12, 180);
  else blip(160, 0.12, 'sawtooth', 0.2, 60);
}

export function playSpecialSound() {
  blip(520, 0.22, 'sawtooth', 0.16, 1200);
}

export function playJumpSound() {
  blip(300, 0.1, 'sine', 0.08, 520);
}

export function playRoundSound() {
  blip(440, 0.1, 'square', 0.12);
  setTimeout(() => blip(660, 0.16, 'square', 0.12), 110);
}
